import { stringify } from 'csv-stringify/sync';

export class CsvReportBuilder {
  /**
   * Generates a structured CSV report of project lock-in findings and assessment
   */
  static generate(data = {}) {
    const { project, analysis, assessment, benchmark } = data;

    const rows = [];

    // Header Meta Section
    rows.push(['DBFreedom Database Migration & Lock-In Audit Report']);
    rows.push(['Generated At', new Date().toISOString()]);
    rows.push(['Project Name', project?.name || 'Untitled Project']);
    rows.push(['Source Database', (project?.sourceDatabase || 'mysql').toUpperCase()]);
    rows.push(['Target Database', (project?.targetDatabase || 'postgresql').toUpperCase()]);
    rows.push([]);

    // Migration Assessment Summary
    if (assessment) {
      rows.push(['--- MIGRATION EFFORT ASSESSMENT ---']);
      rows.push(['Complexity Score', `${assessment.score} / 100`]);
      rows.push(['Complexity Category', assessment.category]);
      rows.push([
        'Estimated Effort Range',
        `${assessment.estimatedEffort?.personDaysMin || 0} - ${assessment.estimatedEffort?.personDaysMax || 0} Person-Days (${assessment.estimatedEffort?.hoursMin || 0} - ${assessment.estimatedEffort?.hoursMax || 0} Hours)`,
      ]);
      rows.push(['Confidence', assessment.estimatedEffort?.confidenceLevel || 'N/A']);
      rows.push([]);
    }

    // Benchmark Run Summary (if present)
    if (benchmark) {
      rows.push(['--- DATABASE BENCHMARK SUMMARY ---']);
      rows.push(['Database Type', benchmark.databaseType?.toUpperCase() || 'N/A']);
      rows.push(['Benchmark Mode', benchmark.isDemo ? 'SIMULATED (DEMO MODE)' : 'LIVE EXECUTION']);
      rows.push(['Average Latency (ms)', benchmark.results?.latencyAvgMs || 'N/A']);
      rows.push(['P95 Latency (ms)', benchmark.results?.latencyP95Ms || 'N/A']);
      rows.push(['Throughput (QPS)', benchmark.results?.throughputQps || 'N/A']);
      rows.push(['Success Rate', `${benchmark.results?.successRate || 0}%`]);
      rows.push([]);
    }

    // Detailed Findings Section
    rows.push(['--- DETECTED VENDOR LOCK-IN FINDINGS ---']);
    rows.push([
      'Line Number',
      'Rule Identifier',
      'Title',
      'Severity',
      'Vendor',
      'Category',
      'Matched Construct',
      'Compatibility Risk',
      'Suggested Alternative',
      'Manual Review Required',
    ]);

    const findings = analysis?.findings || [];
    if (findings.length === 0) {
      rows.push(['None', 'N/A', 'No vendor-specific lock-in constructs detected', 'Informational', 'N/A', 'N/A', '', 'Full standard ANSI compatibility', '', 'No']);
    } else {
      for (const f of findings) {
        rows.push([
          f.lineNumber,
          f.ruleId,
          f.title,
          f.severity,
          f.vendor,
          f.category,
          f.matchedSnippet,
          f.targetRisk,
          f.suggestedAlternative || 'None',
          f.manualVerificationRequired ? 'Yes' : 'No',
        ]);
      }
    }

    return stringify(rows);
  }
}
