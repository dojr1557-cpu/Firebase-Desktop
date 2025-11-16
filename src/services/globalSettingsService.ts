import type { GlobalSettings, LibraryMaterial, TakeoffScopes } from '../types';
import { STATE_DOT_AGGREGATES, DEFAULT_RIPRAP_DEFINITIONS, DEFAULT_CURB_DEFINITIONS } from '../constants';

const GLOBAL_STORAGE_KEY = 'pipeBeddingGlobalSettings';

const getDefaultScopes = (): TakeoffScopes => ({
    utilities: true,
    structures: true,
    boxCulverts: false,
    bridges: false,
    massExcavation: false,
    restoration: true,
    environmental: true,
    pavingCurb: true,
});

const getDefaultMaterials = (): LibraryMaterial[] => {
    const materials: LibraryMaterial[] = [];

    // Add Ohio aggregates
    const ohioAggregates = STATE_DOT_AGGREGATES['Ohio'] || [];
    ohioAggregates.forEach((agg, index) => {
        materials.push({
            ...agg,
            id: `agg-global-default-${index}`,
            materialType: 'aggregate'
        });
    });

    // Add default riprap
    DEFAULT_RIPRAP_DEFINITIONS.forEach(rr => {
        materials.push({
            ...rr,
            materialType: 'riprap'
        });
    });

    // Add default curbs
    DEFAULT_CURB_DEFINITIONS.forEach(curb => {
        materials.push({
            ...curb,
            materialType: 'curb'
        });
    });
    
    return materials;
};

export const loadGlobalSettings = (): GlobalSettings => {
    try {
        const serializedState = localStorage.getItem(GLOBAL_STORAGE_KEY);
        if (serializedState === null) {
            return { 
                materials: getDefaultMaterials(),
                defaultScopes: getDefaultScopes(),
            };
        }
        
        const loaded: any = JSON.parse(serializedState);

        // --- Migration Logic ---
        if ((loaded.aggregates || loaded.riprapDefinitions || loaded.curbDefinitions) && !loaded.materials) {
            const migratedMaterials: LibraryMaterial[] = [];

            (loaded.aggregates || []).forEach((agg: any) => {
                migratedMaterials.push({ ...agg, materialType: 'aggregate' });
            });
            (loaded.riprapDefinitions || []).forEach((riprap: any) => {
                migratedMaterials.push({ ...riprap, materialType: 'riprap' });
            });
            (loaded.curbDefinitions || []).forEach((curb: any) => {
                migratedMaterials.push({ ...curb, materialType: 'curb' });
            });

            const newSettings: GlobalSettings = { 
                materials: migratedMaterials,
                defaultScopes: loaded.defaultScopes || getDefaultScopes(),
            };
            saveGlobalSettings(newSettings); // Save migrated data and clean up old fields
            return newSettings;
        }


        return {
            materials: loaded.materials || [],
            defaultScopes: loaded.defaultScopes || getDefaultScopes(),
        };
    } catch (error) {
        console.error("Could not load global settings from local storage:", error);
        return { 
            materials: getDefaultMaterials(),
            defaultScopes: getDefaultScopes(),
        };
    }
};

export const saveGlobalSettings = (settings: GlobalSettings): void => {
    try {
        const stateToSave: GlobalSettings = { 
            materials: settings.materials,
            defaultScopes: settings.defaultScopes
        };
        const serializedState = JSON.stringify(stateToSave);
        localStorage.setItem(GLOBAL_STORAGE_KEY, serializedState);
    } catch (error) {
        console.error("Could not save global settings to local storage:", error);
    }
};