import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  badge?: React.ReactNode;
  footer?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  title,
  subtitle,
  action,
  badge,
  footer,
}) => {
  return (
    <div className={`bg-navy-900 border border-navy-800 rounded-lg shadow-subtle flex flex-col ${className}`}>
      {(title || subtitle || action || badge) && (
        <div className="px-5 py-3.5 border-b border-navy-800 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              {title && <h3 className="text-sm font-semibold tracking-tight text-slate-100">{title}</h3>}
              {badge}
            </div>
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-5 flex-1">{children}</div>
      {footer && (
        <div className="px-5 py-3 bg-navy-950/40 border-t border-navy-800 text-xs text-slate-400 shrink-0">
          {footer}
        </div>
      )}
    </div>
  );
};
