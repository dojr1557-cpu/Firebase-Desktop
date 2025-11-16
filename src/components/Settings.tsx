import React, { useState } from 'react';
import type { ProjectSettings, ServiceType, Aggregate, ProjectInfo, TakeoffScopes, RiprapDefinition, CurbDefinition, GlobalSettings, LibraryMaterial } from '../types';
import { STATE_DOT_AGGREGATES, DEFAULT_SERVICE_TYPES } from '../constants';
import { CurbDefinitionEditor } from './CurbDefinitionEditor';
import { parseNaturalLanguageMaterial } from '../services/geminiService';
import { loadGlobalSettings, saveGlobalSettings } from '../services/globalSettingsService';


interface SettingsProps {
    settings: ProjectSettings;
    projectInfo: ProjectInfo | null;
    onSettingsChange: (newSettings: ProjectSettings) => void;
    onProjectInfoChange: (newInfo: ProjectInfo | null) => void;
}

type SettingsTab = 'project' | 'scopes' | 'utilities' | 'materials' | 'ai';

const TabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => {
    return (
        <button
            onClick={onClick}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                active 
                ? 'bg-blue-600 text-white' 
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
        >
            {children}
        </button>
    );
};

export const Settings: React.FC<SettingsProps> = ({ settings, projectInfo, onSettingsChange, onProjectInfoChange }) => {
    const [activeTab, setActiveTab] = useState<SettingsTab>('project');
    const [newServiceTypeName, setNewServiceTypeName] = useState('');
    
    const [newProjectAggregateNL, setNewProjectAggregateNL] = useState('');
    const [isAddingProjectAgg, setIsAddingProjectAgg] = useState(false);
    const [addAggError, setAddAggError] = useState('');

    const [newRiprapDefNL, setNewRiprapDefNL] = useState('');
    const [isAddingRiprap, setIsAddingRiprap] = useState(false);
    const [addRiprapError, setAddRiprapError] = useState('');

    const [newCurbNL, setNewCurbNL] = useState('');
    const [isAddingCurb, setIsAddingCurb] = useState(false);
    const [addCurbError, setAddCurbError] = useState('');


    const handleProjectInfoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        if (projectInfo) {
            const { name, value } = e.target;
            let finalValue: string | number = value;
            if ((e.target as HTMLInputElement).type === 'number') {
                finalValue = value === '' ? 0 : Number(value);
            }
            onProjectInfoChange({
                ...projectInfo,
                [name]: finalValue
            });
        }
    };
    
    const handleScopeChange = (scope: keyof TakeoffScopes) => {
        const newScopes = { ...settings.takeoffScopes, [scope]: !settings.takeoffScopes[scope] };
        onSettingsChange({ ...settings, takeoffScopes: newScopes });
    };

    const handleAggregateChange = (id: string, field: keyof Aggregate, value: string | number) => {
        const updatedAggregates = settings.aggregates.map(agg => 
            agg.id === id ? { ...agg, [field]: value } : agg
        );
        onSettingsChange({ ...settings, aggregates: updatedAggregates });
    };

    const handleAddProjectAggregate = async () => {
        if (!newProjectAggregateNL.trim()) return;
        setIsAddingProjectAgg(true);
        setAddAggError('');
        try {
            const parsed = await parseNaturalLanguageMaterial(newProjectAggregateNL, 'aggregate') as Partial<Aggregate>;
            const newAggregate: Aggregate = {
                id: `agg-project-${Date.now()}`,
                name: parsed.name || 'Unnamed Material',
                unitWeight: parsed.unitWeight || 1.5,
                isGlobal: false,
            };
            onSettingsChange({
                ...settings,
                aggregates: [...settings.aggregates, newAggregate]
            });
            setNewProjectAggregateNL('');
        } catch (e: any) {
            setAddAggError(e.message);
        } finally {
            setIsAddingProjectAgg(false);
        }
    };
    
    const handleDeleteAggregate = (id: string) => {
        onSettingsChange({ ...settings, aggregates: settings.aggregates.filter(a => a.id !== id) });
    };

    const handleRiprapDefChange = (id: string, field: keyof RiprapDefinition, value: string | number) => {
        const updated = settings.riprapDefinitions.map(def => 
            def.id === id ? { ...def, [field]: value } : def
        );
        onSettingsChange({ ...settings, riprapDefinitions: updated });
    };

    const handleAddProjectRiprap = async () => {
        if (!newRiprapDefNL.trim()) return;
        setIsAddingRiprap(true);
        setAddRiprapError('');
        try {
            const parsed = await parseNaturalLanguageMaterial(newRiprapDefNL, 'riprap') as Partial<RiprapDefinition>;
            const newDef: RiprapDefinition = {
                id: `rr-def-project-${Date.now()}`,
                name: parsed.name || 'Unnamed Riprap',
                unitWeight: parsed.unitWeight || 1.7,
                isGlobal: false,
            };
            onSettingsChange({
                ...settings,
                riprapDefinitions: [...settings.riprapDefinitions, newDef]
            });
            setNewRiprapDefNL('');
        } catch (e: any) {
            setAddRiprapError(e.message);
        } finally {
            setIsAddingRiprap(false);
        }
    };
    
    const handleDeleteRiprapDef = (id: string) => {
        onSettingsChange({ ...settings, riprapDefinitions: settings.riprapDefinitions.filter(d => d.id !== id) });
    };
    
    const handleAddProjectCurb = async () => {
        if (!newCurbNL.trim()) return;
        setIsAddingCurb(true); setAddCurbError('');
        try {
            const parsed = await parseNaturalLanguageMaterial(newCurbNL, 'curb') as Partial<CurbDefinition>;
            const newDef: CurbDefinition = {
                id: `curb-def-project-${Date.now()}`,
                name: parsed.name || 'New Custom Curb',
                isStandard: false,
                profileType: parsed.profileType || 'custom',
                volumePerLF: parsed.volumePerLF || 0,
                dimensions: parsed.dimensions || { width: 0, height: 0 },
                isGlobal: false,
            };
            onSettingsChange({
                ...settings,
                curbDefinitions: [...settings.curbDefinitions, newDef],
            });
            setNewCurbNL('');
        } catch (e: any) { setAddCurbError(e.message); } finally { setIsAddingCurb(false); }
    };


    const handleAddServiceType = () => {
        if (newServiceTypeName.trim() === '') return;
        const newType: ServiceType = {
            id: `st-custom-${Date.now()}`,
            name: newServiceTypeName.trim(),
            color: '#cccccc',
            defaultBeddingMaterialId: settings.aggregates[0]?.id || '',
            defaultBackfillMaterialId: settings.aggregates[0]?.id || '',
            trenchDefaults: {
                defaultBeddingDepth: 0.5,
                defaultWorkspace: 3,
            }
        };
        onSettingsChange({ ...settings, serviceTypes: [...settings.serviceTypes, newType] });
        setNewServiceTypeName('');
    };

    const handleDeleteServiceType = (id: string) => {
        onSettingsChange({ ...settings, serviceTypes: settings.serviceTypes.filter(st => st.id !== id) });
    };

    const handleServiceTypeChange = (id: string, field: keyof ServiceType, value: string) => {
        const updatedServiceTypes = settings.serviceTypes.map(st =>
            st.id === id ? { ...st, [field]: value } : st
        );
        onSettingsChange({ ...settings, serviceTypes: updatedServiceTypes });
    };

    const handleTrenchDefaultChange = (id: string, field: string, value: string | number) => {
         const updatedServiceTypes = settings.serviceTypes.map(st =>
            st.id === id ? { ...st, trenchDefaults: { ...st.trenchDefaults, [field]: value } } : st
        );
        onSettingsChange({ ...settings, serviceTypes: updatedServiceTypes });
    };
    
    const handleStandardServiceTypeToggle = (type: Omit<ServiceType, 'defaultBeddingMaterialId' | 'defaultBackfillMaterialId' | 'trenchDefaults'>, isChecked: boolean) => {
        let newServiceTypes: ServiceType[];
        if (isChecked) {
            const newServiceType: ServiceType = {
                ...type,
                defaultBeddingMaterialId: settings.aggregates[0]?.id || '',
                defaultBackfillMaterialId: settings.aggregates[1] ? settings.aggregates[1].id : (settings.aggregates[0]?.id || ''),
                trenchDefaults: {
                    defaultBeddingDepth: 0.5,
                    defaultWorkspace: 3,
                }
            };
            newServiceTypes = [...settings.serviceTypes, newServiceType];
        } else {
            newServiceTypes = settings.serviceTypes.filter(st => st.id !== type.id);
        }
        onSettingsChange({ ...settings, serviceTypes: newServiceTypes });
    };

    const handleAISettingChange = (setting: keyof ProjectSettings, value: boolean) => {
        onSettingsChange({ ...settings, [setting]: value });
    };
    
    const handlePromoteToGlobal = () => {
        const currentGlobalSettings = loadGlobalSettings();
        const existingGlobalNames = new Set(currentGlobalSettings.materials.map(m => m.name));
        const newGlobalMaterials: LibraryMaterial[] = [];

        settings.aggregates.forEach(agg => {
            if (!agg.isGlobal && !existingGlobalNames.has(agg.name)) {
                newGlobalMaterials.push({
                    id: `agg-global-${Date.now()}-${agg.name.replace(/\s/g, '')}`, name: agg.name,
                    unitWeight: agg.unitWeight, specLink: agg.specLink, materialType: 'aggregate'
                });
                existingGlobalNames.add(agg.name);
            }
        });

        settings.riprapDefinitions.forEach(rr => {
            if (!rr.isGlobal && !existingGlobalNames.has(rr.name)) {
                newGlobalMaterials.push({
                    id: `rr-global-${Date.now()}-${rr.name.replace(/\s/g, '')}`, name: rr.name,
                    unitWeight: rr.unitWeight, materialType: 'riprap'
                });
                existingGlobalNames.add(rr.name);
            }
        });

        settings.curbDefinitions.forEach(c => {
            if (!c.isGlobal && !existingGlobalNames.has(c.name)) {
                const { isGlobal, ...curbProps } = c;
                newGlobalMaterials.push({
                    ...curbProps, id: `curb-global-${Date.now()}-${c.name.replace(/\s/g, '')}`,
                    materialType: 'curb'
                });
                existingGlobalNames.add(c.name);
            }
        });

        if (newGlobalMaterials.length === 0) {
            alert("No new project-specific materials to add to the global library.");
            return;
        }

        const updatedGlobalSettings: GlobalSettings = {
            ...currentGlobalSettings, materials: [...currentGlobalSettings.materials, ...newGlobalMaterials]
        };
        saveGlobalSettings(updatedGlobalSettings);

        const newGlobalMaterialNames = new Set(newGlobalMaterials.map(m => m.name));
        const updatedProjectSettings: ProjectSettings = {
            ...settings,
            aggregates: settings.aggregates.map(agg => 
                !agg.isGlobal && newGlobalMaterialNames.has(agg.name) ? { ...agg, isGlobal: true } : agg
            ),
            riprapDefinitions: settings.riprapDefinitions.map(rr => 
                !rr.isGlobal && newGlobalMaterialNames.has(rr.name) ? { ...rr, isGlobal: true } : rr
            ),
            curbDefinitions: settings.curbDefinitions.map(c => 
                !c.isGlobal && newGlobalMaterialNames.has(c.name) ? { ...c, isGlobal: true } : c
            )
        };
        onSettingsChange(updatedProjectSettings);
        
        alert(`${newGlobalMaterials.length} material(s) have been added to the global library.`);
    };


    const scopeOptions: { key: keyof TakeoffScopes; label: string }[] = [
        { key: 'utilities', label: 'Underground Utilities' },
        { key: 'structures', label: 'Structures & Appurtenances' },
        { key: 'environmental', label: 'Environmental (SWPPP)' },
        { key: 'pavingCurb', label: 'Paving & Curb' },
        { key: 'boxCulverts', label: 'Box Culverts' },
        { key: 'bridges', label: 'Bridges' },
        { key: 'massExcavation', label: 'Mass Excavation' },
        { key: 'restoration', label: 'Restoration' },
    ];


    return (
        <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg max-w-4xl mx-auto">
            <div className="px-4 py-5 sm:px-6 border-b dark:border-gray-700">
                <h2 className="text-2xl font-bold leading-6 text-gray-900 dark:text-white">Project Settings</h2>
                <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
                    Edit project-wide details, defaults and calculation rules.
                </p>
            </div>
            
            <div className="p-4 sm:p-6 border-b dark:border-gray-700">
                <div className="flex space-x-2 flex-wrap gap-2">
                    <TabButton active={activeTab === 'project'} onClick={() => setActiveTab('project')}>Project</TabButton>
                    <TabButton active={activeTab === 'scopes'} onClick={() => setActiveTab('scopes')}>Scopes</TabButton>
                    <TabButton active={activeTab === 'utilities'} onClick={() => setActiveTab('utilities')}>Utilities</TabButton>
                    <TabButton active={activeTab === 'materials'} onClick={() => setActiveTab('materials')}>Materials</TabButton>
                    <TabButton active={activeTab === 'ai'} onClick={() => setActiveTab('ai')}>AI Settings</TabButton>
                </div>
            </div>

            <div className="px-4 py-5 sm:px-6">
                {activeTab === 'project' && (
                    <div className="space-y-6">
                        {projectInfo && (
                            <div>
                                <h3 className="text-lg font-semibold mb-4">Project Information</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="title" className="block text-sm font-medium">Project Title</label>
                                        <input type="text" name="title" id="title" value={projectInfo.title} onChange={handleProjectInfoChange} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" />
                                    </div>
                                    <div>
                                        <label htmlFor="number" className="block text-sm font-medium">Project Number</label>
                                        <input type="text" name="number" id="number" value={projectInfo.number} readOnly className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-900 shadow-sm" />
                                    </div>
                                    <div>
                                        <label htmlFor="estimator" className="block text-sm font-medium">Estimator</label>
                                        <input type="text" name="estimator" id="estimator" value={projectInfo.estimator} onChange={handleProjectInfoChange} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" />
                                    </div>
                                    <div>
                                        <label htmlFor="state" className="block text-sm font-medium">Job State</label>
                                        <select name="state" id="state" value={projectInfo.state} onChange={handleProjectInfoChange} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm">
                                            {Object.keys(STATE_DOT_AGGREGATES).map(stateName => (
                                                <option key={stateName} value={stateName}>{stateName}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label htmlFor="engineersEstimate" className="block text-sm font-medium">Engineer's Estimate</label>
                                        <input type="number" name="engineersEstimate" id="engineersEstimate" value={projectInfo.engineersEstimate || ''} onChange={handleProjectInfoChange} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" placeholder="e.g., 1500000" />
                                    </div>
                                    <div>
                                        <label htmlFor="completionDate" className="block text-sm font-medium">Completion Date</label>
                                        <input type="date" name="completionDate" id="completionDate" value={projectInfo.completionDate || ''} onChange={handleProjectInfoChange} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" />
                                    </div>
                                     <div className="md:col-span-2">
                                        <label htmlFor="address" className="block text-sm font-medium">Project Address / Location</label>
                                        <textarea name="address" id="address" value={projectInfo.address} onChange={handleProjectInfoChange} rows={3} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm"></textarea>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
                
                {activeTab === 'scopes' && (
                     <div className="space-y-6">
                        <h3 className="text-lg font-semibold mb-4">Project Takeoff Scopes</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Enable or disable takeoff modules for this specific project.</p>
                        <div className="grid grid-cols-2 gap-4">
                            {scopeOptions.map(scope => (
                                <label key={scope.key} className="flex items-center space-x-2 p-3 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 border dark:border-gray-600">
                                    <input
                                        type="checkbox"
                                        checked={settings.takeoffScopes[scope.key]}
                                        onChange={() => handleScopeChange(scope.key)}
                                        className="h-5 w-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                    />
                                    <span className="font-medium">{scope.label}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'utilities' && (
                    <div className="space-y-6">
                        <h3 className="text-lg font-semibold">Service Types & Trench Defaults</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Define pipe systems, assign colors, and set default materials and trench configurations.</p>
                        
                        <div>
                            <h4 className="font-semibold mb-3">Enable Standard Service Types</h4>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                {DEFAULT_SERVICE_TYPES.map(type => (
                                    <label key={type.id} className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
                                        <input
                                            type="checkbox"
                                            checked={settings.serviceTypes.some(st => st.id === type.id)}
                                            onChange={(e) => handleStandardServiceTypeToggle(type, e.target.checked)}
                                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                        />
                                        <span>{type.name}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div>
                            <h4 className="font-semibold mb-3">Manage Service Types</h4>
                            <div className="flex gap-2 mb-4">
                                <input type="text" value={newServiceTypeName} onChange={(e) => setNewServiceTypeName(e.target.value)} placeholder="Add new custom service type name" className="flex-grow block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"/>
                                <button onClick={handleAddServiceType} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Add Custom</button>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {settings.serviceTypes.length > 0 ? (
                                settings.serviceTypes.map(st => (
                                    <div key={st.id} className="p-4 bg-gray-100 dark:bg-gray-700/50 rounded-lg border dark:border-gray-600">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex items-center gap-3">
                                                <input type="color" value={st.color} onChange={(e) => handleServiceTypeChange(st.id, 'color', e.target.value)} className="w-8 h-8 rounded-full border-none cursor-pointer" style={{backgroundColor: st.color}}/>
                                                <input type="text" value={st.name} onChange={(e) => handleServiceTypeChange(st.id, 'name', e.target.value)} className="text-md font-semibold bg-transparent border-b border-gray-400 focus:border-blue-500 focus:outline-none"/>
                                            </div>
                                            <button onClick={() => handleDeleteServiceType(st.id)} className="text-red-500 hover:text-red-700"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg></button>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-4">
                                            <div>
                                                <label className="block font-medium text-gray-600 dark:text-gray-300">Default Bedding Material</label>
                                                <select value={st.defaultBeddingMaterialId} onChange={(e) => handleServiceTypeChange(st.id, 'defaultBeddingMaterialId', e.target.value)} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                                                    {settings.aggregates.map(agg => <option key={agg.id} value={agg.id}>{agg.name}</option>)}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block font-medium text-gray-600 dark:text-gray-300">Default Premium Backfill</label>
                                                <select value={st.defaultBackfillMaterialId} onChange={(e) => handleServiceTypeChange(st.id, 'defaultBackfillMaterialId', e.target.value)} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                                                    {settings.aggregates.map(agg => <option key={agg.id} value={agg.id}>{agg.name}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                        <div className="p-3 bg-white dark:bg-gray-800 rounded-md">
                                            <h5 className="text-sm font-semibold mb-2 text-gray-700 dark:text-gray-200">Default Trench Settings</h5>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                                                <div>
                                                    <label className="block font-medium text-gray-600 dark:text-gray-300">Bedding (ft)</label>
                                                    <input type="number" step="0.1" value={st.trenchDefaults.defaultBeddingDepth} onChange={(e) => handleTrenchDefaultChange(st.id, 'defaultBeddingDepth', Number(e.target.value))} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" />
                                                </div>
                                                <div>
                                                    <label className="block font-medium text-gray-600 dark:text-gray-300">Workspace (ft)</label>
                                                    <input type="number" step="0.1" value={st.trenchDefaults.defaultWorkspace} onChange={(e) => handleTrenchDefaultChange(st.id, 'defaultWorkspace', Number(e.target.value))} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">No service types enabled. Select from the standard types above or add a custom one.</p>
                            )}
                        </div>
                    </div>
                )}

                 {activeTab === 'materials' && (
                     <div className="space-y-8">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-semibold">Material Libraries</h3>
                            <button
                                onClick={handlePromoteToGlobal}
                                title="Adds all non-global materials from this project to the global library for use in future projects."
                                className="px-3 py-1.5 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700"
                            >
                                Add Project Materials to Global Library
                            </button>
                        </div>
                        {/* Aggregates */}
                         <div>
                            <h3 className="text-lg font-semibold mb-4">Aggregate Materials</h3>
                            <p className="mt-1 mb-4 max-w-2xl text-sm text-gray-500 dark:text-gray-400">Manage available bedding and backfill materials. Global items are read-only.</p>
                            <div className="space-y-3 mb-4">
                                {settings.aggregates.map(agg => (
                                    <div key={agg.id} className="grid grid-cols-10 gap-2 items-center p-2 bg-gray-100 dark:bg-gray-700 rounded-md">
                                        <div className="col-span-6 flex items-center">
                                            <input type="text" value={agg.name} onChange={(e) => handleAggregateChange(agg.id, 'name', e.target.value)} className="w-full text-sm font-medium bg-transparent p-1" disabled={agg.isGlobal} />
                                            {agg.isGlobal && <span className="ml-2 text-xs font-semibold text-purple-600 bg-purple-100 dark:bg-purple-900/50 px-2 py-0.5 rounded-full">Global</span>}
                                        </div>
                                        <div className="col-span-3 relative">
                                            <input type="number" value={agg.unitWeight ?? ''} onChange={(e) => handleAggregateChange(agg.id, 'unitWeight', Number(e.target.value))} className="w-full text-sm p-1 rounded-md" step="0.01" disabled={agg.isGlobal} />
                                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">tons/CY</span>
                                        </div>
                                        <button onClick={() => !agg.isGlobal && handleDeleteAggregate(agg.id)} disabled={agg.isGlobal} className="col-span-1 text-red-500 hover:text-red-700 justify-self-center disabled:text-gray-400 disabled:cursor-not-allowed">&times;</button>
                                    </div>
                                ))}
                            </div>
                            <div className="flex gap-2">
                                <input type="text" value={newProjectAggregateNL} onChange={(e) => setNewProjectAggregateNL(e.target.value)} placeholder="Add project aggregate with AI..." className="flex-grow p-2 text-sm rounded-md border-gray-300 dark:border-gray-600" disabled={isAddingProjectAgg} />
                                <button onClick={handleAddProjectAggregate} disabled={isAddingProjectAgg} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md">{isAddingProjectAgg ? '...' : 'Add'}</button>
                            </div>
                            {addAggError && <p className="text-xs text-red-500 mt-1">{addAggError}</p>}
                        </div>

                        {/* Riprap */}
                        <div className="border-t dark:border-gray-600 pt-6">
                            <h3 className="text-lg font-semibold mb-4">Riprap Definitions</h3>
                            <div className="space-y-3 mb-4">
                                {(settings.riprapDefinitions || []).map(def => (
                                    <div key={def.id} className="grid grid-cols-10 gap-2 items-center p-2 bg-gray-100 dark:bg-gray-700 rounded-md">
                                        <div className="col-span-6 flex items-center">
                                            <input type="text" value={def.name} onChange={(e) => handleRiprapDefChange(def.id, 'name', e.target.value)} className="w-full text-sm font-medium bg-transparent p-1" disabled={def.isGlobal} />
                                            {def.isGlobal && <span className="ml-2 text-xs font-semibold text-purple-600 bg-purple-100 dark:bg-purple-900/50 px-2 py-0.5 rounded-full">Global</span>}
                                        </div>
                                        <div className="col-span-3 relative">
                                            <input type="number" value={def.unitWeight ?? ''} onChange={(e) => handleRiprapDefChange(def.id, 'unitWeight', Number(e.target.value))} className="w-full text-sm p-1 rounded-md" step="0.01" disabled={def.isGlobal} />
                                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">tons/CY</span>
                                        </div>
                                        <button onClick={() => !def.isGlobal && handleDeleteRiprapDef(def.id)} disabled={def.isGlobal} className="col-span-1 text-red-500 hover:text-red-700 justify-self-center disabled:text-gray-400 disabled:cursor-not-allowed">&times;</button>
                                    </div>
                                ))}
                            </div>
                             <div className="flex gap-2">
                                <input type="text" value={newRiprapDefNL} onChange={(e) => setNewRiprapDefNL(e.target.value)} placeholder="Add riprap with AI (e.g., ODOT Type D, 1.65 tons/cy)" className="flex-grow p-2 text-sm rounded-md border-gray-300 dark:border-gray-600" disabled={isAddingRiprap} />
                                <button onClick={handleAddProjectRiprap} disabled={isAddingRiprap} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md">{isAddingRiprap ? '...' : 'Add'}</button>
                            </div>
                            {addRiprapError && <p className="text-xs text-red-500 mt-1">{addRiprapError}</p>}
                        </div>

                        {/* Curbs */}
                        <div className="border-t dark:border-gray-600 pt-6">
                             <h3 className="text-lg font-semibold mb-4">Curb & Barrier Profiles</h3>
                             <div className="flex gap-2 mb-4">
                                <input type="text" value={newCurbNL} onChange={(e) => setNewCurbNL(e.target.value)} placeholder="Add curb with AI (e.g., 18in high x 6in wide curb)" className="flex-grow p-2 text-sm rounded-md border-gray-300 dark:border-gray-600" disabled={isAddingCurb} />
                                <button onClick={handleAddProjectCurb} disabled={isAddingCurb} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md">{isAddingCurb ? '...' : 'Add'}</button>
                            </div>
                            {addCurbError && <p className="text-xs text-red-500 mt-1">{addCurbError}</p>}
                             <CurbDefinitionEditor
                                settings={settings}
                                onSettingsChange={onSettingsChange}
                            />
                        </div>
                    </div>
                 )}

                 {activeTab === 'ai' && (
                      <div>
                         <h3 className="text-lg font-semibold mb-4">AI Assistant Settings</h3>
                          <div className="space-y-4">
                            <div className="flex items-center justify-between p-4 bg-gray-100 dark:bg-gray-700/50 rounded-lg">
                                <div>
                                    <h4 className="font-medium">Enable Cost-Saving Suggestions</h4>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Allow the AI to analyze your takeoff and suggest potential cost optimizations on the Costing page.</p>
                                </div>
                                <div className="relative">
                                    <input 
                                        type="checkbox" 
                                        className="sr-only" 
                                        id="cost-suggestions-toggle"
                                        checked={settings.enableCostSavingSuggestions} 
                                        onChange={e => handleAISettingChange('enableCostSavingSuggestions', e.target.checked)} 
                                    />
                                    <label htmlFor="cost-suggestions-toggle" className={`block w-14 h-8 rounded-full cursor-pointer transition ${settings.enableCostSavingSuggestions ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}></label>
                                    <label htmlFor="cost-suggestions-toggle" className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform cursor-pointer ${settings.enableCostSavingSuggestions ? 'transform translate-x-6' : ''}`}></label>
                                </div>
                            </div>
                         </div>
                     </div>
                 )}
            </div>
        </div>
    );
};