import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';

describe('DBFreedom End-to-End REST API Integration Tests', () => {
  let user1Token;
  let user1Id;
  let user2Token;
  let user2Id;
  let user1ProjectId;
  let user1AnalysisId;

  beforeAll(async () => {
    // Connect to test database in local MongoDB
    await connectDB('mongodb://127.0.0.1:27017/dbfreedom_test');
    // Clear collections for clean test run
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
  });

  afterAll(async () => {
    // Cleanup test database
    if (mongoose.connection.readyState === 1) {
      const collections = mongoose.connection.collections;
      for (const key in collections) {
        await collections[key].deleteMany({});
      }
    }
    await disconnectDB();
  });

  describe('1. Health Check Endpoint', () => {
    it('GET /api/health returns healthy status and DB status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('healthy');
      expect(res.body.database.connected).toBe(true);
    });
  });

  describe('2. Authentication & User Registration', () => {
    it('registers user 1 successfully', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Engineer',
          email: 'alice@dbfreedom.dev',
          password: 'SecretPassword123!',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toBe('alice@dbfreedom.dev');

      user1Token = res.body.token;
      user1Id = res.body.user.id;
    });

    it('rejects duplicate email registration', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Imposter',
          email: 'alice@dbfreedom.dev',
          password: 'SecretPassword123!',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('already exists');
    });

    it('rejects passwords under 6 characters', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Short Pass',
          email: 'short@dbfreedom.dev',
          password: '123',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('at least 6 characters');
    });

    it('registers user 2 for authorization isolation tests', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Bob Auditor',
          email: 'bob@dbfreedom.dev',
          password: 'BobSecurePassword123!',
        });

      expect(res.status).toBe(201);
      user2Token = res.body.token;
      user2Id = res.body.user.id;
    });

    it('logs in successfully with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'alice@dbfreedom.dev',
          password: 'SecretPassword123!',
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
    });

    it('rejects login with invalid password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'alice@dbfreedom.dev',
          password: 'WrongPassword!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('fetches profile with valid JWT (GET /api/auth/me)', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('alice@dbfreedom.dev');
    });

    it('rejects protected routes without JWT', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });
  });

  describe('3. Project Management & Cross-User Isolation', () => {
    it('creates a project for user 1', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          name: 'Billing Platform Modernization',
          description: 'Migrating MySQL billing schema to PostgreSQL 16',
          sourceDatabase: 'mysql',
          targetDatabase: 'postgresql',
        });

      expect(res.status).toBe(201);
      expect(res.body.project.name).toBe('Billing Platform Modernization');
      user1ProjectId = res.body.project._id;
    });

    it('user 1 can view their own project', async () => {
      const res = await request(app)
        .get(`/api/projects/${user1ProjectId}`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.project.name).toBe('Billing Platform Modernization');
    });

    it('SECURITY: User 2 CANNOT read User 1 project (403 Forbidden)', async () => {
      const res = await request(app)
        .get(`/api/projects/${user1ProjectId}`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Access denied');
    });

    it('SECURITY: User 2 CANNOT update User 1 project (403 Forbidden)', async () => {
      const res = await request(app)
        .patch(`/api/projects/${user1ProjectId}`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ name: 'Hacked Name' });

      expect(res.status).toBe(403);
    });

    it('SECURITY: User 2 CANNOT delete User 1 project (403 Forbidden)', async () => {
      const res = await request(app)
        .delete(`/api/projects/${user1ProjectId}`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(403);
    });
  });

  describe('4. SQL Lock-In Analysis Workflow', () => {
    it('runs SQL analysis on user 1 project and persists findings', async () => {
      const sqlToScan = `
        CREATE TABLE \`invoices\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`amount\` DECIMAL(10,2) NOT NULL,
          \`is_paid\` TINYINT(1) DEFAULT 0,
          \`status\` ENUM('draft', 'sent', 'paid')
        ) ENGINE=InnoDB;

        INSERT INTO \`invoices\` (\`id\`, \`amount\`) VALUES (1, 150.00)
        ON DUPLICATE KEY UPDATE \`amount\` = 150.00;
      `;

      const res = await request(app)
        .post('/api/analysis')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          projectId: user1ProjectId,
          sqlContent: sqlToScan,
          fileName: 'schema_v1.sql',
        });

      expect(res.status).toBe(201);
      expect(res.body.analysis.findings.length).toBeGreaterThan(0);
      expect(res.body.analysis.summary.lockInRating).toBeDefined();

      user1AnalysisId = res.body.analysis._id;
    });

    it('rejects empty SQL analysis submission with 400', async () => {
      const res = await request(app)
        .post('/api/analysis')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          projectId: user1ProjectId,
          sqlContent: '   ',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('empty');
    });

    it('SECURITY: User 2 CANNOT run analysis on User 1 project (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/analysis')
        .set('Authorization', `Bearer ${user2Token}`)
        .send({
          projectId: user1ProjectId,
          sqlContent: 'SELECT 1;',
        });

      expect(res.status).toBe(403);
    });
  });

  describe('5. Migration Effort Assessment Workflow', () => {
    it('generates migration assessment based on project analysis', async () => {
      const res = await request(app)
        .post('/api/migration/assess')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          projectId: user1ProjectId,
          analysisId: user1AnalysisId,
          tableCount: 8,
          procedureCount: 2,
        });

      expect(res.status).toBe(201);
      expect(res.body.assessment.score).toBeGreaterThan(0);
      expect(res.body.assessment.category).toBeDefined();
      expect(res.body.assessment.suggestedRemediations.length).toBeGreaterThan(0);
    });

    it('SECURITY: User 2 CANNOT generate assessment for User 1 project', async () => {
      const res = await request(app)
        .post('/api/migration/assess')
        .set('Authorization', `Bearer ${user2Token}`)
        .send({
          projectId: user1ProjectId,
          tableCount: 10,
        });

      expect(res.status).toBe(403);
    });
  });

  describe('6. Performance Benchmark Workflow (Demo Mode)', () => {
    it('runs demo benchmark and persists results', async () => {
      const res = await request(app)
        .post('/api/benchmark/run')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          projectId: user1ProjectId,
          databaseType: 'postgresql',
          isDemo: true,
          iterations: 150,
        });

      expect(res.status).toBe(201);
      expect(res.body.benchmarkRun.isDemo).toBe(true);
      expect(res.body.benchmarkRun.results.latencyAvgMs).toBeGreaterThan(0);
      expect(res.body.benchmarkRun.disclaimer).toContain('Simulated');
    });
  });

  describe('7. Report Generation & Export (PDF & CSV)', () => {
    it('exports PDF report with application/pdf header', async () => {
      const res = await request(app)
        .get(`/api/reports/project/${user1ProjectId}/pdf`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toBe('application/pdf');
      expect(res.body.length).toBeGreaterThan(100);
    });

    it('exports CSV report with text/csv header', async () => {
      const res = await request(app)
        .get(`/api/reports/project/${user1ProjectId}/csv`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toContain('DBFreedom Database Migration & Lock-In Audit Report');
      expect(res.text).toContain('Billing Platform Modernization');
    });

    it('SECURITY: User 2 CANNOT export User 1 report to PDF (403 Forbidden)', async () => {
      const res = await request(app)
        .get(`/api/reports/project/${user1ProjectId}/pdf`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(403);
    });

    it('SECURITY: User 2 CANNOT export User 1 report to CSV (403 Forbidden)', async () => {
      const res = await request(app)
        .get(`/api/reports/project/${user1ProjectId}/csv`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(403);
    });
  });
});
