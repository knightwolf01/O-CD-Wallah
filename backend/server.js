import 'dotenv/config';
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
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());
app.use(compression());
app.use(cookieParser());
app.use('/api', (_request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
});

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

app.use((_request, response) => response.status(404).json({ error: 'API route not found.' }));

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
