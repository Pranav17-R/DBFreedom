import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { projectService } from '../services/api.js';
import { StatCard } from '../components/StatCard.jsx';
import { SeverityBadge } from '../components/SeverityBadge.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import {
  FolderGit2,
  FileCode2,
  AlertTriangle,
  ShieldCheck,
  PlusCircle,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboardData() {
      try {
        setLoading(true);
        const res = await projectService.getProjects();
        if (res.data?.success) {
          setProjects(res.data.projects || []);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load projects');
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  // Compute aggregate stats across projects
  const totalProjects = projects.length;
  let totalFindings = 0;
  let criticalFindings = 0;
  let totalRisk = 0;
  let evaluatedProjects = 0;

  for (const p of projects) {
    if (p.latestAnalysis) {
      totalFindings += p.latestAnalysis.findingsCount || 0;
      totalRisk += p.latestAnalysis.riskScore || 0;
      evaluatedProjects++;
    }
  }

  const avgRiskScore = evaluatedProjects > 0 ? Math.round(totalRisk / evaluatedProjects) : 0;

  // Chart data
  const chartData = [
    { name: 'Total Projects', count: totalProjects, fill: '#6366F1' },
    { name: 'Scanned', count: evaluatedProjects, fill: '#06B6D4' },
    { name: 'Flagged Constructs', count: totalFindings, fill: '#F59E0B' },
  ];

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading your migration dashboard..." />;
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 glass-panel rounded-2xl border-slate-800 bg-gradient-to-r from-slate-900/90 via-slate-900/40 to-indigo-950/20">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Welcome back, {user?.name || 'Engineer'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            DBFreedom is actively monitoring vendor lock-in risks across your database assets.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/projects"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-semibold rounded-lg transition"
          >
            Manage Projects
          </Link>
          <Link
            to="/analysis/new"
            className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-md shadow-indigo-600/20 transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Run New Scan</span>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Active Projects"
          value={totalProjects}
          subtitle="Monitored migrations"
          icon={FolderGit2}
          color="indigo"
        />
        <StatCard
          title="Flagged Lock-In Items"
          value={totalFindings}
          subtitle="Vendor proprietary syntax"
          icon={FileCode2}
          color="amber"
        />
        <StatCard
          title="Average Lock-In Risk"
          value={`${avgRiskScore} / 100`}
          subtitle={avgRiskScore > 50 ? 'High friction expected' : 'Manageable migration'}
          icon={AlertTriangle}
          color={avgRiskScore > 50 ? 'rose' : 'cyan'}
        />
        <StatCard
          title="Rule Engine Coverage"
          value="100%"
          subtitle="ANSI, MySQL, Postgres, SQLite"
          icon={ShieldCheck}
          color="emerald"
        />
      </div>

      {/* Overview Chart & Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Column */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-white">Migration Readiness Metrics</h3>
            <span className="text-xs text-slate-400">Live Workspace Status</span>
          </div>

          {totalProjects === 0 ? (
            <div className="h-64 flex items-center justify-center text-slate-500 text-sm">
              Create a project and scan SQL to visualize migration metrics.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#64748B" fontSize={12} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Quick Help & Recommended Next Steps */}
        <div className="glass-panel p-6 rounded-2xl border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white mb-2">Recommended Next Steps</h3>
            <p className="text-xs text-slate-400 mb-4">
              Step-by-step guidance for seamless database freedom.
            </p>

            <ul className="space-y-3 text-xs">
              <li className="flex items-start space-x-2 text-slate-300">
                <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 font-bold flex items-center justify-center shrink-0">1</span>
                <span>Upload your DDL schema to detect vendor-specific syntax.</span>
              </li>
              <li className="flex items-start space-x-2 text-slate-300">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center shrink-0">2</span>
                <span>Review explainable effort points & remediation checklists.</span>
              </li>
              <li className="flex items-start space-x-2 text-slate-300">
                <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center shrink-0">3</span>
                <span>Run benchmark comparisons in safe simulated Demo Mode.</span>
              </li>
              <li className="flex items-start space-x-2 text-slate-300">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center shrink-0">4</span>
                <span>Export audit documentation in PDF and CSV format.</span>
              </li>
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-800 mt-4">
            <Link
              to="/analysis/new"
              className="w-full flex items-center justify-center space-x-2 py-2.5 bg-slate-900 hover:bg-slate-800 text-indigo-400 border border-indigo-500/30 rounded-xl text-xs font-semibold transition"
            >
              <span>Start Analysis Workflow</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Projects Table */}
      <div className="glass-panel p-6 rounded-2xl border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white">Your Database Projects</h3>
            <p className="text-xs text-slate-400 mt-0.5">Recent migration targets and lock-in scans</p>
          </div>
          <Link
            to="/projects"
            className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center space-x-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            title="No projects configured"
            description="Create your first migration project to begin scanning SQL for vendor lock-in."
            actionLabel="Create Project"
            onAction={() => navigate('/projects')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Project Name</th>
                  <th className="py-3 px-4 font-semibold">Source ➔ Target</th>
                  <th className="py-3 px-4 font-semibold">Latest Risk Score</th>
                  <th className="py-3 px-4 font-semibold">Lock-In Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {projects.slice(0, 5).map((project) => (
                  <tr key={project._id} className="hover:bg-slate-900/40 transition">
                    <td className="py-3.5 px-4 font-medium text-white">
                      <Link to={`/projects`} className="hover:text-indigo-400 transition">
                        {project.name}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 uppercase font-mono text-[11px] text-slate-400">
                      {project.sourceDatabase} ➔ {project.targetDatabase}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold">
                      {project.latestAnalysis ? `${project.latestAnalysis.riskScore} / 100` : 'Not scanned'}
                    </td>
                    <td className="py-3.5 px-4">
                      {project.latestAnalysis ? (
                        <SeverityBadge
                          severity={
                            project.latestAnalysis.riskScore > 50
                              ? 'Critical'
                              : project.latestAnalysis.riskScore > 20
                              ? 'Medium'
                              : 'Low'
                          }
                        />
                      ) : (
                        <span className="text-slate-500 italic">No scans yet</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => navigate('/analysis/new', { state: { projectId: project._id } })}
                        className="px-2.5 py-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 rounded text-[11px] font-semibold transition"
                      >
                        Scan SQL
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
