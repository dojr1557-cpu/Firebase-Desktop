import React, { useState, useEffect, useCallback } from 'react';
import { TakeoffWindow } from './components/TakeoffWindow';
import { loadState, saveState } from './services/persistenceService';
import type { PipeRun, PavingCurbItem, RestorationItem, ProjectSettings } from './types';

// This is the root component for the new Takeoff window.
// It manages the state needed for takeoff operations and syncs with the main window.
const TakeoffApp: React.FC = () => {
    const [projectId, setProjectId] = useState<string | null>(null);
    const [_, setPipeRuns] = useState<PipeRun[]>([]);
    const [__, setPavingCurbItems] = useState<PavingCurbItem[]>([]);
    const [___, setRestorationItems] = useState<RestorationItem[]>([]);
    const [settings, setSettings] = useState<ProjectSettings | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const id = params.get('projectId');
        setProjectId(id);
    }, []);

    const reloadState = useCallback(() => {
        if (!projectId) return;
        const loaded = loadState(projectId);
        if (loaded) {
            setPipeRuns(loaded.pipeRuns || []);
            setPavingCurbItems(loaded.pavingCurbItems || []);
            setRestorationItems(loaded.restorationItems || []);
            setSettings(loaded.projectSettings || null);
        }
        setIsLoading(false);
    }, [projectId]);

    useEffect(() => {
        if (projectId) {
            reloadState(); // Initial load
        } else {
            setIsLoading(false);
        }
        
        const handleStorageChange = (event: StorageEvent) => {
            if (projectId && event.key === `pipeBeddingTakeoffState_${projectId}`) {
                reloadState();
            }
        };
        window.addEventListener('storage', handleStorageChange);
        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [projectId, reloadState]);

    const addPipeRun = (newPipe: PipeRun) => {
        if (!projectId) {
            console.error("Cannot add pipe run: project state not found.");
            return;
        }
        const currentState = loadState(projectId);
        if (!currentState) {
            console.error("Cannot add pipe run: project state not found.");
            return;
        };
        const updatedPipeRuns = [...(currentState.pipeRuns || []), newPipe];
        saveState(projectId, { ...currentState, pipeRuns: updatedPipeRuns });
        setPipeRuns(updatedPipeRuns);
    };

    const addPavingCurbItem = (newItem: PavingCurbItem) => {
        if (!projectId) {
            console.error("Cannot add paving/curb item: project state not found.");
            return;
        }
        const currentState = loadState(projectId);
        if (!currentState) {
            console.error("Cannot add paving/curb item: project state not found.");
            return;
        }
        const updatedItems = [...(currentState.pavingCurbItems || []), newItem];
        saveState(projectId, { ...currentState, pavingCurbItems: updatedItems });
        setPavingCurbItems(updatedItems);
    };

    const addRestorationItem = (newItem: RestorationItem) => {
        if (!projectId) {
            console.error("Cannot add restoration item: project state not found.");
            return;
        }
        const currentState = loadState(projectId);
        if (!currentState) {
            console.error("Cannot add restoration item: project state not found.");
            return;
        }
        const updatedItems = [...(currentState.restorationItems || []), newItem];
        saveState(projectId, { ...currentState, restorationItems: updatedItems });
        setRestorationItems(updatedItems);
    };


    if (isLoading) {
        return <div className="p-8 text-center text-lg font-semibold dark:text-white">Loading Project Data...</div>;
    }

    if (!projectId) {
        return <div className="p-8 text-center text-lg text-red-500">No Project ID found. Please open this from the main app.</div>;
    }
    
    if (!settings) {
        return <div className="p-8 text-center text-lg text-red-500">Could not load project settings. Please ensure a project is set up in the main window.</div>
    }

    return (
        <TakeoffWindow 
            settings={settings} 
            onAddPipeRun={addPipeRun} 
            onAddPavingCurbItem={addPavingCurbItem}
            onAddRestorationItem={addRestorationItem}
        />
    );
};

export default TakeoffApp;
