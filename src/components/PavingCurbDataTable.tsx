import React from 'react';
import type { PavingCurbItem, ProjectSettings } from '../types';

interface PavingCurbDataTableProps {
    items: PavingCurbItem[];
    settings: ProjectSettings;
    onAddItem: () => void;
    onEditItem: (id: string) => void;
    onDeleteItem: (id: string) => void;
}

const calculatePrimaryQuantity = (item: PavingCurbItem): string => {
    if (item.itemType === 'Curb' || item.itemType === 'Barrier Wall') {
        return `${(item.length ?? 0).toFixed(2)} LF`;
    }
    const areaSF = item.area ?? 0;
    if (item.unit === 'SY') {
        return `${(areaSF / 9).toFixed(2)} SY`;
    }
    return `${areaSF.toFixed(2)} SF`;
};

const getSurfaceTypeName = (item: PavingCurbItem, settings: ProjectSettings): string => {
    if ((item.itemType === 'Curb' || item.itemType === 'Barrier Wall') && item.curbDefinitionId) {
        const curbDef = settings.curbDefinitions.find(c => c.id === item.curbDefinitionId);
        return curbDef ? curbDef.name : 'Unknown Profile';
    }
    return item.surfaceType || '';
};

const calculateVolume = (item: PavingCurbItem, settings: ProjectSettings): string => {
    if ((item.itemType === 'Curb' || item.itemType === 'Barrier Wall') && item.curbDefinitionId) {
        const curbDef = settings.curbDefinitions.find(c => c.id === item.curbDefinitionId);
        if (curbDef) {
            const volumeCY = (item.length ?? 0) * curbDef.volumePerLF;
            return `${volumeCY.toFixed(2)} CY`;
        }
        return '-';
    }
    if ((item.itemType === 'Paving' || item.itemType === 'Other') && item.depth) {
        const volumeCY = ((item.area ?? 0) * (item.depth ?? 0) / 12) / 27;
        return `${volumeCY.toFixed(2)} CY`;
    }
    return '-';
};

export const PavingCurbDataTable: React.FC<PavingCurbDataTableProps> = ({ items, settings, onAddItem, onEditItem, onDeleteItem }) => {
    const headers = ['Item Type', 'Surface Type', 'Description', 'Quantity', 'Volume', 'Actions'];

    return (
        <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                 <h2 className="text-xl font-semibold">
                    Paving & Curb Summary
                 </h2>
                <button
                    onClick={onAddItem}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-900"
                >
                    Add Item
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
                        {items.map((item) => (
                            <tr key={item.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{item.itemType}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">{getSurfaceTypeName(item, settings)}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300 max-w-sm truncate">{item.description}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">{calculatePrimaryQuantity(item)}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">{calculateVolume(item, settings)}</td>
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
                        ))}
                    </tbody>
                </table>
                 {items.length === 0 && (
                    <div className="text-center p-8 text-gray-500 dark:text-gray-400">
                        <p>No paving or curb items yet. Click "Add Item" to get started.</p>
                    </div>
                )}
            </div>
        </div>
    );
};