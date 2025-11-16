import React, { useState, useMemo } from 'react';
import type { BoxCulvert, ProjectSettings, MaterialVolumes } from '../types';
import { OSHA_SOIL_SLOPES } from '../constants';
import { calculateSingleBoxCulvertVolumes } from '../services/materialsService';
import { BoxCulvertDiagram } from './BoxCulvertDiagram';

interface BoxCulvertEditorProps {
    culvert: BoxCulvert;
    onSave: (culvert: BoxCulvert) => void;
    onCancel: () => void;
    settings: ProjectSettings;
}

const InputField: React.FC<{ label: string; name: keyof BoxCulvert; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; step?: string; }> = 
({ label, name, value, onChange, type = 'text', step }) => (
    <div>
        <label htmlFor={String(name)} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        <input
            id={String(name)}
            name={String(name)}
            type={type}
            value={value ?? ''}
            onChange={onChange}
            step={step}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
        />
    </div>
);

const SelectField: React.FC<{ label: string; name: keyof BoxCulvert; value: any; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; children: React.ReactNode; }> =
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

const CalculatedQuantity: React.FC<{ label: string; value: number; unit: string }> = ({ label, value, unit }) => (
    <div className="text-center">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{label}</p>
        <p className="text-lg font-bold text-gray-800 dark:text-gray-200">{value.toFixed(2)} <span className="text-sm font-normal">{unit}</span></p>
    </div>
);

export const BoxCulvertEditor: React.FC<BoxCulvertEditorProps> = ({ culvert, onSave, onCancel, settings }) => {
    const [current, setCurrent] = useState<BoxCulvert>(culvert);

    const calculatedVolumes = useMemo((): MaterialVolumes => {
        return calculateSingleBoxCulvertVolumes(current, settings);
    }, [current, settings]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const isNumeric = !['description', 'beddingMaterialId', 'trenchProtection', 'soilType'].includes(name);
        let newCulvert = { ...current, [name]: isNumeric ? (value === '' ? 0 : Number(value)) : value };

        if (name === 'trenchProtection' && value !== 'sloping') {
            newCulvert.soilType = undefined;
        }

        setCurrent(newCulvert);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(current);
    };

    return (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] flex flex-col">
                <div className="p-6 border-b dark:border-gray-700">
                    <h3 className="text-2xl font-bold">Box Culvert Editor</h3>
                </div>
                <form onSubmit={handleSave} className="flex-grow overflow-y-auto p-6 space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Left Side: Inputs */}
                        <div className="space-y-6">
                            {/* Identification & Dimensions */}
                            <div>
                                <h4 className="text-lg font-semibold mb-4">Identification & Dimensions</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="md:col-span-2">
                                        <InputField label="Description" name="description" value={current.description} onChange={handleChange} />
                                    </div>
                                    <InputField label="Length (ft)" name="length" value={current.length} onChange={handleChange} type="number" step="0.01" />
                                    <InputField label="Span (ft, internal)" name="span" value={current.span} onChange={handleChange} type="number" step="0.01" />
                                    <InputField label="Rise (ft, internal)" name="rise" value={current.rise} onChange={handleChange} type="number" step="0.01" />
                                    <InputField label="Wall Thickness (ft)" name="wallThickness" value={current.wallThickness} onChange={handleChange} type="number" step="0.01" />
                                    <InputField label="Top Slab Thickness (ft)" name="topSlabThickness" value={current.topSlabThickness} onChange={handleChange} type="number" step="0.01" />
                                    <InputField label="Bottom Slab Thickness (ft)" name="bottomSlabThickness" value={current.bottomSlabThickness} onChange={handleChange} type="number" step="0.01" />
                                </div>
                            </div>
                             {/* Trench & Bedding */}
                            <div className="border-t dark:border-gray-600 pt-6">
                                <h4 className="text-lg font-semibold mb-4">Trench & Bedding</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <InputField label="Bedding Depth (ft)" name="beddingDepth" value={current.beddingDepth} onChange={handleChange} type="number" step="0.1" />
                                    <InputField label="Cover Depth (ft)" name="coverDepth" value={current.coverDepth} onChange={handleChange} type="number" step="0.1" />
                                    <InputField label="Workspace (ft)" name="workspace" value={current.workspace} onChange={handleChange} type="number" step="0.1" />
                                    <SelectField label="Bedding Material" name="beddingMaterialId" value={current.beddingMaterialId} onChange={handleChange}>
                                        {settings.aggregates.map(agg => <option key={agg.id} value={agg.id}>{agg.name}</option>)}
                                    </SelectField>
                                    <SelectField label="Trench Protection" name="trenchProtection" value={current.trenchProtection} onChange={handleChange}>
                                        <option value="none">None</option>
                                        <option value="sloping">Sloping</option>
                                    </SelectField>
                                    {current.trenchProtection === 'sloping' && (
                                        <SelectField label="Soil Type" name="soilType" value={current.soilType} onChange={handleChange}>
                                            <option value="">Select Soil...</option>
                                            {Object.keys(OSHA_SOIL_SLOPES).map(s => <option key={s} value={s}>Type {s}</option>)}
                                        </SelectField>
                                    )}
                                </div>
                            </div>
                        </div>
                        {/* Right Side: Diagram */}
                        <div className="flex flex-col">
                             <h4 className="text-lg font-semibold mb-4 text-center">Cross-Section Diagram</h4>
                            <div className="flex-grow">
                                <BoxCulvertDiagram culvert={current} />
                            </div>
                        </div>
                    </div>
                </form>
                {/* Footer */}
                <div className="p-4 bg-gray-100 dark:bg-gray-900/50 border-t dark:border-gray-700 mt-auto">
                     <h5 className="text-sm font-semibold text-center mb-3">Calculated Quantities (for this item)</h5>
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
                    <button type="submit" onClick={handleSave} className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Save</button>
                </div>
            </div>
        </div>
    );
};
