import express from 'express';
import {
  getReports,
  exportPdfReport,
  exportCsvReport,
} from '../controllers/reportController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', getReports);
router.get('/project/:projectId/pdf', exportPdfReport);
router.get('/project/:projectId/csv', exportCsvReport);

export default router;
