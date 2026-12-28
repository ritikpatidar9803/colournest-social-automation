import express from 'express';
import jwt from 'jsonwebtoken';
import { AdminUser } from '../models/AdminUser.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { logEvent } from '../utils/logger.js';

const router = express.Router();

function signToken(user) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured on the server.');
  }
  return jwt.sign({ sub: user._id.toString(), email: user.email, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

router.get('/bootstrap-status', async (_req, res, next) => {
  try {
    const count = await AdminUser.countDocuments();
    res.json({ hasAdmin: count > 0 });
  } catch (err) {
    next(err);
  }
});

router.post('/register-initial', async (req, res, next) => {
  try {
    const count = await AdminUser.countDocuments();
    if (count > 0) {
      return res.status(403).json({ error: 'Admin account already exists. Please log in.' });
    }

    const { email, password, name } = req.body;
    if (!email || !password || password.length < 8) {
      return res.status(400).json({ error: 'Valid email and password (min 8 chars) are required.' });
    }

    const passwordHash = await AdminUser.hashPassword(password);
    const user = await AdminUser.create({
      email: email.toLowerCase().trim(),
      passwordHash,
      name: name || 'ColourNest Admin',
    });

    const token = signToken(user);
    await logEvent({
      level: 'info',
      service: 'auth',
      action: 'ADMIN_BOOTSTRAP',
      message: `Initial admin account created for ${user.email}`,
    });

    res.status(201).json({
      token,
      user: { id: user._id, email: user.email, name: user.name, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await AdminUser.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await user.verifyPassword(password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);
    res.json({
      token,
      user: { id: user._id, email: user.email, name: user.name, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await AdminUser.findById(req.user.sub).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

export default router;
