import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Clock, Flame, Search, ChevronRight } from 'lucide-react';
import api from '../../api/axios.js';
import Avatar from '../../components/Avatar.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import StudyLineChart from '../../components/charts/StudyLineChart.jsx';
import SubjectPie from '../../components/charts/SubjectPie.jsx';

function fmt(m) { return m >= 60 ? `${Math.floor(m/60)}h ${m%60}m` : `${m}m`; }

function StudentDetail({ studentId, onClose }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get(`/teacher/students/${studentId}`).then((r) => setData(r.data));
  }, [studentId]);

  if (!data) return <div className="h-64 flex items-center justify-center"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;

  const { student, sessions, bySubject } = data;
  const totalMin = sessions.reduce((s, x) => s + x.duration, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Avatar name={student.name} color={student.avatarColor} size="lg" />
        <div>
          <h3 className="font-semibold text-white">{student.name}</h3>
          <p className="text-sm text-gray-500">{student.email}</p>
        </div>
        <div className="ml-auto text-right">
          <p className="font-mono text-lg text-indigo-400">{fmt(totalMin)}</p>
          <p className="text-xs text-gray-500">{t('teacher.totalStudied')}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-[#111827] rounded-xl p-3">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">{t('sessions.title')}</p>
          <p className="font-mono text-xl text-white">{sessions.length}</p>
        </div>
        <div className="bg-[#111827] rounded-xl p-3">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">{t('subjects.title')}</p>
          <p className="font-mono text-xl text-white">{data.subjects?.length ?? 0}</p>
        </div>
      </div>
      {bySubject.length > 0 && (
        <div>
          <p className="text-xs font-medium text-gray-400 mb-2">{t('dashboard.timeBySubject')}</p>
          <SubjectPie data={bySubject} />
        </div>
      )}
      {sessions.length > 0 && (
        <div>
          <p className="text-xs font-medium text-gray-400 mb-2">{t('teacher.recentSessions')}</p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {sessions.slice(0, 10).map((s) => (
              <div key={s.id} className="flex items-center justify-between text-xs bg-[#111827] rounded-lg px-3 py-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.subject.color }} />
                  <span className="text-gray-300">{s.subject.name}</span>
                </div>
                <span className="font-mono text-indigo-400">{fmt(s.duration)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentsPage() {
  const { t } = useTranslation();
  const [classrooms, setClassrooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    api.get('/classrooms').then((r) => {
      setClassrooms(r.data.classrooms);
      if (r.data.classrooms.length) setSelected(r.data.classrooms[0].id);
    });
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    api.get(`/teacher/classrooms/${selected}/students`).then((r) => setStudents(r.data.students)).finally(() => setLoading(false));
  }, [selected]);

  const filtered = students.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-heading text-3xl text-white">{t('nav.students')}</h1>
        <p className="text-gray-500 text-sm mt-1">{t('teacher.studentsSubtitle')}</p>
      </div>

      <div className="flex gap-3 flex-wrap">
        {classrooms.map((c) => (
          <button key={c.id} onClick={() => setSelected(c.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${selected === c.id ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400' : 'border-white/10 text-gray-400 hover:text-white'}`}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('teacher.searchStudents')}
          className="w-full bg-[#0D1526] border border-white/8 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
        />
      </div>

      <div className="bg-[#0D1526] border border-white/8 rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              {[t('teacher.student'), t('teacher.totalTime'), t('dashboard.thisWeek'), t('dashboard.currentStreak'), t('sessions.title'), ''].map((h, i) => (
                <th key={i} className="text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="border-b border-white/5">
                {Array.from({ length: 6 }).map((_, j) => <td key={j} className="px-5 py-4"><Skeleton className="h-4 w-20" /></td>)}
              </tr>
            )) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-16 text-gray-500"><Users className="mx-auto mb-2 text-gray-700" size={32} />{t('teacher.noStudents')}</td></tr>
            ) : filtered.map((s, i) => (
              <tr key={s.id} className="border-b border-white/5 hover:bg-white/3 transition-colors cursor-pointer" onClick={() => setDetail(s.id)}>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-600 font-mono w-4">#{i+1}</span>
                    <Avatar name={s.name} color={s.avatarColor} size="sm" />
                    <div>
                      <p className="text-sm text-white font-medium">{s.name}</p>
                      <p className="text-xs text-gray-500">{s.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5 font-mono text-sm text-indigo-400">{fmt(s.totalMinutes)}</td>
                <td className="px-5 py-3.5 font-mono text-sm text-gray-300">{fmt(s.weekMinutes)}</td>
                <td className="px-5 py-3.5">
                  <span className={`font-mono text-sm ${s.streak > 0 ? 'text-amber-400' : 'text-gray-600'}`}>
                    {s.streak > 0 ? `🔥 ${s.streak}d` : '—'}
                  </span>
                </td>
                <td className="px-5 py-3.5 font-mono text-sm text-gray-400">{s.sessionCount}</td>
                <td className="px-5 py-3.5 text-gray-500"><ChevronRight size={14} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detail && (
        <Modal title={t('teacher.studentDetail')} onClose={() => setDetail(null)} wide>
          <StudentDetail studentId={detail} onClose={() => setDetail(null)} />
        </Modal>
      )}
    </div>
  );
}
