import React, { useMemo } from 'react';
import type { Bridge, PierComponent, PierColumn } from '../types';
import { calculateSingleBridgeComponentVolumes } from '../services/materialsService';

interface PierEditorProps {
    component: PierComponent;
    bridge: Bridge;
    onChange: (component: PierComponent) => void;
    onRemove: () => void;
}

const InputField: React.FC<{ label: string; name: string; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; }> = 
({ label, name, value, onChange, type = 'number' }) => (
    <div>
        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">{label}</label>
        <input
            type={type}
            name={name}
            value={value ?? ''}
            onChange={onChange}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-1.5"
        />
    </div>
);

const CalculatedQuantity: React.FC<{ label: string; value: number; unit: string }> = ({ label, value, unit }) => (
    <div className="text-center">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{label}</p>
        <p className="text-md font-bold text-gray-800 dark:text-gray-200">{value.toLocaleString(undefined, { maximumFractionDigits: 2 })} <span className="text-xs font-normal">{unit}</span></p>
    </div>
);

export const PierEditor: React.FC<PierEditorProps> = ({ component, bridge, onChange, onRemove }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange({ ...component, [e.target.name]: Number(e.target.value) || 0 });
    };

    const handleColumnChange = (id: string, field: keyof PierColumn, value: any) => {
        const updatedColumns = component.columns.map(col => {
            if (col.id === id) {
                const newCol = { ...col, [field]: value };
                if (field === 'shape') {
                    if (value === 'round') { delete newCol.width; delete newCol.length; newCol.diameter = newCol.diameter || 3; } 
                    else { delete newCol.diameter; newCol.width = newCol.width || 3; newCol.length = newCol.length || 3;}
                }
                return newCol;
            }
            return col;
        });
        onChange({ ...component, columns: updatedColumns });
    };

    const addColumn = () => {
        const newColumn: PierColumn = {
            id: `col-${Date.now()}`,
            shape: 'round',
            height: 15,
            diameter: 3
        };
        onChange({ ...component, columns: [...component.columns, newColumn] });
    };

    const removeColumn = (id: string) => {
        onChange({ ...component, columns: component.columns.filter(c => c.id !== id) });
    };

    const calculatedVolumes = useMemo(() => {
        return calculateSingleBridgeComponentVolumes(component, bridge);
    }, [component, bridge]);

    return (
        <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border dark:border-gray-700">
            <div className="flex justify-between items-center mb-4">
                 <input 
                    type="text"
                    value={component.name}
                    onChange={(e) => onChange({...component, name: e.target.value})}
                    className="text-md font-semibold bg-transparent border-b border-gray-400 focus:border-blue-500 focus:outline-none"
                />
                <button onClick={onRemove} type="button" className="text-red-500 hover:text-red-700 font-bold">&times;</button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                    {/* Cap */}
                    <div className="p-3 bg-white dark:bg-gray-700/50 rounded-md">
                        <h5 className="font-semibold text-sm mb-2">Pier Cap (ft)</h5>
                        <div className="grid grid-cols-3 gap-3">
                            <InputField label="Length" name="capLength" value={component.capLength} onChange={handleChange} />
                            <InputField label="Width" name="capWidth" value={component.capWidth} onChange={handleChange} />
                            <InputField label="Height" name="capHeight" value={component.capHeight} onChange={handleChange} />
                        </div>
                    </div>
                    {/* Columns */}
                    <div className="p-3 bg-white dark:bg-gray-700/50 rounded-md">
                        <div className="flex justify-between items-center mb-2">
                             <h5 className="font-semibold text-sm">Columns</h5>
                             <button type="button" onClick={addColumn} className="px-2 py-1 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">+ Add Column</button>
                        </div>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                            {component.columns.map(col => (
                                <div key={col.id} className="grid grid-cols-12 gap-2 items-end p-2 bg-gray-100 dark:bg-gray-800 rounded-md">
                                    <div className="col-span-3">
                                        <label className="text-xs font-medium">Shape</label>
                                        <select value={col.shape} onChange={e => handleColumnChange(col.id, 'shape', e.target.value)} className="mt-1 w-full p-1.5 text-sm rounded-md">
                                            <option value="round">Round</option><option value="rectangular">Rectangular</option>
                                        </select>
                                    </div>
                                    <div className="col-span-2"><InputField label="Height" name={`h-${col.id}`} value={col.height} onChange={e => handleColumnChange(col.id, 'height', Number(e.target.value))}/></div>
                                    {col.shape === 'round' ? (
                                        <div className="col-span-3"><InputField label="Diameter" name={`d-${col.id}`} value={col.diameter} onChange={e => handleColumnChange(col.id, 'diameter', Number(e.target.value))}/></div>
                                    ) : (
                                        <>
                                            <div className="col-span-2"><InputField label="Width" name={`w-${col.id}`} value={col.width} onChange={e => handleColumnChange(col.id, 'width', Number(e.target.value))}/></div>
                                            <div className="col-span-2"><InputField label="Length" name={`l-${col.id}`} value={col.length} onChange={e => handleColumnChange(col.id, 'length', Number(e.target.value))}/></div>
                                        </>
                                    )}
                                    <div className="col-span-1"><button type="button" onClick={() => removeColumn(col.id)} className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-full">&times;</button></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                {/* Quantities */}
                 <div className="space-y-4">
                     <div className="relative">
                         <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">Rebar Density (lbs/CY)</label>
                         <input 
                            type="number"
                            name="rebarDensity"
                            value={component.rebarDensity}
                            onChange={handleChange}
                            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-1.5"
                         />
                     </div>
                     <div className="p-3 bg-gray-100 dark:bg-gray-900/50 rounded-md border dark:border-gray-600 space-y-3">
                        <h5 className="font-semibold text-sm text-center">Calculated Quantities</h5>
                        <div className="grid grid-cols-3 gap-2">
                            <CalculatedQuantity label="Concrete" value={calculatedVolumes.concreteCY} unit="CY" />
                            <CalculatedQuantity label="Formwork" value={calculatedVolumes.formworkSF} unit="SF" />
                            <CalculatedQuantity label="Rebar" value={calculatedVolumes.rebarLBS} unit="LBS" />
                        </div>
                     </div>
                </div>
            </div>
        </div>
    );
};
