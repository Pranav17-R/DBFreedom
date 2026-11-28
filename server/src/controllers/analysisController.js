import { Analysis } from '../models/Analysis.js';
import { Project } from '../models/Project.js';
import { SqlAnalyzerService } from '../services/sqlAnalyzer/index.js';

const MAX_SQL_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

export async function createAnalysis(req, res, next) {
  try {
    const { projectId, sqlContent, sourceDatabase, targetDatabase, fileName } = req.body;

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'Project ID is required.',
      });
    }

    if (!sqlContent || typeof sqlContent !== 'string' || !sqlContent.trim()) {
      return res.status(400).json({
        success: false,
        message: 'SQL content cannot be empty.',
      });
    }

    // Oversized input safeguard
    const byteSize = Buffer.byteLength(sqlContent, 'utf8');
    if (byteSize > MAX_SQL_SIZE_BYTES) {
      return res.status(413).json({
        success: false,
        message: `SQL input exceeds maximum allowed size of 2MB (received ${(byteSize / (1024 * 1024)).toFixed(2)} MB).`,
      });
    }

    // Verify project exists and user owns it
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

    const srcDb = (sourceDatabase || project.sourceDatabase || 'mysql').toLowerCase();
    const tgtDb = (targetDatabase || project.targetDatabase || 'postgresql').toLowerCase();

    // Run Analyzer
    const analysisResult = SqlAnalyzerService.analyze(sqlContent, {
      sourceDatabase: srcDb,
      targetDatabase: tgtDb,
      fileName: fileName || 'script.sql',
    });

    // Persist Analysis Record
    const analysis = await Analysis.create({
      ownerId: req.user.id,
      projectId: project._id,
      sourceDatabase: srcDb,
      targetDatabase: tgtDb,
      inputMetadata: analysisResult.inputMetadata,
      sqlPreview: analysisResult.sqlPreview,
      findings: analysisResult.findings,
      summary: analysisResult.summary,
      status: 'completed',
    });

    return res.status(201).json({
      success: true,
      message: 'SQL scan completed successfully',
      analysis,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAnalysesByProject(req, res, next) {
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

    const analyses = await Analysis.find({ projectId }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: analyses.length,
      analyses,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAnalysisById(req, res, next) {
  try {
    const { id } = req.params;
    const analysis = await Analysis.findById(id);

    if (!analysis) {
      return res.status(404).json({
        success: false,
        message: 'Analysis record not found.',
      });
    }

    if (analysis.ownerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not own this analysis.',
      });
    }

    return res.status(200).json({
      success: true,
      analysis,
    });
  } catch (err) {
    next(err);
  }
}
