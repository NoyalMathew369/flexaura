import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Eye,
  Info,
  HelpCircle,
  Compass,
} from 'lucide-react';
import {
  getExerciseTutorialDefinition,
} from '../../services/tutorial3d/exerciseAnimationData';
import { TutorialAnimationPlayer } from '../../services/tutorial3d/animationPlayer';
import { tutorialVoiceCoordinator } from '../../services/tutorial3d/tutorialVoiceCoordinator';
import { CameraPreset, TutorialAnimationPhase, TutorialPlaybackState } from '../../types/tutorial3d';
import { HumanoidCanvas } from './HumanoidCanvas';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export interface ExerciseTutorialPanelProps {
  exerciseId: string;
  isSessionActive?: boolean;
}

export const ExerciseTutorialPanel: React.FC<ExerciseTutorialPanelProps> = ({
  exerciseId,
  isSessionActive: _isSessionActive = false,
}) => {
  const definition = useMemo(() => getExerciseTutorialDefinition(exerciseId), [exerciseId]);

  // Instantiate animation player for the current definition
  const animationPlayer = useMemo(
    () => new TutorialAnimationPlayer(definition),
    [definition]
  );

  const [playbackState, setPlaybackState] = useState<TutorialPlaybackState>(() =>
    animationPlayer.getState()
  );
  const [currentPhase, setCurrentPhase] = useState<TutorialAnimationPhase>(
    () => definition.phases[0]
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(
    () => definition.defaultCameraPreset
  );
  const [isVoiceNarrated, setIsVoiceNarrated] = useState<boolean>(() =>
    tutorialVoiceCoordinator.isEnabled()
  );
  const [isSpeakingCue, setIsSpeakingCue] = useState<boolean>(false);

  // Sync animation definition when exercise changes
  useEffect(() => {
    animationPlayer.setDefinition(definition);
    setCameraPreset(definition.defaultCameraPreset);
    setCurrentPhase(definition.phases[0]);
    tutorialVoiceCoordinator.cancel();

    const unsubPose = animationPlayer.subscribePose((_, state) => {
      setPlaybackState(state);
    });

    const unsubPhase = animationPlayer.subscribePhase((index, phase) => {
      setCurrentPhase(phase);
      tutorialVoiceCoordinator.onPhaseChange(index, phase);
    });

    const unsubVoice = tutorialVoiceCoordinator.subscribe((speaking) => {
      setIsSpeakingCue(speaking);
    });

    return () => {
      unsubPose();
      unsubPhase();
      unsubVoice();
      animationPlayer.dispose();
      tutorialVoiceCoordinator.cancel();
    };
  }, [definition, animationPlayer]);

  const handleTogglePlay = () => {
    animationPlayer.togglePlay();
    setPlaybackState(animationPlayer.getState());
  };

  const handleRestart = () => {
    animationPlayer.restart();
    tutorialVoiceCoordinator.cancel();
    setPlaybackState(animationPlayer.getState());
  };

  const handleSetSpeed = (speed: number) => {
    animationPlayer.setSpeed(speed);
    setPlaybackState(animationPlayer.getState());
  };

  const handleToggleVoice = () => {
    const updated = tutorialVoiceCoordinator.toggleEnabled();
    setIsVoiceNarrated(updated);
  };

  const getPhaseDisplay = (phaseName: string) => {
    switch (phaseName) {
      case 'STARTING_CHECK':
        return { label: 'START', badge: 'neutral' as const };
      case 'CONCENTRIC':
        return { label: 'MOVE', badge: 'info' as const };
      case 'INFLECTION_HOLD':
        return { label: 'HOLD', badge: 'warning' as const };
      case 'ECCENTRIC':
        return { label: 'RETURN', badge: 'neutral' as const };
      case 'REP_COMPLETED':
        return { label: 'REST', badge: 'success' as const };
      default:
        return { label: 'GUIDE', badge: 'neutral' as const };
    }
  };

  const phaseMeta = getPhaseDisplay(currentPhase?.phase || 'STARTING_CHECK');

  return (
    <Card
      title="3D Exercise Instructor"
      subtitle={definition.demonstrationFocus}
      badge={
        definition.isAnimationSupported ? (
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <Badge variant="success">Validated 3D Model</Badge>
          </div>
        ) : (
          <Badge variant="neutral">Instructions Only</Badge>
        )
      }
      action={
        <div className="flex items-center gap-1.5">
          {/* Tutorial Narration Toggle */}
          <Button
            variant={isVoiceNarrated ? 'outline' : 'secondary'}
            size="sm"
            onClick={handleToggleVoice}
            className={`text-xs py-1 px-2.5 h-auto ${
              isVoiceNarrated ? 'text-teal-400 border-teal-500/50' : 'text-slate-400'
            }`}
            leftIcon={
              isVoiceNarrated ? (
                <Volume2 className="w-3 h-3 text-teal-400" />
              ) : (
                <VolumeX className="w-3 h-3 text-slate-500" />
              )
            }
            title={isVoiceNarrated ? 'Tutorial Narration On' : 'Tutorial Narration Muted'}
          >
            {isVoiceNarrated ? 'Voice On' : 'Voice Off'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* 3D Humanoid Viewport / Fallback */}
        <div className="relative rounded-lg overflow-hidden border border-navy-800 bg-navy-950 aspect-[4/3] sm:aspect-[16/10] max-h-[380px]">
          {definition.isAnimationSupported ? (
            <HumanoidCanvas
              definition={definition}
              animationPlayer={animationPlayer}
              cameraPreset={cameraPreset}
              className="w-full h-full"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-navy-950">
              <div className="w-12 h-12 rounded-lg bg-navy-900 border border-navy-800 flex items-center justify-center text-slate-400">
                <HelpCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-sm">
                <h4 className="text-sm font-semibold text-white">
                  3D Animation Pending Validation
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {definition.unsupportedReason}
                </p>
              </div>
            </div>
          )}

          {/* Active Phase Pill Badge Overlay */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-2 pointer-events-none">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-navy-950/90 border border-navy-800 text-xs font-mono text-white shadow-subtle backdrop-blur-sm">
              <span className="text-[10px] text-slate-400 font-sans uppercase">PHASE:</span>
              <strong className="text-teal-300 font-bold">{phaseMeta.label}</strong>
              <span className="text-slate-500">•</span>
              <span className="text-[11px] text-slate-300 font-normal">
                {currentPhase?.label || 'Preparation'}
              </span>
            </div>

            {isSpeakingCue && (
              <div className="px-2 py-0.5 rounded bg-teal-500/20 border border-teal-500/40 text-[10px] text-teal-300 font-mono animate-pulse flex items-center gap-1">
                <Volume2 className="w-3 h-3 text-teal-400" />
                <span>Narrating</span>
              </div>
            )}
          </div>
        </div>

        {/* Playback Controls & Timeline Scrubber */}
        {definition.isAnimationSupported && (
          <div className="p-3 rounded-lg bg-navy-950 border border-navy-800 space-y-2.5">
            {/* Timeline Progress Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>Phase Progress</span>
                <span className="text-teal-400">
                  {Math.round(playbackState.currentPhaseProgress * 100)}%
                </span>
              </div>
              <div className="w-full bg-navy-900 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-teal-500 h-full rounded-full transition-all duration-75 ease-linear"
                  style={{ width: `${Math.round(playbackState.currentPhaseProgress * 100)}%` }}
                />
              </div>
            </div>

            {/* Play, Pause, Restart & Speed Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <Button
                  variant={playbackState.isPlaying ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={handleTogglePlay}
                  className="text-xs py-1 px-3 h-auto"
                  leftIcon={
                    playbackState.isPlaying ? (
                      <Pause className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )
                  }
                >
                  {playbackState.isPlaying ? 'Pause' : 'Play'}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRestart}
                  className="text-xs py-1 px-2.5 h-auto text-slate-300"
                  leftIcon={<RotateCcw className="w-3 h-3" />}
                  title="Restart Demonstration"
                >
                  Restart
                </Button>
              </div>

              {/* Speed Buttons */}
              <div className="flex items-center gap-1 text-[11px] font-mono">
                <span className="text-slate-400 text-[10px] mr-1 uppercase">Speed:</span>
                {[0.5, 1.0, 1.5].map((speed) => (
                  <button
                    key={speed}
                    onClick={() => handleSetSpeed(speed)}
                    className={`px-2 py-0.5 rounded text-xs transition-colors ${
                      Math.abs(playbackState.playbackSpeed - speed) < 0.05
                        ? 'bg-teal-500/20 border border-teal-500/50 text-teal-300 font-bold'
                        : 'bg-navy-900 border border-navy-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {speed.toFixed(1)}x
                  </button>
                ))}
              </div>

              {/* Camera Presets Switcher */}
              <div className="flex items-center gap-1 text-xs">
                <span className="text-slate-400 text-[10px] mr-1 uppercase flex items-center gap-1">
                  <Compass className="w-3 h-3" /> View:
                </span>
                {(['FRONTAL', 'ISOMETRIC', 'SAGITTAL_LEFT'] as CameraPreset[]).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setCameraPreset(preset)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                      cameraPreset === preset
                        ? 'bg-teal-500/20 border border-teal-500/50 text-teal-300 font-semibold'
                        : 'bg-navy-900 border border-navy-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {preset === 'FRONTAL' ? 'Front' : preset === 'ISOMETRIC' ? '3/4' : 'Side'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Synchronized Step-by-Step Instructions */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-teal-400" />
              Synchronized Movement Steps
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              Step {playbackState.currentPhaseIndex + 1} of {definition.phases.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {definition.phases.map((ph, idx) => {
              const isCurrent = idx === playbackState.currentPhaseIndex;
              return (
                <div
                  key={ph.phase}
                  className={`p-2.5 rounded-lg border text-xs transition-all ${
                    isCurrent
                      ? 'bg-teal-950/40 border-teal-500/80 text-white shadow-[0_0_12px_rgba(20,184,166,0.12)]'
                      : 'bg-navy-950/60 border-navy-850 text-slate-400'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-mono ${
                        isCurrent
                          ? 'bg-teal-500 text-navy-950 font-bold'
                          : 'bg-navy-900 text-slate-500'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-semibold text-xs ${
                            isCurrent ? 'text-teal-300' : 'text-slate-300'
                          }`}
                        >
                          {ph.label}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {ph.durationSec.toFixed(1)}s
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        {ph.instructionText}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Clinical Disclaimer & Safety Note */}
        <div className="p-2.5 rounded-lg bg-navy-950 border border-navy-850 text-[10px] text-slate-400 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
            <Info className="w-3 h-3 text-teal-400 shrink-0" />
            <span>Clinical Rehabilitation Demonstration Notice</span>
          </div>
          <p className="leading-relaxed">
            {definition.clinicalNote} This 3D instructor illustrates target biomechanics for educational reference and does not replace individualized clinical prescription.
          </p>
        </div>
      </div>
    </Card>
  );
};
