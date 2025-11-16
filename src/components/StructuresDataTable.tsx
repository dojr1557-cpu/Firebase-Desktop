import React from 'react';
import type { Structure, ProjectSettings, ServiceType } from '../types';

interface StructuresDataTableProps {
    structures: Structure[];
    settings: ProjectSettings;
    onAddStructure: () => void;
    onEditStructure: (id: string) => void;
    onDeleteStructure: (id: string) => void;
    activeFilter: string | null;
}

export const StructuresDataTable: React.FC<StructuresDataTableProps> = ({ structures, settings, onAddStructure, onEditStructure, onDeleteStructure, activeFilter }) => {
    const serviceTypeMap: Map<string, ServiceType> = new Map(settings.serviceTypes.map(st => [st.name, st]));
    const headers = ['ID', 'Service Type', 'Structure Type', 'Top Elev.', 'Invert Elev.', 'Depth (ft)', 'Actions'];

    return (
        <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                 <h2 className="text-xl font-semibold">
                    Structure Summary {activeFilter && <span className="text-base font-normal text-gray-500 dark:text-gray-400">- {activeFilter}</span>}
                </h2>
                <button
                    onClick={onAddStructure}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-900"
                >
                    Add Structure
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th scope="col" className="w-2 px-1 py-3"></th> 
                            {headers.map(header => (
                                <th key={header} scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                    {header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {structures.map((structure) => {
                            const serviceType = serviceTypeMap.get(structure.serviceType);
                            const rowStyle = {
                                borderLeft: `5px solid ${serviceType?.color || 'transparent'}`
                            };
                            return (
                                <tr key={structure.id} className="bg-white dark:bg-gray-800">
                                    <td style={rowStyle} className="px-1 py-3"></td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{structure.structureId}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm">{structure.serviceType}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm">{structure.structureType}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm">{structure.topElevation.toFixed(2)}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm">{structure.invertElevation.toFixed(2)}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{structure.depth?.toFixed(2) ?? '-'}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-center">
                                        <div className="flex items-center justify-center space-x-3">
                                            <button onClick={() => onEditStructure(structure.id)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300" title="Edit row">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                                            </button>
                                            <button onClick={() => onDeleteStructure(structure.id)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300" title="Delete row">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                 {structures.length === 0 && (
                    <div className="text-center p-8 text-gray-500 dark:text-gray-400">
                        <p>No structures yet. Click "Add Structure" to get started.</p>
                    </div>
                )}
            </div>
        </div>
    );
};