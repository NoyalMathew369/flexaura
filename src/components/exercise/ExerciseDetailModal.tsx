import React, { useState } from 'react';
import {
  Camera,
  Play,
  AlertTriangle,
  ShieldAlert,
  Info
} from 'lucide-react';
import { ExerciseDefinition, ExerciseStep, CompensatoryMovement } from '../../types/exercise';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { BiomechanicalGraphic } from './BiomechanicalGraphic';

export interface ExerciseDetailModalProps {
  exercise: ExerciseDefinition | null;
  onClose: () => void;
  onStartMonitoring: (exerciseId: string) => void;
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  onClose,
  onStartMonitoring,
}) => {
  const [activeTab, setActiveTab] = useState<'INSTRUCTIONS' | 'SETUP' | 'BIOMECHANICS' | 'SAFETY'>('INSTRUCTIONS');

  if (!exercise) return null;

  const isCameraSupported = exercise.monitoringSupport === 'CAMERA_SUPPORTED';

  const formatEquipment = (items: ExerciseDefinition['equipment']) => {
    if (items.includes('NONE') || items.length === 0) return 'No equipment required';
    return items.map((i) => i.replace(/_/g, ' ').toLowerCase()).join(', ');
  };

  return (
    <Modal
      isOpen={!!exercise}
      onClose={onClose}
      title={exercise.name}
      subtitle={`Code: ${exercise.code} • ${exercise.bodyArea.replace(/_/g, ' ')} • ${exercise.clinicalGoal.replace(/_/g, ' ')}`}
      maxWidth="2xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>

          {isCameraSupported ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const id = exercise.id;
                onClose();
                onStartMonitoring(id);
              }}
              leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
            >
              Start Live Camera Monitoring
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 font-mono">
                Guidance Active
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={onClose}
              >
                Done Reading
              </Button>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Top Status & Implementation Callout */}
        <div
          className={`p-3 rounded-md border flex items-start gap-2.5 text-xs ${
            isCameraSupported
              ? 'bg-teal-950/60 border-teal-800/80 text-teal-200'
              : 'bg-navy-950 border-navy-800 text-slate-300'
          }`}
        >
          {isCameraSupported ? (
            <Camera className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white">
                {isCameraSupported
                  ? 'Optical Camera Monitoring Supported'
                  : 'Instruction-Only Movement Protocol'}
              </span>
              <Badge
                variant={isCameraSupported ? 'info' : 'neutral'}
                size="sm"
              >
                {isCameraSupported ? 'Active Pipeline' : 'Educational'}
              </Badge>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {isCameraSupported
                ? 'Joint angles and repetition counts for this movement are tracked using your browser webcam.'
                : 'Automated optical landmark detection for this complex pattern is scheduled for Phase 2/3. Use the verified clinical instructions and cadence guidance below.'}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 border-b border-navy-800 pb-2 overflow-x-auto text-xs">
          <button
            onClick={() => setActiveTab('INSTRUCTIONS')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeTab === 'INSTRUCTIONS'
                ? 'bg-navy-800 text-teal-300 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Instructions & Steps
          </button>
          <button
            onClick={() => setActiveTab('SETUP')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeTab === 'SETUP'
                ? 'bg-navy-800 text-teal-300 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Camera & Setup
          </button>
          <button
            onClick={() => setActiveTab('BIOMECHANICS')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeTab === 'BIOMECHANICS'
                ? 'bg-navy-800 text-teal-300 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Biomechanics & Cues
          </button>
          <button
            onClick={() => setActiveTab('SAFETY')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeTab === 'SAFETY'
                ? 'bg-navy-800 text-teal-300 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Safety & Stop Conditions
          </button>
        </div>

        {/* TAB 1: Step-by-Step Instructions */}
        {activeTab === 'INSTRUCTIONS' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            {/* Clinical Objective */}
            <div className="p-3 rounded bg-navy-950/70 border border-navy-800">
              <span className="text-[10px] font-mono uppercase text-teal-400 font-semibold block mb-0.5">
                Clinical Objective
              </span>
              <p className="text-slate-300 leading-relaxed">
                {exercise.clinicalObjective}
              </p>
            </div>

            {/* Starting Posture */}
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-1">
                Starting Posture & Preparation
              </span>
              <p className="text-slate-200 p-3 rounded bg-navy-950/50 border border-navy-800 leading-relaxed">
                {exercise.startingPositionDescription}
              </p>
            </div>

            {/* Steps List */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
                Movement Execution ({exercise.steps.length} Steps)
              </span>

              {exercise.steps.map((step: ExerciseStep) => (
                <div
                  key={step.stepNumber}
                  className="p-3 rounded bg-navy-950/60 border border-navy-800/90 flex items-start gap-3"
                >
                  <span className="w-5 h-5 rounded bg-navy-800 text-teal-400 font-mono font-bold flex items-center justify-center shrink-0 text-xs">
                    {step.stepNumber}
                  </span>
                  <div className="space-y-1">
                    <span className="font-semibold text-white block">
                      {step.title}
                    </span>
                    <p className="text-slate-300 leading-relaxed text-[11px]">
                      {step.instruction}
                    </p>
                    {step.cue && (
                      <span className="inline-block text-[11px] font-medium text-teal-400/90 italic">
                        Cue: &ldquo;{step.cue}&rdquo;
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Cadence Timing */}
            <div className="p-3 rounded bg-navy-950/80 border border-navy-800 flex items-center justify-between font-mono text-[11px]">
              <span className="text-slate-400 font-sans">Cadence Tempo:</span>
              <span className="text-white">
                {exercise.recommendedConcentricSec}s lift / {exercise.recommendedHoldSec}s hold / {exercise.recommendedEccentricSec}s return
              </span>
            </div>
          </div>
        )}

        {/* TAB 2: Camera & Equipment Setup */}
        {activeTab === 'SETUP' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            {/* Equipment Requirements */}
            <div className="p-3 rounded bg-navy-950/70 border border-navy-800">
              <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-1">
                Equipment Needed
              </span>
              <p className="text-white font-medium capitalize">
                {formatEquipment(exercise.equipment)}
              </p>
            </div>

            {/* Camera Setup Details */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded bg-navy-950/70 border border-navy-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-mono block">
                  Recommended Distance
                </span>
                <span className="font-semibold text-white font-mono">
                  {exercise.cameraGuidance.recommendedDistance}
                </span>
              </div>

              <div className="p-3 rounded bg-navy-950/70 border border-navy-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-mono block">
                  Camera Lens Height
                </span>
                <span className="font-semibold text-white font-mono">
                  {exercise.cameraGuidance.cameraHeight}
                </span>
              </div>

              <div className="p-3 rounded bg-navy-950/70 border border-navy-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-mono block">
                  Viewing Plane
                </span>
                <span className="font-semibold text-teal-400 font-mono">
                  {exercise.cameraGuidance.viewPlane.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="p-3 rounded bg-navy-950/70 border border-navy-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-mono block">
                  Required Space
                </span>
                <span className="font-semibold text-white">
                  {exercise.cameraGuidance.spaceRequirement}
                </span>
              </div>
            </div>

            {/* Framing Instructions */}
            <div className="p-3 rounded bg-navy-950/70 border border-navy-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
                Camera Framing Instructions
              </span>
              <p className="text-slate-300 leading-relaxed text-[11px]">
                {exercise.cameraGuidance.framingInstructions}
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: Biomechanics & Cues */}
        {activeTab === 'BIOMECHANICS' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            {/* Visual Vector Schema */}
            <BiomechanicalGraphic
              viewPlane={exercise.cameraGuidance.viewPlane}
              baselineAngle={exercise.baselineAngleDegrees}
              targetAngle={exercise.targetInflectionDegrees}
              primaryJointName={exercise.landmarks.primaryJointName}
            />

            {/* Landmarks Spec */}
            <div className="p-3 rounded bg-navy-950/70 border border-navy-800 space-y-2">
              <span className="text-[10px] font-mono uppercase text-teal-400 font-semibold block">
                Body Landmarks & Joint Tracking
              </span>
              <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                <div>
                  <span className="text-[10px] text-slate-400 font-sans block">Vertex</span>
                  <span className="text-white font-medium">{exercise.landmarks.vertexLandmark}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-sans block">Proximal</span>
                  <span className="text-slate-300">{exercise.landmarks.proximalLandmark}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-sans block">Distal</span>
                  <span className="text-slate-300">{exercise.landmarks.distalLandmark}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 border-t border-navy-800">
                Measurement: {exercise.landmarks.measuredAngleDescription}
              </p>
            </div>

            {/* Common Technique Deviations */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase text-amber-400 font-semibold block flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Common Deviations & Corrective Cues
              </span>

              {exercise.compensatoryMovements.map((cm: CompensatoryMovement) => (
                <div
                  key={cm.id}
                  className="p-3 rounded bg-navy-950/60 border border-amber-900/40 space-y-1"
                >
                  <div className="font-semibold text-amber-300">{cm.name}</div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">{cm.description}</p>
                  <div className="text-amber-400 font-mono text-[11px] pt-0.5">
                    Warning: {cm.warningText}
                  </div>
                  <div className="text-teal-400 text-[11px] italic">
                    Corrective Cue: &ldquo;{cm.correctiveCue}&rdquo;
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: Safety Notes & Stop Conditions */}
        {activeTab === 'SAFETY' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            {/* Immediate Stop Conditions */}
            <div className="p-3 rounded bg-rose-950/40 border border-rose-900/60 space-y-2">
              <span className="text-[10px] font-mono uppercase text-rose-300 font-semibold flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                Immediate Stop Conditions (Discontinue Session)
              </span>
              <ul className="list-disc list-inside space-y-1.5 text-slate-200 text-[11px]">
                {exercise.safety.stopConditions.map((cond, i) => (
                  <li key={i}>{cond}</li>
                ))}
              </ul>
            </div>

            {/* Clinical Precautions */}
            <div className="p-3 rounded bg-navy-950/70 border border-navy-800 space-y-2">
              <span className="text-[10px] font-mono uppercase text-slate-300 font-semibold block">
                Clinical Precautions
              </span>
              <ul className="list-disc list-inside space-y-1 text-slate-400 text-[11px]">
                {exercise.safety.precautions.map((prec, i) => (
                  <li key={i}>{prec}</li>
                ))}
              </ul>
            </div>

            {/* Contraindications */}
            {exercise.contraindications.length > 0 && (
              <div className="p-3 rounded bg-navy-950/70 border border-navy-800 space-y-2">
                <span className="text-[10px] font-mono uppercase text-rose-400 font-semibold block">
                  Medical Contraindications
                </span>
                <ul className="list-disc list-inside space-y-1 text-slate-300 text-[11px]">
                  {exercise.contraindications.map((contra, i) => (
                    <li key={i}>{contra}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
