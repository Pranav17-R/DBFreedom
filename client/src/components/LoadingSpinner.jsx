import React from 'react';

export function LoadingSpinner({ size = 'md', message = 'Loading...' }) {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-3">
      <div
        className={`${sizeClasses[size] || sizeClasses.md} rounded-full border-indigo-500 border-t-transparent animate-spin`}
      />
      {message && <p className="text-xs text-slate-400 font-medium animate-pulse">{message}</p>}
    </div>
  );
}
