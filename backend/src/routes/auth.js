import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { cookieOptions, createSessionToken, requireAuth, requireDatabase } from '../middleware/auth.js';
import { User } from '../models/User.js';

const router = Router();

const credentialsSchema = z.object({
  email: z.string().trim().email().max(160).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
});

const registerSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(60),
});

const sendSession = (response, user, status = 200) => {
  const token = createSessionToken(user._id);
  response.cookie(config.cookieName, token, cookieOptions());
  return response.status(status).json({ user: user.toJSON() });
};

router.post('/register', requireDatabase, async (request, response, next) => {
  try {
    const result = registerSchema.safeParse(request.body);
    if (!result.success) {
      return response.status(400).json({ error: result.error.issues[0]?.message || 'Invalid account details.' });
    }

    if (config.jwtSecret.length < 32) {
      return response.status(503).json({ error: 'Authentication is not configured.' });
    }

    const exists = await User.exists({ email: result.data.email });
    if (exists) return response.status(409).json({ error: 'An account with this email already exists.' });

    const passwordHash = await bcrypt.hash(result.data.password, 12);
    const user = await User.create({
      name: result.data.name,
      email: result.data.email,
      passwordHash,
      lastLoginAt: new Date(),
    });

    return sendSession(response, user, 201);
  } catch (error) {
    if (error?.code === 11000) return response.status(409).json({ error: 'This email is already registered.' });
    return next(error);
  }
});

router.post('/login', requireDatabase, async (request, response, next) => {
  try {
    const result = credentialsSchema.safeParse(request.body);
    if (!result.success) return response.status(400).json({ error: 'Enter a valid email and password.' });

    const user = await User.findOne({ email: result.data.email }).select('+passwordHash');
    const passwordMatches = user && (await bcrypt.compare(result.data.password, user.passwordHash));
    if (!passwordMatches) return response.status(401).json({ error: 'Email or password is incorrect.' });

    user.lastLoginAt = new Date();
    await user.save();
    return sendSession(response, user);
  } catch (error) {
    return next(error);
  }
});

router.post('/logout', (_request, response) => {
  response.clearCookie(config.cookieName, { ...cookieOptions(), maxAge: undefined });
  return response.json({ ok: true });
});

router.get('/me', requireAuth, (request, response) => response.json({ user: request.user.toJSON() }));

router.patch('/me', requireAuth, async (request, response, next) => {
  try {
    const result = z.object({ name: z.string().trim().min(2).max(60) }).safeParse(request.body);
    if (!result.success) return response.status(400).json({ error: 'Name must be between 2 and 60 characters.' });
    request.user.name = result.data.name;
    await request.user.save();
    return response.json({ user: request.user.toJSON() });
  } catch (error) {
    return next(error);
  }
});

export default router;

