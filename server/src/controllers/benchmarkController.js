import { BenchmarkRun } from '../models/BenchmarkRun.js';
import { Project } from '../models/Project.js';
import { BenchmarkService } from '../services/benchmark/index.js';

export async function testConnection(req, res, next) {
  try {
    const { databaseType, host, port, isDemo } = req.body;

    const result = await BenchmarkService.testConnection({
      databaseType,
      host,
      port,
      isDemo: Boolean(isDemo),
    });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.error,
        recommendedAction: result.recommendedAction,
      });
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      isDemo: result.isDemo,
      latencyMs: result.latencyMs,
    });
  } catch (err) {
    next(err);
  }
}

export async function runBenchmark(req, res, next) {
  try {
    const {
      projectId,
      databaseType,
      isDemo = true, // Default to safe demo mode for local out-of-the-box experience
      host = 'localhost',
      port,
      iterations = 200,
      concurrency = 5,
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

    const targetDb = databaseType || project.targetDatabase || 'postgresql';

    // Execute safe benchmark (Demo or validated connection)
    const benchmarkResult = await BenchmarkService.runBenchmark({
      databaseType: targetDb,
      isDemo: Boolean(isDemo),
      host,
      port,
      iterations: Number(iterations) || 200,
      concurrency: Number(concurrency) || 5,
    });

    const run = await BenchmarkRun.create({
      ownerId: req.user.id,
      projectId: project._id,
      databaseType: targetDb,
      isDemo: benchmarkResult.isDemo,
      label: benchmarkResult.label,
      configurationMetadata: benchmarkResult.configurationMetadata,
      results: benchmarkResult.results,
      disclaimer: benchmarkResult.disclaimer,
      status: 'completed',
    });

    return res.status(201).json({
      success: true,
      message: `Benchmark execution completed ${benchmarkResult.isDemo ? '(Simulated Demo Mode)' : ''}`,
      benchmarkRun: run,
    });
  } catch (err) {
    next(err);
  }
}

export async function getBenchmarksByProject(req, res, next) {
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

    const benchmarks = await BenchmarkRun.find({ projectId }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: benchmarks.length,
      benchmarks,
    });
  } catch (err) {
    next(err);
  }
}

export async function getBenchmarkById(req, res, next) {
  try {
    const { id } = req.params;
    const run = await BenchmarkRun.findById(id);

    if (!run) {
      return res.status(404).json({
        success: false,
        message: 'Benchmark record not found.',
      });
    }

    if (run.ownerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not own this benchmark run.',
      });
    }

    return res.status(200).json({
      success: true,
      benchmarkRun: run,
    });
  } catch (err) {
    next(err);
  }
}
