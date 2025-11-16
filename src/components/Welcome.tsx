
import React from 'react';

interface WelcomeProps {
    onStartTakeoff: () => void;
}

export const Welcome: React.FC<WelcomeProps> = ({ onStartTakeoff }) => {
    return (
        <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-4">Project Ready</h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
                Your project is set up and ready for data. Click the button below to begin your takeoff.
            </p>
            <div className="flex justify-center">
                <button
                    onClick={onStartTakeoff}
                    className="px-8 py-4 text-lg font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-900 transition-transform transform hover:scale-105"
                >
                    Start Takeoff
                </button>
            </div>
             <div className="mt-8 text-sm text-gray-500 dark:text-gray-400">
                <p>Use the sidebar to access analysis, costing, and other tools once your data is entered.</p>
            </div>
        </div>
    );
};
