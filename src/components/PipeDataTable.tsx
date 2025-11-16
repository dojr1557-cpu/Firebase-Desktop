import React, { useMemo } from 'react';
import type { PipeRun, ValidationResult, ProjectSettings, ProjectInfo, ServiceType } from '../types';
import { ValidationLevel } from '../types';
import { STATE_DOT_PIPE_MATERIALS } from '../constants';


interface PipeDataTableProps {
    pipeRuns: PipeRun[];
    validationResults: ValidationResult[];
    settings: ProjectSettings;
    projectInfo: ProjectInfo | null;
    onAddPipe: () => void;
    onEditPipe: (item: string | number) => void;
    onDeletePipe: (item: string | number) => void;
    activeFilter: string | null;
}

const getRowClass = (validationResult?: ValidationResult, needsAdjustment?: boolean): string => {
    if (needsAdjustment) return 'bg-blue-100 dark:bg-blue-900/50';
    if (!validationResult) return 'bg-white dark:bg-gray-800';
    if (validationResult.issues.some(issue => issue.level === ValidationLevel.Error)) {
        return 'bg-red-100 dark:bg-red-900/50';
    }
    if (validationResult.issues.some(issue => issue.level === ValidationLevel.Warning)) {
        return 'bg-yellow-100 dark:bg-yellow-800/50';
    }
    return 'bg-white dark:bg-gray-800';
};

export const PipeDataTable: React.FC<PipeDataTableProps> = ({ pipeRuns, validationResults, settings, projectInfo, onAddPipe, onEditPipe, onDeletePipe, activeFilter }) => {
    const validationMap: Map<string | number, ValidationResult> = new Map(validationResults.map(r => [r.item, r]));
    const serviceTypeMap: Map<string, ServiceType> = new Map(settings.serviceTypes.map(st => [st.name, st]));
    const headers = ['Item', 'Service Type', 'Pipe Material', 'Size', 'Length (LF)', 'Avg. Depth (ft)', 'Actions'];
    
    const state = projectInfo?.state || 'Ohio';
    const materialNameMap = useMemo(() => {
        const materials = STATE_DOT_PIPE_MATERIALS[state] || [];
        return new Map(materials.map(m => [m.key, m.displayName]));
    }, [state]);


    return (
        <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                 <h2 className="text-xl font-semibold">
                    Pipe Run Summary {activeFilter && <span className="text-base font-normal text-gray-500 dark:text-gray-400">- {activeFilter}</span>}
                 </h2>
                <button
                    onClick={onAddPipe}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-900"
                >
                    Add Pipe Run
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            {/* Empty header for color bar */}
                            <th scope="col" className="w-2 px-1 py-3"></th> 
                            {headers.map(header => (
                                <th key={header} scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                    {header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {pipeRuns.map((pipe) => {
                            const validationResult = validationMap.get(pipe.item);
                            const serviceType = serviceTypeMap.get(pipe.type);
                            
                            const isSanitary = serviceType?.name === 'Sanitary Sewer';
                            const sanitaryStyle = {
                                backgroundImage: `repeating-linear-gradient(45deg, ${serviceType?.color}, ${serviceType?.color} 10px, #ffffff 10px, #ffffff 20px)`,
                                borderLeft: 'none'
                            };
                            const standardStyle = {
                                borderLeft: `5px solid ${serviceType?.color || 'transparent'}`
                            };

                            return (
                                <tr key={pipe.item} className={getRowClass(validationResult, pipe.needsAdjustment)}>
                                    <td style={isSanitary ? {} : standardStyle} className="px-1 py-3">
                                        {isSanitary && <div className="w-1.5 h-full" style={sanitaryStyle}></div>}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{pipe.item}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm">{pipe.type}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm">{materialNameMap.get(pipe.material) || pipe.material}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm">{pipe.size ? `${pipe.size}"` : ''}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm">{pipe.length}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{pipe.trench_depth_avg?.toFixed(2) ?? '-'}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-center">
                                        <div className="flex items-center justify-center space-x-3">
                                            <button onClick={() => onEditPipe(pipe.item)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300" title="Edit row">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                                            </button>
                                            <button onClick={() => onDeletePipe(pipe.item)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300" title="Delete row">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                 {pipeRuns.length === 0 && (
                    <div className="text-center p-8 text-gray-500 dark:text-gray-400">
                        <p>No pipe data yet. Click "Add Pipe Run" to get started.</p>
                    </div>
                )}
            </div>
        </div>
    );
};