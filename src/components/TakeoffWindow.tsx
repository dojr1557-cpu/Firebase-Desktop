import React, { useState, useRef, MouseEvent, WheelEvent, useEffect, useCallback, ChangeEvent } from 'react';
import type { ProjectSettings, ServiceType, PipeRun, PavingCurbItem, RestorationItem, PavingLayer } from '../types';
import { getSmartSnapPoint } from '../services/geminiService';

interface AreaTakeoffTool {
    name: string;
    target: 'paving' | 'restoration';
    itemType: string;
    surfaceType?: string; // For paving
    color: string;
}

const AREA_TOOLS: AreaTakeoffTool[] = [
    { name: 'Paving (Asphalt)', target: 'paving', itemType: 'Paving', surfaceType: 'Asphalt', color: '#333333' },
    { name: 'Paving (Concrete)', target: 'paving', itemType: 'Paving', surfaceType: 'Structural Concrete', color: '#ACACAC' },
    { name: 'Topsoil Respread', target: 'restoration', itemType: 'Topsoil Respread', color: '#A37453' },
    { name: 'Seeding & Mulch', target: 'restoration', itemType: 'Seeding & Mulching', color: '#6A994E' },
];

interface TakeoffWindowProps {
    settings: ProjectSettings;
    onAddPipeRun: (pipe: PipeRun) => void;
    onAddPavingCurbItem: (item: PavingCurbItem) => void;
    onAddRestorationItem: (item: RestorationItem) => void;
}

interface Point { x: number; y: number; }
type TakeoffMode = 'pan' | 'draw' | 'scale';
interface TakeoffShape {
    id: string;
    type: 'line' | 'polygon';
    color: string;
    points: Point[];
}

// Shoelace formula for polygon area
const calculatePolygonArea = (points: Point[]): number => {
    let area = 0;
    for (let i = 0; i < points.length; i++) {
        const j = (i + 1) % points.length;
        area += points[i].x * points[j].y;
        area -= points[j].x * points[i].y;
    }
    return Math.abs(area / 2);
};
const calculateDistance = (p1: Point, p2: Point): number => Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));


export const TakeoffWindow: React.FC<TakeoffWindowProps> = ({ settings, onAddPipeRun, onAddPavingCurbItem, onAddRestorationItem }) => {
    const [planImage, setPlanImage] = useState<string | null>(null);
    const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
    const [scale, setScale] = useState<{ pixels: number; feet: number } | null>(null);
    const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
    
    const [mode, setMode] = useState<TakeoffMode>('pan');
    const [activeTool, setActiveTool] = useState<ServiceType | AreaTakeoffTool | null>(null);

    const [drawingPoints, setDrawingPoints] = useState<Point[]>([]);
    const [drawnItems, setDrawnItems] = useState<TakeoffShape[]>([]);

    const [isPanning, setIsPanning] = useState(false);
    const [panStart, setPanStart] = useState({ x: 0, y: 0 });
    
    const [mousePos, setMousePos] = useState<Point | null>(null);
    const [isSpacePressed, setIsSpacePressed] = useState(false);
    
    const [isScaling, setIsScaling] = useState(false);
    const [scalePoints, setScalePoints] = useState<Point[]>([]);
    
    const [isSmartSnap, setIsSmartSnap] = useState(false);
    const [snapPoint, setSnapPoint] = useState<Point | null>(null);
    const snapRequestRef = useRef<number>(0);
    const imageRef = useRef<HTMLImageElement>(null);
    const viewportRef = useRef<HTMLDivElement>(null);

    const resetTools = () => {
        setMode('pan');
        setActiveTool(null);
        setDrawingPoints([]);
        setIsScaling(false);
        setScalePoints([]);
    };

    const screenToWorld = useCallback((p: Point): Point => {
        return {
            x: (p.x - transform.x) / transform.k,
            y: (p.y - transform.y) / transform.k,
        };
    }, [transform]);
    
    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    setImageSize({ width: img.width, height: img.height });
                    setPlanImage(event.target?.result as string);
                }
                img.src = event.target?.result as string;
            };
            reader.readAsDataURL(file);
        }
    };

    const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
        e.preventDefault();
        const { clientX, clientY, deltaY } = e;
        const viewport = viewportRef.current!;
        const rect = viewport.getBoundingClientRect();
        
        const zoomFactor = 1.1;
        const newScale = deltaY < 0 ? transform.k * zoomFactor : transform.k / zoomFactor;
        const clampedScale = Math.max(0.1, Math.min(newScale, 20));

        const mouseX = clientX - rect.left;
        const mouseY = clientY - rect.top;

        const newX = mouseX - (mouseX - transform.x) * (clampedScale / transform.k);
        const newY = mouseY - (mouseY - transform.y) * (clampedScale / transform.k);
        
        setTransform({ x: newX, y: newY, k: clampedScale });
    };

    const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
        if (e.button === 1 || isSpacePressed) { // Middle mouse or spacebar
            setIsPanning(true);
            setPanStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
        }
    };
    
    const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
        const viewport = viewportRef.current!;
        const rect = viewport.getBoundingClientRect();
        const screenPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        setMousePos(screenToWorld(screenPos));

        if (isPanning) {
            setTransform(t => ({ ...t, x: e.clientX - panStart.x, y: e.clientY - panStart.y }));
        }
        
        if (isSmartSnap && mode === 'draw' && imageRef.current && !isPanning) {
            handleSmartSnap(screenPos);
        } else {
            setSnapPoint(null);
        }
    };

    const handleMouseUp = (e: MouseEvent<HTMLDivElement>) => {
        setIsPanning(false);
        if (e.button !== 1 && !isSpacePressed) {
            handleClick(e);
        }
    };
    
    const handleSmartSnap = useCallback(async (screenPos: Point) => {
        const img = imageRef.current;
        if (!img) return;

        const reqId = Date.now();
        snapRequestRef.current = reqId;

        const CROP_SIZE = 50;
        const worldPos = screenToWorld(screenPos);
        
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = CROP_SIZE;
        tempCanvas.height = CROP_SIZE;
        const ctx = tempCanvas.getContext('2d')!;
        
        ctx.drawImage(img, worldPos.x - CROP_SIZE/2, worldPos.y - CROP_SIZE/2, CROP_SIZE, CROP_SIZE, 0, 0, CROP_SIZE, CROP_SIZE);
        
        const dataUrl = tempCanvas.toDataURL('image/jpeg');
        const snapResult = await getSmartSnapPoint(dataUrl);

        if (snapRequestRef.current === reqId && snapResult) {
            setSnapPoint({ x: worldPos.x - CROP_SIZE/2 + snapResult.x, y: worldPos.y - CROP_SIZE/2 + snapResult.y });
        } else {
            setSnapPoint(null);
        }
    }, [screenToWorld]);

    const handleClick = (e: MouseEvent<HTMLDivElement>) => {
        const viewport = viewportRef.current!;
        const rect = viewport.getBoundingClientRect();
        let worldPos = screenToWorld({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        
        if (snapPoint) {
            worldPos = snapPoint;
        }

        if (isScaling) {
            const newScalePoints = [...scalePoints, worldPos];
            setScalePoints(newScalePoints);
            if (newScalePoints.length === 2) {
                const distancePx = calculateDistance(newScalePoints[0], newScalePoints[1]);
                const distanceFt = prompt('Enter the known distance in feet for the selected length:');
                if (distanceFt && !isNaN(parseFloat(distanceFt))) {
                    setScale({ pixels: distancePx, feet: parseFloat(distanceFt) });
                }
                setIsScaling(false);
                setScalePoints([]);
                setMode('pan');
            }
        } else if (mode === 'draw' && activeTool) {
            const newPoints = [...drawingPoints, worldPos];
            
            if ('target' in activeTool) { // Area Tool
                if (newPoints.length > 2) {
                    const first = newPoints[0];
                    if (calculateDistance(first, worldPos) < 15 / transform.k) {
                        finishArea(newPoints);
                        return;
                    }
                }
                setDrawingPoints(newPoints);
            } else { // Line Tool
                if (newPoints.length === 2) {
                    finishLine(newPoints as [Point, Point]);
                } else {
                    setDrawingPoints(newPoints);
                }
            }
        }
    };
    
    const finishLine = (points: [Point, Point]) => {
        const tool = activeTool as ServiceType;
        const lengthPx = calculateDistance(points[0], points[1]);
        const lengthFt = scale ? (lengthPx / scale.pixels) * scale.feet : lengthPx;

        const newPipe: PipeRun = {
            item: `pipe-${Date.now()}`, type: tool.name, length: Math.round(lengthFt),
            tc1: '0', inv1: 0, tc2: '0', inv2: 0, size: '', material: '',
            isConsistentDepth: true, consistentDepth: 3,
            bedding_below: tool.trenchDefaults.defaultBeddingDepth, workspace: tool.trenchDefaults.defaultWorkspace,
            trenchProtection: 'none', needsAdjustment: true,
        };
        onAddPipeRun(newPipe);
        setDrawnItems(prev => [...prev, { id: `item-${Date.now()}`, type: 'line', color: tool.color, points }]);
        setDrawingPoints([]);
    };
    
    const finishArea = (points: Point[]) => {
        const tool = activeTool as AreaTakeoffTool;
        const areaPx = calculatePolygonArea(points);
        const areaSqFt = scale ? areaPx / Math.pow(scale.pixels / scale.feet, 2) : areaPx;

        if (tool.target === 'paving') {
            const defaultBaseLayer: PavingLayer = { id: `layer-${Date.now()}`, materialId: settings.aggregates[0]?.id || '', depth: 6, fluffFactor: 0.10 };
            const newItem: PavingCurbItem = {
                id: `pc-${Date.now()}`, itemType: tool.itemType as any, surfaceType: tool.surfaceType,
                description: `Takeoff - ${tool.name}`, area: Math.round(areaSqFt), depth: 4, unit: 'SF', baseLayers: [defaultBaseLayer],
            };
            onAddPavingCurbItem(newItem);
        } else {
            const newItem: RestorationItem = {
                id: `resto-${Date.now()}`, itemType: tool.itemType, description: `Takeoff - ${tool.name}`,
                quantity: Math.round(areaSqFt / 9), unit: 'SY',
            };
            onAddRestorationItem(newItem);
        }
        setDrawnItems(prev => [...prev, { id: `item-${Date.now()}`, type: 'polygon', color: tool.color, points }]);
        setDrawingPoints([]);
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => { if (e.key === ' ') setIsSpacePressed(true); if (e.key === 'Escape') resetTools(); };
        const handleKeyUp = (e: KeyboardEvent) => { if (e.key === ' ') setIsSpacePressed(false); };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    const currentLength = scale && drawingPoints.length === 1 && mousePos ? (calculateDistance(drawingPoints[0], mousePos) / scale.pixels) * scale.feet : 0;
    const currentArea = scale && drawingPoints.length > 1 && mousePos ? calculatePolygonArea([...drawingPoints, mousePos]) / Math.pow(scale.pixels / scale.feet, 2) : 0;

    return (
        <div className="flex flex-col h-screen bg-gray-200 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
             <header className="bg-white dark:bg-gray-800 shadow-md p-3 space-y-3">
                 <div className="flex items-center space-x-2 flex-wrap">
                    <h2 className="text-md font-bold mr-4 ml-2 border-r pr-4 dark:border-gray-600">Line Takeoff</h2>
                    {settings.serviceTypes.map(st => (
                        <button key={st.id} onClick={() => { resetTools(); setActiveTool(st); setMode('draw'); }}
                            className={`px-3 py-2 text-sm font-medium rounded-md border-2 transition-all ${activeTool?.name === st.name ? 'text-white shadow-lg' : 'text-gray-700 dark:text-gray-200'}`}
                            style={{ borderColor: st.color, backgroundColor: activeTool?.name === st.name ? st.color : 'transparent' }} >
                            {st.name}
                        </button>
                    ))}
                </div>
                <div className="flex items-center space-x-2 flex-wrap pt-3 border-t dark:border-gray-600">
                    <h2 className="text-md font-bold mr-4 ml-2 border-r pr-4 dark:border-gray-600">Area Takeoff</h2>
                    {AREA_TOOLS.map(tool => (
                        <button key={tool.name} onClick={() => { resetTools(); setActiveTool(tool); setMode('draw'); }}
                             className={`px-3 py-2 text-sm font-medium rounded-md border-2 transition-all ${activeTool?.name === tool.name ? 'text-white shadow-lg' : 'text-gray-700 dark:text-gray-200'}`}
                             style={{ borderColor: tool.color, backgroundColor: activeTool?.name === tool.name ? tool.color : 'transparent' }} >
                            {tool.name}
                        </button>
                    ))}
                </div>
                <div className="flex items-center space-x-4 flex-wrap pt-3 border-t dark:border-gray-600">
                    <input type="file" id="plan-upload" className="hidden" accept="image/png, image/jpeg" onChange={handleFileChange} />
                    <label htmlFor="plan-upload" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer">Upload Plan</label>
                    <button onClick={() => { setIsScaling(true); setMode('scale'); setScalePoints([]); }} className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700">Set Scale</button>
                    <label className="flex items-center space-x-2 cursor-pointer">
                        <input type="checkbox" checked={isSmartSnap} onChange={(e) => setIsSmartSnap(e.target.checked)} className="h-4 w-4 rounded text-indigo-600 focus:ring-indigo-500" />
                        <span className="text-sm font-medium">AI Smart Snap</span>
                    </label>
                </div>
            </header>
            <div 
                ref={viewportRef}
                onWheel={handleWheel}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                className={`flex-1 m-4 rounded-lg relative overflow-hidden bg-gray-500 dark:bg-gray-700 ${isSpacePressed ? 'cursor-grab' : (mode === 'draw' || mode === 'scale' ? 'cursor-crosshair' : 'cursor-default')}`}
            >
                <div className="absolute inset-0" style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`, transformOrigin: '0 0' }}>
                    {planImage && <img ref={imageRef} src={planImage} alt="Plan Sheet" className="absolute top-0 left-0" style={{ imageRendering: 'pixelated' }} />}
                    <svg className="absolute top-0 left-0 overflow-visible" width={imageSize.width} height={imageSize.height}>
                         {drawnItems.map(item => {
                            if (item.type === 'line') return <line key={item.id} x1={item.points[0].x} y1={item.points[0].y} x2={item.points[1].x} y2={item.points[1].y} stroke={item.color} strokeWidth="3" />;
                            if (item.type === 'polygon') return <polygon key={item.id} points={item.points.map(p => `${p.x},${p.y}`).join(' ')} fill={`${item.color}80`} stroke={item.color} strokeWidth="2" />;
                            return null;
                        })}
                        {drawingPoints.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4/transform.k} fill={activeTool?.color} stroke="white" strokeWidth={2/transform.k} />)}
                        {drawingPoints.length > 0 && mousePos && activeTool && (
                            activeTool && 'target' in activeTool ? // Area tool
                                <polyline points={[...drawingPoints.map(p => `${p.x},${p.y}`), `${mousePos.x},${mousePos.y}`].join(' ')} fill="none" stroke={activeTool.color} strokeWidth={2/transform.k} strokeDasharray="5,5" />
                                : // Line tool
                                <line x1={drawingPoints[0].x} y1={drawingPoints[0].y} x2={mousePos.x} y2={mousePos.y} stroke={activeTool?.color} strokeWidth={2/transform.k} strokeDasharray="5,5" />
                        )}
                        {scalePoints.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={5/transform.k} fill="rgba(0, 255, 0, 0.8)" /> )}
                        {snapPoint && <circle cx={snapPoint.x} cy={snapPoint.y} r={8/transform.k} fill="none" stroke="magenta" strokeWidth={3/transform.k} />}
                    </svg>
                </div>
                {!planImage && <div className="absolute inset-0 flex items-center justify-center text-white text-2xl font-semibold pointer-events-none select-none">Upload a Plan to Begin Takeoff</div>}
            </div>
            <footer className="bg-white dark:bg-gray-800 shadow-inner p-2 text-sm flex justify-between items-center">
                <div>
                    <span>Tool: </span>
                    <span className="font-semibold">{activeTool?.name || (isScaling ? 'Set Scale' : 'Pan')}</span>
                </div>
                 {scale && activeTool && mode==='draw' && (
                    <div className="text-blue-600 dark:text-blue-400 font-mono">
                        {currentLength > 0 && `Length: ${currentLength.toFixed(2)} ft`}
                        {currentArea > 0 && `Area: ${currentArea.toFixed(2)} SF`}
                    </div>
                )}
                <div>
                    <span>Scale: </span>
                    <span className="font-semibold">{scale ? `1" = ${(scale.feet / scale.pixels * 72).toFixed(1)}'` : 'Not Set'}</span>
                </div>
            </footer>
        </div>
    );
};
