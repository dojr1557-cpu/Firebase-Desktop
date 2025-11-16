import React from 'react';
import type { Analysis } from '../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';

interface AnalysisDashboardProps {
    analysis: Analysis;
}

const StatCard: React.FC<{ title: string; value: string | number; children?: React.ReactNode }> = ({ title, value, children }) => (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{title}</h3>
        <p className="mt-1 text-3xl font-semibold text-gray-900 dark:text-white">{value}</p>
        {children}
    </div>
);

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#da8ee7'];

export const AnalysisDashboard: React.FC<AnalysisDashboardProps> = ({ analysis }) => {
    const pieData = Object.entries(analysis.pipeMaterials).map(([name, value]) => ({ name, value }));
    const barData = Object.entries(analysis.lengthByMaterial).map(([name, length]: [string, number]) => ({ name, length: parseFloat(length.toFixed(2)) }));

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <StatCard title="Total Pipes" value={analysis.totalPipes} />
            <StatCard title="Total Length (ft)" value={analysis.totalLength.toFixed(2)} />

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Trench Depth (ft)</h3>
                <div className="mt-2 flex justify-between items-baseline">
                    <div><span className="text-xs">MIN</span> <p className="text-xl font-semibold">{analysis.depthStats.min.toFixed(2)}</p></div>
                    <div><span className="text-xs">AVG</span> <p className="text-2xl font-bold text-blue-500">{analysis.depthStats.avg.toFixed(2)}</p></div>
                    <div><span className="text-xs">MAX</span> <p className="text-xl font-semibold">{analysis.depthStats.max.toFixed(2)}</p></div>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md col-span-1 lg:col-span-1 h-80">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">Pipe Material Distribution</h3>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            nameKey="name"
                            label={({ name, percent }) => `${name} ${percent ? (percent * 100).toFixed(0) : 0}%`}
                        >
                            {pieData.map((_, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip formatter={(value) => `${value} pipes`} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md col-span-1 lg:col-span-2 h-80">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">Total Length by Pipe Material (ft)</h3>
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip cursor={{fill: 'rgba(206, 212, 218, 0.3)'}} />
                        <Legend />
                        <Bar dataKey="length" fill="#8884d8" />
                    </BarChart>
                </ResponsiveContainer>
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md col-span-1 lg:col-span-3">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Deep Excavations (&gt;5ft)</h3>
                 <p className="mt-1 text-3xl font-semibold text-gray-900 dark:text-white">{analysis.deepExcavations.length}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Pipes requiring OSHA protective systems (e.g., trench boxes).</p>
            </div>
        </div>
    );
};