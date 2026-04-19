import { useMemo } from 'react';

function daysBetween(dateA, dateB) {
  return Math.floor(Math.abs(dateA - dateB) / 86400000);
}

export function useRecommendations({ subjects = [], sessions = [], summary = null }) {
  return useMemo(() => {
    const recs = [];
    if (!subjects.length) return recs;

    const now = new Date();
    const todayStr = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toDateString();
    const yesterdayStr = new Date(now.getTime() - 86400000);
    yesterdayStr.setHours(0, 0, 0, 0);

    // Build per-subject last session date and avg difficulty
    const subjectMeta = {};
    for (const s of sessions) {
      const sid = s.subjectId || s.subject?.id;
      if (!sid) continue;
      if (!subjectMeta[sid]) subjectMeta[sid] = { lastDate: null, totalDiff: 0, count: 0 };
      const d = new Date(s.date);
      if (!subjectMeta[sid].lastDate || d > subjectMeta[sid].lastDate) {
        subjectMeta[sid].lastDate = d;
      }
      subjectMeta[sid].totalDiff += s.difficulty;
      subjectMeta[sid].count += 1;
    }

    // Streak at risk
    if (summary?.currentStreak > 1) {
      const studiedToday = sessions.some((s) => {
        const d = new Date(s.date);
        d.setHours(0, 0, 0, 0);
        return d.toDateString() === todayStr;
      });
      if (!studiedToday) {
        recs.push({
          id: 'streak_risk',
          type: 'streakRisk',
          priority: 1,
          days: summary.currentStreak,
          label: 'labelStreak',
          color: 'amber',
        });
      }
    }

    // Great streak
    if (summary?.currentStreak >= 7) {
      recs.push({
        id: 'great_streak',
        type: 'greatStreak',
        priority: 5,
        days: summary.currentStreak,
        label: 'labelStreak',
        color: 'green',
      });
    }

    const totalMinutes = subjects.reduce((s, sub) => s + (sub.totalMinutes || 0), 0);

    for (const sub of subjects) {
      const meta = subjectMeta[sub.id];
      const totalHours = (sub.totalMinutes || 0) / 60;
      const pct = Math.min(99, Math.round((totalHours / (sub.goalHours || 10)) * 100));

      // Not started
      if (!meta || meta.count === 0) {
        recs.push({
          id: `not_started_${sub.id}`,
          type: 'notStarted',
          priority: 3,
          subject: sub.name,
          color: sub.color,
          label: 'labelNotStarted',
          accent: 'gray',
        });
        continue;
      }

      // Neglected (7+ days)
      const daysSince = daysBetween(now, meta.lastDate);
      if (daysSince >= 7) {
        recs.push({
          id: `neglected_${sub.id}`,
          type: 'neglected',
          priority: 2,
          subject: sub.name,
          days: daysSince,
          color: sub.color,
          label: 'labelNeglected',
          accent: 'red',
        });
      }

      // Almost at goal (80–99%)
      if (pct >= 80 && pct < 100) {
        recs.push({
          id: `goal_${sub.id}`,
          type: 'almostGoal',
          priority: 4,
          subject: sub.name,
          pct,
          color: sub.color,
          label: 'labelGoal',
          accent: 'indigo',
        });
      }

      // High difficulty
      const avgDiff = meta.totalDiff / meta.count;
      if (avgDiff >= 4 && meta.count >= 2) {
        recs.push({
          id: `diff_${sub.id}`,
          type: 'highDifficulty',
          priority: 6,
          subject: sub.name,
          color: sub.color,
          label: 'labelDifficulty',
          accent: 'orange',
        });
      }

      // Imbalanced (one subject > 60% of time)
      if (totalMinutes > 0) {
        const sharePct = Math.round(((sub.totalMinutes || 0) / totalMinutes) * 100);
        if (sharePct >= 60 && subjects.length > 1) {
          recs.push({
            id: `imbalanced_${sub.id}`,
            type: 'imbalanced',
            priority: 7,
            subject: sub.name,
            pct: sharePct,
            color: sub.color,
            label: 'labelBalance',
            accent: 'purple',
          });
        }
      }
    }

    return recs.sort((a, b) => a.priority - b.priority).slice(0, 6);
  }, [subjects, sessions, summary]);
}
