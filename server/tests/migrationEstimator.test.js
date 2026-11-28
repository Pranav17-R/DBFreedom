import { describe, it, expect } from 'vitest';
import { MigrationEstimatorService } from '../src/services/migrationEstimator/index.js';

describe('MigrationEstimatorService Tests', () => {
  it('returns Low complexity category for clean, small schemas', () => {
    const assessment = MigrationEstimatorService.assess({
      sourceDatabase: 'mysql',
      targetDatabase: 'postgresql',
      tableCount: 2,
      viewCount: 0,
      procedureCount: 0,
      triggerCount: 0,
      findings: [],
    });

    expect(assessment.score).toBeLessThanOrEqual(25);
    expect(assessment.category).toBe('Low');
    expect(assessment.estimatedEffort.hoursMin).toBeGreaterThan(0);
    expect(assessment.estimatedEffort.personDaysMin).toBeGreaterThanOrEqual(1);
    expect(assessment.assumptions.length).toBeGreaterThan(0);
    expect(assessment.limitations.length).toBeGreaterThan(0);
  });

  it('correctly scales score into Moderate category when moderate findings exist', () => {
    const assessment = MigrationEstimatorService.assess({
      sourceDatabase: 'mysql',
      targetDatabase: 'postgresql',
      tableCount: 15,
      viewCount: 2,
      procedureCount: 1,
      triggerCount: 0,
      findings: [
        { severity: 'Medium', ruleId: 'MYSQL_AUTO_INCREMENT' },
        { severity: 'Medium', ruleId: 'MYSQL_STORAGE_ENGINE' },
      ],
    });

    expect(assessment.score).toBeGreaterThan(25);
    expect(['Moderate', 'High']).toContain(assessment.category);
  });

  it('assigns Very High category for heavy procedural code and critical lock-in', () => {
    const assessment = MigrationEstimatorService.assess({
      sourceDatabase: 'mysql',
      targetDatabase: 'postgresql',
      tableCount: 50,
      viewCount: 10,
      procedureCount: 12,
      triggerCount: 8,
      locCount: 5000,
      severityCounts: {
        critical: 5,
        high: 12,
        medium: 20,
        low: 10,
      },
    });

    expect(assessment.score).toBeGreaterThanOrEqual(80);
    expect(assessment.category).toBe('Very High');
    expect(assessment.estimatedEffort.personDaysMin).toBeGreaterThan(10);
  });

  it('generates prioritized remediation checklist corresponding to identified blockers', () => {
    const assessment = MigrationEstimatorService.assess({
      sourceDatabase: 'mysql',
      targetDatabase: 'postgresql',
      tableCount: 10,
      procedureCount: 3,
      findings: [
        { severity: 'Critical', ruleId: 'MYSQL_STORED_PROCEDURE' },
        { severity: 'Critical', ruleId: 'MYSQL_UPSERT_DUPLICATE_KEY' },
        { severity: 'High', ruleId: 'MYSQL_STORAGE_ENGINE' },
      ],
    });

    const remediationTitles = assessment.suggestedRemediations.map(r => r.title);
    expect(remediationTitles.some(t => t.includes('Procedural Routines'))).toBe(true);
    expect(remediationTitles.some(t => t.includes('ON CONFLICT'))).toBe(true);
    expect(remediationTitles.some(t => t.includes('ENGINE'))).toBe(true);
  });

  it('gracefully handles empty/missing inputs without crashing', () => {
    const assessment = MigrationEstimatorService.assess({});

    expect(assessment.score).toBeDefined();
    expect(assessment.score).toBeGreaterThanOrEqual(0);
    expect(assessment.estimatedEffort.hoursMin).toBeGreaterThan(0);
    expect(Array.isArray(assessment.contributingFactors)).toBe(true);
  });
});
