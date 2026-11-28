import { MigrationAssessment } from '../models/MigrationAssessment.js';
import { Project } from '../models/Project.js';
import { Analysis } from '../models/Analysis.js';
import { MigrationEstimatorService } from '../services/migrationEstimator/index.js';

export async function assessMigration(req, res, next) {
  try {
    const {
      projectId,
      analysisId,
      tableCount = 0,
      viewCount = 0,
      procedureCount = 0,
      triggerCount = 0,
      locCount = 0,
    } = req.body;

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'Project ID is required.',
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    if (project.ownerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not own this project.',
      });
    }

    let findings = [];
    let severityCounts = null;

    if (analysisId) {
      const analysis = await Analysis.findById(analysisId);
      if (analysis && analysis.ownerId.toString() === req.user.id) {
        findings = analysis.findings || [];
        severityCounts = analysis.summary?.severityCounts || null;
      }
    } else {
      // Check if project has a recent analysis to automatically enrich the assessment
      const latestAnalysis = await Analysis.findOne({ projectId }).sort({ createdAt: -1 });
      if (latestAnalysis) {
        findings = latestAnalysis.findings || [];
        severityCounts = latestAnalysis.summary?.severityCounts || null;
      }
    }

    // Run Migration Estimator Service
    const assessmentResult = MigrationEstimatorService.assess({
      sourceDatabase: project.sourceDatabase,
      targetDatabase: project.targetDatabase,
      tableCount: Number(tableCount) || 0,
      viewCount: Number(viewCount) || 0,
      procedureCount: Number(procedureCount) || 0,
      triggerCount: Number(triggerCount) || 0,
      locCount: Number(locCount) || 0,
      findings,
      severityCounts,
    });

    const assessment = await MigrationAssessment.create({
      ownerId: req.user.id,
      projectId: project._id,
      analysisId: analysisId || null,
      sourceDatabase: project.sourceDatabase,
      targetDatabase: project.targetDatabase,
      inputs: {
        tableCount: Number(tableCount) || 0,
        viewCount: Number(viewCount) || 0,
        procedureCount: Number(procedureCount) || 0,
        triggerCount: Number(triggerCount) || 0,
        locCount: Number(locCount) || 0,
        findingsCount: findings.length,
      },
      score: assessmentResult.score,
      category: assessmentResult.category,
      estimatedEffort: assessmentResult.estimatedEffort,
      contributingFactors: assessmentResult.contributingFactors,
      suggestedRemediations: assessmentResult.suggestedRemediations,
      assumptions: assessmentResult.assumptions,
      limitations: assessmentResult.limitations,
    });

    return res.status(201).json({
      success: true,
      message: 'Migration complexity assessment completed',
      assessment,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAssessmentsByProject(req, res, next) {
  try {
    const { projectId } = req.params;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    if (project.ownerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not own this project.',
      });
    }

    const assessments = await MigrationAssessment.find({ projectId }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: assessments.length,
      assessments,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAssessmentById(req, res, next) {
  try {
    const { id } = req.params;
    const assessment = await MigrationAssessment.findById(id);

    if (!assessment) {
      return res.status(404).json({
        success: false,
        message: 'Assessment not found.',
      });
    }

    if (assessment.ownerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not own this assessment.',
      });
    }

    return res.status(200).json({
      success: true,
      assessment,
    });
  } catch (err) {
    next(err);
  }
}
