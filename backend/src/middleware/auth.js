import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { isDatabaseReady } from '../db.js';
import { User } from '../models/User.js';

export const cookieOptions = () => ({
  httpOnly: true,
  secure: config.isProduction,
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
});

export const createSessionToken = (userId) => {
  if (config.jwtSecret.length < 32) {
    const error = new Error('Authentication is not configured.');
    error.status = 503;
    throw error;
  }

  return jwt.sign({ sub: userId.toString() }, config.jwtSecret, { expiresIn: '7d' });
};

export const requireDatabase = (_request, response, next) => {
  if (!isDatabaseReady()) {
    return response.status(503).json({ error: 'Database is temporarily unavailable.' });
  }
  return next();
};

export const requireAuth = async (request, response, next) => {
  try {
    if (!isDatabaseReady()) {
      return response.status(503).json({ error: 'Database is temporarily unavailable.' });
    }
    if (config.jwtSecret.length < 32) {
      return response.status(503).json({ error: 'Authentication is not configured.' });
    }

    const token = request.cookies[config.cookieName];
    if (!token) return response.status(401).json({ error: 'Please sign in to continue.' });

    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub);
    if (!user) return response.status(401).json({ error: 'Your session is no longer valid.' });

    request.user = user;
    return next();
  } catch {
    response.clearCookie(config.cookieName, { ...cookieOptions(), maxAge: undefined });
    return response.status(401).json({ error: 'Your session expired. Please sign in again.' });
  }
};

