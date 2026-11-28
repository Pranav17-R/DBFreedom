import mongoose from 'mongoose';

const queryBreakdownSchema = new mongoose.Schema(
  {
    queryType: { type: String, required: true },
    description: { type: String, required: true },
    avgLatencyMs: { type: Number, required: true },
    opsPerSec: { type: Number, required: true },
    status: { type: String, enum: ['success', 'error'], default: 'success' },
    samplesCount: { type: Number, default: 100 },
  },
  { _id: false }
);

const benchmarkRunSchema = new mongoose.Schema(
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
    databaseType: {
      type: String,
      enum: ['mysql', 'postgresql', 'sqlite'],
      required: true,
    },
    isDemo: {
      type: Boolean,
      required: true,
      default: false,
    },
    label: {
      type: String,
      default: 'Baseline Performance Run',
    },
    configurationMetadata: {
      databaseName: { type: String, default: 'benchmark_db' },
      host: { type: String, default: 'localhost' },
      port: { type: Number, default: 5432 },
      iterations: { type: Number, default: 200 },
      concurrency: { type: Number, default: 5 },
      querySuite: { type: String, default: 'standard_crud_mix' },
    },
    results: {
      latencyMinMs: { type: Number, required: true },
      latencyAvgMs: { type: Number, required: true },
      latencyP95Ms: { type: Number, required: true },
      latencyMaxMs: { type: Number, required: true },
      throughputQps: { type: Number, required: true },
      successRate: { type: Number, required: true },
      totalQueries: { type: Number, required: true },
      failedQueries: { type: Number, default: 0 },
      queriesBreakdown: [queryBreakdownSchema],
    },
    disclaimer: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['completed', 'failed', 'running'],
      default: 'completed',
    },
  },
  {
    timestamps: true,
  }
);

export const BenchmarkRun = mongoose.model('BenchmarkRun', benchmarkRunSchema);
