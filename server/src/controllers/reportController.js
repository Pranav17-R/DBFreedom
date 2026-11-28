import { Report } from '../models/Report.js';
import { Project } from '../models/Project.js';
import { Analysis } from '../models/Analysis.js';
import { MigrationAssessment } from '../models/MigrationAssessment.js';
import { BenchmarkRun } from '../models/BenchmarkRun.js';
import { PdfReportBuilder } from '../services/reportGenerator/pdfBuilder.js';
import { CsvReportBuilder } from '../services/reportGenerator/csvBuilder.js';

async function aggregateProjectAuditData(projectId, userId) {
  const project = await Project.findById(projectId);
  if (!project) {
    const error = new Error('Project not found');
    error.statusCode = 404;
    throw error;
  }

  if (project.ownerId.toString() !== userId) {
    const error = new Error('Access denied. You do not own this project.');
    error.statusCode = 403;
    throw error;
  }

  const [analysis, assessment, benchmark] = await Promise.all([
    Analysis.findOne({ projectId }).sort({ createdAt: -1 }),
    MigrationAssessment.findOne({ projectId }).sort({ createdAt: -1 }),
    BenchmarkRun.findOne({ projectId }).sort({ createdAt: -1 }),
  ]);

  return { project, analysis, assessment, benchmark };
}

export async function getReports(req, res, next) {
  try {
    const { projectId } = req.query;
    const filter = { ownerId: req.user.id };
    if (projectId) filter.projectId = projectId;

    const reports = await Report.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (err) {
    next(err);
  }
}

export async function exportPdfReport(req, res, next) {
  try {
    const { projectId } = req.params;
    const auditData = await aggregateProjectAuditData(projectId, req.user.id);

    const pdfBuffer = await PdfReportBuilder.generate(auditData);

    // Save report generation event to audit log
    await Report.create({
      ownerId: req.user.id,
      projectId: auditData.project._id,
      title: `${auditData.project.name} Audit Report (PDF)`,
      reportType: 'full_audit',
      summarySnapshot: {
        sourceDatabase: auditData.project.sourceDatabase,
        targetDatabase: auditData.project.targetDatabase,
        totalFindings: auditData.analysis?.summary?.totalFindings || 0,
        criticalFindings: auditData.analysis?.summary?.severityCounts?.critical || 0,
        complexityScore: auditData.assessment?.score || 0,
        effortDays: `${auditData.assessment?.estimatedEffort?.personDaysMin || 0}-${auditData.assessment?.estimatedEffort?.personDaysMax || 0} days`,
        hasBenchmarkData: Boolean(auditData.benchmark),
        isDemoBenchmark: Boolean(auditData.benchmark?.isDemo),
      },
    });

    const safeName = auditData.project.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `DBFreedom_${safeName}_Report_${Date.now()}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    return res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function exportCsvReport(req, res, next) {
  try {
    const { projectId } = req.params;
    const auditData = await aggregateProjectAuditData(projectId, req.user.id);

    const csvContent = CsvReportBuilder.generate(auditData);

    // Save report generation event
    await Report.create({
      ownerId: req.user.id,
      projectId: auditData.project._id,
      title: `${auditData.project.name} Audit Report (CSV)`,
      reportType: 'full_audit',
      summarySnapshot: {
        sourceDatabase: auditData.project.sourceDatabase,
        targetDatabase: auditData.project.targetDatabase,
        totalFindings: auditData.analysis?.summary?.totalFindings || 0,
        criticalFindings: auditData.analysis?.summary?.severityCounts?.critical || 0,
        complexityScore: auditData.assessment?.score || 0,
        effortDays: `${auditData.assessment?.estimatedEffort?.personDaysMin || 0}-${auditData.assessment?.estimatedEffort?.personDaysMax || 0} days`,
        hasBenchmarkData: Boolean(auditData.benchmark),
        isDemoBenchmark: Boolean(auditData.benchmark?.isDemo),
      },
    });

    const safeName = auditData.project.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `DBFreedom_${safeName}_Findings_${Date.now()}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    return res.send(csvContent);
  } catch (err) {
    next(err);
  }
}
