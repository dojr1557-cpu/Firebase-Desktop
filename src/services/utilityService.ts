import type { PipeRun, Analysis } from '../types';
import { PIPE_ODS_BY_MATERIAL_KEY } from '../constants';

export const lookupPipeOD = (size: string, materialKey: string): number | undefined => {
    if (!materialKey) return undefined;
    
    const pipeSizeStr = String(size).match(/\d+/)?.[0];
    if (!pipeSizeStr) return undefined;
    
    const odInches = PIPE_ODS_BY_MATERIAL_KEY[materialKey]?.[pipeSizeStr];
    return odInches ? odInches / 12 : undefined; // Convert to feet
};

export const autoFillOD = (pipeRuns: PipeRun[]): PipeRun[] => {
    return pipeRuns.map(pipe => {
        if (!pipe.od && pipe.size && pipe.material) {
            const foundOD = lookupPipeOD(pipe.size, pipe.material);
            if (foundOD) {
                return { ...pipe, od: foundOD };
            }
        }
        return pipe;
    });
};

export const analyzeProject = (pipeRuns: PipeRun[]): Analysis => {
    if (pipeRuns.length === 0) {
        return {
            totalPipes: 0,
            totalLength: 0,
            depthStats: { avg: 0, min: 0, max: 0 },
            pipeMaterials: {},
            lengthByMaterial: {},
            deepExcavations: [],
        };
    }

    const totalLength = pipeRuns.reduce((sum, pipe) => sum + (Number(pipe.length) || 0), 0);

    const depths = pipeRuns.map(p => p.trench_depth_avg || 0).filter(d => d > 0);
    const depthStats = {
        min: depths.length ? Math.min(...depths) : 0,
        max: depths.length ? Math.max(...depths) : 0,
        avg: depths.length ? depths.reduce((a, b) => a + b, 0) / depths.length : 0,
    };

    const pipeMaterials: Record<string, number> = {};
    const lengthByMaterial: Record<string, number> = {};
    
    pipeRuns.forEach(pipe => {
        const material = pipe.material || 'Unknown';
        pipeMaterials[material] = (pipeMaterials[material] || 0) + 1;
        lengthByMaterial[material] = (lengthByMaterial[material] || 0) + (Number(pipe.length) || 0);
    });

    const deepExcavations = pipeRuns
        .filter(pipe => (pipe.trench_depth_avg || 0) > 5.0)
        .map(pipe => pipe.item);

    return {
        totalPipes: pipeRuns.length,
        totalLength,
        depthStats,
        pipeMaterials,
        lengthByMaterial,
        deepExcavations,
    };
};
