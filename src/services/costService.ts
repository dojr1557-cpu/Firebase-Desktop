import type { PipeRun, MaterialTakeoffResult, UnitCosts, CostEstimate } from '../types';

export const calculateCostEstimate = (
    materials: MaterialTakeoffResult,
    pipeRuns: PipeRun[],
    unitCosts: UnitCosts
): CostEstimate => {
    if (pipeRuns.length === 0) {
        return {
            totalMaterialCost: 0,
            totalLaborCost: 0,
            totalCost: 0,
            costBreakdown: {
                excavation: 0,
                bedding: 0,
                backfill: 0,
                spoilDisposal: 0,
                pipeLabor: 0,
            },
        };
    }

    const totalVolumes = {
        excavation: materials.pipeTotal.excavation + materials.structureTotal.excavation,
        bedding: materials.pipeTotal.bedding + materials.structureTotal.bedding,
        backfill: materials.pipeTotal.backfill + materials.pipeTotal.premiumBackfill + materials.structureTotal.backfill,
        spoils: materials.pipeTotal.spoils + materials.structureTotal.spoils,
    };

    const costBreakdown = {
        excavation: totalVolumes.excavation * unitCosts.excavationPerCY,
        bedding: totalVolumes.bedding * unitCosts.beddingPerCY,
        backfill: totalVolumes.backfill * unitCosts.backfillPerCY,
        spoilDisposal: totalVolumes.spoils * unitCosts.spoilDisposalPerCY,
    };

    const totalMaterialCost =
        costBreakdown.excavation +
        costBreakdown.bedding +
        costBreakdown.backfill +
        costBreakdown.spoilDisposal;

    const totalLength = pipeRuns.reduce((sum, pipe) => sum + (Number(pipe.length) || 0), 0);
    const totalLaborCost = totalLength * unitCosts.pipeLaborPerLF;

    const totalCost = totalMaterialCost + totalLaborCost;
    
    // Add labor to breakdown for detailed view
    const fullBreakdown = {
      ...costBreakdown,
      pipeLabor: totalLaborCost
    };

    return {
        totalMaterialCost,
        totalLaborCost,
        totalCost,
        costBreakdown: fullBreakdown,
    };
};
