import express from 'express';
import {
  testConnection,
  runBenchmark,
  getBenchmarksByProject,
  getBenchmarkById,
} from '../controllers/benchmarkController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/test-connection', testConnection);
router.post('/run', runBenchmark);
router.get('/project/:projectId', getBenchmarksByProject);
router.get('/:id', getBenchmarkById);

export default router;
