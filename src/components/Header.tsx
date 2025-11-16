
import React from 'react';
import type { ProjectInfo } from '../types';

interface HeaderProps {
    projectInfo: ProjectInfo | null;
    onExport: () => void;
    onClearProject: () => void;
    onExitProject: () => void; // Added prop
    hasData: boolean;
    onToggleSidebar: () => void;
    onOpenTakeoffWindow: () => void;
}

export const Header: React.FC<HeaderProps> = ({ projectInfo, onExport, onClearProject, onExitProject, hasData, onToggleSidebar, onOpenTakeoffWindow }) => {
    return (
        <header className="bg-white dark:bg-gray-800 shadow-md z-20">
            <div className="w-full px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center">
                        <button onClick={onToggleSidebar} className="lg:hidden mr-4 p-2 rounded-md text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                             <svg className="h-6 w-6" stroke="currentColor" fill="none" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path></svg>
                        </button>
                        <div className="flex-shrink-0">
                            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{projectInfo?.title || 'Dashboard'}</h1>
                            {projectInfo?.address && <p className="text-sm text-gray-500 dark:text-gray-400">{projectInfo.address}</p>}
                        </div>
                    </div>
                    <div className="flex items-center space-x-2">
                        {hasData && (
                            <button onClick={onExport} className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
                                Export to Excel
                            </button>
                        )}
                        <button onClick={onOpenTakeoffWindow} className="hidden sm:inline-block px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700">
                            Drawing Takeoff
                        </button>
                        <button onClick={onClearProject} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700">
                            Delete Project
                        </button>
                         <button onClick={onExitProject} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">
                            Exit Project
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
};
