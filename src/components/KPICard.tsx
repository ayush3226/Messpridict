import React from 'react';

interface KPICardProps {
  label: string;
  value: string | number;
  subtext?: string;
  tone?: 'default' | 'amber' | 'red' | 'green' | 'indigo';
  icon?: React.ReactNode;
}

export function KPICard({
  label,
  value,
  subtext,
  tone = 'default',
  icon,
}: KPICardProps) {
  const toneStyles: Record<NonNullable<KPICardProps['tone']>, string> = {
    default: 'bg-white border-slate-200',
    amber: 'bg-amber-50/80 border-amber-200',
    red: 'bg-red-50/80 border-red-200',
    green: 'bg-emerald-50/70 border-emerald-200',
    indigo: 'bg-indigo-50/70 border-indigo-200',
  };

  const valueStyles: Record<NonNullable<KPICardProps['tone']>, string> = {
    default: 'text-slate-900',
    amber: 'text-amber-900',
    red: 'text-red-900',
    green: 'text-emerald-900',
    indigo: 'text-indigo-900',
  };

  return (
    <div className={`rounded-xl border p-4 sm:p-5 transition-colors ${toneStyles[tone]}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 leading-snug">{label}</p>
        {icon && <div className="text-slate-400 shrink-0">{icon}</div>}
      </div>
      <p className={`mt-2 text-2xl sm:text-3xl font-bold font-mono-num tracking-tight ${valueStyles[tone]}`}>
        {value}
      </p>
      {subtext && <p className="mt-1 text-xs text-slate-500">{subtext}</p>}
    </div>
  );
}
