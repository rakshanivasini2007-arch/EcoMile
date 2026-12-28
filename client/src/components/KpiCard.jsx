export default function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'emerald',
  trend,
}) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
    slate: 'bg-slate-100 text-slate-700 ring-slate-600/15',
    teal: 'bg-teal-50 text-teal-700 ring-teal-600/15',
    amber: 'bg-amber-50 text-amber-700 ring-amber-600/15',
    blue: 'bg-blue-50 text-blue-700 ring-blue-600/15',
    rose: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  };

  return (
    <div className="card group p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300/90 hover:shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-[26px]">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform group-hover:scale-105 ${
              tones[tone] || tones.emerald
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(subtext || trend) && (
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          {trend && (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
              {trend}
            </span>
          )}
          <span className="truncate">{subtext}</span>
        </div>
      )}
    </div>
  );
}
