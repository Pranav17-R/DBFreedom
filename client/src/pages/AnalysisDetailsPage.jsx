import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { analysisService } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { SeverityBadge } from '../components/SeverityBadge.jsx';
import { StatCard } from '../components/StatCard.jsx';
import {
  FileCode2,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  GitCompare,
  FileDown,
  Filter,
  Code2,
  Lightbulb,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

export function AnalysisDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');

  useEffect(() => {
    async function loadAnalysis() {
      try {
        setLoading(true);
        const res = await analysisService.getAnalysisById(id);
        if (res.data?.success) {
          setAnalysis(res.data.analysis);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load analysis findings');
      } finally {
        setLoading(false);
      }
    }

    loadAnalysis();
  }, [id]);

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading scan results and rule evaluations..." />;
  }

  if (error || !analysis) {
    return (
      <div className="p-8 text-center glass-panel rounded-2xl max-w-lg mx-auto">
        <AlertCircle className="w-10 h-10 text-rose-400 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-white">Scan Not Found</h2>
        <p className="text-xs text-slate-400 mt-1">{error || 'Unable to retrieve scan record.'}</p>
        <button
          onClick={() => navigate('/analysis/new')}
          className="mt-5 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
        >
          Run New Scan
        </button>
      </div>
    );
  }

  const { findings, summary, inputMetadata, sourceDatabase, targetDatabase, projectId } = analysis;

  const filteredFindings = findings.filter((f) => {
    if (selectedSeverity === 'ALL') return true;
    return f.severity.toUpperCase() === selectedSeverity;
  });

  return (
    <div className="space-y-8">
      {/* Top Banner / Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 glass-panel rounded-2xl border-slate-800 bg-gradient-to-r from-slate-900/90 to-indigo-950/20">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <span className="uppercase font-mono font-semibold text-slate-300">
              {sourceDatabase} ➔ {targetDatabase}
            </span>
            <span>•</span>
            <span>File: {inputMetadata?.fileName}</span>
            <span>•</span>
            <span>{inputMetadata?.lineCount} Lines</span>
          </div>

          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center">
            Scan Audit: {summary?.lockInRating}
            <span className="ml-3 text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
              Risk Score: {summary?.riskScore} / 100
            </span>
          </h1>
        </div>

        <div className="flex items-center space-x-3">
          <a
            href={`/api/reports/project/${projectId}/pdf`}
            download
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition"
          >
            <FileDown className="w-4 h-4" />
            <span>PDF Export</span>
          </a>

          <button
            onClick={() =>
              navigate('/migration', {
                state: {
                  projectId,
                  analysisId: analysis._id,
                },
              })
            }
            className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 transition"
          >
            <GitCompare className="w-4 h-4" />
            <span>Assess Migration Effort</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Findings"
          value={summary?.totalFindings || 0}
          subtitle="Vendor constructs"
          icon={FileCode2}
          color="indigo"
        />
        <StatCard
          title="Critical Blockers"
          value={summary?.severityCounts?.critical || 0}
          subtitle="Syntax fatal errors"
          icon={AlertTriangle}
          color="rose"
        />
        <StatCard
          title="High Severity"
          value={summary?.severityCounts?.high || 0}
          subtitle="Major refactoring"
          icon={AlertTriangle}
          color="amber"
        />
        <StatCard
          title="Medium / Low"
          value={(summary?.severityCounts?.medium || 0) + (summary?.severityCounts?.low || 0)}
          subtitle="Minor adjustments"
          icon={Code2}
          color="cyan"
        />
        <StatCard
          title="Portability Score"
          value={`${Math.max(0, 100 - (summary?.riskScore || 0))}%`}
          subtitle="ANSI compliance"
          icon={CheckCircle2}
          color="emerald"
        />
      </div>

      {/* Findings Section */}
      <div className="glass-panel p-6 rounded-2xl border-slate-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white">Detected Incompatibilities</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Showing {filteredFindings.length} of {findings.length} flagged rule violations
            </p>
          </div>

          {/* Severity Filter Tabs */}
          <div className="flex items-center space-x-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl text-xs font-medium">
            {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((sev) => (
              <button
                key={sev}
                onClick={() => setSelectedSeverity(sev)}
                className={`px-3 py-1 rounded-lg transition ${
                  selectedSeverity === sev
                    ? 'bg-indigo-600 text-white font-semibold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        {filteredFindings.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No findings matching the selected severity filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredFindings.map((finding, idx) => (
              <div
                key={idx}
                className="p-5 bg-slate-900/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition space-y-3"
              >
                {/* Header line */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center space-x-3">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-semibold">
                      Line {finding.lineNumber}
                    </span>
                    <SeverityBadge severity={finding.severity} />
                    <h4 className="text-sm font-bold text-white tracking-tight">{finding.title}</h4>
                  </div>

                  <span className="text-[11px] font-mono text-slate-500 uppercase">
                    {finding.ruleId}
                  </span>
                </div>

                {/* Code Snippet Box */}
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 font-mono text-xs text-rose-300">
                  <span className="text-slate-500 mr-2 select-none">$</span>
                  {finding.matchedSnippet}
                </div>

                {/* Explanation and Target Risk */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-0.5">Why it flags:</span>
                    <p className="text-slate-300">{finding.explanation}</p>
                  </div>
                  <div>
                    <span className="text-rose-400 font-semibold block mb-0.5">Target Compatibility Risk:</span>
                    <p className="text-slate-300">{finding.targetRisk}</p>
                  </div>
                </div>

                {/* Suggested Alternative */}
                {finding.suggestedAlternative && (
                  <div className="p-3 bg-indigo-950/30 rounded-lg border border-indigo-900/40 text-xs flex items-start space-x-2">
                    <Lightbulb className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-cyan-300">Suggested Alternative:</span>
                      <p className="text-slate-300 mt-0.5 font-mono text-[11px]">
                        {finding.suggestedAlternative}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
