import { useState, useRef, useEffect, useCallback } from 'react';
import {
  NormalizedLandmark,
  JointAngleResult,
  VisionGuidance
} from '../types/vision';
import { cameraService, CameraError } from '../services/cameraService';
import { poseService } from '../services/poseService';
import {
  calculateJointAngleForExercise,
  evaluateVisionGuidance
} from '../services/poseGeometry';
import { exerciseAnalysisEngine } from '../services/analysis/exerciseAnalysisEngine';
import { FrameAnalysisResult, ExerciseRuleConfig } from '../services/analysis/types';
import { voiceCoachingEngine } from '../services/voice/voiceCoachingEngine';

export interface UsePoseEstimationProps {
  exerciseId: string;
}

export function usePoseEstimation({ exerciseId }: UsePoseEstimationProps) {
  // Video and Canvas refs
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // States
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<CameraError | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [videoDimensions, setVideoDimensions] = useState<{ width: number; height: number }>({
    width: 1280,
    height: 720,
  });

  const [modelLoading, setModelLoading] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);

  const [sessionStatus, setSessionStatus] = useState<'IDLE' | 'ACTIVE' | 'PAUSED'>('IDLE');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [landmarks, setLandmarks] = useState<NormalizedLandmark[] | null>(null);
  const [activeJointResult, setActiveJointResult] = useState<JointAngleResult | null>(null);
  const [analysisResult, setAnalysisResult] = useState<FrameAnalysisResult | null>(null);
  const [analysisConfig, setAnalysisConfig] = useState<ExerciseRuleConfig | null>(() =>
    exerciseAnalysisEngine.getConfig()
  );
  const [guidance, setGuidance] = useState<VisionGuidance>({
    code: 'NO_PERSON',
    title: 'Camera Standby',
    message: 'Press "Start Camera" to initialize the video feed and pose detection.',
    severity: 'info',
  });

  const [fps, setFps] = useState(0);

  // Animation and stream refs
  const rafIdRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastFpsTimestampRef = useRef<number>(performance.now());
  const frameCountRef = useRef<number>(0);
  const smoothedAngleRef = useRef<number | undefined>(undefined);
  const timerIntervalRef = useRef<any>(null);

  // Stop camera and cleanup RAF
  const stopCamera = useCallback(() => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    cameraService.stopCamera();
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setLandmarks(null);
    setActiveJointResult(null);
    setFps(0);
    lastVideoTimeRef.current = -1;
    smoothedAngleRef.current = undefined;
    voiceCoachingEngine.cancel();
    voiceCoachingEngine.setSessionActive(false);
    setGuidance({
      code: 'NO_PERSON',
      title: 'Camera Inactive',
      message: 'Camera stream disconnected. Click "Start Camera" to reconnect.',
      severity: 'info',
    });
  }, []);

  // Request camera and initialize model
  const startCamera = useCallback(async (overrideFacingMode?: 'user' | 'environment') => {
    const targetFacingMode = overrideFacingMode ?? facingMode;
    setCameraLoading(true);
    setCameraError(null);
    setModelError(null);

    try {
      // 1. Acquire Webcam Stream on demand
      const { stream } = await cameraService.startCamera({
        facingMode: targetFacingMode,
        onDisconnect: () => {
          stopCamera();
          setCameraError({
            code: 'DISCONNECTED',
            message: 'Camera device was disconnected.',
          });
        },
      });

      if (videoRef.current) {
        lastVideoTimeRef.current = -1;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        if (videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
          setVideoDimensions({
            width: videoRef.current.videoWidth,
            height: videoRef.current.videoHeight,
          });
        }
      }
      setIsCameraActive(true);

      // 2. Initialize MediaPipe PoseLandmarker model
      setModelLoading(true);
      await poseService.initialize();
      setModelLoading(false);
    } catch (err: any) {
      console.error('Pose estimation camera/model init error:', err);
      if (err.code) {
        setCameraError(err as CameraError);
      } else {
        setModelError(err.message || 'Failed to initialize pose landmarker model.');
      }
      stopCamera();
    } finally {
      setCameraLoading(false);
      setModelLoading(false);
    }
  }, [facingMode, stopCamera]);

  // Switch between front ('user') and rear ('environment') cameras
  const switchCamera = useCallback(async () => {
    const nextFacingMode: 'user' | 'environment' =
      facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacingMode);
    if (isCameraActive) {
      await startCamera(nextFacingMode);
    }
    return nextFacingMode;
  }, [facingMode, isCameraActive, startCamera]);

  // Keep videoDimensions synced with stream metadata / orientation changes
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncDimensions = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setVideoDimensions((prev) =>
          prev.width === video.videoWidth && prev.height === video.videoHeight
            ? prev
            : { width: video.videoWidth, height: video.videoHeight }
        );
      }
    };

    video.addEventListener('loadedmetadata', syncDimensions);
    video.addEventListener('resize', syncDimensions);
    return () => {
      video.removeEventListener('loadedmetadata', syncDimensions);
      video.removeEventListener('resize', syncDimensions);
    };
  }, [isCameraActive]);

  // Sync active exercise analyzer when exerciseId changes
  useEffect(() => {
    exerciseAnalysisEngine.setExercise(exerciseId);
    setAnalysisConfig(exerciseAnalysisEngine.getConfig());
    setAnalysisResult(null);
    smoothedAngleRef.current = undefined;
    setActiveJointResult(null);
    voiceCoachingEngine.cancel();
  }, [exerciseId]);

  // Main Detection Loop (isolated from React render cycles)
  useEffect(() => {
    if (!isCameraActive || sessionStatus === 'PAUSED') {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      return;
    }

    const processFrame = () => {
      const video = videoRef.current;
      if (video && video.readyState >= 2) {
        const currentTime = video.currentTime;
        if (currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = currentTime;

          const timestampMs = performance.now();
          const detectedLandmarks = poseService.detectForVideo(video, timestampMs);

          if (detectedLandmarks && detectedLandmarks.length > 0) {
            setLandmarks(detectedLandmarks);

            // Compute joint angle based on active supported exercise
            const jointResult = calculateJointAngleForExercise(
              exerciseId,
              detectedLandmarks,
              smoothedAngleRef.current
            );

            if (jointResult) {
              smoothedAngleRef.current = jointResult.angleDegrees;
              setActiveJointResult(jointResult);
            } else {
              setActiveJointResult(null);
            }

            // Real-time Exercise Biomechanical Analysis Engine
            const analysis = exerciseAnalysisEngine.processFrame(detectedLandmarks, timestampMs);
            setAnalysisResult(analysis);

            // Evaluate framing and guidance
            const currentGuidance = evaluateVisionGuidance(detectedLandmarks, exerciseId);
            setGuidance(currentGuidance);

            // Intelligent Voice Guidance Engine
            if (sessionStatus === 'ACTIVE') {
              voiceCoachingEngine.processFrame(
                analysis,
                currentGuidance,
                exerciseAnalysisEngine.getConfig()
              );
            }
          } else {
            setLandmarks(null);
            setActiveJointResult(null);
            const analysis = exerciseAnalysisEngine.processFrame(null, timestampMs);
            setAnalysisResult(analysis);
            const currentGuidance = evaluateVisionGuidance(null, exerciseId);
            setGuidance(currentGuidance);

            if (sessionStatus === 'ACTIVE') {
              voiceCoachingEngine.processFrame(
                analysis,
                currentGuidance,
                exerciseAnalysisEngine.getConfig()
              );
            }
          }

          // FPS counter
          frameCountRef.current += 1;
          const now = performance.now();
          if (now - lastFpsTimestampRef.current >= 1000) {
            setFps(Math.round((frameCountRef.current * 1000) / (now - lastFpsTimestampRef.current)));
            frameCountRef.current = 0;
            lastFpsTimestampRef.current = now;
          }
        }
      }

      rafIdRef.current = requestAnimationFrame(processFrame);
    };

    rafIdRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [isCameraActive, sessionStatus, exerciseId]);

  // Session timer controls
  useEffect(() => {
    if (sessionStatus === 'ACTIVE') {
      timerIntervalRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [sessionStatus]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      stopCamera();
      poseService.close();
      exerciseAnalysisEngine.reset();
      voiceCoachingEngine.cancel();
      voiceCoachingEngine.setSessionActive(false);
    };
  }, [stopCamera]);

  const startSession = () => {
    voiceCoachingEngine.setSessionActive(true);
    exerciseAnalysisEngine.resume();
    setSessionStatus('ACTIVE');
  };

  const pauseSession = () => {
    voiceCoachingEngine.setSessionActive(false);
    voiceCoachingEngine.cancel();
    exerciseAnalysisEngine.pause();
    setSessionStatus('PAUSED');
  };

  const resumeSession = () => {
    voiceCoachingEngine.setSessionActive(true);
    exerciseAnalysisEngine.resume();
    setSessionStatus('ACTIVE');
  };

  const resetSession = () => {
    voiceCoachingEngine.setSessionActive(false);
    voiceCoachingEngine.cancel();
    exerciseAnalysisEngine.reset();
    setSessionStatus('IDLE');
    setElapsedSeconds(0);
    smoothedAngleRef.current = undefined;
    setAnalysisResult(null);
  };

  const updateConfig = (partial: Partial<ExerciseRuleConfig>) => {
    exerciseAnalysisEngine.updateConfig(partial);
    setAnalysisConfig(exerciseAnalysisEngine.getConfig());
  };

  return {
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
    startCamera: () => startCamera(),
    stopCamera,
    switchCamera,
    startSession,
    pauseSession,
    resumeSession,
    resetSession,
  };
}
