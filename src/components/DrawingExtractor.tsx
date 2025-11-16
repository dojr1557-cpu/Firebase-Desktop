import React, { useState, useRef, useEffect, useCallback, ChangeEvent } from 'react';
import type { PipeRun } from '../types';
import { extractPipesFromDrawing } from '../services/geminiService';

interface DrawingExtractorProps {
    onSave: (pipes: Partial<PipeRun>[]) => void;
}

interface Point { x: number; y: number; }
interface SelectionRect { start: Point; end: Point; }

declare const pdfjsLib: any;
if (typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js`;
}

export const DrawingExtractor: React.FC<DrawingExtractorProps> = ({ onSave }) => {
    const [planCanvas, setPlanCanvas] = useState<HTMLCanvasElement | null>(null);
    const [pdfDoc, setPdfDoc] = useState<any | null>(null);
    const [pageNum, setPageNum] = useState(1);

    const [selection, setSelection] = useState<SelectionRect | null>(null);
    const [isSelecting, setIsSelecting] = useState(false);
    const [extractedPipes, setExtractedPipes] = useState<Partial<PipeRun>[]>([]);
    const [selectedToImport, setSelectedToImport] = useState<Record<number, boolean>>({});
    
    const [isLoading, setIsLoading] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [transform, setTransform] = useState({ scale: 1, offsetX: 0, offsetY: 0 });
    const [isPanning, setIsPanning] = useState(false);
    const [lastMousePos, setLastMousePos] = useState<Point>({ x: 0, y: 0 });

    const screenToWorld = useCallback((p: Point): Point => {
        return {
            x: (p.x - transform.offsetX) / transform.scale,
            y: (p.y - transform.offsetY) / transform.scale,
        };
    }, [transform]);

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        ctx.setTransform(transform.scale, 0, 0, transform.scale, transform.offsetX, transform.offsetY);

        if (planCanvas) {
            ctx.drawImage(planCanvas, 0, 0);
        }

        if (selection) {
            ctx.strokeStyle = 'rgba(255, 0, 0, 0.7)';
            ctx.lineWidth = 2 / transform.scale;
            ctx.fillStyle = 'rgba(255, 0, 0, 0.1)';
            const { start, end } = selection;
            const rect = {
                x: Math.min(start.x, end.x),
                y: Math.min(start.y, end.y),
                w: Math.abs(start.x - end.x),
                h: Math.abs(start.y - end.y)
            };
            ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
            ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
        }
    }, [planCanvas, selection, transform]);
    
    useEffect(() => {
        draw();
    }, [draw]);

    const resetForNewFile = () => {
        setPlanCanvas(null);
        setPdfDoc(null);
        setPageNum(1);
        setSelection(null);
        setIsSelecting(false);
        setExtractedPipes([]);
        setSelectedToImport({});
        setIsLoading(false);
        setIsAnalyzing(false);
        setError(null);
        setTransform({ scale: 1, offsetX: 0, offsetY: 0 });
        setIsPanning(false);
    };

    const renderPdfPage = async (pdf: any, num: number) => {
        setIsLoading(true);
        const page = await pdf.getPage(num);
        const viewport = page.getViewport({ scale: 2.0 }); // Render at higher resolution
        const canvas = document.createElement('canvas');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        const context = canvas.getContext('2d')!;
        
        const renderContext = {
            canvasContext: context,
            viewport: viewport
        };
        await page.render(renderContext).promise;
        
        setPlanCanvas(canvas);
        
        const mainCanvas = canvasRef.current!;
        if(mainCanvas) {
            const scale = Math.min(mainCanvas.clientWidth / canvas.width, mainCanvas.clientHeight / canvas.height) * 0.9;
            setTransform({
                scale,
                offsetX: (mainCanvas.clientWidth - canvas.width * scale) / 2,
                offsetY: (mainCanvas.clientHeight - canvas.height * scale) / 2
            });
        }
        setIsLoading(false);
    };

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        resetForNewFile();
        setIsLoading(true);

        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    canvas.getContext('2d')!.drawImage(img, 0, 0);
                    setPlanCanvas(canvas);

                    const mainCanvas = canvasRef.current!;
                     if (mainCanvas) {
                        const scale = Math.min(mainCanvas.clientWidth / img.width, mainCanvas.clientHeight / img.height) * 0.9;
                        setTransform({
                            scale,
                            offsetX: (mainCanvas.clientWidth - img.width * scale) / 2,
                            offsetY: (mainCanvas.clientHeight - img.height * scale) / 2
                        });
                    }
                    setIsLoading(false);
                }
                img.src = event.target?.result as string;
            };
            reader.readAsDataURL(file);
        } else if (file.type === 'application/pdf') {
            const reader = new FileReader();
            reader.onload = async (event) => {
                const typedarray = new Uint8Array(event.target?.result as ArrayBuffer);
                try {
                    const loadingTask = pdfjsLib.getDocument(typedarray);
                    const pdf = await loadingTask.promise;
                    setPdfDoc(pdf);
                    setPageNum(1);
                    await renderPdfPage(pdf, 1);
                } catch (pdfError) {
                    console.error("Error loading PDF:", pdfError);
                    setError("Could not load PDF file. It may be corrupted or in an unsupported format.");
                    setIsLoading(false);
                }
            };
            reader.readAsArrayBuffer(file);
        } else {
            setError("Unsupported file type. Please upload an image or a PDF.");
            setIsLoading(false);
        }
    };
    
    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const pos = { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY };
        if (e.button === 1 || e.metaKey || e.ctrlKey) { // Middle mouse or cmd/ctrl for panning
            setIsPanning(true);
            setLastMousePos(pos);
        } else {
            setIsSelecting(true);
            const worldPos = screenToWorld(pos);
            setSelection({ start: worldPos, end: worldPos });
        }
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const pos = { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY };
        if (isPanning) {
            const dx = pos.x - lastMousePos.x;
            const dy = pos.y - lastMousePos.y;
            setTransform(prev => ({ ...prev, offsetX: prev.offsetX + dx, offsetY: prev.offsetY + dy }));
            setLastMousePos(pos);
        } else if (isSelecting) {
            const worldPos = screenToWorld(pos);
            setSelection(prev => prev ? { ...prev, end: worldPos } : null);
        }
    };

    const handleMouseUp = () => {
        setIsPanning(false);
        setIsSelecting(false);
    };

    const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
        e.preventDefault();
        const { offsetX, offsetY, deltaY } = e.nativeEvent;
        const zoomFactor = 1.1;
        const newScale = deltaY < 0 ? transform.scale * zoomFactor : transform.scale / zoomFactor;
        const clampedScale = Math.max(0.1, Math.min(newScale, 10));

        const newOffsetX = offsetX - (offsetX - transform.offsetX) * (clampedScale / transform.scale);
        const newOffsetY = offsetY - (offsetY - transform.offsetY) * (clampedScale / transform.scale);
        
        setTransform({ scale: clampedScale, offsetX: newOffsetX, offsetY: newOffsetY });
    };

    const handleAnalyze = async () => {
        if (!selection || !planCanvas) return;
        setIsAnalyzing(true);
        setError(null);
        setExtractedPipes([]);

        try {
            const rect = {
                x: Math.min(selection.start.x, selection.end.x),
                y: Math.min(selection.start.y, selection.end.y),
                w: Math.abs(selection.start.x - selection.end.x),
                h: Math.abs(selection.start.y - selection.end.y)
            };
            
            if (rect.w < 10 || rect.h < 10) throw new Error("Selection is too small.");

            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = rect.w;
            tempCanvas.height = rect.h;
            const ctx = tempCanvas.getContext('2d')!;
            ctx.drawImage(planCanvas, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
            const dataUrl = tempCanvas.toDataURL('image/png');

            const results = await extractPipesFromDrawing(dataUrl);
            setExtractedPipes(results);
            setSelectedToImport(results.reduce((acc, _, index) => ({ ...acc, [index]: true }), {}));
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleAddToProject = () => {
        const pipesToSave = extractedPipes.filter((_, index) => selectedToImport[index]);
        if (pipesToSave.length > 0) {
            onSave(pipesToSave);
            setExtractedPipes([]);
            setSelectedToImport({});
            setSelection(null);
        }
    };
    
    const changePage = (offset: number) => {
        const newPageNum = pageNum + offset;
        if (pdfDoc && newPageNum > 0 && newPageNum <= pdfDoc.numPages) {
            setPageNum(newPageNum);
            renderPdfPage(pdfDoc, newPageNum);
        }
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-full bg-gray-100 dark:bg-gray-800 rounded-lg p-8">
                <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
                <p className="mt-4 font-semibold">Processing file...</p>
            </div>
        );
    }

    if (!planCanvas) {
        return (
            <div className="flex flex-col items-center justify-center h-full bg-gray-100 dark:bg-gray-800 rounded-lg p-8">
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-4">AI Drawing Extractor</h2>
                <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">Upload a plan sheet (PNG, JPG, PDF) to begin.</p>
                <input type="file" id="plan-upload-extractor" className="hidden" accept="image/*,application/pdf" onChange={handleFileChange} />
                <label htmlFor="plan-upload-extractor" className="px-8 py-4 text-lg font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer">
                    Upload Plan
                </label>
                 {error && <p className="mt-4 text-red-500">{error}</p>}
            </div>
        );
    }
    
    return (
        <div className="flex h-full gap-6">
            <div className="flex-grow flex flex-col">
                <div className="p-2 bg-white dark:bg-gray-800 rounded-t-lg border-b dark:border-gray-700 text-sm flex justify-center items-center gap-4">
                    <span>Drag to select. Ctrl/Cmd+Drag or Middle Mouse to Pan. Scroll to Zoom.</span>
                     {pdfDoc && (
                        <div className="flex items-center gap-2 border-l pl-4 dark:border-gray-600">
                            <button onClick={() => changePage(-1)} disabled={pageNum <= 1} className="px-2 py-1 rounded disabled:opacity-50 hover:bg-gray-200 dark:hover:bg-gray-700">&#8592;</button>
                            <span>Page {pageNum} of {pdfDoc.numPages}</span>
                            <button onClick={() => changePage(1)} disabled={pageNum >= pdfDoc.numPages} className="px-2 py-1 rounded disabled:opacity-50 hover:bg-gray-200 dark:hover:bg-gray-700">&#8594;</button>
                        </div>
                    )}
                </div>
                <div className="flex-grow bg-gray-300 dark:bg-gray-900/50 rounded-b-lg overflow-hidden">
                    <canvas 
                        ref={canvasRef} 
                        className="w-full h-full cursor-crosshair" 
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onWheel={handleWheel}
                    />
                </div>
            </div>
            <div className="w-1/3 max-w-md flex flex-col bg-white dark:bg-gray-800 rounded-lg shadow-lg">
                <h3 className="text-xl font-semibold p-4 border-b dark:border-gray-700">Analysis & Results</h3>
                <div className="p-4">
                    <button
                        onClick={handleAnalyze}
                        disabled={!selection || isAnalyzing}
                        className="w-full px-4 py-3 text-md font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400"
                    >
                        {isAnalyzing ? 'Analyzing...' : 'Analyze Selection'}
                    </button>
                </div>
                {error && <p className="p-4 text-red-500">{error}</p>}
                <div className="flex-grow overflow-y-auto p-4 space-y-3">
                    {extractedPipes.map((pipe, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 bg-gray-100 dark:bg-gray-700/50 rounded-md">
                            <input 
                                type="checkbox" 
                                className="mt-1 h-4 w-4 rounded" 
                                checked={!!selectedToImport[index]}
                                onChange={(e) => setSelectedToImport(prev => ({...prev, [index]: e.target.checked}))}
                            />
                            <div className="text-sm">
                                <p><strong>Length:</strong> {pipe.length} ft</p>
                                <p><strong>Size:</strong> {pipe.size}"</p>
                                <p><strong>Material:</strong> {pipe.material}</p>
                                {pipe.description && <p><strong>Desc:</strong> {pipe.description}</p>}
                            </div>
                        </div>
                    ))}
                </div>
                {extractedPipes.length > 0 && (
                    <div className="p-4 border-t dark:border-gray-700">
                         <button
                            onClick={handleAddToProject}
                            className="w-full px-4 py-3 text-md font-medium text-white bg-green-600 rounded-md hover:bg-green-700"
                        >
                            Add Selected to Project
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};