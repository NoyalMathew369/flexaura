import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info
} from 'lucide-react';
import { VisionGuidance } from '../../types/vision';

export interface PoseSetupGuideProps {
  guidance: VisionGuidance;
}

export const PoseSetupGuide: React.FC<PoseSetupGuideProps> = ({ guidance }) => {
  const isOptimal = guidance.code === 'OPTIMAL';

  const severityStyles = {
    success: 'bg-emerald-950/80 border-emerald-800 text-emerald-200',
    info: 'bg-navy-950/80 border-navy-800 text-slate-200',
    warning: 'bg-amber-950/80 border-amber-800 text-amber-200',
    alert: 'bg-rose-950/80 border-rose-800 text-rose-200',
  }[guidance.severity];

  const renderIcon = () => {
    switch (guidance.severity) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />;
      case 'alert':
        return <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />;
      default:
        return <Info className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />;
    }
  };

  return (
    <div
      className={`p-3 rounded-md border text-xs shadow-subtle flex items-start gap-2.5 transition-colors duration-150 ${severityStyles}`}
      role="status"
      aria-live="polite"
    >
      {renderIcon()}
      <div className="space-y-0.5 flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-white tracking-tight">
            {guidance.title}
          </span>
          <span className="text-[10px] font-mono uppercase opacity-75">
            {isOptimal ? 'LOCK ACQUIRED' : 'FRAMING CHECK'}
          </span>
        </div>
        <p className="text-[11px] opacity-90 leading-relaxed">
          {guidance.message}
        </p>
        {guidance.actionCue && (
          <p className="text-[11px] font-mono font-medium text-teal-300 pt-0.5">
            Tip: {guidance.actionCue}
          </p>
        )}
      </div>
    </div>
  );
};
