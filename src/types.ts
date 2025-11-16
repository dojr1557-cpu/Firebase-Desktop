

export interface PipeRun {
    item: string | number;
    tc1: string;
    inv1: number | null;
    inv2: number | null;
    tc2: string;
    size: string;
    material: string; // Renamed from 'type'
    type: string; // New field for service type e.g., 'Storm Sewer'
    length: number;
    od?: number; // Outer Diameter in feet
    slope_bottom?: number;
    slope_top?: number;
    bedding_below?: number;
    cover_over?: number;
    workspace?: number; // in feet
    trenchProtection?: 'none' | 'trench-box' | 'sloping';
    wallThickness?: 6 | 8; // in inches, for trench box
    spreaderWidth?: number; // in feet, for trench box
    soilType?: 'A' | 'B' | 'C';
    premiumBackfillLength?: number; // Length of trench with premium backfill
    beddingMaterial?: string;
    premiumBackfillMaterial?: string;
    isConsistentDepth?: boolean;
    consistentDepth?: number;
    trench_depth_avg?: number; // Calculated field
    startStructureId?: string;
    endStructureId?: string;
    needsAdjustment?: boolean;
    [key: string]: any; // Allow other properties
}

export interface Invert {
    id: string;
    direction: 'N' | 'S' | 'E' | 'W' | 'Center';
    size: number;
    invertElevation: number;
    pipeRunId?: string | number;
}

export interface Structure {
    id: string;
    structureId: string; // User-facing ID, e.g., "MH-1"
    serviceType: string;
    constructionType: 'pre-cast' | 'cast-in-place';
    structureType: string; // e.g., "ODOT MH-1", "Custom", "Box Culvert"
    shape: 'round' | 'rectangular';
    topElevation: number;
    invertElevation: number;
    castingType?: string;
    depth?: number;
    
    // Dimensions
    diameter?: number; // for round
    length?: number; // for rectangular
    width?: number; // for rectangular
    wallThickness?: number; // in feet
    baseThickness?: number; // in feet

    // Box Culvert specific
    isBoxCulvert?: boolean;
    span?: number;
    rise?: number;
    topSlabThickness?: number;
    bottomSlabThickness?: number;
    
    // Add-ons
    inverts?: Invert[];
    hasConcreteCollar?: boolean;
    concreteCollarThickness?: number; // in feet
    hasUnderdrain?: boolean;
    environmentalControl?: 'dandy-bag' | 'curb-bag';

    // Fire Hydrant specific
    hydrantModel?: string;
    gateValveSize?: number;
    hasThrustBlock?: boolean;
    
    // Fire Riser specific
    riserPipeSize?: number;
    riserPipeLength?: number;
}

export interface BoxCulvert {
    id: string;
    description: string;
    length: number;
    span: number; // internal width in feet
    rise: number; // internal height in feet
    wallThickness: number; // in feet
    topSlabThickness: number; // in feet
    bottomSlabThickness: number; // in feet
    beddingDepth: number; // below culvert, in feet
    coverDepth: number; // above culvert, in feet
    workspace: number; // around culvert, in feet
    beddingMaterialId: string;
    trenchProtection: 'none' | 'sloping';
    soilType?: 'A' | 'B' | 'C';
}


export interface SwpppItem {
    id: string;
    itemType: string;
    description: string;
    quantity: number;
    unit: 'LF' | 'EA' | 'SY' | 'CY';
}

export interface PavingLayer {
    id: string;
    materialId: string;
    depth: number; // in inches
    fluffFactor: number; // e.g. 0.10 for 10%
}

export interface PavingCurbItem {
    id: string;
    itemType: 'Paving' | 'Curb' | 'Barrier Wall' | 'Other';
    description: string;
    unit: 'SF' | 'SY' | 'LF';
    
    // Paving/Other
    surfaceType?: string; // e.g., 'Asphalt', 'Concrete Pavers'
    area?: number; // in SF, for Paving/Other
    depth?: number; // in inches (thickness) for Paving/Other
    
    // Curb/Barrier Wall-specific
    curbDefinitionId?: string; // Also used for Barrier Walls
    length?: number; // in feet, for Curb
    
    // Base Preparation (Unified)
    baseLayers: PavingLayer[];
    
    // Add-ons
    hasFabric?: boolean;
    fabricType?: 'Woven' | 'Non-Woven' | 'Geogrid';
    hasReinforcement?: boolean;
    reinforcementType?: 'rebar' | 'wire_mesh';
    // New rebar specific fields
    rebarSize?: string; // e.g. '#4'
    rebarSpacingX?: number; // inches
    rebarSpacingY?: number; // inches
    chairSpacing?: number; // SF per chair, e.g. 16
    
    hasCurbAndGutter?: boolean; // Paving specific
    hasCurbUnderdrain?: boolean; // Curb specific
    curbUnderdrainPipeSize?: number; // in inches
    curbUnderdrainMaterialId?: string; // Aggregate ID
}

export interface RiprapDefinition {
    id: string;
    name: string;
    unitWeight: number; // in tons per cubic yard
    isGlobal?: boolean;
}

export interface RestorationItem {
    id: string;
    itemType: string;
    description: string;
    quantity: number;
    unit: 'SF' | 'SY' | 'ACRE' | 'LF' | 'EA' | 'CY';
    riprapDefinitionId?: string;
    thickness?: number; // in inches
}

export interface BridgeComponentBase {
    id: string;
    type: 'abutment' | 'pier' | 'deck' | 'girder' | 'parapet' | 'approach-slab';
    name: string;
    rebarDensity: number; // lbs/CY
}

export interface AbutmentComponent extends BridgeComponentBase {
    type: 'abutment';
    stemwallLength: number;
    stemwallHeight: number;
    stemwallThickness: number;
    footingLength: number;
    footingWidth: number;
    footingThickness: number;
    wingwallLength: number;
    wingwallHeight: number;
    wingwallThickness: number;
}

export interface PierColumn {
    id: string;
    shape: 'round' | 'rectangular';
    height: number;
    diameter?: number; // for round
    width?: number; // for rectangular
    length?: number; // for rectangular
}

export interface PierComponent extends BridgeComponentBase {
    type: 'pier';
    capLength: number;
    capWidth: number;
    capHeight: number;
    columns: PierColumn[];
}

export interface DeckComponent extends BridgeComponentBase {
    type: 'deck';
    thickness: number;
}

export interface GirderComponent extends BridgeComponentBase {
    type: 'girder';
    girderType: 'steel' | 'precast';
    count: number;
    length: number;
    // Steel
    weightPerLF?: number; // lbs/ft
    // Precast Concrete
    beamHeight?: number;
    beamTopWidth?: number;
    beamBottomWidth?: number;
    webThickness?: number;
}

export interface ParapetComponent extends BridgeComponentBase {
    type: 'parapet';
    length: number;
    height: number;
    thickness: number;
}

export interface ApproachSlabComponent extends BridgeComponentBase {
    type: 'approach-slab';
    length: number;
    width: number;
    thickness: number;
}

export type BridgeComponent = AbutmentComponent | PierComponent | DeckComponent | GirderComponent | ParapetComponent | ApproachSlabComponent;

export interface Bridge {
    id: string;
    name: string;
    length: number;
    width: number;
    components: BridgeComponent[];
}

export interface GridPoint {
    x: number;
    y: number;
    existing: number;
    design: number;
}

export interface Point {
    x: number;
    y: number;
}

export interface MarkupPath {
    id: string;
    points: Point[];
    color: string;
    lineWidth: number;
}

export interface TakeoffArea {
    id: string;
    label: string;
    type: 'rectangle' | 'circle' | 'polygon';
    points: Point[]; // For rectangle (start, end), polygon (all vertices)
    center?: Point; // For circle
    radius?: number; // For circle
}

export type View =
    | 'dashboard'
    | 'table'
    | 'structures'
    | 'environmental'
    | 'paving-curb'
    | 'box-culverts'
    | 'bridges'
    | 'mass-excavation'
    | 'restoration'
    | 'validation'
    | 'materials'
    | 'costing'
    | 'specifications'
    | 'ai-query'
    | 'scenarios'
    | 'drawing-extractor'
    | 'guide'
    | 'settings';

export interface UnitCosts {
    excavationPerCY: number;
    beddingPerCY: number;
    backfillPerCY: number;
    spoilDisposalPerCY: number;
    pipeLaborPerLF: number;
}

export interface TakeoffScopes {
    utilities: boolean;
    structures: boolean;
    boxCulverts: boolean;
    bridges: boolean;
    massExcavation: boolean;
    restoration: boolean;
    environmental: boolean;
    pavingCurb: boolean;
}

export interface Aggregate {
    id: string;
    name: string;
    unitWeight: number; // tons per CY
    specLink?: string;
    isGlobal?: boolean;
}

export interface TrenchDefaults {
    defaultBeddingDepth: number;
    defaultWorkspace: number;
}

export interface ServiceType {
    id: string;
    name: string;
    color: string;
    system?: 'storm' | 'sanitary' | 'water' | 'conduit';
    defaultBeddingMaterialId: string;
    defaultBackfillMaterialId: string;
    trenchDefaults: TrenchDefaults;
    defaultStructureNames: string[];
}

export interface CurbDefinition {
    id: string;
    name: string;
    isStandard: boolean;
    profileType: 'standard' | 'gutter' | 'barrier' | 'custom';
    volumePerLF: number; // CY/LF
    dimensions: {
        height: number;
        width: number;
        topWidth?: number;
        gutterWidth?: number;
        gutterHeight?: number;
        gutterSlopeRatio?: number;
        faceAngle?: number;
    };
    diagramUrl?: string;
    hasReinforcement?: boolean;
    rebarLFPerLF?: number;
    chairsPerLF?: number;
    isGlobal?: boolean;
}

export interface ProjectSettings {
    takeoffScopes: TakeoffScopes;
    defaultBeddingDepth: number;
    minPipeClearance: number;
    totalProjectArea: number; // in SF
    aggregates: Aggregate[];
    riprapDefinitions: RiprapDefinition[];
    curbDefinitions: CurbDefinition[];
    serviceTypes: ServiceType[];
    aiEnabled: boolean;
    smartSnap: boolean;
    anomalyDetection: boolean;
    enableCostSavingSuggestions: boolean;
	pipeLibrary: any;
}

export interface ProjectInfo {
    title: string;
    number: string;
    state: string;
    address: string;
    estimator: string;
    engineersEstimate: number;
    completionDate: string;
}

export interface MassExcavationData {
    points: GridPoint[];
    cols: number;
    rows: number;
    cellWidth: number;
    cellHeight: number;
    volumes: {
        cut: number;
        fill: number;
        net: number;
    };
    areas: {
        cut: number;
        fill: number;
        total: number;
    };
    markups: MarkupPath[];
    takeoffAreas: TakeoffArea[];
}

export enum ValidationLevel {
    Error,
    Warning,
    Suggestion,
}

export interface ValidationIssue {
    level: ValidationLevel;
    message: string;
}

export interface ValidationResult {
    item: string | number;
    valid: boolean;
    issues: ValidationIssue[];
}

export interface Analysis {
    totalPipes: number;
    totalLength: number;
    depthStats: {
        avg: number;
        min: number;
        max: number;
    };
    pipeMaterials: Record<string, number>;
    lengthByMaterial: Record<string, number>;
    deepExcavations: (string | number)[];
}

export interface MaterialVolumes {
    excavation: number;
    bedding: number;
    backfill: number;
    spoils: number;
    premiumBackfill: number;
    concrete?: number;
    underdrainPipeLF?: number;
    underdrainStoneCY?: number;
}

export interface AggregateTakeoff {
    volume: number;
    weight: number;
}

export interface MaterialTakeoffResult {
    pipeTotal: MaterialVolumes;
    structureTotal: MaterialVolumes;
    boxCulvertTotal: MaterialVolumes;
    bridgeTotal: {
        concreteCY: number;
        formworkSF: number;
        rebarLBS: number;
        steelTONS: number;
    };
    pavingAndCurbTotal: {
        concreteCY: number;
        surfaceCY: number;
        baseAggregates: Record<string, AggregateTakeoff>;
        reinforcementSF: number;
        underdrainPipeLF: number;
        rebarLF: number;
        rebarChairs: number;
    };
    byPipeType: { [key: string]: MaterialVolumes };
    byStructureType: { [key: string]: MaterialVolumes };
    byBoxCulvert: { [key: string]: MaterialVolumes };
    byBridge: Record<string, { concreteCY: number, formworkSF: number, rebarLBS: number, steelTONS: number }>;
    aggregates: Record<string, AggregateTakeoff>;
    totalUnderdrainPipeLF: number;
    summary: {
        excavationCY: number;
        concreteCY: number;
        backfillCY: number;
        asphaltTONS: number;
        aggregateTONS: number;
    };
}

export interface CostEstimate {
    totalMaterialCost: number;
    totalLaborCost: number;
    totalCost: number;
    costBreakdown: {
        excavation: number;
        bedding: number;
        backfill: number;
        spoilDisposal: number;
        pipeLabor: number;
    };
}

export type LibraryMaterial = (Omit<Aggregate, 'isGlobal'> | Omit<RiprapDefinition, 'isGlobal'> | Omit<CurbDefinition, 'isGlobal'>) & { id: string; name: string; materialType: 'aggregate' | 'riprap' | 'curb' };

export interface GlobalSettings {
    materials: LibraryMaterial[];
    defaultScopes?: TakeoffScopes;
	pipeLibrary: any;
}

export interface AppState {
    pipeRuns: PipeRun[];
    structures: Structure[];
    swpppItems: SwpppItem[];
    pavingCurbItems: PavingCurbItem[];
    boxCulverts: BoxCulvert[];
    bridges: Bridge[];
    restorationItems: RestorationItem[];
    massExcavationData: MassExcavationData | null;
    projectInfo: ProjectInfo | null;
    isProjectSetup: boolean;
    unitCosts: UnitCosts;
    activeView: View;
    projectSettings: ProjectSettings;
    activeFilter: string | null;
}
