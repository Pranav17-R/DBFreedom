# DBFreedom REST API Specification

Base URL: `http://localhost:5000/api`

---

## 1. System Health
### `GET /api/health`
Returns system health, uptime, and database connectivity.
- **Auth**: None
- **Response**: `200 OK`
```json
{
  "status": "healthy",
  "service": "DBFreedom API Service",
  "timestamp": "2026-10-26T23:55:00.000Z",
  "uptimeSeconds": 1420,
  "database": {
    "status": "connected",
    "connected": true
  },
  "version": "1.0.0"
}
```

---

## 2. Authentication
### `POST /api/auth/register`
Creates a new user account.
- **Auth**: None (Rate limited: 30 requests/15m)
- **Body**:
```json
{
  "name": "Alice Engineer",
  "email": "alice@dbfreedom.dev",
  "password": "SecretPassword123!"
}
```
- **Response**: `201 Created`

### `POST /api/auth/login`
Authenticates a user and returns a signed JWT.
- **Auth**: None (Rate limited)
- **Body**:
```json
{
  "email": "alice@dbfreedom.dev",
  "password": "SecretPassword123!"
}
```
- **Response**: `200 OK`
```json
{
  "success": true,
  "token": "eyJhbGciOi...",
  "user": {
    "id": "671da123...",
    "name": "Alice Engineer",
    "email": "alice@dbfreedom.dev",
    "role": "user"
  }
}
```

### `GET /api/auth/me`
Retrieves authenticated user profile.
- **Auth**: `Bearer <token>`
- **Response**: `200 OK`

---

## 3. Projects
### `GET /api/projects`
Lists all projects owned by the authenticated user.
- **Auth**: `Bearer <token>`

### `POST /api/projects`
Creates a new migration project.
- **Auth**: `Bearer <token>`
- **Body**:
```json
{
  "name": "Billing Platform Modernization",
  "description": "Migrating MySQL billing schema to PostgreSQL",
  "sourceDatabase": "mysql",
  "targetDatabase": "postgresql"
}
```

### `GET /api/projects/:id`
Fetches a single project by ID (verifies ownership).
- **Auth**: `Bearer <token>`

### `PATCH /api/projects/:id`
Updates project properties (verifies ownership).
- **Auth**: `Bearer <token>`

### `DELETE /api/projects/:id`
Deletes a project and cascade deletes all associated scans, assessments, benchmarks, and reports.
- **Auth**: `Bearer <token>`

---

## 4. SQL Lock-In Analysis
### `POST /api/analysis`
Executes rule-based AST/regex syntax analysis on provided SQL script.
- **Auth**: `Bearer <token>`
- **Body**:
```json
{
  "projectId": "671da123...",
  "sqlContent": "CREATE TABLE `users` (id INT AUTO_INCREMENT PRIMARY KEY) ENGINE=InnoDB;",
  "fileName": "schema.sql"
}
```
- **Response**: `201 Created`
```json
{
  "success": true,
  "analysis": {
    "summary": {
      "totalFindings": 3,
      "riskScore": 42,
      "lockInRating": "Moderate Lock-in"
    },
    "findings": [
      {
        "ruleId": "MYSQL_AUTO_INCREMENT",
        "title": "AUTO_INCREMENT Primary Key Attribute",
        "lineNumber": 1,
        "severity": "Medium",
        "targetRisk": "PostgreSQL uses GENERATED AS IDENTITY or SERIAL",
        "suggestedAlternative": "Use GENERATED ALWAYS AS IDENTITY"
      }
    ]
  }
}
```

---

## 5. Migration Effort Assessment
### `POST /api/migration/assess`
Calculates transparent complexity points, person-days, and remediations.
- **Auth**: `Bearer <token>`
- **Body**:
```json
{
  "projectId": "671da123...",
  "analysisId": "671da456...",
  "tableCount": 15,
  "procedureCount": 3,
  "triggerCount": 1
}
```
- **Response**: `201 Created`

---

## 6. Performance Benchmarking
### `POST /api/benchmark/run`
Executes benchmark suite (Demo mode or live with strict SSRF validation).
- **Auth**: `Bearer <token>`
- **Body**:
```json
{
  "projectId": "671da123...",
  "databaseType": "postgresql",
  "isDemo": true,
  "iterations": 200,
  "concurrency": 5
}
```
- **Response**: `201 Created`

---

## 7. Audit Reports
### `GET /api/reports/project/:projectId/pdf`
Streams generated binary PDF audit report.
- **Auth**: `Bearer <token>`
- **Headers**: `Content-Type: application/pdf`

### `GET /api/reports/project/:projectId/csv`
Streams generated tabular CSV findings export.
- **Auth**: `Bearer <token>`
- **Headers**: `Content-Type: text/csv`
