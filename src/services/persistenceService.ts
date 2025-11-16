
import type { PipeRun, UnitCosts, View, ProjectSettings, ProjectInfo, Structure, SwpppItem, PavingCurbItem, BoxCulvert, RestorationItem, Bridge, MassExcavationData } from '../types';

interface AppState {
    pipeRuns: PipeRun[];
    structures: Structure[];
    swpppItems: SwpppItem[];
    pavingCurbItems: PavingCurbItem[];
    boxCulverts: BoxCulvert[];
    bridges: Bridge[];
    restorationItems: RestorationItem[];
    massExcavationData: MassExcavationData | null;
    projectInfo: ProjectInfo | null;
    isProjectSetup: boolean;
    unitCosts: UnitCosts;
    activeView: View;
    projectSettings: ProjectSettings;
    activeFilter: string | null;
}

const RECENT_PROJECTS_KEY = 'recentProjects';
const MAX_RECENT_PROJECTS = 5;

const getProjectStorageKey = (projectId: string): string => `projectState_${projectId}`;

export const saveState = (projectId: string, state: AppState): void => {
    try {
        const serializedState = JSON.stringify(state);
        localStorage.setItem(getProjectStorageKey(projectId), serializedState);
        updateRecentProjects(projectId, state.projectInfo?.title || 'Untitled Project');
    } catch (error) {
        console.error("Could not save project state:", error);
    }
};

export const loadState = (projectId: string): AppState | undefined => {
    try {
        const serializedState = localStorage.getItem(getProjectStorageKey(projectId));
        if (serializedState === null) {
            return undefined;
        }
        return JSON.parse(serializedState);
    } catch (error) {
        console.error("Could not load project state:", error);
        return undefined;
    }
};

export const deleteProject = (projectId: string): void => {
    try {
        localStorage.removeItem(getProjectStorageKey(projectId));
        const recentProjects = getRecentProjects().filter(p => p.id !== projectId);
        localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(recentProjects));
    } catch (error) {
        console.error("Could not delete project state:", error);
    }
}

export const clearState = (): void => {
    // This function can be re-evaluated. Maybe it should clear all projects?
    // For now, it's a no-op as we need a project-specific context.
    console.warn("clearState called without a projectId. This is a no-op in multi-project setup.");
};

export const getRecentProjects = (): { id: string; name: string; lastAccessed: number }[] => {
    try {
        const recent = localStorage.getItem(RECENT_PROJECTS_KEY);
        return recent ? JSON.parse(recent) : [];
    } catch (error) {
        console.error("Could not retrieve recent projects:", error);
        return [];
    }
};

const updateRecentProjects = (id: string, name: string): void => {
    try {
        let recent = getRecentProjects();
        const now = Date.now();
        const existingIndex = recent.findIndex(p => p.id === id);

        if (existingIndex > -1) {
            recent[existingIndex].lastAccessed = now;
            recent[existingIndex].name = name; // Update name in case it changed
        } else {
            recent.unshift({ id, name, lastAccessed: now });
        }

        recent.sort((a, b) => b.lastAccessed - a.lastAccessed);

        if (recent.length > MAX_RECENT_PROJECTS) {
            recent = recent.slice(0, MAX_RECENT_PROJECTS);
        }

        localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(recent));
    } catch (error) {
        console.error("Could not update recent projects list:", error);
    }
};

export const resetApplication = (): void => {
    try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith('projectState_') || key === RECENT_PROJECTS_KEY)) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));
        console.log("All project data cleared.");
    } catch (error) {
        console.error("Error clearing all projects:", error);
    }
};
