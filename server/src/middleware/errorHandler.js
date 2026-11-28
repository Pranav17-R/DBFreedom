import { config } from '../config/env.js';

export function errorHandler(err, req, res, next) {
  // Log server error (avoid logging secrets or sensitive credentials)
  if (config.env !== 'test') {
    console.error(`[Error] ${req.method} ${req.url} - ${err.name}: ${err.message}`);
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: messages,
    });
  }

  // Handle Mongoose duplicate key error (code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(400).json({
      success: false,
      message: `An account with that ${field} already exists.`,
    });
  }

  // Handle invalid ObjectId cast error
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Resource not found or invalid identifier format: ${err.value}`,
    });
  }

  // Handle JSON parse error from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON payload in request body.',
    });
  }

  // General error response
  const statusCode = err.statusCode || 500;
  const response = {
    success: false,
    message: err.isOperational ? err.message : (statusCode === 500 ? 'An internal server error occurred.' : err.message),
  };

  // Only attach stack trace in non-production development environments if explicitly enabled
  if (config.env === 'development' && statusCode === 500) {
    response.devDetails = err.message;
  }

  return res.status(statusCode).json(response);
}
