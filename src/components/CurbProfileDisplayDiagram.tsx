import React from 'react';
import type { CurbDefinition } from '../types';

// This is a simplified fallback for custom curbs.
const CustomCurbDiagram: React.FC<{ definition: CurbDefinition }> = ({ definition }) => {
    const { dimensions: d } = definition;
    const SVG_WIDTH = 280;
    const SVG_HEIGHT = 220;
    const PADDING = 40;

    if (!d.width || !d.height) {
        return <p>Invalid Dimensions</p>;
    }

    const scale = Math.min((SVG_WIDTH - 2 * PADDING) / d.width, (SVG_HEIGHT - 2 * PADDING) / d.height);
    const w = d.width * scale;
    const h = d.height * scale;

    const vbWidth = SVG_WIDTH;
    const vbHeight = SVG_HEIGHT;
    const vbX = -PADDING;
    const vbY = -SVG_HEIGHT + PADDING;
    const viewBox = `${vbX} ${vbY} ${vbWidth} ${vbHeight}`;
    
    const transformX = (SVG_WIDTH - w) / 2 - PADDING;
    const transformY = -(SVG_HEIGHT - h) / 2 - PADDING;

    return (
        <svg viewBox={viewBox} width={SVG_WIDTH} height={SVG_HEIGHT} className="overflow-visible">
            <g transform={`translate(${transformX}, ${transformY})`}>
                <rect x="0" y={-h} width={w} height={h} className="fill-current text-gray-400 dark:text-gray-500 stroke-current text-gray-600 dark:text-gray-400" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                <g className="text-xs font-sans fill-current text-gray-800 dark:text-gray-200" stroke="none">
                    {/* Height */}
                    <line x1={-5} y1={0} x2={-5} y2={-h} stroke="currentColor" strokeWidth="0.5"/>
                    <text x={-10} y={-h/2} textAnchor="end" dominantBaseline="middle">{d.height}"</text>
                    {/* Width */}
                    <line x1={0} y1={5} x2={w} y2={5} stroke="currentColor" strokeWidth="0.5"/>
                    <text x={w/2} y={15} textAnchor="middle" dominantBaseline="hanging">{d.width}"</text>
                </g>
            </g>
        </svg>
    );
};

export const CurbProfileDisplayDiagram: React.FC<{ definition: CurbDefinition | undefined }> = ({ definition }) => {
    const containerClasses = "w-full h-[220px] flex items-center justify-center bg-gray-200 dark:bg-gray-700 rounded-md overflow-hidden p-2";

    if (!definition) {
        return <div className={containerClasses}><p>No profile selected</p></div>;
    }

    if (definition.diagramUrl) {
        return (
            <div className={containerClasses}>
                <img 
                    src={definition.diagramUrl} 
                    alt={`${definition.name} profile diagram`}
                    className="max-w-full max-h-full object-contain"
                />
            </div>
        );
    }
    
    // Fallback for custom curbs without a pre-made diagram
    return (
        <div className={containerClasses}>
            <CustomCurbDiagram definition={definition} />
        </div>
    );
};
