


import type { Aggregate, ServiceType, CurbDefinition, RestorationItem, RiprapDefinition, Structure } from "./types";

const CORRUGATED_PIPE_ODS = {
    '4': 4.8,
    '6': 6.875,
    '8': 8.975,
    '10': 11.0,
    '12': 13.125,
    '15': 16.125,
    '18': 19.5,
    '24': 25.5,
    '30': 31.5,
    '36': 37.5,
};

const PVC_SDR_ODS = {
    '4': 4.215,
    '6': 6.275,
    '8': 8.400,
    '10': 10.500,
    '12': 12.500,
    '15': 15.300,
    '18': 18.700,
    '24': 24.800,
    '30': 32.000,
    '36': 38.300,
};

export const PIPE_ODS_BY_MATERIAL_KEY: { [key: string]: { [key: string]: number } } = {
    'PVC SDR 35': PVC_SDR_ODS,
    'PVC SDR 26': PVC_SDR_ODS,
    'Corrugated PVC (Type B)': CORRUGATED_PIPE_ODS,
    'Corrugated PVC (Type C)': CORRUGATED_PIPE_ODS,
    'RCP': { // Reinforced Concrete Pipe, Class III
        '12': 15.00,
        '15': 18.75,
        '18': 22.50,
        '24': 30.00,
        '30': 37.50,
        '36': 45.00,
        '42': 52.50,
        '48': 60.00,
    },
    'DIP': { // Ductile Iron Pipe, Class 52
        '4': 4.80,
        '6': 6.90,
        '8': 9.05,
        '10': 11.10,
        '12': 13.20,
        '16': 17.40,
        '20': 21.60,
        '24': 25.80,
        '30': 32.00,
        '36': 38.30,
    },
    'Corrugated HDPE (Single Wall)': CORRUGATED_PIPE_ODS,
    'Corrugated HDPE (Dual Wall)': CORRUGATED_PIPE_ODS,
    'Galvanized CMP': { // Corrugated Metal Pipe
        '12': 12.5,
        '15': 15.6,
        '18': 18.7,
        '24': 24.9,
        '36': 38.7,
    },
    'Copper': { // Type K
        '1': 1.125,
        '1.5': 1.625,
        '2': 2.125,
    }
};

const ODOT_707_LINK = 'https://www.dot.state.oh.us/Divisions/ConstructionMgt/Specification%20Files/707_07192024.pdf';
const ODOT_706_LINK = 'https://www.dot.state.oh.us/Divisions/ConstructionMgt/Specification%20Files/706_07192024.pdf';
const ODOT_725_LINK = 'https://www.dot.state.oh.us/Divisions/ConstructionMgt/Specification%20Files/725_01202023.pdf';

const pipeMaterialDefinitions = [
    { key: 'PVC SDR 35', nameTemplate: 'PVC SDR 35 (ASTM D3034)', specLink: { Ohio: ODOT_707_LINK, Pennsylvania: ODOT_707_LINK, Michigan: ODOT_707_LINK } },
    { key: 'Corrugated PVC (Type B)', nameTemplate: 'Corrugated PVC ({DOT} 707.41 Type B)', specLink: { Ohio: ODOT_707_LINK, Pennsylvania: ODOT_707_LINK, Michigan: ODOT_707_LINK } },
    { key: 'Corrugated PVC (Type C)', nameTemplate: 'Corrugated PVC ({DOT} 707.41 Type C)', specLink: { Ohio: ODOT_707_LINK, Pennsylvania: ODOT_707_LINK, Michigan: ODOT_707_LINK } },
    { key: 'RCP', nameTemplate: 'Reinforced Concrete Pipe ({DOT} 706)', specLink: { Ohio: ODOT_706_LINK, Pennsylvania: ODOT_706_LINK, Michigan: ODOT_706_LINK } },
    { key: 'DIP', nameTemplate: 'Ductile Iron Pipe ({DOT} 725)', specLink: { Ohio: ODOT_725_LINK, Pennsylvania: ODOT_725_LINK, Michigan: ODOT_725_LINK } },
    { key: 'Corrugated HDPE (Single Wall)', nameTemplate: 'Corrugated HDPE Single Wall ({DOT} 707.33)', specLink: { Ohio: ODOT_707_LINK, Pennsylvania: ODOT_707_LINK, Michigan: ODOT_707_LINK } },
    { key: 'Corrugated HDPE (Dual Wall)', nameTemplate: 'Corrugated HDPE Dual Wall ({DOT} 707.33)', specLink: { Ohio: ODOT_707_LINK, Pennsylvania: ODOT_707_LINK, Michigan: ODOT_707_LINK } },
    { key: 'Galvanized CMP', nameTemplate: 'Galvanized CMP ({DOT} 707)', specLink: { Ohio: ODOT_707_LINK, Pennsylvania: ODOT_707_LINK, Michigan: ODOT_707_LINK } },
    { key: 'Copper', nameTemplate: 'Copper Pipe ({DOT} 725)', specLink: { Ohio: ODOT_725_LINK, Pennsylvania: ODOT_725_LINK, Michigan: ODOT_725_LINK } }
];

const generateStatePipeMaterials = (state: 'Ohio' | 'Pennsylvania' | 'Michigan') => {
    const dotPrefix = { Ohio: 'ODOT', Pennsylvania: 'PennDOT', Michigan: 'MDOT' }[state];
    return pipeMaterialDefinitions.map(def => ({
        key: def.key,
        displayName: def.nameTemplate.replace('{DOT}', dotPrefix),
        specLink: def.specLink[state]
    }));
};

export const STATE_DOT_PIPE_MATERIALS: Record<string, { key: string; displayName: string; specLink: string; }[]> = {
    'Ohio': generateStatePipeMaterials('Ohio'),
    'Pennsylvania': generateStatePipeMaterials('Pennsylvania'),
    'Michigan': generateStatePipeMaterials('Michigan')
};


// OSHA Soil slope ratios (Horizontal : Vertical)
export const OSHA_SOIL_SLOPES: { [key: string]: number } = {
    'A': 0.75, // 3/4 : 1
    'B': 1,    // 1 : 1
    'C': 1.5   // 1.5 : 1
};

export const DEFAULT_SERVICE_TYPES: Omit<ServiceType, 'defaultBeddingMaterialId' | 'defaultBackfillMaterialId' | 'trenchDefaults' | 'defaultStructureNames'>[] = [
    { id: `st-default-1`, name: 'Storm Sewer', color: '#28A745', system: 'storm' },
    { id: `st-default-2`, name: 'Sanitary Sewer', color: '#28A745', system: 'sanitary' },
    { id: `st-default-3`, name: 'Waterline', color: '#007BFF', system: 'water' },
    { id: `st-default-4`, name: 'Fire Line', color: '#DC3545', system: 'water' },
    { id: `st-default-5`, name: 'Down Spouts', color: '#6F42C1', system: 'storm' },
    { id: `st-default-6`, name: 'Electrical', color: '#FD7E14', system: 'conduit' },
];

const ODOT_703_LINK = 'https://www.dot.state.oh.us/Divisions/ConstructionMgt/Specification%20Files/703_07192024.pdf';
const ODOT_613_LINK = 'https://www.dot.state.oh.us/Divisions/ConstructionMgt/Specification%20Files/613_01192024.pdf';

export const STATE_DOT_AGGREGATES: Record<string, Omit<Aggregate, 'id'>[]> = {
    'Ohio': [
        { name: 'ODOT #57 Stone (703.01)', unitWeight: 1.5, specLink: ODOT_703_LINK },
        { name: 'ODOT #304 Aggregate Base (703.17)', unitWeight: 1.6, specLink: ODOT_703_LINK },
        { name: 'ODOT Sand (703.02)', unitWeight: 1.35, specLink: ODOT_703_LINK },
        { name: 'ODOT Flowable Fill (613)', unitWeight: 1.2, specLink: ODOT_613_LINK },
    ],
    'Pennsylvania': [
        { name: 'PennDOT 2A Aggregate (703)', unitWeight: 1.65 },
        { name: 'PennDOT #57 Stone', unitWeight: 1.5 },
    ],
    'Michigan': [
        { name: 'MDOT 21AA Limestone', unitWeight: 1.55 },
        { name: 'MDOT 6A Stone', unitWeight: 1.5 },
    ],
};

export const PAVING_SURFACE_TYPES: string[] = [
    'Asphalt',
    'Structural Concrete',
    'Concrete Pavers',
    'Porous Asphalt',
    'Gravel',
];

export const DEFAULT_CURB_DEFINITIONS: CurbDefinition[] = [
    {
        id: 'curb-def-odot-type6',
        name: 'ODOT Type 6 Curb',
        isStandard: true,
        profileType: 'standard',
        volumePerLF: 0.025, // Approx value
        dimensions: { height: 18, width: 6 },
        diagramUrl: 'https://www.dot.state.oh.us/Divisions/Engineering/Roadway/DesignStandards/roadway/Standard%20Drawings/MC-1.1.pdf'
    },
    {
        id: 'curb-def-odot-type2',
        name: 'ODOT Type 2 Curb & Gutter',
        isStandard: true,
        profileType: 'gutter',
        volumePerLF: 0.075, // Approx value
        dimensions: { height: 18, width: 30, gutterWidth: 24, gutterHeight: 7 },
        diagramUrl: 'https://www.dot.state.oh.us/Divisions/Engineering/Roadway/DesignStandards/roadway/Standard%20Drawings/MC-1.1.pdf'
    },
    {
        id: 'curb-def-odot-barrier',
        name: 'ODOT Single Slope Barrier',
        isStandard: true,
        profileType: 'barrier',
        volumePerLF: 0.15, // Approx value
        dimensions: { height: 32, width: 24, topWidth: 8 },
        hasReinforcement: true,
        rebarLFPerLF: 8,
        chairsPerLF: 0.5,
        diagramUrl: 'https://www.dot.state.oh.us/Divisions/Engineering/Roadway/DesignStandards/roadway/Standard%20Drawings/MC-7.1.pdf'
    },
];

export const DEFAULT_RIPRAP_DEFINITIONS: RiprapDefinition[] = [
    { id: 'rr-1', name: 'ODOT Type A Riprap', unitWeight: 1.8 },
    { id: 'rr-2', name: 'ODOT Type B Riprap', unitWeight: 1.75 },
    { id: 'rr-3', name: 'ODOT Type C Riprap', unitWeight: 1.7 },
    { id: 'rr-4', name: 'ODOT Type D Riprap', unitWeight: 1.65 },
];

export const STATE_DOT_STRUCTURES: Record<string, (Partial<Structure> & { name: string; specLink?: string; applicableSystems?: Array<'storm' | 'sanitary' | 'water'> })[]> = {
    'Ohio': [
        { name: 'ODOT Catch Basin (CB-1.1)', structureType: 'ODOT CB-1.1', shape: 'rectangular', length: 2, width: 2, wallThickness: 0.5, applicableSystems: ['storm'], specLink: 'https://www.dot.state.oh.us/Divisions/Engineering/Roadway/DesignStandards/roadway/Standard%20Drawings/CB-1.1.pdf' },
        { name: 'ODOT Manhole (MH-1.2)', structureType: 'ODOT MH-1.2', shape: 'round', diameter: 4, wallThickness: 0.5, applicableSystems: ['storm', 'sanitary'], specLink: 'https://www.dot.state.oh.us/Divisions/Engineering/Roadway/DesignStandards/roadway/Standard%20Drawings/MH-1.2.pdf' },
        { name: 'ODOT Manhole (MH-2.2)', structureType: 'ODOT MH-2.2', shape: 'round', diameter: 5, wallThickness: 0.5, applicableSystems: ['storm', 'sanitary'], specLink: 'https://www.dot.state.oh.us/Divisions/Engineering/Roadway/DesignStandards/roadway/Standard%20Drawings/MH-2.2.pdf' },
        { name: 'Fire Hydrant Assembly (603)', structureType: 'Fire Hydrant Assembly (603)', applicableSystems: ['water'] },
        { name: 'Fire Riser Assembly', structureType: 'Fire Riser Assembly', applicableSystems: ['water'] },
    ],
    'Pennsylvania': [],
    'Michigan': [],
};

export const SWPPP_ITEM_TYPES: { name: string; defaultUnit: 'LF' | 'EA' | 'SY' | 'CY' }[] = [
    { name: 'Silt Fence', defaultUnit: 'LF' },
    { name: 'Inlet Protection', defaultUnit: 'EA' },
    { name: 'Construction Entrance', defaultUnit: 'EA' },
    { name: 'Concrete Washout', defaultUnit: 'EA' },
    { name: 'Stabilized Construction Exit', defaultUnit: 'SY' },
];

export const REBAR_SIZES: string[] = [
    '#3', '#4', '#5', '#6', '#7', '#8', '#9', '#10', '#11', '#14', '#18'
];

export const RESTORATION_ITEM_TYPES: { name: string; defaultUnit: RestorationItem['unit'] }[] = [
    { name: 'Seeding & Mulching', defaultUnit: 'SY' },
    { name: 'Topsoil Respread', defaultUnit: 'SY' },
    { name: 'Erosion Control Blanket', defaultUnit: 'SY' },
    { name: 'Riprap', defaultUnit: 'SY' },
    { name: 'Sodding', defaultUnit: 'SY' },
    { name: 'Tree Planting', defaultUnit: 'EA' },
];