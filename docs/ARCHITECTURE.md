# DBFreedom Architecture & Design Document

## 1. Architectural Overview
DBFreedom is designed as a modular MERN full-stack application for detecting database vendor lock-in risks, estimating migration complexity, and comparing cross-DBMS operations.

```
+-------------------------------------------------------------------------+
|                              React Frontend                             |
|  - Vite + React 19 + React Router 7 + Tailwind CSS 4 + Recharts        |
|  - Pages: Dashboard, Projects, Analysis, Migration, Benchmark, Reports  |
+------------------------------------+------------------------------------+
                                     |
                                HTTP / REST
                                     |
+------------------------------------+------------------------------------+
|                         Express REST API                                |
|  - JWT Authentication & Bcrypt Hashing                                  |
|  - Rate Limiting, Helmet Headers, CORS Control                          |
|  - Strict Project & Resource Ownership Isolation                        |
+-----------------+-------------------+-------------------+---------------+
                  |                   |                   |
        +---------+-------+   +-------+---------+ +-------+---------+
        |   SQL Analyzer  |   | Effort Estimator| | Benchmark Engine|
        | - Comment Strip |   | - Rule Weights  | | - SSRF Shield   |
        | - Literal Mask  |   | - Dialect Loss  | | - Demo Baseline |
        | - Dialect Rules |   | - Person-Days   | | - Latency / QPS |
        +-----------------+   +-----------------+ +-----------------+
                  |                   |                   |
+-----------------+-------------------+-------------------+---------------+
|                        MongoDB Application Store                        |
|  - Users, Projects, Analyses, Assessments, BenchmarkRuns, Reports       |
+-------------------------------------------------------------------------+
```

## 2. Core Modules
### 2.1 SQL Lock-in Detection Engine (`src/services/sqlAnalyzer`)
- **False-Positive Prevention**:
  * Strips block `/* ... */` and line `--` comments while preserving newline count to keep line numbers 100% synchronized.
  * Masks string literals `'...'` so that keywords enclosed inside string data are not falsely flagged.
- **Rule Engine**:
  * MySQL: Backticks, `AUTO_INCREMENT`, `ENGINE=...`, `TINYINT(1)`, inline `ENUM`, `ON DUPLICATE KEY UPDATE`, `REPLACE INTO`, `GROUP_CONCAT`, `IFNULL`, `DELIMITER` stored procedures.
  * PostgreSQL: `SERIAL`, `JSONB`, `BYTEA`, array data types `TEXT[]`, `ILIKE`, `RETURNING`, `GENERATE_SERIES`, `PL/pgSQL`.
  * SQLite: `AUTOINCREMENT`, `PRAGMA`.

### 2.2 Explainable Migration Estimator (`src/services/migrationEstimator`)
- Heuristic point formula:
  $$\text{Points} = (\text{Tables} \times 1.5 + \text{Procedures} \times 9.0 + \text{Triggers} \times 7.5 + \text{FindingsScore}) \times \text{Friction}$$
- Categories:
  * Low (0 - 25)
  * Moderate (26 - 55)
  * High (56 - 80)
  * Very High (81 - 100)
- Conversion to engineering hours and person-days (8 hours/day).
- Concrete remediation checklist with priorities (P1 Blocker, P2 High, P3 Medium).

### 2.3 Safe Benchmark Module (`src/services/benchmark`)
- **SSRF Protection**:
  * Target host is verified against `BENCHMARK_ALLOWED_HOSTS` whitelist (`localhost`, `127.0.0.1`).
  * Cloud instance metadata IP `169.254.169.254` is permanently blocked.
  * Arbitrary user SQL execution is disallowed; only controlled parameter tests are supported.
- **Demo Mode**:
  * Out of the box, users can execute synthetic realistic benchmark runs for PostgreSQL, MySQL, and SQLite.
  * Results are explicitly labelled `isDemo: true` with standard disclaimers.

### 2.4 Report Generator (`src/services/reportGenerator`)
- Streams PDF documents generated with `pdfkit` containing executive summaries, score gauges, findings breakdown, remediation roadmaps, and caveats.
- Streams CSV documents generated with `csv-stringify` for tabular engineering audits.

## 3. Security Review
1. **Passwords**: Hashed with `bcryptjs` (salt rounds = 10).
2. **Secrets**: Centralized in `env.js`, loaded from `.env`, never checked into git.
3. **Authorization**: All private endpoints enforce `req.user.id === resource.ownerId`. User B cannot read, modify, or export User A's data.
4. **Input Sanitization**: Request body size limited to 5MB, oversized SQL inputs (>2MB) return HTTP 413.
