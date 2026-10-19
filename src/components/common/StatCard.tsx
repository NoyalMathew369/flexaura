import React from 'react';

export interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subtext?: string;
  icon: React.ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
    neutral?: boolean;
  };
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  unit,
  subtext,
  icon,
  trend,
}) => {
  return (
    <div className="bg-navy-900 border border-navy-800 rounded-lg p-4 shadow-subtle flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase font-mono">
          {label}
        </span>
        <div className="p-1.5 rounded bg-navy-850 border border-navy-750 text-teal-400 shrink-0">
          {icon}
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight text-white font-mono tabular-nums">
            {value}
          </span>
          {unit && <span className="text-xs font-medium text-slate-400">{unit}</span>}
        </div>

        {(trend || subtext) && (
          <div className="mt-2 flex items-center gap-2 text-xs">
            {trend && (
              <span
                className={`font-semibold text-[10px] px-1.5 py-0.5 rounded uppercase font-mono ${
                  trend.neutral
                    ? 'bg-navy-800 text-slate-300'
                    : trend.isPositive
                    ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800'
                    : 'bg-rose-950/80 text-rose-400 border border-rose-800'
                }`}
              >
                {trend.value}
              </span>
            )}
            {subtext && <span className="text-slate-400 truncate text-[11px]">{subtext}</span>}
          </div>
        )}
      </div>
    </div>
  );
};
