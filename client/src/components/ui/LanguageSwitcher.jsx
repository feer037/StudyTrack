import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Check } from 'lucide-react';

const LANGUAGES = [
  { code: 'es', flag: '🇪🇸' },
  { code: 'en', flag: '🇬🇧' },
  { code: 'fr', flag: '🇫🇷' },
  { code: 'pt', flag: '🇧🇷' },
];

export default function LanguageSwitcher({ collapsed }) {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = LANGUAGES.find((l) => l.code === i18n.language) || LANGUAGES[0];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:text-gray-200 hover:bg-[#1a2235] transition-colors ${collapsed ? 'justify-center' : ''}`}
        title={collapsed ? t('lang.select') : undefined}
      >
        <Globe size={16} className="shrink-0" />
        {!collapsed && (
          <span className="flex-1 text-left text-xs truncate">
            {current.flag} {t(`lang.${current.code}`)}
          </span>
        )}
      </button>

      {open && (
        <div className={`absolute ${collapsed ? 'left-12' : 'left-0 right-0'} bottom-full mb-1 bg-[#111827] border border-[#1a2235] rounded-xl shadow-xl overflow-hidden z-50 animate-slide-in`}>
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => { i18n.changeLanguage(lang.code); setOpen(false); }}
              className="flex items-center gap-2.5 w-full px-3.5 py-2.5 text-sm text-gray-300 hover:bg-[#1a2235] hover:text-white transition-colors"
            >
              <span>{lang.flag}</span>
              <span className="flex-1 text-left">{t(`lang.${lang.code}`)}</span>
              {i18n.language === lang.code && <Check size={13} className="text-indigo-400" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
