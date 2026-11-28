import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    sourceDatabase: {
      type: String,
      required: [true, 'Source database is required'],
      enum: {
        values: ['mysql', 'postgresql', 'sqlite', 'oracle', 'sqlserver'],
        message: '{VALUE} is not a supported source database',
      },
      default: 'mysql',
    },
    targetDatabase: {
      type: String,
      required: [true, 'Target database is required'],
      enum: {
        values: ['mysql', 'postgresql', 'sqlite'],
        message: '{VALUE} is not a supported target database',
      },
      default: 'postgresql',
    },
    status: {
      type: String,
      enum: ['active', 'archived'],
      default: 'active',
    },
  },
  {
    timestamps: true,
  }
);

export const Project = mongoose.model('Project', projectSchema);
