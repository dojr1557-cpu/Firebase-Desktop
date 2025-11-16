

import React, { useMemo } from 'react';
import type { RestorationItem, ProjectSettings } from '../../types';

interface RestorationViewProps {
    settings: ProjectSettings;
    onSettingsChange: (newSettings: ProjectSettings) => void;
    improvementArea: number;
    items: RestorationItem[];
    onAddItem: (event: React.MouseEvent) => void;
    onEditItem: (id: string) => void;
    onDeleteItem: (id: string) => void;
    totalRestorationArea: number;
    availableTopsoilArea: number;
}

const StatCard: React.FC<{ title: string; value: string | number; unit: string; colorClass?: string; }> = ({ title, value, unit, colorClass = 'text-gray-900 dark:text-white' }) => (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{title}</h3>
        <p className={`mt-1 text-3xl font-semibold ${colorClass}`}>
            {typeof value === 'number' ? value.toLocaleString(undefined, {maximumFractionDigits: 0}) : value}
            <span className="ml-2 text-lg font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        </p>
    </div>
);

const calculateVolume = (item: RestorationItem, settings: ProjectSettings): number => {
    if (item.itemType === 'Riprap' && item.riprapDefinitionId && item.quantity > 0 && item.thickness && item.thickness > 0) {
        let volumeCY = 0;
        if (item.unit === 'SY') {
            // (SY to SF) * (in to ft) / (CF to CY) = (qty * 9) * (thickness / 12) / 27
            // Simplified: (qty * thickness) / 36
            volumeCY = (item.quantity * item.thickness) / 36;
        } else if (item.unit === 'SF') {
             volumeCY = (item.quantity * (item.thickness / 12)) / 27;
        } else if (item.unit === 'CY') {
            volumeCY = item.quantity;
        }
        return volumeCY;
    }
    if (item.unit === 'CY') {
        return item.quantity;
    }
    return 0;
};


export const RestorationView: React.FC<RestorationViewProps> = ({ settings, onSettingsChange, improvementArea, items, onAddItem, onEditItem, onDeleteItem, totalRestorationArea, availableTopsoilArea }) => {
    const { totalProjectArea = 0 } = settings;
    
    const allocatedArea = useMemo(() => {
        return items.reduce((sum, item) => {
            const quantity = item.quantity || 0;
            switch (item.unit) {
                case 'SF': return sum + quantity;
                case 'SY': return sum + quantity * 9;
                case 'ACRE': return sum + quantity * 43560;
                default: return sum;
            }
        }, 0);
    }, [items]);
    
    const unallocatedArea = useMemo(() => totalRestorationArea - allocatedArea, [totalRestorationArea, allocatedArea]);

    const handleTotalAreaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onSettingsChange({
            ...settings,
            totalProjectArea: Number(e.target.value) || 0
        });
    };
    
    const unallocatedColor = unallocatedArea < 0 ? 'text-red-500' : 'text-green-500';
    const headers = ['Item Type', 'Description', 'Quantity', 'Unit', 'Volume (CY)', 'Actions'];

    return (
        <div className="space-y-8">
             <div>
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">Restoration Takeoff</h2>
                <p className="text-lg text-gray-600 dark:text-gray-400">
                    Calculate total restoration area and allocate it to specific work items.
                </p>
            </div>
            
            {/* --- Calculation Section --- */}
             <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4">Area Calculation</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                    <div>
                        <label htmlFor="totalProjectArea" className="block text-sm font-medium">Total Project Area (SF)</label>
                        <input
                            type="number"
                            id="totalProjectArea"
                            value={totalProjectArea}
                            onChange={handleTotalAreaChange}
                            className="mt-1 w-full p-2 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm"
                        />
                    </div>
                     <div className="text-center text-2xl font-light text-gray-400">-</div>
                     <div>
                        <p className="block text-sm font-medium">Total Improvement Area (SF)</p>
                        <p className="mt-1 w-full p-2 rounded-md bg-gray-100 dark:bg-gray-700/50">{improvementArea.toLocaleString(undefined, {maximumFractionDigits: 0})}</p>
                    </div>
                </div>
            </div>
            
             {/* --- Summary Section --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                 <StatCard title="Total Restoration Area" value={totalRestorationArea} unit="SF" />
                 <StatCard title="Available for Topsoil" value={Math.round(availableTopsoilArea / 9)} unit="SY" colorClass="text-blue-500" />
                 <StatCard title="Total Allocated Area" value={allocatedArea} unit="SF" />
                 <StatCard title="Unallocated Area" value={unallocatedArea} unit="SF" colorClass={unallocatedColor}/>
            </div>

            {/* --- Worksheet Section --- */}
             <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
                <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                     <h3 className="text-xl font-semibold">
                        Restoration Items Worksheet
                     </h3>
                    <button
                        onClick={onAddItem}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-900"
                    >
                        Add Restoration Item
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                {headers.map(header => (
                                    <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        {header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {items.map((item) => {
                                let displayDescription = item.description;
                                if (item.itemType === 'Riprap' && item.riprapDefinitionId) {
                                    const riprapDef = settings.riprapDefinitions.find(def => def.id === item.riprapDefinitionId);
                                    const details = `(${riprapDef ? riprapDef.name : 'Unknown'}, ${item.thickness}" thick)`;
                                    displayDescription = item.description ? `${item.description} ${details}` : details;
                                }
                                const volume = calculateVolume(item, settings);

                                return (
                                <tr key={item.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{item.itemType}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 max-w-sm truncate" title={displayDescription}>{displayDescription}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{item.quantity.toLocaleString(undefined, {maximumFractionDigits: 2})}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{item.unit}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{volume > 0 ? volume.toFixed(2) : '-'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                                        <div className="flex items-center justify-start space-x-4">
                                            <button onClick={() => onEditItem(item.id)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300" title="Edit row">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                                            </button>
                                            <button onClick={() => onDeleteItem(item.id)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300" title="Delete row">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                     {items.length === 0 && (
                        <div className="text-center p-8 text-gray-500 dark:text-gray-400">
                            <p>No restoration items yet. Click "Add Restoration Item" to allocate the restoration area.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};