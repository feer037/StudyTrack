import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { School, Plus, Copy, Users, LogIn, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios.js';
import useAuthStore from '../store/useAuthStore.js';
import Avatar from '../components/Avatar.jsx';
import Modal from '../components/ui/Modal.jsx';

export default function ClassroomPage() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher';
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ name: '', code: '' });
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(null);

  useEffect(() => {
    api.get('/classrooms').then((r) => setClassrooms(r.data.classrooms)).finally(() => setLoading(false));
  }, []);

  function copyCode(code) {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/classrooms', { name: form.name });
      setClassrooms((c) => [data.classroom, ...c]);
      toast.success(t('classroom.created'));
      setModal(null);
      setForm({ name: '', code: '' });
    } catch (err) { toast.error(err.response?.data?.error || t('common.error')); }
    finally { setSaving(false); }
  }

  async function handleJoin(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/classrooms/join', { code: form.code });
      setClassrooms((c) => [data.classroom, ...c]);
      toast.success(t('classroom.joined'));
      setModal(null);
      setForm({ name: '', code: '' });
    } catch (err) { toast.error(err.response?.data?.error || t('classroom.notFound')); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl text-white">{isTeacher ? t('classroom.myClassrooms') : t('classroom.myClasses')}</h1>
          <p className="text-gray-500 text-sm mt-1">{t('classroom.subtitle', { count: classrooms.length })}</p>
        </div>
        <button
          onClick={() => setModal(isTeacher ? 'create' : 'join')}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          {isTeacher ? <Plus size={16} /> : <LogIn size={16} />}
          {isTeacher ? t('classroom.create') : t('classroom.join')}
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => <div key={i} className="h-40 bg-[#0D1526] border border-white/5 rounded-2xl animate-pulse" />)}
        </div>
      ) : classrooms.length === 0 ? (
        <div className="text-center py-24">
          <School className="mx-auto text-gray-700 mb-4" size={48} />
          <p className="text-gray-400 font-medium">{t('classroom.empty')}</p>
          <p className="text-gray-600 text-sm mt-1">{isTeacher ? t('classroom.emptyTeacher') : t('classroom.emptyStudent')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classrooms.map((c) => (
            <div key={c.id} className="group bg-[#0D1526] border border-white/8 rounded-2xl p-5 hover:border-indigo-500/30 transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/15 flex items-center justify-center">
                  <School className="text-indigo-400" size={20} />
                </div>
                {isTeacher && (
                  <button
                    onClick={() => copyCode(c.code)}
                    className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-indigo-400 transition-colors"
                  >
                    {copied === c.code ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span className="font-mono font-bold tracking-widest">{c.code}</span>
                  </button>
                )}
              </div>
              <h3 className="font-semibold text-white text-base mb-1">{c.name}</h3>
              {!isTeacher && c.teacher && (
                <div className="flex items-center gap-2 mb-3">
                  <Avatar name={c.teacher.name} color={c.teacher.avatarColor} size="xs" />
                  <span className="text-xs text-gray-500">{c.teacher.name}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-2">
                <Users size={12} />
                <span>{t('classroom.members', { count: c._count?.members ?? 0 })}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal === 'create' && (
        <Modal title={t('classroom.create')} onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('classroom.name')}</label>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                placeholder="e.g. Physics 2024"
                required
              />
            </div>
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => setModal(null)} className="flex-1 px-4 py-2.5 rounded-xl border border-white/10 text-gray-400 hover:text-white text-sm transition-colors">{t('common.cancel')}</button>
              <button type="submit" disabled={saving} className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors">{saving ? t('common.saving') : t('classroom.create')}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'join' && (
        <Modal title={t('classroom.join')} onClose={() => setModal(null)}>
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('classroom.code')}</label>
              <input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className="w-full bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono tracking-widest uppercase focus:outline-none focus:border-indigo-500 transition-colors"
                placeholder="ABC123"
                maxLength={6}
                required
              />
              <p className="text-xs text-gray-600 mt-1">{t('classroom.codeHint')}</p>
            </div>
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => setModal(null)} className="flex-1 px-4 py-2.5 rounded-xl border border-white/10 text-gray-400 hover:text-white text-sm transition-colors">{t('common.cancel')}</button>
              <button type="submit" disabled={saving} className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors">{saving ? t('common.saving') : t('classroom.join')}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
