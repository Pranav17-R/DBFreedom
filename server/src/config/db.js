import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDB(customUri) {
  const uri = customUri || config.mongoUri;
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    if (config.env !== 'test') {
      console.log(`[DB] MongoDB connected successfully to: ${conn.connection.host}/${conn.connection.name}`);
    }
    return conn;
  } catch (error) {
    console.error(`[DB] MongoDB connection error: ${error.message}`);
    if (config.env !== 'test') {
      process.exit(1);
    }
    throw error;
  }
}

export async function disconnectDB() {
  try {
    await mongoose.disconnect();
    if (config.env !== 'test') {
      console.log('[DB] MongoDB disconnected');
    }
  } catch (error) {
    console.error(`[DB] Disconnect error: ${error.message}`);
  }
}
