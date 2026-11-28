import mongoose from 'mongoose';

const migrationAssessmentSchema = new mongoose.Schema(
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
    analysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Analysis',
      default: null,
    },
    sourceDatabase: { type: String, required: true },
    targetDatabase: { type: String, required: true },
    inputs: {
      tableCount: { type: Number, default: 0 },
      viewCount: { type: Number, default: 0 },
      procedureCount: { type: Number, default: 0 },
      triggerCount: { type: Number, default: 0 },
      locCount: { type: Number, default: 0 },
      findingsCount: { type: Number, default: 0 },
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    category: {
      type: String,
      enum: ['Low', 'Moderate', 'High', 'Very High'],
      required: true,
    },
    estimatedEffort: {
      hoursMin: { type: Number, required: true },
      hoursMax: { type: Number, required: true },
      personDaysMin: { type: Number, required: true },
      personDaysMax: { type: Number, required: true },
      confidenceLevel: {
        type: String,
        enum: ['High', 'Medium', 'Preliminary'],
        default: 'Preliminary',
      },
    },
    contributingFactors: [
      {
        name: { type: String, required: true },
        score: { type: Number, required: true },
        maxScore: { type: Number, required: true },
        weight: { type: Number, required: true },
        impact: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
        details: { type: String, required: true },
      },
    ],
    suggestedRemediations: [
      {
        category: { type: String, required: true },
        title: { type: String, required: true },
        description: { type: String, required: true },
        priority: { type: String, enum: ['P1 - Blocker', 'P2 - High', 'P3 - Medium', 'P4 - Low'], default: 'P2 - High' },
        effortEstimate: { type: String, default: '1-2 days' },
      },
    ],
    assumptions: [{ type: String }],
    limitations: [{ type: String }],
  },
  {
    timestamps: true,
  }
);

export const MigrationAssessment = mongoose.model('MigrationAssessment', migrationAssessmentSchema);
