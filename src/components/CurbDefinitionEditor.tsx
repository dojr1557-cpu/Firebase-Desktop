import React, { useState } from 'react';
import type { ProjectSettings, CurbDefinition } from '../types';
import { CurbProfileDiagram } from './CurbProfileDiagram';

interface CurbDefinitionEditorProps {
    settings: ProjectSettings;
    onSettingsChange: (newSettings: ProjectSettings) => void;
}

const calculateVolumePerLF = (def: CurbDefinition): number => {
    const { dimensions: d } = def;
    const toFt = (val?: number) => (val || 0) / 12;
    let volumeInCF = 0;

    if (def.profileType === 'gutter') {
        const curbWidth = toFt(d.width) - toFt(d.gutterWidth);
        const backArea = curbWidth * toFt(d.height);
        const gutterArea = toFt(d.gutterWidth) * toFt(d.gutterHeight!);
        // triangular area from slope
        const slopeRise = d.gutterSlopeRatio ? toFt(d.gutterWidth) / d.gutterSlopeRatio : 0;
        const slopeArea = 0.5 * toFt(d.gutterWidth) * slopeRise;
        volumeInCF = backArea + gutterArea + slopeArea;
    } else if (d.topWidth) {
        // For barrier or standard, approximate as a trapezoid if topWidth is available
        const avgWidth = (toFt(d.width) + toFt(d.topWidth)) / 2;
        volumeInCF = avgWidth * toFt(d.height);
    } else {
        volumeInCF = toFt(d.width) * toFt(d.height);
    }
    
    return volumeInCF / 27; // Convert to CY/LF
};


export const CurbDefinitionEditor: React.FC<CurbDefinitionEditorProps> = ({ settings, onSettingsChange }) => {
    const [openId, setOpenId] = useState<string | null>(null);
    const [currentDef, setCurrentDef] = useState<CurbDefinition | null>(null);

    const handleOpen = (def: CurbDefinition) => {
        setOpenId(def.id);
        setCurrentDef({ ...def, dimensions: { ...def.dimensions } });
    };

    const handleToggle = (id: string) => {
        if (openId === id) {
            setOpenId(null);
            setCurrentDef(null);
        } else {
            const defToEdit = settings.curbDefinitions.find(d => d.id === id);
            if (defToEdit) {
                handleOpen(defToEdit);
            }
        }
    };
    
    const handleCancel = () => {
        setOpenId(null);
        setCurrentDef(null);
    };

    const handleSave = () => {
        if (!currentDef || currentDef.isGlobal) return;
        
        let finalDef = { ...currentDef };
        if (finalDef.isStandard) {
            finalDef.name = `${finalDef.name.replace(' (modified)', '')} (modified)`;
            finalDef.isStandard = false;
        }

        const updatedDefs = settings.curbDefinitions.map(d => d.id === finalDef.id ? finalDef : d);
        onSettingsChange({ ...settings, curbDefinitions: updatedDefs });
        handleCancel();
    };

    const handleAdd = () => {
        const newDef: CurbDefinition = {
            id: `curb-def-${Date.now()}`,
            name: 'New Custom Curb',
            isStandard: false,
            profileType: 'standard',
            volumePerLF: 0,
            dimensions: { width: 6, height: 18 }
        };
        newDef.volumePerLF = calculateVolumePerLF(newDef);
        const updatedDefs = [...settings.curbDefinitions, newDef];
        onSettingsChange({ ...settings, curbDefinitions: updatedDefs });
        handleOpen(newDef);
    };

    const handleCopy = (def: CurbDefinition) => {
        const newDef: CurbDefinition = {
            ...def,
            id: `curb-def-${Date.now()}`,
            name: `${def.name.replace(' (modified)', '').replace(' (Copy)', '')} (Copy)`,
            isStandard: false,
            isGlobal: false,
        };
         const updatedDefs = [...settings.curbDefinitions, newDef];
        onSettingsChange({ ...settings, curbDefinitions: updatedDefs });
    };

    const handleDelete = (id: string) => {
        if (window.confirm("Are you sure you want to delete this curb profile? This cannot be undone.")) {
            onSettingsChange({ ...settings, curbDefinitions: settings.curbDefinitions.filter(d => d.id !== id) });
        }
    };
    
    const handleDefChange = (field: keyof CurbDefinition, value: any) => {
        if (!currentDef) return;
        
        let newDef = { ...currentDef, [field]: value };
        
        if(field === 'hasReinforcement' && !value) {
            delete newDef.rebarLFPerLF;
            delete newDef.chairsPerLF;
        }

        newDef.volumePerLF = calculateVolumePerLF(newDef);
        setCurrentDef(newDef);
    };
    
    const handleDimensionChange = (dimField: keyof CurbDefinition['dimensions'], value: string) => {
        if (!currentDef) return;

        const newDimensions = { ...currentDef.dimensions, [dimField]: Number(value) || 0 };
        const newDef = { ...currentDef, dimensions: newDimensions };
        
        newDef.volumePerLF = calculateVolumePerLF(newDef);
        setCurrentDef(newDef);
    };


    const EditorForm: React.FC = () => {
        if (!currentDef) return null;
        const isReadOnly = !!currentDef.isGlobal;
        return (
            <div className="mt-2 p-4 border-t dark:border-gray-600 space-y-4 animate-fade-in">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-4">
                        <InputField label="Name" value={currentDef.name} onChange={e => handleDefChange('name', e.target.value)} disabled={isReadOnly} />
                        
                        <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-md text-center">
                            <p className="text-sm font-medium text-blue-800 dark:text-blue-300">Calculated Volume</p>
                            <p className="text-xl font-bold text-blue-900 dark:text-blue-200">{currentDef.volumePerLF.toFixed(3)} CY / LF</p>
                        </div>

                         <div className="p-3 bg-gray-200 dark:bg-gray-800 rounded-md">
                            <ToggleSwitch
                                label="Includes Reinforcement"
                                checked={!!currentDef.hasReinforcement}
                                onChange={(checked) => handleDefChange('hasReinforcement', checked)}
                                disabled={isReadOnly}
                            />
                            {currentDef.hasReinforcement && (
                                <div className="mt-4 pt-4 border-t dark:border-gray-600 grid grid-cols-2 gap-4">
                                    <InputField label="Rebar (LF per LF)" value={currentDef.rebarLFPerLF ?? 0} onChange={(e) => handleDefChange('rebarLFPerLF', Number(e.target.value))} type="number" disabled={isReadOnly}/>
                                    <InputField label="Chairs (EA per LF)" value={currentDef.chairsPerLF ?? 0} onChange={(e) => handleDefChange('chairsPerLF', Number(e.target.value))} type="number" disabled={isReadOnly}/>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex flex-col items-center">
                        <h4 className="font-semibold mb-2">Profile Diagram & Dimensions (inches)</h4>
                        <CurbProfileDiagram 
                            definition={currentDef} 
                            onDimensionChange={handleDimensionChange}
                            isEditing={!currentDef.isStandard && !isReadOnly}
                        />
                    </div>
                </div>
                 <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-600">
                    <button onClick={handleCancel} type="button" className="px-4 py-2 text-sm font-medium bg-gray-200 dark:bg-gray-600 rounded-md hover:bg-gray-300">Cancel</button>
                    {!isReadOnly && <button onClick={handleSave} type="button" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Save Profile</button>}
                </div>
            </div>
        )
    };
    
    const InputField: React.FC<{ label: string; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; disabled?: boolean; }> = ({ label, value, onChange, type = 'text', disabled = false }) => (
        <div>
            <label className="block text-sm font-medium text-gray-600 dark:text-gray-400">{label}</label>
            <input type={type} value={value} onChange={onChange} className="mt-1 w-full p-2 text-sm rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 disabled:bg-gray-200 dark:disabled:bg-gray-800" disabled={disabled}/>
        </div>
    );
    
    const ToggleSwitch: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; }> = ({ label, checked, onChange, disabled = false }) => (
        <label className={`flex items-center justify-between ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
            <span className="font-medium text-gray-700 dark:text-gray-300">{label}</span>
            <div className="relative">
                <input type="checkbox" className="sr-only" checked={checked} onChange={e => !disabled && onChange(e.target.checked)} disabled={disabled} />
                <div className={`block w-12 h-7 rounded-full transition ${checked ? 'bg-blue-600' : 'bg-gray-400 dark:bg-gray-600'}`}></div>
                <div className={`dot absolute left-1 top-1 bg-white w-5 h-5 rounded-full transition-transform ${checked ? 'transform translate-x-5' : ''}`}></div>
            </div>
        </label>
    );

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h3 className="text-lg font-semibold">Curb & Barrier Profiles</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Manage standard and custom curb definitions for volume calculations.</p>
                </div>
                <button onClick={handleAdd} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Add New Curb</button>
            </div>
            <div className="space-y-2">
                {settings.curbDefinitions.map(def => (
                    <div key={def.id} className="bg-gray-100 dark:bg-gray-700 rounded-lg">
                        <div className="p-3 flex justify-between items-center cursor-pointer" onClick={() => handleToggle(def.id)}>
                            <div className="flex items-center gap-3">
                                <span className={`transition-transform duration-200 ${openId === def.id ? 'rotate-90' : ''}`}>
                                    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
                                </span>
                                <span className="font-medium">{def.name}</span>
                                {def.hasReinforcement && <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/50 px-2 py-0.5 rounded-full">Reinforced</span>}
                                {def.isGlobal && <span className="text-xs font-semibold text-purple-600 bg-purple-100 dark:bg-purple-900/50 px-2 py-0.5 rounded-full">Global</span>}
                            </div>
                            <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                                <ActionButton title="Copy" onClick={() => handleCopy(def)}>
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M7 9a2 2 0 012-2h6a2 2 0 012 2v6a2 2 0 01-2 2H9a2 2 0 01-2-2V9z" /><path d="M5 3a2 2 0 00-2 2v6a2 2 0 002 2V5h6a2 2 0 00-2-2H5z" /></svg>
                                </ActionButton>
                                {!def.isGlobal && (
                                    <ActionButton title="Delete" onClick={() => handleDelete(def.id)} isDelete>
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                    </ActionButton>
                                )}
                            </div>
                        </div>
                        {openId === def.id && <EditorForm />}
                    </div>
                ))}
            </div>
        </div>
    );
};

const ActionButton: React.FC<{ title: string; onClick: () => void; isDelete?: boolean; children: React.ReactNode }> = ({ title, onClick, isDelete = false, children }) => (
    <button
        onClick={onClick}
        title={title}
        className={`p-1.5 rounded-md ${isDelete ? 'text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50' : 'text-gray-500 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-600'}`}>
        {children}
    </button>
);