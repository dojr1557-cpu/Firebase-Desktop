

import React from 'react';
import type { ProjectInfo, ProjectSettings } from '../types';

interface ProjectSummaryDashboardProps {
    projectInfo: ProjectInfo | null;
    settings: ProjectSettings;
    onStartTakeoff: () => void;
}

const InfoCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">{title}</h3>
        <div className="space-y-2 text-gray-600 dark:text-gray-300">
            {children}
        </div>
    </div>
);

const InfoItem: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
    <div className="flex justify-between">
        <span className="font-medium text-gray-700 dark:text-gray-300">{label}:</span>
        <span className="text-right">{value}</span>
    </div>
);

export const ProjectSummaryDashboard: React.FC<ProjectSummaryDashboardProps> = ({ projectInfo, settings, onStartTakeoff }) => {
    const { takeoffScopes, aggregates, serviceTypes } = settings;

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-xl">
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-4">
                    Welcome to {projectInfo?.title || 'Your Project'}
                </h2>
                <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
                    Your project is set up. Review the settings below, or begin your takeoff.
                </p>
                <div className="flex justify-center">
                    <button
                        onClick={onStartTakeoff}
                        className="px-8 py-4 text-lg font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-900 transition-transform transform hover:scale-105"
                    >
                        Start Takeoff
                    </button>
                </div>
                <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                    You can change these settings anytime in the <strong>Settings</strong> tab.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <InfoCard title="Project Details">
                    <InfoItem label="Project Title" value={projectInfo?.title} />
                    <InfoItem label="Project Number" value={projectInfo?.number || 'N/A'} />
                    <InfoItem label="Estimator" value={projectInfo?.estimator || 'N/A'} />
                    <InfoItem label="Job State" value={projectInfo?.state} />
                    <InfoItem label="Engineer's Estimate" value={projectInfo?.engineersEstimate ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(projectInfo.engineersEstimate) : 'N/A'} />
                    <InfoItem label="Completion Date" value={projectInfo?.completionDate || 'N/A'} />
                    <div className="flex justify-between pt-2 border-t mt-2 dark:border-gray-600">
                        <span className="font-medium text-gray-700 dark:text-gray-300">Address:</span>
                        <span className="text-right whitespace-pre-wrap">{projectInfo?.address || 'N/A'}</span>
                    </div>
                </InfoCard>

                <InfoCard title="Takeoff Scopes">
                    <ul className="list-disc pl-5 space-y-1">
                        {Object.entries(takeoffScopes)
                            .filter(([, enabled]) => enabled)
                            .map(([scope]) => (
                                <li key={scope}>{scope.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</li>
                            ))}
                    </ul>
                </InfoCard>

                <InfoCard title="Service Types">
                     {serviceTypes.length > 0 ? (
                        <ul className="space-y-2">
                        {serviceTypes.map(st => (
                            <li key={st.id} className="flex items-center">
                                <span className="w-4 h-4 rounded-full mr-3 border border-gray-300 dark:border-gray-600" style={{ backgroundColor: st.color }}></span>
                                <span>{st.name}</span>
                            </li>
                        ))}
                    </ul>
                     ) : (
                        <p>No service types configured.</p>
                     )}
                </InfoCard>
                
                <InfoCard title="Aggregate Materials">
                     {aggregates.length > 0 ? (
                        <ul className="list-disc pl-5 space-y-1">
                            {aggregates.map(agg => (
                                <li key={agg.id}>{agg.name}</li>
                            ))}
                        </ul>
                     ) : (
                         <p>No aggregate materials configured.</p>
                     )}
                </InfoCard>
            </div>
        </div>
    );
};