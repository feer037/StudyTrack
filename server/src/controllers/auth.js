import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const TEACHER_CODE = process.env.TEACHER_CODE || 'TEACHER2024';

const AVATAR_COLORS = ['#6366f1','#8b5cf6','#ec4899','#ef4444','#f59e0b','#10b981','#06b6d4','#3b82f6'];

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['student', 'teacher']).default('student'),
  teacherCode: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function signToken(user) {
  return jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function setTokenCookie(res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);
    if (data.role === 'teacher' && data.teacherCode !== TEACHER_CODE) {
      return res.status(403).json({ error: 'Invalid teacher code' });
    }
    const hashed = await bcrypt.hash(data.password, 12);
    const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const user = await prisma.user.create({
      data: { name: data.name, email: data.email, password: hashed, role: data.role, avatarColor: color },
      select: { id: true, name: true, email: true, role: true, avatarColor: true, createdAt: true },
    });
    const token = signToken(user);
    setTokenCookie(res, token);
    res.status(201).json({ user, token });
  } catch (err) { next(err); }
}

export async function login(req, res, next) {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user || !(await bcrypt.compare(data.password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = signToken(user);
    setTokenCookie(res, token);
    const { password: _, ...safeUser } = user;
    res.json({ user: safeUser, token });
  } catch (err) { next(err); }
}

export async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, name: true, email: true, role: true, avatarColor: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (err) { next(err); }
}

export async function logout(req, res) {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
}

export async function updateProfile(req, res, next) {
  try {
    const schema = z.object({
      name: z.string().min(2).max(100).optional(),
      email: z.string().email().optional(),
      password: z.string().min(8).optional(),
    });
    const data = schema.parse(req.body);
    if (data.password) data.password = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.update({
      where: { id: req.userId },
      data,
      select: { id: true, name: true, email: true, role: true, avatarColor: true, createdAt: true },
    });
    res.json({ user });
  } catch (err) { next(err); }
}
