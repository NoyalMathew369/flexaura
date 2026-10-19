import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  className = '',
}) => {
  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5 font-medium tracking-wide',
    md: 'text-xs px-2.5 py-0.5 font-medium tracking-wide',
  }[size];

  const variantStyles = {
    info: 'bg-teal-950/70 text-teal-300 border border-teal-800/80',
    success: 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/80',
    warning: 'bg-amber-950/70 text-amber-300 border border-amber-800/80',
    danger: 'bg-rose-950/70 text-rose-300 border border-rose-800/80',
    neutral: 'bg-navy-850 text-slate-300 border border-navy-750',
  }[variant];

  return (
    <span
      className={`inline-flex items-center rounded uppercase font-mono ${sizeStyles} ${variantStyles} ${className}`}
    >
      {children}
    </span>
  );
};
