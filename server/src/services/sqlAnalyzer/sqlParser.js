/**
 * SQL Parser Utility
 * Prepares raw SQL scripts for rule evaluation:
 * - Strips single-line and multiline comments without shifting line numbers
 * - Masks string literals to prevent false positives from text inside quotes
 * - Extracts lines and provides line-number context
 */

export class SqlParser {
  /**
   * Cleans SQL text: comments are replaced with spaces/newlines to preserve line numbers,
   * string literals are masked so keyword searches don't trigger false positives.
   * Returns { sanitizedSql, originalLines, maskedLines }
   */
  static prepareSql(rawSql) {
    if (!rawSql || typeof rawSql !== 'string') {
      return { sanitizedSql: '', originalLines: [], maskedLines: [] };
    }

    const originalLines = rawSql.split(/\r?\n/);

    // Step 1: Strip multiline comments /* ... */ while preserving newlines
    let withoutMultiComments = rawSql.replace(/\/\*[\s\S]*?\*\//g, (match) => {
      const newlineCount = (match.match(/\n/g) || []).length;
      return '\n'.repeat(newlineCount);
    });

    // Step 2: Strip single-line comments -- ... and # ... (MySQL support # comment)
    let withoutComments = withoutMultiComments.replace(/(--|#)[^\r\n]*/g, (match) => {
      return ' '.repeat(match.length);
    });

    // Step 3: Mask string literals ('...' and "...") with whitespace of same length
    // so character positions and line numbers remain aligned, but text contents are neutral.
    // Handles escaped quotes: '' in SQL or \'
    let maskedSql = withoutComments.replace(/'(?:''|\\'|[^'])*'/g, (match) => {
      const newlineCount = (match.match(/\n/g) || []).length;
      return "'" + ' '.repeat(Math.max(0, match.length - 2 - newlineCount)) + '\n'.repeat(newlineCount) + "'";
    });

    const maskedLines = maskedSql.split(/\r?\n/);

    return {
      sanitizedSql: maskedSql,
      originalLines,
      maskedLines,
    };
  }

  /**
   * Helper to extract a clean snippet around a specific line number
   */
  static extractSnippet(originalLines, lineNumber, context = 1) {
    if (!originalLines || originalLines.length === 0) return '';
    const idx = Math.max(0, lineNumber - 1);
    const start = Math.max(0, idx - context);
    const end = Math.min(originalLines.length - 1, idx + context);

    return originalLines.slice(start, end + 1).join('\n').trim();
  }
}
