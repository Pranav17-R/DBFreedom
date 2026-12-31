# DBFreedom — Database Vendor Lock-In Detection & Migration Assessment Toolkit

DBFreedom is a full-stack MERN application that analyzes SQL scripts for database vendor lock-in risks, estimates migration complexity between database management systems (DBMSs), benchmarks database operations safely, and generates exportable audit reports.

## Demo video

[![Watch the 20-second demo](assets/demo-poster.jpg)](assets/demo.mp4)

▶ [Watch the 20-second demo video](assets/demo.mp4) · Music: Happy Beats / Business Moves by ende.app (CC BY 4.0)

---

## 🛠 Technology Stack

- **Frontend**: React 19, Vite, React Router 7, Tailwind CSS 4, Recharts, Lucide Icons, Axios
- **Backend**: Node.js, Express.js (REST API architecture)
- **Application Database**: MongoDB with Mongoose
- **Authentication**: JWT, bcryptjs password hashing, protected routes, ownership checks
- **Analysis Engine**: Pure JavaScript AST/Regex tokenizer with comment stripping and string literal masking
- **Reporting**: PDFKit (binary PDF generator), csv-stringify (tabular data)
- **Testing**: Vitest, Supertest

---

## 📁 Project Structure

```
DBFreedom/
├── client/                     # React Frontend (Vite)
│   ├── src/
│   │   ├── components/         # Reusable UI (Sidebar, Navbar, Badges, Cards, Spinners)
│   │   ├── context/            # AuthContext (JWT session management)
│   │   ├── layouts/            # DashboardLayout (Route protection)
│   │   ├── pages/              # Landing, Login, Register, Dashboard, Projects, Analysis,
│   │   │                       # Migration, Benchmark, Reports, Settings
│   │   ├── services/           # Axios API client
│   │   ├── App.jsx             # React Router routing
│   │   ├── main.jsx            # Entry point
│   │   └── index.css           # Tailwind CSS styles & glassmorphism
│   ├── package.json
│   └── vite.config.js
│
├── server/                     # Express REST API & Engine
│   ├── src/
│   │   ├── config/             # Environment & MongoDB connection
│   │   ├── controllers/        # Auth, Projects, Analysis, Migration, Benchmark, Reports
│   │   ├── middleware/         # JWT Auth, Ownership check, Rate limiting, Error handler
│   │   ├── models/             # Mongoose Schemas (User, Project, Analysis, etc.)
│   │   ├── routes/             # REST API routes
│   │   ├── services/
│   │   │   ├── sqlAnalyzer/    # Parser, comment stripping, dialect rules
│   │   │   ├── migrationEstimator/ # Transparent weights, scoring, remediation catalog
│   │   │   ├── benchmark/      # SSRF validation, demo simulation, query metrics
│   │   │   └── reportGenerator/# PDF and CSV streaming builders
│   │   ├── app.js              # Express app configuration
│   │   └── server.js           # HTTP listener
│   ├── tests/                  # Automated test suites
│   └── package.json
│
├── docs/                       # API.md, ARCHITECTURE.md
├── .env.example                # Documented configuration variables
├── package.json                # Root package scripts
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js**: v18+ (tested on Node v22)
- **MongoDB**: Active MongoDB instance on `127.0.0.1:27017`

### 2. Environment Configuration
Copy `.env.example` to `server/.env`:
```bash
cp .env.example server/.env
```
Default local variables:
```ini
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/dbfreedom
JWT_SECRET=dbfreedom_super_secret_jwt_development_key_change_in_production_2026
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
BENCHMARK_ALLOWED_HOSTS=localhost,127.0.0.1
```

### 3. Installation
Install server dependencies:
```bash
cd server
npm install
```

Install client dependencies:
```bash
cd ../client
npm install
```

### 4. Running the Application Locally
In terminal 1 (Start Server):
```bash
cd server
npm run dev
# Server will run on http://localhost:5000
```

In terminal 2 (Start Client):
```bash
cd client
npm run dev
# Web application will open on http://localhost:5173
```

### 5. Running Automated Tests
Run Vitest unit and integration tests:
```bash
cd server
npm test
```
All 47 tests will execute across SQL analysis, migration estimation, benchmark security, auth, ownership isolation, and report generation.

---

## 🔒 Security & Safety Controls

1. **SSRF Defense**: Live benchmark connections are strictly restricted to the `BENCHMARK_ALLOWED_HOSTS` whitelist (`localhost`, `127.0.0.1`). Cloud metadata IP (`169.254.169.254`) is blocked.
2. **Resource Ownership Isolation**: Every protected resource verifies `req.user.id === resource.ownerId`. User B cannot read, modify, or export User A's data.
3. **No Arbitrary SQL Execution**: The analyzer does not execute uploaded SQL scripts against live databases.
4. **Brute Force & DoS Throttling**: Rate limiting is applied to authentication and analysis endpoints.
5. **No Secret Leaks**: Stack traces and database passwords are never exposed in production responses.

---

## 📊 Core Workflow

1. **Register & Log In**: Access the developer dashboard.
2. **Create Project**: Set up a migration pair (e.g. `MySQL` to `PostgreSQL`).
3. **Scan SQL**: Paste legacy DDL or choose from built-in sample presets.
4. **Inspect Findings**: Review flagged constructs, line numbers, explanations, and alternative code snippets.
5. **Estimate Effort**: Compute person-days and view the prioritized remediation roadmap.
6. **Benchmark Performance**: Toggle **Demo Mode** to compare synthetic query latencies and throughput.
7. **Export Reports**: Download executive PDF or tabular CSV audit records.
