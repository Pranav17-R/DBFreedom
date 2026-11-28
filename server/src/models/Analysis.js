import mongoose from 'mongoose';

const findingSchema = new mongoose.Schema(
  {
    ruleId: { type: String, required: true },
    title: { type: String, required: true },
    matchedSnippet: { type: String, required: true },
    lineNumber: { type: Number, default: 1 },
    vendor: { type: String, required: true },
    severity: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low', 'Informational'],
      required: true,
    },
    category: {
      type: String,
      enum: ['syntax', 'datatype', 'function', 'procedure', 'constraint', 'feature', 'storage_engine'],
      default: 'syntax',
    },
    explanation: { type: String, required: true },
    targetRisk: { type: String, required: true },
    suggestedAlternative: { type: String, default: '' },
    confidence: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'High',
    },
    manualVerificationRequired: { type: Boolean, default: false },
  },
  { _id: true }
);

const analysisSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    sourceDatabase: { type: String, required: true },
    targetDatabase: { type: String, required: true },
    inputMetadata: {
      fileName: { type: String, default: 'pasted_script.sql' },
      fileSize: { type: Number, default: 0 },
      lineCount: { type: Number, default: 0 },
      statementCount: { type: Number, default: 0 },
    },
    sqlPreview: { type: String, default: '' },
    findings: [findingSchema],
    summary: {
      totalFindings: { type: Number, default: 0 },
      severityCounts: {
        critical: { type: Number, default: 0 },
        high: { type: Number, default: 0 },
        medium: { type: Number, default: 0 },
        low: { type: Number, default: 0 },
        informational: { type: Number, default: 0 },
      },
      riskScore: { type: Number, default: 0 },
      lockInRating: {
        type: String,
        enum: ['Clean', 'Low Lock-in', 'Moderate Lock-in', 'High Lock-in', 'Severe Vendor Lock-in'],
        default: 'Clean',
      },
    },
    status: {
      type: String,
      enum: ['completed', 'failed'],
      default: 'completed',
    },
  },
  {
    timestamps: true,
  }
);

export const Analysis = mongoose.model('Analysis', analysisSchema);
