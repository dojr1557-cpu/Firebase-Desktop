import React from 'react';
import type { BoxCulvert } from '../types';
import { OSHA_SOIL_SLOPES } from '../constants';

interface BoxCulvertDiagramProps {
    culvert: BoxCulvert;
}

export const BoxCulvertDiagram: React.FC<BoxCulvertDiagramProps> = ({ culvert }) => {
    const {
        span, rise, wallThickness, topSlabThickness, bottomSlabThickness,
        beddingDepth, coverDepth, workspace, trenchProtection, soilType
    } = culvert;

    const SVG_WIDTH = 400;
    const SVG_HEIGHT = 300;
    const PADDING = 20;

    const extWidth = span + 2 * wallThickness;
    const extHeight = rise + topSlabThickness + bottomSlabThickness;
    
    let trenchBottomWidth = extWidth + 2 * workspace;
    let trenchTopWidth = trenchBottomWidth;
    const trenchTotalDepth = extHeight + beddingDepth + coverDepth;

    if (trenchProtection === 'sloping' && soilType) {
        const slopeRatio = OSHA_SOIL_SLOPES[soilType];
        trenchTopWidth = trenchBottomWidth + 2 * (trenchTotalDepth * slopeRatio);
    }
    
    const totalDiagramWidth = trenchTopWidth;
    const totalDiagramHeight = trenchTotalDepth;

    if (!totalDiagramWidth || !totalDiagramHeight) {
        return <div className="w-full h-full flex items-center justify-center bg-gray-200 dark:bg-gray-700 rounded-md"><p>Enter dimensions to see diagram.</p></div>
    }

    const scale = Math.min((SVG_WIDTH - 2 * PADDING) / totalDiagramWidth, (SVG_HEIGHT - 2 * PADDING) / totalDiagramHeight);

    const s = (val: number) => val * scale;

    const trenchPath = `
        M ${s(-trenchTopWidth / 2)}, ${s(coverDepth)}
        L ${s(-trenchBottomWidth / 2)}, ${s(coverDepth + extHeight + beddingDepth)}
        L ${s(trenchBottomWidth / 2)}, ${s(coverDepth + extHeight + beddingDepth)}
        L ${s(trenchTopWidth / 2)}, ${s(coverDepth)}
    `;
    
    const culvertX = s(-extWidth / 2);
    const culvertY = s(coverDepth);
    const culvertWidth = s(extWidth);
    const culvertHeight = s(extHeight);

    const beddingX = s(-trenchBottomWidth / 2);
    const beddingY = s(coverDepth + extHeight);
    const beddingWidth = s(trenchBottomWidth);
    const beddingHeight = s(beddingDepth);

    return (
        <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-lg p-2">
            <svg width={SVG_WIDTH} height={SVG_HEIGHT} viewBox={`${-SVG_WIDTH/2} 0 ${SVG_WIDTH} ${SVG_HEIGHT}`} className="overflow-visible">
                {/* Ground Surface */}
                <line x1={-SVG_WIDTH/2} y1={s(coverDepth)} x2={s(-trenchTopWidth/2)} y2={s(coverDepth)} className="stroke-current text-green-600" strokeWidth="2" />
                <line x1={s(trenchTopWidth/2)} y1={s(coverDepth)} x2={SVG_WIDTH/2} y2={s(coverDepth)} className="stroke-current text-green-600" strokeWidth="2" />
                <text x="0" y={s(coverDepth) - 5} textAnchor="middle" className="text-xs fill-current text-gray-600 dark:text-gray-300">Ground Surface</text>

                {/* Trench */}
                <path d={trenchPath} className="fill-none stroke-current text-yellow-700" strokeDasharray="4 2" strokeWidth="1" />

                {/* Bedding */}
                <rect x={beddingX} y={beddingY} width={beddingWidth} height={beddingHeight} className="fill-current text-yellow-600/30" />
                <text x="0" y={beddingY + beddingHeight/2} textAnchor="middle" dominantBaseline="middle" className="text-[10px] fill-current text-yellow-800">Bedding ({beddingDepth}')</text>
                
                {/* Concrete Culvert (Outer) */}
                <rect x={culvertX} y={culvertY} width={culvertWidth} height={culvertHeight} className="fill-current text-gray-500" />
                
                {/* Concrete Culvert (Inner Void) */}
                <rect x={s(-span/2)} y={s(coverDepth + topSlabThickness)} width={s(span)} height={s(rise)} className="fill-current text-gray-100 dark:text-gray-800" />
            
                {/* Dimension Lines */}
                <g className="text-xs fill-current text-gray-700 dark:text-gray-200" stroke="currentColor" strokeWidth="0.5">
                    {/* Span */}
                    <line x1={s(-span/2)} y1={s(coverDepth + topSlabThickness + rise/2)} x2={s(span/2)} y2={s(coverDepth + topSlabThickness + rise/2)} />
                    <text x="0" y={s(coverDepth + topSlabThickness + rise/2) - 4} textAnchor="middle">{span}' Span</text>
                    {/* Rise */}
                    <line x1={s(span/2) + 5} y1={s(coverDepth + topSlabThickness)} x2={s(span/2) + 5} y2={s(coverDepth + topSlabThickness + rise)} />
                    <text x={s(span/2) + 8} y={s(coverDepth + topSlabThickness + rise/2)} dominantBaseline="middle" writingMode="vertical-rl" textAnchor="middle">{rise}' Rise</text>
                    {/* Cover */}
                    <line x1={s(extWidth/2) + 15} y1="0" x2={s(extWidth/2) + 15} y2={s(coverDepth)} />
                    <text x={s(extWidth/2) + 18} y={s(coverDepth/2)} dominantBaseline="middle" writingMode="vertical-rl" textAnchor="middle">{coverDepth}' Cover</text>
                     {/* Workspace */}
                    <line x1={s(extWidth/2)} y1={s(trenchTotalDepth) + 5} x2={s(trenchBottomWidth/2)} y2={s(trenchTotalDepth) + 5} />
                    <text x={s(extWidth/2 + workspace/2)} y={s(trenchTotalDepth) + 15} textAnchor="middle">{workspace}' Workspace</text>
                </g>
            </svg>
        </div>
    );
};
