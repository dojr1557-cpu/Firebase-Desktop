

import React from 'react';
import type { ValidationResult, ValidationIssue } from '../types';
import { ValidationLevel } from '../types';

interface ValidationPanelProps {
    results: ValidationResult[];
}

const levelStyles = {
    [ValidationLevel.Error]: {
        icon: '🚫',
        bg: 'bg-red-100 dark:bg-red-900/50',
        text: 'text-red-800 dark:text-red-200',
        border: 'border-red-500',
    },
    [ValidationLevel.Warning]: {
        icon: '⚠️',
        bg: 'bg-yellow-100 dark:bg-yellow-800/50',
        text: 'text-yellow-800 dark:text-yellow-200',
        border: 'border-yellow-500',
    },
    [ValidationLevel.Suggestion]: {
        icon: '💡',
        bg: 'bg-blue-100 dark:bg-blue-900/50',
        text: 'text-blue-800 dark:text-blue-200',
        border: 'border-blue-500',
    }
};

const IssueCard: React.FC<{ item: string | number; issue: ValidationIssue }> = ({ item, issue }) => {
    const styles = levelStyles[issue.level];
    return (
        <div className={`p-4 rounded-lg flex items-start space-x-4 border-l-4 ${styles.bg} ${styles.border}`}>
            <div className="text-2xl">{styles.icon}</div>
            <div>
                <p className={`font-semibold ${styles.text}`}>Pipe Item: {item} ({issue.level})</p>
                <p className={`text-sm ${styles.text}`}>{issue.message}</p>
            </div>
        </div>
    );
};

export const ValidationPanel: React.FC<ValidationPanelProps> = ({ results }) => {
    const allIssues = results.flatMap(r => r.issues.map(issue => ({ item: r.item, ...issue })));
    
    const errors = allIssues.filter(i => i.level === ValidationLevel.Error);
    const warnings = allIssues.filter(i => i.level === ValidationLevel.Warning);
    const suggestions = allIssues.filter(i => i.level === ValidationLevel.Suggestion);
    
    return (
        <div className="space-y-8">
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div className={`p-4 rounded-lg ${levelStyles[ValidationLevel.Error].bg}`}>
                    <h3 className={`text-2xl font-bold ${levelStyles[ValidationLevel.Error].text}`}>{errors.length}</h3>
                    <p className={`text-sm font-medium ${levelStyles[ValidationLevel.Error].text}`}>Errors</p>
                </div>
                <div className={`p-4 rounded-lg ${levelStyles[ValidationLevel.Warning].bg}`}>
                    <h3 className={`text-2xl font-bold ${levelStyles[ValidationLevel.Warning].text}`}>{warnings.length}</h3>
                    <p className={`text-sm font-medium ${levelStyles[ValidationLevel.Warning].text}`}>Warnings</p>
                </div>
                <div className={`p-4 rounded-lg ${levelStyles[ValidationLevel.Suggestion].bg}`}>
                    <h3 className={`text-2xl font-bold ${levelStyles[ValidationLevel.Suggestion].text}`}>{suggestions.length}</h3>
                    <p className={`text-sm font-medium ${levelStyles[ValidationLevel.Suggestion].text}`}>Suggestions</p>
                </div>
            </div>

            {allIssues.length === 0 ? (
                <div className="text-center p-8 bg-green-100 dark:bg-green-900/50 rounded-lg">
                    <p className="text-2xl">✅</p>
                    <p className="font-semibold text-green-800 dark:text-green-200">All pipe runs passed validation!</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {allIssues.map((issue, index) => (
                         <IssueCard key={index} item={issue.item} issue={issue} />
                    ))}
                </div>
            )}
        </div>
    );
};