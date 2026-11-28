import { describe, it, expect } from 'vitest';
import { ConnectionValidator } from '../src/services/benchmark/connectionValidator.js';
import { DemoBenchmarkService } from '../src/services/benchmark/demoBenchmark.js';
import { BenchmarkService } from '../src/services/benchmark/index.js';

describe('Benchmark Security & SSRF Protection Tests', () => {
  it('blocks AWS/GCP cloud metadata IP 169.254.169.254 strictly', () => {
    const check = ConnectionValidator.validateHost('169.254.169.254');
    expect(check.isValid).toBe(false);
    expect(check.reason).toContain('cloud instance metadata');
  });

  it('blocks internal/external un-whitelisted hosts to prevent network port scanning', () => {
    const check = ConnectionValidator.validateHost('192.168.1.100');
    expect(check.isValid).toBe(false);
    expect(check.reason).toContain('SSRF protection engaged');
  });

  it('allows approved localhost and 127.0.0.1 targets', () => {
    const checkLocalhost = ConnectionValidator.validateHost('localhost');
    expect(checkLocalhost.isValid).toBe(true);

    const checkLoopback = ConnectionValidator.validateHost('127.0.0.1');
    expect(checkLoopback.isValid).toBe(true);
  });

  it('produces transparently labelled results in Demo Mode with valid metrics', () => {
    const demo = DemoBenchmarkService.runDemo('postgresql', { iterations: 100 });

    expect(demo.isDemo).toBe(true);
    expect(demo.databaseType).toBe('postgresql');
    expect(demo.disclaimer).toContain('Simulated benchmark');
    expect(demo.results.latencyAvgMs).toBeGreaterThan(0);
    expect(demo.results.throughputQps).toBeGreaterThan(0);
    expect(demo.results.queriesBreakdown.length).toBeGreaterThan(0);
  });

  it('handles testConnection gracefully in demo mode', async () => {
    const result = await BenchmarkService.testConnection({
      databaseType: 'mysql',
      isDemo: true,
    });

    expect(result.success).toBe(true);
    expect(result.isDemo).toBe(true);
    expect(result.message).toContain('verified successfully (Demo Mode)');
  });
});
