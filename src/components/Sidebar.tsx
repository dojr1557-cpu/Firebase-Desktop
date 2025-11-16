

import React, { useState } from 'react';
import type { View, ProjectSettings } from '../types';

interface SidebarProps {
    activeView: View;
    setActiveView: (view: View, filter?: string | null) => void;
    hasData: boolean;
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    settings: ProjectSettings;
    activeFilter: string | null;
}

const NavItem: React.FC<{
    view: View;
    label: string;
    icon: React.ReactElement;
    activeView: View;
    setActiveView: (view: View, filter?: string | null) => void;
    disabled?: boolean;
}> = ({ view, label, icon, activeView, setActiveView, disabled = false }) => {
    const isActive = activeView === view;
    const baseClasses = "flex items-center p-3 my-1 rounded-lg transition-colors w-full text-left";
    const activeClasses = "bg-blue-600 text-white";
    const inactiveClasses = "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700";
    const disabledClasses = "text-gray-400 dark:text-gray-500 cursor-not-allowed";

    return (
        <li>
            <button
                onClick={() => !disabled && setActiveView(view, null)}
                className={`${baseClasses} ${disabled ? disabledClasses : (isActive ? activeClasses : inactiveClasses)}`}
                disabled={disabled}
                aria-current={isActive ? 'page' : undefined}
            >
                {icon}
                <span className="ml-3 font-medium">{label}</span>
            </button>
        </li>
    );
};

const CollapsibleNavItem: React.FC<{
    label: string;
    icon: React.ReactElement;
    view: 'table' | 'structures';
    activeView: View;
    activeFilter: string | null;
    setActiveView: (view: View, filter?: string | null) => void;
    settings: ProjectSettings;
    disabled?: boolean;
}> = ({ label, icon, view, activeView, activeFilter, setActiveView, settings, disabled }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(true);
    const isActive = activeView === view;

    const baseClasses = "flex items-center p-3 my-1 rounded-lg transition-colors w-full text-left";
    const activeClasses = "bg-blue-600 text-white";
    const inactiveClasses = "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700";
    const disabledClasses = "text-gray-400 dark:text-gray-500 cursor-not-allowed";
    
    return (
        <li>
            <button
                onClick={() => !disabled && setIsMenuOpen(!isMenuOpen)}
                className={`${baseClasses} ${disabled ? disabledClasses : (isActive ? activeClasses : inactiveClasses)}`}
                disabled={disabled}
            >
                {icon}
                <span className="ml-3 font-medium flex-1">{label}</span>
                 <svg className={`w-5 h-5 transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
            {isMenuOpen && !disabled && (
                <ul className="pl-6 border-l-2 border-gray-200 dark:border-gray-700 ml-4">
                    <SubNavItem label="All" isActive={isActive && activeFilter === null} onClick={() => setActiveView(view, null)} />
                    {settings.serviceTypes.map(st => (
                         <SubNavItem key={st.id} label={st.name} color={st.color} isActive={isActive && activeFilter === st.name} onClick={() => setActiveView(view, st.name)} isSanitary={st.name === 'Sanitary Sewer'} />
                    ))}
                </ul>
            )}
        </li>
    )
};

const SubNavItem: React.FC<{ label: string; color?: string; isActive: boolean; onClick: () => void; isSanitary?: boolean; }> = ({ label, color, isActive, onClick, isSanitary = false }) => {
     const activeClasses = "text-blue-600 dark:text-blue-400 font-semibold";
     const inactiveClasses = "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200";
     
     const sanitaryStyle = isSanitary ? {
        backgroundImage: `repeating-linear-gradient(45deg, ${color}, ${color} 4px, #ffffff 4px, #ffffff 8px)`,
     } : {
        backgroundColor: color
     };

    return (
         <li>
            <button onClick={onClick} className={`flex items-center p-2 my-1 rounded-md w-full text-left transition-colors ${isActive ? activeClasses : inactiveClasses}`}>
                {color && <span className="w-3 h-3 rounded-full mr-3" style={sanitaryStyle}></span>}
                <span>{label}</span>
            </button>
        </li>
    )
}

export const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView, hasData, isOpen, setIsOpen, settings, activeFilter }) => {
    const iconClass = "w-6 h-6";

    const AnalysisIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>;
    const TableIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>;
    const StructuresIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>;
    const EnvironmentalIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
    const BoxCulvertIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-14L4 7v10l8 4m0-14L4 7" /></svg>;
    const BridgeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>;
    const MassExcavationIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20s1.5-2 4-2 4 2 4 2-1.5-2-4-2-4 2-4 2z" /></svg>;
    const RestorationIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2h10a2 2 0 002-2v-1a2 2 0 012-2h1.945M7.707 4.293a1 1 0 010 1.414L5.414 8l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zM16.293 19.707a1 1 0 010-1.414L18.586 16l-2.293-2.293a1 1 0 011.414-1.414l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414 0z" /></svg>;
    const PavingCurbIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12H3a1 1 0 00-1 1v5a1 1 0 001 1h12a1 1 0 001-1v-5a1 1 0 00-1-1z M8 12V7a2 2 0 114 0v5" /></svg>;

    const ValidationIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
    const MaterialsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h3m-3-10h.01M9 17h.01M12 17h.01M15 17h.01M9 14h.01M12 14h.01M15 14h.01M9 11h.01M12 11h.01M15 11h.01M12 21a9 9 0 110-18 9 9 0 010 18z" /></svg>;
    const CostingIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v.01M12 6v-1m0-1V4m0 2.01M12 14v4m-3.172-6.828l-.707.707M17.657 9.343l-.707.707m-12.728 0l.707-.707M6.343 17.657l.707-.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>;
    const SpecificationsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
    const AIIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>;
    const ScenarioIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>;
    const AIExtractorIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>;
    const GuideIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>;
    const SettingsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066 2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
    
    return (
        <>
             {/* Overlay for mobile */}
            <div 
                className={`fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden transition-opacity duration-300 ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
                onClick={() => setIsOpen(false)}
                aria-hidden="true"
            ></div>

            {/* Sidebar */}
            <nav className={`w-64 bg-white dark:bg-gray-800 p-4 shadow-lg transition-transform duration-300 ease-in-out fixed inset-y-0 left-0 z-40 transform md:relative md:z-auto md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col`}>
                 <div className="text-2xl font-bold text-gray-800 dark:text-white mb-8">Menu</div>
                <ul className="flex-grow">
                    <NavItem view="dashboard" label="Dashboard" icon={<AnalysisIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />

                    {settings.takeoffScopes.structures && (
                        <CollapsibleNavItem 
                            label="Structures" 
                            icon={<StructuresIcon />} 
                            view="structures" 
                            activeView={activeView} 
                            activeFilter={activeFilter}
                            setActiveView={setActiveView}
                            settings={settings}
                            disabled={!hasData}
                        />
                    )}

                    {settings.takeoffScopes.utilities && (
                        <CollapsibleNavItem 
                            label="Pipe Runs" 
                            icon={<TableIcon />} 
                            view="table" 
                            activeView={activeView} 
                            activeFilter={activeFilter}
                            setActiveView={setActiveView}
                            settings={settings}
                            disabled={!hasData}
                        />
                    )}

                    {settings.takeoffScopes.environmental && (
                        <NavItem view="environmental" label="Environmental" icon={<EnvironmentalIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    )}

                    {settings.takeoffScopes.boxCulverts && (
                        <NavItem view="box-culverts" label="Box Culverts" icon={<BoxCulvertIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    )}

                     {settings.takeoffScopes.bridges && (
                        <NavItem view="bridges" label="Bridges" icon={<BridgeIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    )}

                     {settings.takeoffScopes.massExcavation && (
                        <NavItem view="mass-excavation" label="Mass Excavation" icon={<MassExcavationIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    )}

                    {settings.takeoffScopes.restoration && (
                        <NavItem view="restoration" label="Restoration" icon={<RestorationIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    )}
                    
                    {settings.takeoffScopes.pavingCurb && (
                        <NavItem view="paving-curb" label="Paving & Curb" icon={<PavingCurbIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    )}

                    <NavItem view="validation" label="Validation" icon={<ValidationIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    <NavItem view="materials" label="Materials Takeoff" icon={<MaterialsIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    <NavItem view="costing" label="Costing" icon={<CostingIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    <NavItem view="specifications" label="Specifications" icon={<SpecificationsIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    <NavItem view="ai-query" label="AI Query" icon={<AIIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    <NavItem view="scenarios" label="AI Scenarios" icon={<ScenarioIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    <NavItem view="drawing-extractor" label="AI Drawing Extractor" icon={<AIExtractorIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                </ul>
                <ul className="mt-auto">
                    <NavItem view="settings" label="Settings" icon={<SettingsIcon />} activeView={activeView} setActiveView={setActiveView} disabled={!hasData} />
                    <NavItem view="guide" label="User Guide" icon={<GuideIcon />} activeView={activeView} setActiveView={setActiveView} />
                </ul>
            </nav>
        </>
    );
};