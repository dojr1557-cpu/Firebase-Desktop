import type { Structure, PavingCurbItem, BoxCulvert, ProjectSettings } from '../types';

/**
 * Calculates the total surface area of all permanent improvements.
 * This is used to subtract from the total project area to find the restoration area.
 * @returns Total improvement area in Square Feet.
 */
export const calculateImprovementArea = (
    structures: Structure[],
    pavingCurbItems: PavingCurbItem[],
    boxCulverts: BoxCulvert[],
    settings: ProjectSettings
): number => {
    let totalArea = 0;

    // 1. Paving and Curb Items
    pavingCurbItems.forEach(item => {
        if (item.itemType === 'Paving' || item.itemType === 'Other') {
            totalArea += item.area ?? 0;
        } else if (item.itemType === 'Curb' || item.itemType === 'Barrier Wall') {
            const curbDef = settings.curbDefinitions.find(c => c.id === item.curbDefinitionId);
            if (curbDef) {
                const widthInFeet = (curbDef.dimensions.width || 0) / 12;
                totalArea += (item.length ?? 0) * widthInFeet;
            }
        }
    });

    // 2. Structures
    structures.forEach(structure => {
        let footprint = 0;
        if (structure.shape === 'round' && structure.diameter && structure.wallThickness) {
            const extRadius = (structure.diameter / 2) + structure.wallThickness;
            footprint = Math.PI * Math.pow(extRadius, 2);
        } else if (structure.shape === 'rectangular' && structure.length && structure.width && structure.wallThickness) {
            const extLength = structure.length + (2 * structure.wallThickness);
            const extWidth = structure.width + (2 * structure.wallThickness);
            footprint = extLength * extWidth;
        }
        totalArea += footprint;
    });

    // 3. Box Culverts
    boxCulverts.forEach(culvert => {
        const footprint = culvert.length * (culvert.span + (2 * culvert.wallThickness));
        totalArea += footprint;
    });

    return totalArea;
};
