import { config } from '../../config/env.js';

export class ConnectionValidator {
  /**
   * Validates target host to strictly prevent SSRF and internal network scanning
   */
  static validateHost(host) {
    if (!host || typeof host !== 'string') {
      return { isValid: false, reason: 'Target host is required.' };
    }

    const cleanHost = host.trim().toLowerCase();

    // Block cloud metadata services
    if (cleanHost === '169.254.169.254' || cleanHost.includes('metadata.google.internal')) {
      return {
        isValid: false,
        reason: 'Security violation: Access to cloud instance metadata service is prohibited.',
      };
    }

    // Check against configured allowed host whitelist
    const allowed = config.benchmark.allowedHosts;
    const isWhitelisted = allowed.includes(cleanHost) || (allowed.includes('*') && config.env === 'development');

    if (!isWhitelisted) {
      return {
        isValid: false,
        reason: `Target host "${cleanHost}" is not in the trusted benchmark whitelist (${allowed.join(', ')}). SSRF protection engaged.`,
      };
    }

    return { isValid: true, host: cleanHost };
  }

  /**
   * Validates connection parameters without exposing credentials in logs
   */
  static sanitizeConfig(dbConfig = {}) {
    const { databaseType, host, port, databaseName, isDemo } = dbConfig;
    return {
      databaseType: (databaseType || 'postgresql').toLowerCase(),
      host: host || 'localhost',
      port: port ? parseInt(port, 10) : (databaseType === 'mysql' ? 3306 : 5432),
      databaseName: databaseName || 'benchmark_db',
      isDemo: Boolean(isDemo),
    };
  }
}
