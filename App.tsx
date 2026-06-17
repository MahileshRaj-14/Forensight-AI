import React, { useState, useEffect } from 'react';
import { Shield, LayoutDashboard, Menu, Sun, Moon, Inbox, Settings, Radio } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { EmailStream } from './components/Analyzer';
import { MonitoringSettings } from './components/MonitoringSettings';
import { EmailAnalysis, ViewState } from './types';
import { fetchHistory } from './services/apiService';
import { supabase } from './services/supabaseClient';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewState>('DASHBOARD');
  const [analyses, setAnalyses] = useState<EmailAnalysis[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLive, setIsLive] = useState(false);

  // Theme State
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Sync theme with HTML class
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Fetch History on Mount
  useEffect(() => {
    fetchHistory().then(data => {
      if (data && data.length > 0) {
        setAnalyses(data);
      }
    });
  }, []);

  // Supabase Realtime — live updates when IMAP worker inserts new analysis
  useEffect(() => {
    const channel = supabase
      .channel('realtime-analysis')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'analysis_results' },
        async () => {
          const updated = await fetchHistory();
          setAnalyses(updated);
        }
      )
      .subscribe((status) => {
        setIsLive(status === 'SUBSCRIBED');
      });

    return () => { supabase.removeChannel(channel); };
  }, []);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleNewAnalysis = (analysis: EmailAnalysis) => {
    setAnalyses(prev => {
      // Deduplicate: skip if an item with the same id already exists
      if (prev.some(a => a.id === analysis.id)) return prev;
      return [analysis, ...prev];
    });
  };

  const handleReplaceHistory = (newHistory: EmailAnalysis[]) => {
    setAnalyses(newHistory);
  };

  const navItems = [
    { id: 'DASHBOARD' as ViewState, label: 'Dashboard', Icon: LayoutDashboard },
    { id: 'STREAM' as ViewState, label: 'Email Stream', Icon: Inbox },
    { id: 'MONITORING' as ViewState, label: 'Monitoring', Icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-200 flex overflow-hidden transition-colors duration-300">

      {/* Sidebar */}
      <aside className={`${isSidebarOpen ? 'w-64' : 'w-16'} transition-all duration-300 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col z-20`}>
        <div className="h-16 flex items-center justify-center border-b border-slate-200 dark:border-slate-800">
          {isSidebarOpen ? (
            <div className="flex items-center gap-2 font-bold text-lg text-cyan-600 dark:text-cyan-400 tracking-tight">
              <Shield className="w-6 h-6" /> ForenSight AI
            </div>
          ) : (
            <Shield className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
          )}
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setCurrentView(id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${currentView === id
                ? 'bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                : 'hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-400'
                }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {isSidebarOpen && <span>{label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <div className={`flex items-center gap-3 ${!isSidebarOpen && 'justify-center'}`}>
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300">AI</div>
            {isSidebarOpen && (
              <div className="flex flex-col">
                <span className="text-sm font-medium">Forensic Agent</span>
                <span className="text-xs text-green-600 dark:text-green-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-600 dark:bg-green-500"></span> Online
                </span>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Header */}
        <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center justify-between px-6 z-10 transition-colors">
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            {/* Supabase Realtime Live Indicator */}
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${isLive
              ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
              : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800'
              }`}>
              <Radio className={`w-3 h-3 ${isLive ? 'animate-pulse' : ''}`} />
              {isLive ? 'Live' : 'Connecting...'}
            </div>

            <div className="px-3 py-1 bg-slate-100 dark:bg-slate-900 rounded-full border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-mono">
              System: ACTIVE
            </div>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors"
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* View Area */}
        <div className="flex-1 overflow-auto p-6 relative">
          {currentView === 'DASHBOARD' && (
            <Dashboard analyses={analyses} onNavigate={() => setCurrentView('STREAM')} />
          )}
          {currentView === 'STREAM' && (
            <EmailStream onAnalysisComplete={handleNewAnalysis} onReplaceHistory={handleReplaceHistory} history={analyses} />
          )}
          {currentView === 'MONITORING' && (
            <MonitoringSettings />
          )}
        </div>

        {/* Background Grid */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-5"
          style={{
            backgroundImage: `linear-gradient(${theme === 'dark' ? '#1e293b' : '#000'} 1px, transparent 1px), linear-gradient(90deg, ${theme === 'dark' ? '#1e293b' : '#000'} 1px, transparent 1px)`,
            backgroundSize: '40px 40px'
          }}>
        </div>
      </main>
    </div>
  );
}