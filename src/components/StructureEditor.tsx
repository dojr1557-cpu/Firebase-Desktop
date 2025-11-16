import React, { useState, useEffect, useMemo } from 'react';
import type { Structure, ProjectSettings, MaterialVolumes, ProjectInfo, PipeRun, Invert } from '../types';
import { STATE_DOT_STRUCTURES } from '../constants';
import { calculateSingleStructureVolumes } from '../services/materialsService';
import { parseNaturalLanguagePipeFromStructure } from '../services/geminiService';

interface StructureEditorProps {
    structure: Structure;
    onSave: (structure: Structure) => void;
    onCancel: () => void;
    settings: ProjectSettings;
    projectInfo: ProjectInfo | null;
    pipeRuns: PipeRun[];
    onCreatePipeFromInvert: (structure: Structure, invert: Invert) => void;
    onCreatePipeFromNL: (startStructure: Structure, parsedData: any) => Promise<void>;
}

const InputField: React.FC<{ label: string; name: string; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; step?: string; disabled?: boolean; }> = 
({ label, name, value, onChange, type = 'text', step, disabled = false }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        <input
            id={name}
            name={name}
            type={type}
            value={value ?? ''}
            onChange={onChange}
            step={step}
            disabled={disabled}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 disabled:bg-gray-200 dark:disabled:bg-gray-600"
        />
    </div>
);

const SelectField: React.FC<{ label: React.ReactNode; name: string; value: any; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; children: React.ReactNode; disabled?: boolean; }> =
({ label, name, value, onChange, children, disabled = false }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        <select
            id={name}
            name={name}
            value={value ?? ''}
            onChange={onChange}
            disabled={disabled}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 disabled:bg-gray-200 dark:disabled:bg-gray-600"
        >
            {children}
        </select>
    </div>
);

const CalculatedQuantity: React.FC<{ label: string; value: number; unit: string }> = ({ label, value, unit }) => (
    <div className="text-center">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{label}</p>
        <p className="text-lg font-bold text-gray-800 dark:text-gray-200">{value.toFixed(2)} <span className="text-sm font-normal">{unit}</span></p>
    </div>
);

const ToggleSwitch: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void; }> = ({ label, checked, onChange }) => (
    <label className="flex items-center justify-between cursor-pointer p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700/50">
        <span className="font-medium text-gray-700 dark:text-gray-300">{label}</span>
        <div className="relative">
            <input type="checkbox" className="sr-only" checked={checked} onChange={e => onChange(e.target.checked)} />
            <div className={`block w-14 h-8 rounded-full transition ${checked ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}></div>
            <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${checked ? 'transform translate-x-6' : ''}`}></div>
        </div>
    </label>
);

const ThicknessModal: React.FC<{ onSave: (thickness: number) => void; onCancel: () => void; }> = ({ onSave, onCancel }) => {
    const [thickness, setThickness] = useState(0.5); // Default 6 inches
    return (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-[60]">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-xl">
                <h4 className="text-lg font-bold mb-4">Enter Concrete Collar Thickness</h4>
                <InputField label="Thickness (ft)" name="thickness" value={thickness} onChange={e => setThickness(Number(e.target.value))} type="number" step="0.1" />
                <div className="flex justify-end gap-4 mt-6">
                    <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium rounded-md border">Cancel</button>
                    <button type="button" onClick={() => onSave(thickness)} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md">Save</button>
                </div>
            </div>
        </div>
    );
};

export const StructureEditor: React.FC<StructureEditorProps> = ({ structure, onSave, onCancel, settings, projectInfo, pipeRuns, onCreatePipeFromInvert, onCreatePipeFromNL }) => {
    const [current, setCurrent] = useState<Structure>({ ...structure, inverts: structure.inverts || [] });
    const [isCollarModalOpen, setIsCollarModalOpen] = useState(false);
    const [nlPipeInput, setNlPipeInput] = useState('');
    const [isParsing, setIsParsing] = useState(false);
    
    const stateStructures = STATE_DOT_STRUCTURES[projectInfo?.state || 'Ohio'] || [];
    const serviceType = useMemo(() => settings.serviceTypes.find(st => st.name === current.serviceType), [current.serviceType, settings.serviceTypes]);

    const availableStructureTypes = useMemo(() => {
        const system = serviceType?.system;
        if (!system) return stateStructures;
        if (system === 'conduit') {
            return [];
        }
        return stateStructures.filter(s => s.applicableSystems && s.applicableSystems.includes(system));
    }, [serviceType, stateStructures]);

    const calculatedVolumes = useMemo((): MaterialVolumes => {
        return calculateSingleStructureVolumes(current, settings);
    }, [current, settings]);

    useEffect(() => {
        setCurrent({ ...structure, inverts: structure.inverts || [] });
    }, [structure]);

    useEffect(() => {
        const structureName = current.structureType?.toLowerCase() || '';
        let control: 'dandy-bag' | 'curb-bag' = 'dandy-bag';
        if (structureName.includes('inlet') || structureName.includes('catch basin')) {
            control = 'curb-bag';
        }
        if (current.environmentalControl !== control) {
             setCurrent(prev => ({ ...prev, environmentalControl: control }));
        }
    }, [current.structureType]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        let newStructure: Structure = { ...current };
        const isWaterSystem = serviceType?.system === 'water';

        const isNumeric = ['topElevation', 'invertElevation', 'diameter', 'length', 'width', 'wallThickness', 'baseThickness', 'span', 'rise', 'topSlabThickness', 'bottomSlabThickness', 'gateValveSize', 'riserPipeSize', 'riserPipeLength', 'depth'].includes(name);
        const numericValue = value === '' ? null : Number(value);
        
        newStructure = { ...current, [name]: isNumeric ? numericValue : value };

        if (name === 'structureType') {
            const coreProperties = {
                id: current.id,
                structureId: current.structureId,
                serviceType: current.serviceType,
                topElevation: current.topElevation,
                invertElevation: current.invertElevation,
                depth: current.depth,
                inverts: current.inverts,
                constructionType: current.constructionType,
                castingType: current.castingType,
                environmentalControl: current.environmentalControl,
            };
            
            const selectedStandard = stateStructures.find(s => s.name === value);
            if (selectedStandard) {
                newStructure = { 
                    ...coreProperties,
                    shape: 'round', // Provide a default shape
                    ...selectedStandard, 
                    structureType: value,
                    isBoxCulvert: !!selectedStandard.isBoxCulvert 
                };
            } else { // Custom
                newStructure = { 
                    ...coreProperties, 
                    structureType: 'Custom',
                    shape: 'round',
                };
            }

        }

        if (isWaterSystem && (name === 'depth' || name === 'topElevation')) {
            const newDepth = name === 'depth' ? numericValue ?? 0 : newStructure.depth ?? 0;
            const newTop = name === 'topElevation' ? numericValue ?? 0 : newStructure.topElevation ?? 0;
            newStructure.invertElevation = newTop - newDepth;
        }
        
        setCurrent(newStructure);
    };

    const handleInvertChange = (id: string, field: keyof Invert, value: any) => {
        setCurrent(prev => ({
            ...prev,
            inverts: (prev.inverts || []).map(inv => inv.id === id ? { ...inv, [field]: value } : inv)
        }));
    };
    
    const addInvert = () => {
        const newInvert: Invert = { id: `inv-${Date.now()}`, direction: 'N', size: 12, invertElevation: current.invertElevation };
        setCurrent(prev => ({...prev, inverts: [...(prev.inverts || []), newInvert]}));
    };
    
    const removeInvert = (id: string) => {
         setCurrent(prev => ({...prev, inverts: (prev.inverts || []).filter(inv => inv.id !== id)}));
    };
    
    const handleCollarToggle = (checked: boolean) => {
        if (checked) {
            setIsCollarModalOpen(true);
        } else {
            setCurrent(prev => ({ ...prev, hasConcreteCollar: false, concreteCollarThickness: undefined }));
        }
    };
    
    const handleSaveCollar = (thickness: number) => {
        setCurrent(prev => ({ ...prev, hasConcreteCollar: true, concreteCollarThickness: thickness }));
        setIsCollarModalOpen(false);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(current);
    };
    
    const handleCreatePipeNL = async () => {
        if (!nlPipeInput.trim()) return;
        setIsParsing(true);
        try {
            const parsedData = await parseNaturalLanguagePipeFromStructure(nlPipeInput, current.structureId);
            await onCreatePipeFromNL(current, parsedData);
            setNlPipeInput('');
        } catch (error: any) {
             alert(`AI Parsing Error: ${error.message}`);
        } finally {
            setIsParsing(false);
        }
    };

    const isCustom = !stateStructures.some(s => s.name === current.structureType);
    const isBoxCulvert = current.isBoxCulvert || current.structureType?.toLowerCase().includes('box culvert');
    const isFireHydrant = current.structureType === 'Fire Hydrant Assembly (603)';
    const isFireRiser = current.structureType === 'Fire Riser Assembly';
    const isStandardStructure = !isCustom && !isFireHydrant && !isFireRiser && !isBoxCulvert;
    const isWaterSystem = serviceType?.system === 'water';

    const selectedStandard = useMemo(() => availableStructureTypes.find(s => s.name === current.structureType), [current.structureType, availableStructureTypes]);
    
    const structureSpecInfo = useMemo(() => {
        if (!selectedStandard || !selectedStandard.specLink) return { specLink: null, specLabel: null };
        
        const { specLink, name: displayName } = selectedStandard;
        
        const specMatch = displayName.match(/\(([^)]+)\)/);
        if (!specMatch) return { specLink, specLabel: null };
        
        const specNumber = specMatch[1];
        
        const dotMatch = displayName.match(/^(ODOT|PennDOT|MDOT)/);
        const dot = dotMatch ? dotMatch[0] : '';
        
        const specLabel = `${dot} ${specNumber}`.trim();
        
        return { specLink, specLabel: specLabel || null };
    }, [selectedStandard]);

    const isSanitary = serviceType?.name === 'Sanitary Sewer';
    const headerStyle = {
        backgroundColor: serviceType?.color || '#6B7280'
    };

    return (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
            {isCollarModalOpen && <ThicknessModal onSave={handleSaveCollar} onCancel={() => setIsCollarModalOpen(false)} />}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <div className="p-6 border-b dark:border-gray-700" style={headerStyle}>
                    <h3 className="text-2xl font-bold text-black">Structure Editor: <span className="font-normal">{current.serviceType}</span></h3>
                </div>
                <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                         <InputField label="Structure ID" name="structureId" value={current.structureId} onChange={handleChange} />
                         <InputField label="Casting Type" name="castingType" value={current.castingType} onChange={handleChange} />
                    </div>
                    
                     <div className="border-t dark:border-gray-600 pt-6">
                         <h4 className="text-lg font-semibold mb-4">Type & Construction</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <SelectField 
                                label={
                                    <span className="flex items-center justify-between">
                                        <span>Structure Type</span>
                                        {structureSpecInfo.specLabel && (
                                            <a 
                                                href={structureSpecInfo.specLink || '#'}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title={`View specification ${structureSpecInfo.specLabel}`} 
                                                className="ml-2 text-blue-500 hover:underline flex items-center text-xs font-mono gap-1"
                                            >
                                                <span>{structureSpecInfo.specLabel}</span>
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l-1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" /></svg>
                                            </a>
                                        )}
                                    </span>
                                }
                                name="structureType" 
                                value={current.structureType} 
                                onChange={handleChange}>
                                <option value="Custom">Custom</option>
                                {availableStructureTypes.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                            </SelectField>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Construction Type</label>
                                <div className="mt-1 flex rounded-md shadow-sm">
                                    <button type="button" onClick={() => setCurrent({...current, constructionType: 'pre-cast'})} className={`px-4 py-2 rounded-l-md w-1/2 ${current.constructionType === 'pre-cast' ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-600'}`}>Pre-cast</button>
                                    <button type="button" onClick={() => setCurrent({...current, constructionType: 'cast-in-place'})} className={`px-4 py-2 rounded-r-md w-1/2 ${current.constructionType === 'cast-in-place' ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-600'}`}>Cast-in-place</button>
                                </div>
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Environmental Control</label>
                                <p className="mt-1 p-2 rounded-md bg-gray-100 dark:bg-gray-700/50 text-gray-800 dark:text-gray-200 capitalize">{current.environmentalControl?.replace('-', ' ')}</p>
                            </div>
                        </div>
                    </div>

                    <div className="border-t dark:border-gray-600 pt-6">
                         <h4 className="text-lg font-semibold mb-4">Dimensions & Elevations</h4>
                        {isFireHydrant ? (
                             <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-md grid grid-cols-1 md:grid-cols-2 gap-4">
                                <InputField label="Hydrant Model" name="hydrantModel" value={current.hydrantModel} onChange={handleChange} />
                                <InputField label="Gate Valve Size (in)" name="gateValveSize" value={current.gateValveSize} onChange={handleChange} type="number" />
                                <div className="md:col-span-2">
                                    <ToggleSwitch label="Include Concrete Thrust Block" checked={!!current.hasThrustBlock} onChange={(checked) => setCurrent(prev => ({...prev, hasThrustBlock: checked}))} />
                                </div>
                            </div>
                        ) : isFireRiser ? (
                             <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-md grid grid-cols-1 md:grid-cols-2 gap-4">
                                <InputField label="Riser Pipe Size (in)" name="riserPipeSize" value={current.riserPipeSize} onChange={handleChange} type="number" />
                                <InputField label="Riser Pipe Length (ft)" name="riserPipeLength" value={current.riserPipeLength} onChange={handleChange} type="number" step="0.1" />
                            </div>
                        ) : isBoxCulvert ? (
                             <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-md grid grid-cols-1 md:grid-cols-3 gap-4">
                                <InputField label="Span (ft)" name="span" value={current.span} onChange={handleChange} type="number" step="0.01" disabled={!isCustom} />
                                <InputField label="Rise (ft)" name="rise" value={current.rise} onChange={handleChange} type="number" step="0.01" disabled={!isCustom} />
                                <InputField label="Length (ft)" name="length" value={current.length} onChange={handleChange} type="number" step="0.01" disabled={!isCustom} />
                                <InputField label="Top Slab (ft)" name="topSlabThickness" value={current.topSlabThickness} onChange={handleChange} type="number" step="0.01" disabled={!isCustom} />
                                <InputField label="Bottom Slab (ft)" name="bottomSlabThickness" value={current.bottomSlabThickness} onChange={handleChange} type="number" step="0.01" disabled={!isCustom} />
                                <InputField label="Wall Thick. (ft)" name="wallThickness" value={current.wallThickness} onChange={handleChange} type="number" step="0.01" disabled={!isCustom} />
                            </div>
                        ) : (
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Shape</label>
                                    <div className="mt-1 flex rounded-md shadow-sm">
                                        <button type="button" onClick={() => setCurrent({...current, shape: 'round'})} className={`px-4 py-2 rounded-l-md w-1/2 ${current.shape === 'round' ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-600'}`} disabled={!isCustom && !isStandardStructure}>Round</button>
                                        <button type="button" onClick={() => setCurrent({...current, shape: 'rectangular'})} className={`px-4 py-2 rounded-r-md w-1/2 ${current.shape === 'rectangular' ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-600'}`} disabled={!isCustom && !isStandardStructure}>Rectangular</button>
                                    </div>
                                </div>
                                {current.shape === 'round' ? (
                                    <InputField label="Diameter (ft)" name="diameter" value={current.diameter} onChange={handleChange} type="number" step="0.01" disabled={!isCustom}/>
                                ) : (
                                    <>
                                        <InputField label="Length (ft)" name="length" value={current.length} onChange={handleChange} type="number" step="0.01" disabled={!isCustom}/>
                                        <InputField label="Width (ft)" name="width" value={current.width} onChange={handleChange} type="number" step="0.01" disabled={!isCustom}/>
                                    </>
                                )}
                                <InputField label="Wall Thickness (ft)" name="wallThickness" value={current.wallThickness} onChange={handleChange} type="number" step="0.01" disabled={!isCustom}/>
                                <InputField label="Base Thickness (ft)" name="baseThickness" value={current.baseThickness} onChange={handleChange} type="number" step="0.01" disabled={!isCustom}/>
                            </div>
                        )}
                        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <InputField label="Top Elevation" name="topElevation" value={current.topElevation} onChange={handleChange} type="number" step="0.01" />
                            {isWaterSystem ? (
                                <div>
                                    <InputField label="Depth (ft)" name="depth" value={current.depth} onChange={handleChange} type="number" step="0.01" />
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Calculated Invert: {current.invertElevation.toFixed(2)}</p>
                                </div>
                            ) : (
                                <InputField label="Structure Invert Elevation" name="invertElevation" value={current.invertElevation} onChange={handleChange} type="number" step="0.01" />
                            )}
                        </div>
                    </div>
                    
                    <div className="border-t dark:border-gray-600 pt-6">
                        <div className="flex justify-between items-center mb-4">
                            <h4 className="text-lg font-semibold">Inverts</h4>
                            <button type="button" onClick={addInvert} className="px-3 py-1 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Add Invert</button>
                        </div>
                         <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg mb-4">
                            <label htmlFor="nl-pipe-input" className="block text-sm font-semibold text-blue-800 dark:text-blue-300">AI Quick Add Pipe</label>
                            <p className="text-xs text-blue-700 dark:text-blue-400 mb-2">Create a pipe starting from this structure. It will be highlighted for review.</p>
                            <div className="mt-1 flex gap-2">
                                <input
                                    id="nl-pipe-input"
                                    type="text"
                                    value={nlPipeInput}
                                    onChange={(e) => setNlPipeInput(e.target.value)}
                                    placeholder="e.g., 150ft of 12in RCP to CB-2"
                                    className="flex-grow p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                                    disabled={isParsing}
                                />
                                <button type="button" onClick={handleCreatePipeNL} disabled={isParsing} className="px-4 py-2 font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-blue-400">
                                    {isParsing ? 'Creating...' : 'Create Pipe'}
                                </button>
                            </div>
                        </div>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                            {(current.inverts || []).map(inv => (
                                <div key={inv.id} className="grid grid-cols-12 gap-2 items-center p-2 bg-gray-100 dark:bg-gray-700 rounded-md">
                                    <div className="col-span-3"><SelectField label="Dir" name={`dir-${inv.id}`} value={inv.direction} onChange={e => handleInvertChange(inv.id, 'direction', e.target.value)}>
                                        <option>N</option><option>S</option><option>E</option><option>W</option><option>Center</option>
                                    </SelectField></div>
                                    <div className="col-span-2"><InputField label="Size (in)" name={`size-${inv.id}`} value={inv.size} onChange={e => handleInvertChange(inv.id, 'size', Number(e.target.value))} type="number"/></div>
                                    <div className="col-span-3"><InputField label="INV Elev" name={`inv-${inv.id}`} value={inv.invertElevation} onChange={e => handleInvertChange(inv.id, 'invertElevation', Number(e.target.value))} type="number" step="0.01"/></div>
                                    <div className="col-span-2"><SelectField label="Pipe" name={`pipe-${inv.id}`} value={inv.pipeRunId} onChange={e => handleInvertChange(inv.id, 'pipeRunId', e.target.value)}>
                                        <option value="">None</option>
                                        {pipeRuns.filter(p => p.size === String(inv.size) && p.type === current.serviceType).map(p=><option key={String(p.item)} value={p.item}>{p.item}</option>)}
                                    </SelectField></div>
                                    <div className="col-span-2 justify-self-center mt-6 flex items-center gap-2">
                                        {!inv.pipeRunId && (
                                            <button type="button" onClick={() => onCreatePipeFromInvert(current, inv)} className="text-green-500 hover:text-green-700" title="Create pipe from this invert">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                                                </svg>
                                            </button>
                                        )}
                                        <button type="button" onClick={() => removeInvert(inv.id)} className="text-red-500 hover:text-red-700" title="Remove invert">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                     <div className="border-t dark:border-gray-600 pt-6">
                         <h4 className="text-lg font-semibold mb-4">Add-ons</h4>
                         <div className="space-y-2 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-md">
                            <ToggleSwitch label="2' Concrete Collar" checked={!!current.hasConcreteCollar} onChange={handleCollarToggle} />
                            <ToggleSwitch label="4&quot; Underdrain" checked={!!current.hasUnderdrain} onChange={(checked) => setCurrent(prev => ({...prev, hasUnderdrain: checked}))} />
                         </div>
                     </div>
                </form>
                 {/* Footer */}
                <div className="p-4 bg-gray-100 dark:bg-gray-900/50 border-t dark:border-gray-700 mt-auto">
                     <h5 className="text-sm font-semibold text-center mb-3">Calculated Quantities (for this structure)</h5>
                     <div className="grid grid-cols-5 gap-4">
                        <CalculatedQuantity label="Excavation" value={calculatedVolumes.excavation} unit="CY" />
                        <CalculatedQuantity label="Bedding" value={calculatedVolumes.bedding} unit="CY" />
                        <CalculatedQuantity label="Backfill" value={calculatedVolumes.backfill} unit="CY" />
                        <CalculatedQuantity label="Concrete" value={calculatedVolumes.concrete || 0} unit="CY" />
                        <CalculatedQuantity label="Spoils" value={calculatedVolumes.spoils} unit="CY" />
                    </div>
                </div>
                <div className="p-4 border-t dark:border-gray-700 flex justify-end gap-4">
                    <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600">Cancel</button>
                    <button type="button" onClick={handleSave} className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Save</button>
                </div>
            </div>
        </div>
    );
};