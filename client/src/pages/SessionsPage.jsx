import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Edit2, Trash2, Clock, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../api/axios.js';
import Modal from '../components/ui/Modal.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';

const DIFFICULTY_KEYS = ['', 'easy', 'moderate', 'normal', 'hard', 'veryHard'];
const DIFFICULTY_COLORS = ['', 'text-emerald-400', 'text-lime-400', 'text-amber-400', 'text-orange-400', 'text-red-400'];

function SessionForm({ initial, subjects, onSave, onClose, loading }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(
    initial
      ? { ...initial, date: format(parseISO(initial.date), "yyyy-MM-dd'T'HH:mm"), subjectId: initial.subjectId || initial.subject?.id }
      : { date: format(new Date(), "yyyy-MM-dd'T'HH:mm"), duration: 60, difficulty: 3, notes: '', subjectId: subjects[0]?.id || '' }
  );
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...form, date: new Date(form.date).toISOString(), duration: parseInt(form.duration), difficulty: parseInt(form.difficulty) });
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('sessions.subject')}</label>
          <select
            value={form.subjectId}
            onChange={set('subjectId')}
            required
            className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
          >
            <option value="">{t('sessions.selectSubject')}</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('sessions.dateTime')}</label>
          <input
            type="datetime-local"
            value={form.date}
            onChange={set('date')}
            required
            className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('sessions.durationMinutes')}</label>
          <input
            type="number"
            value={form.duration}
            onChange={set('duration')}
            min={1}
            required
            className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-400 mb-2">
          {t('sessions.difficultyLabel', { label: t(`sessions.${DIFFICULTY_KEYS[form.difficulty]}`) })}
        </label>
        <input
          type="range"
          min={1}
          max={5}
          value={form.difficulty}
          onChange={set('difficulty')}
          className="w-full accent-indigo-500"
        />
        <div className="flex justify-between text-xs text-gray-600 mt-1">
          <span>{t('sessions.easy')}</span><span>{t('sessions.veryHard')}</span>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('sessions.notes')}</label>
        <textarea
          value={form.notes}
          onChange={set('notes')}
          rows={3}
          className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
          placeholder={t('sessions.notesPlaceholder')}
        />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 rounded-lg border border-[#1a2235] text-gray-400 hover:text-white text-sm transition-colors">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm transition-colors">
          {loading ? t('common.saving') : initial ? t('common.update') : t('sessions.add')}
        </button>
      </div>
    </form>
  );
}

export default function SessionsPage() {
  const { t } = useTranslation();
  const [sessions, setSessions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ subjectId: '', from: '', to: '', difficulty: '' });
  const [showFilters, setShowFilters] = useState(false);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (filters.subjectId) params.set('subjectId', filters.subjectId);
      if (filters.from) params.set('from', new Date(filters.from).toISOString());
      if (filters.to) params.set('to', new Date(filters.to + 'T23:59:59').toISOString());
      if (filters.difficulty) params.set('difficulty', filters.difficulty);
      const { data } = await api.get(`/sessions?${params}`);
      setSessions(data.sessions);
      setTotalPages(data.pages);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { api.get('/subjects').then((r) => setSubjects(r.data.subjects)); }, []);
  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  async function handleSave(form) {
    setSaving(true);
    try {
      if (modal === 'create') {
        const { data } = await api.post('/sessions', form);
        setSessions((s) => [data.session, ...s]);
        toast.success(t('sessions.added'));
      } else {
        const { data } = await api.put(`/sessions/${modal.id}`, form);
        setSessions((s) => s.map((x) => x.id === modal.id ? data.session : x));
        toast.success(t('sessions.updated'));
      }
      setModal(null);
    } catch (err) {
      toast.error(err.response?.data?.error || t('sessions.failedSave'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm(t('sessions.deleteConfirm'))) return;
    try {
      await api.delete(`/sessions/${id}`);
      setSessions((s) => s.filter((x) => x.id !== id));
      setTotal((t) => t - 1);
      toast.success(t('sessions.deleted'));
    } catch {
      toast.error(t('sessions.failedDelete'));
    }
  }

  const setFilter = (k) => (e) => { setFilters((f) => ({ ...f, [k]: e.target.value })); setPage(1); };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl text-white">{t('sessions.title')}</h1>
          <p className="text-gray-500 text-sm mt-1">
            {t('sessions.subtitle', { count: total })}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${showFilters ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10' : 'border-[#1a2235] text-gray-400 hover:text-white'}`}
          >
            <Filter size={15} />
            {t('sessions.filters')}
          </button>
          <button
            onClick={() => setModal('create')}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            {t('sessions.add')}
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl p-4 grid grid-cols-2 lg:grid-cols-4 gap-3 animate-slide-in">
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('sessions.subject')}</label>
            <select value={filters.subjectId} onChange={setFilter('subjectId')} className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
              <option value="">{t('sessions.allSubjects')}</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('sessions.from')}</label>
            <input type="date" value={filters.from} onChange={setFilter('from')} className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('sessions.to')}</label>
            <input type="date" value={filters.to} onChange={setFilter('to')} className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('sessions.difficulty')}</label>
            <select value={filters.difficulty} onChange={setFilter('difficulty')} className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
              <option value="">{t('sessions.any')}</option>
              {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>{t(`sessions.${DIFFICULTY_KEYS[d]}`)}</option>)}
            </select>
          </div>
        </div>
      )}

      <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#1a2235]">
              {[t('sessions.date'), t('sessions.subject'), t('sessions.duration'), t('sessions.difficulty'), t('sessions.notes'), ''].map((h, i) => (
                <th key={i} className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-5 py-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-[#1a2235]">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j} className="px-5 py-3.5"><Skeleton className="h-4 w-20" /></td>
                  ))}
                </tr>
              ))
            ) : sessions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center">
                  <Clock className="mx-auto text-gray-700 mb-3" size={36} />
                  <p className="text-gray-500">{t('sessions.noSessions')}</p>
                </td>
              </tr>
            ) : (
              sessions.map((s) => (
                <tr key={s.id} className="border-b border-[#1a2235] hover:bg-[#111827] transition-colors group">
                  <td className="px-5 py-3.5 text-sm text-gray-300 font-mono">
                    {format(parseISO(s.date), 'MMM d, yyyy')}
                    <div className="text-xs text-gray-600">{format(parseISO(s.date), 'HH:mm')}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.subject?.color }} />
                      <span className="text-sm text-gray-200">{s.subject?.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-sm text-gray-300">
                    {s.duration >= 60 ? `${Math.floor(s.duration / 60)}h ${s.duration % 60}m` : `${s.duration}m`}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`text-sm font-medium ${DIFFICULTY_COLORS[s.difficulty]}`}>
                      {'●'.repeat(s.difficulty)}<span className="text-gray-700">{'●'.repeat(5 - s.difficulty)}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-gray-500 max-w-xs truncate">{s.notes || '—'}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity justify-end">
                      <button onClick={() => setModal(s)} className="p-1.5 rounded-lg text-gray-500 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-[#1a2235]">
            <span className="text-xs text-gray-500">{t('sessions.page', { page, total: totalPages })}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg text-gray-400 hover:text-white disabled:opacity-30 hover:bg-[#1a2235] transition-colors">
                <ChevronLeft size={16} />
              </button>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg text-gray-400 hover:text-white disabled:opacity-30 hover:bg-[#1a2235] transition-colors">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {modal && (
        <Modal title={modal === 'create' ? t('sessions.addTitle') : t('sessions.editTitle')} onClose={() => setModal(null)}>
          <SessionForm
            initial={modal !== 'create' ? modal : undefined}
            subjects={subjects}
            onSave={handleSave}
            onClose={() => setModal(null)}
            loading={saving}
          />
        </Modal>
      )}
    </div>
  );
}
