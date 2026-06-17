import React from 'react';

interface RiskGaugeProps {
  score: number;
}

export const RiskGauge: React.FC<RiskGaugeProps> = ({ score }) => {
  // Determine color based on score
  let colorClass = "text-emerald-500 stroke-emerald-500";
  if (score > 40) colorClass = "text-amber-500 stroke-amber-500";
  if (score > 75) colorClass = "text-red-500 stroke-red-500";

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center w-32 h-32">
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx="64"
          cy="64"
          r={radius}
          stroke="currentColor"
          strokeWidth="8"
          fill="transparent"
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          stroke="currentColor"
          strokeWidth="8"
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${colorClass} transition-all duration-1000 ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-2xl font-bold ${colorClass.split(" ")[0]}`}>{score}</span>
        <span className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">Risk</span>
      </div>
    </div>
  );
};