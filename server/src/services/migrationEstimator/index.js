import { ESTIMATION_WEIGHTS } from './weights.js';
import { generateRemediationTasks } from './remediationCatalog.js';

export class MigrationEstimatorService {
  /**
   * Evaluates migration effort and complexity based on schema inputs and lock-in findings
   */
  static assess(inputs = {}) {
    const {
      sourceDatabase = 'mysql',
      targetDatabase = 'postgresql',
      tableCount = 0,
      viewCount = 0,
      procedureCount = 0,
      triggerCount = 0,
      locCount = 0,
      findings = [],
      severityCounts = null,
    } = inputs;

    const src = (sourceDatabase || 'mysql').toLowerCase();
    const tgt = (targetDatabase || 'postgresql').toLowerCase();
    const frictionKey = `${src}->${tgt}`;
    const dialectFriction = ESTIMATION_WEIGHTS.DIALECT_FRICTION[frictionKey] || 1.1;

    // 1. Calculate Schema Object Complexity
    const tableScore = Math.max(0, Number(tableCount) || 0) * ESTIMATION_WEIGHTS.TABLE_WEIGHT;
    const viewScore = Math.max(0, Number(viewCount) || 0) * ESTIMATION_WEIGHTS.VIEW_WEIGHT;
    const procedureScore = Math.max(0, Number(procedureCount) || 0) * ESTIMATION_WEIGHTS.STORED_PROCEDURE_WEIGHT;
    const triggerScore = Math.max(0, Number(triggerCount) || 0) * ESTIMATION_WEIGHTS.TRIGGER_WEIGHT;
    const locScore = Math.floor(Math.max(0, Number(locCount) || 0) / ESTIMATION_WEIGHTS.LOC_PER_POINT);

    // 2. Calculate Findings Complexity
    let findingsScore = 0;
    if (severityCounts) {
      findingsScore =
        (severityCounts.critical || 0) * ESTIMATION_WEIGHTS.FINDING_SEVERITY.critical +
        (severityCounts.high || 0) * ESTIMATION_WEIGHTS.FINDING_SEVERITY.high +
        (severityCounts.medium || 0) * ESTIMATION_WEIGHTS.FINDING_SEVERITY.medium +
        (severityCounts.low || 0) * ESTIMATION_WEIGHTS.FINDING_SEVERITY.low;
    } else if (Array.isArray(findings)) {
      for (const f of findings) {
        const sev = (f.severity || '').toLowerCase();
        findingsScore += ESTIMATION_WEIGHTS.FINDING_SEVERITY[sev] || 0;
      }
    }

    // 3. Aggregate Raw Complexity Score with Dialect Friction
    const rawTotal = (tableScore + viewScore + procedureScore + triggerScore + locScore + findingsScore) * dialectFriction;
    
    // Normalize to 0 - 100 scale (with minimum base of 5 points if any objects exist)
    const basePoints = (tableCount > 0 || findings.length > 0) ? 5 : 0;
    const score = Math.min(100, Math.round(basePoints + Math.min(95, rawTotal)));

    // Categorize
    let category = 'Low';
    if (score >= 81) category = 'Very High';
    else if (score >= 56) category = 'High';
    else if (score >= 26) category = 'Moderate';

    // 4. Estimate Engineering Effort (in Hours and Person-Days)
    const effectivePoints = Math.max(2, score);
    const hoursMin = Math.round(effectivePoints * ESTIMATION_WEIGHTS.HOURS_PER_COMPLEXITY_POINT_MIN);
    const hoursMax = Math.round(effectivePoints * ESTIMATION_WEIGHTS.HOURS_PER_COMPLEXITY_POINT_MAX);

    const personDaysMin = Math.max(1, Math.round(hoursMin / ESTIMATION_WEIGHTS.HOURS_PER_PERSON_DAY));
    const personDaysMax = Math.max(personDaysMin + 1, Math.round(hoursMax / ESTIMATION_WEIGHTS.HOURS_PER_PERSON_DAY));

    // 5. Build Contributing Factors Breakdown
    const contributingFactors = [
      {
        name: 'Schema Tables & Constraints',
        score: Math.round(tableScore),
        maxScore: 35,
        weight: ESTIMATION_WEIGHTS.TABLE_WEIGHT,
        impact: tableScore > 20 ? 'High' : tableScore > 8 ? 'Medium' : 'Low',
        details: `${tableCount} tables identified. Involves foreign key ordering, primary key sequence adjustments, and index translations.`,
      },
      {
        name: 'Procedural Code & Triggers',
        score: Math.round(procedureScore + triggerScore),
        maxScore: 40,
        weight: ESTIMATION_WEIGHTS.STORED_PROCEDURE_WEIGHT,
        impact: (procedureScore + triggerScore) > 15 ? 'Critical' : (procedureScore + triggerScore) > 0 ? 'High' : 'Low',
        details: `${procedureCount} stored procedures and ${triggerCount} triggers. High manual translation friction across dialect procedural engines.`,
      },
      {
        name: 'Vendor-Specific SQL Incompatibilities',
        score: Math.round(findingsScore),
        maxScore: 35,
        weight: 1.0,
        impact: findingsScore > 20 ? 'Critical' : findingsScore > 8 ? 'High' : 'Low',
        details: `${findings.length} lock-in constructs flagged (e.g. UPSERT syntax, non-standard types, proprietary functions).`,
      },
      {
        name: 'Dialect Shift Friction Factor',
        score: Math.round((dialectFriction - 1) * 20),
        maxScore: 10,
        weight: dialectFriction,
        impact: dialectFriction > 1.2 ? 'High' : 'Medium',
        details: `Migrating ${src.toUpperCase()} to ${tgt.toUpperCase()} introduces a ${Math.round((dialectFriction - 1) * 100)}% structural friction coefficient.`,
      },
    ];

    // 6. Remediation Tasks
    const suggestedRemediations = generateRemediationTasks(findings, {
      tableCount,
      procedureCount,
      triggerCount,
    });

    // 7. Transparent Assumptions and Limitations
    const assumptions = [
      'Estimates assume an experienced software engineer or database administrator performing the migration.',
      'Assumes target database is running modern versions (e.g., PostgreSQL 14+, MySQL 8.0+).',
      'Effort ranges include schema conversion, initial data ETL scripting, and unit test verification.',
      'Assumes direct application data-access layer refactoring occurs in parallel.',
    ];

    const limitations = [
      'This estimation engine uses an explainable rule-based scoring heuristic, not an unverified AI/ML predictive black box.',
      'Physical data volume ETL duration (e.g. transferring multi-terabyte datasets across network pipes) is not included.',
      'Application-layer ORM changes (e.g. Hibernate/Prisma queries embedded in code) must be evaluated separately.',
      'Results are preliminary planning aids and do not constitute a guaranteed project deadline or commercial SLA.',
    ];

    return {
      score,
      category,
      estimatedEffort: {
        hoursMin,
        hoursMax,
        personDaysMin,
        personDaysMax,
        confidenceLevel: findings.length > 0 ? 'High' : 'Preliminary',
      },
      contributingFactors,
      suggestedRemediations,
      assumptions,
      limitations,
    };
  }
}
