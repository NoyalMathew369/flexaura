import React, { useState, useEffect } from 'react';
import {
  Camera,
  CameraOff,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Info,
  Volume2,
  VolumeX,
  Mic,
  Trophy,
  ArrowRight
} from 'lucide-react';
import { AppRoute } from '../types/navigation';
import { EXERCISE_DEFINITIONS } from '../data/exerciseDefinitions';
import { storageService } from '../services/storageService';
import { SessionRecord } from '../types/session';
import { usePoseEstimation } from '../hooks/usePoseEstimation';
import { PoseCanvasOverlay } from '../components/vision/PoseCanvasOverlay';
import { PoseSetupGuide } from '../components/vision/PoseSetupGuide';
import { ExerciseAnalysisPanel } from '../components/vision/ExerciseAnalysisPanel';
import { VoiceCoachPanel } from '../components/vision/VoiceCoachPanel';
import { ExerciseTutorialPanel } from '../components/tutorial3d/ExerciseTutorialPanel';
import { ExerciseConfigModal } from '../components/vision/ExerciseConfigModal';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { exerciseAnalysisEngine } from '../services/analysis/exerciseAnalysisEngine';
import { voiceCoachingEngine } from '../services/voice/voiceCoachingEngine';
import { VoiceCoachEvent } from '../types/voice';

export interface LiveMonitoringPageProps {
  initialExerciseId?: string;
  onNavigate: (route: AppRoute) => void;
}

export const LiveMonitoringPage: React.FC<LiveMonitoringPageProps> = ({
  initialExerciseId,
  onNavigate,
}) => {
  // Pre-select initialExerciseId or default to 'supported-squats' / 'shoulder-abduction'
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    initialExerciseId || 'supported-squats'
  );
  const [isMirrored, setIsMirrored] = useState<boolean>(true);
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);
  const [summaryData, setSummaryData] = useState<SessionRecord | null>(null);
  const [isSummaryOpen, setIsSummaryOpen] = useState<boolean>(false);

  // Real-time Voice Coach state
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [currentVoiceEvent, setCurrentVoiceEvent] = useState<VoiceCoachEvent | null>(() =>
    voiceCoachingEngine.getCurrentEvent()
  );
  const [isVoiceEnabled, setIsVoiceEnabled] = useState<boolean>(() =>
    voiceCoachingEngine.getSettings().enabled
  );

  useEffect(() => {
    const unsubscribe = voiceCoachingEngine.subscribe((event, _hist, speaking) => {
      setCurrentVoiceEvent(event);
      setIsSpeaking(speaking);
      setIsVoiceEnabled(voiceCoachingEngine.getSettings().enabled);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const handleToggleVoice = () => {
    const updated = !isVoiceEnabled;
    setIsVoiceEnabled(updated);
    voiceCoachingEngine.updateSettings({ enabled: updated });
  };

  const selectedExercise =
    EXERCISE_DEFINITIONS.find((e) => e.id === selectedExerciseId) ||
    EXERCISE_DEFINITIONS[0];

  const isExerciseVisionSupported =
    selectedExercise.monitoringSupport === 'CAMERA_SUPPORTED' ||
    selectedExercise.monitoringSupport === 'EXPERIMENTAL' ||
    exerciseAnalysisEngine.isExerciseSupported(selectedExercise.id);

  // Real-time camera & pose estimation hook with rules analysis engine
  const {
    videoRef,
    isCameraActive,
    cameraLoading,
    cameraError,
    modelLoading,
    modelError,
    sessionStatus,
    elapsedSeconds,
    landmarks,
    activeJointResult,
    analysisResult,
    analysisConfig,
    updateConfig,
    guidance,
    fps,
    startCamera,
    stopCamera,
    startSession,
    pauseSession,
    resumeSession,
    resetSession,
  } = usePoseEstimation({
    exerciseId: selectedExercise.id,
  });

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isTrackingReliable =
    landmarks &&
    landmarks.length >= 33 &&
    analysisResult?.trackingQuality !== 'UNRELIABLE' &&
    guidance.code !== 'NO_PERSON';

  const hasActiveDeviation =
    isTrackingReliable &&
    Boolean(analysisResult?.activeDeviations && analysisResult.activeDeviations.length > 0);

  const primaryDeviation = hasActiveDeviation && analysisResult?.activeDeviations
    ? analysisResult.activeDeviations[analysisResult.activeDeviations.length - 1]
    : null;

  const handleFinishSession = () => {
    if (elapsedSeconds === 0) {
      alert('Session duration is 0 seconds. Start the exercise session before logging.');
      return;
    }

    const completedRepsCount = analysisResult?.repCount || 0;
    const validRepsCount =
      analysisResult?.completedReps.filter((r) => r.isTargetReached).length || 0;
    const avgRom = analysisResult?.completedReps.length
      ? Math.round(
          analysisResult.completedReps.reduce((acc, r) => acc + r.peakAngle, 0) /
            analysisResult.completedReps.length
        )
      : (activeJointResult?.angleDegrees || 0);

    const newRecord: SessionRecord = {
      id: `session-${Date.now()}`,
      exerciseId: selectedExercise.id,
      exerciseName: selectedExercise.name,
      startTime: new Date(Date.now() - elapsedSeconds * 1000).toISOString(),
      endTime: new Date().toISOString(),
      durationSeconds: elapsedSeconds,
      targetReps: 10,
      completedReps: completedRepsCount,
      validReps: validRepsCount,
      compliancePercentage:
        completedRepsCount > 0
          ? Math.round((validRepsCount / completedRepsCount) * 100)
          : activeJointResult?.isReliable
          ? 100
          : 0,
      averageRomDegrees: avgRom,
      repetitionLogs: (analysisResult?.completedReps || []).map((r) => ({
        repNumber: r.repNumber,
        quality: !r.isTargetReached
          ? 'INCOMPLETE'
          : r.deviationsNoted.length > 0
          ? 'DEVIATED'
          : 'CLEAN',
        peakAngleDegrees: r.peakAngle,
        durationSeconds: r.totalDurationSec,
        notes: r.deviationsNoted.length > 0 ? r.deviationsNoted.join(', ') : undefined,
      })),
    };

    storageService.saveSession(newRecord);
    setSummaryData(newRecord);
    setIsSummaryOpen(true);
    resetSession();
  };

  const handleCloseSummary = () => {
    setIsSummaryOpen(false);
  };

  const handleViewHistory = () => {
    setIsSummaryOpen(false);
    onNavigate('history');
  };

  return (
    <div className="space-y-6">
      {/* Top Configuration Bar */}
      <div className="p-3.5 rounded-lg bg-navy-900 border border-navy-800 flex flex-wrap items-center justify-between gap-3 shadow-subtle">
        <div className="flex flex-wrap items-center gap-3">
          {/* Exercise Selector */}
          <div>
            <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1 font-mono">
              Prescribed Protocol
            </label>
            <select
              value={selectedExerciseId}
              onChange={(e) => setSelectedExerciseId(e.target.value)}
              className="bg-navy-950 border border-navy-750 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500 font-medium max-w-[280px]"
            >
              <optgroup label="Lower Body Protocols (AI Video & Voice Monitored)">
                <option value="supported-squats">
                  Supported Squats — PT-SQ-01
                </option>
                <option value="seated-knee-extension">
                  Seated Terminal Knee Extension — PT-LK-01
                </option>
                <option value="sit-to-stand">
                  Sit-to-Stand Transfer — PT-STS-01
                </option>
                <option value="standing-knee-flexion">
                  Standing Knee Flexion (Hamstring) — PT-KF-01
                </option>
                <option value="straight-leg-raise">
                  Straight Leg Raise — PT-SLR-01
                </option>
                <option value="standing-hip-abduction">
                  Standing Hip Abduction — PT-HA-01
                </option>
                <option value="marching-in-place">
                  High Knee Marching in Place — PT-MIP-01
                </option>
              </optgroup>
              <optgroup label="Upper Body Protocols (AI Video & Voice Monitored)">
                <option value="shoulder-abduction">
                  Shoulder Abduction (Scaption) — PT-SA-01
                </option>
                <option value="shoulder-flexion">
                  Shoulder Forward Flexion — PT-SF-01
                </option>
                <option value="shoulder-extension">
                  Shoulder Posterior Extension — PT-SE-01
                </option>
                <option value="elbow-flexion-extension">
                  Elbow Flexion & Extension — PT-EF-01
                </option>
                <option value="cross-body-shoulder">
                  Cross-Body Shoulder Adduction — PT-CBS-01
                </option>
                <option value="wall-slides">
                  Wall Slides / Scapular Slide — PT-WS-01
                </option>
              </optgroup>
              <optgroup label="Mobility Protocols (AI Video & Voice Monitored)">
                <option value="neck-lateral-flexion">
                  Neck Lateral Flexion — PT-NLF-01
                </option>
                <option value="gentle-neck-rotation">
                  Gentle Neck Rotation — PT-GNR-01
                </option>
                <option value="seated-trunk-rotation">
                  Seated Trunk Rotation — PT-STR-01
                </option>
              </optgroup>
              <optgroup label="Educational Protocols (Instructional)">
                {EXERCISE_DEFINITIONS.filter(
                  (ex) => !exerciseAnalysisEngine.isExerciseSupported(ex.id)
                ).map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.code})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Camera View Mode */}
          <div>
            <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1 font-mono">
              View Orientation
            </label>
            <div className="flex items-center gap-2 pt-1">
              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMirrored}
                  onChange={(e) => setIsMirrored(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-teal-600 bg-navy-900 border-navy-700"
                />
                <span>Mirror Feed</span>
              </label>
            </div>
          </div>
        </div>

        {/* Start / Stop Camera Action & Voice Toggle */}
        <div className="flex items-center gap-2">
          <Button
            variant={isVoiceEnabled ? 'outline' : 'secondary'}
            size="sm"
            onClick={handleToggleVoice}
            className={`text-xs ${isVoiceEnabled ? 'text-teal-400 border-teal-500/50' : 'text-slate-400'}`}
            leftIcon={isVoiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-teal-400" /> : <VolumeX className="w-3.5 h-3.5" />}
          >
            {isVoiceEnabled ? 'Voice Guidance Active' : 'Voice Muted'}
          </Button>

          {isCameraActive ? (
            <Button
              variant="outline"
              size="sm"
              onClick={stopCamera}
              leftIcon={<CameraOff className="w-3.5 h-3.5 text-rose-400" />}
            >
              Stop Camera
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              isLoading={cameraLoading || modelLoading}
              onClick={startCamera}
              leftIcon={<Camera className="w-3.5 h-3.5" />}
            >
              Start Camera
            </Button>
          )}
        </div>
      </div>

      {/* Unsupported Exercise Notice */}
      {!isExerciseVisionSupported && (
        <div className="p-3 rounded-md bg-navy-950 border border-navy-800 text-xs flex items-start gap-2.5 text-slate-300">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-white block">
              Notice: Educational Protocol Active for {selectedExercise.name}
            </span>
            <span className="text-[11px] text-slate-400">
              Single 2D optical camera tracking pending multi-camera telemetry. Switch to Supported Squats, Shoulder Abduction, or Knee Extension for live real-time AI biomechanical analysis.
            </span>
          </div>
        </div>
      )}

      {/* Main Viewport: Responsive Side-by-Side Monitoring & 3D Instructor Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* LEFT PANEL: LIVE USER MONITORING */}
        <div className="space-y-4">
          <div className="relative aspect-video bg-navy-950 rounded-lg border border-navy-800 overflow-hidden flex items-center justify-center shadow-subtle">
            {/* Live Video Feed */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${
                isMirrored ? '-scale-x-100' : ''
              } ${isCameraActive ? 'block' : 'hidden'}`}
            />

            {/* Synchronized Real-time Canvas Landmark Overlay */}
            {isCameraActive && (
              <PoseCanvasOverlay
                landmarks={landmarks}
                activeJointResult={activeJointResult}
                videoWidth={videoRef.current?.videoWidth || 1280}
                videoHeight={videoRef.current?.videoHeight || 720}
                isMirrored={isMirrored}
              />
            )}

            {/* Offline / Inactive Placeholder State */}
            {!isCameraActive && (
              <div className="text-center p-6 max-w-sm space-y-3">
                <div className="w-12 h-12 rounded-lg bg-navy-900 border border-navy-800 flex items-center justify-center mx-auto text-slate-500 shadow-subtle">
                  <Camera className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Camera Standby</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Camera access is requested only when you click &ldquo;Start Camera&rdquo;.
                  </p>
                </div>

                {/* Camera Permission or Initialization Error */}
                {cameraError && (
                  <div className="p-3 rounded bg-rose-950/80 border border-rose-800 text-rose-300 text-xs text-left space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Camera Access Error ({cameraError.code})</span>
                    </div>
                    <p className="text-[11px] opacity-90">{cameraError.message}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={startCamera}
                      className="mt-2 w-full text-xs"
                    >
                      Retry Camera Connection
                    </Button>
                  </div>
                )}

                {/* Model Loading Error */}
                {modelError && (
                  <div className="p-3 rounded bg-rose-950/80 border border-rose-800 text-rose-300 text-xs text-left space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Pose Model Loading Error</span>
                    </div>
                    <p className="text-[11px] opacity-90">{modelError}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={startCamera}
                      className="mt-2 w-full text-xs"
                    >
                      Retry Model Initialization
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Active HUD Overlays */}
            {isCameraActive && (
              <div className="absolute inset-0 pointer-events-none p-3 sm:p-4 flex flex-col justify-between">
                {/* Top Corner Badges & Quick Interactive HUD Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-navy-950/90 border border-navy-800 text-xs font-mono text-white shadow-subtle backdrop-blur-md">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>LIVE OPTICAL TRACKING</span>
                      <span className="text-[10px] text-slate-400 font-normal">({fps} FPS)</span>
                    </div>

                    <div className="px-2.5 py-1 rounded bg-navy-950/90 border border-navy-800 text-xs font-medium text-white shadow-subtle backdrop-blur-md hidden sm:flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-400 uppercase font-mono">Exercise:</span>
                      <span className="text-teal-300 font-semibold">{selectedExercise.name}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Real-time Angle Bubble */}
                    {activeJointResult && (
                      <div className="px-2.5 py-1 rounded bg-navy-950/90 border border-teal-500/80 text-xs font-mono text-teal-300 shadow-subtle flex items-center gap-1.5 backdrop-blur-md">
                        <span className="hidden md:inline">{activeJointResult.jointName}:</span>
                        <strong className="text-white text-sm tabular-nums">
                          {activeJointResult.angleDegrees}°
                        </strong>
                      </div>
                    )}

                    {/* Interactive HUD Controls (pointer-events-auto) */}
                    <div className="pointer-events-auto flex items-center gap-1 bg-navy-950/90 border border-navy-800 rounded-md p-0.5 backdrop-blur-md">
                      <button
                        onClick={handleToggleVoice}
                        className={`p-1.5 rounded text-xs transition-colors ${
                          isVoiceEnabled
                            ? 'text-teal-400 hover:bg-teal-500/20'
                            : 'text-slate-400 hover:bg-navy-800 hover:text-white'
                        }`}
                        title={
                          isVoiceEnabled
                            ? 'Voice Guidance Active (Click to Mute)'
                            : 'Voice Guidance Muted (Click to Enable)'
                        }
                        aria-label="Toggle Voice Guidance"
                      >
                        {isVoiceEnabled ? (
                          <Volume2 className="w-3.5 h-3.5" />
                        ) : (
                          <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                        )}
                      </button>
                      <button
                        onClick={stopCamera}
                        className="p-1.5 rounded text-xs text-rose-400 hover:bg-rose-500/20 transition-colors"
                        title="Stop Camera Feed"
                        aria-label="Stop Camera"
                      >
                        <CameraOff className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Center / Bottom: Prominent Spoken Feedback & Posture Status Banner */}
                <div className="my-auto pointer-events-none flex flex-col items-center justify-center">
                  {(currentVoiceEvent || hasActiveDeviation || isSpeaking) && (
                    <div
                      className={`pointer-events-auto max-w-md w-full p-3 sm:p-3.5 rounded-xl border shadow-elevated backdrop-blur-md transition-all duration-200 animate-in fade-in slide-in-from-bottom-2 ${
                        currentVoiceEvent?.severity === 'safety'
                          ? 'bg-rose-950/95 border-rose-500 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.3)]'
                          : hasActiveDeviation
                          ? 'bg-amber-950/95 border-amber-500 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.25)]'
                          : isSpeaking
                          ? 'bg-teal-950/95 border-teal-500 text-teal-100 shadow-[0_0_20px_rgba(20,184,166,0.25)]'
                          : 'bg-navy-950/95 border-teal-500/50 text-white'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            isSpeaking
                              ? 'bg-teal-500/30 text-teal-300 ring-2 ring-teal-400/60 animate-pulse'
                              : hasActiveDeviation
                              ? 'bg-amber-500/30 text-amber-300'
                              : 'bg-navy-900 text-teal-400'
                          }`}
                        >
                          {isSpeaking ? (
                            <Mic className="w-4 h-4 animate-bounce" />
                          ) : hasActiveDeviation ? (
                            <AlertCircle className="w-4 h-4 text-amber-400" />
                          ) : (
                            <Volume2 className="w-4 h-4" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="text-[10px] uppercase font-mono font-bold tracking-wider opacity-80">
                              {isSpeaking
                                ? 'Spoken Guidance'
                                : hasActiveDeviation
                                ? 'Form Correction'
                                : 'Coaching Cue'}
                            </span>
                            {isVoiceEnabled ? (
                              <span className="text-[10px] text-teal-300 font-mono flex items-center gap-1">
                                <span className="w-1 h-1 rounded-full bg-teal-400 animate-ping" />
                                Voice ON
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-mono">
                                Voice Muted
                              </span>
                            )}
                          </div>
                          <p className="text-sm sm:text-base font-bold leading-tight drop-shadow-sm">
                            {currentVoiceEvent?.suggestedInstruction ||
                              (hasActiveDeviation && primaryDeviation
                                ? primaryDeviation.description || primaryDeviation.label
                                : 'Follow movement guidance pace')}
                          </p>
                          {(currentVoiceEvent?.displayExplanation || (hasActiveDeviation && primaryDeviation?.label)) && (
                            <p className="text-[11px] opacity-90 leading-tight mt-1 font-sans">
                              {currentVoiceEvent?.displayExplanation || primaryDeviation?.label}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom HUD Bar: Posture Status, Phase, Rep Counter & Range */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Left: Current Posture Status & Phase */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {/* Posture Status Badge */}
                    {!isTrackingReliable ? (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-950/90 border border-rose-500/80 text-xs font-mono text-rose-300 shadow-subtle backdrop-blur-md">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                        <span>Tracking Unavailable</span>
                      </div>
                    ) : hasActiveDeviation && primaryDeviation ? (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-950/90 border border-amber-500/80 text-xs font-mono text-amber-300 shadow-subtle backdrop-blur-md">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                        <span>Incorrect Form: {primaryDeviation.label}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-950/90 border border-emerald-500/80 text-xs font-mono text-emerald-300 shadow-subtle backdrop-blur-md">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Correct Posture</span>
                      </div>
                    )}

                    {/* Movement Phase Badge */}
                    {analysisResult && (
                      <div className="px-2.5 py-1 rounded bg-navy-950/90 border border-navy-800 text-[11px] font-mono text-slate-200 backdrop-blur-md flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-400 uppercase">Phase:</span>
                        <strong className="text-white">
                          {analysisResult.phase === 'STARTING_CHECK'
                            ? 'Checking Start'
                            : analysisResult.phase === 'STARTING_CONFIRMED'
                            ? 'Ready — Baseline'
                            : analysisResult.phase === 'CONCENTRIC'
                            ? 'Active Movement'
                            : analysisResult.phase === 'INFLECTION_HOLD'
                            ? 'Peak Hold'
                            : analysisResult.phase === 'ECCENTRIC'
                            ? 'Controlled Return'
                            : analysisResult.phase === 'REP_COMPLETED'
                            ? 'Rep Complete'
                            : 'Standby'}
                        </strong>
                        {analysisResult.phase === 'INFLECTION_HOLD' && (
                          <span className="text-amber-400 font-bold ml-0.5">
                            ({analysisResult.holdElapsedSec.toFixed(1)}s)
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right: Live Rep Counter & Session Target */}
                  <div className="flex items-center gap-2">
                    {/* Rep Counter */}
                    <div className="px-3 py-1 rounded bg-navy-950/90 border border-teal-500/80 text-xs font-mono text-white shadow-subtle backdrop-blur-md flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 uppercase">Reps:</span>
                      <strong className="text-base text-teal-300 tabular-nums">
                        {analysisResult?.repCount || 0}
                      </strong>
                      <span className="text-[10px] text-slate-400 font-normal">/ 10</span>
                    </div>

                    {/* Target Angle Range */}
                    <div className="hidden sm:block px-2.5 py-1 rounded bg-navy-950/90 border border-navy-800 text-[11px] text-slate-300 font-mono backdrop-blur-md">
                      TARGET: {selectedExercise.baselineAngleDegrees}° ➔ {selectedExercise.targetInflectionDegrees}°
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Real-time Framing Setup Guide */}
          {isCameraActive && <PoseSetupGuide guidance={guidance} />}

          {/* Real-time Exercise Biomechanical Rules & Repetition Engine */}
          <ExerciseAnalysisPanel
            analysis={analysisResult}
            config={analysisConfig}
            onOpenConfig={() => setIsConfigOpen(true)}
            isSessionActive={sessionStatus === 'ACTIVE'}
          />

          {/* Biomechanical Telemetry & Intelligent Voice Coach Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Active Joint Telemetry Card */}
            <Card
              title="Biomechanical Joint Angle"
              badge={
                activeJointResult ? (
                  <Badge variant="success">Locked</Badge>
                ) : (
                  <Badge variant="neutral">Tracking</Badge>
                )
              }
            >
              <div className="space-y-3.5">
                {/* Primary Angle Readout */}
                <div className="p-4 rounded bg-navy-950 border border-navy-800 text-center font-mono">
                  <span className="text-[10px] text-slate-400 font-sans block uppercase mb-1">
                    Current Angle
                  </span>
                  <div className="flex items-baseline justify-center gap-1.5">
                    <span className="text-4xl font-bold tracking-tight text-white tabular-nums">
                      {activeJointResult ? activeJointResult.angleDegrees : '—'}
                    </span>
                    <span className="text-base text-slate-400">°</span>
                  </div>
                  {activeJointResult && (
                    <span className="text-[11px] text-slate-400 block mt-1">
                      Side: <strong>{activeJointResult.side}</strong> • Raw: {activeJointResult.rawAngleDegrees}°
                    </span>
                  )}
                </div>

                {/* Target Comparison Bar */}
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded bg-navy-950/70 border border-navy-800 text-center">
                    <span className="text-[10px] text-slate-400 font-sans block uppercase">Baseline</span>
                    <span className="text-base font-bold text-white tabular-nums">
                      {selectedExercise.baselineAngleDegrees}°
                    </span>
                  </div>
                  <div className="p-2.5 rounded bg-navy-950/70 border border-navy-800 text-center">
                    <span className="text-[10px] text-slate-400 font-sans block uppercase">Inflection</span>
                    <span className="text-base font-bold text-teal-400 tabular-nums">
                      {selectedExercise.targetInflectionDegrees}°
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Intelligent Real-Time Voice Coach */}
            <VoiceCoachPanel
              trackingQuality={
                analysisResult?.trackingQuality || (landmarks ? 'MODERATE' : 'UNRELIABLE')
              }
              isSessionActive={sessionStatus === 'ACTIVE'}
            />
          </div>

          {/* Session Timer & Controls */}
          <Card
            title="Session Controls"
            badge={
              <Badge
                variant={
                  sessionStatus === 'ACTIVE'
                    ? 'success'
                    : sessionStatus === 'PAUSED'
                    ? 'warning'
                    : 'neutral'
                }
              >
                {sessionStatus}
              </Badge>
            }
          >
            <div className="space-y-3.5">
              {/* Session Duration */}
              <div className="p-3 rounded bg-navy-950 border border-navy-800 text-center font-mono">
                <span className="text-[10px] text-slate-400 font-sans block uppercase mb-0.5">
                  Elapsed Time
                </span>
                <span className="text-2xl font-bold text-white tabular-nums">
                  {formatTimer(elapsedSeconds)}
                </span>
              </div>

              {/* Functional Controls: Start, Pause, Resume, Reset, Finish */}
              <div className="space-y-2 pt-1">
                {sessionStatus === 'IDLE' && (
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full"
                    onClick={startSession}
                    leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
                  >
                    Start Session
                  </Button>
                )}

                {sessionStatus === 'ACTIVE' && (
                  <Button
                    variant="secondary"
                    size="md"
                    className="w-full"
                    onClick={pauseSession}
                    leftIcon={<Pause className="w-3.5 h-3.5" />}
                  >
                    Pause Session
                  </Button>
                )}

                {sessionStatus === 'PAUSED' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="primary"
                      size="md"
                      onClick={resumeSession}
                      leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
                    >
                      Resume
                    </Button>
                    <Button
                      variant="outline"
                      size="md"
                      onClick={resetSession}
                      leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                    >
                      Reset
                    </Button>
                  </div>
                )}

                {sessionStatus !== 'IDLE' && (
                  <Button
                    variant="outline"
                    size="md"
                    className="w-full"
                    onClick={handleFinishSession}
                    leftIcon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  >
                    Finish & Log Session
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT PANEL: 3D EXERCISE INSTRUCTOR */}
        <div className="space-y-4 xl:sticky xl:top-6">
          <ExerciseTutorialPanel
            exerciseId={selectedExercise.id}
            isSessionActive={sessionStatus === 'ACTIVE'}
          />
        </div>
      </div>

      {/* Physiotherapist Target Configuration Modal */}
      {analysisConfig && (
        <ExerciseConfigModal
          isOpen={isConfigOpen}
          onClose={() => setIsConfigOpen(false)}
          config={analysisConfig}
          onSave={updateConfig}
        />
      )}

      {/* Exercise Session Summary Modal */}
      {summaryData && (
        <Modal
          isOpen={isSummaryOpen}
          onClose={handleCloseSummary}
          title="Exercise Session Completed"
          subtitle={`${summaryData.exerciseName} • Recorded ${new Date(summaryData.endTime).toLocaleTimeString()}`}
          maxWidth="lg"
          footer={
            <div className="flex items-center justify-between w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCloseSummary}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              >
                Start Another Session
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleViewHistory}
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              >
                View in Session History
              </Button>
            </div>
          }
        >
          <div className="space-y-4">
            {/* Top Stat Highlights */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-center">
              <div className="p-3 rounded-lg bg-navy-950 border border-navy-800">
                <span className="text-[10px] text-slate-400 font-sans block uppercase mb-1">
                  Duration
                </span>
                <span className="text-xl font-bold text-white">
                  {formatTimer(summaryData.durationSeconds)}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-navy-950 border border-navy-800">
                <span className="text-[10px] text-slate-400 font-sans block uppercase mb-1">
                  Completed
                </span>
                <span className="text-xl font-bold text-teal-300">
                  {summaryData.completedReps}
                  <span className="text-xs text-slate-400 font-normal"> / {summaryData.targetReps}</span>
                </span>
              </div>
              <div className="p-3 rounded-lg bg-navy-950 border border-navy-800">
                <span className="text-[10px] text-slate-400 font-sans block uppercase mb-1">
                  Compliance
                </span>
                <span className="text-xl font-bold text-emerald-400">
                  {summaryData.compliancePercentage}%
                </span>
              </div>
              <div className="p-3 rounded-lg bg-navy-950 border border-navy-800">
                <span className="text-[10px] text-slate-400 font-sans block uppercase mb-1">
                  Avg Peak ROM
                </span>
                <span className="text-xl font-bold text-white">
                  {summaryData.averageRomDegrees}°
                </span>
              </div>
            </div>

            {/* Quality Summary Banner */}
            <div className="p-3 rounded-lg bg-navy-950 border border-navy-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span className="text-slate-300">
                  Valid Full-ROM Target Reps:
                </span>
              </div>
              <span className="font-mono font-bold text-emerald-400 text-sm">
                {summaryData.validReps} of {summaryData.completedReps} clean
              </span>
            </div>

            {/* Repetition Log Details */}
            {summaryData.repetitionLogs && summaryData.repetitionLogs.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                  Repetition Breakdown
                </span>
                <div className="max-h-48 overflow-y-auto space-y-1 pr-1 font-mono text-xs">
                  {summaryData.repetitionLogs.map((rep) => (
                    <div
                      key={rep.repNumber}
                      className="p-2.5 rounded bg-navy-950/80 border border-navy-800 flex items-center justify-between text-slate-300"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-navy-900 border border-navy-800 flex items-center justify-center text-[10px] text-white">
                          #{rep.repNumber}
                        </span>
                        <span>
                          Peak: <strong className="text-white">{rep.peakAngleDegrees}°</strong>
                        </span>
                        {rep.durationSeconds && (
                          <span className="text-[11px] text-slate-500">
                            ({rep.durationSeconds.toFixed(1)}s)
                          </span>
                        )}
                      </div>
                      <div>
                        {rep.quality === 'CLEAN' ? (
                          <Badge variant="success" size="sm">Clean Form</Badge>
                        ) : rep.quality === 'DEVIATED' ? (
                          <Badge variant="warning" size="sm">
                            {rep.notes || 'Deviated'}
                          </Badge>
                        ) : (
                          <Badge variant="neutral" size="sm">Incomplete ROM</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
