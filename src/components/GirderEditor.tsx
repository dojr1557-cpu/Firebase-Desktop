
import React from 'react';
import type { GirderComponent } from '../types';

interface GirderEditorProps {
    component: GirderComponent;
    onChange: (component: GirderComponent) => void;
    onRemove: () => void;
}

const InputField: React.FC<{ label: string; name: keyof GirderComponent; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; }> = 
({ label, name, value, onChange, type = 'number' }) => (
    <div>
        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">{label}</label>
        <input
            type={type}
            name={String(name)}
            value={value ?? ''}
            onChange={onChange}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-1.5"
        />
    </div>
);

export const GirderEditor: React.FC<GirderEditorProps> = ({ component, onChange, onRemove }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const isNumeric = name !== 'girderType';
        onChange({ ...component, [name]: isNumeric ? Number(value) || 0 : value });
    };

    return (
        <div className="p-4 bg-purple-50 dark:bg-purple-800/20 rounded-lg border border-purple-200 dark:border-purple-700">
            <div className="flex justify-between items-center mb-4">
                <h5 className="text-md font-semibold text-purple-800 dark:text-purple-200">Girder Line</h5>
                <button onClick={onRemove} type="button" className="text-red-500 hover:text-red-700 font-bold">&times;</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label className="block text-xs font-medium">Girder Type</label>
                    <select name="girderType" value={component.girderType} onChange={handleChange} className="mt-1 w-full p-1.5 text-sm rounded-md">
                        <option value="steel">Steel I-Beam</option>
                        <option value="precast">Precast Concrete</option>
                    </select>
                </div>
                <InputField label="Number of Girders" name="count" value={component.count} onChange={handleChange} />
                <InputField label="Length (ft)" name="length" value={component.length} onChange={handleChange} />
            </div>
            {component.girderType === 'steel' ? (
                <div className="mt-4 pt-4 border-t border-purple-200 dark:border-purple-600">
                    <InputField label="Weight per LF (lbs/ft)" name="weightPerLF" value={component.weightPerLF} onChange={handleChange} />
                </div>
            ) : (
                <div className="mt-4 pt-4 border-t border-purple-200 dark:border-purple-600 grid grid-cols-2 md:grid-cols-4 gap-4">
                    <InputField label="Beam Height (ft)" name="beamHeight" value={component.beamHeight} onChange={handleChange} />
                    <InputField label="Top Width (ft)" name="beamTopWidth" value={component.beamTopWidth} onChange={handleChange} />
                    <InputField label="Bottom Width (ft)" name="beamBottomWidth" value={component.beamBottomWidth} onChange={handleChange} />
                    <InputField label="Rebar Density (lbs/CY)" name="rebarDensity" value={component.rebarDensity} onChange={handleChange} />
                </div>
            )}
        </div>
    );
};
