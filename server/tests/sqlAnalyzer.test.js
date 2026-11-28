import { describe, it, expect } from 'vitest';
import { SqlAnalyzerService } from '../src/services/sqlAnalyzer/index.js';
import { SqlParser } from '../src/services/sqlAnalyzer/sqlParser.js';

describe('SqlAnalyzerService & Parser Tests', () => {
  describe('Comment Stripping & String Literal Masking (False Positive Prevention)', () => {
    it('should NOT trigger rules when vendor keywords appear inside comments', () => {
      const sqlWithComments = `
        -- AUTO_INCREMENT should not trigger here
        /* ENGINE=InnoDB should not trigger in block comments */
        SELECT id, name FROM users;
      `;
      const result = SqlAnalyzerService.analyze(sqlWithComments, {
        sourceDatabase: 'mysql',
        targetDatabase: 'postgresql',
      });

      expect(result.summary.totalFindings).toBe(0);
      expect(result.summary.lockInRating).toBe('Clean');
    });

    it('should NOT trigger rules when vendor keywords appear inside string literals', () => {
      const sqlWithStringLiteral = `
        INSERT INTO logs (message) VALUES ('Customer set ENGINE=InnoDB and AUTO_INCREMENT in notes');
      `;
      const result = SqlAnalyzerService.analyze(sqlWithStringLiteral, {
        sourceDatabase: 'mysql',
        targetDatabase: 'postgresql',
      });

      expect(result.summary.totalFindings).toBe(0);
      expect(result.summary.lockInRating).toBe('Clean');
    });

    it('should accurately preserve original line numbers when comments exist', () => {
      const multiLineSql = `
        -- Line 1 comment
        /* Line 2 comment
           Line 3 comment */
        CREATE TABLE users (
          id INT AUTO_INCREMENT PRIMARY KEY
        ) ENGINE=InnoDB;
      `;
      const result = SqlAnalyzerService.analyze(multiLineSql, {
        sourceDatabase: 'mysql',
        targetDatabase: 'postgresql',
      });

      expect(result.findings.length).toBeGreaterThan(0);
      const autoIncrementFinding = result.findings.find(f => f.ruleId === 'MYSQL_AUTO_INCREMENT');
      expect(autoIncrementFinding).toBeDefined();
      expect(autoIncrementFinding.lineNumber).toBe(6);
    });
  });

  describe('MySQL Lock-in Detection Rules', () => {
    it('detects MySQL backtick identifier quoting', () => {
      const sql = 'SELECT `id`, `username` FROM `accounts`;';
      const result = SqlAnalyzerService.analyze(sql, { sourceDatabase: 'mysql', targetDatabase: 'postgresql' });

      const backtickFindings = result.findings.filter(f => f.ruleId === 'MYSQL_BACKTICK_QUOTES');
      expect(backtickFindings.length).toBeGreaterThan(0);
      expect(backtickFindings[0].severity).toBe('Low');
      expect(backtickFindings[0].targetRisk).toContain('PostgreSQL');
    });

    it('detects MySQL AUTO_INCREMENT, ENGINE=InnoDB, and TINYINT(1)', () => {
      const sql = `
        CREATE TABLE products (
          id INT AUTO_INCREMENT PRIMARY KEY,
          is_active TINYINT(1) DEFAULT 1
        ) ENGINE=InnoDB;
      `;
      const result = SqlAnalyzerService.analyze(sql, { sourceDatabase: 'mysql', targetDatabase: 'postgresql' });

      const ruleIds = result.findings.map(f => f.ruleId);
      expect(ruleIds).toContain('MYSQL_AUTO_INCREMENT');
      expect(ruleIds).toContain('MYSQL_STORAGE_ENGINE');
      expect(ruleIds).toContain('MYSQL_DISPLAY_WIDTH');
    });

    it('detects ON DUPLICATE KEY UPDATE and REPLACE INTO with Critical severity', () => {
      const sql = `
        INSERT INTO inventory (item_id, count) VALUES (101, 5)
        ON DUPLICATE KEY UPDATE count = count + 5;

        REPLACE INTO sessions (session_id, user_id) VALUES ('sess_123', 42);
      `;
      const result = SqlAnalyzerService.analyze(sql, { sourceDatabase: 'mysql', targetDatabase: 'postgresql' });

      const duplicateKeyFinding = result.findings.find(f => f.ruleId === 'MYSQL_UPSERT_DUPLICATE_KEY');
      expect(duplicateKeyFinding).toBeDefined();
      expect(duplicateKeyFinding.severity).toBe('Critical');

      const replaceFinding = result.findings.find(f => f.ruleId === 'MYSQL_REPLACE_INTO');
      expect(replaceFinding).toBeDefined();
      expect(replaceFinding.severity).toBe('Critical');
    });

    it('detects GROUP_CONCAT and IFNULL proprietary functions', () => {
      const sql = `
        SELECT department_id, GROUP_CONCAT(name), IFNULL(bonus, 0)
        FROM employees
        GROUP BY department_id;
      `;
      const result = SqlAnalyzerService.analyze(sql, { sourceDatabase: 'mysql', targetDatabase: 'postgresql' });

      const ruleIds = result.findings.map(f => f.ruleId);
      expect(ruleIds).toContain('MYSQL_GROUP_CONCAT');
      expect(ruleIds).toContain('MYSQL_IFNULL_FUNC');
    });

    it('detects MySQL stored procedure and delimiter blocks', () => {
      const sql = `
        DELIMITER //
        CREATE PROCEDURE CalculateBonus(IN empId INT)
        BEGIN
          SELECT salary * 0.1 FROM employees WHERE id = empId;
        END //
        DELIMITER ;
      `;
      const result = SqlAnalyzerService.analyze(sql, { sourceDatabase: 'mysql', targetDatabase: 'postgresql' });

      const procFinding = result.findings.find(f => f.ruleId === 'MYSQL_STORED_PROCEDURE');
      expect(procFinding).toBeDefined();
      expect(procFinding.severity).toBe('Critical');
      expect(procFinding.manualVerificationRequired).toBe(true);
    });
  });

  describe('PostgreSQL Lock-in Detection Rules', () => {
    it('detects PostgreSQL SERIAL, JSONB, and ARRAY data types', () => {
      const sql = `
        CREATE TABLE documents (
          id SERIAL PRIMARY KEY,
          payload JSONB,
          tags TEXT[]
        );
      `;
      const result = SqlAnalyzerService.analyze(sql, { sourceDatabase: 'postgresql', targetDatabase: 'mysql' });

      const ruleIds = result.findings.map(f => f.ruleId);
      expect(ruleIds).toContain('PG_SERIAL_TYPE');
      expect(ruleIds).toContain('PG_JSONB_TYPE');
      expect(ruleIds).toContain('PG_ARRAY_TYPE');
    });

    it('detects PostgreSQL ILIKE and RETURNING clauses', () => {
      const sql = `
        INSERT INTO users (name) VALUES ('Alice') RETURNING id;
        SELECT * FROM users WHERE name ILIKE 'ali%';
      `;
      const result = SqlAnalyzerService.analyze(sql, { sourceDatabase: 'postgresql', targetDatabase: 'mysql' });

      const returningFinding = result.findings.find(f => f.ruleId === 'PG_RETURNING_CLAUSE');
      expect(returningFinding).toBeDefined();
      expect(returningFinding.severity).toBe('Critical');

      const ilikeFinding = result.findings.find(f => f.ruleId === 'PG_ILIKE_OPERATOR');
      expect(ilikeFinding).toBeDefined();
      expect(ilikeFinding.severity).toBe('Medium');
    });
  });

  describe('Boundary & Edge Cases', () => {
    it('handles empty input cleanly', () => {
      const result = SqlAnalyzerService.analyze('', { sourceDatabase: 'mysql' });
      expect(result.findings).toEqual([]);
      expect(result.summary.totalFindings).toBe(0);
      expect(result.summary.lockInRating).toBe('Clean');
    });

    it('handles whitespace-only input cleanly', () => {
      const result = SqlAnalyzerService.analyze('   \n\n\t  ', { sourceDatabase: 'mysql' });
      expect(result.findings).toEqual([]);
      expect(result.summary.riskScore).toBe(0);
    });

    it('handles standard ANSI SQL with zero findings', () => {
      const standardSql = `
        CREATE TABLE customers (
          id INTEGER PRIMARY KEY,
          first_name VARCHAR(50) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        SELECT id, first_name FROM customers WHERE id = 1;
      `;
      const result = SqlAnalyzerService.analyze(standardSql, { sourceDatabase: 'mysql', targetDatabase: 'postgresql' });
      expect(result.summary.totalFindings).toBe(0);
      expect(result.summary.lockInRating).toBe('Clean');
    });
  });
});
