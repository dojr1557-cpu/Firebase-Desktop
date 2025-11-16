import React, { useState, useEffect } from 'react';
import type { ProjectInfo, ProjectSettings, ServiceType, TrenchDefaults, TakeoffScopes, Aggregate, RiprapDefinition, CurbDefinition } from '../types';
import { DEFAULT_SERVICE_TYPES, STATE_DOT_AGGREGATES, DEFAULT_CURB_DEFINITIONS, DEFAULT_RIPRAP_DEFINITIONS } from '../constants';
import { AdminArea } from './AdminArea';
import { loadGlobalSettings } from '../services/globalSettingsService';

interface ProjectSetupProps {
    onComplete: (info: ProjectInfo, settings: ProjectSettings) => void;
    isTestMode: boolean;
}

const getInitialSettings = (state: string): ProjectSettings => {
    const globalSettings = loadGlobalSettings();

    // Filter global materials by type
    const globalAggregates: Aggregate[] = globalSettings.materials
        .filter(m => m.materialType === 'aggregate')
        .map(agg => ({ ...(agg as any), isGlobal: true }));
    
    const globalRiprap: RiprapDefinition[] = globalSettings.materials
        .filter(m => m.materialType === 'riprap')
        .map(riprap => ({ ...(riprap as any), isGlobal: true }));

    const globalCurbs: CurbDefinition[] = globalSettings.materials
        .filter(m => m.materialType === 'curb')
        .map(curb => ({ ...(curb as any), isGlobal: true, isStandard: false }));


    // --- Merge Aggregates ---
    const stateAggregatesRaw = STATE_DOT_AGGREGATES[state] || [];
    const stateAggregates: Aggregate[] = stateAggregatesRaw.map((agg, index) => ({ ...agg, id: `agg-state-${index}`, isGlobal: false }));
    const stateAggNames = new Set(stateAggregates.map(a => a.name));
    const uniqueGlobalAggregates = globalAggregates.filter(a => !stateAggNames.has(a.name));
    const finalAggregates = [...stateAggregates, ...uniqueGlobalAggregates];
    
    // --- Merge Riprap Definitions ---
    const stateRiprap: RiprapDefinition[] = DEFAULT_RIPRAP_DEFINITIONS.map(def => ({ ...def, isGlobal: false }));
    const stateRiprapNames = new Set(stateRiprap.map(r => r.name));
    const uniqueGlobalRiprap = globalRiprap.filter(r => !stateRiprapNames.has(r.name));
    const finalRiprap = [...stateRiprap, ...uniqueGlobalRiprap];

    // --- Merge Curb Definitions ---
    const stateCurbs: CurbDefinition[] = DEFAULT_CURB_DEFINITIONS.map(def => ({ ...def, isGlobal: false }));
    const stateCurbNames = new Set(stateCurbs.map(c => c.name));
    const uniqueGlobalCurbs = globalCurbs.filter(c => !stateCurbNames.has(c.name));
    const finalCurbs = [...stateCurbs, ...uniqueGlobalCurbs];

    return {
        takeoffScopes: {
            utilities: false,
            structures: false,
            boxCulverts: false,
            bridges: false,
            massExcavation: false,
            restoration: false,
            environmental: false,
            pavingCurb: false,
        },
        defaultBeddingDepth: 0.5,
        minPipeClearance: 0.5,
        totalProjectArea: 0,
        aggregates: finalAggregates,
        riprapDefinitions: finalRiprap,
        curbDefinitions: finalCurbs,
        serviceTypes: [],
        enableCostSavingSuggestions: true,
    };
};


export const ProjectSetup: React.FC<ProjectSetupProps> = ({ onComplete, isTestMode }) => {
    const [view, setView] = useState<'setup' | 'admin'>('setup');
    const [projectInfo, setProjectInfo] = useState<ProjectInfo>({ 
        title: '', 
        number: '', 
        state: 'Ohio',
        address: '',
        estimator: 'Default User',
        engineersEstimate: 0,
        completionDate: '',
    });
    
    const [settings, setSettings] = useState<ProjectSettings>(() => getInitialSettings('Ohio'));
    const [newServiceTypeName, setNewServiceTypeName] = useState('');

    useEffect(() => {
        if (projectInfo.title) {
            const date = new Date();
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            const datePart = `${yyyy}${mm}${dd}`;

            const titleInitials = projectInfo.title
                .split(' ')
                .map(word => word[0])
                .join('')
                .toUpperCase()
                .slice(0, 3);
            
            const timePart = `${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}${String(date.getSeconds()).padStart(2, '0')}`;

            const newProjectNumber = `${datePart}-${titleInitials || 'PRJ'}-${timePart}`;
            
            setProjectInfo(p => ({ ...p, number: newProjectNumber }));
        } else {
            setProjectInfo(p => ({ ...p, number: '' }));
        }
    }, [projectInfo.title]);

    const handleInfoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        
        let finalValue: string | number = value;
        if ((e.target as HTMLInputElement).type === 'number') {
            finalValue = value === '' ? 0 : Number(value);
        }

        const newInfo = { ...projectInfo, [name]: finalValue };
        setProjectInfo(newInfo);

        if (name === 'state') {
            const newSettings = getInitialSettings(value);
            setSettings(prev => ({ ...prev, ...newSettings }));
        }
    };
    
    const handleScopeChange = (scope: keyof TakeoffScopes) => {
        setSettings(s => {
            const newScopes = { ...s.takeoffScopes, [scope]: !s.takeoffScopes[scope] };
            
            let newServiceTypes = s.serviceTypes;
            if (scope === 'utilities' && !newScopes.utilities) {
                // If utilities are turned off, remove all service types
                newServiceTypes = [];
            } else if (scope === 'utilities' && newScopes.utilities && s.serviceTypes.length === 0) {
                // If utilities are turned on and there are no service types, add the defaults
                newServiceTypes = DEFAULT_SERVICE_TYPES.map(st => ({
                    ...st,
                    defaultBeddingMaterialId: s.aggregates[0]?.id || '',
                    defaultBackfillMaterialId: s.aggregates[1]?.id || s.aggregates[0]?.id || '',
                    trenchDefaults: { defaultBeddingDepth: 0.5, defaultWorkspace: 3 }
                }));
            }

            return { ...s, takeoffScopes: newScopes, serviceTypes: newServiceTypes };
        });
    };

    const handleServiceTypeToggle = (type: Omit<ServiceType, 'defaultBeddingMaterialId' | 'defaultBackfillMaterialId' | 'trenchDefaults'>, isChecked: boolean) => {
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
            setSettings(s => ({ ...s, serviceTypes: [...s.serviceTypes, newServiceType] }));
        } else {
            setSettings(s => ({ ...s, serviceTypes: s.serviceTypes.filter(st => st.id !== type.id) }));
        }
    };
    
    const handleAddCustomServiceType = () => {
        if (newServiceTypeName.trim() === '') return;
        const newType = { id: `st-custom-${Date.now()}`, name: newServiceTypeName.trim(), color: '#808080' };
        handleServiceTypeToggle(newType, true);
        setNewServiceTypeName('');
    };

    const handleTrenchDefaultChange = (id: string, field: keyof TrenchDefaults, value: number) => {
        setSettings(s => ({
            ...s,
            serviceTypes: s.serviceTypes.map(st =>
                st.id === id
                    ? { ...st, trenchDefaults: { ...st.trenchDefaults, [field]: value } }
                    : st
            )
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isTestMode || projectInfo.title) {
            const finalProjectInfo = {
                ...projectInfo,
                title: projectInfo.title || 'Test Project'
            };
            onComplete(finalProjectInfo, settings);
        } else {
            alert('Please provide a project title.');
        }
    };

    const handleBackFromAdmin = () => {
        setSettings(getInitialSettings(projectInfo.state));
        setView('setup');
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

    if (view === 'admin') {
        return <AdminArea onBack={handleBackFromAdmin} />
    }

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-4 relative">
            <div className="w-full max-w-4xl bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-center text-gray-800 dark:text-white">New Project Setup</h1>
                    <p className="text-center text-gray-500 dark:text-gray-400 mt-2">Define your project parameters to get started.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Project Details */}
                    <div className="border-b dark:border-gray-700 pb-6">
                        <h2 className="text-xl font-semibold mb-4">1. Project Details</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="title" className="block text-sm font-medium">Project Title*</label>
                                <input type="text" name="title" id="title" value={projectInfo.title} onChange={handleInfoChange} required={!isTestMode} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" />
                            </div>
                            <div>
                                <label htmlFor="number" className="block text-sm font-medium">Project Number</label>
                                <input type="text" name="number" id="number" value={projectInfo.number} readOnly className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-900 shadow-sm" />
                            </div>
                            <div>
                                <label htmlFor="estimator" className="block text-sm font-medium">Estimator</label>
                                <input type="text" name="estimator" id="estimator" value={projectInfo.estimator} onChange={handleInfoChange} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" />
                            </div>
                            <div>
                                <label htmlFor="state" className="block text-sm font-medium">Job State</label>
                                <select name="state" id="state" value={projectInfo.state} onChange={handleInfoChange} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm">
                                    {Object.keys(STATE_DOT_AGGREGATES).map(stateName => (
                                        <option key={stateName} value={stateName}>{stateName}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="engineersEstimate" className="block text-sm font-medium">Engineer's Estimate</label>
                                <input type="number" name="engineersEstimate" id="engineersEstimate" value={projectInfo.engineersEstimate || ''} onChange={handleInfoChange} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" placeholder="e.g., 1500000" />
                            </div>
                            <div>
                                <label htmlFor="completionDate" className="block text-sm font-medium">Completion Date</label>
                                <input type="date" name="completionDate" id="completionDate" value={projectInfo.completionDate || ''} onChange={handleInfoChange} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" />
                            </div>
                             <div className="md:col-span-2">
                                <label htmlFor="address" className="block text-sm font-medium">Project Address / Location</label>
                                <textarea name="address" id="address" value={projectInfo.address} onChange={handleInfoChange} rows={3} className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm"></textarea>
                            </div>
                        </div>
                    </div>

                     {/* Scopes */}
                    <div className="border-b dark:border-gray-700 pb-6">
                        <h2 className="text-xl font-semibold mb-4">2. Select Takeoff Scopes</h2>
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

                    {/* Service Types */}
                    {settings.takeoffScopes.utilities && (
                        <div className="border-b dark:border-gray-700 pb-6">
                            <h2 className="text-xl font-semibold mb-4">3. Configure Service Types</h2>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                {DEFAULT_SERVICE_TYPES.map(type => (
                                    <label key={type.id} className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
                                        <input
                                            type="checkbox"
                                            checked={settings.serviceTypes.some(st => st.id === type.id)}
                                            onChange={(e) => handleServiceTypeToggle(type, e.target.checked)}
                                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                        />
                                        <span>{type.name}</span>
                                    </label>
                                ))}
                            </div>
                            <div className="mt-4 flex gap-2">
                                <input type="text" value={newServiceTypeName} onChange={(e) => setNewServiceTypeName(e.target.value)} placeholder="Add custom service type" className="flex-grow w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm" />
                                <button type="button" onClick={handleAddCustomServiceType} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Add</button>
                            </div>

                            {settings.serviceTypes.length > 0 && (
                                <div className="mt-6">
                                    <h3 className="font-semibold mb-3">Set Defaults for Selected Service Types</h3>
                                    <div className="space-y-4">
                                        {settings.serviceTypes.map(st => (
                                            <div key={st.id} className="p-4 rounded-lg border dark:border-gray-700" style={{ borderColor: st.color }}>
                                                <div className="flex items-center justify-between">
                                                    <h4 className="font-semibold" style={{ color: st.color }}>{st.name}</h4>
                                                </div>
                                                <div className="mt-4 pt-4 border-t dark:border-gray-600">
                                                    <h5 className="text-sm font-medium mb-2 text-gray-600 dark:text-gray-300">Default Trench Settings</h5>
                                                    <div className="grid grid-cols-2 gap-4">
                                                        <div>
                                                            <label htmlFor={`bedding-${st.id}`} className="text-xs">Bedding (ft)</label>
                                                            <input
                                                                type="number" step="0.1"
                                                                id={`bedding-${st.id}`}
                                                                value={st.trenchDefaults.defaultBeddingDepth}
                                                                onChange={(e) => handleTrenchDefaultChange(st.id, 'defaultBeddingDepth', Number(e.target.value))}
                                                                className="mt-1 w-full p-1.5 rounded-md text-sm border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label htmlFor={`workspace-${st.id}`} className="text-xs">Workspace (ft)</label>
                                                            <input
                                                                type="number" step="0.1"
                                                                id={`workspace-${st.id}`}
                                                                value={st.trenchDefaults.defaultWorkspace}
                                                                onChange={(e) => handleTrenchDefaultChange(st.id, 'defaultWorkspace', Number(e.target.value))}
                                                                className="mt-1 w-full p-1.5 rounded-md text-sm border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                             )}
                        </div>
                    )}

                    <div className="flex justify-end pt-4">
                        <button type="submit" className="px-8 py-3 text-lg font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-transform transform hover:scale-105">
                            Create Project
                        </button>
                    </div>
                </form>
            </div>
             {isTestMode && (
                <div className="absolute bottom-8 left-8">
                    <button 
                        onClick={() => setView('admin')}
                        className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-200 dark:bg-gray-700 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 shadow-md"
                    >
                        Admin Dashboard
                    </button>
                </div>
            )}
        </div>
    );
};