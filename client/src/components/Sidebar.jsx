import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderGit2,
  FileCode2,
  GitCompare,
  Activity,
  FileSpreadsheet,
  Settings,
  ShieldCheck,
} from 'lucide-react';

const NAV_ITEMS = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Projects', path: '/projects', icon: FolderGit2 },
  { name: 'SQL Lock-In Scan', path: '/analysis/new', icon: FileCode2 },
  { name: 'Migration Assessment', path: '/migration', icon: GitCompare },
  { name: 'Performance Benchmark', path: '/benchmark', icon: Activity },
  { name: 'Reports & Exports', path: '/reports', icon: FileSpreadsheet },
  { name: 'Settings', path: '/settings', icon: Settings },
];

export function Sidebar() {
  return (
    <aside className="w-64 bg-slate-950/80 backdrop-blur-xl border-r border-slate-800/80 flex flex-col shrink-0 min-h-screen">
      {/* Brand Header */}
      <div className="h-16 px-6 flex items-center border-b border-slate-800/60">
        <NavLink to="/dashboard" className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 p-0.5 shadow-md shadow-indigo-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[7px] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
            </div>
          </div>
          <div>
            <div className="font-bold text-base tracking-tight text-white flex items-center">
              DBFreedom
              <span className="ml-2 text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-semibold">
                MERN
              </span>
            </div>
            <div className="text-[11px] text-slate-400 -mt-0.5">Vendor Lock-In Toolkit</div>
          </div>
        </NavLink>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-6 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info Box */}
      <div className="p-4 border-t border-slate-800/60">
        <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800">
          <div className="text-xs font-medium text-slate-300">Active Rule Engine</div>
          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>MySQL ⇄ PostgreSQL v1.0</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
