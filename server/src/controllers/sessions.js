import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const sessionSchema = z.object({
  date: z.string().datetime(),
  duration: z.number().int().positive(),
  difficulty: z.number().int().min(1).max(5),
  notes: z.string().max(2000).optional().nullable(),
  subjectId: z.string().uuid(),
});

export async function getSessions(req, res, next) {
  try {
    const { subjectId, from, to, difficulty, page = '1', limit = '20' } = req.query;
    const where = { userId: req.userId };

    if (subjectId) where.subjectId = subjectId;
    if (difficulty) where.difficulty = parseInt(difficulty);
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lte = new Date(to);
    }

    const pageNum = Math.max(1, parseInt(page));
    const pageSize = Math.min(100, parseInt(limit));

    const [sessions, total] = await Promise.all([
      prisma.studySession.findMany({
        where,
        include: { subject: { select: { id: true, name: true, color: true } } },
        orderBy: { date: 'desc' },
        skip: (pageNum - 1) * pageSize,
        take: pageSize,
      }),
      prisma.studySession.count({ where }),
    ]);

    res.json({ sessions, total, page: pageNum, pages: Math.ceil(total / pageSize) });
  } catch (err) {
    next(err);
  }
}

export async function createSession(req, res, next) {
  try {
    const data = sessionSchema.parse(req.body);
    const subject = await prisma.subject.findFirst({
      where: { id: data.subjectId, userId: req.userId },
    });
    if (!subject) return res.status(404).json({ error: 'Subject not found' });

    const session = await prisma.studySession.create({
      data: { ...data, date: new Date(data.date), userId: req.userId },
      include: { subject: { select: { id: true, name: true, color: true } } },
    });
    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
}

export async function updateSession(req, res, next) {
  try {
    const data = sessionSchema.partial().parse(req.body);
    const updates = { ...data };
    if (updates.date) updates.date = new Date(updates.date);

    const session = await prisma.studySession.update({
      where: { id: req.params.id, userId: req.userId },
      data: updates,
      include: { subject: { select: { id: true, name: true, color: true } } },
    });
    res.json({ session });
  } catch (err) {
    next(err);
  }
}

export async function deleteSession(req, res, next) {
  try {
    await prisma.studySession.delete({
      where: { id: req.params.id, userId: req.userId },
    });
    res.json({ message: 'Session deleted' });
  } catch (err) {
    next(err);
  }
}
