import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { User, Mail, Lock, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios.js';
import useAuthStore from '../store/useAuthStore.js';

function Section({ title, children }) {
  return (
    <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl p-6">
      <h2 className="font-heading text-lg text-white mb-5">{title}</h2>
      {children}
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateUser } = useAuthStore();
  const { t, i18n } = useTranslation();
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [passwordForm, setPasswordForm] = useState({ password: '', confirm: '' });
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const setP = (k) => (e) => setProfileForm((f) => ({ ...f, [k]: e.target.value }));
  const setPw = (k) => (e) => setPasswordForm((f) => ({ ...f, [k]: e.target.value }));

  async function saveProfile(e) {
    e.preventDefault();
    setProfileLoading(true);
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      updateUser(data.user);
      toast.success(t('profile.profileUpdated'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('profile.failedUpdate'));
    } finally {
      setProfileLoading(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    if (passwordForm.password !== passwordForm.confirm) {
      toast.error(t('profile.passwordMismatch'));
      return;
    }
    setPasswordLoading(true);
    try {
      await api.put('/auth/profile', { password: passwordForm.password });
      setPasswordForm({ password: '', confirm: '' });
      toast.success(t('profile.passwordUpdated'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('profile.failedUpdate'));
    } finally {
      setPasswordLoading(false);
    }
  }

  const inputCls = 'w-full bg-[#111827] border border-[#1a2235] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors';

  const LANGUAGES = [
    { code: 'es', flag: '🇪🇸' },
    { code: 'en', flag: '🇬🇧' },
    { code: 'fr', flag: '🇫🇷' },
    { code: 'pt', flag: '🇧🇷' },
  ];

  return (
    <div className="max-w-xl space-y-6 animate-fade-in">
      <div>
        <h1 className="font-heading text-3xl text-white">{t('profile.title')}</h1>
        <p className="text-gray-500 text-sm mt-1">{t('profile.subtitle')}</p>
      </div>

      <Section title={t('profile.personalInfo')}>
        <form onSubmit={saveProfile} className="space-y-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1.5">
              <User size={12} /> {t('auth.name')}
            </label>
            <input value={profileForm.name} onChange={setP('name')} className={inputCls} required />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1.5">
              <Mail size={12} /> {t('auth.email')}
            </label>
            <input type="email" value={profileForm.email} onChange={setP('email')} className={inputCls} required />
          </div>
          <button
            type="submit"
            disabled={profileLoading}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium px-4 py-2.5 rounded-lg text-sm transition-colors"
          >
            <Save size={15} />
            {profileLoading ? t('profile.saving') : t('profile.saveChanges')}
          </button>
        </form>
      </Section>

      <Section title={t('profile.changePassword')}>
        <form onSubmit={savePassword} className="space-y-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1.5">
              <Lock size={12} /> {t('auth.newPassword')}
            </label>
            <input type="password" value={passwordForm.password} onChange={setPw('password')} className={inputCls} placeholder={t('auth.minChars')} minLength={8} required />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1.5">
              <Lock size={12} /> {t('auth.confirmPassword')}
            </label>
            <input type="password" value={passwordForm.confirm} onChange={setPw('confirm')} className={inputCls} placeholder={t('auth.repeatPassword')} required />
          </div>
          <button
            type="submit"
            disabled={passwordLoading}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium px-4 py-2.5 rounded-lg text-sm transition-colors"
          >
            <Lock size={15} />
            {passwordLoading ? t('profile.updating') : t('profile.updatePassword')}
          </button>
        </form>
      </Section>

      <Section title={t('lang.select')}>
        <div className="grid grid-cols-2 gap-2">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => i18n.changeLanguage(lang.code)}
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
                i18n.language === lang.code
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                  : 'border-[#1a2235] text-gray-400 hover:border-[#243049] hover:text-white'
              }`}
            >
              <span className="text-base">{lang.flag}</span>
              {t(`lang.${lang.code}`)}
            </button>
          ))}
        </div>
      </Section>

      <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl p-6">
        <h2 className="font-heading text-lg text-white mb-1">{t('profile.accountInfo')}</h2>
        <p className="text-xs text-gray-500">
          {t('profile.memberSince', {
            date: user ? new Date(user.createdAt).toLocaleDateString(i18n.language, { year: 'numeric', month: 'long', day: 'numeric' }) : '—',
          })}
        </p>
      </div>
    </div>
  );
}
