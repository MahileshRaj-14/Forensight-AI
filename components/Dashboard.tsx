import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { EmailAnalysis, RiskLevel } from '../types';
import { AlertTriangle, FileText, Activity, ShieldAlert } from 'lucide-react';

interface DashboardProps {
  analyses: EmailAnalysis[];
  onNavigate: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ analyses, onNavigate }) => {
  const total = analyses.length;
  const highRisk = analyses.filter(a => a.riskLevel === RiskLevel.HIGH).length;
  const mediumRisk = analyses.filter(a => a.riskLevel === RiskLevel.MEDIUM).length;
  const lowRisk = analyses.filter(a => a.riskLevel === RiskLevel.LOW).length;
  const avgScore = total > 0 ? Math.round(analyses.reduce((acc, curr) => acc + curr.riskScore, 0) / total) : 0;
  const obfuscatedCount = analyses.filter(a => a.obfuscationDetected).length;

  // Chart data based on risk levels
  const chartData = [
    { name: 'High Risk', count: highRisk, color: '#ef4444' },    // Red-500
    { name: 'Medium Risk', count: mediumRisk, color: '#f59e0b' }, // Amber-500
    { name: 'Low Risk', count: lowRisk, color: '#10b981' },       // Emerald-500
  ];

  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-lg shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium uppercase tracking-wider">{title}</h3>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <div className="text-3xl font-bold text-slate-800 dark:text-slate-100 font-mono">{value}</div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatCard title="Processed Emails" value={total} icon={FileText} color="text-blue-500" />
        <StatCard title="High Risk Threats" value={highRisk} icon={AlertTriangle} color="text-red-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-6 flex items-center gap-2 text-slate-800 dark:text-slate-200">
            <Activity className="w-4 h-4 text-cyan-500" />
            Risk Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <XAxis type="number" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis dataKey="name" type="category" width={100} stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--tw-colors-slate-900, #1e293b)', borderColor: '#334155', color: '#f8fafc', borderRadius: '0.5rem' }}
                  itemStyle={{ color: '#f8fafc' }}
                  cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={40}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 flex flex-col">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-800 dark:text-slate-200">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Recent Alerts
          </h3>
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {analyses.length === 0 ? (
              <div className="text-slate-400 text-center py-8 italic">No alerts yet. Start analysis.</div>
            ) : (
              analyses.slice(0, 5).map((a) => (
                <div key={a.id} className="p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded hover:border-cyan-500 dark:hover:border-slate-700 transition-colors cursor-pointer" onClick={onNavigate}>
                  <div className="flex justify-between items-start">
                    <div className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]">{a.subject}</div>
                    <span className={`text-xs px-2 py-1 rounded font-mono ${a.riskLevel === 'HIGH' ? 'bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-500 border border-red-200 dark:border-red-500/20' :
                      a.riskLevel === 'MEDIUM' ? 'bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-500 border border-amber-200 dark:border-amber-500/20' :
                        'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 border border-emerald-200 dark:border-emerald-500/20'
                      }`}>
                      {a.riskLevel}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 truncate">{a.sender}</div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {a.flags.slice(0, 3).map((f, i) => (
                      <span key={i} className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded">{f}</span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};