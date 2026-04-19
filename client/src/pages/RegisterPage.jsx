import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { GraduationCap, GraduationCap as Cap, Users } from 'lucide-react';
import useAuthStore from '../store/useAuthStore.js';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', teacherCode: '' });
  const [loading, setLoading] = useState(false);
  const { register } = useAuthStore();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form.name, form.email, form.password, form.role, form.teacherCode);
      toast.success(t('auth.registerSuccess'));
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || t('auth.registerFailed'));
    } finally {
      setLoading(false);
    }
  }

  const inputCls = 'w-full bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors';

  return (
    <div className="min-h-screen bg-[#060B18] flex items-center justify-center p-4">
      {/* Background gradient */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.08)_0%,_transparent_60%)] pointer-events-none" />

      <div className="relative w-full max-w-sm animate-slide-in">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 flex items-center justify-center">
            <GraduationCap className="text-indigo-400" size={22} />
          </div>
          <span className="font-heading text-2xl text-white">StudyTrack</span>
        </div>

        <div className="bg-[#0D1526] border border-white/8 rounded-2xl p-8 shadow-2xl">
          <h1 className="font-heading text-xl text-white mb-1">{t('auth.createAccount')}</h1>
          <p className="text-sm text-gray-500 mb-6">{t('auth.startTracking')}</p>

          {/* Role selector */}
          <div className="grid grid-cols-2 gap-2 mb-5">
            {[
              { value: 'student', icon: Users, label: t('roles.student') },
              { value: 'teacher', icon: Cap, label: t('roles.teacher') },
            ].map(({ value, icon: Icon, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => setForm((f) => ({ ...f, role: value }))}
                className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border text-sm font-medium transition-all ${
                  form.role === value
                    ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                    : 'border-white/10 text-gray-400 hover:border-white/20 hover:text-white'
                }`}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('auth.name')}</label>
              <input type="text" value={form.name} onChange={set('name')} className={inputCls} placeholder="John Doe" required minLength={2} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('auth.email')}</label>
              <input type="email" value={form.email} onChange={set('email')} className={inputCls} placeholder="you@example.com" required />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('auth.password')}</label>
              <input type="password" value={form.password} onChange={set('password')} className={inputCls} placeholder="Min. 8 characters" required minLength={8} />
            </div>
            {form.role === 'teacher' && (
              <div className="animate-slide-in">
                <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('auth.teacherCode')}</label>
                <input type="text" value={form.teacherCode} onChange={set('teacherCode')} className={inputCls} placeholder={t('auth.teacherCodePlaceholder')} required />
                <p className="text-[10px] text-gray-600 mt-1">{t('auth.teacherCodeHint')}</p>
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors mt-1"
            >
              {loading ? t('auth.creating') : t('auth.createAccount')}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            {t('auth.hasAccount')}{' '}
            <Link to="/login" className="text-indigo-400 hover:text-indigo-300">{t('auth.signIn')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
