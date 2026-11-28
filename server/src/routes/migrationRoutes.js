import express from 'express';
import {
  assessMigration,
  getAssessmentsByProject,
  getAssessmentById,
} from '../controllers/migrationController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/assess', assessMigration);
router.get('/project/:projectId', getAssessmentsByProject);
router.get('/:id', getAssessmentById);

export default router;
