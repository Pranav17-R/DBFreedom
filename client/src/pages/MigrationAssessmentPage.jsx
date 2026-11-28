import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { projectService, migrationService, analysisService } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatCard } from '../components/StatCard.jsx';
import {
  GitCompare,
  Clock,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ListChecks,
  HelpCircle,
  FolderGit2,
  Sparkles,
} from 'lucide-react';

export function MigrationAssessmentPage() {
  const location = useLocation();

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(location.state?.projectId || '');
  const [analysisId, setAnalysisId] = useState(location.state?.analysisId || '');

  // Form Inputs
  const [tableCount, setTableCount] = useState(12);
  const [viewCount, setViewCount] = useState(2);
  const [procedureCount, setProcedureCount] = useState(3);
  const [triggerCount, setTriggerCount] = useState(1);
  const [locCount, setLocCount] = useState(1200);

  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function init() {
      try {
        setLoading(true);
        const res = await projectService.getProjects();
        if (res.data?.success) {
          const list = res.data.projects || [];
          setProjects(list);
          const pId = selectedProjectId || (list.length > 0 ? list[0]._id : '');
          if (pId) {
            setSelectedProjectId(pId);
            // Load latest assessment if exists
            const assessRes = await migrationService.getAssessmentsByProject(pId);
            if (assessRes.data?.success && assessRes.data.assessments?.length > 0) {
              setAssessment(assessRes.data.assessments[0]);
            }
          }
        }
      } catch (err) {
        setError('Failed to load project assessments.');
      } finally {
        setLoading(false);
      }
    }

    init();
  }, []);

  const handleRunAssessment = async (e) => {
    e.preventDefault();
    if (!selectedProjectId) return;

    setError('');
    setEvaluating(true);

    try {
      const res = await migrationService.assessMigration({
        projectId: selectedProjectId,
        analysisId: analysisId || null,
        tableCount: Number(tableCount),
        viewCount: Number(viewCount),
        procedureCount: Number(procedureCount),
        triggerCount: Number(triggerCount),
        locCount: Number(locCount),
      });

      if (res.data?.success) {
        setAssessment(res.data.assessment);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Assessment calculation failed.');
    } finally {
      setEvaluating(false);
    }
  };

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading migration estimation parameters..." />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Migration Effort Estimator</h1>
          <p className="text-sm text-slate-400 mt-1">
            Explainable, rule-driven estimation of migration complexity, person-days, and remediations.
          </p>
        </div>

        {/* Project Selector */}
        <div className="flex items-center space-x-2 shrink-0">
          <FolderGit2 className="w-4 h-4 text-slate-400" />
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3.5 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-semibold text-white focus:outline-none focus:border-indigo-500"
          >
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.sourceDatabase} ➔ {p.targetDatabase})
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-sm">
          {error}
        </div>
      )}

      {/* Input Parameters Card */}
      <div className="glass-panel p-6 rounded-2xl border-slate-800">
        <h3 className="text-base font-bold text-white mb-2">Schema Inventory & Scope</h3>
        <p className="text-xs text-slate-400 mb-6">
          Provide counts for schema objects. When linked with an SQL Scan, lock-in findings are factored in automatically.
        </p>

        <form onSubmit={handleRunAssessment} className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Tables</label>
              <input
                type="number"
                min="0"
                value={tableCount}
                onChange={(e) => setTableCount(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Views</label>
              <input
                type="number"
                min="0"
                value={viewCount}
                onChange={(e) => setViewCount(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Stored Procs</label>
              <input
                type="number"
                min="0"
                value={procedureCount}
                onChange={(e) => setProcedureCount(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Triggers</label>
              <input
                type="number"
                min="0"
                value={triggerCount}
                onChange={(e) => setTriggerCount(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Lines of SQL</label>
              <input
                type="number"
                min="0"
                value={locCount}
                onChange={(e) => setLocCount(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={evaluating}
              className="flex items-center space-x-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>{evaluating ? 'Computing Model...' : 'Calculate Migration Effort'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Assessment Output Display */}
      {assessment && (
        <div className="space-y-6">
          {/* Key Output Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard
              title="Complexity Score"
              value={`${assessment.score} / 100`}
              subtitle={`${assessment.category} Complexity`}
              icon={GitCompare}
              color={
                assessment.score > 75
                  ? 'rose'
                  : assessment.score > 40
                  ? 'amber'
                  : 'cyan'
              }
            />
            <StatCard
              title="Estimated Person-Days"
              value={`${assessment.estimatedEffort?.personDaysMin} - ${assessment.estimatedEffort?.personDaysMax} Days`}
              subtitle="Full engineering cycle"
              icon={Calendar}
              color="indigo"
            />
            <StatCard
              title="Engineering Hours"
              value={`${assessment.estimatedEffort?.hoursMin} - ${assessment.estimatedEffort?.hoursMax} Hours`}
              subtitle="8 hrs / person-day"
              icon={Clock}
              color="emerald"
            />
            <StatCard
              title="Model Confidence"
              value={assessment.estimatedEffort?.confidenceLevel || 'High'}
              subtitle="Rule-based calibrated"
              icon={CheckCircle2}
              color="cyan"
            />
          </div>

          {/* Contributing Factors & Remediation Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Factors */}
            <div className="glass-panel p-6 rounded-2xl border-slate-800">
              <h3 className="text-base font-bold text-white mb-2">Contributing Complexity Factors</h3>
              <p className="text-xs text-slate-400 mb-5">
                Breakdown of architectural elements driving the overall migration score.
              </p>

              <div className="space-y-4">
                {(assessment.contributingFactors || []).map((factor, idx) => (
                  <div key={idx} className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-white">{factor.name}</span>
                      <span className="font-mono text-indigo-400 font-semibold">
                        Impact: {factor.impact}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{factor.details}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Remediations */}
            <div className="glass-panel p-6 rounded-2xl border-slate-800">
              <h3 className="text-base font-bold text-white mb-2">Recommended Remediation Tasks</h3>
              <p className="text-xs text-slate-400 mb-5">
                Prioritized action items to refactor dialect-specific blockers.
              </p>

              <div className="space-y-3">
                {(assessment.suggestedRemediations || []).map((item, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-200">{item.title}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        {item.priority}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{item.description}</p>
                    <div className="text-[11px] text-cyan-400 font-medium pt-1">
                      Effort: {item.effortEstimate}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Assumptions & Limitations (Transparent Methodology) */}
          <div className="p-6 bg-slate-900/40 rounded-2xl border border-slate-800/80">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center">
              <HelpCircle className="w-4 h-4 mr-1.5 text-indigo-400" />
              Transparent Methodology & Assumptions
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-400">
              <div>
                <span className="font-semibold text-slate-300 block mb-1">Planning Assumptions:</span>
                <ul className="list-disc pl-4 space-y-1">
                  {(assessment.assumptions || []).map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
              <div>
                <span className="font-semibold text-slate-300 block mb-1">Scope Limitations:</span>
                <ul className="list-disc pl-4 space-y-1">
                  {(assessment.limitations || []).map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
