import React, { useState, useEffect, useMemo } from 'react';
import type { Bridge, BridgeComponent, AbutmentComponent, PierComponent, DeckComponent, GirderComponent, ParapetComponent, ApproachSlabComponent } from '../types';
import { AbutmentEditor } from './AbutmentEditor';
import { PierEditor } from './PierEditor';
import { DeckEditor } from './DeckEditor';
import { GirderEditor } from './GirderEditor';
import { ParapetEditor } from './ParapetEditor';
import { ApproachSlabEditor } from './ApproachSlabEditor';
import { calculateSingleBridgeComponentVolumes } from '../services/materialsService';

interface BridgeEditorProps {
    bridge: Bridge;
    onSave: (bridge: Bridge) => void;
    onCancel: () => void;
}

const InputField: React.FC<{ label: string; name: keyof Bridge; value: any; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; step?: string; }> = 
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

const CalculatedQuantity: React.FC<{ label: string; value: number; unit: string }> = ({ label, value, unit }) => (
    <div className="text-center">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{label}</p>
        <p className="text-lg font-bold text-gray-800 dark:text-gray-200">{value.toLocaleString(undefined, { maximumFractionDigits: 2 })} <span className="text-sm font-normal">{unit}</span></p>
    </div>
);

export const BridgeEditor: React.FC<BridgeEditorProps> = ({ bridge, onSave, onCancel }) => {
    const [current, setCurrent] = useState<Bridge>(bridge);

    useEffect(() => {
        setCurrent(bridge);
    }, [bridge]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const isNumeric = ['length', 'width'].includes(name);
        setCurrent(prev => ({ ...prev, [name]: isNumeric ? Number(value) : value }));
    };

    const handleComponentChange = (id: string, updatedComponent: BridgeComponent) => {
        setCurrent(prev => ({
            ...prev,
            components: prev.components.map(c => c.id === id ? updatedComponent : c)
        }));
    };

    const addComponent = (type: BridgeComponent['type']) => {
        let newComponent: BridgeComponent;
        const componentCount = current.components.filter(c => c.type === type).length + 1;
        const baseProps = { id: `${type}-${Date.now()}`, name: `${type.charAt(0).toUpperCase() + type.slice(1)} ${componentCount}`, rebarDensity: 150 };

        switch (type) {
            case 'abutment':
                newComponent = { ...baseProps, type, stemwallLength: 30, stemwallHeight: 10, stemwallThickness: 2, footingLength: 32, footingWidth: 8, footingThickness: 2, wingwallLength: 15, wingwallHeight: 10, wingwallThickness: 2 } as AbutmentComponent;
                break;
            case 'pier':
                newComponent = { ...baseProps, type, capLength: 30, capWidth: 4, capHeight: 4, columns: [], rebarDensity: 200 } as PierComponent;
                break;
            case 'deck':
                newComponent = { ...baseProps, type, thickness: 0.75 } as DeckComponent; // 9 inches
                break;
            case 'girder':
                newComponent = { ...baseProps, type, girderType: 'steel', count: 5, length: bridge.length, weightPerLF: 150 } as GirderComponent;
                break;
            case 'parapet':
                newComponent = { ...baseProps, type, length: bridge.length, height: 3.5, thickness: 1 } as ParapetComponent;
                break;
            case 'approach-slab':
                newComponent = { ...baseProps, type, length: 20, width: bridge.width, thickness: 1 } as ApproachSlabComponent;
                break;
            default: return;
        }

        setCurrent(prev => ({ ...prev, components: [...prev.components, newComponent] }));
    };

    const removeComponent = (id: string) => {
        setCurrent(prev => ({ ...prev, components: prev.components.filter(c => c.id !== id) }));
    };

    const totalVolumes = useMemo(() => {
        return current.components.reduce((totals, component) => {
            const vols = calculateSingleBridgeComponentVolumes(component, current);
            totals.concreteCY += vols.concreteCY;
            totals.formworkSF += vols.formworkSF;
            totals.rebarLBS += vols.rebarLBS;
            totals.steelTONS += vols.steelTONS;
            return totals;
        }, { concreteCY: 0, formworkSF: 0, rebarLBS: 0, steelTONS: 0 });
    }, [current]);

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(current);
    };

    const substructure = current.components.filter(c => c.type === 'abutment' || c.type === 'pier');
    const superstructure = current.components.filter(c => c.type === 'deck' || c.type === 'girder' || c.type === 'parapet' || c.type === 'approach-slab');

    return (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-7xl max-h-[95vh] flex flex-col">
                <div className="p-6 border-b dark:border-gray-700">
                    <h3 className="text-2xl font-bold">Bridge Editor</h3>
                </div>
                <form onSubmit={handleSave} className="flex-grow overflow-y-auto p-6 space-y-8">
                    {/* Bridge Info */}
                    <div>
                        <h4 className="text-lg font-semibold mb-4">Bridge Information</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <InputField label="Bridge Name" name="name" value={current.name} onChange={handleChange} type="text" />
                            <InputField label="Overall Length (ft)" name="length" value={current.length} onChange={handleChange} />
                            <InputField label="Overall Width (ft)" name="width" value={current.width} onChange={handleChange} />
                        </div>
                    </div>

                    {/* Substructure */}
                    <div className="border-t dark:border-gray-600 pt-6">
                        <div className="flex justify-between items-center mb-4">
                            <h4 className="text-lg font-semibold">Substructure Components</h4>
                            <div>
                                <button type="button" onClick={() => addComponent('abutment')} className="ml-2 px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">+ Abutment</button>
                                <button type="button" onClick={() => addComponent('pier')} className="ml-2 px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">+ Pier</button>
                            </div>
                        </div>
                        <div className="space-y-4">
                            {substructure.map(comp => {
                                if (comp.type === 'abutment') return <AbutmentEditor key={comp.id} component={comp} bridge={current} onChange={(c) => handleComponentChange(comp.id, c)} onRemove={() => removeComponent(comp.id)} />;
                                if (comp.type === 'pier') return <PierEditor key={comp.id} component={comp} bridge={current} onChange={(c) => handleComponentChange(comp.id, c)} onRemove={() => removeComponent(comp.id)} />;
                                return null;
                            })}
                        </div>
                    </div>

                    {/* Superstructure */}
                    <div className="border-t dark:border-gray-600 pt-6">
                         <div className="flex justify-between items-center mb-4">
                            <h4 className="text-lg font-semibold">Superstructure Components</h4>
                            <div>
                                <button type="button" onClick={() => addComponent('deck')} className="ml-2 px-3 py-1 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700">+ Deck</button>
                                <button type="button" onClick={() => addComponent('girder')} className="ml-2 px-3 py-1 text-xs font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700">+ Girders</button>
                                <button type="button" onClick={() => addComponent('parapet')} className="ml-2 px-3 py-1 text-xs font-medium text-white bg-pink-600 rounded-md hover:bg-pink-700">+ Parapets</button>
                                <button type="button" onClick={() => addComponent('approach-slab')} className="ml-2 px-3 py-1 text-xs font-medium text-white bg-yellow-600 rounded-md hover:bg-yellow-700">+ Approach Slabs</button>
                            </div>
                        </div>
                        <div className="space-y-4">
                            {superstructure.map(comp => {
                                if (comp.type === 'deck') return <DeckEditor key={comp.id} component={comp} onChange={(c) => handleComponentChange(comp.id, c)} onRemove={() => removeComponent(comp.id)} />;
                                if (comp.type === 'girder') return <GirderEditor key={comp.id} component={comp} onChange={(c) => handleComponentChange(comp.id, c)} onRemove={() => removeComponent(comp.id)} />;
                                if (comp.type === 'parapet') return <ParapetEditor key={comp.id} component={comp} onChange={(c) => handleComponentChange(comp.id, c)} onRemove={() => removeComponent(comp.id)} />;
                                if (comp.type === 'approach-slab') return <ApproachSlabEditor key={comp.id} component={comp} onChange={(c) => handleComponentChange(comp.id, c)} onRemove={() => removeComponent(comp.id)} />;
                                return null;
                            })}
                        </div>
                    </div>
                </form>
                 {/* Footer */}
                <div className="p-4 bg-gray-100 dark:bg-gray-900/50 border-t dark:border-gray-700 mt-auto">
                     <h5 className="text-sm font-semibold text-center mb-3">Total Calculated Quantities (for this bridge)</h5>
                     <div className="grid grid-cols-4 gap-4">
                        <CalculatedQuantity label="Concrete" value={totalVolumes.concreteCY} unit="CY" />
                        <CalculatedQuantity label="Formwork" value={totalVolumes.formworkSF} unit="SF" />
                        <CalculatedQuantity label="Rebar" value={totalVolumes.rebarLBS} unit="LBS" />
                        <CalculatedQuantity label="Structural Steel" value={totalVolumes.steelTONS} unit="Tons" />
                    </div>
                </div>
                <div className="p-4 border-t dark:border-gray-700 flex justify-end gap-4">
                    <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600">Cancel</button>
                    <button type="submit" onClick={handleSave} className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Save Bridge</button>
                </div>
            </div>
        </div>
    );
};
