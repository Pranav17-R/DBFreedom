import { SqlParser } from './sqlParser.js';
import { mysqlRules } from './rules/mysqlRules.js';
import { postgresRules } from './rules/postgresRules.js';
import { sqliteRules } from './rules/sqliteRules.js';

export class SqlAnalyzerService {
  /**
   * Retrieves active rule sets according to source and target database configurations
   */
  static getRules(sourceDb = 'mysql', targetDb = 'postgresql') {
    const src = (sourceDb || '').toLowerCase();
    const tgt = (targetDb || '').toLowerCase();

    const rules = [];

    if (src === 'mysql') {
      rules.push(...mysqlRules);
    } else if (src === 'postgresql' || src === 'postgres') {
      rules.push(...postgresRules);
    } else if (src === 'sqlite') {
      rules.push(...sqliteRules);
    } else {
      // Default: inspect both MySQL and Postgres rules
      rules.push(...mysqlRules, ...postgresRules);
    }

    return rules;
  }

  /**
   * Analyzes SQL script for vendor lock-in constructs
   */
  static analyze(rawSql, options = {}) {
    const {
      sourceDatabase = 'mysql',
      targetDatabase = 'postgresql',
      fileName = 'script.sql',
    } = options;

    if (!rawSql || typeof rawSql !== 'string' || !rawSql.trim()) {
      return {
        findings: [],
        inputMetadata: {
          fileName,
          fileSize: 0,
          lineCount: 0,
          statementCount: 0,
        },
        summary: {
          totalFindings: 0,
          severityCounts: { critical: 0, high: 0, medium: 0, low: 0, informational: 0 },
          riskScore: 0,
          lockInRating: 'Clean',
        },
        sqlPreview: '',
      };
    }

    const { sanitizedSql, originalLines, maskedLines } = SqlParser.prepareSql(rawSql);
    const activeRules = this.getRules(sourceDatabase, targetDatabase);

    const findings = [];
    const seenMatches = new Set(); // Prevent duplicate match on same line for same rule

    // Iterate through active rules and search in the masked SQL
    for (const rule of activeRules) {
      // Line-by-line evaluation to pinpoint accurate line numbers
      for (let i = 0; i < maskedLines.length; i++) {
        const line = maskedLines[i];
        const lineNumber = i + 1;

        // Reset regex state if global
        rule.pattern.lastIndex = 0;
        let match;
        while ((match = rule.pattern.exec(line)) !== null) {
          const matchKey = `${rule.id}:${lineNumber}:${match[0]}`;
          if (!seenMatches.has(matchKey)) {
            seenMatches.add(matchKey);

            const snippet = SqlParser.extractSnippet(originalLines, lineNumber, 1);
            findings.push({
              ruleId: rule.id,
              title: rule.title,
              matchedSnippet: match[0],
              lineNumber,
              vendor: rule.vendor,
              severity: rule.severity,
              category: rule.category,
              explanation: rule.explanation,
              targetRisk: rule.targetRisk,
              suggestedAlternative: rule.suggestedAlternative,
              confidence: rule.confidence,
              manualVerificationRequired: rule.manualVerificationRequired,
              contextSnippet: snippet,
            });
          }
          // Avoid infinite loops if zero-width match
          if (match.index === rule.pattern.lastIndex) {
            rule.pattern.lastIndex++;
          }
        }
      }
    }

    // Sort findings by line number, then severity
    const severityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3, Informational: 4 };
    findings.sort((a, b) => {
      if (a.lineNumber !== b.lineNumber) return a.lineNumber - b.lineNumber;
      return (severityOrder[a.severity] ?? 5) - (severityOrder[b.severity] ?? 5);
    });

    // Compute summary metrics
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0, informational: 0 };
    for (const f of findings) {
      const sev = f.severity.toLowerCase();
      if (severityCounts[sev] !== undefined) {
        severityCounts[sev]++;
      }
    }

    // Calculate transparent risk score: 0 to 100
    const rawScore =
      severityCounts.critical * 25 +
      severityCounts.high * 12 +
      severityCounts.medium * 5 +
      severityCounts.low * 2;
    const riskScore = Math.min(100, rawScore);

    let lockInRating = 'Clean';
    if (riskScore > 80) lockInRating = 'Severe Vendor Lock-in';
    else if (riskScore > 50) lockInRating = 'High Lock-in';
    else if (riskScore > 20) lockInRating = 'Moderate Lock-in';
    else if (riskScore > 0) lockInRating = 'Low Lock-in';

    // Count approximate statements (semicolons outside masked comments)
    const statementCount = (sanitizedSql.match(/;/g) || []).length || 1;

    return {
      findings,
      inputMetadata: {
        fileName,
        fileSize: Buffer.byteLength(rawSql, 'utf8'),
        lineCount: originalLines.length,
        statementCount,
      },
      summary: {
        totalFindings: findings.length,
        severityCounts,
        riskScore,
        lockInRating,
      },
      sqlPreview: originalLines.slice(0, 30).join('\n'),
    };
  }
}
