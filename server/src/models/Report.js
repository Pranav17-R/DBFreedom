import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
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
    title: {
      type: String,
      required: true,
      trim: true,
    },
    reportType: {
      type: String,
      enum: ['full_audit', 'lock_in_only', 'migration_only', 'benchmark_comparison'],
      default: 'full_audit',
    },
    summarySnapshot: {
      sourceDatabase: String,
      targetDatabase: String,
      totalFindings: Number,
      criticalFindings: Number,
      complexityScore: Number,
      effortDays: String,
      hasBenchmarkData: Boolean,
      isDemoBenchmark: Boolean,
    },
  },
  {
    timestamps: true,
  }
);

export const Report = mongoose.model('Report', reportSchema);
