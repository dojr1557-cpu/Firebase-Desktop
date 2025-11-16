import type { PipeRun, Structure, ProjectSettings, MaterialVolumes, MaterialTakeoffResult, PavingCurbItem, BoxCulvert, Bridge, RestorationItem, AggregateTakeoff, PavingLayer, CurbDefinition, BridgeComponent } from '../types';
import { OSHA_SOIL_SLOPES } from '../constants';

// --- Helper Functions ---

const ftToCy = (ft3: number): number => ft3 / 27;
const inchesToFeet = (inches: number): number => inches / 12;

const getTrenchSlope = (soilType: 'A' | 'B' | 'C' | undefined): number => {
    if (!soilType) return 0;
    return OSHA_SOIL_SLOPES[soilType] || 0;
};

const calculateTrenchVolume = (pipe: PipeRun, settings: ProjectSettings): MaterialVolumes => {
    const trenchVolumes: MaterialVolumes = {
        excavation: 0,
        bedding: 0,
        backfill: 0,
        spoils: 0,
        premiumBackfill: 0,
    };

    const avgDepth = pipe.trench_depth_avg || 0;
    if (avgDepth <= 0 || !pipe.length || pipe.length <= 0) return trenchVolumes;

    const pipeOD = pipe.od || (pipe.size ? inchesToFeet(Number(pipe.size)) + 0.2 : 0);
    const serviceType = settings.serviceTypes.find(st => st.name === pipe.type);
    const beddingDepth = pipe.bedding_below ?? serviceType?.trenchDefaults.defaultBeddingDepth ?? settings.defaultBeddingDepth;

    let trenchWidth: number;
    let sideSlopeVolume = 0;

    if (pipe.trenchProtection === 'sloping') {
        const slope = getTrenchSlope(pipe.soilType);
        if (slope > 0) {
            const topWidth = pipeOD + (2 * avgDepth * slope);
            trenchWidth = (topWidth + pipeOD) / 2; // Average width
            sideSlopeVolume = ftToCy(slope * avgDepth * avgDepth * pipe.length);
        }
        trenchWidth = pipeOD + 2; // Fallback if slope is 0
    } else if (pipe.trenchProtection === 'trench-box') {
        const wall = pipe.wallThickness ? inchesToFeet(pipe.wallThickness) : inchesToFeet(6);
        const spreader = pipe.spreaderWidth || 4;
        trenchWidth = spreader + (2 * wall);
    } else { // 'none' or undefined
        const workspace = pipe.workspace ?? serviceType?.trenchDefaults.defaultWorkspace ?? 3;
        trenchWidth = pipeOD + (2 * workspace);
    }

    const totalTrenchVolumeFt3 = avgDepth * trenchWidth * pipe.length;
    const totalExcavationCY = ftToCy(totalTrenchVolumeFt3) + sideSlopeVolume;

    const beddingVolumeFt3 = beddingDepth * trenchWidth * pipe.length;
    const beddingCY = ftToCy(beddingVolumeFt3);

    const pipeDisplacementFt3 = (Math.PI * Math.pow(pipeOD / 2, 2)) * pipe.length;
    const pipeDisplacementCY = ftToCy(pipeDisplacementFt3);

    let premiumBackfillCY = 0;
    const premiumBackfillLength = pipe.premiumBackfillLength || 0;
    if (premiumBackfillLength > 0 && pipe.length > 0) {
        const premiumRatio = Math.min(premiumBackfillLength / pipe.length, 1);
        const backfillAbovePipeCY = totalExcavationCY - beddingCY - pipeDisplacementCY;
        premiumBackfillCY = backfillAbovePipeCY * premiumRatio;
        trenchVolumes.premiumBackfill = premiumBackfillCY;
    }
    
    const normalBackfillCY = totalExcavationCY - beddingCY - pipeDisplacementCY - premiumBackfillCY;

    trenchVolumes.excavation = totalExcavationCY;
    trenchVolumes.bedding = beddingCY;
    trenchVolumes.backfill = normalBackfillCY;
    trenchVolumes.spoils = totalExcavationCY - pipeDisplacementCY; // Spoils are what's left after accounting for pipe volume

    return trenchVolumes;
};

export const calculateSingleStructureVolumes = (structure: Structure, settings: ProjectSettings): MaterialVolumes => {
    const structureVolumes: MaterialVolumes = {
        excavation: 0, bedding: 0, backfill: 0, spoils: 0, premiumBackfill: 0, concrete: 0 
    };
    
    const depth = structure.depth || (structure.topElevation - structure.invertElevation);
    if (isNaN(depth) || depth <= 0) return structureVolumes;

    const workspace = 2; // 2ft workspace around
    let excavationFootprintArea: number;
    let structureVolumeFt3 = 0;

    if (structure.isBoxCulvert && structure.span && structure.rise) {
        const length = structure.length ?? 1; // Assume unit length if not defined
        const wall = structure.wallThickness ?? 1; // Assume 1ft walls
        const base = structure.baseThickness ?? 1;
        const top = structure.topSlabThickness ?? 1;

        const outerWidth = structure.span + 2 * wall;
        const outerHeight = structure.rise + base + top;
        excavationFootprintArea = (outerWidth + 2 * workspace) * (length + 2 * workspace);
        structureVolumeFt3 = (outerWidth * outerHeight * length) - (structure.span * structure.rise * length);
        
    } else if (structure.shape === 'round' && structure.diameter) {
        const excavationDiameter = structure.diameter + 2 * workspace;
        excavationFootprintArea = Math.PI * Math.pow(excavationDiameter / 2, 2);
        
        const wall = structure.wallThickness ?? inchesToFeet(8);
        const base = structure.baseThickness ?? inchesToFeet(12);
        const innerDiameter = structure.diameter - 2 * wall;
        structureVolumeFt3 = (Math.PI * Math.pow(structure.diameter / 2, 2) * (depth - base)) - (Math.PI * Math.pow(innerDiameter/2, 2) * (depth - base));
        structureVolumeFt3 += Math.PI * Math.pow(structure.diameter / 2, 2) * base; // Add base volume

    } else if (structure.shape === 'rectangular' && structure.length && structure.width) {
        excavationFootprintArea = (structure.length + 2 * workspace) * (structure.width + 2 * workspace);
        
        const wall = structure.wallThickness ?? 1;
        const base = structure.baseThickness ?? 1;
        const innerLength = structure.length - 2 * wall;
        const innerWidth = structure.width - 2 * wall;
        structureVolumeFt3 = ((structure.length * structure.width) - (innerLength * innerWidth)) * (depth - base);
        structureVolumeFt3 += (structure.length * structure.width * base); // Add base volume

    } else {
        return structureVolumes; // Not enough info
    }

    const totalExcavationFt3 = excavationFootprintArea * depth;
    const totalExcavationCY = ftToCy(totalExcavationFt3);
    const structureVolumeCY = ftToCy(structureVolumeFt3);

    structureVolumes.excavation = totalExcavationCY;
    structureVolumes.concrete = structureVolumeCY;
    structureVolumes.backfill = totalExcavationCY - structureVolumeCY;
    structureVolumes.spoils = totalExcavationCY - structureVolumeCY;

    return structureVolumes;
}

const calculatePavingTakeoff = (item: PavingCurbItem, settings: ProjectSettings): Record<string, any> => {
    let concreteCY = 0;
    let surfaceCY = 0;
    const baseAggregates: Record<string, AggregateTakeoff> = {};
    let rebarLF = 0;
    let rebarChairs = 0;
    let underdrainPipeLF = 0;
    const curbDefs = settings.curbDefinitions;

    // Paving & Flatwork
    if (item.area && item.depth) {
        const areaSF = item.area;
        const depthFT = inchesToFeet(item.depth);
        const volumeCY = ftToCy(areaSF * depthFT);

        if (item.surfaceType === 'Concrete') {
            concreteCY += volumeCY;
        } else {
            surfaceCY += volumeCY; // Asphalt, Pavers, etc.
        }
        
        if(item.hasReinforcement && item.rebarSize && item.rebarSpacingX && item.rebarSpacingY) {
            const spacingX_ft = inchesToFeet(item.rebarSpacingX);
            const spacingY_ft = inchesToFeet(item.rebarSpacingY);
            const numBarsX = Math.ceil(Math.sqrt(areaSF) / spacingY_ft);
            const numBarsY = Math.ceil(Math.sqrt(areaSF) / spacingX_ft);
            const totalLengthX = numBarsX * Math.sqrt(areaSF);
            const totalLengthY = numBarsY * Math.sqrt(areaSF);
            rebarLF += totalLengthX + totalLengthY;

            if(item.chairSpacing) {
                rebarChairs += Math.ceil(areaSF / item.chairSpacing);
            }
        }
    }

    // Curb
    if (item.length && item.curbDefinitionId) {
        const definition = curbDefs.find(c => c.id === item.curbDefinitionId);
        if (definition) {
            concreteCY += definition.volumePerLF * item.length;
            if(definition.hasReinforcement && definition.rebarLFPerLF) {
                rebarLF += definition.rebarLFPerLF * item.length;
            }
            if(definition.chairsPerLF) {
                rebarChairs += definition.chairsPerLF * item.length;
            }
        }
    }
    
    // Unified Base Layers
    item.baseLayers?.forEach(layer => {
        const agg = settings.aggregates.find(a => a.id === layer.materialId);
        if (!agg || !item.area) return;
        
        const depthFT = inchesToFeet(layer.depth);
        const fluffFactor = layer.fluffFactor || 0;
        const volumeSF = item.area; // Use item area for base
        const compactVolumeCY = ftToCy(volumeSF * depthFT);
        const looseVolumeCY = compactVolumeCY * (1 + fluffFactor);
        
        if (!baseAggregates[agg.name]) {
            baseAggregates[agg.name] = { volume: 0, weight: 0 };
        }
        baseAggregates[agg.name].volume += looseVolumeCY;
        baseAggregates[agg.name].weight += looseVolumeCY * agg.unitWeight;
    });
    
    // Curb underdrain
    if(item.hasCurbUnderdrain && item.curbUnderdrainPipeSize && item.length) {
        underdrainPipeLF += item.length;
        // Underdrain aggregate can be calculated here if needed
    }

    return { concreteCY, surfaceCY, baseAggregates, rebarLF, rebarChairs, underdrainPipeLF };
}

export const calculateSingleBoxCulvertVolumes = (culvert: BoxCulvert, settings: ProjectSettings): MaterialVolumes => {
     const volumes: MaterialVolumes = {
        excavation: 0, bedding: 0, backfill: 0, spoils: 0, premiumBackfill: 0, concrete: 0
    };

    const { length, span, rise, wallThickness, topSlabThickness, bottomSlabThickness, beddingDepth, coverDepth, workspace } = culvert;
    
    const outerWidth = span + 2 * wallThickness;
    const outerHeight = rise + topSlabThickness + bottomSlabThickness;
    const totalDepth = outerHeight + beddingDepth + coverDepth;

    let trenchWidth: number;
    let sideSlopeVolume = 0;

    if (culvert.trenchProtection === 'sloping') {
        const slope = getTrenchSlope(culvert.soilType);
        if (slope > 0) {
            const topTrenchWidth = outerWidth + 2 * workspace + (2 * totalDepth * slope);
            trenchWidth = (topTrenchWidth + outerWidth + 2 * workspace) / 2;
            sideSlopeVolume = ftToCy(slope * totalDepth * totalDepth * length);
        } else {
             trenchWidth = outerWidth + 2 * workspace; // Fallback
        }
    } else { // 'none'
        trenchWidth = outerWidth + 2 * workspace;
    }

    const totalExcavationFt3 = totalDepth * trenchWidth * length;
    const totalExcavationCY = ftToCy(totalExcavationFt3) + sideSlopeVolume;

    const beddingCY = ftToCy(beddingDepth * trenchWidth * length);

    const concreteVolumeFt3 = ((outerWidth * outerHeight) - (span * rise)) * length;
    const concreteCY = ftToCy(concreteVolumeFt3);

    const backfillCY = totalExcavationCY - concreteCY - beddingCY;
    const spoilsCY = totalExcavationCY - concreteCY; // Spoils are excavation minus what is permanently placed

    volumes.excavation = totalExcavationCY;
    volumes.bedding = beddingCY;
    volumes.concrete = concreteCY;
    volumes.backfill = backfillCY;
    volumes.spoils = spoilsCY;

    return volumes;
}

const calculateBoxCulvertTakeoff = (culvert: BoxCulvert, settings: ProjectSettings): MaterialVolumes => {
    return calculateSingleBoxCulvertVolumes(culvert, settings);
}

export const calculateSingleBridgeComponentVolumes = (comp: BridgeComponent, bridge: Bridge): { concreteCY: number, formworkSF: number, rebarLBS: number, steelTONS: number } => {
    let concreteCY = 0;
    let formworkSF = 0;
    let rebarLBS = 0;
    let steelTONS = 0;
    let volumeFt3 = 0;
    let currentFormworkSF = 0;

    switch (comp.type) {
        case 'abutment':
            const stemwallVol = comp.stemwallLength * comp.stemwallHeight * comp.stemwallThickness;
            const footingVol = comp.footingLength * comp.footingWidth * comp.footingThickness;
            const wingwallVol = comp.wingwallLength * comp.wingwallHeight * comp.wingwallThickness * 2; // Both sides
            volumeFt3 = stemwallVol + footingVol + wingwallVol;
            // Simplified formwork calculation
            currentFormworkSF = (comp.stemwallLength * comp.stemwallHeight * 2) + (comp.footingLength * comp.footingThickness * 2) + (comp.footingWidth * comp.footingThickness * 2);
            break;
        case 'pier':
            const capVol = comp.capLength * comp.capWidth * comp.capHeight;
            const columnsVol = comp.columns.reduce((sum, col) => {
                if (col.shape === 'round' && col.diameter) {
                    return sum + (Math.PI * Math.pow(col.diameter / 2, 2) * col.height);
                } else if (col.shape === 'rectangular' && col.width && col.length) {
                    return sum + (col.width * col.length * col.height);
                }
                return sum;
            }, 0);
            volumeFt3 = capVol + columnsVol;
             currentFormworkSF = (comp.capLength * comp.capHeight * 2) + (comp.capWidth * comp.capHeight * 2);
            break;
        case 'deck':
            volumeFt3 = bridge.length * bridge.width * comp.thickness;
            currentFormworkSF = bridge.length * bridge.width; // Bottom of deck
            break;
        case 'girder':
            if (comp.girderType === 'steel' && comp.weightPerLF) {
                steelTONS += (comp.weightPerLF * comp.length * comp.count) / 2000;
            } else if (comp.girderType === 'precast') {
                // Simplified precast volume
                const area = (comp.beamTopWidth + comp.beamBottomWidth) / 2 * comp.beamHeight;
                volumeFt3 = area * comp.length * comp.count;
            }
            break;
        case 'parapet':
            volumeFt3 = comp.length * comp.height * comp.thickness;
            currentFormworkSF = comp.length * comp.height * 2; // Both sides
            break;
         case 'approach-slab':
            volumeFt3 = comp.length * comp.width * comp.thickness;
            currentFormworkSF = comp.length * comp.width * 2; // Top and bottom
            break;
    }
    const volumeCY = ftToCy(volumeFt3);
    concreteCY += volumeCY;
    formworkSF += currentFormworkSF;
    rebarLBS += volumeCY * comp.rebarDensity; // LBS

    return { concreteCY, formworkSF, rebarLBS, steelTONS };
}


const calculateBridgeTakeoff = (bridge: Bridge): { concreteCY: number, formworkSF: number, rebarLBS: number, steelTONS: number } => {
    let concreteCY = 0;
    let formworkSF = 0;
    let rebarLBS = 0;
    let steelTONS = 0;

    bridge.components.forEach(comp => {
        const componentVolumes = calculateSingleBridgeComponentVolumes(comp, bridge);
        concreteCY += componentVolumes.concreteCY;
        formworkSF += componentVolumes.formworkSF;
        rebarLBS += componentVolumes.rebarLBS;
        steelTONS += componentVolumes.steelTONS;
    });

    return { concreteCY, formworkSF, rebarLBS, steelTONS };
}

// --- Main Service Function ---

export const calculateMaterialsTakeoff = (
    pipeRuns: PipeRun[],
    structures: Structure[],
    boxCulverts: BoxCulvert[],
    pavingCurbItems: PavingCurbItem[],
    restorationItems: RestorationItem[],
    bridges: Bridge[],
    settings: ProjectSettings
): MaterialTakeoffResult => {

    const result: MaterialTakeoffResult = {
        pipeTotal: { excavation: 0, bedding: 0, backfill: 0, spoils: 0, premiumBackfill: 0 },
        structureTotal: { excavation: 0, bedding: 0, backfill: 0, spoils: 0, premiumBackfill: 0, concrete: 0 },
        boxCulvertTotal: { excavation: 0, bedding: 0, backfill: 0, spoils: 0, premiumBackfill: 0, concrete: 0 },
        bridgeTotal: { concreteCY: 0, formworkSF: 0, rebarLBS: 0, steelTONS: 0 },
        pavingAndCurbTotal: { concreteCY: 0, surfaceCY: 0, baseAggregates: {}, reinforcementSF: 0, underdrainPipeLF: 0, rebarLF: 0, rebarChairs: 0 },
        byPipeType: {},
        byStructureType: {},
        byBoxCulvert: {},
        byBridge: {},
        aggregates: {},
        totalUnderdrainPipeLF: 0,
        summary: { excavationCY: 0, concreteCY: 0, backfillCY: 0, asphaltTONS: 0, aggregateTONS: 0 }
    };

    // 1. Pipe Runs
    pipeRuns.forEach(pipe => {
        const volumes = calculateTrenchVolume(pipe, settings);
        result.pipeTotal.excavation += volumes.excavation;
        result.pipeTotal.bedding += volumes.bedding;
        result.pipeTotal.backfill += volumes.backfill;
        result.pipeTotal.spoils += volumes.spoils;
        result.pipeTotal.premiumBackfill += volumes.premiumBackfill;

        if (!result.byPipeType[pipe.material]) {
            result.byPipeType[pipe.material] = { excavation: 0, bedding: 0, backfill: 0, spoils: 0, premiumBackfill: 0 };
        }
        result.byPipeType[pipe.material].excavation += volumes.excavation;
        result.byPipeType[pipe.material].bedding += volumes.bedding;
        result.byPipeType[pipe.material].backfill += volumes.backfill;

        const beddingAgg = settings.aggregates.find(a => a.name === pipe.beddingMaterial);
        if (beddingAgg) {
             if (!result.aggregates[beddingAgg.name]) result.aggregates[beddingAgg.name] = { volume: 0, weight: 0 };
             result.aggregates[beddingAgg.name].volume += volumes.bedding;
             result.aggregates[beddingAgg.name].weight += volumes.bedding * beddingAgg.unitWeight;
        }
    });

    // 2. Structures
    structures.forEach(structure => {
        const volumes = calculateSingleStructureVolumes(structure, settings);
        result.structureTotal.excavation += volumes.excavation;
        result.structureTotal.concrete += volumes.concrete ?? 0;
        result.structureTotal.backfill += volumes.backfill;
        result.structureTotal.spoils += volumes.spoils;

        const key = structure.structureType || 'Unknown Structure';
        if (!result.byStructureType[key]) {
            result.byStructureType[key] = { excavation: 0, bedding: 0, backfill: 0, spoils: 0, premiumBackfill: 0, concrete: 0 };
        }
        result.byStructureType[key].excavation += volumes.excavation;
        result.byStructureType[key].concrete! += volumes.concrete ?? 0;
        result.byStructureType[key].backfill += volumes.backfill;
    });

    // 3. Paving and Curb
    pavingCurbItems.forEach(item => {
        const calcs = calculatePavingTakeoff(item, settings);
        result.pavingAndCurbTotal.concreteCY += calcs.concreteCY;
        result.pavingAndCurbTotal.surfaceCY += calcs.surfaceCY;
        result.pavingAndCurbTotal.rebarLF += calcs.rebarLF;
        result.pavingAndCurbTotal.rebarChairs += calcs.rebarChairs;
        result.pavingAndCurbTotal.underdrainPipeLF += calcs.underdrainPipeLF;
        
        Object.entries(calcs.baseAggregates).forEach(([aggName, takeoff]) => {
            if (!result.aggregates[aggName]) {
                result.aggregates[aggName] = { volume: 0, weight: 0 };
            }
            result.aggregates[aggName].volume += (takeoff as AggregateTakeoff).volume;
            result.aggregates[aggName].weight += (takeoff as AggregateTakeoff).weight;
        });
    });

    // 4. Box Culverts
    boxCulverts.forEach(culvert => {
        const volumes = calculateBoxCulvertTakeoff(culvert, settings);
        result.boxCulvertTotal.excavation += volumes.excavation;
        result.boxCulvertTotal.bedding += volumes.bedding;
        result.boxCulvertTotal.backfill += volumes.backfill;
        result.boxCulvertTotal.spoils += volumes.spoils;
        result.boxCulvertTotal.concrete += volumes.concrete ?? 0;

        const key = culvert.description || culvert.id;
        result.byBoxCulvert[key] = volumes;

        const beddingAgg = settings.aggregates.find(a => a.id === culvert.beddingMaterialId);
        if (beddingAgg) {
             if (!result.aggregates[beddingAgg.name]) result.aggregates[beddingAgg.name] = { volume: 0, weight: 0 };
             result.aggregates[beddingAgg.name].volume += volumes.bedding;
             result.aggregates[beddingAgg.name].weight += volumes.bedding * beddingAgg.unitWeight;
        }
    });
    
    // 5. Bridges
    bridges.forEach(bridge => {
        const calcs = calculateBridgeTakeoff(bridge);
        result.bridgeTotal.concreteCY += calcs.concreteCY;
        result.bridgeTotal.formworkSF += calcs.formworkSF;
        result.bridgeTotal.rebarLBS += calcs.rebarLBS;
        result.bridgeTotal.steelTONS += calcs.steelTONS;
        result.byBridge[bridge.name] = calcs;
    });

    // 6. Restoration Items (for aggregates like riprap)
    restorationItems.forEach(item => {
        if (item.riprapDefinitionId) {
            const riprapDef = settings.riprapDefinitions.find(r => r.id === item.riprapDefinitionId);
            if (riprapDef) {
                const volume = item.quantity * (item.thickness ? inchesToFeet(item.thickness) : 1); // Assume 1ft thick if not specified
                const volumeCY = ftToCy(volume);
                const weightTONS = volumeCY * riprapDef.unitWeight;
                if (!result.aggregates[riprapDef.name]) {
                    result.aggregates[riprapDef.name] = { volume: volumeCY, weight: weightTONS };
                } else {
                    result.aggregates[riprapDef.name].volume += volumeCY;
                    result.aggregates[riprapDef.name].weight += weightTONS;
                }
            }
        }
    });

    // 7. Final Summary Aggregation
    result.summary.excavationCY = result.pipeTotal.excavation + result.structureTotal.excavation + result.boxCulvertTotal.excavation;
    result.summary.concreteCY = (result.structureTotal.concrete ?? 0) + result.pavingAndCurbTotal.concreteCY + (result.boxCulvertTotal.concrete ?? 0) + result.bridgeTotal.concreteCY;
    result.summary.backfillCY = result.pipeTotal.backfill + result.structureTotal.backfill + result.boxCulvertTotal.backfill;
    result.summary.asphaltTONS = result.pavingAndCurbTotal.surfaceCY * 1.5; // Approx conversion
    result.summary.aggregateTONS = Object.values(result.aggregates).reduce((total, agg) => total + (agg as AggregateTakeoff).weight, 0);
    result.totalUnderdrainPipeLF = (result.pipeTotal.underdrainPipeLF || 0) + (result.pavingAndCurbTotal.underdrainPipeLF || 0);

    return result;
};
