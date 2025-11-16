import React, { useMemo } from 'react';
import type { Bridge, AbutmentComponent } from '../types';
import { calculateSingleBridgeComponentVolumes } from '../services/materialsService';

interface AbutmentEditorProps {
    component: AbutmentComponent;
    bridge: Bridge;
    onChange: (component: AbutmentComponent) => void;
    onRemove: () => void;
}

const InputField: React.FC<{ label: string; name: keyof AbutmentComponent; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; }> = 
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

const CalculatedQuantity: React.FC<{ label: string; value: number; unit: string }> = ({ label, value, unit }) => (
    <div className="text-center">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{label}</p>
        <p className="text-md font-bold text-gray-800 dark:text-gray-200">{value.toLocaleString(undefined, { maximumFractionDigits: 2 })} <span className="text-xs font-normal">{unit}</span></p>
    </div>
);

export const AbutmentEditor: React.FC<AbutmentEditorProps> = ({ component, bridge, onChange, onRemove }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange({ ...component, [e.target.name]: Number(e.target.value) || 0 });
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Inputs */}
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-3 p-3 bg-white dark:bg-gray-700/50 rounded-md">
                        <h5 className="font-semibold text-sm">Stemwall (ft)</h5>
                        <InputField label="Length" name="stemwallLength" value={component.stemwallLength} onChange={handleChange} />
                        <InputField label="Height" name="stemwallHeight" value={component.stemwallHeight} onChange={handleChange} />
                        <InputField label="Thickness" name="stemwallThickness" value={component.stemwallThickness} onChange={handleChange} />
                    </div>
                    <div className="space-y-3 p-3 bg-white dark:bg-gray-700/50 rounded-md">
                        <h5 className="font-semibold text-sm">Footing (ft)</h5>
                        <InputField label="Length" name="footingLength" value={component.footingLength} onChange={handleChange} />
                        <InputField label="Width" name="footingWidth" value={component.footingWidth} onChange={handleChange} />
                        <InputField label="Thickness" name="footingThickness" value={component.footingThickness} onChange={handleChange} />
                    </div>
                    <div className="space-y-3 p-3 bg-white dark:bg-gray-700/50 rounded-md">
                        <h5 className="font-semibold text-sm">Wingwall (each)</h5>
                        <InputField label="Length" name="wingwallLength" value={component.wingwallLength} onChange={handleChange} />
                        <InputField label="Height" name="wingwallHeight" value={component.wingwallHeight} onChange={handleChange} />
                        <InputField label="Thickness" name="wingwallThickness" value={component.wingwallThickness} onChange={handleChange} />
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
