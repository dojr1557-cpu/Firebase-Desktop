import React, { useState, useEffect } from 'react';
import type { SwpppItem } from '../types';
import { SWPPP_ITEM_TYPES } from '../constants';

interface EnvironmentalEditorProps {
    item: SwpppItem;
    onSave: (item: SwpppItem) => void;
    onCancel: () => void;
}

const InputField: React.FC<{ label: string; name: keyof SwpppItem; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; }> = 
({ label, name, value, onChange, type = 'text' }) => (
    <div>
        <label htmlFor={String(name)} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        <input
            id={String(name)}
            name={String(name)}
            type={type}
            value={value ?? ''}
            onChange={onChange}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
        />
    </div>
);

const SelectField: React.FC<{ label: string; name: keyof SwpppItem; value: any; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; children: React.ReactNode; }> =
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

export const EnvironmentalEditor: React.FC<EnvironmentalEditorProps> = ({ item, onSave, onCancel }) => {
    const [current, setCurrent] = useState<SwpppItem>(item);

    useEffect(() => {
        setCurrent(item);
    }, [item]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        let newCurrent = { ...current, [name]: value };

        if (name === 'itemType') {
            const selectedType = SWPPP_ITEM_TYPES.find(t => t.name === value);
            if (selectedType) {
                newCurrent.unit = selectedType.defaultUnit;
            }
        }
        
        setCurrent(newCurrent);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(current);
    };

    return (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg">
                <div className="p-6 border-b dark:border-gray-700">
                    <h3 className="text-xl font-bold">Environmental Item Editor</h3>
                </div>
                <form onSubmit={handleSave}>
                    <div className="p-6 space-y-4">
                        <SelectField label="Item Type" name="itemType" value={current.itemType} onChange={handleChange}>
                            {SWPPP_ITEM_TYPES.map(type => (
                                <option key={type.name} value={type.name}>{type.name}</option>
                            ))}
                            <option value="Custom">Custom</option>
                        </SelectField>

                        <InputField label="Description" name="description" value={current.description} onChange={handleChange} />
                        
                        <div className="grid grid-cols-2 gap-4">
                            <InputField label="Quantity" name="quantity" value={current.quantity} onChange={handleChange} type="number" />
                            <SelectField label="Unit" name="unit" value={current.unit} onChange={handleChange}>
                                <option value="LF">LF</option>
                                <option value="EA">EA</option>
                                <option value="SY">SY</option>
                                <option value="CY">CY</option>
                            </SelectField>
                        </div>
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
