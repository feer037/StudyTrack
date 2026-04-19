import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Clock, TrendingUp, ShieldAlert, BarChart2, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, parseISO } from 'date-fns';
import api from '../../api/axios.js';
import Avatar from '../../components/Avatar.jsx';
import useAuthStore from '../../store/useAuthStore.js';

function StatCard({ icon: Icon, label, value, accent = 'indigo', sub }) {
  const colors = { indigo: 'text-indigo-400 bg-indigo-500/10', amber: 'text-amber-400 bg-amber-500/10', green: 'text-emerald-400 bg-emerald-500/10', red: 'text-red-400 bg-red-500/10' };
  return (
    <div className="bg-[#0D1526] border border-white/8 rounded-2xl p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className={`p-2 rounded-lg ${colors[accent]}`}><Icon size={16} /></div>
        <span className="text-xs text-gray-500 font-medium uppercase tracking-wider">{label}</span>
      </div>
      <p className="font-mono text-2xl font-semibold text-white">{value ?? '—'}</p>
      {sub && <p className="text-xs text-gray-600 mt-1">{sub}</p>}
    </div>
  );
}

export default function TeacherDashboard() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const [classrooms, setClassrooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/classrooms').then((r) => {
      setClassrooms(r.data.classrooms);
      if (r.data.classrooms.length) setSelected(r.data.classrooms[0].id);
    });
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    Promise.all([
      api.get(`/teacher/classrooms/${selected}/stats`),
      api.get(`/teacher/classrooms/${selected}/students`),
    ]).then(([s, st]) => {
      setStats(s.data);
      setStudents(st.data.students.slice(0, 5));
    }).finally(() => setLoading(false));
  }, [selected]);

  const fmt = (m) => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="font-heading text-3xl text-white">
          {t('teacher.welcome')}, <span className="text-indigo-400">{user?.name?.split(' ')[0]}</span>
        </h1>
        <p className="text-gray-500 text-sm mt-1">{t('teacher.dashboardSub')}</p>
      </div>

      {/* Classroom selector */}
      {classrooms.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {classrooms.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelected(c.id)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
                selected === c.id ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400' : 'border-white/10 text-gray-400 hover:text-white'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {classrooms.length === 0 ? (
        <div className="text-center py-20 bg-[#0D1526] border border-white/5 rounded-2xl">
          <Users className="mx-auto text-gray-700 mb-3" size={40} />
          <p className="text-gray-400">{t('teacher.noClassrooms')}</p>
          <p className="text-gray-600 text-sm mt-1">{t('teacher.createFirst')}</p>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map((i) => <div key={i} className="h-28 bg-[#0D1526] border border-white/5 rounded-2xl animate-pulse" />)}
        </div>
      ) : stats && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Users} label={t('teacher.members')} value={stats.memberCount} />
            <StatCard icon={Clock} label={t('teacher.totalTime')} value={fmt(stats.totalMinutes)} accent="indigo" />
            <StatCard icon={Activity} label={t('teacher.activeWeek')} value={stats.activeThisWeek} sub={t('teacher.outOf', { total: stats.memberCount })} accent="green" />
            <StatCard icon={ShieldAlert} label={t('teacher.pending')} value={stats.pendingPosts} accent={stats.pendingPosts > 0 ? 'red' : 'green'} />
          </div>

          {/* Activity chart */}
          <div className="bg-[#0D1526] border border-white/8 rounded-2xl p-5">
            <h2 className="font-medium text-white text-sm mb-4 flex items-center gap-2">
              <BarChart2 size={15} className="text-indigo-400" />
              {t('teacher.classActivity')}
            </h2>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={stats.activity} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1e2a3b" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d) => format(parseISO(d), 'MMM d')} tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} interval={1} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: '#0D1526', border: '1px solid #1e2a3b', borderRadius: 8 }} labelStyle={{ color: '#9ca3af', fontSize: 11 }} itemStyle={{ color: '#a5b4fc' }} />
                <Area type="monotone" dataKey="minutes" stroke="#6366f1" strokeWidth={2} fill="url(#grad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Top students */}
          <div className="bg-[#0D1526] border border-white/8 rounded-2xl p-5">
            <h2 className="font-medium text-white text-sm mb-4 flex items-center gap-2">
              <TrendingUp size={15} className="text-amber-400" />
              {t('teacher.topStudents')}
            </h2>
            <div className="space-y-3">
              {students.map((s, i) => (
                <div key={s.id} className="flex items-center gap-3">
                  <span className="font-mono text-xs text-gray-600 w-5">#{i + 1}</span>
                  <Avatar name={s.name} color={s.avatarColor} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{s.name}</p>
                    <p className="text-xs text-gray-500">{fmt(s.totalMinutes)} total · {s.streak}d streak</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-mono text-indigo-400">{fmt(s.weekMinutes)}</p>
                    <p className="text-[10px] text-gray-600">{t('dashboard.thisWeek')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
