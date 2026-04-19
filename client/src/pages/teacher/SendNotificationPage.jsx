import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, Send, Check, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Avatar from '../../components/Avatar.jsx';

const TYPES = [
  { value: 'info',    label: 'Info',    color: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-400' },
  { value: 'success', label: 'Success', color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400' },
  { value: 'warning', label: 'Warning', color: 'border-amber-500/40 bg-amber-500/10 text-amber-400' },
  { value: 'urgent',  label: 'Urgent',  color: 'border-red-500/40 bg-red-500/10 text-red-400' },
];

export default function SendNotificationPage() {
  const { t } = useTranslation();
  const [classrooms, setClassrooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({ title: '', message: '', type: 'info' });
  const [recipientIds, setRecipientIds] = useState([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    api.get('/classrooms').then((r) => { setClassrooms(r.data.classrooms); if (r.data.classrooms.length) setSelected(r.data.classrooms[0].id); });
  }, []);

  useEffect(() => {
    if (!selected) return;
    api.get(`/teacher/classrooms/${selected}/students`).then((r) => {
      setStudents(r.data.students);
      setRecipientIds(r.data.students.map((s) => s.id));
    });
  }, [selected]);

  function toggleRecipient(id) {
    setRecipientIds((ids) => ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  }

  function toggleAll() {
    setRecipientIds(recipientIds.length === students.length ? [] : students.map((s) => s.id));
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!recipientIds.length) { toast.error(t('notification.noRecipients')); return; }
    setSending(true);
    try {
      await api.post('/notifications', { ...form, recipientIds });
      setSent(true);
      setForm({ title: '', message: '', type: 'info' });
      setTimeout(() => setSent(false), 3000);
      toast.success(t('notification.sent', { count: recipientIds.length }));
    } catch (err) { toast.error(err.response?.data?.error || t('common.error')); }
    finally { setSending(false); }
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="font-heading text-3xl text-white">{t('nav.sendNotification')}</h1>
        <p className="text-gray-500 text-sm mt-1">{t('notification.subtitle')}</p>
      </div>

      {classrooms.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {classrooms.map((c) => (
            <button key={c.id} onClick={() => setSelected(c.id)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${selected === c.id ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400' : 'border-white/10 text-gray-400 hover:text-white'}`}>
              {c.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Compose */}
        <form onSubmit={handleSend} className="bg-[#0D1526] border border-white/8 rounded-2xl p-5 space-y-4">
          <h2 className="font-medium text-white flex items-center gap-2 text-sm"><Bell size={15} className="text-indigo-400" />{t('notification.compose')}</h2>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('notification.type')}</label>
            <div className="grid grid-cols-4 gap-1.5">
              {TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, type: type.value }))}
                  className={`py-1.5 rounded-lg text-xs font-semibold border transition-all ${form.type === type.value ? type.color : 'border-white/10 text-gray-500 hover:text-white'}`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('notification.titleField')}</label>
            <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required maxLength={200}
              className="w-full bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500"
              placeholder={t('notification.titlePlaceholder')} />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('notification.message')}</label>
            <textarea value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} required rows={4} maxLength={2000}
              className="w-full bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 resize-none"
              placeholder={t('notification.messagePlaceholder')} />
          </div>

          <button type="submit" disabled={sending || !recipientIds.length}
            className={`w-full flex items-center justify-center gap-2 font-medium py-2.5 rounded-xl text-sm transition-all ${
              sent ? 'bg-emerald-600 text-white' : 'bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white'
            }`}>
            {sent ? <><Check size={15} />{t('notification.sent', { count: recipientIds.length })}</> : sending ? t('common.saving') : <><Send size={15} />{t('notification.send', { count: recipientIds.length })}</>}
          </button>
        </form>

        {/* Recipients */}
        <div className="bg-[#0D1526] border border-white/8 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-medium text-white text-sm flex items-center gap-2"><Users size={15} className="text-indigo-400" />{t('notification.recipients')}</h2>
            <button onClick={toggleAll} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
              {recipientIds.length === students.length ? t('notification.deselectAll') : t('notification.selectAll')}
            </button>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {students.map((s) => (
              <label key={s.id} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${recipientIds.includes(s.id) ? 'bg-indigo-500/10' : 'hover:bg-white/3'}`}>
                <input type="checkbox" checked={recipientIds.includes(s.id)} onChange={() => toggleRecipient(s.id)} className="hidden" />
                <div className={`w-4 h-4 rounded flex items-center justify-center border transition-all ${recipientIds.includes(s.id) ? 'bg-indigo-500 border-indigo-500' : 'border-white/20'}`}>
                  {recipientIds.includes(s.id) && <Check size={10} className="text-white" />}
                </div>
                <Avatar name={s.name} color={s.avatarColor} size="sm" />
                <span className="text-sm text-gray-200 flex-1 truncate">{s.name}</span>
              </label>
            ))}
          </div>
          <p className="text-xs text-gray-600 mt-3 text-center">{t('notification.selectedCount', { count: recipientIds.length, total: students.length })}</p>
        </div>
      </div>
    </div>
  );
}
