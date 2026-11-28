import { app } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { config } from './config/env.js';

let server;

async function startServer() {
  try {
    await connectDB();

    server = app.listen(config.port, () => {
      console.log(`===============================================`);
      console.log(` DBFreedom API Server running on port ${config.port}`);
      console.log(` Environment: ${config.env}`);
      console.log(` Health Check: http://localhost:${config.port}/api/health`);
      console.log(`===============================================`);
    });
  } catch (err) {
    console.error(`Failed to start DBFreedom server: ${err.message}`);
    process.exit(1);
  }
}

// Graceful shutdown handling
const handleTermination = async (signal) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(() => {
      console.log('HTTP server closed.');
    });
  }
  await disconnectDB();
  process.exit(0);
};

process.on('SIGINT', () => handleTermination('SIGINT'));
process.on('SIGTERM', () => handleTermination('SIGTERM'));

startServer();
