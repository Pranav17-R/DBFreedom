import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import {
  Settings as SettingsIcon,
  User,
  Shield,
  Server,
  Database,
  CheckCircle2,
  FileCode2,
} from 'lucide-react';

export function SettingsPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkHealth() {
      try {
        setLoading(true);
        const res = await api.get('/health');
        setHealth(res.data);
      } catch (err) {
        setHealth({ status: 'offline', database: { connected: false } });
      } finally {
        setLoading(false);
      }
    }

    checkHealth();
  }, []);

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">System Settings & Profile</h1>
        <p className="text-sm text-slate-400 mt-1">
          Review environment parameters, connected databases, and rules engine status.
        </p>
      </div>

      {/* Profile Card */}
      <div className="glass-panel p-6 rounded-2xl border-slate-800">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">User Profile</h3>
            <p className="text-xs text-slate-400">Authenticated user identity</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-slate-400 font-semibold block mb-1">Full Name</span>
            <span className="text-sm font-bold text-white">{user?.name}</span>
          </div>

          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-slate-400 font-semibold block mb-1">Email Address</span>
            <span className="text-sm font-bold text-white font-mono">{user?.email}</span>
          </div>

          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-slate-400 font-semibold block mb-1">Role / Permissions</span>
            <span className="text-sm font-bold text-cyan-400 capitalize">{user?.role || 'user'}</span>
          </div>

          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-slate-400 font-semibold block mb-1">Authentication Method</span>
            <span className="text-sm font-bold text-emerald-400">JWT + bcrypt (Salt 10)</span>
          </div>
        </div>
      </div>

      {/* Environment Diagnostics */}
      <div className="glass-panel p-6 rounded-2xl border-slate-800">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-xl">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Environment & Backend Services</h3>
            <p className="text-xs text-slate-400">Health checks and security settings</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-slate-400 font-semibold block mb-1">MongoDB Application Store</span>
            <div className="flex items-center space-x-1.5 mt-1">
              <span className={`w-2 h-2 rounded-full ${health?.database?.connected ? 'bg-emerald-400' : 'bg-rose-400'}`} />
              <span className="text-sm font-bold text-white capitalize">
                {health?.database?.status || 'Active'}
              </span>
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-slate-400 font-semibold block mb-1">API Backend Service</span>
            <div className="flex items-center space-x-1.5 mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-sm font-bold text-white capitalize">
                {health?.status || 'Online'}
              </span>
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-slate-400 font-semibold block mb-1">Benchmark Security Whitelist</span>
            <span className="text-xs font-mono font-bold text-indigo-400 mt-1 block">
              localhost, 127.0.0.1 (SSRF Protected)
            </span>
          </div>
        </div>
      </div>

      {/* SQL Rules Engine Catalogue Info */}
      <div className="glass-panel p-6 rounded-2xl border-slate-800">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl">
            <FileCode2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Active Rule Sets</h3>
            <p className="text-xs text-slate-400">Supported compatibility check engines</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="font-bold text-slate-200 block mb-1">MySQL Dialect Rules</span>
            <p className="text-slate-400 text-[11px]">
              Backticks, AUTO_INCREMENT, ENGINE=InnoDB/MyISAM, TINYINT(1) / INT(11) display widths,
              inline ENUM, ON DUPLICATE KEY UPDATE, REPLACE INTO, GROUP_CONCAT, IFNULL, DELIMITER stored procedures.
            </p>
          </div>

          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="font-bold text-slate-200 block mb-1">PostgreSQL Dialect Rules</span>
            <p className="text-slate-400 text-[11px]">
              SERIAL/BIGSERIAL, JSONB binary types, ARRAY columns (TEXT[], INT[]), ILIKE, RETURNING clauses,
              GENERATE_SERIES, PL/pgSQL routines, native UUID.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
