const env = process.env.NODE_ENV || 'development';
const envValue = (name) => process.env[name]?.trim();

const providers = {
  openai: { label: 'OpenAI', envPrefix: 'OPENAI', model: 'gpt-5-mini' },
  gemini: {
    label: 'Gemini',
    envPrefix: 'GEMINI',
    model: 'gemini-3.1-flash-lite',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
  },
  zai: {
    label: 'Z.AI (GLM)',
    envPrefix: 'ZAI',
    model: 'glm-5.3-flash',
    baseURL: 'https://api.z.ai/api/paas/v4',
  },
  deepseek: {
    label: 'DeepSeek',
    envPrefix: 'DEEPSEEK',
    model: 'deepseek-flash',
    baseURL: 'https://api.deepseek.com',
  },
  sarvam: {
    label: 'Sarvam',
    envPrefix: 'SARVAM',
    model: 'sarvam-105b',
    baseURL: 'https://api.sarvam.ai/v1',
  },
};

const getProviderKey = ({ envPrefix }) => envValue(`${envPrefix}_API_KEY`);
const requestedProvider = envValue('AI_PROVIDER')?.toLowerCase();
const providerId = ['glm', 'zlm'].includes(requestedProvider)
  ? 'zai'
  : requestedProvider || Object.keys(providers).find((id) => getProviderKey(providers[id]));
const provider = Object.hasOwn(providers, providerId) ? providers[providerId] : null;
const ai = provider && Object.freeze({
  ...provider,
  id: providerId,
  apiKey: getProviderKey(provider),
  model: envValue(`${provider.envPrefix}_MODEL`) || provider.model,
});

export const config = Object.freeze({
  env,
  isProduction: env === 'production',
  port: Number.parseInt(process.env.PORT || '3000', 10),
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  jwtSecret: process.env.JWT_SECRET?.trim() || '',
  ai,
  razorpayKeyId: process.env.RAZORPAY_KEY_ID?.trim() || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET?.trim() || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || '',
  cookieName: 'ocd_session',
});

export const serviceReadiness = () => ({
  databaseConfigured: Boolean(config.mongoUri),
  authenticationConfigured: config.jwtSecret.length >= 32,
  aiConfigured: Boolean(config.ai?.apiKey),
  aiProvider: config.ai?.id ?? null,
  openaiConfigured: Boolean(getProviderKey(providers.openai)),
  paymentsConfigured: Boolean(config.razorpayKeyId && config.razorpayKeySecret),
  webhooksConfigured: Boolean(config.razorpayWebhookSecret),
});

