import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectService, reportService } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { SeverityBadge } from '../components/SeverityBadge.jsx';
import {
  FolderGit2,
  Plus,
  Trash2,
  FileCode2,
  GitCompare,
  Activity,
  FileDown,
  X,
  AlertCircle,
  Database,
} from 'lucide-react';

export function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  // New Project Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sourceDatabase, setSourceDatabase] = useState('mysql');
  const [targetDatabase, setTargetDatabase] = useState('postgresql');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  const loadProjects = async () => {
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
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    try {
      const res = await projectService.createProject({
        name,
        description,
        sourceDatabase,
        targetDatabase,
      });

      if (res.data?.success) {
        setShowModal(false);
        setName('');
        setDescription('');
        await loadProjects();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create project');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProject = async (id, projectName) => {
    if (!window.confirm(`Are you sure you want to delete "${projectName}" and all associated scan data?`)) {
      return;
    }

    try {
      await projectService.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete project');
    }
  };

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading your projects..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Database Projects</h1>
          <p className="text-sm text-slate-400 mt-1">
            Organize your schemas, monitor vendor lock-in, and assess migration complexity.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/25 transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center space-x-3 text-rose-400 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <EmptyState
          title="No projects configured"
          description="Create your first database migration project to begin scanning SQL for proprietary lock-in."
          actionLabel="Create Project"
          onAction={() => setShowModal(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div
              key={project._id}
              className="glass-panel p-6 rounded-2xl border-slate-800 flex flex-col justify-between hover:border-slate-700 transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg">
                      <Database className="w-4 h-4" />
                    </div>
                    <span className="text-xs uppercase font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400 font-semibold">
                      {project.sourceDatabase} ➔ {project.targetDatabase}
                    </span>
                  </div>

                  <button
                    onClick={() => handleDeleteProject(project._id, project.name)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
                    title="Delete project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="text-lg font-bold text-white mt-4 tracking-tight">{project.name}</h3>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                  {project.description || 'No description provided.'}
                </p>

                {/* Latest Scan Badge */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Lock-in status:</span>
                  {project.latestAnalysis ? (
                    <span className="font-semibold text-slate-200">
                      {project.latestAnalysis.findingsCount} findings (Score {project.latestAnalysis.riskScore}/100)
                    </span>
                  ) : (
                    <span className="text-slate-500 italic">Not scanned yet</span>
                  )}
                </div>

                {project.latestAssessment && (
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Estimated Effort:</span>
                    <span className="font-semibold text-cyan-400">
                      {project.latestAssessment.effortDays}
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between gap-2">
                <button
                  onClick={() => navigate('/analysis/new', { state: { projectId: project._id } })}
                  className="flex-1 flex items-center justify-center space-x-1.5 py-2 bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/30 text-indigo-400 rounded-lg text-xs font-semibold transition"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Scan SQL</span>
                </button>

                <button
                  onClick={() => navigate('/migration', { state: { projectId: project._id } })}
                  className="flex-1 flex items-center justify-center space-x-1.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-lg text-xs font-semibold transition"
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  <span>Assess</span>
                </button>

                <a
                  href={`/api/reports/project/${project._id}/pdf`}
                  download
                  title="Export PDF Report"
                  className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <FileDown className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg p-6 rounded-2xl border-slate-800 shadow-2xl relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-bold text-white tracking-tight">Create New Project</h2>
            <p className="text-xs text-slate-400 mt-1">
              Define the source and target DBMS for compatibility rule matching.
            </p>

            <form onSubmit={handleCreateProject} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Core Billing Modernization"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Goals, business context, or migration timeline notes..."
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    Source Database
                  </label>
                  <select
                    value={sourceDatabase}
                    onChange={(e) => setSourceDatabase(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="mysql">MySQL (InnoDB / MyISAM)</option>
                    <option value="postgresql">PostgreSQL</option>
                    <option value="sqlite">SQLite</option>
                    <option value="oracle">Oracle (Preview)</option>
                    <option value="sqlserver">Microsoft SQL Server (Preview)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    Target Database
                  </label>
                  <select
                    value={targetDatabase}
                    onChange={(e) => setTargetDatabase(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="postgresql">PostgreSQL 15+ / 16</option>
                    <option value="mysql">MySQL 8.0+</option>
                    <option value="sqlite">SQLite 3</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 transition disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
