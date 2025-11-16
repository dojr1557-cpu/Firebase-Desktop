import React from 'react';

export const SpecificationsView: React.FC = () => {
    return (
        <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-4">DOT Specifications Database</h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
                This feature is currently under development. Soon, this will be a fully integrated database of DOT specifications, complete with linked individual sections and a comprehensive search feature.
            </p>
            <div className="text-4xl">📚</div>
        </div>
    );
};
