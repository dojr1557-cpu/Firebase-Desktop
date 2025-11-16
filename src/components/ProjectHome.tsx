
import React, { useState, useEffect } from 'react';
import { getRecentProjects, deleteProject, resetApplication } from '../services/persistenceService';

interface ProjectHomeProps {
    onSelectProject: (projectId: string) => void;
    onNewProject: () => void;
}

interface RecentProject {
    id: string;
    name: string;
    lastAccessed: number;
}

export const ProjectHome: React.FC<ProjectHomeProps> = ({ onSelectProject, onNewProject }) => {
    const [recentProjects, setRecentProjects] = useState<RecentProject[]>([]);

    useEffect(() => {
        setRecentProjects(getRecentProjects());
    }, []);

    const handleDelete = (e: React.MouseEvent, projectId: string) => {
        e.stopPropagation();
        if (window.confirm("Are you sure you want to delete this project? This action cannot be undone.")) {
            deleteProject(projectId);
            setRecentProjects(getRecentProjects());
        }
    };

    const handleReset = () => {
        if (window.confirm("Are you sure you want to reset the application? This will delete all projects and data.")) {
            resetApplication();
            setRecentProjects(getRecentProjects());
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
            <div className="max-w-4xl w-full mx-auto p-8">
                <div className="bg-white dark:bg-gray-800 shadow-2xl rounded-lg p-10">
                    <div className="text-center">
                        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white mb-4">Pipe Bedding Takeoff AI</h1>
                        <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">Your smart assistant for civil construction takeoffs.</p>
                        
                        <div className="mb-10">
                            <button
                                onClick={onNewProject}
                                className="w-full max-w-xs mx-auto bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-lg text-xl transition-transform transform hover:scale-105 shadow-lg"
                            >
                                Start New Project
                            </button>
                        </div>
                    </div>

                    {recentProjects.length > 0 && (
                        <div>
                            <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-6 text-center">Or open a recent project</h2>
                            <div className="space-y-4">
                                {recentProjects.map((project) => (
                                    <div
                                        key={project.id}
                                        onClick={() => onSelectProject(project.id)}
                                        className="w-full max-w-2xl mx-auto bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 rounded-lg shadow-md p-5 flex items-center justify-between cursor-pointer transition-all"
                                    >
                                        <div>
                                            <p className="font-semibold text-lg text-gray-900 dark:text-white text-left">{project.name}</p>
                                            <p className="text-sm text-gray-500 dark:text-gray-400 text-left">Last accessed: {new Date(project.lastAccessed).toLocaleString()}</p>
                                        </div>
                                        <button
                                            onClick={(e) => handleDelete(e, project.id)}
                                            className="text-gray-400 hover:text-red-500 p-2 rounded-full transition-colors"
                                            title="Delete project"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="mt-10 text-center">
                        <button
                            onClick={handleReset}
                            className="text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-500 transition-colors"
                        >
                            Reset Application
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
