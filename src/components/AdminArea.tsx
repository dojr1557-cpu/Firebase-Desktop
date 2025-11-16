import React, { useState } from 'react';
import type { GlobalSettings, LibraryMaterial, CurbDefinition, Aggregate, RiprapDefinition, TakeoffScopes } from '../types';
import { loadGlobalSettings, saveGlobalSettings } from '../services/globalSettingsService';
import { parseNaturalLanguageMaterial } from '../services/geminiService';

interface AdminAreaProps {
    onBack: () => void;
}

const TabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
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

export const AdminArea: React.FC<AdminAreaProps> = ({ onBack }) => {
    const [activeTab, setActiveTab] = useState<'libraries' | 'scopes'>('libraries');
    const [globalSettings, setGlobalSettings] = useState<GlobalSettings>(() => loadGlobalSettings());
    
    const [newMaterialNL, setNewMaterialNL] = useState('');
    const [newMaterialType, setNewMaterialType] = useState<'aggregate' | 'riprap' | 'curb'>('aggregate');
    const [isAdding, setIsAdding] = useState(false);
    const [error, setError] = useState('');

    const handleScopeChange = (scope: keyof TakeoffScopes) => {
        setGlobalSettings(prev => {
            const newScopes = { ...prev.defaultScopes!, [scope]: !prev.defaultScopes![scope] };
            const updatedSettings = { ...prev, defaultScopes: newScopes };
            saveGlobalSettings(updatedSettings);
            return updatedSettings;
        });
    };

    const handleSaveGlobal = (updatedSettings: GlobalSettings) => {
        setGlobalSettings(updatedSettings);
        saveGlobalSettings(updatedSettings);
    };

    const handleAddMaterial = async () => {
        if (!newMaterialNL.trim()) return;
        setIsAdding(true); setError('');
        try {
            const parsed = await parseNaturalLanguageMaterial(newMaterialNL, newMaterialType);
            
            let newItem: LibraryMaterial;

            if (newMaterialType === 'aggregate') {
                const parsedAggregate = parsed as Partial<Aggregate>;
                newItem = {
                    id: `agg-global-${Date.now()}`,
                    name: parsedAggregate.name || 'Unnamed Aggregate',
                    unitWeight: parsedAggregate.unitWeight || 1.5,
                    materialType: 'aggregate'
                };
            } else if (newMaterialType === 'riprap') {
                 const parsedRiprap = parsed as Partial<RiprapDefinition>;
                 newItem = {
                    id: `rr-global-${Date.now()}`,
                    name: parsedRiprap.name || 'Unnamed Riprap',
                    unitWeight: parsedRiprap.unitWeight || 1.7,
                    materialType: 'riprap'
                };
            } else { // curb
                 const parsedCurb = parsed as Partial<CurbDefinition>;
                 newItem = {
                    id: `curb-global-${Date.now()}`,
                    name: parsedCurb.name || 'Unnamed Curb',
                    isStandard: false,
                    profileType: parsedCurb.profileType || 'custom',
                    dimensions: parsedCurb.dimensions || { width: 0, height: 0 },
                    volumePerLF: parsedCurb.volumePerLF || 0,
                    materialType: 'curb'
                };
            }

            handleSaveGlobal({ ...globalSettings, materials: [...globalSettings.materials, newItem] });
            setNewMaterialNL('');
        } catch (e: any) { setError(e.message); } finally { setIsAdding(false); }
    };

    const handleDeleteMaterial = (id: string) => {
        if (window.confirm("Remove this item from the global library?")) {
            handleSaveGlobal({ ...globalSettings, materials: globalSettings.materials.filter(m => m.id !== id) });
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-4">
            <div className="w-full max-w-4xl bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 space-y-8">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Admin Dashboard</h1>
                        <p className="text-gray-500 dark:text-gray-400 mt-2">Manage global settings for all new projects.</p>
                    </div>
                    <button type="button" onClick={onBack} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600">
                        &larr; Back to Setup
                    </button>
                </div>

                <div className="border-b dark:border-gray-700">
                    <div className="flex space-x-2">
                        <TabButton active={activeTab === 'libraries'} onClick={() => setActiveTab('libraries')}>Global Materials Library</TabButton>
                        <TabButton active={activeTab === 'scopes'} onClick={() => setActiveTab('scopes')}>Default Scopes</TabButton>
                    </div>
                </div>

                {activeTab === 'scopes' && (
                    <div className="space-y-6">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Select which takeoff modules are enabled by default for new projects.</p>
                        <div className="grid grid-cols-2 gap-4">
                            {Object.entries({
                                'utilities': 'Underground Utilities', 'structures': 'Structures', 'environmental': 'Environmental', 
                                'pavingCurb': 'Paving & Curb', 'boxCulverts': 'Box Culverts', 'bridges': 'Bridges', 
                                'massExcavation': 'Mass Excavation', 'restoration': 'Restoration'
                            }).map(([key, label]) => (
                                <label key={key} className="flex items-center space-x-2 p-3 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 border dark:border-gray-600">
                                    <input
                                        type="checkbox"
                                        checked={globalSettings.defaultScopes?.[key as keyof TakeoffScopes] ?? false}
                                        onChange={() => handleScopeChange(key as keyof TakeoffScopes)}
                                        className="h-5 w-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                    />
                                    <span className="font-medium">{label}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'libraries' && (
                     <div className="space-y-6">
                        <div>
                            <h3 className="text-lg font-semibold mb-2">Add New Global Material</h3>
                            <div className="flex flex-col sm:flex-row gap-2">
                                <select value={newMaterialType} onChange={(e) => setNewMaterialType(e.target.value as any)} className="p-2 text-sm rounded-md bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600">
                                    <option value="aggregate">Aggregate</option>
                                    <option value="riprap">Riprap</option>
                                    <option value="curb">Curb Profile</option>
                                </select>
                                <input type="text" value={newMaterialNL} onChange={(e) => setNewMaterialNL(e.target.value)} placeholder="Add with AI (e.g., ODOT #8, 1.45 tons/cy)" className="flex-grow p-2 text-sm rounded-md border-gray-300 dark:border-gray-600" disabled={isAdding} />
                                <button onClick={handleAddMaterial} disabled={isAdding} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md">{isAdding ? '...' : 'Add'}</button>
                            </div>
                            {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
                        </div>

                         <div className="border-t dark:border-gray-600 pt-4">
                            <h3 className="text-lg font-semibold mb-2">Current Library</h3>
                             <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
                                {globalSettings.materials.map(mat => (
                                    <div key={mat.id} className="flex justify-between items-center p-2 bg-gray-100 dark:bg-gray-700/50 rounded-md text-sm">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-semibold uppercase bg-gray-300 dark:bg-gray-600 px-2 py-0.5 rounded-full">{mat.materialType}</span>
                                            <span>
                                                <strong>{mat.name}</strong> 
                                                {'unitWeight' in mat && ` (${mat.unitWeight || 'N/A'} tons/cy)`}
                                                {'volumePerLF' in mat && ` (${mat.volumePerLF?.toFixed(3)} CY/LF)`}
                                            </span>
                                        </div>
                                        <button onClick={() => handleDeleteMaterial(mat.id)} className="p-1 text-red-500 rounded-full hover:bg-red-100">&times;</button>
                                    </div>
                                ))}
                                {globalSettings.materials.length === 0 && (
                                    <p className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">Your global library is empty.</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};