import React, { useState, useRef, useEffect, ChangeEvent, useCallback } from 'react';
import type { MassExcavationData, GridPoint, Point, MarkupPath, TakeoffArea } from '../../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

declare const pdfjsLib: any;

const CUBIC_FEET_PER_YARD = 27;
const SF_PER_ACRE = 43560;

interface MassExcavationViewProps {
    data: MassExcavationData | null;
    onDataUpdate: (data: MassExcavationData | null) => void;
    isTestMode: boolean;
}

interface SelectedCellInfo {
    coords: { c: number, r: number };
    avgExisting: number;
    avgDesign: number;
    depth: number;
    volume: number;
}

type ZonalResults = Record<string, { cut: number; fill: number; net: number; area: number }>;

const StatCard: React.FC<{ title: string; value: string; unit: string; colorClass?: string; }> = ({ title, value, unit, colorClass = 'text-gray-900 dark:text-white' }) => (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{title}</h3>
        <p className={`mt-1 text-3xl font-semibold ${colorClass}`}>
            {value}
            <span className="ml-2 text-lg font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        </p>
    </div>
);

const calculatePolygonArea = (points: Point[]): number => {
    let area = 0;
    for (let i = 0; i < points.length; i++) {
        const j = (i + 1) % points.length;
        area += points[i].x * points[j].y;
        area -= points[j].x * points[i].y;
    }
    return Math.abs(area / 2);
};

export const MassExcavationView: React.FC<MassExcavationViewProps> = ({ data, onDataUpdate, isTestMode }) => {
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedCell, setSelectedCell] = useState<SelectedCellInfo | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const toolbarRef = useRef<HTMLDivElement>(null);

    const [transform, setTransform] = useState({ scale: 1, offsetX: 0, offsetY: 0 });
    const [isPanning, setIsPanning] = useState(false);
    const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
    const [mousePos, setMousePos] = useState<Point | null>(null);
    const [areaUnit, setAreaUnit] = useState<'Acres' | 'SF' | 'SY'>('Acres');
    
    // Tools state
    const [activeTool, setActiveTool] = useState<'pan' | 'pen' | 'rectangle' | 'circle' | 'polygon'>('pan');
    const [isDrawing, setIsDrawing] = useState(false); // For pen tool
    const [drawingShape, setDrawingShape] = useState<{type: 'rectangle' | 'circle' | 'polygon', points: Point[], center?: Point} | null>(null); // For smart takeoff
    
    // Pen tool options
    const [penColor, setPenColor] = useState('#000000');
    const [penWidth, setPenWidth] = useState(5);

    // Smart takeoff states
    const [showLabelModal, setShowLabelModal] = useState(false);
    const [shapeToLabel, setShapeToLabel] = useState<Omit<TakeoffArea, 'id' | 'label'> | null>(null);
    const [labelText, setLabelText] = useState('');
    const [zonalResults, setZonalResults] = useState<ZonalResults | null>(null);

    const screenToWorld = useCallback((p: Point): Point => {
        return {
            x: (p.x - transform.offsetX) / transform.scale,
            y: (p.y - transform.offsetY) / transform.scale,
        };
    }, [transform]);

    const processData = useCallback((points: GridPoint[]) => {
        setIsLoading(true);
        setError(null);
        try {
            if (points.length < 4) {
                throw new Error('Data must contain at least 4 points to form a grid.');
            }
            
            // @fix: Use Array spread for robust Set to Array conversion to fix type inference issues.
            const xCoords = [...new Set(points.map(p => p.x))].sort((a, b) => a - b);
            const yCoords = [...new Set(points.map(p => p.y))].sort((a, b) => a - b);
            
            const cols = xCoords.length;
            const rows = yCoords.length;

            if (cols < 2 || rows < 2) {
                throw new Error('Grid must have at least 2 rows and 2 columns.');
            }
            
            const cellWidth = xCoords[1] - xCoords[0];
            const cellHeight = yCoords[1] - yCoords[0];
            const cellArea = cellWidth * cellHeight;

            let totalCutCF = 0;
            let totalFillCF = 0;
            let totalCutAreaSF = 0;
            let totalFillAreaSF = 0;
            let totalSiteAreaSF = 0;

            const pointMap: Map<string, GridPoint> = new Map(points.map(p => [`${p.x},${p.y}`, p]));

            for (let r = 0; r < rows - 1; r++) {
                for (let c = 0; c < cols - 1; c++) {
                    const p1 = pointMap.get(`${xCoords[c]},${yCoords[r]}`);
                    const p2 = pointMap.get(`${xCoords[c + 1]},${yCoords[r]}`);
                    const p3 = pointMap.get(`${xCoords[c]},${yCoords[r + 1]}`);
                    const p4 = pointMap.get(`${xCoords[c + 1]},${yCoords[r + 1]}`);

                    if (p1 && p2 && p3 && p4) {
                        const diff1 = p1.design - p1.existing;
                        const diff2 = p2.design - p2.existing;
                        const diff3 = p3.design - p3.existing;
                        const diff4 = p4.design - p4.existing;
                        
                        const avgDiff = (diff1 + diff2 + diff3 + diff4) / 4;
                        const volumeCF = avgDiff * cellArea;

                        if (volumeCF < -0.001) { // Cut
                            totalCutCF += Math.abs(volumeCF);
                            totalCutAreaSF += cellArea;
                        } else if (volumeCF > 0.001) { // Fill
                            totalFillCF += volumeCF;
                            totalFillAreaSF += cellArea;
                        }
                        totalSiteAreaSF += cellArea;
                    }
                }
            }
            
            const cutCY = totalCutCF / CUBIC_FEET_PER_YARD;
            const fillCY = totalFillCF / CUBIC_FEET_PER_YARD;

            onDataUpdate({
                points,
                cols,
                rows,
                cellWidth,
                cellHeight,
                volumes: { cut: cutCY, fill: fillCY, net: fillCY - cutCY },
                areas: { cut: totalCutAreaSF, fill: totalFillAreaSF, total: totalSiteAreaSF },
                markups: data?.markups || [],
                takeoffAreas: data?.takeoffAreas || [],
            });
        } catch (e: any) {
            setError(e.message);
            onDataUpdate(null);
        } finally {
            setIsLoading(false);
        }
    }, [onDataUpdate, data?.markups, data?.takeoffAreas]);
    
    const parseGridDataFromString = (text: string): GridPoint[] => {
        const lines = text.trim().split('\n');
        let headerIndex = -1;
        let header: string[] | undefined;
        
        for (let i = 0; i < lines.length; i++) {
            const potentialHeader = lines[i].split(/[\s,]+/).map(h => h.trim().toLowerCase());
            if (['x', 'y', 'existing', 'design'].every(h => potentialHeader.includes(h))) {
                header = potentialHeader;
                headerIndex = i;
                break;
            }
        }
        
        if (headerIndex === -1 || !header) {
            throw new Error(`CSV/PDF must have 'x', 'y', 'existing', 'design' columns.`);
        }

        const xIndex = header.indexOf('x');
        const yIndex = header.indexOf('y');
        const existingIndex = header.indexOf('existing');
        const designIndex = header.indexOf('design');

        const points: GridPoint[] = lines.slice(headerIndex + 1).map((line) => {
            const values = line.trim().split(/[\s,]+/).filter(v => v);
            if (values.length < 4) return null;

            const point = {
                x: parseFloat(values[xIndex]),
                y: parseFloat(values[yIndex]),
                existing: parseFloat(values[existingIndex]),
                design: parseFloat(values[designIndex]),
            };
            if (Object.values(point).some(isNaN)) {
                return null;
            }
            return point;
        }).filter((p): p is GridPoint => p !== null);

        if (points.length < 4) {
            throw new Error('Not enough valid data points found to form a grid.');
        }

        return points;
    };


    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsLoading(true);
        setError(null);
        onDataUpdate(null);

        const reader = new FileReader();

        if (file.type === 'application/pdf') {
            reader.onload = async (e) => {
                const typedarray = new Uint8Array(e.target!.result as ArrayBuffer);
                try {
                    if (typeof pdfjsLib === 'undefined') {
                        throw new Error('pdf.js library is not loaded.');
                    }
                    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js`;

                    const pdf = await pdfjsLib.getDocument(typedarray).promise;
                    const page = await pdf.getPage(1);
                    const textContent = await page.getTextContent();
                    
                    const itemsByLine = (textContent.items as any[]).reduce((acc: Record<string, {x: number, str: string}[]>, item: any) => {
                        const y = String(Math.round(item.transform[5]));
                        if (!acc[y]) acc[y] = [];
                        acc[y].push({ x: item.transform[4], str: item.str });
                        return acc;
                    }, {});

                    const sortedLines = Object.entries(itemsByLine)
                        .sort(([y1], [y2]) => Number(y2) - Number(y1))
                        .map(([, items]) => items.sort((a, b) => a.x - b.x).map(i => i.str).join(' '));
                    
                    const fullText = sortedLines.join('\n');
                    const points = parseGridDataFromString(fullText);
                    processData(points);

                } catch (err: any) {
                    setError(`Failed to process PDF: ${err.message}`);
                    onDataUpdate(null);
                    setIsLoading(false);
                }
            };
            reader.readAsArrayBuffer(file);
        } else { // Assume CSV
            reader.onload = (e) => {
                const text = e.target?.result as string;
                if (text) {
                    try {
                        const points = parseGridDataFromString(text);
                        processData(points);
                    } catch (e: any) {
                        setError(e.message);
                        onDataUpdate(null);
                        setIsLoading(false);
                    }
                }
            };
            reader.readAsText(file);
        }
    };

    const handleLoadSampleData = useCallback(() => {
        interface SampleCell {
            x: number;
            y: number;
            radiusX: number;
            radiusY: number;
            depth: number;
            rotation: number;
        }
        const cols = 150;
        const rows = 100;
        const cellSize = 25;
        const points: GridPoint[] = [];

        const cells: SampleCell[] = [
            { x: 40, y: 30, radiusX: 25, radiusY: 40, depth: -25, rotation: Math.PI / 4 },
            { x: 110, y: 65, radiusX: 35, radiusY: 25, depth: 20, rotation: -Math.PI / 6 },
            { x: 80, y: 80, radiusX: 15, radiusY: 15, depth: -10, rotation: 0 },
            { x: 20, y: 70, radiusX: 20, radiusY: 10, depth: 8, rotation: 0 },
        ];

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const x = c * cellSize;
                const y = r * cellSize;
                
                const existing = 100 + c * 0.05 + r * 0.02 + 3 * Math.sin(c / 20) * Math.cos(r / 15);
                
                let designDelta = 0;
                cells.forEach(cell => {
                    const dx = c - cell.x;
                    const dy = r - cell.y;
                    const cosA = Math.cos(cell.rotation);
                    const sinA = Math.sin(cell.rotation);
                    const rotatedX = dx * cosA + dy * sinA;
                    const rotatedY = dx * sinA - dy * cosA;
                    const distSq = Math.pow(rotatedX / cell.radiusX, 2) + Math.pow(rotatedY / cell.radiusY, 2);
                    designDelta += cell.depth * Math.exp(-distSq);
                });
                
                const design = existing + designDelta;

                points.push({ x, y, existing, design });
            }
        }
        processData(points);
    }, [processData]);

    const handleWheel = useCallback((event: React.WheelEvent<HTMLCanvasElement>) => {
        event.preventDefault();
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const rect = canvas.getBoundingClientRect();
        const mouseX = event.clientX - rect.left;
        const mouseY = event.clientY - rect.top;
        
        const zoomFactor = event.deltaY > 0 ? 0.9 : 1.1;
        const newScale = Math.max(0.1, Math.min(transform.scale * zoomFactor, 20));

        const newOffsetX = mouseX - (mouseX - transform.offsetX) * (newScale / transform.scale);
        const newOffsetY = mouseY - (mouseY - transform.offsetY) * (newScale / transform.scale);
        
        setTransform({ scale: newScale, offsetX: newOffsetX, offsetY: newOffsetY });
    }, [transform]);

    const handleMouseDown = useCallback((event: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const isInsideCanvas = event.target === canvas;
        if (!isInsideCanvas) return;
        
        const rect = canvas.getBoundingClientRect();
        const clickPos = { x: event.clientX - rect.left, y: event.clientY - rect.top };
        const worldPos = screenToWorld(clickPos);

        if (event.button === 1 || activeTool === 'pan') {
            setIsPanning(true);
            setLastMousePos({ x: event.clientX, y: event.clientY });
            return;
        }
        
        if (event.button === 0) {
            if (activeTool === 'pen') {
                setIsDrawing(true);
                setDrawingShape({type: 'polygon', points: [worldPos]});
            } else if (activeTool === 'rectangle' || activeTool === 'circle') {
                setIsDrawing(true);
                setDrawingShape({ type: activeTool, points: [worldPos, worldPos], center: worldPos });
            } else if (activeTool === 'polygon') {
                 setDrawingShape(prev => {
                    const points = prev ? [...prev.points, worldPos] : [worldPos];
                    // Close polygon if clicking near start
                    if (points.length > 2) {
                        const first = points[0];
                        const dist = Math.hypot(worldPos.x - first.x, worldPos.y - first.y);
                        if (dist < 15 / transform.scale) {
                            const finalShape = { type: 'polygon' as const, points: points.slice(0, -1) };
                            setShapeToLabel(finalShape);
                            setShowLabelModal(true);
                            return null;
                        }
                    }
                    return { type: 'polygon', points };
                });
            }
        }
    }, [activeTool, screenToWorld, transform.scale]);

    const handleMouseMove = useCallback((event: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const isInsideCanvas = event.target === canvas;
        
        const rect = canvas.getBoundingClientRect();
        const clickPos = { x: event.clientX - rect.left, y: event.clientY - rect.top };
        setMousePos(screenToWorld(clickPos));
        const worldPos = screenToWorld(clickPos);

        if (isPanning) {
            const dx = event.clientX - lastMousePos.x;
            const dy = event.clientY - lastMousePos.y;
            setTransform(prev => ({ ...prev, offsetX: prev.offsetX + dx, offsetY: prev.offsetY + dy }));
            setLastMousePos({ x: event.clientX, y: event.clientY });
        } else if (isDrawing && drawingShape && isInsideCanvas) {
            if (activeTool === 'pen') {
                 setDrawingShape(prev => ({ ...prev!, points: [...prev!.points, worldPos]}));
            } else if (activeTool === 'rectangle') {
                setDrawingShape(prev => ({ ...prev!, points: [prev!.points[0], worldPos] }));
            } else if (activeTool === 'circle') {
                 setDrawingShape(prev => ({...prev!, points: [prev!.center!, worldPos]}));
            }
        }
    }, [isPanning, isDrawing, lastMousePos, screenToWorld, activeTool, drawingShape]);

     const handleMouseUp = useCallback((event: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
    
        const isInsideCanvas = event.target === canvas;
    
        if (isPanning) {
            setIsPanning(false);
            return;
        }
    
        if (isDrawing && drawingShape && isInsideCanvas) {
            setIsDrawing(false);
            if (activeTool === 'pen') {
                if (data && drawingShape.points.length > 1) {
                    const newMarkup: MarkupPath = { id: `path-${Date.now()}`, points: drawingShape.points, color: penColor, lineWidth: penWidth };
                    onDataUpdate({ ...data, markups: [...(data.markups || []), newMarkup] });
                }
            } else if (activeTool === 'rectangle') {
                const shapeToSet = { type: 'rectangle' as const, points: drawingShape.points };
                setShapeToLabel(shapeToSet);
                setShowLabelModal(true);
            } else if (activeTool === 'circle') {
                const radius = Math.hypot(drawingShape.points[1].x - drawingShape.center!.x, drawingShape.points[1].y - drawingShape.center!.y);
                const shapeToSet = { type: 'circle' as const, points: [], center: drawingShape.center, radius };
                setShapeToLabel(shapeToSet);
                setShowLabelModal(true);
            }
            setDrawingShape(null);
            return;
        }
    
        if (!isDrawing && activeTool !== 'polygon' && isInsideCanvas) {
            if (!data || !canvasRef.current) return;
            const rect = canvasRef.current.getBoundingClientRect();
            const mouseX = event.clientX - rect.left;
            const mouseY = event.clientY - rect.top;
            const worldX = (mouseX - transform.offsetX) / transform.scale;
            const worldY = (mouseY - transform.offsetY) / transform.scale;
    
            const xCoords = [...new Set(data.points.map(p => p.x))].sort((a, b) => a - b);
            const yCoords = [...new Set(data.points.map(p => p.y))].sort((a, b) => a - b);
            
            const c = Math.floor((worldX - (xCoords[0] || 0)) / data.cellWidth);
            const r = Math.floor((worldY - (yCoords[0] || 0)) / data.cellHeight);
    
            if (c >= 0 && c < data.cols - 1 && r >= 0 && r < data.rows - 1) {
                const pointMap: Map<string, GridPoint> = new Map(data.points.map(p => [`${Math.round(p.x)},${Math.round(p.y)}`, p]));
                
                const p1 = pointMap.get(`${Math.round(xCoords[c])},${Math.round(yCoords[r])}`);
                const p2 = pointMap.get(`${Math.round(xCoords[c + 1])},${Math.round(yCoords[r])}`);
                const p3 = pointMap.get(`${Math.round(xCoords[c])},${Math.round(yCoords[r + 1])}`);
                const p4 = pointMap.get(`${Math.round(xCoords[c + 1])},${Math.round(yCoords[r + 1])}`);
                
                if (p1 && p2 && p3 && p4) {
                    const avgExisting = (p1.existing + p2.existing + p3.existing + p4.existing) / 4;
                    const avgDesign = (p1.design + p2.design + p3.design + p4.design) / 4;
                    const depth = avgDesign - avgExisting;
                    const volume = (depth * data.cellWidth * data.cellHeight) / CUBIC_FEET_PER_YARD;
                    setSelectedCell({ coords: { c, r }, avgExisting, avgDesign, depth, volume });
                }
            }
        }
    }, [isDrawing, isPanning, data, onDataUpdate, drawingShape, activeTool, penColor, penWidth, transform]);

    const handleDoubleClick = useCallback((event: React.MouseEvent<HTMLCanvasElement>) => {
        if (activeTool === 'polygon' && drawingShape && drawingShape.points.length > 1) {
            const finalShape = { type: 'polygon' as const, points: drawingShape.points };
            setShapeToLabel(finalShape);
            setShowLabelModal(true);
            setDrawingShape(null); // Reset drawing
        }
    }, [activeTool, drawingShape]);

    const handleSaveLabel = () => {
        if (!shapeToLabel || !labelText.trim() || !data) return;
        const newArea: TakeoffArea = {
            id: `area-${Date.now()}`,
            label: labelText.trim(),
            ...shapeToLabel
        };
        onDataUpdate({ ...data, takeoffAreas: [...(data.takeoffAreas || []), newArea] });
        setShowLabelModal(false);
        setLabelText('');
        setShapeToLabel(null);
        setDrawingShape(null);
    };
    
    const handleClearMarkups = () => {
        if (data && window.confirm('Are you sure you want to clear all freehand markups?')) {
            onDataUpdate({ ...data, markups: [] });
        }
    };
    
    const handleClearTakeoffAreas = () => {
        if (data && window.confirm('Are you sure you want to clear all takeoff areas? This will also clear zonal results.')) {
            const newData: MassExcavationData = {
                points: data.points,
                cols: data.cols,
                rows: data.rows,
                cellWidth: data.cellWidth,
                cellHeight: data.cellHeight,
                volumes: data.volumes,
                areas: data.areas,
                markups: data.markups,
                takeoffAreas: [],
            };
            onDataUpdate(newData);
            setZonalResults(null);
        }
    };

    const analyzeTakeoffAreas = () => {
        if (!data) return;
        
        const results: ZonalResults = { 'Unidentified Area': { cut: 0, fill: 0, net: 0, area: 0 } };
        (data.takeoffAreas || []).forEach(area => results[area.label] = { cut: 0, fill: 0, net: 0, area: 0 });
        const assignedCells = new Set<string>();
        const pointMap: Map<string, GridPoint> = new Map(data.points.map(p => [`${Math.round(p.x)},${Math.round(p.y)}`, p]));

        const xCoords = [...new Set(data.points.map(p => p.x))].sort((a, b) => a - b);
        const yCoords = [...new Set(data.points.map(p => p.y))].sort((a, b) => a - b);

        const pointInPolygon = (point: Point, vs: Point[]) => {
            let x = point.x, y = point.y;
            let inside = false;
            for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
                let xi = vs[i].x, yi = vs[i].y;
                let xj = vs[j].x, yj = vs[j].y;
                let intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
                if (intersect) inside = !inside;
            }
            return inside;
        };

        for (const area of (data.takeoffAreas || [])) {
            let markupAreaSF = 0;
            if (area.type === 'rectangle') {
                const w = Math.abs(area.points[1].x - area.points[0].x);
                const h = Math.abs(area.points[1].y - area.points[0].y);
                markupAreaSF = w * h;
            } else if (area.type === 'circle' && area.radius) {
                markupAreaSF = Math.PI * Math.pow(area.radius, 2);
            } else if (area.type === 'polygon') {
                markupAreaSF = calculatePolygonArea(area.points);
            }
            results[area.label].area = markupAreaSF;

            for (let r = 0; r < data.rows - 1; r++) {
                for (let c = 0; c < data.cols - 1; c++) {
                    const cellKey = `${c},${r}`;
                    if (assignedCells.has(cellKey)) continue;

                    const cellCenterX = xCoords[c] + data.cellWidth / 2;
                    const cellCenterY = yCoords[r] + data.cellHeight / 2;
                    let isInside = false;
                    
                    if (area.type === 'rectangle') {
                        const minX = Math.min(area.points[0].x, area.points[1].x);
                        const maxX = Math.max(area.points[0].x, area.points[1].x);
                        const minY = Math.min(area.points[0].y, area.points[1].y);
                        const maxY = Math.max(area.points[0].y, area.points[1].y);
                        isInside = cellCenterX >= minX && cellCenterX <= maxX && cellCenterY >= minY && cellCenterY <= maxY;
                    } else if (area.type === 'circle' && area.center) {
                        const dist = Math.hypot(cellCenterX - area.center.x, cellCenterY - area.center.y);
                        isInside = dist <= (area.radius || 0);
                    } else if (area.type === 'polygon') {
                        isInside = pointInPolygon({ x: cellCenterX, y: cellCenterY }, area.points);
                    }
                    
                    if (isInside) {
                        const p1 = pointMap.get(`${Math.round(xCoords[c])},${Math.round(yCoords[r])}`);
                        const p2 = pointMap.get(`${Math.round(xCoords[c+1])},${Math.round(yCoords[r])}`);
                        const p3 = pointMap.get(`${Math.round(xCoords[c])},${Math.round(yCoords[r+1])}`);
                        const p4 = pointMap.get(`${Math.round(xCoords[c+1])},${Math.round(yCoords[r+1])}`);
                        
                        if (p1 && p2 && p3 && p4) {
                            const diff1 = p1.design - p1.existing;
                            const diff2 = p2.design - p2.existing;
                            const diff3 = p3.design - p3.existing;
                            const diff4 = p4.design - p4.existing;
                            const avgDiff = (diff1 + diff2 + diff3 + diff4) / 4;
                            const volumeCF = avgDiff * data.cellWidth * data.cellHeight;
                            const volumeCY = volumeCF / CUBIC_FEET_PER_YARD;

                            if (volumeCY < 0) {
                                results[area.label].cut += Math.abs(volumeCY);
                            } else {
                                results[area.label].fill += volumeCY;
                            }
                            assignedCells.add(cellKey);
                        }
                    }
                }
            }
        }

        for (let r = 0; r < data.rows - 1; r++) {
            for (let c = 0; c < data.cols - 1; c++) {
                const cellKey = `${c},${r}`;
                if (!assignedCells.has(cellKey)) {
                    const p1 = pointMap.get(`${Math.round(xCoords[c])},${Math.round(yCoords[r])}`);
                    const p2 = pointMap.get(`${Math.round(xCoords[c + 1])},${Math.round(yCoords[r])}`);
                    const p3 = pointMap.get(`${Math.round(xCoords[c])},${Math.round(yCoords[r + 1])}`);
                    const p4 = pointMap.get(`${Math.round(xCoords[c + 1])},${Math.round(yCoords[r + 1])}`);

                    if (p1 && p2 && p3 && p4) {
                        const avgDiff = ((p1.design - p1.existing) + (p2.design - p2.existing) + (p3.design - p3.existing) + (p4.design - p4.existing)) / 4;
                        const volumeCF = avgDiff * data.cellWidth * data.cellHeight;
                        const volumeCY = volumeCF / CUBIC_FEET_PER_YARD;

                        if (volumeCY < 0) {
                            results['Unidentified Area'].cut += Math.abs(volumeCY);
                        } else {
                            results['Unidentified Area'].fill += volumeCY;
                        }
                    }
                }
            }
        }

        let totalIdentifiedArea = 0;
        Object.values(results).forEach(v => { totalIdentifiedArea += v.area; });
        results['Unidentified Area'].area = Math.max(0, data.areas.total - totalIdentifiedArea);

        Object.values(results).forEach(v => v.net = v.fill - v.cut);
        setZonalResults(results);
    };

    const handleExportCSV = () => {
        if (!zonalResults) return;
        const headers = ["Takeoff Area", `Area (${areaUnit})`, "Cut (CY)", "Fill (CY)", "Net (CY)"];
        // @fix: Add type assertion to `vols` to resolve property access errors.
        const rows = Object.entries(zonalResults).map(([label, vols]: [string, { area: number; cut: number; fill: number; net: number }]) => {
            const convertedArea = areaUnit === 'Acres' ? vols.area / SF_PER_ACRE : (areaUnit === 'SY' ? vols.area / 9 : vols.area);
            return [label, convertedArea.toFixed(2), vols.cut.toFixed(2), vols.fill.toFixed(2), vols.net.toFixed(2)];
        });
        const csvContent = "data:text/csv;charset=utf-8," 
            + [headers, ...rows].map(e => e.join(",")).join("\n");
        
        const link = document.createElement("a");
        link.setAttribute("href", encodeURI(csvContent));
        link.setAttribute("download", "takeoff_markups.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleExportPDF = () => {
        if (!zonalResults) return;
        const doc = new jsPDF();
        doc.text("Takeoff Markups", 14, 20);
        doc.setFontSize(10);
        doc.text(new Date().toLocaleDateString(), 14, 26);
        
        // @fix: Add type assertion to `vols` to resolve property access errors.
        const tableData = Object.entries(zonalResults).map(([label, vols]: [string, { area: number; cut: number; fill: number; net: number }]) => {
            const convertedArea = areaUnit === 'Acres' ? vols.area / SF_PER_ACRE : (areaUnit === 'SY' ? vols.area / 9 : vols.area);
            return [label, convertedArea.toFixed(2), vols.cut.toFixed(2), vols.fill.toFixed(2), vols.net.toFixed(2)];
        });
        
        // @fix: Refactor to use a single reduce for performance and type safety.
        const { totalCut, totalFill, totalArea } = Object.values(zonalResults).reduce((totals: { totalCut: number, totalFill: number, totalArea: number }, vols) => {
            totals.totalCut += vols.cut;
            totals.totalFill += vols.fill;
            totals.totalArea += vols.area;
            return totals;
        }, { totalCut: 0, totalFill: 0, totalArea: 0 });
        const totalNet = totalFill - totalCut;
        const convertedTotalArea = areaUnit === 'Acres' ? totalArea / SF_PER_ACRE : (areaUnit === 'SY' ? totalArea / 9 : totalArea);


        autoTable(doc, {
            startY: 30,
            head: [['Takeoff Area', `Area (${areaUnit})`, 'Cut (CY)', 'Fill (CY)', 'Net (CY)']],
            body: tableData,
            foot: [['Total', convertedTotalArea.toFixed(2), totalCut.toFixed(2), totalFill.toFixed(2), totalNet.toFixed(2)]],
            footStyles: { fontStyle: 'bold' }
        });

        doc.save('takeoff_markups.pdf');
    };

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !data) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.setTransform(transform.scale, 0, 0, transform.scale, transform.offsetX, transform.offsetY);

        // Heatmap
        const xCoords = [...new Set(data.points.map(p => p.x))].sort((a, b) => a - b);
        const yCoords = [...new Set(data.points.map(p => p.y))].sort((a, b) => a - b);
        const pointMap: Map<string, GridPoint> = new Map(data.points.map(p => [`${p.x},${p.y}`, p]));

        const maxDiff = data.points.reduce((max, p) => Math.max(max, Math.abs(p.design - p.existing)), 0);
        
        for (let r = 0; r < data.rows - 1; r++) {
            for (let c = 0; c < data.cols - 1; c++) {
                const p1 = pointMap.get(`${xCoords[c]},${yCoords[r]}`);
                if (!p1) continue;
                const diff = p1.design - p1.existing;
                const intensity = Math.min(1, Math.abs(diff) / (maxDiff || 1));
                
                let color;
                if (diff < 0) { // Cut
                    color = `rgba(0, 0, 255, ${intensity * 0.7})`;
                } else { // Fill
                    color = `rgba(255, 0, 0, ${intensity * 0.7})`;
                }
                
                ctx.fillStyle = color;
                ctx.fillRect(xCoords[c], yCoords[r], data.cellWidth, data.cellHeight);
            }
        }
        
        // Markups
        data.markups?.forEach(path => {
            if (path.points.length < 2) return;
            ctx.beginPath();
            ctx.moveTo(path.points[0].x, path.points[0].y);
            path.points.forEach(p => ctx.lineTo(p.x, p.y));
            ctx.strokeStyle = path.color;
            ctx.lineWidth = path.lineWidth / transform.scale;
            ctx.stroke();
        });

        // Takeoff Areas
        data.takeoffAreas?.forEach(area => {
            ctx.beginPath();
            if (area.type === 'rectangle') {
                const w = area.points[1].x - area.points[0].x;
                const h = area.points[1].y - area.points[0].y;
                ctx.rect(area.points[0].x, area.points[0].y, w, h);
            } else if (area.type === 'circle' && area.center) {
                ctx.arc(area.center.x, area.center.y, area.radius || 0, 0, 2 * Math.PI);
            } else if (area.type === 'polygon') {
                ctx.moveTo(area.points[0].x, area.points[0].y);
                area.points.forEach(p => ctx.lineTo(p.x, p.y));
                ctx.closePath();
            }
            ctx.strokeStyle = '#f59e0b';
            ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
            ctx.lineWidth = 3 / transform.scale;
            ctx.fill();
            ctx.stroke();
            
            // @fix: Safely determine text anchor point for different area types to avoid errors on empty points array.
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset for text
            const textAnchorPoint = area.type === 'circle' ? area.center : (area.points && area.points.length > 0 ? area.points[0] : null);

            if (textAnchorPoint) {
                const textPos = { x: (textAnchorPoint.x * transform.scale) + transform.offsetX, y: (textAnchorPoint.y * transform.scale) + transform.offsetY };
                ctx.fillStyle = '#f59e0b';
                ctx.font = 'bold 14px sans-serif';
                ctx.fillText(area.label, textPos.x + 5, textPos.y + 15);
            }
            ctx.restore();
        });
        
        // Current drawing
        if (drawingShape) {
            ctx.beginPath();
            ctx.strokeStyle = '#FF00FF'; // Magenta for drawing
            ctx.lineWidth = 3 / transform.scale;
            ctx.setLineDash([6 / transform.scale, 3 / transform.scale]);
            if (drawingShape.type === 'rectangle') {
                const w = drawingShape.points[1].x - drawingShape.points[0].x;
                const h = drawingShape.points[1].y - drawingShape.points[0].y;
                ctx.rect(drawingShape.points[0].x, drawingShape.points[0].y, w, h);
            } else if (drawingShape.type === 'circle' && drawingShape.center) {
                const radius = Math.hypot(drawingShape.points[1].x - drawingShape.center.x, drawingShape.points[1].y - drawingShape.center.y);
                ctx.arc(drawingShape.center.x, drawingShape.center.y, radius, 0, 2*Math.PI);
            } else { // Pen or polygon
                ctx.moveTo(drawingShape.points[0].x, drawingShape.points[0].y);
                drawingShape.points.forEach(p => ctx.lineTo(p.x, p.y));
                if (mousePos && activeTool === 'polygon') {
                    ctx.lineTo(mousePos.x, mousePos.y);
                }
            }
            ctx.stroke();
            ctx.setLineDash([]);
        }

    }, [data, transform, drawingShape, mousePos, activeTool]);
    
    useEffect(() => {
        draw();
    }, [draw]);
    
    const handleRecenter = () => {
        const canvas = canvasRef.current;
        if (!canvas || !data) return;

        const imageWidth = data.cols * data.cellWidth;
        const imageHeight = data.rows * data.cellHeight;
        const scaleX = canvas.clientWidth / imageWidth;
        const scaleY = canvas.clientHeight / imageHeight;
        const newScale = Math.min(scaleX, scaleY) * 0.95; // 95% zoom

        const newOffsetX = (canvas.clientWidth - imageWidth * newScale) / 2;
        const newOffsetY = (canvas.clientHeight - imageHeight * newScale) / 2;

        setTransform({ scale: newScale, offsetX: newOffsetX, offsetY: newOffsetY });
    };

    useEffect(() => {
        if (data) {
            handleRecenter();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data?.points]);


    if (isLoading) {
        return <div className="p-8 text-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div><p>Processing data...</p></div>;
    }

    if (error) {
        return <div className="p-8 text-center text-red-500 bg-red-100 rounded-lg">{error}</div>;
    }
    
    if (!data) {
        return (
            <div className="p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg text-center">
                <h2 className="text-2xl font-bold mb-4">Mass Excavation</h2>
                <p className="mb-6 text-gray-600 dark:text-gray-400">Upload a CSV or PDF file with grid data to generate a cut/fill heatmap.<br/>Required columns: <code>x, y, existing, design</code></p>
                <div className="flex items-center justify-center gap-4">
                    <input type="file" id="grid-upload" className="hidden" accept=".csv,application/pdf" onChange={handleFileChange} />
                    <label htmlFor="grid-upload" className="px-6 py-3 font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer">
                        Upload Grid Data
                    </label>
                    <button onClick={handleLoadSampleData} className="px-6 py-3 font-semibold text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">
                        Load Sample Data
                    </button>
                </div>
            </div>
        );
    }
    
    const convertedCutArea = areaUnit === 'Acres' ? data.areas.cut / SF_PER_ACRE : (areaUnit === 'SY' ? data.areas.cut / 9 : data.areas.cut);
    const convertedFillArea = areaUnit === 'Acres' ? data.areas.fill / SF_PER_ACRE : (areaUnit === 'SY' ? data.areas.fill / 9 : data.areas.fill);

    return (
        <div className="flex flex-col h-full">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <StatCard title="Total Cut" value={data.volumes.cut.toLocaleString(undefined, { maximumFractionDigits: 0 })} unit="CY" colorClass="text-blue-500" />
                <StatCard title="Total Fill" value={data.volumes.fill.toLocaleString(undefined, { maximumFractionDigits: 0 })} unit="CY" colorClass="text-red-500" />
                <StatCard title="Net" value={data.volumes.net.toLocaleString(undefined, { maximumFractionDigits: 0 })} unit="CY" colorClass={data.volumes.net > 0 ? 'text-red-500' : 'text-blue-500'} />
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <div className="flex justify-between items-center">
                        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Cut / Fill Areas</h3>
                        <select value={areaUnit} onChange={e => setAreaUnit(e.target.value as any)} className="text-xs bg-transparent border-none focus:ring-0">
                            <option>Acres</option><option>SF</option><option>SY</option>
                        </select>
                    </div>
                    <p className="mt-1 text-xl font-semibold text-blue-500">{convertedCutArea.toFixed(2)} <span className="text-sm font-normal text-gray-500 dark:text-gray-400">{areaUnit} Cut</span></p>
                    <p className="mt-1 text-xl font-semibold text-red-500">{convertedFillArea.toFixed(2)} <span className="text-sm font-normal text-gray-500 dark:text-gray-400">{areaUnit} Fill</span></p>
                </div>
            </div>
            
            <div className="grid grid-cols-4 gap-4 flex-grow min-h-0">
                <div className="col-span-4 lg:col-span-3 flex flex-col min-h-0">
                     <div ref={toolbarRef} className="bg-white dark:bg-gray-800 p-2 rounded-t-lg border-b dark:border-gray-700 flex items-center justify-between gap-4 flex-wrap">
                         <div className="flex items-center gap-2">
                             <ToolButton icon="🖐" label="Pan" active={activeTool === 'pan'} onClick={() => { setActiveTool('pan'); setDrawingShape(null); }} />
                             <ToolButton icon="✒️" label="Pen" active={activeTool === 'pen'} onClick={() => { setActiveTool('pen'); setDrawingShape(null); }} />
                             <ToolButton icon="▭" label="Rectangle" active={activeTool === 'rectangle'} onClick={() => { setActiveTool('rectangle'); setDrawingShape(null); }} />
                             <ToolButton icon="○" label="Circle" active={activeTool === 'circle'} onClick={() => { setActiveTool('circle'); setDrawingShape(null); }} />
                             <ToolButton icon="⬠" label="Polygon" active={activeTool === 'polygon'} onClick={() => { setActiveTool('polygon'); setDrawingShape(null); }} />
                             <ToolButton icon="⟳" label="Recenter" active={false} onClick={handleRecenter} />
                         </div>
                        {activeTool === 'pen' && (
                             <div className="flex items-center gap-2">
                                 <label htmlFor="pen-color" className="text-xs">Color:</label>
                                 <input type="color" id="pen-color" value={penColor} onChange={e => setPenColor(e.target.value)} />
                                 <label htmlFor="pen-width" className="text-xs">Width:</label>
                                 <input type="range" id="pen-width" min="1" max="50" value={penWidth} onChange={e => setPenWidth(Number(e.target.value))} />
                             </div>
                        )}
                         <div className="flex items-center gap-2">
                            <button onClick={handleClearMarkups} className="px-2 py-1 text-xs text-red-700 bg-red-100 rounded hover:bg-red-200">Clear Markups</button>
                             <button onClick={handleClearTakeoffAreas} className="px-2 py-1 text-xs text-red-700 bg-red-100 rounded hover:bg-red-200">Clear Areas</button>
                         </div>
                    </div>
                    <div className="flex-grow bg-gray-200 dark:bg-gray-800 rounded-b-lg overflow-hidden relative">
                         <canvas ref={canvasRef} className="w-full h-full" onWheel={handleWheel} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onDoubleClick={handleDoubleClick} />
                    </div>
                </div>

                <div className="col-span-4 lg:col-span-1 flex flex-col gap-4">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
                        <h4 className="font-semibold mb-2">Cell Information</h4>
                        {selectedCell ? (
                             <div className="text-sm space-y-1">
                                <p><strong>Coords:</strong> ({selectedCell.coords.c}, {selectedCell.coords.r})</p>
                                <p><strong>Avg. Existing:</strong> {selectedCell.avgExisting.toFixed(2)}'</p>
                                <p><strong>Avg. Design:</strong> {selectedCell.avgDesign.toFixed(2)}'</p>
                                <p><strong>Avg. Depth:</strong> {selectedCell.depth.toFixed(2)}'</p>
                                <p><strong>Volume:</strong> {selectedCell.volume.toFixed(2)} CY ({selectedCell.volume > 0 ? 'Fill' : 'Cut'})</p>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-500">Click on a grid cell to see its details.</p>
                        )}
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 flex-grow flex flex-col">
                        <h4 className="font-semibold mb-2">Takeoff Markups</h4>
                        <button onClick={analyzeTakeoffAreas} className="w-full mb-3 py-2 px-4 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700">Calculate Area Volumes</button>
                        {zonalResults ? (
                            <div className="flex-grow overflow-y-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                                        <tr>
                                            <th className="py-2 px-3">Area</th>
                                            <th className="py-2 px-3">Area ({areaUnit})</th>
                                            <th className="py-2 px-3">Cut (CY)</th>
                                            <th className="py-2 px-3">Fill (CY)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {/* @fix: Add type assertion to `vols` to resolve property access errors. */}
                                        {Object.entries(zonalResults).map(([label, vols]: [string, { area: number; cut: number; fill: number; net: number; }]) => {
                                            const convertedArea = areaUnit === 'Acres' ? vols.area / SF_PER_ACRE : (areaUnit === 'SY' ? vols.area / 9 : vols.area);
                                            return (
                                                <tr key={label} className="border-b dark:border-gray-700">
                                                    <td className="py-2 px-3 font-medium">{label}</td>
                                                    <td className="py-2 px-3">{convertedArea.toFixed(2)}</td>
                                                    <td className="py-2 px-3 text-blue-600">{vols.cut.toFixed(2)}</td>
                                                    <td className="py-2 px-3 text-red-600">{vols.fill.toFixed(2)}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                                <div className="mt-4 flex gap-2">
                                    <button onClick={handleExportCSV} className="w-full py-1.5 px-3 text-xs bg-gray-200 rounded">Export CSV</button>
                                    <button onClick={handleExportPDF} className="w-full py-1.5 px-3 text-xs bg-gray-200 rounded">Export PDF</button>
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-500">Draw a takeoff area and click 'Calculate' to see results.</p>
                        )}
                    </div>
                </div>
            </div>
            
            {showLabelModal && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50">
                     <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
                        <h4 className="font-semibold mb-4">Label Takeoff Area</h4>
                        <input type="text" value={labelText} onChange={e => setLabelText(e.target.value)} placeholder="e.g., Building Pad" className="w-full p-2 border rounded" autoFocus/>
                        <div className="mt-4 flex justify-end gap-2">
                            <button onClick={() => { setShowLabelModal(false); setDrawingShape(null); }} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
                            <button onClick={handleSaveLabel} className="px-4 py-2 bg-blue-600 text-white rounded">Save</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const ToolButton: React.FC<{icon: string, label: string, active: boolean, onClick: () => void}> = ({ icon, label, active, onClick }) => (
    <button onClick={onClick} title={label} className={`p-2 rounded-md ${active ? 'bg-blue-600 text-white' : 'hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
        <span className="text-lg">{icon}</span>
    </button>
);
