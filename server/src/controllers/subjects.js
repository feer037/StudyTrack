import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const subjectSchema = z.object({
  name: z.string().min(1).max(100),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  goalHours: z.number().positive().optional(),
  status: z.enum(['not_started', 'in_progress', 'mastered']).optional(),
});

export async function getSubjects(req, res, next) {
  try {
    const subjects = await prisma.subject.findMany({
      where: { userId: req.userId },
      include: {
        _count: { select: { sessions: true } },
        sessions: { select: { duration: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = subjects.map((s) => ({
      ...s,
      totalMinutes: s.sessions.reduce((sum, sess) => sum + sess.duration, 0),
      sessionCount: s._count.sessions,
      sessions: undefined,
      _count: undefined,
    }));

    res.json({ subjects: enriched });
  } catch (err) {
    next(err);
  }
}

export async function createSubject(req, res, next) {
  try {
    const data = subjectSchema.parse(req.body);
    const subject = await prisma.subject.create({
      data: { ...data, userId: req.userId },
    });
    res.status(201).json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function updateSubject(req, res, next) {
  try {
    const data = subjectSchema.partial().parse(req.body);
    const subject = await prisma.subject.update({
      where: { id: req.params.id, userId: req.userId },
      data,
    });
    res.json({ subject });
  } catch (err) {
    next(err);
  }
}

export async function deleteSubject(req, res, next) {
  try {
    await prisma.subject.delete({
      where: { id: req.params.id, userId: req.userId },
    });
    res.json({ message: 'Subject deleted' });
  } catch (err) {
    next(err);
  }
}
