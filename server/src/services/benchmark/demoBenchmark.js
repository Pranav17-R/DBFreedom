export class DemoBenchmarkService {
  /**
   * Generates realistic, standardized benchmark metrics for demonstration and comparative planning
   */
  static runDemo(databaseType = 'postgresql', options = {}) {
    const dbType = (databaseType || 'postgresql').toLowerCase();
    const iterations = Math.min(500, Math.max(50, options.iterations || 200));

    let latencyBase = 1.8;
    let throughputBase = 850;

    if (dbType === 'mysql') {
      latencyBase = 2.1;
      throughputBase = 720;
    } else if (dbType === 'sqlite') {
      latencyBase = 0.9;
      throughputBase = 1200;
    }

    // Benchmark test suites
    const queries = [
      {
        queryType: 'PK_LOOKUP',
        description: 'Single-row Primary Key Lookup (SELECT * WHERE id = ?)',
        avgLatencyMs: Number((latencyBase * 0.45).toFixed(2)),
        opsPerSec: Math.round(throughputBase * 1.6),
        status: 'success',
        samplesCount: iterations,
      },
      {
        queryType: 'INDEXED_SCAN',
        description: 'Indexed Range Scan (SELECT * WHERE status = ? AND created_at > ?)',
        avgLatencyMs: Number((latencyBase * 0.85).toFixed(2)),
        opsPerSec: Math.round(throughputBase * 1.1),
        status: 'success',
        samplesCount: iterations,
      },
      {
        queryType: 'JOIN_AGGREGATION',
        description: '2-Table Join with GROUP BY & SUM() aggregate',
        avgLatencyMs: Number((latencyBase * 1.75).toFixed(2)),
        opsPerSec: Math.round(throughputBase * 0.65),
        status: 'success',
        samplesCount: iterations,
      },
      {
        queryType: 'BATCH_INSERT',
        description: 'Transactional Parameterized Batch Insert (10 records)',
        avgLatencyMs: Number((latencyBase * 2.1).toFixed(2)),
        opsPerSec: Math.round(throughputBase * 0.5),
        status: 'success',
        samplesCount: iterations,
      },
    ];

    const avgLatency = Number(
      (queries.reduce((acc, q) => acc + q.avgLatencyMs, 0) / queries.length).toFixed(2)
    );
    const minLatency = Number((queries[0].avgLatencyMs * 0.7).toFixed(2));
    const p95Latency = Number((avgLatency * 1.65).toFixed(2));
    const maxLatency = Number((avgLatency * 2.3).toFixed(2));
    const throughputQps = Math.round(
      queries.reduce((acc, q) => acc + q.opsPerSec, 0) / queries.length
    );

    return {
      databaseType: dbType,
      isDemo: true,
      label: `Simulated ${dbType.toUpperCase()} Performance Baseline`,
      configurationMetadata: {
        databaseName: `demo_${dbType}_db`,
        host: 'localhost (simulated)',
        port: dbType === 'mysql' ? 3306 : dbType === 'sqlite' ? 0 : 5432,
        iterations,
        concurrency: options.concurrency || 5,
        querySuite: 'standard_oltp_mix',
      },
      results: {
        latencyMinMs: minLatency,
        latencyAvgMs: avgLatency,
        latencyP95Ms: p95Latency,
        latencyMaxMs: maxLatency,
        throughputQps,
        successRate: 100,
        totalQueries: iterations * queries.length,
        failedQueries: 0,
        queriesBreakdown: queries,
      },
      disclaimer: 'Simulated benchmark measurements for planning and comparative analysis only. No connection established to live external database.',
      status: 'completed',
    };
  }
}
