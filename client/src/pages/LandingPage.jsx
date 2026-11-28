import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  FileCode2,
  GitCompare,
  Activity,
  FileSpreadsheet,
  ArrowRight,
  Database,
  CheckCircle2,
} from 'lucide-react';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 p-0.5">
              <div className="w-full h-full bg-slate-950 rounded-[7px] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <span className="font-bold text-lg tracking-tight">DBFreedom</span>
          </div>

          <div className="flex items-center space-x-4">
            <Link
              to="/login"
              className="text-sm font-medium text-slate-300 hover:text-white px-3 py-1.5 transition"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-lg shadow-lg shadow-indigo-600/20 transition"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 max-w-7xl mx-auto px-6 pt-20 pb-16 flex flex-col items-center text-center">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-8">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
          <span>MERN Database Vendor Lock-In Detection & Migration Toolkit</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl leading-tight">
          Eliminate Database Vendor Lock-In{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-cyan-400 to-teal-300 bg-clip-text text-transparent">
            With Explainable Precision.
          </span>
        </h1>

        <p className="mt-6 text-lg text-slate-400 max-w-2xl">
          Analyze legacy SQL scripts, flag proprietary vendor dialect risks, calculate transparent migration
          effort estimates, and benchmark database operations without Python dependencies.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4">
          <Link
            to="/register"
            className="flex items-center space-x-2 px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-xl shadow-indigo-600/25 transition text-base"
          >
            <span>Launch Analysis Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/login"
            className="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-medium rounded-xl border border-slate-800 transition text-base"
          >
            Sign In with Demo Account
          </Link>
        </div>

        {/* Feature Grid */}
        <div className="mt-24 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full text-left">
          <div className="glass-panel p-6 rounded-2xl border-slate-800/80 hover:border-slate-700 transition">
            <div className="p-3 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl w-fit mb-4">
              <FileCode2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">SQL Lock-in Analyzer</h3>
            <p className="text-sm text-slate-400 mt-2">
              Detects backticks, AUTO_INCREMENT, ENGINE clauses, inline ENUMs, and stored procedures with exact line attribution.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl border-slate-800/80 hover:border-slate-700 transition">
            <div className="p-3 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-xl w-fit mb-4">
              <GitCompare className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Effort Estimator</h3>
            <p className="text-sm text-slate-400 mt-2">
              Transparent, rule-driven scoring engine estimating person-days, complexity points, and actionable remediation checklists.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl border-slate-800/80 hover:border-slate-700 transition">
            <div className="p-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl w-fit mb-4">
              <Activity className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Safe Benchmarking</h3>
            <p className="text-sm text-slate-400 mt-2">
              SSRF-protected performance testing with an explicitly labelled, zero-credential Demo Mode for comparative visualization.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl border-slate-800/80 hover:border-slate-700 transition">
            <div className="p-3 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl w-fit mb-4">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">PDF & CSV Reports</h3>
            <p className="text-sm text-slate-400 mt-2">
              Export comprehensive executive audit reports and tabular findings for engineering reviews and project planning.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-8 text-center text-xs text-slate-500">
        <p>DBFreedom MERN Architecture — Built for database vendor independence.</p>
      </footer>
    </div>
  );
}
