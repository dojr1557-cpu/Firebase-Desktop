import React, { useState } from 'react';
import type { Analysis, MaterialTakeoffResult, CostEstimate } from '../types';

interface AIScenariosProps {
    onGenerateScenario: (query: string) => void;
    onAcceptScenario: () => void;
    isLoading: boolean;
    error: Error | null;
    currentAnalysis: Analysis;
    currentMaterials: MaterialTakeoffResult;
    currentCostEstimate: CostEstimate;
    scenarioAnalysis: Analysis | null;
    scenarioMaterials: MaterialTakeoffResult | null;
    scenarioCostEstimate: CostEstimate | null;
}

const formatCurrency = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
const formatNumber = (value: number) => value.toFixed(2);

const ComparisonCard: React.FC<{
    title: string;
    currentValue: number;
    scenarioValue: number;
    formatter: (value: number) => string;
}> = ({ title, currentValue, scenarioValue, formatter }) => {
    const diff = scenarioValue - currentValue;
    const percentChange = currentValue !== 0 ? (diff / currentValue) * 100 : (diff > 0 ? Infinity : -Infinity);
    
    let diffColor = 'text-gray-500 dark:text-gray-400';
    let diffString = `(No change)`;
    let icon = '–';

    if (diff > 0.005) { // Threshold to avoid floating point noise
        diffColor = 'text-red-500';
        icon = '▲';
        diffString = `(+${formatter(diff).replace('$', '')}, ${percentChange.toFixed(1)}%)`;
    } else if (diff < -0.005) {
        diffColor = 'text-green-500';
        icon = '▼';
        diffString = `(${formatter(diff).replace('$', '')}, ${percentChange.toFixed(1)}%)`;
    }

    return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md flex flex-col justify-between">
            <div>
                <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{title}</h4>
                <div className="mt-2 grid grid-cols-2 gap-4 text-center">
                    <div>
                        <p className="text-xs text-gray-400">Current</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">{formatter(currentValue)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-400">Scenario</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">{formatter(scenarioValue)}</p>
                    </div>
                </div>
            </div>
            <p className={`text-sm font-medium text-center mt-3 pt-2 border-t border-gray-200 dark:border-gray-700 ${diffColor}`}>
                {icon} {diffString}
            </p>
        </div>
    );
};


export const AIScenarios: React.FC<AIScenariosProps> = ({ 
    onGenerateScenario, onAcceptScenario, isLoading, error, 
    currentMaterials, currentCostEstimate,
    scenarioAnalysis, scenarioMaterials, scenarioCostEstimate 
}) => {
    const [query, setQuery] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (query.trim() && !isLoading) {
            onGenerateScenario(query);
        }
    };

    const suggestedQueries = [
        "Change all RCP pipes to PVC",
        "Upgrade bedding to 12 inches for all pipes",
        "Double the workspace for pipes deeper than 8ft",
        "Use DIP material for all pipes larger than 24 inches",
    ];
    
    return (
        <div className="space-y-8 max-w-7xl mx-auto">
            <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-6">
                <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-white">AI What-If Scenarios</h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6">Ask the AI to modify the project and see the impact on cost and materials. The AI will generate a new version of the project for comparison.</p>
                
                <div className="mb-4">
                    <p className="text-sm font-semibold mb-2">Suggestions:</p>
                    <div className="flex flex-wrap gap-2">
                        {suggestedQueries.map(q => (
                            <button key={q} onClick={() => { setQuery(q); onGenerateScenario(q); }} disabled={isLoading} className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 rounded-full hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors">
                                {q}
                            </button>
                        ))}
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4">
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="e.g., Change all RCP to PVC"
                        className="flex-grow p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        disabled={isLoading}
                    />
                    <button type="submit" disabled={isLoading} className="px-6 py-3 font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-blue-400 dark:disabled:bg-blue-800 disabled:cursor-not-allowed transition-colors">
                        {isLoading ? 'Generating...' : 'Generate Scenario'}
                    </button>
                </form>
                {error && <p className="text-red-500 mt-4">{error.message}</p>}
            </div>

            {isLoading && (
                <div className="text-center p-8">
                    <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
                    <p className="mt-4 font-semibold">AI is analyzing your request and recalculating the project...</p>
                </div>
            )}

            {scenarioAnalysis && scenarioMaterials && scenarioCostEstimate && (
                <div className="space-y-6 animate-fade-in">
                    <div className="flex justify-between items-center">
                        <h3 className="text-xl font-bold">Scenario Comparison</h3>
                        <button onClick={onAcceptScenario} className="px-6 py-3 font-semibold text-white bg-green-600 rounded-md hover:bg-green-700 transition-colors">
                            Accept This Scenario
                        </button>
                    </div>
                    
                    <div>
                        <h4 className="text-lg font-semibold mb-3">Cost Impact</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                             <ComparisonCard title="Total Cost" currentValue={currentCostEstimate.totalCost} scenarioValue={scenarioCostEstimate.totalCost} formatter={formatCurrency} />
                             <ComparisonCard title="Material Cost" currentValue={currentCostEstimate.totalMaterialCost} scenarioValue={scenarioCostEstimate.totalMaterialCost} formatter={formatCurrency} />
                             <ComparisonCard title="Labor Cost" currentValue={currentCostEstimate.totalLaborCost} scenarioValue={scenarioCostEstimate.totalLaborCost} formatter={formatCurrency} />
                        </div>
                    </div>
                     <div>
                        <h4 className="text-lg font-semibold mb-3">Material Volume Impact (CY)</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <ComparisonCard title="Excavation" currentValue={currentMaterials.pipeTotal.excavation + currentMaterials.structureTotal.excavation} scenarioValue={scenarioMaterials.pipeTotal.excavation + scenarioMaterials.structureTotal.excavation} formatter={formatNumber} />
                            <ComparisonCard title="Bedding" currentValue={currentMaterials.pipeTotal.bedding + currentMaterials.structureTotal.bedding} scenarioValue={scenarioMaterials.pipeTotal.bedding + scenarioMaterials.structureTotal.bedding} formatter={formatNumber} />
                            <ComparisonCard title="Backfill" currentValue={currentMaterials.pipeTotal.backfill + currentMaterials.pipeTotal.premiumBackfill + currentMaterials.structureTotal.backfill} scenarioValue={scenarioMaterials.pipeTotal.backfill + scenarioMaterials.pipeTotal.premiumBackfill + scenarioMaterials.structureTotal.backfill} formatter={formatNumber} />
                            <ComparisonCard title="Spoils" currentValue={currentMaterials.pipeTotal.spoils + currentMaterials.structureTotal.spoils} scenarioValue={scenarioMaterials.pipeTotal.spoils + scenarioMaterials.structureTotal.spoils} formatter={formatNumber} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
