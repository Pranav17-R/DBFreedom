import React from 'react';

export function SeverityBadge({ severity, className = '' }) {
  const sev = (severity || 'Informational').toLowerCase();

  const styles = {
    critical: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    high: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
    medium: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    low: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
    informational: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
  };

  const currentStyle = styles[sev] || styles.informational;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${currentStyle} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-75"></span>
      {severity}
    </span>
  );
}
