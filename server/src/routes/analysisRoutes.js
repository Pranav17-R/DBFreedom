import express from 'express';
import {
  createAnalysis,
  getAnalysesByProject,
  getAnalysisById,
} from '../controllers/analysisController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { apiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/', apiLimiter, createAnalysis);
router.get('/project/:projectId', getAnalysesByProject);
router.get('/:id', getAnalysisById);

export default router;
