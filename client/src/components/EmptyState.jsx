import React from 'react';
import { Database } from 'lucide-react';

export function EmptyState({
  title = 'No records found',
  description = 'Get started by creating your first entry.',
  actionLabel,
  onAction,
  icon: Icon = Database,
}) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center glass-panel rounded-xl border border-dashed border-slate-800">
      <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl mb-4 text-slate-400">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-base font-semibold text-slate-200">{title}</h3>
      <p className="text-sm text-slate-400 max-w-sm mt-1">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition shadow-lg shadow-indigo-600/20"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
