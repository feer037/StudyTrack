import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

function genCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export async function createClassroom(req, res, next) {
  try {
    const { name } = z.object({ name: z.string().min(2).max(100) }).parse(req.body);
    let code;
    let tries = 0;
    do { code = genCode(); tries++; } while (
      tries < 10 && await prisma.classroom.findUnique({ where: { code } })
    );
    const classroom = await prisma.classroom.create({
      data: { name, code, teacherId: req.userId },
    });
    res.status(201).json({ classroom });
  } catch (err) { next(err); }
}

export async function joinClassroom(req, res, next) {
  try {
    const { code } = z.object({ code: z.string().length(6) }).parse(req.body);
    const classroom = await prisma.classroom.findUnique({ where: { code: code.toUpperCase() } });
    if (!classroom) return res.status(404).json({ error: 'Classroom not found' });

    const existing = await prisma.classroomMember.findUnique({
      where: { classroomId_userId: { classroomId: classroom.id, userId: req.userId } },
    });
    if (existing) return res.status(409).json({ error: 'Already a member' });

    await prisma.classroomMember.create({
      data: { classroomId: classroom.id, userId: req.userId },
    });
    res.json({ classroom });
  } catch (err) { next(err); }
}

export async function getClassrooms(req, res, next) {
  try {
    const isTeacher = req.userRole === 'teacher';
    const classrooms = isTeacher
      ? await prisma.classroom.findMany({
          where: { teacherId: req.userId },
          include: { _count: { select: { members: true } } },
          orderBy: { createdAt: 'desc' },
        })
      : await prisma.classroomMember.findMany({
          where: { userId: req.userId },
          include: {
            classroom: {
              include: {
                teacher: { select: { id: true, name: true, avatarColor: true } },
                _count: { select: { members: true } },
              },
            },
          },
          orderBy: { joinedAt: 'desc' },
        }).then((ms) => ms.map((m) => m.classroom));

    res.json({ classrooms });
  } catch (err) { next(err); }
}

export async function deleteClassroom(req, res, next) {
  try {
    await prisma.classroom.delete({ where: { id: req.params.id, teacherId: req.userId } });
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
}

export async function getClassroomMembers(req, res, next) {
  try {
    const classroom = await prisma.classroom.findFirst({
      where: { id: req.params.id, teacherId: req.userId },
    });
    if (!classroom) return res.status(404).json({ error: 'Not found' });
    const members = await prisma.classroomMember.findMany({
      where: { classroomId: req.params.id },
      include: { user: { select: { id: true, name: true, email: true, avatarColor: true, createdAt: true } } },
      orderBy: { joinedAt: 'asc' },
    });
    res.json({ members: members.map((m) => ({ ...m.user, joinedAt: m.joinedAt })) });
  } catch (err) { next(err); }
}
