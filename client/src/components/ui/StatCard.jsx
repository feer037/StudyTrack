export default function StatCard({ icon: Icon, label, value, sub, accent = 'indigo', loading }) {
  const accents = {
    indigo: 'text-indigo-400 bg-indigo-500/10',
    amber: 'text-amber-400 bg-amber-500/10',
    green: 'text-emerald-400 bg-emerald-500/10',
    red: 'text-red-400 bg-red-500/10',
    purple: 'text-purple-400 bg-purple-500/10',
  };

  return (
    <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl p-5 flex items-start gap-4 hover:border-[#243049] transition-colors">
      <div className={`p-2.5 rounded-lg ${accents[accent]}`}>
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">{label}</p>
        {loading ? (
          <div className="h-7 w-24 bg-[#1a2235] rounded animate-pulse mt-1" />
        ) : (
          <p className="font-mono text-2xl font-medium text-white mt-0.5">{value}</p>
        )}
        {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}
