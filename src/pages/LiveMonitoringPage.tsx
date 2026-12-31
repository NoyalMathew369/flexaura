import React, { useState, useEffect, useCallback } from 'react';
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
  ArrowRight,
  Menu,
  SwitchCamera,
  FlipHorizontal2,
  SlidersHorizontal,
  Box,
  BarChart3,
  X,
  Aperture,
  ChevronLeft,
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
  onOpenMenu?: () => void;
}

export const LiveMonitoringPage: React.FC<LiveMonitoringPageProps> = ({
  initialExerciseId,
  onNavigate,
  onOpenMenu,
}) => {
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    initialExerciseId || 'supported-squats'
  );
  const [isMirrored, setIsMirrored] = useState<boolean>(true);
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState<boolean>(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false
  );
  const [captureFlash, setCaptureFlash] = useState<boolean>(false);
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
    facingMode,
    videoDimensions,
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
    switchCamera,
    startSession,
    pauseSession,
    resumeSession,
    resetSession,
  } = usePoseEstimation({
    exerciseId: selectedExercise.id,
  });

  const handleSwitchCamera = useCallback(async () => {
    const nextFacing = await switchCamera();
    // Mirror front ('user') camera by default; unmirror rear ('environment') camera
    setIsMirrored(nextFacing === 'user');
  }, [switchCamera]);

  // Capture a snapshot of the live video frame (preserving mirror orientation)
  const handleCaptureSnapshot = useCallback(() => {
    const video = videoRef.current;
    if (!video || !isCameraActive || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (isMirrored) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    setCaptureFlash(true);
    setTimeout(() => setCaptureFlash(false), 180);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `flexaura-${selectedExercise.id}-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 'image/png');
  }, [videoRef, isCameraActive, isMirrored, selectedExercise.id]);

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

  const primaryDeviation =
    hasActiveDeviation && analysisResult?.activeDeviations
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
      : activeJointResult?.angleDegrees || 0;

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
    <div className="relative w-full h-[100dvh] bg-navy-950 overflow-hidden select-none">
      {/* LAYER 0: FULL-BLEED EDGE-TO-EDGE CAMERA FEED */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 w-full h-full object-cover ${
          isMirrored ? '-scale-x-100' : ''
        } ${isCameraActive ? 'block' : 'hidden'}`}
      />

      {/* Synchronized Real-time Canvas Landmark Overlay (object-cover aligned) */}
      {isCameraActive && (
        <PoseCanvasOverlay
          landmarks={landmarks}
          activeJointResult={activeJointResult}
          videoWidth={videoDimensions.width}
          videoHeight={videoDimensions.height}
          isMirrored={isMirrored}
        />
      )}

      {/* Snapshot capture visual shutter flash */}
      {captureFlash && (
        <div className="absolute inset-0 z-30 bg-white/40 pointer-events-none transition-opacity duration-150" />
      )}

      {/* Edge gradient scrims for crisp overlay contrast without obscuring center feed */}
      {isCameraActive && (
        <>
          <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-navy-950/80 via-navy-950/35 to-transparent pointer-events-none z-10" />
          <div className="absolute bottom-0 inset-x-0 h-40 bg-gradient-to-t from-navy-950/90 via-navy-950/45 to-transparent pointer-events-none z-10" />
        </>
      )}

      {/* Offline / Standby State (Centered over full-screen canvas) */}
      {!isCameraActive && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-6 safe-pt safe-pb">
          <div className="text-center max-w-sm w-full space-y-4 p-6 rounded-2xl bg-navy-900/85 border border-navy-800 backdrop-blur-md shadow-elevated">
            <div className="w-14 h-14 rounded-2xl bg-navy-950 border border-navy-800 flex items-center justify-center mx-auto text-teal-400 shadow-subtle">
              <Camera className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white tracking-tight">
                Camera Standby
              </h2>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Tap &ldquo;Start Camera&rdquo; to begin full-screen real-time posture and joint tracking for{' '}
                <span className="text-teal-300 font-medium">{selectedExercise.name}</span>.
              </p>
            </div>

            <Button
              variant="primary"
              size="md"
              className="w-full"
              isLoading={cameraLoading || modelLoading}
              onClick={startCamera}
              leftIcon={<Camera className="w-4 h-4" />}
            >
              Start Camera
            </Button>

            {/* Camera Permission or Initialization Error */}
            {cameraError && (
              <div className="p-3 rounded-lg bg-rose-950/85 border border-rose-800 text-rose-300 text-xs text-left space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Camera Access Error ({cameraError.code})</span>
                </div>
                <p className="text-[11px] opacity-90">{cameraError.message}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={startCamera}
                  className="mt-1 w-full text-xs"
                >
                  Retry Camera Connection
                </Button>
              </div>
            )}

            {/* Model Loading Error */}
            {modelError && (
              <div className="p-3 rounded-lg bg-rose-950/85 border border-rose-800 text-rose-300 text-xs text-left space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Pose Model Loading Error</span>
                </div>
                <p className="text-[11px] opacity-90">{modelError}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={startCamera}
                  className="mt-1 w-full text-xs"
                >
                  Retry Model Initialization
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* LAYER 1: TOP FLOATING OVERLAY BAR */}
      <div className="absolute top-0 inset-x-0 z-20 pointer-events-none safe-pt safe-px">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Navigation Menu, Exercise Selector & Live Status */}
          <div className="pointer-events-auto flex items-center gap-2 flex-wrap max-w-full">
            <button
              onClick={() => (onOpenMenu ? onOpenMenu() : onNavigate('dashboard'))}
              className="p-2 rounded-lg bg-navy-950/80 hover:bg-navy-900 border border-navy-800/90 text-slate-200 hover:text-white backdrop-blur-md transition-colors shadow-subtle"
              title={onOpenMenu ? 'Open Navigation Menu' : 'Back to Dashboard'}
              aria-label={onOpenMenu ? 'Open Navigation Menu' : 'Back to Dashboard'}
            >
              {onOpenMenu ? <Menu className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>

            <select
              value={selectedExerciseId}
              onChange={(e) => setSelectedExerciseId(e.target.value)}
              aria-label="Prescribed Exercise Protocol"
              className="bg-navy-950/80 border border-navy-800/90 rounded-lg px-2.5 py-2 text-xs text-white backdrop-blur-md focus:outline-none focus:border-teal-500 font-medium max-w-[180px] sm:max-w-[260px] truncate shadow-subtle"
            >
              <optgroup label="Lower Body Protocols (AI Video & Voice Monitored)">
                <option value="supported-squats">Supported Squats — PT-SQ-01</option>
                <option value="seated-knee-extension">Seated Terminal Knee Extension — PT-LK-01</option>
                <option value="sit-to-stand">Sit-to-Stand Transfer — PT-STS-01</option>
                <option value="standing-knee-flexion">Standing Knee Flexion (Hamstring) — PT-KF-01</option>
                <option value="straight-leg-raise">Straight Leg Raise — PT-SLR-01</option>
                <option value="standing-hip-abduction">Standing Hip Abduction — PT-HA-01</option>
                <option value="marching-in-place">High Knee Marching in Place — PT-MIP-01</option>
              </optgroup>
              <optgroup label="Upper Body Protocols (AI Video & Voice Monitored)">
                <option value="shoulder-abduction">Shoulder Abduction (Scaption) — PT-SA-01</option>
                <option value="shoulder-flexion">Shoulder Forward Flexion — PT-SF-01</option>
                <option value="shoulder-extension">Shoulder Posterior Extension — PT-SE-01</option>
                <option value="elbow-flexion-extension">Elbow Flexion & Extension — PT-EF-01</option>
                <option value="cross-body-shoulder">Cross-Body Shoulder Adduction — PT-CBS-01</option>
                <option value="wall-slides">Wall Slides / Scapular Slide — PT-WS-01</option>
              </optgroup>
              <optgroup label="Mobility Protocols (AI Video & Voice Monitored)">
                <option value="neck-lateral-flexion">Neck Lateral Flexion — PT-NLF-01</option>
                <option value="gentle-neck-rotation">Gentle Neck Rotation — PT-GNR-01</option>
                <option value="seated-trunk-rotation">Seated Trunk Rotation — PT-STR-01</option>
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

            {isCameraActive && (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-navy-950/80 border border-navy-800/90 text-[11px] font-mono text-white backdrop-blur-md shadow-subtle">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>LIVE</span>
                <span className="text-slate-400">{fps} FPS</span>
              </div>
            )}
          </div>

          {/* Right: Live Angle Readout + Camera/Overlay Controls */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            {isCameraActive && activeJointResult && (
              <div className="px-2.5 py-1.5 rounded-lg bg-navy-950/85 border border-teal-500/70 text-xs font-mono text-teal-300 backdrop-blur-md shadow-subtle flex items-center gap-1.5">
                <span className="hidden md:inline text-[11px]">{activeJointResult.jointName}:</span>
                <strong className="text-white text-sm tabular-nums">
                  {activeJointResult.angleDegrees}°
                </strong>
              </div>
            )}

            <div className="flex items-center gap-1 bg-navy-950/80 border border-navy-800/90 rounded-lg p-1 backdrop-blur-md shadow-subtle">
              <button
                onClick={handleSwitchCamera}
                className="p-1.5 rounded-md text-slate-200 hover:bg-navy-800 hover:text-white transition-colors"
                title={`Switch Camera (Current: ${facingMode === 'user' ? 'Front' : 'Rear'})`}
                aria-label="Switch Camera"
              >
                <SwitchCamera className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsMirrored((prev) => !prev)}
                className={`p-1.5 rounded-md transition-colors ${
                  isMirrored
                    ? 'text-teal-400 bg-teal-500/15'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`}
                title={isMirrored ? 'Mirror Feed: ON' : 'Mirror Feed: OFF'}
                aria-label="Toggle Mirror Feed"
              >
                <FlipHorizontal2 className="w-4 h-4" />
              </button>

              {isCameraActive && (
                <button
                  onClick={handleCaptureSnapshot}
                  className="p-1.5 rounded-md text-slate-200 hover:bg-navy-800 hover:text-white transition-colors"
                  title="Capture Frame Snapshot"
                  aria-label="Capture Frame Snapshot"
                >
                  <Aperture className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={handleToggleVoice}
                className={`p-1.5 rounded-md transition-colors ${
                  isVoiceEnabled
                    ? 'text-teal-400 bg-teal-500/15'
                    : 'text-slate-400 hover:bg-navy-800 hover:text-white'
                }`}
                title={isVoiceEnabled ? 'Voice Guidance Active (Mute)' : 'Voice Muted (Enable)'}
                aria-label="Toggle Voice Guidance"
              >
                {isVoiceEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>

              <button
                onClick={() => setIsTutorialOpen((prev) => !prev)}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  isTutorialOpen
                    ? 'text-teal-300 bg-teal-500/20'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`}
                title="Toggle 3D Exercise Instructor"
                aria-label="Toggle 3D Exercise Instructor"
              >
                <Box className="w-4 h-4" />
                <span className="hidden sm:inline">3D Model</span>
              </button>

              <button
                onClick={() => setIsDetailsOpen((prev) => !prev)}
                className={`p-1.5 rounded-md transition-colors ${
                  isDetailsOpen
                    ? 'text-teal-400 bg-teal-500/15'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`}
                title="Biomechanical Telemetry & Setup Details"
                aria-label="Toggle Telemetry Panel"
              >
                <BarChart3 className="w-4 h-4" />
              </button>
            </div>

            {isCameraActive ? (
              <button
                onClick={stopCamera}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-rose-950/85 hover:bg-rose-900 border border-rose-700/80 text-rose-200 text-xs font-medium backdrop-blur-md transition-colors shadow-subtle"
                title="Stop Camera"
                aria-label="Stop Camera"
              >
                <CameraOff className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Stop</span>
              </button>
            ) : (
              <button
                onClick={startCamera}
                disabled={cameraLoading || modelLoading}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-teal-600/95 hover:bg-teal-500 border border-teal-400/50 text-white text-xs font-medium backdrop-blur-md transition-colors shadow-subtle disabled:opacity-60"
                title="Start Camera"
                aria-label="Start Camera"
              >
                <Camera className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Start</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Top Notices (Unsupported Protocol / Framing Guidance) */}
        <div className="mt-2 flex flex-col items-center gap-1.5 pointer-events-none">
          {!isExerciseVisionSupported && (
            <div className="pointer-events-auto max-w-lg px-3 py-1.5 rounded-lg bg-navy-950/85 border border-amber-500/40 text-[11px] flex items-center gap-2 text-slate-200 backdrop-blur-md shadow-subtle">
              <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>
                Educational protocol active for <strong>{selectedExercise.name}</strong> (single 2D tracking pending).
              </span>
            </div>
          )}

          {isCameraActive && guidance.code !== 'OPTIMAL' && (
            <div className="pointer-events-auto max-w-md px-3 py-1.5 rounded-lg bg-navy-950/85 border border-navy-750/90 text-[11px] flex items-center gap-2 text-slate-200 backdrop-blur-md shadow-subtle">
              <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">
                <strong className="text-white">{guidance.title}:</strong> {guidance.message}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* LAYER 2: FLOATING 3D EXERCISE INSTRUCTOR PiP OVERLAY */}
      {isTutorialOpen && (
        <div
          className="absolute right-3 sm:right-5 top-16 sm:top-20 z-20 w-[min(92vw,360px)] max-h-[calc(100dvh-11rem)] overflow-y-auto rounded-xl bg-navy-950/92 border border-navy-750 backdrop-blur-xl shadow-elevated p-2"
          style={{ marginTop: 'env(safe-area-inset-top)' }}
        >
          <div className="flex items-center justify-between px-2 pb-1.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-teal-300 font-semibold">
              3D Form Reference
            </span>
            <button
              onClick={() => setIsTutorialOpen(false)}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-navy-850"
              aria-label="Close 3D Instructor"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <ExerciseTutorialPanel
            exerciseId={selectedExercise.id}
            isSessionActive={sessionStatus === 'ACTIVE'}
          />
        </div>
      )}

      {/* LAYER 3: BOTTOM HUD STATUS, COACHING BANNER & ACTION OVERLAY */}
      <div className="absolute bottom-0 inset-x-0 z-20 pointer-events-none safe-pb safe-px">
        <div className="max-w-5xl mx-auto space-y-2.5">
          {/* Spoken Feedback / Form Correction Banner */}
          {isCameraActive && (currentVoiceEvent || hasActiveDeviation || isSpeaking) && (
            <div className="flex justify-center">
              <div
                className={`pointer-events-auto max-w-md w-full p-2.5 sm:p-3 rounded-xl border shadow-elevated backdrop-blur-md transition-all duration-200 ${
                  currentVoiceEvent?.severity === 'safety'
                    ? 'bg-rose-950/90 border-rose-500 text-rose-100'
                    : hasActiveDeviation
                    ? 'bg-amber-950/90 border-amber-500 text-amber-100'
                    : isSpeaking
                    ? 'bg-teal-950/90 border-teal-500 text-teal-100'
                    : 'bg-navy-950/90 border-teal-500/50 text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isSpeaking
                        ? 'bg-teal-500/30 text-teal-300 ring-2 ring-teal-400/60 animate-pulse'
                        : hasActiveDeviation
                        ? 'bg-amber-500/30 text-amber-300'
                        : 'bg-navy-900 text-teal-400'
                    }`}
                  >
                    {isSpeaking ? (
                      <Mic className="w-3.5 h-3.5 animate-bounce" />
                    ) : hasActiveDeviation ? (
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-bold leading-tight truncate">
                      {currentVoiceEvent?.suggestedInstruction ||
                        (hasActiveDeviation && primaryDeviation
                          ? primaryDeviation.description || primaryDeviation.label
                          : 'Follow movement guidance pace')}
                    </p>
                    {(currentVoiceEvent?.displayExplanation ||
                      (hasActiveDeviation && primaryDeviation?.label)) && (
                      <p className="text-[11px] opacity-85 leading-tight mt-0.5 truncate">
                        {currentVoiceEvent?.displayExplanation || primaryDeviation?.label}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Clinical Posture, Phase & Rep Counter Strip */}
          {isCameraActive && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {!isTrackingReliable ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950/85 border border-rose-500/70 text-[11px] font-mono text-rose-200 backdrop-blur-md">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                    <span>Tracking Unavailable</span>
                  </div>
                ) : hasActiveDeviation && primaryDeviation ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/85 border border-amber-500/70 text-[11px] font-mono text-amber-200 backdrop-blur-md">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                    <span>Incorrect Form: {primaryDeviation.label}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/85 border border-emerald-500/70 text-[11px] font-mono text-emerald-200 backdrop-blur-md">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Correct Posture</span>
                  </div>
                )}

                {analysisResult && (
                  <div className="px-2.5 py-1 rounded-lg bg-navy-950/85 border border-navy-800/90 text-[11px] font-mono text-slate-200 backdrop-blur-md flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 uppercase hidden sm:inline">
                      Phase:
                    </span>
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
                      <span className="text-amber-400 font-bold">
                        ({analysisResult.holdElapsedSec.toFixed(1)}s)
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <div className="px-2.5 py-1 rounded-lg bg-navy-950/85 border border-teal-500/70 text-xs font-mono text-white backdrop-blur-md flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 uppercase">Reps</span>
                  <strong className="text-sm text-teal-300 tabular-nums">
                    {analysisResult?.repCount || 0}
                  </strong>
                  <span className="text-[10px] text-slate-400">/ 10</span>
                </div>

                <div className="hidden sm:block px-2.5 py-1 rounded-lg bg-navy-950/85 border border-navy-800/90 text-[11px] text-slate-300 font-mono backdrop-blur-md">
                  {selectedExercise.baselineAngleDegrees}° ➔ {selectedExercise.targetInflectionDegrees}°
                </div>
              </div>
            </div>
          )}

          {/* Bottom Floating Session Action Bar */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 p-2 sm:p-2.5 rounded-xl bg-navy-950/85 border border-navy-800/90 backdrop-blur-xl shadow-elevated">
            {/* Timer & Session Badge */}
            <div className="flex items-center gap-2.5 pl-1">
              <div className="font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                {formatTimer(elapsedSeconds)}
              </div>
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
            </div>

            {/* Session Controls & Target Config */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {sessionStatus === 'IDLE' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={startSession}
                  leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
                >
                  Start Session
                </Button>
              )}

              {sessionStatus === 'ACTIVE' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={pauseSession}
                  leftIcon={<Pause className="w-3.5 h-3.5" />}
                >
                  Pause
                </Button>
              )}

              {sessionStatus === 'PAUSED' && (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={resumeSession}
                    leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
                  >
                    Resume
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetSession}
                    leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Reset
                  </Button>
                </>
              )}

              {sessionStatus !== 'IDLE' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleFinishSession}
                  leftIcon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                >
                  Finish & Log
                </Button>
              )}

              <button
                onClick={() => setIsConfigOpen(true)}
                className="p-2 rounded-lg bg-navy-900 hover:bg-navy-850 border border-navy-750 text-slate-300 hover:text-white transition-colors"
                title="Target ROM & Hold Configuration"
                aria-label="Configure Exercise Targets"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* LAYER 4: SLIDE-OVER BIOMECHANICAL TELEMETRY & SETUP DRAWER */}
      {isDetailsOpen && (
        <>
          <div
            className="fixed inset-0 z-30 bg-navy-950/60 backdrop-blur-xs"
            onClick={() => setIsDetailsOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 right-0 z-40 w-full max-w-md bg-navy-950/95 backdrop-blur-xl border-l border-navy-800 shadow-elevated flex flex-col">
            <div className="safe-pt safe-px pb-3 border-b border-navy-800 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Clinical Telemetry & Setup
                </h3>
                <p className="text-[11px] text-slate-400">{selectedExercise.name}</p>
              </div>
              <button
                onClick={() => setIsDetailsOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-navy-850 border border-navy-800"
                aria-label="Close Telemetry Panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 safe-pb">
              {isCameraActive && <PoseSetupGuide guidance={guidance} />}

              <ExerciseAnalysisPanel
                analysis={analysisResult}
                config={analysisConfig}
                onOpenConfig={() => setIsConfigOpen(true)}
                isSessionActive={sessionStatus === 'ACTIVE'}
              />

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

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-2.5 rounded bg-navy-950/70 border border-navy-800 text-center">
                      <span className="text-[10px] text-slate-400 font-sans block uppercase">
                        Baseline
                      </span>
                      <span className="text-base font-bold text-white tabular-nums">
                        {selectedExercise.baselineAngleDegrees}°
                      </span>
                    </div>
                    <div className="p-2.5 rounded bg-navy-950/70 border border-navy-800 text-center">
                      <span className="text-[10px] text-slate-400 font-sans block uppercase">
                        Inflection
                      </span>
                      <span className="text-base font-bold text-teal-400 tabular-nums">
                        {selectedExercise.targetInflectionDegrees}°
                      </span>
                    </div>
                  </div>
                </div>
              </Card>

              <VoiceCoachPanel
                trackingQuality={
                  analysisResult?.trackingQuality || (landmarks ? 'MODERATE' : 'UNRELIABLE')
                }
                isSessionActive={sessionStatus === 'ACTIVE'}
              />
            </div>
          </aside>
        </>
      )}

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
