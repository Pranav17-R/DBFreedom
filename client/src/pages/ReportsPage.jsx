import React, { useState, useEffect } from 'react';
import { projectService, reportService } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import {
  FileSpreadsheet,
  FileDown,
  FolderGit2,
  Calendar,
  CheckCircle2,
  FileText,
  AlertCircle,
} from 'lucide-react';

export function ReportsPage() {
  const [projects, setProjects] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function init() {
      try {
        setLoading(true);
        const [projRes, repRes] = await Promise.all([
          projectService.getProjects(),
          reportService.getReports(),
        ]);

        if (projRes.data?.success) {
          setProjects(projRes.data.projects || []);
        }
        if (repRes.data?.success) {
          setReports(repRes.data.reports || []);
        }
      } catch (err) {
        setError('Failed to load reports.');
      } finally {
        setLoading(false);
      }
    }

    init();
  }, []);

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading report generation history..." />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Audit Reports & Exports</h1>
        <p className="text-sm text-slate-400 mt-1">
          Generate, download, and review professional PDF and CSV reports from your migration audits.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-sm">
          {error}
        </div>
      )}

      {/* Export by Project Section */}
      <div className="glass-panel p-6 rounded-2xl border-slate-800">
        <h3 className="text-base font-bold text-white mb-2">Available Project Exports</h3>
        <p className="text-xs text-slate-400 mb-6">
          Download real-time audit packages containing lock-in findings, remediation checklists, and benchmarks.
        </p>

        {projects.length === 0 ? (
          <EmptyState
            title="No projects available"
            description="Create a project and scan SQL to export migration reports."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((p) => (
              <div
                key={p._id}
                className="p-5 bg-slate-900/60 rounded-xl border border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center space-x-2 text-xs font-mono text-slate-400 uppercase font-semibold">
                    <FolderGit2 className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{p.sourceDatabase} ➔ {p.targetDatabase}</span>
                  </div>
                  <h4 className="text-base font-bold text-white mt-2">{p.name}</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    {p.latestAnalysis
                      ? `${p.latestAnalysis.findingsCount} vendor constructs flagged`
                      : 'No scans run yet'}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800 flex items-center space-x-2">
                  <a
                    href={`/api/reports/project/${p._id}/pdf`}
                    download
                    className="flex-1 flex items-center justify-center space-x-1.5 py-2 bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/30 text-indigo-400 rounded-lg text-xs font-semibold transition"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </a>

                  <a
                    href={`/api/reports/project/${p._id}/csv`}
                    download
                    className="flex-1 flex items-center justify-center space-x-1.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Download CSV</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Report Generation History Audit Log */}
      <div className="glass-panel p-6 rounded-2xl border-slate-800">
        <h3 className="text-base font-bold text-white mb-2">Export Audit History</h3>
        <p className="text-xs text-slate-400 mb-4">
          Record of generated audit exports with snapshot parameters.
        </p>

        {reports.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No reports exported yet. Click "Download PDF" or "Download CSV" above to generate your first audit report.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Report Title</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Flagged Constructs</th>
                  <th className="py-3 px-4 font-semibold">Complexity Score</th>
                  <th className="py-3 px-4 font-semibold">Effort Estimate</th>
                  <th className="py-3 px-4 font-semibold">Benchmark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {reports.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-900/40 transition">
                    <td className="py-3.5 px-4 font-medium text-white flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                      <span>{r.title}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      {r.summarySnapshot?.totalFindings ?? 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {r.summarySnapshot?.complexityScore !== undefined
                        ? `${r.summarySnapshot.complexityScore} / 100`
                        : 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 text-cyan-400">
                      {r.summarySnapshot?.effortDays || 'N/A'}
                    </td>
                    <td className="py-3.5 px-4">
                      {r.summarySnapshot?.hasBenchmarkData ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                          {r.summarySnapshot?.isDemoBenchmark ? 'Demo' : 'Live'}
                        </span>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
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
