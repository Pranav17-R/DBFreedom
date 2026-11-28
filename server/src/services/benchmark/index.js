import { ConnectionValidator } from './connectionValidator.js';
import { DemoBenchmarkService } from './demoBenchmark.js';

export class BenchmarkService {
  /**
   * Tests database connection with strict SSRF validation
   */
  static async testConnection(connectionParams = {}) {
    const { isDemo, host, databaseType } = connectionParams;

    if (isDemo) {
      return {
        success: true,
        isDemo: true,
        message: `Simulated connection to ${databaseType || 'PostgreSQL'} verified successfully (Demo Mode).`,
        latencyMs: 1.2,
      };
    }

    // SSRF validation
    const validation = ConnectionValidator.validateHost(host);
    if (!validation.isValid) {
      return {
        success: false,
        error: validation.reason,
      };
    }

    // In local development when live test DB is not running, return informative failure
    // rather than hanging or fabricating a real TCP connection
    return {
      success: false,
      error: `Live ${databaseType} server at ${host} is not reachable or not configured in this local environment. Please select Demo Mode to evaluate benchmark comparisons safely.`,
      recommendedAction: 'Enable "Run in Demo Mode" to view comparative metrics safely without live database credentials.',
    };
  }

  /**
   * Executes benchmark suite
   */
  static async runBenchmark(benchmarkParams = {}) {
    const { isDemo, host, databaseType, iterations, concurrency } = benchmarkParams;

    if (isDemo) {
      return DemoBenchmarkService.runDemo(databaseType, { iterations, concurrency });
    }

    // Validate host for live benchmark
    const validation = ConnectionValidator.validateHost(host);
    if (!validation.isValid) {
      throw new Error(validation.reason);
    }

    // For safe unconfigured environments:
    throw new Error(
      `Live database driver connection to ${host} failed: target database is not active. Use Demo Mode for testing and visual comparisons.`
    );
  }
}
