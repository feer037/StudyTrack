import { prisma } from '../lib/prisma.js';

function startOf(date, unit) {
  const d = new Date(date);
  if (unit === 'day') { d.setHours(0, 0, 0, 0); return d; }
  if (unit === 'week') { d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d; }
  if (unit === 'month') { d.setHours(0, 0, 0, 0); d.setDate(1); return d; }
  return d;
}

export async function getClassroomStudents(req, res, next) {
  try {
    const { classroomId } = req.params;
    const classroom = await prisma.classroom.findFirst({ where: { id: classroomId, teacherId: req.userId } });
    if (!classroom) return res.status(404).json({ error: 'Not found' });

    const members = await prisma.classroomMember.findMany({
      where: { classroomId },
      include: { user: { select: { id: true, name: true, email: true, avatarColor: true, createdAt: true } } },
    });

    const now = new Date();
    const weekStart = startOf(now, 'week');
    const monthStart = startOf(now, 'month');

    const students = await Promise.all(members.map(async ({ user, joinedAt }) => {
      const sessions = await prisma.studySession.findMany({ where: { userId: user.id } });
      const total = sessions.reduce((s, x) => s + x.duration, 0);
      const week = sessions.filter((s) => s.date >= weekStart).reduce((s, x) => s + x.duration, 0);
      const month = sessions.filter((s) => s.date >= monthStart).reduce((s, x) => s + x.duration, 0);
      const subjects = await prisma.subject.count({ where: { userId: user.id } });

      // Compute streak
      const days = [...new Set(sessions.map((s) => startOf(s.date, 'day').toDateString()))].sort();
      let streak = 0;
      const today = startOf(now, 'day').toDateString();
      const yesterday = startOf(new Date(Date.now() - 86400000), 'day').toDateString();
      const last = days[days.length - 1];
      if (last === today || last === yesterday) {
        streak = 1;
        for (let i = days.length - 2; i >= 0; i--) {
          const diff = (new Date(days[i + 1]) - new Date(days[i])) / 86400000;
          if (diff === 1) streak++;
          else break;
        }
      }

      return { ...user, joinedAt, totalMinutes: total, weekMinutes: week, monthMinutes: month, subjectCount: subjects, streak, sessionCount: sessions.length };
    }));

    res.json({ students: students.sort((a, b) => b.totalMinutes - a.totalMinutes) });
  } catch (err) { next(err); }
}

export async function getStudentDetail(req, res, next) {
  try {
    const { studentId } = req.params;
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, name: true, email: true, avatarColor: true, createdAt: true },
    });
    if (!student) return res.status(404).json({ error: 'Not found' });

    const [sessions, subjects] = await Promise.all([
      prisma.studySession.findMany({
        where: { userId: studentId },
        include: { subject: { select: { name: true, color: true } } },
        orderBy: { date: 'desc' },
        take: 50,
      }),
      prisma.subject.findMany({ where: { userId: studentId } }),
    ]);

    const bySubject = {};
    for (const s of sessions) {
      const k = s.subject.name;
      if (!bySubject[k]) bySubject[k] = { name: k, color: s.subject.color, minutes: 0 };
      bySubject[k].minutes += s.duration;
    }

    res.json({ student, sessions, subjects, bySubject: Object.values(bySubject) });
  } catch (err) { next(err); }
}

export async function getClassroomStats(req, res, next) {
  try {
    const { classroomId } = req.params;
    const classroom = await prisma.classroom.findFirst({ where: { id: classroomId, teacherId: req.userId } });
    if (!classroom) return res.status(404).json({ error: 'Not found' });

    const members = await prisma.classroomMember.findMany({ where: { classroomId } });
    const userIds = members.map((m) => m.userId);

    const sessions = await prisma.studySession.findMany({ where: { userId: { in: userIds } } });
    const totalMinutes = sessions.reduce((s, x) => s + x.duration, 0);
    const avgDifficulty = sessions.length ? sessions.reduce((s, x) => s + x.difficulty, 0) / sessions.length : 0;

    const now = new Date();
    const last7 = new Date(now.getTime() - 7 * 86400000);
    const activeThisWeek = new Set(sessions.filter((s) => s.date >= last7).map((s) => s.userId)).size;

    // Daily activity last 14 days
    const days = {};
    const from = new Date(now.getTime() - 14 * 86400000);
    for (const s of sessions.filter((s) => s.date >= from)) {
      const key = startOf(s.date, 'day').toISOString().split('T')[0];
      days[key] = (days[key] || 0) + s.duration;
    }
    const activity = Array.from({ length: 14 }).map((_, i) => {
      const d = new Date(from.getTime() + i * 86400000);
      const key = startOf(d, 'day').toISOString().split('T')[0];
      return { date: key, minutes: days[key] || 0 };
    });

    const pendingPosts = await prisma.forumPost.count({
      where: { classroomId, status: 'pending' },
    });

    res.json({
      memberCount: members.length,
      totalMinutes,
      avgDifficulty: Math.round(avgDifficulty * 10) / 10,
      activeThisWeek,
      activity,
      pendingPosts,
    });
  } catch (err) { next(err); }
}
