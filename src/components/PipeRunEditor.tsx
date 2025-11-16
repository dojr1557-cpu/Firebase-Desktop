import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { PipeRun, ProjectSettings, MaterialVolumes, Structure, ProjectInfo } from '../types';
import { PIPE_ODS_BY_MATERIAL_KEY, OSHA_SOIL_SLOPES, STATE_DOT_PIPE_MATERIALS } from '../constants';
import { lookupPipeOD } from '../services/utilityService';
import { calculateMaterialsTakeoff } from '../services/materialsService';
import { parseNaturalLanguagePipe, detectPipeRunAnomaly } from '../services/geminiService';


interface PipeRunEditorProps {
    pipeRun: PipeRun;
    onSave: (pipeRun: PipeRun) => void;
    onCancel: () => void;
    onCopy: (pipeRun: PipeRun) => void;
    settings: ProjectSettings;
    structures: Structure[];
    pipeRuns: PipeRun[];
    isTestMode: boolean;
    onAutoCreateStructure: (structureName: string, serviceType: string) => Promise<Structure>;
    projectInfo: ProjectInfo | null;
}

const getErrorClass = (hasError: boolean) => hasError ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300 dark:border-gray-600';

const InputField: React.FC<{ label: string; name: keyof PipeRun; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; step?: string; required?: boolean; error?: string; disabled?: boolean; }> = 
({ label, name, value, onChange, type = 'text', step, required = false, error, disabled = false }) => (
    <div>
        <label htmlFor={String(name)} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        <input
            id={String(name)}
            name={String(name)}
            type={type}
            value={value ?? ''}
            onChange={onChange}
            step={step}
            required={required}
            disabled={disabled}
            className={`mt-1 block w-full rounded-md bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 disabled:bg-gray-200 dark:disabled:bg-gray-600 ${getErrorClass(!!error)}`}
        />
        {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
);

const SelectField: React.FC<{ label: React.ReactNode; name: keyof PipeRun; value: any; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; children: React.ReactNode; disabled?: boolean; error?: string; }> =
({ label, name, value, onChange, children, disabled = false, error }) => (
    <div>
        <label htmlFor={String(name)} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        <select
            id={String(name)}
            name={String(name)}
            value={value ?? ''}
            onChange={onChange}
            disabled={disabled}
            className={`mt-1 block w-full rounded-md bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 disabled:bg-gray-200 dark:disabled:bg-gray-600 ${getErrorClass(!!error)}`}
        >
            {children}
        </select>
         {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
);

const CalculatedQuantity: React.FC<{ label: string; value: number; unit: string }> = ({ label, value, unit }) => (
    <div className="text-center">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{label}</p>
        <p className="text-lg font-bold text-gray-800 dark:text-gray-200">{value.toFixed(2)} <span className="text-sm font-normal">{unit}</span></p>
    </div>
);

const validatePipeRun = (pipe: PipeRun, avgDepth: number, isTestMode: boolean): Record<string, string> => {
    if (isTestMode) return {};
    
    const errors: Record<string, string> = {};
    if (!pipe.item) errors.item = "Item # is required.";
    if (!pipe.type) errors.type = "Service Type is required.";
    if (!pipe.material) errors.material = "Pipe Material is required.";
    if (!pipe.size) errors.size = "Size is required.";
    if (!pipe.length || pipe.length <= 0) errors.length = "Length must be a positive number.";

    if (pipe.isConsistentDepth) {
        if (!pipe.consistentDepth || pipe.consistentDepth <= 0) errors.consistentDepth = "Depth must be a positive number.";
    } else {
        if (pipe.tc1 === '' || isNaN(Number(pipe.tc1))) errors.tc1 = "TC1 is required.";
        if (pipe.inv1 === null || isNaN(pipe.inv1)) errors.inv1 = "INV1 is required.";
        if (pipe.tc2 === '' || isNaN(Number(pipe.tc2))) errors.tc2 = "TC2 is required.";
        if (pipe.inv2 === null || isNaN(pipe.inv2)) errors.inv2 = "INV2 is required.";
        if (Number(pipe.tc1) < pipe.inv1) errors.inv1 = "INV1 must be less than TC1.";
        if (Number(pipe.tc2) < pipe.inv2) errors.inv2 = "INV2 must be less than TC2.";
    }

    if (avgDepth > 5 && (!pipe.trenchProtection || pipe.trenchProtection === 'none')) {
        errors.trenchProtection = "A protective system is required for trenches deeper than 5ft.";
    }
    if (pipe.trenchProtection === 'trench-box') {
        if (!pipe.wallThickness) errors.wallThickness = "Wall thickness is required.";
        if (!pipe.spreaderWidth || pipe.spreaderWidth <= 0) errors.spreaderWidth = "Spreader width must be positive.";
    }
    if (pipe.trenchProtection === 'sloping' && !pipe.soilType) {
        errors.soilType = "Soil type is required for sloping.";
    }
    if (pipe.trenchProtection === 'none') {
        if (!pipe.workspace || pipe.workspace <= 0) errors.workspace = "Workspace must be a positive number.";
    }

    return errors;
};

export const PipeRunEditor: React.FC<PipeRunEditorProps> = ({ pipeRun, onSave, onCancel, onCopy, settings, structures, pipeRuns, isTestMode, onAutoCreateStructure, projectInfo }) => {
    const [currentPipe, setCurrentPipe] = useState<PipeRun>(pipeRun);
    const [isManualBedding, setIsManualBedding] = useState(false);
    const [isConsistentDepth, setIsConsistentDepth] = useState(pipeRun.isConsistentDepth || false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    
    const [naturalLanguageInput, setNaturalLanguageInput] = useState('');
    const [isParsing, setIsParsing] = useState(false);
    const [anomalySuggestion, setAnomalySuggestion] = useState<string | null>(null);
    const [isCheckingAnomaly, setIsCheckingAnomaly] = useState(false);
    const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [isAddingNewSize, setIsAddingNewSize] = useState(false);
    const [newSize, setNewSize] = useState('');

    const state = projectInfo?.state || 'Ohio';
    const materialsForState = useMemo(() => STATE_DOT_PIPE_MATERIALS[state] || [], [state]);

    const calculateAvgDepth = useCallback((pipe: PipeRun): number => {
        if (pipe.isConsistentDepth) return pipe.consistentDepth || 0;

        const { tc1, inv1, tc2, inv2 } = pipe;
        if (tc1 == null || inv1 == null || tc2 == null || inv2 == null) return 0;
        const depth1 = Number(tc1) - Number(inv1);
        const depth2 = Number(tc2) - Number(inv2);
        if (isNaN(depth1) || isNaN(depth2) || depth1 < 0 || depth2 < 0) return 0;
        return ((depth1 + depth2) / 2);
    }, []);

    const avgDepth = useMemo(() => calculateAvgDepth(currentPipe), [currentPipe, calculateAvgDepth]);

    const debouncedAnomalyCheck = useCallback((pipe: PipeRun) => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }
        setIsCheckingAnomaly(true);
        debounceTimeout.current = setTimeout(async () => {
            try {
                const suggestion = await detectPipeRunAnomaly(pipe, pipeRuns);
                setAnomalySuggestion(suggestion);
            } catch (error) {
                console.error("Anomaly check failed:", error);
                setAnomalySuggestion(null);
            } finally {
                setIsCheckingAnomaly(false);
            }
        }, 1500); // 1.5 second debounce
    }, [pipeRuns]);

    useEffect(() => {
        const validationErrors = validatePipeRun(currentPipe, avgDepth, isTestMode);
        setErrors(validationErrors);
        
        // Only run anomaly check if there are no basic validation errors
        if (Object.keys(validationErrors).length === 0 && !isTestMode) {
            debouncedAnomalyCheck(currentPipe);
        } else {
            setAnomalySuggestion(null);
            if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
            setIsCheckingAnomaly(false);
        }
        
         return () => {
            if (debounceTimeout.current) {
                clearTimeout(debounceTimeout.current);
            }
        };
    }, [currentPipe, avgDepth, isTestMode, debouncedAnomalyCheck]);
    
    useEffect(() => {
        const serviceType = settings.serviceTypes.find(st => st.name === currentPipe.type);
        const defaultBedding = serviceType?.trenchDefaults.defaultBeddingDepth ?? settings.defaultBeddingDepth;
        setIsManualBedding(pipeRun.bedding_below !== defaultBedding);
    }, [pipeRun.bedding_below, currentPipe.type, settings]);
    
    const runQuantities = useMemo((): MaterialVolumes => {
        const pipeWithDepth = { ...currentPipe, trench_depth_avg: avgDepth };
        return calculateMaterialsTakeoff([pipeWithDepth], [], [], [], [], [], settings).pipeTotal;
    }, [currentPipe, settings, avgDepth]);

    const startStructure = useMemo(() => structures.find(s => s.id === currentPipe.startStructureId), [structures, currentPipe.startStructureId]);
    const endStructure = useMemo(() => structures.find(s => s.id === currentPipe.endStructureId), [structures, currentPipe.endStructureId]);
    
    const availableStructures = useMemo(() => {
        if (!currentPipe.size) return structures;
        return structures.filter(s =>
            s.serviceType === currentPipe.type &&
            s.inverts?.some(inv => 
                inv.size === Number(currentPipe.size) && 
                (!inv.pipeRunId || inv.pipeRunId === currentPipe.item)
            )
        );
    }, [structures, currentPipe.size, currentPipe.item, currentPipe.type]);

    useEffect(() => {
        if (startStructure) {
            setCurrentPipe(p => {
                const newPipe = { ...p, tc1: String(startStructure.topElevation) };
                if (p.size) {
                    const matchingInverts = (startStructure.inverts || []).filter(inv => inv.size === Number(p.size) && !inv.pipeRunId);
                    if (matchingInverts.length === 1) {
                        newPipe.inv1 = matchingInverts[0].invertElevation;
                    }
                }
                return newPipe;
            });
        }
    }, [startStructure]);

    useEffect(() => {
        if (endStructure) {
            setCurrentPipe(p => {
                const newPipe = { ...p, tc2: String(endStructure.topElevation) };
                if (p.size) {
                    const matchingInverts = (endStructure.inverts || []).filter(inv => inv.size === Number(p.size) && !inv.pipeRunId);
                    if (matchingInverts.length === 1) {
                        newPipe.inv2 = matchingInverts[0].invertElevation;
                    }
                }
                return newPipe;
            });
        }
    }, [endStructure]);


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;

        if (name === 'size' && value === '--new--') {
            setIsAddingNewSize(true);
            return;
        }

        const isNumeric = ['length', 'inv1', 'inv2', 'tc1', 'tc2', 'od', 'bedding_below', 'workspace', 'premiumBackfillLength', 'wallThickness', 'spreaderWidth', 'consistentDepth'].includes(name);
        let newPipe: PipeRun = { ...currentPipe, [name]: isNumeric ? (value === '' ? null : Number(value)) : value };

        if (name === 'material') {
            newPipe.size = '';
            newPipe.od = undefined;
        } else if (name === 'size') {
            if (newPipe.material && value) {
                newPipe.od = lookupPipeOD(String(value), newPipe.material);
            } else {
                newPipe.od = undefined;
            }
        } else if (name === 'trenchProtection') {
             if (value !== 'sloping') newPipe.soilType = undefined;
             if (value !== 'trench-box') {
                 newPipe.wallThickness = undefined;
                 newPipe.spreaderWidth = undefined;
             }
        }

        setCurrentPipe(newPipe);
    };

    const handleConsistentDepthToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
        const checked = e.target.checked;
        setIsConsistentDepth(checked);
        if (checked) {
            setCurrentPipe(p => ({ ...p, isConsistentDepth: true, tc1: '', inv1: null, tc2: '', inv2: null, consistentDepth: p.consistentDepth || 3 }));
        } else {
            setCurrentPipe(p => ({ ...p, isConsistentDepth: false, consistentDepth: undefined, inv1: p.inv1 ?? 0, inv2: p.inv2 ?? 0 }));
        }
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        const finalPipe = { ...currentPipe, needsAdjustment: false };
        const finalErrors = validatePipeRun(finalPipe, avgDepth, isTestMode);
        setErrors(finalErrors);
        if (Object.keys(finalErrors).length === 0) {
            onSave(finalPipe);
        }
    };
    
    const handleCopyClick = () => {
        onCopy(currentPipe);
    };

    const handleParseNL = async () => {
        if (!naturalLanguageInput.trim()) return;
        setIsParsing(true);
        try {
            const parsedData = await parseNaturalLanguagePipe(naturalLanguageInput, structures);
            
            const updates: Partial<PipeRun> = { ...parsedData };
            delete (updates as any).startStructureName;
            delete (updates as any).endStructureName;

            // Auto-fill OD if possible
            if (parsedData.size && parsedData.material) {
                updates.od = lookupPipeOD(String(parsedData.size), parsedData.material);
            }

            // Handle start structure
            if (parsedData.startStructureName) {
                let startStructure = structures.find(s => s.structureId.toLowerCase() === parsedData.startStructureName?.toLowerCase());
                if (!startStructure) {
                    startStructure = await onAutoCreateStructure(parsedData.startStructureName, currentPipe.type);
                }
                updates.startStructureId = startStructure.id;
            }

            // Handle end structure
            if (parsedData.endStructureName) {
                let endStructure = structures.find(s => s.structureId.toLowerCase() === parsedData.endStructureName?.toLowerCase());
                if (!endStructure) {
                    endStructure = await onAutoCreateStructure(parsedData.endStructureName, currentPipe.type);
                }
                updates.endStructureId = endStructure.id;
            }

            setCurrentPipe(prev => ({ ...prev, ...updates }));
            setNaturalLanguageInput('');
        } catch (error: any) {
            alert(`AI Parsing Error: ${error.message}`);
        } finally {
            setIsParsing(false);
        }
    };

    const handleAddNewSize = () => {
        if (newSize.trim()) {
            const sizeValue = newSize.trim();
            const newPipe = { ...currentPipe, size: sizeValue };
            if (newPipe.material) {
                newPipe.od = lookupPipeOD(sizeValue, newPipe.material);
            }
            setCurrentPipe(newPipe);
            setIsAddingNewSize(false);
            setNewSize('');
        }
    };

    const sizeOptions = currentPipe.material ? Object.keys(PIPE_ODS_BY_MATERIAL_KEY[currentPipe.material] || {}) : [];
    const isSaveDisabled = Object.keys(errors).length > 0;
    const serviceType = settings.serviceTypes.find(st => st.name === currentPipe.type);
    
    const isSanitary = serviceType?.name === 'Sanitary Sewer';
    const headerStyle = isSanitary 
        ? { backgroundColor: '#28A745' } 
        : { backgroundColor: serviceType?.color || '#6B7280' };

    const tc1Label = startStructure ? `TC at ${startStructure.structureId} (ft)` : 'TC1 (ft)';
    const inv1Label = startStructure ? `INV at ${startStructure.structureId} (ft)` : 'INV1 (ft)';
    const tc2Label = endStructure ? `TC at ${endStructure.structureId} (ft)` : 'TC2 (ft)';
    const inv2Label = endStructure ? `INV at ${endStructure.structureId} (ft)` : 'INV2 (ft)';
    
    const materialInfo = useMemo(() => {
        if (!currentPipe.material || !projectInfo?.state) return { specLink: null, specLabel: null };
        const materials = STATE_DOT_PIPE_MATERIALS[projectInfo.state] || [];
        const selectedMat = materials.find(m => m.key === currentPipe.material);
        if (!selectedMat) return { specLink: null, specLabel: null };

        const { specLink, displayName } = selectedMat;
        const match = displayName.match(/\(([^)]+)\)/); // find text in parentheses
        const specLabel = match ? match[1] : null;
        return { specLink, specLabel };
    }, [currentPipe.material, projectInfo?.state]);

    return (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <div className="p-6 border-b dark:border-gray-700 flex justify-between items-center" style={headerStyle}>
                    <h3 className="text-2xl font-bold text-black">Pipe Run Editor: <span className="font-normal">{currentPipe.type}</span></h3>
                </div>
                <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-6">
                    {/* Natural Language Input */}
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <label htmlFor="nl-input" className="block text-sm font-semibold text-blue-800 dark:text-blue-300">AI Quick Add</label>
                        <div className="mt-2 flex gap-2">
                            <input
                                id="nl-input"
                                type="text"
                                value={naturalLanguageInput}
                                onChange={(e) => setNaturalLanguageInput(e.target.value)}
                                placeholder="e.g., 150ft of 12in RCP from MH-1 to CB-2"
                                className="flex-grow p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                                disabled={isParsing}
                            />
                            <button type="button" onClick={handleParseNL} disabled={isParsing} className="px-4 py-2 font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-blue-400">
                                {isParsing ? 'Parsing...' : 'Parse'}
                            </button>
                        </div>
                    </div>

                    {/* Anomaly Detection */}
                     {anomalySuggestion && (
                        <div className="p-3 bg-yellow-100 dark:bg-yellow-800/50 text-yellow-800 dark:text-yellow-200 rounded-lg flex items-center gap-3 text-sm">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8.257 3.099c.636-1.21 2.37-1.21 3.006 0l4.596 8.753c.636 1.21-.242 2.648-1.503 2.648H5.164c-1.261 0-2.139-1.438-1.503-2.648l4.596-8.753zM10 12.5a1 1 0 100-2 1 1 0 000 2zM9 6a1 1 0 011 1v3a1 1 0 11-2 0V7a1 1 0 011-1z" clipRule="evenodd" /></svg>
                            {anomalySuggestion}
                        </div>
                    )}

                    {/* Identification */}
                    <div className="border-t dark:border-gray-600 pt-6">
                        <h4 className="text-lg font-semibold mb-4 flex items-center">Identification & Material
                         {isCheckingAnomaly && <div className="ml-3 h-4 w-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <InputField label="Item #" name="item" value={currentPipe.item} onChange={handleChange} error={errors.item}/>
                            <InputField label="Length (LF)" name="length" value={currentPipe.length} onChange={handleChange} type="number" step="0.01" error={errors.length}/>
                            <SelectField 
                                label={
                                    <span className="flex items-center justify-between">
                                        <span>Pipe Material</span>
                                        {materialInfo.specLabel && (
                                            <a 
                                                href="#" 
                                                onClick={(e) => e.preventDefault()} 
                                                title="Specification database integration is pending." 
                                                className="ml-2 text-blue-500 opacity-50 cursor-not-allowed flex items-center text-xs font-mono gap-1"
                                            >
                                                <span>{materialInfo.specLabel}</span>
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l-1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" /></svg>
                                            </a>
                                        )}
                                    </span>
                                }
                                name="material" 
                                value={currentPipe.material} 
                                onChange={handleChange} 
                                error={errors.material}>
                                <option value="">Select Material...</option>
                                {materialsForState.map(mat => <option key={mat.key} value={mat.key}>{mat.displayName}</option>)}
                            </SelectField>
                             {isAddingNewSize ? (
                                <div>
                                    <label className="block text-sm font-medium">New Size (in)</label>
                                    <div className="mt-1 flex gap-2">
                                        <input
                                            type="text"
                                            value={newSize}
                                            onChange={(e) => setNewSize(e.target.value)}
                                            className="block w-full rounded-md bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
                                            placeholder="e.g., 21"
                                            autoFocus
                                        />
                                        <button type="button" onClick={handleAddNewSize} className="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700">Add</button>
                                        <button type="button" onClick={() => setIsAddingNewSize(false)} className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-600 rounded-md hover:bg-gray-300">Cancel</button>
                                    </div>
                                </div>
                            ) : (
                                <SelectField label="Size" name="size" value={currentPipe.size} onChange={handleChange} disabled={!currentPipe.material} error={errors.size}>
                                    <option value="">Select Size...</option>
                                    {sizeOptions.map(s => <option key={s} value={s}>{s}"</option>)}
                                    <option value="--new--">Add New Size...</option>
                                </SelectField>
                            )}
                            <div className="md:col-span-2">
                                <InputField label="Outer Diameter (ft)" name="od" value={currentPipe.od?.toFixed(3) || ''} onChange={handleChange} type="number" step="0.001" />
                            </div>
                        </div>
                    </div>
                    {/* Geometry */}
                    <div className="border-t dark:border-gray-600 pt-6">
                        <div className="flex items-center justify-between mb-4">
                             <h4 className="text-lg font-semibold">Geometry</h4>
                             <div className="flex items-center space-x-2">
                                <input type="checkbox" id="consistent-depth-toggle" checked={isConsistentDepth} onChange={handleConsistentDepthToggle} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"/>
                                <label htmlFor="consistent-depth-toggle" className="text-sm font-medium">Consistent Depth</label>
                            </div>
                        </div>
                         {isConsistentDepth ? (
                             <InputField label="Depth (ft)" name="consistentDepth" value={currentPipe.consistentDepth} onChange={handleChange} type="number" step="0.01" error={errors.consistentDepth} />
                         ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               <SelectField label="Start Structure" name="startStructureId" value={currentPipe.startStructureId} onChange={handleChange}>
                                    <option value="">None</option>
                                    {availableStructures.map(s => <option key={s.id} value={s.id}>{s.structureId}</option>)}
                               </SelectField>
                               <SelectField label="End Structure" name="endStructureId" value={currentPipe.endStructureId} onChange={handleChange}>
                                    <option value="">None</option>
                                    {availableStructures.map(s => <option key={s.id} value={s.id}>{s.structureId}</option>)}
                               </SelectField>
                                <InputField label={tc1Label} name="tc1" value={currentPipe.tc1} onChange={handleChange} type="number" step="0.01" error={errors.tc1}/>
                                <InputField label={inv1Label} name="inv1" value={currentPipe.inv1} onChange={handleChange} type="number" step="0.01" error={errors.inv1}/>
                                <InputField label={tc2Label} name="tc2" value={currentPipe.tc2} onChange={handleChange} type="number" step="0.01" error={errors.tc2}/>
                                <InputField label={inv2Label} name="inv2" value={currentPipe.inv2} onChange={handleChange} type="number" step="0.01" error={errors.inv2}/>
                            </div>
                         )}
                         <div className="mt-4 text-center text-sm">
                             Average Trench Depth: <span className="font-bold text-lg">{avgDepth.toFixed(2)} ft</span>
                         </div>
                    </div>

                    {/* Trench Config */}
                    <div className="border-t dark:border-gray-600 pt-6">
                        <h4 className="text-lg font-semibold mb-4">Trench Configuration</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <SelectField label="OSHA Protection" name="trenchProtection" value={currentPipe.trenchProtection} onChange={handleChange} error={errors.trenchProtection}>
                                 <option value="none">None</option>
                                <option value="trench-box">Trench Box</option>
                                <option value="sloping">Sloping</option>
                            </SelectField>
                            {currentPipe.trenchProtection === 'none' && <InputField label="Workspace (ft)" name="workspace" value={currentPipe.workspace} onChange={handleChange} type="number" step="0.1" error={errors.workspace}/>}
                            {currentPipe.trenchProtection === 'trench-box' && <>
                                <SelectField label="Wall Thickness" name="wallThickness" value={currentPipe.wallThickness} onChange={handleChange} error={errors.wallThickness}>
                                    <option value="">Select...</option><option value="6">6"</option><option value="8">8"</option>
                                </SelectField>
                                <InputField label="Spreader Width (ft)" name="spreaderWidth" value={currentPipe.spreaderWidth} onChange={handleChange} type="number" step="0.1" error={errors.spreaderWidth}/>
                            </>}
                            {currentPipe.trenchProtection === 'sloping' && <SelectField label="Soil Type" name="soilType" value={currentPipe.soilType} onChange={handleChange} error={errors.soilType}>
                                <option value="">Select Soil...</option>
                                {Object.keys(OSHA_SOIL_SLOPES).map(s => <option key={s} value={s}>Type {s}</option>)}
                            </SelectField>}
                        </div>
                    </div>

                    {/* Backfill */}
                    <div className="border-t dark:border-gray-600 pt-6">
                         <h4 className="text-lg font-semibold mb-4">Backfill & Materials</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                             <div>
                                <label className="block text-sm font-medium">Bedding Depth (ft)</label>
                                <div className="mt-1 flex">
                                    <input type="number" step="0.1" value={currentPipe.bedding_below} onChange={handleChange} name="bedding_below" className="w-full p-2 rounded-l-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" disabled={!isManualBedding}/>
                                    <button type="button" onClick={() => setIsManualBedding(!isManualBedding)} className={`p-2 rounded-r-md ${isManualBedding ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-600'}`} title={isManualBedding ? 'Switch to Default' : 'Switch to Manual'}>
                                        {isManualBedding ? 'M' : 'D'}
                                    </button>
                                </div>
                            </div>
                             <SelectField label="Bedding Material" name="beddingMaterial" value={currentPipe.beddingMaterial} onChange={handleChange}>
                                {settings.aggregates.map(agg => <option key={agg.id} value={agg.name}>{agg.name}</option>)}
                            </SelectField>
                            <InputField label="Premium Backfill Length (LF)" name="premiumBackfillLength" value={currentPipe.premiumBackfillLength} onChange={handleChange} type="number" step="1"/>
                             <SelectField label="Premium Backfill Material" name="premiumBackfillMaterial" value={currentPipe.premiumBackfillMaterial} onChange={handleChange}>
                                {settings.aggregates.map(agg => <option key={agg.id} value={agg.name}>{agg.name}</option>)}
                            </SelectField>
                        </div>
                    </div>
                </form>
                 {/* Footer */}
                <div className="p-4 bg-gray-100 dark:bg-gray-900/50 border-t dark:border-gray-700 mt-auto">
                     <h5 className="text-sm font-semibold text-center mb-3">Calculated Quantities (for this run)</h5>
                     <div className="grid grid-cols-5 gap-4">
                        <CalculatedQuantity label="Excavation" value={runQuantities.excavation} unit="CY" />
                        <CalculatedQuantity label="Bedding" value={runQuantities.bedding} unit="CY" />
                        <CalculatedQuantity label="Backfill" value={runQuantities.backfill} unit="CY" />
                        <CalculatedQuantity label="Premium BF" value={runQuantities.premiumBackfill} unit="CY" />
                        <CalculatedQuantity label="Spoils" value={runQuantities.spoils} unit="CY" />
                    </div>
                </div>
                <div className="p-4 border-t dark:border-gray-700 flex justify-end gap-4">
                    <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600">Cancel</button>
                    <button type="button" onClick={handleCopyClick} className="px-4 py-2 text-sm font-medium text-white bg-gray-500 rounded-md hover:bg-gray-600">Copy</button>
                    <button type="submit" onClick={handleSave} disabled={isSaveDisabled} className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed">Save</button>
                </div>
            </div>
        </div>
    );
};