import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { Project } from '../models/Project.js';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No authorization header provided.',
    });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Malformed token format (must be Bearer <token>).',
    });
  }

  const token = parts[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
}

/**
 * Middleware or helper to verify that the project specified in req.params or req.body belongs to req.user.id
 */
export async function verifyProjectOwnership(req, res, next) {
  const projectId = req.params.projectId || req.params.id || req.body.projectId;
  if (!projectId) {
    return res.status(400).json({
      success: false,
      message: 'Project ID is required.',
    });
  }

  try {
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
        message: 'Forbidden. You do not own this project.',
      });
    }

    req.project = project;
    next();
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid Project ID format.',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Error verifying project access.',
    });
  }
}
