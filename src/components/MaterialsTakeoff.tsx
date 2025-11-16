import React from 'react';
import type { MaterialTakeoffResult, AggregateTakeoff, MaterialVolumes } from '../types';
import { exportMaterialsToPdf } from '../services/pdfService';

interface MaterialsTakeoffProps {
    results: MaterialTakeoffResult;
    fileName: string;
}

const StatCard: React.FC<{ title: string; value: string | number; unit: string }> = ({ title, value, unit }) => (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{title}</h3>
        <p className="mt-1 text-3xl font-semibold text-gray-900 dark:text-white">
            {typeof value === 'number' ? value.toFixed(2) : value}
            <span className="ml-2 text-lg font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        </p>
    </div>
);

export const MaterialsTakeoff: React.FC<MaterialsTakeoffProps> = ({ results, fileName }) => {
    const { pipeTotal, structureTotal, boxCulvertTotal, byPipeType, byStructureType, byBoxCulvert, aggregates, pavingAndCurbTotal, bridgeTotal, byBridge } = results;

    const grandTotal = {
        excavation: pipeTotal.excavation + structureTotal.excavation + boxCulvertTotal.excavation,
        bedding: pipeTotal.bedding + structureTotal.bedding + boxCulvertTotal.bedding,
        backfill: pipeTotal.backfill + pipeTotal.premiumBackfill + structureTotal.backfill + boxCulvertTotal.backfill,
        spoils: pipeTotal.spoils + structureTotal.spoils + boxCulvertTotal.spoils,
    };

    const handleExport = () => {
        exportMaterialsToPdf(results, fileName);
    };

    const pipeTableHeaders = ['Pipe Type', 'Excavation (CY)', 'Bedding (CY)', 'Standard Backfill (CY)', 'Premium Backfill (CY)', 'Spoils (Disposal) (CY)'];
    const structureTableHeaders = ['Structure Type', 'Excavation (CY)', 'Bedding (CY)', 'Backfill (CY)', 'Concrete (CY)', 'Spoils (Disposal) (CY)'];
    const boxCulvertTableHeaders = ['Description', 'Excavation (CY)', 'Bedding (CY)', 'Backfill (CY)', 'Concrete (CY)', 'Spoils (Disposal) (CY)'];
    const bridgeTableHeaders = ['Bridge Name', 'Concrete (CY)', 'Formwork (SF)', 'Rebar (LBS)', 'Steel (Tons)'];


    return (
        <div className="space-y-8">
             <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Materials Takeoff Summary</h2>
                    <p className="text-gray-600 dark:text-gray-400">
                        The following volumes are calculated based on the provided project data.
                    </p>
                </div>
                <button
                    onClick={handleExport}
                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 dark:focus:ring-offset-gray-900 transition-colors flex items-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" /></svg>
                    Export PDF
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Grand Total Excavation" value={grandTotal.excavation} unit="CY" />
                <StatCard title="Grand Total Bedding" value={grandTotal.bedding} unit="CY" />
                <StatCard title="Grand Total Backfill" value={grandTotal.backfill} unit="CY" />
                <StatCard title="Grand Total Spoils" value={grandTotal.spoils} unit="CY" />
            </div>

            <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
                <h3 className="text-xl font-semibold p-6">Aggregate Quantities (Grand Total)</h3>
                <div className="overflow-x-auto">
                     <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Material Name</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Volume (CY)</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Weight (Tons)</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                           {Object.entries(aggregates).map(([name, { volume, weight }]: [string, AggregateTakeoff]) => (
                                <tr key={name}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volume.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{weight.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
                <h3 className="text-xl font-semibold p-6">Paving & Curb Materials</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Material Type</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Quantity</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {pavingAndCurbTotal.concreteCY > 0 && (
                                <tr>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">Curb/Barrier Concrete</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{pavingAndCurbTotal.concreteCY.toFixed(2)} CY</td>
                                </tr>
                            )}
                            {pavingAndCurbTotal.surfaceCY > 0 && (
                                <tr>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">Paving Surface</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{pavingAndCurbTotal.surfaceCY.toFixed(2)} CY</td>
                                </tr>
                            )}
                             {pavingAndCurbTotal.reinforcementSF > 0 && (
                                <tr>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">Welded Wire Fabric</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{pavingAndCurbTotal.reinforcementSF.toFixed(2)} SF</td>
                                </tr>
                            )}
                             {pavingAndCurbTotal.rebarLF > 0 && (
                                <tr>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">Rebar</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{pavingAndCurbTotal.rebarLF.toFixed(2)} LF</td>
                                </tr>
                            )}
                             {pavingAndCurbTotal.rebarChairs > 0 && (
                                <tr>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">Rebar Chairs</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{pavingAndCurbTotal.rebarChairs.toFixed(0)} EA</td>
                                </tr>
                            )}
                             {pavingAndCurbTotal.underdrainPipeLF > 0 && (
                                <tr>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">Curb Underdrain Pipe</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{pavingAndCurbTotal.underdrainPipeLF.toFixed(2)} LF</td>
                                </tr>
                            )}
                            {Object.entries(pavingAndCurbTotal.baseAggregates).map(([name, { volume }]: [string, AggregateTakeoff]) => (
                                <tr key={name}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{name} (Base)</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volume.toFixed(2)} CY</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
                <h3 className="text-xl font-semibold p-6">Pipe Material Volumes</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                {pipeTableHeaders.map(header => (
                                    <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        {header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {Object.entries(byPipeType).map(([type, volumes]: [string, MaterialVolumes]) => (
                                <tr key={type}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{type}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.excavation.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.bedding.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.backfill.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.premiumBackfill.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.spoils.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
                <h3 className="text-xl font-semibold p-6">Structure Material Volumes</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                {structureTableHeaders.map(header => (
                                    <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        {header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {Object.entries(byStructureType).map(([type, volumes]: [string, MaterialVolumes]) => (
                                <tr key={type}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{type}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.excavation.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.bedding.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.backfill.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.concrete?.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.spoils.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
                <h3 className="text-xl font-semibold p-6">Box Culvert Material Volumes</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                {boxCulvertTableHeaders.map(header => (
                                    <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        {header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {Object.entries(byBoxCulvert).map(([type, volumes]: [string, MaterialVolumes]) => (
                                <tr key={type}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{type}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.excavation.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.bedding.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.backfill.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.concrete?.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{volumes.spoils.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

             {Object.keys(byBridge).length > 0 && (
                <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
                    <h3 className="text-xl font-semibold p-6">Bridge Material Volumes</h3>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    {bridgeTableHeaders.map(header => (
                                        <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                            {header}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {Object.entries(byBridge).map(([name, vols]: [string, { concreteCY: number; formworkSF: number; rebarLBS: number; steelTONS: number; }]) => (
                                    <tr key={name}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">{vols.concreteCY.toFixed(2)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">{vols.formworkSF.toFixed(2)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">{vols.rebarLBS.toFixed(2)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">{vols.steelTONS.toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                             <tfoot className="bg-gray-100 dark:bg-gray-700">
                                <tr className="font-semibold">
                                    <td className="px-6 py-3 text-left text-sm text-gray-800 dark:text-gray-100 uppercase">Total</td>
                                    <td className="px-6 py-3 text-left text-sm">{bridgeTotal.concreteCY.toFixed(2)}</td>
                                    <td className="px-6 py-3 text-left text-sm">{bridgeTotal.formworkSF.toFixed(2)}</td>
                                    <td className="px-6 py-3 text-left text-sm">{bridgeTotal.rebarLBS.toFixed(2)}</td>
                                    <td className="px-6 py-3 text-left text-sm">{bridgeTotal.steelTONS.toFixed(2)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};