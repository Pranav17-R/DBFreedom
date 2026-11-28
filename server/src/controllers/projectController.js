import { Project } from '../models/Project.js';
import { Analysis } from '../models/Analysis.js';
import { MigrationAssessment } from '../models/MigrationAssessment.js';
import { BenchmarkRun } from '../models/BenchmarkRun.js';
import { Report } from '../models/Report.js';

export async function createProject(req, res, next) {
  try {
    const { name, description, sourceDatabase, targetDatabase } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Project name is required.',
      });
    }

    const project = await Project.create({
      ownerId: req.user.id,
      name: name.trim(),
      description: (description || '').trim(),
      sourceDatabase: (sourceDatabase || 'mysql').toLowerCase(),
      targetDatabase: (targetDatabase || 'postgresql').toLowerCase(),
    });

    return res.status(201).json({
      success: true,
      message: 'Project created successfully',
      project,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjects(req, res, next) {
  try {
    const projects = await Project.find({ ownerId: req.user.id }).sort({ updatedAt: -1 });

    // Optionally include latest scan summary for each project
    const projectSummaries = await Promise.all(
      projects.map(async (p) => {
        const latestAnalysis = await Analysis.findOne({ projectId: p._id }).sort({ createdAt: -1 });
        const latestAssessment = await MigrationAssessment.findOne({ projectId: p._id }).sort({ createdAt: -1 });
        return {
          ...p.toObject(),
          latestAnalysis: latestAnalysis ? {
            id: latestAnalysis._id,
            findingsCount: latestAnalysis.summary?.totalFindings || 0,
            riskScore: latestAnalysis.summary?.riskScore || 0,
            rating: latestAnalysis.summary?.lockInRating || 'Clean',
            createdAt: latestAnalysis.createdAt,
          } : null,
          latestAssessment: latestAssessment ? {
            id: latestAssessment._id,
            score: latestAssessment.score,
            category: latestAssessment.category,
            effortDays: `${latestAssessment.estimatedEffort?.personDaysMin}-${latestAssessment.estimatedEffort?.personDaysMax} days`,
          } : null,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: projectSummaries.length,
      projects: projectSummaries,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjectById(req, res, next) {
  try {
    const { id } = req.params;
    const project = await Project.findById(id);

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

    return res.status(200).json({
      success: true,
      project,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProject(req, res, next) {
  try {
    const { id } = req.params;
    const { name, description, sourceDatabase, targetDatabase, status } = req.body;

    const project = await Project.findById(id);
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

    if (name) project.name = name.trim();
    if (description !== undefined) project.description = description.trim();
    if (sourceDatabase) project.sourceDatabase = sourceDatabase.toLowerCase();
    if (targetDatabase) project.targetDatabase = targetDatabase.toLowerCase();
    if (status) project.status = status;

    await project.save();

    return res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      project,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteProject(req, res, next) {
  try {
    const { id } = req.params;
    const project = await Project.findById(id);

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

    // Cascade delete associated records
    await Promise.all([
      Project.findByIdAndDelete(id),
      Analysis.deleteMany({ projectId: id }),
      MigrationAssessment.deleteMany({ projectId: id }),
      BenchmarkRun.deleteMany({ projectId: id }),
      Report.deleteMany({ projectId: id }),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Project and all associated scan data deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}
