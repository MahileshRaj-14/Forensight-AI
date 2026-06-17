import React, { useState, useRef, useEffect } from 'react';
import { AlertCircle, Upload, Play, Loader2, X, Terminal, ChevronDown, ChevronUp, Maximize2, Search } from 'lucide-react';
import { analyzeEmailWithBackend, fetchHistory } from '../services/apiService';
import { parseEmailHeaders, generateId } from '../utils/parser';
import { EmailAnalysis, RiskLevel } from '../types';
import { RiskGauge } from './RiskGauge';

interface EmailStreamProps {
  onAnalysisComplete: (result: EmailAnalysis) => void;
  onReplaceHistory: (history: EmailAnalysis[]) => void;
  history: EmailAnalysis[];
}

// Clean quoted-printable encoding and MIME artifacts from email body text
function decodeEmailBody(raw: string): string {
  if (!raw) return '';
  return raw
    // Decode quoted-printable soft line breaks
    .replace(/=\r?\n/g, '')
    // Decode quoted-printable hex sequences (e.g. =F0 → char)
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => {
      try {
        return String.fromCharCode(parseInt(hex, 16));
      } catch {
        return '';
      }
    })
    // Remove leftover MIME boundary markers
    .replace(/^--[^\n]+$/gm, '')
    // Remove Content-Type / Transfer-Encoding headers that leak through
    .replace(/^Content-Type:.*$/gim, '')
    .replace(/^Content-Transfer-Encoding:.*$/gim, '')
    .replace(/^MIME-Version:.*$/gim, '')
    // Collapse 3+ consecutive blank lines into 2
    .replace(/\n{3,}/g, '\n\n')
    // Remove trailing spaces per line
    .replace(/ +$/gm, '')
    // Normalize list markers ("   -\n\n   item" → "• item")
    .replace(/^\s+-\s*\n+\s+/gm, '• ')
    .trim();
}


export const EmailStream: React.FC<EmailStreamProps> = ({ onAnalysisComplete, onReplaceHistory, history }) => {
  const [inputText, setInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isInputExpanded, setIsInputExpanded] = useState(false);
  const [selectedAnalysis, setSelectedAnalysis] = useState<EmailAnalysis | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bulkFileInputRef = useRef<HTMLInputElement>(null);

  const handleAnalyze = async () => {
    if (!inputText.trim()) return;

    setIsAnalyzing(true);
    try {
      const headers = parseEmailHeaders(inputText);
      const fullAnalysis = await analyzeEmailWithBackend(headers);

      onAnalysisComplete(fullAnalysis);
      setSelectedAnalysis(fullAnalysis); // Auto-open the new result
      setInputText('');
      setIsInputExpanded(false);
    } catch (e) {
      console.error(e);
      alert("Analysis failed. See console.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setInputText(event.target.result as string);
          setIsInputExpanded(true);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleBulkFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsAnalyzing(true);
    try {
      const emailsData = [];

      // Read all files
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const text = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            resolve(event.target?.result as string || '');
          };
          reader.readAsText(file);
        });

        const headers = parseEmailHeaders(text);
        emailsData.push({
          sender: headers.sender,
          recipient: headers.recipient,
          subject: headers.subject,
          body: headers.body,
          raw: text
        });
      }

      // Import the bulk function
      const { analyzeBulkEmailsWithBackend, fetchHistory } = await import('../services/apiService');
      const result = await analyzeBulkEmailsWithBackend(emailsData);

      alert(`Bulk upload complete!\nProcessed: ${result.processed}\nFailed: ${result.failed}`);

      // Replace entire history state to avoid stacking duplicates
      const updatedHistory = await fetchHistory();
      onReplaceHistory(updatedHistory);
    } catch (error) {
      console.error('Bulk upload failed:', error);
      alert('Bulk upload failed. See console for details.');
    } finally {
      setIsAnalyzing(false);
      if (e.target) e.target.value = '';
    }
  };





  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory(searchQuery).then(data => {
        // We need to update the parent with the new history.
        // But props.history is read-only. We might need to refactor how history is passed or 
        // rely on the parent updating it. 
        // Ideally, EmailStream should probably manage its own "filtered view" or 
        // the parent (App.tsx) handles the fetching.
        // Given the current architecture where App.tsx holds the state, we might need a callback or 
        // to just update a local state for *filtered* items if we want to keep it simple, 
        // BUT the requirement is server-side search.

        // Let's assume onAnalysisComplete adds to the list, but for search/history refetch 
        // we might need a new prop or just cheat slightly by using a local state for display 
        // that overrides props.history when searching.

        // Better approach: Let's use a local state for "displayItems" initialized with history,
        // and updated when search changes.
        setFilteredItems(data);
      });
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const [filteredItems, setFilteredItems] = useState<EmailAnalysis[]>(history);

  // Sync with prop updates (e.g. new analysis added)
  useEffect(() => {
    if (!searchQuery) {
      setFilteredItems(history);
    }
  }, [history, searchQuery]);

  const renderStreamColumn = (title: string, level: RiskLevel, items: EmailAnalysis[], colorClass: string, bgClass: string, borderClass: string) => (
    <div className="flex-1 min-w-[300px] flex flex-col bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <div className={`p-3 font-bold text-sm border-b border-slate-200 dark:border-slate-800 flex justify-between items-center ${bgClass} ${colorClass}`}>
        <span>{title}</span>
        <span className="bg-white/20 px-2 py-0.5 rounded text-xs">{items.length}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-100 dark:bg-slate-950/30">
        {items.map(item => (
          <div
            key={item.id}
            onClick={() => setSelectedAnalysis(item)}
            className="bg-white dark:bg-slate-900 p-3 rounded shadow-sm border border-slate-200 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500 cursor-pointer group transition-all"
          >
            <div className="flex justify-between items-start mb-2">
              <span className="font-semibold text-xs text-slate-700 dark:text-slate-300 line-clamp-2 leading-tight">{item.subject}</span>
              <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${bgClass} ${colorClass} opacity-80`}>
                {item.riskScore}
              </div>
            </div>
            <div className="text-[10px] text-slate-500 font-mono mb-2 truncate">{item.sender}</div>
            <div className="flex flex-wrap gap-1">
              {item.flags.slice(0, 2).map((f, i) => (
                <span key={i} className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-1 rounded border border-slate-200 dark:border-slate-700">{f}</span>
              ))}
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="text-center py-10 text-slate-400 text-xs italic">
            {searchQuery ? 'No matches found' : `No ${title.toLowerCase()} emails`}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col relative">

      {/* Collapsible Input Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg mb-4 overflow-hidden shadow-sm flex-shrink-0 transition-all">
        <div
          onClick={() => setIsInputExpanded(!isInputExpanded)}
          className="p-4 flex justify-between items-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <h3 className="font-semibold flex items-center gap-2 text-slate-700 dark:text-slate-200">
            <Terminal className="w-4 h-4 text-cyan-500" />
            Ingest New Email
          </h3>
          <div className="flex items-center gap-3">
            <button
              onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
              className="text-xs flex items-center gap-1 text-slate-500 hover:text-cyan-600 dark:text-slate-400 dark:hover:text-cyan-400 transition-colors px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded"
            >
              <Upload className="w-3 h-3" /> Upload .eml
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); bulkFileInputRef.current?.click(); }}
              className="text-xs flex items-center gap-1 text-purple-500 hover:text-purple-600 dark:text-purple-400 dark:hover:text-purple-300 transition-colors px-3 py-1 bg-purple-100 dark:bg-purple-900/20 rounded"
            >
              <Upload className="w-3 h-3" /> Bulk Upload
            </button>

            {isInputExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </div>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".txt,.eml"
            onChange={handleFileUpload}
          />
          <input
            type="file"
            ref={bulkFileInputRef}
            className="hidden"
            accept=".txt,.eml"
            multiple
            onChange={handleBulkFileUpload}
          />

        </div>

        {/* Loading Indicator */}
        {isAnalyzing && (
          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-gradient-to-r from-cyan-50 to-purple-50 dark:from-cyan-950/20 dark:to-purple-950/20">
            <div className="flex items-center gap-3">
              <Loader2 className="w-4 h-4 animate-spin text-cyan-600 dark:text-cyan-400" />
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Analyzing emails...
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Processing risk detection and keyword analysis
                </p>
              </div>
            </div>
          </div>
        )}

        {isInputExpanded && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50">
            <textarea
              className="w-full h-48 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded p-3 text-xs font-mono text-slate-800 dark:text-slate-300 focus:outline-none focus:border-cyan-500 resize-none shadow-inner"
              placeholder="Paste raw email content here..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <div className="flex justify-end mt-3">
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing || !inputText.trim()}
                className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2 rounded font-medium flex items-center gap-2 transition-all shadow-lg shadow-cyan-900/20"
              >
                {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                {isAnalyzing ? 'Analyzing...' : 'Analyze Risk'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div className="mb-4 relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-slate-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg leading-5 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm transition duration-150 ease-in-out shadow-sm"
          placeholder="Search emails by subject, sender, or indicators..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Stream Columns */}
      <div className="flex-1 flex gap-4 overflow-x-auto pb-2">
        {renderStreamColumn("High Risk", RiskLevel.HIGH, filteredItems.filter(h => h.riskLevel === 'HIGH'), 'text-red-700 dark:text-red-300', 'bg-red-100 dark:bg-red-900/20', 'border-red-200 dark:border-red-900/30')}
        {renderStreamColumn("Medium Risk", RiskLevel.MEDIUM, filteredItems.filter(h => h.riskLevel === 'MEDIUM'), 'text-amber-700 dark:text-amber-300', 'bg-amber-100 dark:bg-amber-900/20', 'border-amber-200 dark:border-amber-900/30')}
        {renderStreamColumn("Low Risk", RiskLevel.LOW, filteredItems.filter(h => h.riskLevel === 'LOW'), 'text-emerald-700 dark:text-emerald-300', 'bg-emerald-100 dark:bg-emerald-900/20', 'border-emerald-200 dark:border-emerald-900/30')}
      </div>

      {/* Detail Modal Overlay */}
      {selectedAnalysis && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full h-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl flex flex-col overflow-hidden">

            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-start bg-slate-50 dark:bg-slate-900">
              <div className="flex items-start gap-4 overflow-hidden w-full">
                <div className={`p-2 rounded-lg mt-1 shrink-0 ${selectedAnalysis.riskLevel === 'HIGH' ? 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400' :
                  selectedAnalysis.riskLevel === 'MEDIUM' ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400' :
                    'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'
                  }`}>
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="flex flex-col gap-2 min-w-0 w-full pr-8">
                  {/* Subject */}
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subject</span>
                    <h2 className="font-bold text-lg text-slate-800 dark:text-slate-100 break-words">{selectedAnalysis.subject}</h2>
                  </div>

                  {/* From */}
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">From</span>
                    <span className="font-mono text-sm text-slate-700 dark:text-slate-300">{selectedAnalysis.sender}</span>
                  </div>

                  {/* To */}
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">To</span>
                    <span className="font-mono text-sm text-slate-700 dark:text-slate-300">{selectedAnalysis.recipient}</span>
                  </div>

                  {/* Date */}
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date</span>
                    <span className="text-sm text-slate-700 dark:text-slate-300">{new Date(selectedAnalysis.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedAnalysis(null)}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full text-slate-500 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-slate-950">
              <div className="flex flex-col gap-6">

                {/* Extracted Entities */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Extracted Entities</h4>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 font-medium border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="px-4 py-2">Entity Value</th>
                          <th className="px-4 py-2">Type</th>
                          <th className="px-4 py-2">Category</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {selectedAnalysis.entities.map((e, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                            <td className="px-4 py-2 font-mono text-slate-700 dark:text-slate-300 text-xs">{e.value}</td>
                            <td className="px-4 py-2 text-slate-500 dark:text-slate-400 text-xs">{e.type}</td>
                            <td className="px-4 py-2">
                              <span className={`text-[10px] px-2 py-0.5 rounded ${e.category === 'PERSON' ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400' :
                                e.category === 'DIGITAL' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' :
                                  e.category === 'ORG' ? 'bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400' :
                                    'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                }`}>
                                {e.category}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Email Content */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    Email Content
                  </h4>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">

                    {/* Email Header Bar */}
                    <div className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 px-5 py-4 space-y-2">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-300 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                          {(selectedAnalysis.sender?.[0] || '?').toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                              {selectedAnalysis.sender?.split('<')[0]?.trim() || selectedAnalysis.sender}
                            </span>
                            <span className="text-xs text-slate-400 font-mono">
                              {selectedAnalysis.sender?.match(/<(.+?)>/)?.[1] || ''}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex gap-3 flex-wrap">
                            <span><span className="font-medium text-slate-400">To:</span> {selectedAnalysis.recipient}</span>
                            <span><span className="font-medium text-slate-400">Date:</span> {new Date(selectedAnalysis.timestamp).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                      <div className="pl-11">
                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                          {selectedAnalysis.subject}
                        </h3>
                      </div>
                    </div>

                    {/* Email Body */}
                    <div className="px-5 py-5">
                      <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words font-sans max-h-[400px] overflow-y-auto custom-scrollbar">
                        {decodeEmailBody(selectedAnalysis.body)}
                      </div>
                    </div>

                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};