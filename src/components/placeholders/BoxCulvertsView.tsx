import React from 'react';
import type { BoxCulvert } from '../../types';

interface BoxCulvertsViewProps {
    boxCulverts: BoxCulvert[];
    onAddItem: () => void;
    onEditItem: (id: string) => void;
    onDeleteItem: (id: string) => void;
}

export const BoxCulvertsView: React.FC<BoxCulvertsViewProps> = ({ boxCulverts, onAddItem, onEditItem, onDeleteItem }) => {
    const headers = ['Description', 'Length (LF)', 'Span (ft)', 'Rise (ft)', 'Concrete (CY)', 'Actions'];

    const calculateConcreteVolume = (culvert: BoxCulvert): number => {
        const { span, rise, wallThickness, topSlabThickness, bottomSlabThickness, length } = culvert;
        if (!length || !span || !rise || !wallThickness || !topSlabThickness || !bottomSlabThickness) {
            return 0;
        }
        const extWidth = span + (2 * wallThickness);
        const extHeight = rise + topSlabThickness + bottomSlabThickness;
        const grossConcreteVolCF = (extWidth * extHeight * length);
        const voidVolCF = (span * rise * length);
        const concreteVolumeCF = grossConcreteVolCF - voidVolCF;
        return concreteVolumeCF / 27;
    };

    return (
        <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                 <h2 className="text-xl font-semibold">Box Culvert Summary</h2>
                <button
                    onClick={onAddItem}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-900"
                >
                    Add Box Culvert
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
                        {boxCulverts.map((item) => (
                            <tr key={item.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{item.description}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">{item.length.toFixed(2)}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">{item.span.toFixed(2)}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">{item.rise.toFixed(2)}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">{calculateConcreteVolume(item).toFixed(2)}</td>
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
                 {boxCulverts.length === 0 && (
                    <div className="text-center p-8 text-gray-500 dark:text-gray-400">
                        <p>No box culverts yet. Click "Add Box Culvert" to get started.</p>
                    </div>
                )}
            </div>
        </div>
    );
};