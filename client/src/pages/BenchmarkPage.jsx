import React, { useState, useEffect } from 'react';
import { projectService, benchmarkService } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatCard } from '../components/StatCard.jsx';
import {
  Activity,
  Zap,
  Clock,
  ShieldAlert,
  Play,
  FolderGit2,
  AlertCircle,
  Database,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';

export function BenchmarkPage() {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [databaseType, setDatabaseType] = useState('postgresql');
  const [isDemo, setIsDemo] = useState(true);
  const [iterations, setIterations] = useState(200);
  const [concurrency, setConcurrency] = useState(5);

  const [benchmarkRun, setBenchmarkRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function init() {
      try {
        setLoading(true);
        const res = await projectService.getProjects();
        if (res.data?.success) {
          const list = res.data.projects || [];
          setProjects(list);
          if (list.length > 0) {
            setSelectedProjectId(list[0]._id);
            setDatabaseType(list[0].targetDatabase || 'postgresql');

            // Load existing benchmark run if available
            const bRes = await benchmarkService.getBenchmarksByProject(list[0]._id);
            if (bRes.data?.success && bRes.data.benchmarks?.length > 0) {
              setBenchmarkRun(bRes.data.benchmarks[0]);
            }
          }
        }
      } catch (err) {
        setError('Failed to load project details');
      } finally {
        setLoading(false);
      }
    }

    init();
  }, []);

  const handleRunBenchmark = async (e) => {
    e.preventDefault();
    if (!selectedProjectId) return;

    setError('');
    setRunning(true);

    try {
      const res = await benchmarkService.runBenchmark({
        projectId: selectedProjectId,
        databaseType,
        isDemo,
        iterations: Number(iterations),
        concurrency: Number(concurrency),
      });

      if (res.data?.success) {
        setBenchmarkRun(res.data.benchmarkRun);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Benchmark execution failed.');
    } finally {
      setRunning(false);
    }
  };

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading benchmark environment..." />;
  }

  // Format chart data from query breakdown
  const chartData = (benchmarkRun?.results?.queriesBreakdown || []).map((q) => ({
    query: q.queryType,
    latency: q.avgLatencyMs,
    qps: q.opsPerSec,
  }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Performance Benchmarker</h1>
          <p className="text-sm text-slate-400 mt-1">
            Evaluate cross-database throughput and query latencies under controlled synthetic workloads.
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
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center space-x-3 text-rose-400 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Benchmark Execution Config */}
      <div className="glass-panel p-6 rounded-2xl border-slate-800">
        <h3 className="text-base font-bold text-white mb-2">Test Suite Configuration</h3>
        <p className="text-xs text-slate-400 mb-6">
          Execute controlled queries (Index Lookups, Range Scans, Multi-table Joins, Batch Inserts).
        </p>

        <form onSubmit={handleRunBenchmark} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Target DBMS</label>
              <select
                value={databaseType}
                onChange={(e) => setDatabaseType(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 uppercase"
              >
                <option value="postgresql">PostgreSQL</option>
                <option value="mysql">MySQL</option>
                <option value="sqlite">SQLite</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Iterations per query</label>
              <input
                type="number"
                min="50"
                max="1000"
                value={iterations}
                onChange={(e) => setIterations(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Concurrency</label>
              <input
                type="number"
                min="1"
                max="20"
                value={concurrency}
                onChange={(e) => setConcurrency(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Demo Mode Toggle */}
            <div className="flex flex-col justify-end">
              <label className="flex items-center space-x-2.5 p-2 bg-slate-900/80 border border-slate-800 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDemo}
                  onChange={(e) => setIsDemo(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 bg-slate-800 border-slate-700"
                />
                <span className="text-xs font-semibold text-slate-200">
                  Run in Demo Mode
                </span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500">
              {isDemo ? (
                <span className="text-cyan-400 font-medium">
                  ✓ Demo Mode: Simulates calibrated measurements safely without external credentials
                </span>
              ) : (
                <span className="text-amber-400 font-medium">
                  ⚠ Live DB: Restricted strictly to localhost to prevent SSRF
                </span>
              )}
            </span>

            <button
              type="submit"
              disabled={running}
              className="flex items-center space-x-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 transition"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{running ? 'Benchmarking...' : 'Execute Benchmark'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Benchmark Results */}
      {benchmarkRun && (
        <div className="space-y-6">
          {/* Prominent Demo Notice */}
          {benchmarkRun.isDemo && (
            <div className="p-4 bg-cyan-950/30 border border-cyan-800/40 rounded-2xl flex items-center space-x-3 text-cyan-300 text-xs">
              <ShieldAlert className="w-5 h-5 shrink-0 text-cyan-400" />
              <div>
                <span className="font-bold">SIMULATED BENCHMARK MODE:</span>{' '}
                {benchmarkRun.disclaimer}
              </div>
            </div>
          )}

          {/* Metrics Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard
              title="Average Latency"
              value={`${benchmarkRun.results?.latencyAvgMs} ms`}
              subtitle={`Min: ${benchmarkRun.results?.latencyMinMs} ms`}
              icon={Clock}
              color="indigo"
            />
            <StatCard
              title="P95 Latency"
              value={`${benchmarkRun.results?.latencyP95Ms} ms`}
              subtitle={`Max: ${benchmarkRun.results?.latencyMaxMs} ms`}
              icon={Activity}
              color="amber"
            />
            <StatCard
              title="Throughput (QPS)"
              value={`${benchmarkRun.results?.throughputQps} ops/s`}
              subtitle="Parameterized OLTP workload"
              icon={Zap}
              color="emerald"
            />
            <StatCard
              title="Success Rate"
              value={`${benchmarkRun.results?.successRate}%`}
              subtitle={`${benchmarkRun.results?.totalQueries} queries executed`}
              icon={Database}
              color="cyan"
            />
          </div>

          {/* Chart & Query Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart */}
            <div className="glass-panel p-6 rounded-2xl border-slate-800">
              <h3 className="text-base font-bold text-white mb-2">Query Latency Profile</h3>
              <p className="text-xs text-slate-400 mb-6">
                Execution duration across query workload types (milliseconds).
              </p>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="query" stroke="#64748B" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Bar dataKey="latency" name="Avg Latency (ms)" fill="#6366F1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Query Breakdown Table */}
            <div className="glass-panel p-6 rounded-2xl border-slate-800">
              <h3 className="text-base font-bold text-white mb-2">Query Suite Breakdown</h3>
              <p className="text-xs text-slate-400 mb-4">Detailed metrics for each synthetic test query.</p>

              <div className="space-y-3">
                {(benchmarkRun.results?.queriesBreakdown || []).map((q, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-200">{q.description}</div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        Suite: {q.queryType}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono font-bold text-cyan-400">{q.avgLatencyMs} ms</div>
                      <div className="text-[10px] text-slate-400">{q.opsPerSec} QPS</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
