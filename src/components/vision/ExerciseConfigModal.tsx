import React, { useState } from 'react';
import { X, RotateCcw, Check, Sliders } from 'lucide-react';
import { ExerciseRuleConfig } from '../../services/analysis/types';
import { Button } from '../common/Button';
import { DEFAULT_SHOULDER_ABDUCTION_CONFIG } from '../../services/analysis/shoulderAbductionRule';
import { DEFAULT_KNEE_EXTENSION_CONFIG } from '../../services/analysis/seatedKneeExtensionRule';

export interface ExerciseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ExerciseRuleConfig;
  onSave: (updated: Partial<ExerciseRuleConfig>) => void;
}

export const ExerciseConfigModal: React.FC<ExerciseConfigModalProps> = ({
  isOpen,
  onClose,
  config,
  onSave,
}) => {
  const [targetAngle, setTargetAngle] = useState(config.targetInflectionAngle);
  const [baselineAngle, setBaselineAngle] = useState(config.baselineAngle);
  const [holdDuration, setHoldDuration] = useState(config.targetHoldDurationSec);
  const [tolerance, setTolerance] = useState(config.angleTolerance);
  const [minRom, setMinRom] = useState(config.minRomThreshold);

  if (!isOpen) return null;

  const handleResetDefaults = () => {
    const defaults =
      config.exerciseId === 'shoulder-abduction'
        ? DEFAULT_SHOULDER_ABDUCTION_CONFIG
        : DEFAULT_KNEE_EXTENSION_CONFIG;

    setTargetAngle(defaults.targetInflectionAngle);
    setBaselineAngle(defaults.baselineAngle);
    setHoldDuration(defaults.targetHoldDurationSec);
    setTolerance(defaults.angleTolerance);
    setMinRom(defaults.minRomThreshold);
  };

  const handleSave = () => {
    onSave({
      targetInflectionAngle: Number(targetAngle),
      baselineAngle: Number(baselineAngle),
      targetHoldDurationSec: Number(holdDuration),
      angleTolerance: Number(tolerance),
      minRomThreshold: Number(minRom),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl bg-navy-900 border border-navy-800 shadow-2xl p-5 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-navy-800">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-teal-400" />
            <h3 className="text-sm font-semibold text-white">
              Physiotherapist Range Settings
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Exercise Context */}
        <div className="text-xs text-slate-300">
          Configuring movement rules for:{' '}
          <strong className="text-white">{config.exerciseName}</strong>
        </div>

        {/* Range Parameter Inputs */}
        <div className="space-y-4 text-xs font-mono">
          {/* Target Inflection Angle */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-slate-300">
              <label>Target Inflection Angle (ROM)</label>
              <span className="font-bold text-teal-300">{targetAngle}°</span>
            </div>
            <input
              type="range"
              min={config.exerciseId === 'shoulder-abduction' ? 60 : 120}
              max={config.exerciseId === 'shoulder-abduction' ? 140 : 180}
              step={5}
              value={targetAngle}
              onChange={(e) => setTargetAngle(Number(e.target.value))}
              className="w-full h-1.5 bg-navy-950 rounded-lg appearance-none cursor-pointer accent-teal-500"
            />
            <span className="text-[10px] text-slate-400 block font-sans">
              Clinical target angle for peak extension or abduction.
            </span>
          </div>

          {/* Isometric Hold Time */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-slate-300">
              <label>Peak Hold Duration</label>
              <span className="font-bold text-teal-300">{holdDuration}s</span>
            </div>
            <input
              type="range"
              min={0}
              max={5}
              step={0.5}
              value={holdDuration}
              onChange={(e) => setHoldDuration(Number(e.target.value))}
              className="w-full h-1.5 bg-navy-950 rounded-lg appearance-none cursor-pointer accent-teal-500"
            />
            <span className="text-[10px] text-slate-400 block font-sans">
              Required isometric stabilization time at target angle.
            </span>
          </div>

          {/* Angle Tolerance */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-slate-300">
              <label>Angle Tolerance</label>
              <span className="font-bold text-teal-300">±{tolerance}°</span>
            </div>
            <input
              type="range"
              min={5}
              max={15}
              step={1}
              value={tolerance}
              onChange={(e) => setTolerance(Number(e.target.value))}
              className="w-full h-1.5 bg-navy-950 rounded-lg appearance-none cursor-pointer accent-teal-500"
            />
            <span className="text-[10px] text-slate-400 block font-sans">
              Allowed margin of error around baseline and target angles.
            </span>
          </div>

          {/* Minimum ROM Excursion Delta */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-slate-300">
              <label>Minimum ROM Excursion</label>
              <span className="font-bold text-teal-300">≥{minRom}°</span>
            </div>
            <input
              type="range"
              min={20}
              max={60}
              step={5}
              value={minRom}
              onChange={(e) => setMinRom(Number(e.target.value))}
              className="w-full h-1.5 bg-navy-950 rounded-lg appearance-none cursor-pointer accent-teal-500"
            />
            <span className="text-[10px] text-slate-400 block font-sans">
              Minimum angular travel required to qualify as a valid repetition.
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-navy-800">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetDefaults}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            className="text-xs text-slate-400 hover:text-white"
          >
            Reset Defaults
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              leftIcon={<Check className="w-3.5 h-3.5" />}
              className="text-xs"
            >
              Apply Settings
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
