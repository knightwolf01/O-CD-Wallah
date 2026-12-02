import mongoose from 'mongoose';
import { config } from './config.js';

mongoose.set('bufferCommands', false);

let connectionAttempt;
let retryTimer;

export const isDatabaseReady = () => mongoose.connection.readyState === 1;

const scheduleReconnect = () => {
  if (retryTimer || config.env === 'test') return;
  retryTimer = setTimeout(() => {
    retryTimer = undefined;
    connectDatabase();
  }, 10_000);
  retryTimer.unref();
};

export const connectDatabase = async () => {
  if (!config.mongoUri) {
    console.warn('[database] MONGODB_URI is not configured; data features are unavailable.');
    return false;
  }

  if (isDatabaseReady()) return true;
  if (connectionAttempt) return connectionAttempt;

  connectionAttempt = mongoose
    .connect(config.mongoUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
    })
    .then(() => {
      console.log('[database] MongoDB connected.');
      return true;
    })
    .catch((error) => {
      console.error(`[database] Connection failed: ${error.message}`);
      scheduleReconnect();
      return false;
    })
    .finally(() => {
      connectionAttempt = undefined;
    });

  return connectionAttempt;
};

mongoose.connection.on('disconnected', () => {
  console.warn('[database] MongoDB disconnected.');
  scheduleReconnect();
});

