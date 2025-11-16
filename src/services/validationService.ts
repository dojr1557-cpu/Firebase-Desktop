import type { PipeRun, ValidationResult, ValidationIssue } from '../types';
import { ValidationLevel } from '../types';

// trench_depth_avg = ((tc1 - inv1) + (tc2 - inv2)) / 2
const calculateAverageDepth = (pipe: PipeRun): number => {
    if (pipe.tc1 == null || pipe.inv1 == null || pipe.tc2 == null || pipe.inv2 == null) {
        return 0;
    }
    const depth1 = Number(pipe.tc1) - Number(pipe.inv1);
    const depth2 = Number(pipe.tc2) - Number(pipe.inv2);

    if (isNaN(depth1) || isNaN(depth2) || depth1 < 0 || depth2 < 0) return 0;

    return (depth1 + depth2) / 2;
};

export const validatePipeRun = (pipe: PipeRun): ValidationResult => {
    const issues: ValidationIssue[] = [];
    const { od = 0, bedding_below: bedding = 0.5, cover_over: cover = 3 } = pipe;
    
    // Add calculated depth to pipe object for use in other services/components
    pipe.trench_depth_avg = calculateAverageDepth(pipe);
    const depth = pipe.trench_depth_avg;

    // ERRORS
    if (depth < (od + bedding + cover)) {
        issues.push({ level: ValidationLevel.Error, message: "Depth is insufficient for pipe OD, bedding, and minimum cover." });
    }
    if (!pipe.type || !pipe.size || !pipe.length) {
         issues.push({ level: ValidationLevel.Error, message: "Pipe Type, Size, and Length are required fields." });
    }

    // WARNINGS
    if (pipe.length <= 0) {
        issues.push({ level: ValidationLevel.Warning, message: "Pipe length should be greater than zero." });
    }

    // SUGGESTIONS
    if (depth > 10.0 && (!pipe.trenchProtection || pipe.trenchProtection === 'none')) {
        issues.push({ level: ValidationLevel.Suggestion, message: "Depth > 10.0'. An engineered protective system is required." });
    } else if (depth > 5.0 && (!pipe.trenchProtection || pipe.trenchProtection === 'none')) {
        issues.push({ level: ValidationLevel.Suggestion, message: "Depth > 5.0'. An OSHA protective system (e.g., trench box, sloping) is required." });
    }

    return {
        item: pipe.item,
        valid: issues.filter(i => i.level === ValidationLevel.Error).length === 0,
        issues: issues,
    };
};

export const validateAllPipes = (pipeRuns: PipeRun[]): ValidationResult[] => {
    return pipeRuns.map(validatePipeRun);
};