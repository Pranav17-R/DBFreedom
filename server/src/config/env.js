import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server directory or root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dbfreedom',
  jwtSecret: process.env.JWT_SECRET || 'dbfreedom_fallback_secret_for_local_testing_only',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  benchmark: {
    allowedHosts: (process.env.BENCHMARK_ALLOWED_HOSTS || 'localhost,127.0.0.1').split(',').map(h => h.trim().toLowerCase()),
    timeoutMs: parseInt(process.env.BENCHMARK_TIMEOUT_MS, 10) || 5000,
    maxRows: parseInt(process.env.BENCHMARK_MAX_ROWS, 10) || 100,
  },
};
