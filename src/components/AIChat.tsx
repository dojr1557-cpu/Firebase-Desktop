
import React, { useState } from 'react';

interface AIChatProps {
    onQuery: (query: string) => void;
    response: string;
    isLoading: boolean;
}

export const AIChat: React.FC<AIChatProps> = ({ onQuery, response, isLoading }) => {
    const [query, setQuery] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (query.trim() && !isLoading) {
            onQuery(query);
            setQuery('');
        }
    };

    const suggestedQueries = [
        "How much #8 stone do I need?",
        "What's the deepest pipe?",
        "Show all RCP pipes",
        "Which pipes need trench boxes?",
    ];

    const handleSuggestedQuery = (suggested: string) => {
        onQuery(suggested);
    };

    return (
        <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-6 max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">Ask AI about your project</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">Use natural language to query the pipe data you've uploaded. The AI will analyze the data to answer your questions.</p>
            
            <div className="mb-4">
                <p className="text-sm font-semibold mb-2">Suggestions:</p>
                <div className="flex flex-wrap gap-2">
                    {suggestedQueries.map(q => (
                        <button key={q} onClick={() => handleSuggestedQuery(q)} disabled={isLoading} className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 rounded-full hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors">
                            {q}
                        </button>
                    ))}
                </div>
            </div>

            <form onSubmit={handleSubmit} className="flex gap-4 mb-6">
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="e.g., What's the total excavation volume?"
                    className="flex-grow p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    disabled={isLoading}
                />
                <button type="submit" disabled={isLoading} className="px-6 py-3 font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-blue-400 dark:disabled:bg-blue-800 disabled:cursor-not-allowed transition-colors">
                    {isLoading ? 'Thinking...' : 'Ask'}
                </button>
            </form>

            {response && (
                 <div className="prose dark:prose-invert max-w-none p-4 bg-gray-100 dark:bg-gray-900/50 rounded-md">
                    <p className="font-semibold text-gray-800 dark:text-white">AI Response:</p>
                    <p>{response}</p>
                </div>
            )}
        </div>
    );
};
