import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Edit2, Trash2, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios.js';
import Modal from '../components/ui/Modal.jsx';
import Badge from '../components/ui/Badge.jsx';
import { CardSkeleton } from '../components/ui/Skeleton.jsx';
import Recommendations from '../components/Recommendations.jsx';
import { useRecommendations } from '../hooks/useRecommendations.js';

const COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b',
  '#10b981', '#06b6d4', '#3b82f6', '#f97316', '#84cc16',
];

const STATUS_KEYS = ['not_started', 'in_progress', 'mastered'];

function SubjectForm({ initial, onSave, onClose, loading }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(
    initial || { name: '', color: COLORS[0], goalHours: 10, status: 'not_started' }
  );
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(form); }} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('subjects.subjectName')}</label>
        <input
          value={form.name}
          onChange={set('name')}
          required
          className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
          placeholder={t('subjects.namePlaceholder')}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-400 mb-2">{t('subjects.color')}</label>
        <div className="flex gap-2 flex-wrap">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setForm((f) => ({ ...f, color: c }))}
              className={`w-7 h-7 rounded-full transition-transform ${form.color === c ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-[#0B1121]' : ''}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('subjects.goalHours')}</label>
          <input
            type="number"
            value={form.goalHours}
            onChange={(e) => setForm((f) => ({ ...f, goalHours: parseFloat(e.target.value) }))}
            min={1}
            className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('subjects.status')}</label>
          <select
            value={form.status}
            onChange={set('status')}
            className="w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
          >
            {STATUS_KEYS.map((k) => <option key={k} value={k}>{t(`status.${k}`)}</option>)}
          </select>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 rounded-lg border border-[#1a2235] text-gray-400 hover:text-white text-sm transition-colors">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm transition-colors">
          {loading ? t('common.saving') : initial ? t('common.update') : t('common.create')}
        </button>
      </div>
    </form>
  );
}

export default function SubjectsPage() {
  const { t } = useTranslation();
  const [subjects, setSubjects] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/subjects'),
      api.get('/sessions?limit=200'),
    ]).then(([s, se]) => {
      setSubjects(s.data.subjects);
      setSessions(se.data.sessions);
    }).finally(() => setLoading(false));
  }, []);

  const recommendations = useRecommendations({ subjects, sessions });

  async function handleSave(form) {
    setSaving(true);
    try {
      if (modal === 'create') {
        const { data } = await api.post('/subjects', form);
        setSubjects((s) => [data.subject, ...s]);
        toast.success(t('subjects.created'));
      } else {
        const { data } = await api.put(`/subjects/${modal.id}`, form);
        setSubjects((s) => s.map((x) => x.id === modal.id ? { ...x, ...data.subject } : x));
        toast.success(t('subjects.updated'));
      }
      setModal(null);
    } catch (err) {
      toast.error(err.response?.data?.error || t('subjects.failedSave'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm(t('subjects.deleteConfirm'))) return;
    try {
      await api.delete(`/subjects/${id}`);
      setSubjects((s) => s.filter((x) => x.id !== id));
      toast.success(t('subjects.deleted'));
    } catch {
      toast.error(t('subjects.failedDelete'));
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl text-white">{t('subjects.title')}</h1>
          <p className="text-gray-500 text-sm mt-1">
            {t('subjects.subtitle', { count: subjects.length })}
          </p>
        </div>
        <button
          onClick={() => setModal('create')}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          {t('subjects.new')}
        </button>
      </div>

      {/* Recommendations panel */}
      <Recommendations recommendations={recommendations} loading={loading} />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : subjects.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="mx-auto text-gray-700 mb-3" size={40} />
          <p className="text-gray-500">{t('subjects.noSubjects')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((s) => {
            const totalHours = (s.totalMinutes || 0) / 60;
            const pct = Math.min(100, Math.round((totalHours / (s.goalHours || 10)) * 100));

            // Check if this subject has a recommendation
            const hasRec = recommendations.some((r) => r.subject === s.name);

            return (
              <div
                key={s.id}
                className={`bg-[#0B1121] border rounded-xl p-5 hover:border-[#243049] transition-colors group ${hasRec ? 'border-amber-500/30' : 'border-[#1a2235]'}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                    <h3 className="font-medium text-white truncate">{s.name}</h3>
                    {hasRec && (
                      <span className="text-amber-400 text-xs" title={t('recommendations.title')}>●</span>
                    )}
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setModal(s)} className="p-1.5 rounded-lg text-gray-500 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="mb-3">
                  <Badge status={s.status} />
                </div>

                <div className="space-y-1.5 mb-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">{Math.round(totalHours * 10) / 10}h {t('subjects.studied')}</span>
                    <span className="font-mono text-gray-500">{pct}% {t('common.of')} {s.goalHours}h</span>
                  </div>
                  <div className="h-1.5 bg-[#1a2235] rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: s.color }} />
                  </div>
                </div>

                <p className="text-xs text-gray-600">
                  {t('subjects.sessions', { count: s.sessionCount || 0 })}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <Modal
          title={modal === 'create' ? t('subjects.new') : t('subjects.editTitle', { name: modal.name })}
          onClose={() => setModal(null)}
        >
          <SubjectForm
            initial={modal !== 'create' ? modal : undefined}
            onSave={handleSave}
            onClose={() => setModal(null)}
            loading={saving}
          />
        </Modal>
      )}
    </div>
  );
}
