import React from 'react';
import type { CurbDefinition } from '../types';

interface CurbProfileDiagramProps {
    definition: CurbDefinition;
    onDimensionChange: (field: keyof CurbDefinition['dimensions'], value: string) => void;
    isEditing: boolean;
}

const DimensionInput: React.FC<{
    value: number;
    onChange: (value: string) => void;
    isEditing: boolean;
    style: React.CSSProperties;
    className?: string;
}> = ({ value, onChange, isEditing, style, className }) => (
    <div style={style} className={`absolute ${className}`}>
        {isEditing ? (
            <input
                type="number"
                value={value}
                onChange={e => onChange(e.target.value)}
                onClick={e => e.stopPropagation()}
                className="w-12 text-center text-sm bg-white dark:bg-gray-800 border border-blue-500 rounded-md p-0.5"
            />
        ) : (
            <span className="text-sm font-semibold px-1 py-0.5 bg-white/80 dark:bg-gray-800/80 rounded">{value}"</span>
        )}
    </div>
);

const EditableCurbDiagram: React.FC<CurbProfileDiagramProps> = ({ definition, onDimensionChange, isEditing }) => {
    const { dimensions: d } = definition;
    const MAX_DIM_W = 250;
    const MAX_DIM_H = 180;

    const scaleFactor = Math.min(MAX_DIM_W / (d.width || 1), MAX_DIM_H / (d.height || 1));
    const scale = (val?: number) => (val || 0) * scaleFactor;

    let path = '';
    const w = scale(d.width);
    const h = scale(d.height);
    const tw = scale(d.topWidth);
    const viewBox = `0 -${h} ${w} ${h}`;
    
    // Y coordinates are negative because SVG origin is top-left
    if (d.gutterWidth && d.height && d.gutterHeight) { // Gutter type curb
        const gw_scaled = scale(d.gutterWidth);
        const gh_scaled = scale(d.gutterHeight);
        const tw_scaled = scale(d.topWidth || (d.width - d.gutterWidth));
        const curbWidth_scaled = w - gw_scaled;
        const slopeRise_scaled = d.gutterSlopeRatio ? gw_scaled / d.gutterSlopeRatio : 0;
        path = `M 0,0 L 0,${-gh_scaled} L ${curbWidth_scaled},${-h} L ${curbWidth_scaled + tw_scaled},${-h} L ${w},${-slopeRise_scaled} L ${w},0 Z`;
    } else { // Standard or barrier curb (trapezoid)
        const xOffset = (w - tw) / 2;
        path = `M 0,0 L ${xOffset},${-h} L ${xOffset + tw},${-h} L ${w},0 Z`;
    }
    
    const renderDimensions = () => {
        return (
            <>
                {/* Height */}
                <DimensionInput value={d.height} onChange={v => onDimensionChange('height', v)} isEditing={isEditing} style={{ top: `calc(50% - ${h/2}px)`, left: -45, transform: 'translateY(-50%)' }} />
                <div style={{ top: `calc(50% - ${h/2}px)`, left: -10, height: h, width: '1px' }} className="absolute bg-gray-500"></div>

                {/* Width */}
                <DimensionInput value={d.width} onChange={v => onDimensionChange('width', v)} isEditing={isEditing} style={{ bottom: -30, left: '50%', transform: 'translateX(-50%)' }} />
                <div style={{ bottom: -5, left: 0, width: w, height: '1px' }} className="absolute bg-gray-500"></div>
                
                {d.topWidth != null && (
                     <>
                        <DimensionInput value={d.topWidth} onChange={v => onDimensionChange('topWidth', v)} isEditing={isEditing} style={{ top: -h - 30, left: `${(w - tw)/2 + tw/2}px`, transform: 'translateX(-50%)' }} />
                         <div style={{ top: -h - 5, left: `${(w-tw)/2}px`, width: tw, height: '1px' }} className="absolute bg-gray-500"></div>
                     </>
                )}
            </>
        )
    }

    return (
        <div className="w-full h-[220px] p-2 flex items-center justify-center bg-gray-200 dark:bg-gray-700 rounded-md">
            <div className="relative" style={{ width: w, height: h }}>
                <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="none" style={{overflow: 'visible'}}>
                    <path d={path} fill="#a0aec0" stroke="#4a5568" strokeWidth="1" vectorEffect="non-scaling-stroke"/>
                </svg>
                <div className="absolute inset-0">
                    {renderDimensions()}
                </div>
            </div>
        </div>
    );
};


export const CurbProfileDiagram: React.FC<CurbProfileDiagramProps> = (props) => {
    const { definition, isEditing } = props;

    // For standard, non-editable views, show the clean image if available
    if (!isEditing && definition.diagramUrl) {
        return (
            <div className="w-full h-[220px] flex items-center justify-center bg-gray-200 dark:bg-gray-700 rounded-md overflow-hidden p-2">
                <img 
                    src={definition.diagramUrl} 
                    alt={`${definition.name} profile diagram`}
                    className="max-w-full max-h-full object-contain"
                />
            </div>
        );
    }

    // For custom/editable curbs, use the interactive SVG diagram.
    return <EditableCurbDiagram {...props} />;
};
