import { prisma } from '../lib/prisma.js';

function startOf(date, unit) {
  const d = new Date(date);
  if (unit === 'day') { d.setHours(0, 0, 0, 0); return d; }
  if (unit === 'week') { d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d; }
  if (unit === 'month') { d.setHours(0, 0, 0, 0); d.setDate(1); return d; }
  return d;
}

function computeStreaks(sessions) {
  if (!sessions.length) return { current: 0, longest: 0 };

  const days = [...new Set(sessions.map((s) => startOf(s.date, 'day').toDateString()))].sort();
  let current = 0;
  let longest = 0;
  let streak = 1;

  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1]);
    const curr = new Date(days[i]);
    const diff = (curr - prev) / (1000 * 60 * 60 * 24);
    if (diff === 1) {
      streak++;
    } else {
      longest = Math.max(longest, streak);
      streak = 1;
    }
  }
  longest = Math.max(longest, streak);

  const today = startOf(new Date(), 'day').toDateString();
  const yesterday = startOf(new Date(Date.now() - 86400000), 'day').toDateString();
  const lastDay = days[days.length - 1];

  if (lastDay === today || lastDay === yesterday) {
    let s = 1;
    for (let i = days.length - 2; i >= 0; i--) {
      const prev = new Date(days[i]);
      const curr = new Date(days[i + 1]);
      if ((curr - prev) / (1000 * 60 * 60 * 24) === 1) s++;
      else break;
    }
    current = s;
  }

  return { current, longest };
}

export async function getSummary(req, res, next) {
  try {
    const now = new Date();
    const weekStart = startOf(now, 'week');
    const monthStart = startOf(now, 'month');

    const sessions = await prisma.studySession.findMany({
      where: { userId: req.userId },
      orderBy: { date: 'asc' },
    });

    const totalMinutes = sessions.reduce((s, x) => s + x.duration, 0);
    const weekMinutes = sessions.filter((s) => s.date >= weekStart).reduce((s, x) => s + x.duration, 0);
    const monthMinutes = sessions.filter((s) => s.date >= monthStart).reduce((s, x) => s + x.duration, 0);
    const avgDuration = sessions.length ? Math.round(totalMinutes / sessions.length) : 0;
    const streaks = computeStreaks(sessions);

    const subjectTotals = {};
    for (const s of sessions) {
      subjectTotals[s.subjectId] = (subjectTotals[s.subjectId] || 0) + s.duration;
    }
    const mostStudiedId = Object.entries(subjectTotals).sort((a, b) => b[1] - a[1])[0]?.[0];
    let mostStudied = null;
    if (mostStudiedId) {
      const subj = await prisma.subject.findUnique({ where: { id: mostStudiedId } });
      mostStudied = subj?.name ?? null;
    }

    const studyDays = new Set(sessions.map((s) => startOf(s.date, 'day').toDateString())).size;
    const totalDays = Math.max(1, Math.ceil((now - new Date(sessions[0]?.date ?? now)) / 86400000));
    const consistency = Math.min(100, Math.round((studyDays / totalDays) * 100));
    const avgDiff = sessions.length ? sessions.reduce((s, x) => s + x.difficulty, 0) / sessions.length : 0;
    const durationScore = Math.min(100, Math.round((avgDuration / 60) * 100));
    const productivityScore = Math.round((consistency * 0.4) + (durationScore * 0.35) + (avgDiff * 10 * 0.25));

    res.json({
      totalMinutes,
      weekMinutes,
      monthMinutes,
      totalSessions: sessions.length,
      avgDuration,
      currentStreak: streaks.current,
      longestStreak: streaks.longest,
      mostStudied,
      productivityScore,
    });
  } catch (err) {
    next(err);
  }
}

export async function getHeatmap(req, res, next) {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const from = new Date(`${year}-01-01`);
    const to = new Date(`${year + 1}-01-01`);

    const sessions = await prisma.studySession.findMany({
      where: { userId: req.userId, date: { gte: from, lt: to } },
    });

    const map = {};
    for (const s of sessions) {
      const key = startOf(s.date, 'day').toISOString().split('T')[0];
      map[key] = (map[key] || 0) + s.duration;
    }

    res.json({ heatmap: map });
  } catch (err) {
    next(err);
  }
}

export async function getBySubject(req, res, next) {
  try {
    const sessions = await prisma.studySession.findMany({
      where: { userId: req.userId },
      include: { subject: { select: { name: true, color: true } } },
    });

    const map = {};
    for (const s of sessions) {
      const key = s.subjectId;
      if (!map[key]) map[key] = { name: s.subject.name, color: s.subject.color, minutes: 0 };
      map[key].minutes += s.duration;
    }

    res.json({ bySubject: Object.values(map).sort((a, b) => b.minutes - a.minutes) });
  } catch (err) {
    next(err);
  }
}

export async function getOverTime(req, res, next) {
  try {
    const days = parseInt(req.query.days) || 30;
    const from = new Date(Date.now() - days * 86400000);

    const sessions = await prisma.studySession.findMany({
      where: { userId: req.userId, date: { gte: from } },
      orderBy: { date: 'asc' },
    });

    const map = {};
    for (const s of sessions) {
      const key = startOf(s.date, 'day').toISOString().split('T')[0];
      if (!map[key]) map[key] = { date: key, minutes: 0, sessions: 0 };
      map[key].minutes += s.duration;
      map[key].sessions += 1;
    }

    const result = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(from.getTime() + i * 86400000);
      const key = startOf(d, 'day').toISOString().split('T')[0];
      result.push(map[key] || { date: key, minutes: 0, sessions: 0 });
    }

    res.json({ overTime: result });
  } catch (err) {
    next(err);
  }
}

export async function getDifficultyTrend(req, res, next) {
  try {
    const sessions = await prisma.studySession.findMany({
      where: { userId: req.userId },
      orderBy: { date: 'asc' },
    });

    const weeks = {};
    for (const s of sessions) {
      const key = startOf(s.date, 'week').toISOString().split('T')[0];
      if (!weeks[key]) weeks[key] = { date: key, total: 0, count: 0 };
      weeks[key].total += s.difficulty;
      weeks[key].count += 1;
    }

    const trend = Object.values(weeks).map((w) => ({
      date: w.date,
      avgDifficulty: Math.round((w.total / w.count) * 10) / 10,
    }));

    res.json({ difficultyTrend: trend });
  } catch (err) {
    next(err);
  }
}
