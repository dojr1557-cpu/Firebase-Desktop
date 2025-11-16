
import React from 'react';
import type { ApproachSlabComponent } from '../types';

interface ApproachSlabEditorProps {
    component: ApproachSlabComponent;
    onChange: (component: ApproachSlabComponent) => void;
    onRemove: () => void;
}

const InputField: React.FC<{ label: string; name: keyof ApproachSlabComponent; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; }> = 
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

export const ApproachSlabEditor: React.FC<ApproachSlabEditorProps> = ({ component, onChange, onRemove }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange({ ...component, [e.target.name]: Number(e.target.value) || 0 });
    };

    return (
        <div className="p-4 bg-yellow-50 dark:bg-yellow-800/20 rounded-lg border border-yellow-200 dark:border-yellow-700">
            <div className="flex justify-between items-center mb-4">
                <h5 className="text-md font-semibold text-yellow-800 dark:text-yellow-200">Approach Slab</h5>
                <button onClick={onRemove} type="button" className="text-red-500 hover:text-red-700 font-bold">&times;</button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <InputField label="Length (ft)" name="length" value={component.length} onChange={handleChange} />
                <InputField label="Width (ft)" name="width" value={component.width} onChange={handleChange} />
                <InputField label="Thickness (ft)" name="thickness" value={component.thickness} onChange={handleChange} />
                <InputField label="Rebar Density (lbs/CY)" name="rebarDensity" value={component.rebarDensity} onChange={handleChange} />
            </div>
        </div>
    );
};
