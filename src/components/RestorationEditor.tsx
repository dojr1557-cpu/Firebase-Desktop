

import React, { useState, useEffect, useMemo } from 'react';
import type { RestorationItem, ProjectSettings } from '../types';
import { RESTORATION_ITEM_TYPES } from '../constants';

interface RestorationEditorProps {
    item: RestorationItem;
    onSave: (item: RestorationItem) => void;
    onCancel: () => void;
    availableTopsoilArea: number;
    settings: ProjectSettings;
}

const InputField: React.FC<{ label: string; name: keyof RestorationItem; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void; type?: string; rows?: number; }> = 
({ label, name, value, onChange, type = 'text', rows }) => (
    <div>
        <label htmlFor={String(name)} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        {type === 'textarea' ? (
             <textarea
                id={String(name)}
                name={String(name)}
                value={value ?? ''}
                onChange={onChange}
                rows={rows}
                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
            />
        ) : (
            <input
                id={String(name)}
                name={String(name)}
                type={type}
                value={value ?? ''}
                onChange={onChange}
                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
            />
        )}
    </div>
);

const SelectField: React.FC<{ label: string; name: keyof RestorationItem; value: any; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; children: React.ReactNode; }> =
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

export const RestorationEditor: React.FC<RestorationEditorProps> = ({ item, onSave, onCancel, availableTopsoilArea, settings }) => {
    const [current, setCurrent] = useState<RestorationItem>(item);

    useEffect(() => {
        // If the item is Riprap but lacks details, set defaults.
        if (item.itemType === 'Riprap' && (item.thickness === undefined || !item.riprapDefinitionId)) {
            setCurrent({
                ...item,
                thickness: item.thickness ?? 12,
                riprapDefinitionId: item.riprapDefinitionId ?? settings.riprapDefinitions[2]?.id, // Default to 3rd item (e.g., ODOT Type C)
            });
        } else {
            setCurrent(item);
        }
    }, [item, settings.riprapDefinitions]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        let newCurrent = { ...current, [name]: (name === 'quantity' || name === 'thickness') ? Number(value) : value };

        if (name === 'itemType') {
            const selectedType = RESTORATION_ITEM_TYPES.find(t => t.name === value);
            if (selectedType) {
                newCurrent.unit = selectedType.defaultUnit;
                if (value === 'Riprap') {
                    // Set defaults if they don't exist
                    newCurrent.thickness = newCurrent.thickness ?? 12;
                    newCurrent.riprapDefinitionId = newCurrent.riprapDefinitionId ?? settings.riprapDefinitions[2]?.id; // Type C
                } else {
                    // Clear riprap-specific fields when switching away
                    delete (newCurrent as Partial<RestorationItem>).thickness;
                    delete (newCurrent as Partial<RestorationItem>).riprapDefinitionId;
                }
                if (value === 'Topsoil Respread' && newCurrent.quantity === 0 && availableTopsoilArea > 0) {
                    newCurrent.quantity = parseFloat((availableTopsoilArea / 9).toFixed(2));
                }
            }
        }
        
        setCurrent(newCurrent);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(current);
    };
    
    const riprapVolumeCY = useMemo(() => {
        if (current.itemType === 'Riprap' && current.unit === 'SY' && current.quantity > 0 && current.thickness && current.thickness > 0) {
            // (SY to SF) * (in to ft) / (CF to CY) = (qty * 9) * (thickness / 12) / 27
            // Simplified: (qty * thickness) / 36
            return (current.quantity * current.thickness) / 36;
        }
        return 0;
    }, [current]);


    const unitOptions: RestorationItem['unit'][] = ['SF', 'SY', 'ACRE', 'LF', 'EA', 'CY'];

    return (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg">
                <div className="p-6 border-b dark:border-gray-700">
                    <h3 className="text-xl font-bold">Restoration Item Editor</h3>
                </div>
                <form onSubmit={handleSave}>
                    <div className="p-6 space-y-4">
                        <SelectField label="Item Type" name="itemType" value={current.itemType} onChange={handleChange}>
                            {RESTORATION_ITEM_TYPES.map(type => (
                                <option key={type.name} value={type.name}>{type.name}</option>
                            ))}
                            <option value="Custom">Custom</option>
                        </SelectField>

                        <InputField label="Description" name="description" value={current.description} onChange={handleChange} type="textarea" rows={2}/>

                         {current.itemType === 'Riprap' && (
                            <div className="grid grid-cols-2 gap-4 p-4 bg-gray-100 dark:bg-gray-700/50 rounded-lg">
                                <SelectField label="Riprap Type" name="riprapDefinitionId" value={current.riprapDefinitionId} onChange={handleChange}>
                                    {settings.riprapDefinitions.map(def => <option key={def.id} value={def.id}>{def.name}</option>)}
                                </SelectField>
                                <InputField label="Thickness (inches)" name="thickness" value={current.thickness} onChange={handleChange} type="number" />
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                            <InputField label="Quantity" name="quantity" value={current.quantity} onChange={handleChange} type="number" />
                            <SelectField label="Unit" name="unit" value={current.unit} onChange={handleChange}>
                                {unitOptions.map(unit => <option key={unit} value={unit}>{unit}</option>)}
                            </SelectField>
                        </div>

                        {riprapVolumeCY > 0 && (
                            <div className="text-center p-3 bg-blue-100 dark:bg-blue-900/50 rounded-md">
                                <p className="text-sm font-medium text-blue-800 dark:text-blue-300">Calculated Volume</p>
                                <p className="text-xl font-bold text-blue-900 dark:text-blue-200">{riprapVolumeCY.toFixed(2)} CY</p>
                            </div>
                        )}
                    </div>
                    <div className="p-4 border-t dark:border-gray-700 flex justify-end gap-4">
                        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600">Cancel</button>
                        <button type="submit" className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Save</button>
                    </div>
                </form>
            </div>
        </div>
    );
};