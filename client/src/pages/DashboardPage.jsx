import useAuthStore from '../store/useAuthStore.js';
import TeacherDashboard from './teacher/TeacherDashboard.jsx';
import { useTranslation } from 'react-i18next';
import {
  Clock, Flame, TrendingUp, BarChart2, Trophy, Zap, BookOpen, Target,
} from 'lucide-react';
import StatCard from '../components/ui/StatCard.jsx';
import { CardSkeleton } from '../components/ui/Skeleton.jsx';
import Heatmap from '../components/charts/Heatmap.jsx';
import SubjectPie from '../components/charts/SubjectPie.jsx';
import StudyLineChart from '../components/charts/StudyLineChart.jsx';
import DifficultyChart from '../components/charts/DifficultyChart.jsx';
import Recommendations from '../components/Recommendations.jsx';
import { useMetrics } from '../hooks/useMetrics.js';
import { useRecommendations } from '../hooks/useRecommendations.js';
import api from '../api/axios.js';
import { useState, useEffect } from 'react';

function fmt(minutes) {
  if (!minutes) return '0h';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  if (user?.role === 'teacher') return <TeacherDashboard />;
  const { t } = useTranslation();
  const { summary, heatmap, bySubject, overTime, diffTrend, loading } = useMetrics();
  const [subjects, setSubjects] = useState([]);
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/subjects'),
      api.get('/sessions?limit=100'),
    ]).then(([s, se]) => {
      setSubjects(s.data.subjects);
      setSessions(se.data.sessions);
    });
  }, []);

  const recommendations = useRecommendations({ subjects, sessions, summary });

  const hour = new Date().getHours();
  const greetingKey = hour < 12 ? 'greeting_morning' : hour < 17 ? 'greeting_afternoon' : 'greeting_evening';

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="font-heading text-3xl text-white">
          {t(`dashboard.${greetingKey}`)},{' '}
          <span className="text-indigo-400">{user?.name?.split(' ')[0]}</span>
        </h1>
        <p className="text-gray-500 mt-1 text-sm">{t('dashboard.overview')}</p>
      </div>

      {/* Stat grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)
        ) : (
          <>
            <StatCard icon={Clock}      label={t('dashboard.thisWeek')}      value={fmt(summary?.weekMinutes)}   accent="indigo" />
            <StatCard icon={BarChart2}  label={t('dashboard.thisMonth')}     value={fmt(summary?.monthMinutes)}  accent="purple" />
            <StatCard icon={Flame}      label={t('dashboard.currentStreak')} value={`${summary?.currentStreak ?? 0}d`} accent="amber" />
            <StatCard icon={Trophy}     label={t('dashboard.longestStreak')} value={`${summary?.longestStreak ?? 0}d`} accent="amber" />
            <StatCard icon={TrendingUp} label={t('dashboard.totalTime')}     value={fmt(summary?.totalMinutes)}  accent="indigo" />
            <StatCard icon={Clock}      label={t('dashboard.avgSession')}    value={fmt(summary?.avgDuration)}   sub={t('dashboard.perSession')} />
            <StatCard icon={BookOpen}   label={t('dashboard.mostStudied')}   value={summary?.mostStudied ?? '—'} accent="green" />
            <StatCard
              icon={Zap}
              label={t('dashboard.productivity')}
              value={`${summary?.productivityScore ?? 0}`}
              sub="/ 100"
              accent={summary?.productivityScore > 70 ? 'green' : summary?.productivityScore > 40 ? 'amber' : 'red'}
            />
          </>
        )}
      </div>

      {/* Recommendations */}
      <Recommendations recommendations={recommendations} loading={loading} />

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#0B1121] border border-[#1a2235] rounded-xl p-5">
          <h2 className="font-medium text-white text-sm mb-4">{t('dashboard.studyActivity')}</h2>
          {loading ? <div className="h-48 bg-[#1a2235] rounded animate-pulse" /> : <StudyLineChart data={overTime} />}
        </div>
        <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl p-5">
          <h2 className="font-medium text-white text-sm mb-2">{t('dashboard.timeBySubject')}</h2>
          {loading ? <div className="h-48 bg-[#1a2235] rounded animate-pulse" /> : <SubjectPie data={bySubject} />}
        </div>
      </div>

      {/* Heatmap */}
      <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-medium text-white text-sm">{t('dashboard.studyHeatmap')}</h2>
          <span className="text-xs text-gray-500">{new Date().getFullYear()}</span>
        </div>
        {loading ? <div className="h-24 bg-[#1a2235] rounded animate-pulse" /> : <Heatmap data={heatmap} />}
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl p-5">
          <h2 className="font-medium text-white text-sm mb-4">{t('dashboard.difficultyTrend')}</h2>
          {loading ? <div className="h-48 bg-[#1a2235] rounded animate-pulse" /> : <DifficultyChart data={diffTrend} />}
        </div>

        <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl p-5">
          <h2 className="font-medium text-white text-sm mb-4">{t('dashboard.goalsProgress')}</h2>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-8 bg-[#1a2235] rounded animate-pulse" />)}
            </div>
          ) : bySubject.length ? (
            <div className="space-y-3">
              {bySubject.slice(0, 6).map((s) => {
                const pct = Math.min(100, Math.round((s.minutes / 60 / (s.goalHours || 10)) * 100));
                return (
                  <div key={s.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-300">{s.name}</span>
                      <span className="font-mono text-gray-500">{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-[#1a2235] rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: s.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-sm text-center py-8">{t('dashboard.addSubjectsGoals')}</p>
          )}
        </div>
      </div>
    </div>
  );
}
