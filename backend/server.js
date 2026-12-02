import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { config, serviceReadiness } from './src/config.js';
import { connectDatabase, isDatabaseReady } from './src/db.js';
import authRouter from './src/routes/auth.js';
import billingRouter, { handleRazorpayWebhook } from './src/routes/billing.js';
import generateRouter from './src/routes/generate.js';
import projectsRouter from './src/routes/projects.js';
import { publicPlans } from './src/plans.js';

const app = express();
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const frontendDirectory = path.resolve(currentDirectory, '../frontend/dist');

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://checkout.razorpay.com'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'blob:'],
      fontSrc: ["'self'", 'data:'],
      frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
      connectSrc: ["'self'", 'https://api.razorpay.com'],
    },
  },
  crossOriginEmbedderPolicy: false,
}));
app.use(compression());
app.use(cookieParser());

app.post('/api/billing/webhook', express.raw({ type: 'application/json', limit: '1mb' }), handleRazorpayWebhook);
app.use(express.json({ limit: '2mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});
const generationLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

app.use('/api', apiLimiter);

app.get('/api/health', (_request, response) => {
  const readiness = serviceReadiness();
  const databaseConnected = isDatabaseReady();
  response.json({
    status: databaseConnected && readiness.authenticationConfigured ? 'ok' : 'degraded',
    databaseConnected,
    ...readiness,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/config', (_request, response) => {
  const readiness = serviceReadiness();
  response.json({
    appName: 'O-CD Wallah',
    plans: publicPlans(),
    features: {
      ai: readiness.aiConfigured,
      authentication: readiness.authenticationConfigured && isDatabaseReady(),
      payments: readiness.paymentsConfigured,
    },
  });
});

app.use('/api/auth', authLimiter, authRouter);
app.use('/api/generate', generationLimiter, generateRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/billing', billingRouter);

app.use('/api', (_request, response) => response.status(404).json({ error: 'API route not found.' }));

app.use(express.static(frontendDirectory, {
  etag: true,
  maxAge: config.isProduction ? '1h' : 0,
  setHeaders: (response, filePath) => {
    if (filePath.endsWith('index.html')) response.setHeader('Cache-Control', 'no-cache');
  },
}));

app.use((request, response, next) => {
  if (request.method !== 'GET') return next();
  return response.sendFile(path.join(frontendDirectory, 'index.html'), (error) => {
    if (error) next(error);
  });
});

app.use((error, _request, response, _next) => {
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error('[server]', error);
  const message = status >= 500 && config.isProduction ? 'Something went wrong. Please try again.' : error.message;
  response.status(status).json({ error: message || 'Unexpected server error.' });
});

app.listen(config.port, '0.0.0.0', () => {
  console.log(`[server] O-CD Wallah listening on port ${config.port}.`);
  connectDatabase();
});

export default app;
