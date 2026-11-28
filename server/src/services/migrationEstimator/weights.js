/**
 * Transparent weighting model for Migration Complexity Estimation
 * All weights are calibrated heuristics based on real-world database migration workloads.
 */

export const ESTIMATION_WEIGHTS = {
  // Schema Object Weights
  TABLE_WEIGHT: 1.5,
  VIEW_WEIGHT: 2.0,
  STORED_PROCEDURE_WEIGHT: 9.0, // High effort due to procedural dialect differences
  TRIGGER_WEIGHT: 7.5,
  LOC_PER_POINT: 250, // 1 complexity point per 250 lines of procedural SQL

  // Finding Severity Weights (from automated lock-in scan)
  FINDING_SEVERITY: {
    critical: 7.0,
    high: 4.0,
    medium: 2.0,
    low: 0.5,
    informational: 0.0,
  },

  // Cross-Database Migration Friction Factor
  DIALECT_FRICTION: {
    'mysql->postgresql': 1.1,
    'postgresql->mysql': 1.25, // Downgrading JSONB, custom types, array types adds friction
    'mysql->sqlite': 1.35,     // SQLite missing alter table features and stored procedures
    'postgresql->sqlite': 1.4,
    'sqlite->postgresql': 1.05,
    'sqlite->mysql': 1.05,
  },

  // Effort Conversion Constants
  HOURS_PER_COMPLEXITY_POINT_MIN: 1.2,
  HOURS_PER_COMPLEXITY_POINT_MAX: 2.4,
  HOURS_PER_PERSON_DAY: 8,
};
