import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';

const ACCENT_CLASSES = {
  red: 'border-red-500/30 bg-red-500/5',
  amber: 'border-amber-500/30 bg-amber-500/5',
  indigo: 'border-indigo-500/30 bg-indigo-500/5',
  green: 'border-emerald-500/30 bg-emerald-500/5',
  purple: 'border-purple-500/30 bg-purple-500/5',
  orange: 'border-orange-500/30 bg-orange-500/5',
  gray: 'border-gray-500/30 bg-gray-500/5',
};

const DOT_CLASSES = {
  red: 'bg-red-400',
  amber: 'bg-amber-400',
  indigo: 'bg-indigo-400',
  green: 'bg-emerald-400',
  purple: 'bg-purple-400',
  orange: 'bg-orange-400',
  gray: 'bg-gray-400',
};

export default function Recommendations({ recommendations = [], loading }) {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl overflow-hidden">
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-between w-full px-5 py-4 hover:bg-[#111827] transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <Lightbulb size={16} className="text-amber-400" />
          <span className="font-medium text-white text-sm">{t('recommendations.title')}</span>
          {!loading && recommendations.length > 0 && (
            <span className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full px-2 py-0.5">
              {recommendations.length}
            </span>
          )}
        </div>
        {collapsed ? <ChevronDown size={15} className="text-gray-500" /> : <ChevronUp size={15} className="text-gray-500" />}
      </button>

      {!collapsed && (
        <div className="px-5 pb-5">
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-[#1a2235] rounded-lg animate-pulse" />
              ))}
            </div>
          ) : recommendations.length === 0 ? (
            <p className="text-sm text-gray-500 py-2">{t('recommendations.noRecommendations')}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className={`flex items-start gap-3 border rounded-xl px-4 py-3 ${ACCENT_CLASSES[rec.accent] || ACCENT_CLASSES.gray}`}
                >
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${DOT_CLASSES[rec.accent] || DOT_CLASSES.gray}`}
                    style={rec.color ? { backgroundColor: rec.color } : {}}
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-gray-500 mb-0.5">
                      {t(`recommendations.${rec.label}`)}
                    </p>
                    <p
                      className="text-sm text-gray-200 leading-snug"
                      dangerouslySetInnerHTML={{
                        __html: t(`recommendations.${rec.type}`, {
                          subject: rec.subject,
                          days: rec.days,
                          pct: rec.pct,
                        }),
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
