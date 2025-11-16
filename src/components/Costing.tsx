import React, { useState } from 'react';
import type { UnitCosts, CostEstimate, ProjectSettings, MaterialTakeoffResult } from '../types';
import { exportCostingToPdf } from '../services/pdfService';
import { getCostSavingSuggestions } from '../services/geminiService';

interface CostingProps {
    unitCosts: UnitCosts;
    setUnitCosts: (costs: UnitCosts) => void;
    estimate: CostEstimate;
    fileName: string;
    materials: MaterialTakeoffResult;
    settings: ProjectSettings;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(value);
};

const CostInput: React.FC<{
    label: string;
    name: keyof UnitCosts;
    value: number;
    unit: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}> = ({ label, name, value, unit, onChange }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        <div className="mt-1 relative rounded-md shadow-sm">
            <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center">
                <span className="text-gray-500 sm:text-sm">$</span>
            </div>
            <input
                type="number"
                name={name}
                id={name}
                className="block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 py-2 pl-7 pr-12 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                value={value}
                onChange={onChange}
                step="0.01"
                min="0"
            />
            <div className="pointer-events-none absolute inset-y-0 right-0 pr-3 flex items-center">
                <span className="text-gray-500 sm:text-sm" id={`${name}-unit`}>{unit}</span>
            </div>
        </div>
    </div>
);


const StatCard: React.FC<{ title: string; value: string; isTotal?: boolean }> = ({ title, value, isTotal = false }) => (
    <div className={`p-6 rounded-lg shadow-md ${isTotal ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-800'}`}>
        <h3 className={`text-sm font-medium uppercase tracking-wider ${isTotal ? 'text-blue-200' : 'text-gray-500 dark:text-gray-400'}`}>{title}</h3>
        <p className={`mt-1 text-3xl font-semibold ${isTotal ? 'text-white' : 'text-gray-900 dark:text-white'}`}>{value}</p>
    </div>
);


export const Costing: React.FC<CostingProps> = ({ unitCosts, setUnitCosts, estimate, fileName, materials, settings }) => {
    const [aiSuggestions, setAiSuggestions] = useState<string | null>(null);
    const [isAiLoading, setIsAiLoading] = useState(false);
    
    const handleCostChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setUnitCosts({
            ...unitCosts,
            [name]: Number(value),
        });
    };
    
    const handleExport = () => {
        exportCostingToPdf(estimate, unitCosts, fileName);
    };

    const handleGetSuggestions = async () => {
        setIsAiLoading(true);
        setAiSuggestions(null);
        try {
            const suggestions = await getCostSavingSuggestions(materials, estimate);
            setAiSuggestions(suggestions);
        } catch (error: any) {
            setAiSuggestions(`Error fetching suggestions: ${error.message}`);
        } finally {
            setIsAiLoading(false);
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Cost Estimation</h2>
                    <p className="text-gray-600 dark:text-gray-400">
                        Enter unit costs to generate a cost estimate based on material volumes.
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
            
             {settings.enableCostSavingSuggestions && (
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <div className="flex justify-between items-center">
                        <div>
                            <h3 className="text-lg font-semibold text-gray-800 dark:text-white">AI Cost-Saving Suggestions</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Let the AI analyze your takeoff for potential cost optimizations.</p>
                        </div>
                        <button
                            onClick={handleGetSuggestions}
                            disabled={isAiLoading}
                            className="px-4 py-2 font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-blue-400"
                        >
                            {isAiLoading ? 'Analyzing...' : 'Get AI Suggestions'}
                        </button>
                    </div>
                    {isAiLoading && <div className="mt-4 text-center">Loading...</div>}
                    {aiSuggestions && (
                        <div className="mt-4 p-4 bg-gray-100 dark:bg-gray-900/50 rounded-md prose dark:prose-invert max-w-none">
                            <h4 className="font-semibold">Suggestions:</h4>
                            <p style={{ whiteSpace: 'pre-wrap' }}>{aiSuggestions}</p>
                        </div>
                    )}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Total Material Cost" value={formatCurrency(estimate.totalMaterialCost)} />
                <StatCard title="Total Labor Cost" value={formatCurrency(estimate.totalLaborCost)} />
                <StatCard title="Grand Total Estimate" value={formatCurrency(estimate.totalCost)} isTotal={true} />
            </div>

            <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-6">
                <h3 className="text-xl font-semibold mb-6">Unit Costs</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <CostInput label="Excavation" name="excavationPerCY" value={unitCosts.excavationPerCY} onChange={handleCostChange} unit="per CY" />
                    <CostInput label="Bedding" name="beddingPerCY" value={unitCosts.beddingPerCY} onChange={handleCostChange} unit="per CY" />
                    <CostInput label="Backfill" name="backfillPerCY" value={unitCosts.backfillPerCY} onChange={handleCostChange} unit="per CY" />
                    <CostInput label="Spoil Disposal" name="spoilDisposalPerCY" value={unitCosts.spoilDisposalPerCY} onChange={handleCostChange} unit="per CY" />
                    <CostInput label="Pipe Labor" name="pipeLaborPerLF" value={unitCosts.pipeLaborPerLF} onChange={handleCostChange} unit="per LF" />
                </div>
            </div>
            
             <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
                <h3 className="text-xl font-semibold p-6">Cost Breakdown</h3>
                <div className="overflow-x-auto">
                     <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                             <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Cost Item</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Cost</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {Object.entries(estimate.costBreakdown).map(([key, value]: [string, number]) => (
                                <tr key={key}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white capitalize">{key.replace(/([A-Z])/g, ' $1')}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{formatCurrency(value)}</td>
                                </tr>
                            ))}
                         </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};