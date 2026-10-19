import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  Sliders,
  Zap
} from 'lucide-react';
import { FrameAnalysisResult, ExerciseRuleConfig } from '../../services/analysis/types';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export interface ExerciseAnalysisPanelProps {
  analysis: FrameAnalysisResult | null;
  config: ExerciseRuleConfig | null;
  onOpenConfig: () => void;
  isSessionActive?: boolean;
}

export const ExerciseAnalysisPanel: React.FC<ExerciseAnalysisPanelProps> = ({
  analysis,
  config,
  onOpenConfig,
}) => {
  if (!analysis) {
    return (
      <Card title="Movement Analysis & Repetitions">
        <div className="p-6 text-center text-xs text-slate-400">
          Movement analysis will activate when live tracking begins.
        </div>
      </Card>
    );
  }

  const {
    phase,
    phaseProgress,
    repCount,
    holdElapsedSec,
    trackingQuality,
    feedback,
    activeDeviations,
    completedReps,
    currentAngle,
  } = analysis;

  // Phase label and color scheme
  const getPhaseDisplay = (p: string) => {
    switch (p) {
      case 'STARTING_CHECK':
        return { label: 'Checking Start Posture', badge: 'neutral' as const };
      case 'STARTING_CONFIRMED':
        return { label: 'Ready — Baseline Set', badge: 'success' as const };
      case 'CONCENTRIC':
        return { label: 'Active Movement', badge: 'info' as const };
      case 'INFLECTION_HOLD':
        return { label: 'Holding Peak', badge: 'warning' as const };
      case 'ECCENTRIC':
        return { label: 'Controlled Lowering', badge: 'neutral' as const };
      case 'REP_COMPLETED':
        return { label: 'Repetition Complete', badge: 'success' as const };
      default:
        return { label: 'Standby', badge: 'neutral' as const };
    }
  };

  const phaseMeta = getPhaseDisplay(phase);

  // Tracking quality badge variant
  const getQualityBadge = (q: string) => {
    switch (q) {
      case 'HIGH':
        return <Badge variant="success">Optical Lock (High)</Badge>;
      case 'MODERATE':
        return <Badge variant="neutral">Tracking (Moderate)</Badge>;
      case 'POOR':
        return <Badge variant="warning">Low Confidence</Badge>;
      case 'UNRELIABLE':
      default:
        return <Badge variant="danger">Unreliable / Occluded</Badge>;
    }
  };

  return (
    <Card
      title="Biomechanical Rules Engine"
      badge={getQualityBadge(trackingQuality)}
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenConfig}
          className="text-xs py-1 px-2.5 h-auto text-slate-300"
          leftIcon={<Sliders className="w-3 h-3 text-teal-400" />}
        >
          Configure Targets
        </Button>
      }
    >
      <div className="space-y-4">
        {/* Top Rep Counter & Current Phase Banner */}
        <div className="grid grid-cols-2 gap-3">
          {/* Rep Counter Block */}
          <div className="p-3.5 rounded-lg bg-navy-950 border border-navy-800 text-center font-mono">
            <span className="text-[10px] text-slate-400 font-sans block uppercase mb-0.5 tracking-wider">
              Completed Reps
            </span>
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-3xl font-extrabold text-white tabular-nums tracking-tight">
                {repCount}
              </span>
              <span className="text-xs text-slate-400 font-sans">reps</span>
            </div>
            {config && (
              <span className="text-[10px] text-teal-400 block mt-0.5">
                Target: {config.targetInflectionAngle}° (±{config.angleTolerance}°)
              </span>
            )}
          </div>

          {/* Phase Status Block */}
          <div className="p-3.5 rounded-lg bg-navy-950 border border-navy-800 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                Movement Phase
              </span>
              <Badge variant={phaseMeta.badge} size="sm">
                {phaseMeta.label}
              </Badge>
            </div>

            {/* Hold timer or active angle */}
            <div className="my-1.5 flex items-baseline justify-between">
              {phase === 'INFLECTION_HOLD' ? (
                <div className="flex items-center gap-1.5 text-amber-300 font-mono text-xs font-semibold">
                  <Clock className="w-3 h-3 animate-spin" />
                  <span>Hold: {holdElapsedSec.toFixed(1)}s / {config?.targetHoldDurationSec}s</span>
                </div>
              ) : (
                <span className="text-xs font-mono text-slate-300">
                  Angle: <strong className="text-white">{currentAngle !== null ? `${currentAngle}°` : '—'}</strong>
                </span>
              )}
              <span className="text-[11px] font-mono text-slate-400">
                {Math.round(phaseProgress * 100)}%
              </span>
            </div>

            {/* Phase Progress Bar */}
            <div className="w-full bg-navy-900 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-teal-500 h-full rounded-full transition-all duration-150 ease-out"
                style={{ width: `${Math.round(phaseProgress * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Real-time Movement Feedback Banner */}
        <div
          className={`p-3.5 rounded-lg border transition-all ${
            trackingQuality === 'UNRELIABLE'
              ? 'bg-rose-950/40 border-rose-800/80 text-rose-200'
              : feedback.severity === 'warning'
              ? 'bg-amber-950/40 border-amber-800/80 text-amber-200'
              : feedback.severity === 'guidance'
              ? 'bg-teal-950/40 border-teal-800/80 text-teal-200'
              : 'bg-navy-950 border-navy-800 text-slate-200'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {trackingQuality === 'UNRELIABLE' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            ) : feedback.severity === 'warning' ? (
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            ) : feedback.severity === 'guidance' ? (
              <Zap className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <span className="font-semibold text-xs text-white block">
                {feedback.cue}
              </span>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {feedback.explanation}
              </p>
            </div>
          </div>
        </div>

        {/* Observable Deviations Indicator */}
        {activeDeviations.length > 0 && (
          <div className="p-3 rounded-lg bg-navy-950 border border-amber-900/60 text-xs space-y-1.5">
            <span className="text-[10px] uppercase font-semibold tracking-wider text-amber-400 flex items-center gap-1.5">
              <AlertCircle className="w-3 h-3" />
              Observable Compensations Noted
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activeDeviations.map((dev) => (
                <span
                  key={dev.code}
                  className="px-2 py-0.5 rounded text-[11px] bg-amber-950/80 border border-amber-800/80 text-amber-300 font-medium"
                >
                  {dev.label}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Completed Rep History Strip */}
        {completedReps.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Recent Repetitions</span>
              <span className="font-mono text-teal-300">
                {completedReps.filter((r) => r.isTargetReached).length} / {completedReps.length} full ROM
              </span>
            </div>
            <div className="max-h-28 overflow-y-auto space-y-1 pr-1 font-mono text-[11px]">
              {completedReps.slice(-3).reverse().map((rep) => (
                <div
                  key={rep.repNumber}
                  className="p-2 rounded bg-navy-950/80 border border-navy-800 flex items-center justify-between text-slate-300"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full bg-navy-900 flex items-center justify-center text-[10px] text-white">
                      #{rep.repNumber}
                    </span>
                    <span>Peak: <strong className="text-white">{rep.peakAngle}°</strong></span>
                    {rep.holdDurationSec > 0 && (
                      <span className="text-[10px] text-slate-400">({rep.holdDurationSec}s hold)</span>
                    )}
                  </div>
                  {rep.isTargetReached ? (
                    <span className="text-emerald-400 flex items-center gap-1 text-[10px]">
                      <CheckCircle2 className="w-3 h-3" /> Target
                    </span>
                  ) : (
                    <span className="text-amber-400 text-[10px]">
                      Partial ROM
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
