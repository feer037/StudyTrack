import { useTranslation } from 'react-i18next';

const variants = {
  not_started: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
  in_progress:  'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  mastered:     'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
};

export default function Badge({ status }) {
  const { t } = useTranslation();
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${variants[status] || variants.not_started}`}>
      {t(`status.${status}`, status)}
    </span>
  );
}
