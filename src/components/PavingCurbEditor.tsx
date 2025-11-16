import React, { useState, useEffect, useMemo } from 'react';
import type { PavingCurbItem, ProjectSettings, PavingLayer } from '../types';
import { PAVING_SURFACE_TYPES, REBAR_SIZES } from '../constants';
import { CurbProfileDisplayDiagram } from './CurbProfileDisplayDiagram';

interface PavingCurbEditorProps {
    item: PavingCurbItem;
    onSave: (item: PavingCurbItem) => void;
    onCancel: () => void;
    settings: ProjectSettings;
}

const InputField: React.FC<{ label: string; name: string; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; step?: string; disabled?: boolean; }> = 
({ label, name, value, onChange, type = 'text', step, disabled = false }) => (
    <div>
        <label htmlFor={String(name)} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        <input
            id={String(name)}
            name={String(name)}
            type={type}
            value={value ?? ''}
            onChange={onChange}
            step={step}
            disabled={disabled}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 disabled:bg-gray-200 dark:disabled:bg-gray-600"
        />
    </div>
);

const SelectField: React.FC<{ label: string; name: string; value: any; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; children: React.ReactNode; }> =
({ label, name, value, onChange, children }) => (
    <div>
        <label htmlFor={String(name)} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        <select
            id={String(name)}
            name={String(name)}
            value={value ?? ''}
            onChange={onChange}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
        >
            {children}
        </select>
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

const PavingDiagram: React.FC<{
    surfaceLayer: { name: string, depth: number };
    baseLayers: PavingLayer[];
    settings: ProjectSettings;
}> = ({ surfaceLayer, baseLayers, settings }) => {
    const allLayers = [surfaceLayer, ...baseLayers.map(l => ({ name: settings.aggregates.find(a => a.id === l.materialId)?.name || 'Unknown', depth: l.depth }))];
    const totalDepth = allLayers.reduce((sum, l) => sum + l.depth, 0);

    const layerColors = ['#4A5568', '#718096', '#A0AEC0', '#CBD5E0', '#E2E8F0'];

    return (
        <div className="w-full bg-gray-100 dark:bg-gray-900/50 p-4 rounded-lg flex flex-col items-center">
            <h4 className="text-sm font-semibold mb-2">Paving Cross-Section</h4>
            <div className="w-48 border-2 border-gray-500 dark:border-gray-400 bg-white dark:bg-gray-800">
                {allLayers.map((layer, index) => (
                    <div key={index} style={{ height: `${Math.max(20, (layer.depth / totalDepth) * 100)}%`, backgroundColor: layerColors[index % layerColors.length] }} className="flex items-center justify-center text-white text-xs font-bold text-center p-1 relative group">
                        <div className="absolute left-full ml-2 w-48 text-left text-gray-800 dark:text-gray-200 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none bg-white dark:bg-gray-800 p-1 rounded shadow-lg z-10">
                            <strong>{layer.name}</strong><br/>{layer.depth}" thick
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const BaseLayersEditor: React.FC<{
    layers: PavingLayer[];
    onChange: (layers: PavingLayer[]) => void;
    settings: ProjectSettings;
}> = ({ layers, onChange, settings }) => {
    const handleLayerChange = (id: string, field: keyof PavingLayer, value: any) => {
        onChange(layers.map(layer => layer.id === id ? { ...layer, [field]: value } : layer));
    };

    const addLayer = () => {
        const newLayer: PavingLayer = {
            id: `layer-${Date.now()}`,
            materialId: settings.aggregates[0]?.id || '',
            depth: 4,
            fluffFactor: 0.10,
        };
        onChange([...layers, newLayer]);
    };

    const removeLayer = (id: string) => {
        onChange(layers.filter(layer => layer.id !== id));
    };

    return (
        <div className="space-y-3">
            {layers.map((layer, index) => (
                <div key={layer.id} className="grid grid-cols-12 gap-2 items-end p-2 bg-gray-50 dark:bg-gray-900/50 rounded-md">
                    <div className="col-span-6"><SelectField label={`Layer ${index + 1} Material`} name={`materialId-${layer.id}`} value={layer.materialId} onChange={e => handleLayerChange(layer.id, 'materialId', e.target.value)}>
                        {settings.aggregates.map(agg => <option key={agg.id} value={agg.id}>{agg.name}</option>)}
                    </SelectField></div>
                    <div className="col-span-5"><InputField label="Depth (in)" name={`depth-${layer.id}`} value={layer.depth} onChange={e => handleLayerChange(layer.id, 'depth', Number(e.target.value))} type="number" step="0.1" /></div>
                    <div className="col-span-1"><button type="button" onClick={() => removeLayer(layer.id)} className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-full">&times;</button></div>
                </div>
            ))}
            <button type="button" onClick={addLayer} className="w-full px-4 py-2 text-sm font-medium text-blue-600 border-2 border-dashed border-blue-400 rounded-md hover:bg-blue-50 dark:hover:bg-blue-900/30">
                + Add Base Layer
            </button>
        </div>
    );
};


export const PavingCurbEditor: React.FC<PavingCurbEditorProps> = ({ item, onSave, onCancel, settings }) => {
    const [current, setCurrent] = useState<PavingCurbItem>(item);

    useEffect(() => {
        setCurrent(item);
    }, [item]);

    useEffect(() => {
        const newDefaults: Partial<PavingCurbItem> = {};
        let needsUpdate = false;

        if (current.itemType === 'Curb') {
            if (current.unit !== 'LF') { newDefaults.unit = 'LF'; needsUpdate = true; }
            const currentProfile = settings.curbDefinitions.find(def => def.id === current.curbDefinitionId);
            if (!currentProfile || currentProfile.profileType === 'barrier') {
                newDefaults.curbDefinitionId = settings.curbDefinitions.find(def => def.profileType !== 'barrier')?.id;
                needsUpdate = true;
            }
        } else if (current.itemType === 'Barrier Wall') {
            if (current.unit !== 'LF') { newDefaults.unit = 'LF'; needsUpdate = true; }
            const currentProfile = settings.curbDefinitions.find(def => def.id === current.curbDefinitionId);
            if (!currentProfile || currentProfile.profileType !== 'barrier') {
                newDefaults.curbDefinitionId = settings.curbDefinitions.find(def => def.profileType === 'barrier')?.id;
                needsUpdate = true;
            }
        } else { // Paving or Other
            if (current.unit === 'LF') { newDefaults.unit = 'SF'; needsUpdate = true; }
        }

        if (needsUpdate) {
            setCurrent(prev => ({ ...prev, ...newDefaults }));
        }
    }, [current.itemType, current.curbDefinitionId, settings.curbDefinitions]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const isNumeric = ['length', 'area', 'depth', 'baseDepth', 'curbUnderdrainPipeSize', 'rebarSpacingX', 'rebarSpacingY', 'chairSpacing'].includes(name);
        const newCurrent = { ...current, [name]: isNumeric ? (value === '' ? undefined : Number(value)) : value };
        setCurrent(newCurrent);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(current);
    };

    const availableProfiles = useMemo(() => {
        if (current.itemType === 'Curb') {
            return settings.curbDefinitions.filter(def => def.profileType !== 'barrier');
        }
        if (current.itemType === 'Barrier Wall') {
            return settings.curbDefinitions.filter(def => def.profileType === 'barrier');
        }
        return [];
    }, [current.itemType, settings.curbDefinitions]);

    const calculatedPrimaryQuantity = useMemo(() => {
        if (current.itemType === 'Curb' || current.itemType === 'Barrier Wall') {
            return `${(current.length ?? 0).toFixed(2)} LF`;
        }
        const areaSF = current.area ?? 0;
        if (current.unit === 'SY') {
            return `${(areaSF / 9).toFixed(2)} SY`;
        }
        return `${areaSF.toFixed(2)} SF`;
    }, [current]);

    const calculatedVolume = useMemo(() => {
        if ((current.itemType === 'Curb' || current.itemType === 'Barrier Wall') && current.curbDefinitionId) {
            const curbDef = settings.curbDefinitions.find(c => c.id === current.curbDefinitionId);
            const vol = (current.length ?? 0) * (curbDef?.volumePerLF ?? 0);
            return { value: vol, unit: 'CY Concrete' };
        }
        const vol = ((current.area ?? 0) * ((current.depth ?? 0) / 12)) / 27;
        return { value: vol, unit: 'CY Surface' };
    }, [current, settings.curbDefinitions]);


    const renderSurfaceTypeField = () => {
        const isCurbOrBarrier = current.itemType === 'Curb' || current.itemType === 'Barrier Wall';
        const curbDef = isCurbOrBarrier ? settings.curbDefinitions.find(c => c.id === current.curbDefinitionId) : undefined;
        
        switch (current.itemType) {
            case 'Paving':
                return <SelectField label="Surface Type" name="surfaceType" value={current.surfaceType ?? ''} onChange={handleChange}>
                    {PAVING_SURFACE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </SelectField>;
            case 'Curb':
            case 'Barrier Wall':
                 return (
                     <div>
                        <SelectField label="Profile" name="curbDefinitionId" value={current.curbDefinitionId ?? ''} onChange={handleChange}>
                            {availableProfiles.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </SelectField>
                        {curbDef?.diagramUrl && (
                            <div className="mt-1 text-right">
                                <a href={curbDef.diagramUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-500 hover:underline flex items-center justify-end gap-1">
                                     <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l-1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
                                    </svg>
                                    View Standard Drawing
                                </a>
                            </div>
                        )}
                     </div>
                 );
            case 'Other':
                return <InputField label="Surface Type" name="surfaceType" value={current.surfaceType ?? ''} onChange={handleChange} />;
            default: return null;
        }
    };
    
    const showReinforcement = current.itemType === 'Paving' && current.surfaceType === 'Structural Concrete';
    const isPavingItem = current.itemType === 'Paving' || current.itemType === 'Other';
    const isCurbOrBarrier = current.itemType === 'Curb' || current.itemType === 'Barrier Wall';

    const curbDef = useMemo(() => isCurbOrBarrier ? settings.curbDefinitions.find(c => c.id === current.curbDefinitionId) : undefined, [isCurbOrBarrier, settings.curbDefinitions, current.curbDefinitionId]);


    return (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <div className="p-6 border-b dark:border-gray-700">
                    <h3 className="text-xl font-bold">Paving, Curb & Barrier Editor</h3>
                </div>
                <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-6">
                    {/* Item Type & Surface */}
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <SelectField label="Item Type" name="itemType" value={current.itemType} onChange={handleChange}>
                            <option value="Paving">Paving</option>
                            <option value="Curb">Curb</option>
                            <option value="Barrier Wall">Barrier Wall</option>
                            <option value="Other">Other</option>
                        </SelectField>
                        {renderSurfaceTypeField()}
                    </div>
                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                        <textarea id="description" name="description" value={current.description} onChange={handleChange} rows={2} className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"></textarea>
                    </div>

                    {/* Dimensions */}
                    <div className="border-t dark:border-gray-600 pt-6">
                         <h4 className="text-lg font-semibold mb-4">Dimensions</h4>
                        {current.itemType === 'Curb' || current.itemType === 'Barrier Wall' ? (
                            <InputField label="Length (ft)" name="length" value={current.length ?? 0} onChange={handleChange} type="number" step="0.01" />
                        ) : (
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <InputField label="Area (SF)" name="area" value={current.area ?? 0} onChange={handleChange} type="number" step="0.01" />
                                <InputField label="Thickness (in)" name="depth" value={current.depth ?? 0} onChange={handleChange} type="number" step="0.1" />
                                <SelectField label="Unit" name="unit" value={current.unit} onChange={e => setCurrent(prev => ({...prev, unit: e.target.value as any}))}>
                                    <option value="SF">SF</option>
                                    <option value="SY">SY</option>
                                </SelectField>
                            </div>
                        )}
                        <div className="mt-4 grid grid-cols-2 gap-4 text-center text-sm p-4 bg-gray-100 dark:bg-gray-900/50 rounded-lg">
                            <div>
                                <p className="font-medium text-gray-600 dark:text-gray-400">Primary Quantity</p>
                                <p className="font-bold text-lg">{calculatedPrimaryQuantity}</p>
                            </div>
                             <div>
                                <p className="font-medium text-gray-600 dark:text-gray-400">Calculated Volume</p>
                                <p className="font-bold text-lg">{calculatedVolume.value.toFixed(2)} <span className="text-sm font-normal">{calculatedVolume.unit}</span></p>
                            </div>
                        </div>
                    </div>
                    
                    {isCurbOrBarrier && (
                        <div className="border-t dark:border-gray-600 pt-6">
                            <h4 className="text-lg font-semibold mb-4 text-center">Profile Diagram</h4>
                            <CurbProfileDisplayDiagram definition={curbDef} />
                        </div>
                    )}

                    {/* Base */}
                     <div className="border-t dark:border-gray-600 pt-6">
                        <h4 className="text-lg font-semibold mb-4">Base Preparation</h4>
                        <div className={`grid grid-cols-1 ${isPavingItem ? 'md:grid-cols-2' : ''} gap-6`}>
                            <BaseLayersEditor layers={current.baseLayers} onChange={(newLayers) => setCurrent(p => ({...p, baseLayers: newLayers}))} settings={settings} />
                             {isPavingItem && (
                                <PavingDiagram surfaceLayer={{name: current.surfaceType || 'Surface', depth: current.depth || 0}} baseLayers={current.baseLayers} settings={settings}/>
                             )}
                        </div>
                    </div>

                    {/* Reinforcement */}
                    {showReinforcement && (
                        <div className="border-t dark:border-gray-600 pt-6">
                            <h4 className="text-lg font-semibold mb-4">Reinforcement</h4>
                            <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-md space-y-2 divide-y dark:divide-gray-700">
                                <ToggleSwitch label="Include Reinforcement" checked={!!current.hasReinforcement} onChange={(checked) => setCurrent(prev => ({ ...prev, hasReinforcement: checked }))} />
                                {current.hasReinforcement && (
                                    <div className="pt-4 pl-2 space-y-4">
                                        <SelectField label="Reinforcement Type" name="reinforcementType" value={current.reinforcementType ?? 'wire_mesh'} onChange={e => setCurrent(prev => ({...prev, reinforcementType: e.target.value as any}))}>
                                            <option value="wire_mesh">Welded Wire Fabric</option>
                                            <option value="rebar">Standard Rebar</option>
                                        </SelectField>

                                        {current.reinforcementType === 'rebar' && (
                                            <div className="grid grid-cols-2 gap-4 border-t dark:border-gray-600 pt-4">
                                                 <SelectField label="Rebar Size" name="rebarSize" value={current.rebarSize ?? '#4'} onChange={handleChange}>
                                                    {REBAR_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
                                                </SelectField>
                                                <InputField label="Chair Spacing (SF/chair)" name="chairSpacing" value={current.chairSpacing ?? 16} onChange={handleChange} type="number"/>
                                                <InputField label="Grid Spacing X (in)" name="rebarSpacingX" value={current.rebarSpacingX ?? 12} onChange={handleChange} type="number"/>
                                                <InputField label="Grid Spacing Y (in)" name="rebarSpacingY" value={current.rebarSpacingY ?? 12} onChange={handleChange} type="number"/>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </form>
                <div className="p-4 mt-auto border-t dark:border-gray-700 flex justify-end gap-4">
                    <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600">Cancel</button>
                    <button type="submit" onClick={handleSave} className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Save</button>
                </div>
            </div>
        </div>
    );
};