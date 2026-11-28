/**
 * Catalog of recommended remediation tasks based on detected lock-in characteristics
 */

export function generateRemediationTasks(findings = [], schemaInputs = {}) {
  const tasks = [];
  const rulesEncountered = new Set(findings.map(f => f.ruleId));

  // Stored Procedures remediation
  if (rulesEncountered.has('MYSQL_STORED_PROCEDURE') || schemaInputs.procedureCount > 0) {
    tasks.push({
      category: 'Procedural Logic',
      title: 'Rewrite Procedural Routines to PL/pgSQL',
      description: 'Audit and convert MySQL DELIMITER stored procedures into PostgreSQL CREATE OR REPLACE FUNCTION routines with LANGUAGE plpgsql.',
      priority: 'P1 - Blocker',
      effortEstimate: `${Math.max(2, Math.ceil((schemaInputs.procedureCount || 1) * 1.5))} - ${Math.max(4, Math.ceil((schemaInputs.procedureCount || 1) * 3))} days`,
    });
  }

  // Upsert / ON DUPLICATE KEY UPDATE remediation
  if (rulesEncountered.has('MYSQL_UPSERT_DUPLICATE_KEY') || rulesEncountered.has('MYSQL_REPLACE_INTO')) {
    tasks.push({
      category: 'DML Syntax',
      title: 'Refactor Upsert Queries to ON CONFLICT DO UPDATE',
      description: 'Replace proprietary MySQL ON DUPLICATE KEY UPDATE and REPLACE INTO statements with ANSI standard PostgreSQL ON CONFLICT (unique_cols) DO UPDATE SET.',
      priority: 'P1 - Blocker',
      effortEstimate: '1 - 2 days',
    });
  }

  // Storage Engine & DDL cleanups
  if (rulesEncountered.has('MYSQL_STORAGE_ENGINE')) {
    tasks.push({
      category: 'Schema DDL',
      title: 'Strip ENGINE Clauses & Table Options',
      description: 'Remove ENGINE=InnoDB and ENGINE=MyISAM declarations from table creation scripts. PostgreSQL uses a unified relational storage engine.',
      priority: 'P2 - High',
      effortEstimate: '2 - 4 hours',
    });
  }

  // AUTO_INCREMENT to IDENTITY / SERIAL
  if (rulesEncountered.has('MYSQL_AUTO_INCREMENT')) {
    tasks.push({
      category: 'Data Types & Sequences',
      title: 'Migrate AUTO_INCREMENT to GENERATED AS IDENTITY',
      description: 'Convert integer primary key columns with AUTO_INCREMENT to PostgreSQL standard GENERATED ALWAYS AS IDENTITY or SERIAL types.',
      priority: 'P2 - High',
      effortEstimate: '0.5 - 1 day',
    });
  }

  // Inline ENUMs
  if (rulesEncountered.has('MYSQL_INLINE_ENUM')) {
    tasks.push({
      category: 'Data Types',
      title: 'Extract Inline ENUMs to Standalone Types or CHECK Constraints',
      description: 'Declare CREATE TYPE <enum_name> AS ENUM (...) prior to table creation, or use VARCHAR columns with CHECK (col IN (...)).',
      priority: 'P2 - High',
      effortEstimate: '0.5 - 1 day',
    });
  }

  // Aggregate functions (GROUP_CONCAT)
  if (rulesEncountered.has('MYSQL_GROUP_CONCAT')) {
    tasks.push({
      category: 'Functions & Queries',
      title: 'Replace GROUP_CONCAT with STRING_AGG',
      description: 'Update application query repositories: replace GROUP_CONCAT(col SEPARATOR \',\') with STRING_AGG(col, \',\').',
      priority: 'P3 - Medium',
      effortEstimate: '4 - 8 hours',
    });
  }

  // Dialect-wide testing task (always included)
  tasks.push({
    category: 'Verification & Testing',
    title: 'Automated Schema & Query Regression Test Suite',
    description: 'Execute end-to-end integration test suite against target database staging instance with populated test datasets.',
    priority: 'P2 - High',
    effortEstimate: `${Math.max(2, Math.ceil((schemaInputs.tableCount || 5) * 0.4))} - ${Math.max(4, Math.ceil((schemaInputs.tableCount || 5) * 0.8))} days`,
  });

  return tasks;
}
