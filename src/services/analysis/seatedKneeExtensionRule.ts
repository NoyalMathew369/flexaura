import { NormalizedLandmark, POSE_LANDMARKS } from '../../types/vision';
import { calculate2DAngle, applyEmaFilter } from '../biomechanicsService';
import { isLandmarkReliable } from '../poseGeometry';
import {
  ExerciseAnalyzer,
  ExerciseRuleConfig,
  MovementPhase,
  TrackingQuality,
  ObservableDeviation,
  AnalysisFeedback,
  CompletedRepData,
  FrameAnalysisResult,
  DeviationCode,
} from './types';

export const DEFAULT_KNEE_EXTENSION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'seated-knee-extension',
  exerciseName: 'Seated Terminal Knee Extension',
  baselineAngle: 90,            // Seated bent knee resting position (~90°)
  targetInflectionAngle: 175,   // Terminal full extension (~170°-180°)
  angleTolerance: 10,           // ±10° around targets
  minRomThreshold: 45,          // Minimum excursion delta from baseline to qualify as a rep
  targetHoldDurationSec: 2.0,   // Isometric hold at full extension (quadriceps contract)
  minRepDurationSec: 2.0,       // Minimum duration for valid rep to prevent spike artifacts
  minEccentricDurationSec: 1.2, // Controlled lowering descent duration minimum
  maxRomAllowance: 185,         // Ceiling
};

export class SeatedKneeExtensionAnalyzer implements ExerciseAnalyzer {
  public readonly exerciseId = 'seated-knee-extension';

  private config: ExerciseRuleConfig;
  private phase: MovementPhase = 'STARTING_CHECK';
  private repCount = 0;
  private smoothedAngle: number | null = null;
  private isPaused = false;

  // Phase transition and timing state
  private startingPositionStartTime: number | null = null;
  private repStartTime: number | null = null;
  private concentricStartTime: number | null = null;
  private holdStartTime: number | null = null;
  private eccentricStartTime: number | null = null;
  private repCompletedStartTime: number | null = null;
  private peakAngleInRep = 0;
  private completedRepsList: CompletedRepData[] = [];
  private activeDeviationsList: ObservableDeviation[] = [];
  private trackedSide: 'Left' | 'Right' | 'None' = 'None';
  private lastValidTimestamp: number = 0;

  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    this.config = { ...DEFAULT_KNEE_EXTENSION_CONFIG, ...customConfig };
  }

  public getConfig(): ExerciseRuleConfig {
    return { ...this.config };
  }

  public updateConfig(partial: Partial<ExerciseRuleConfig>): void {
    this.config = { ...this.config, ...partial };
  }

  public reset(): void {
    this.phase = 'STARTING_CHECK';
    this.repCount = 0;
    this.smoothedAngle = null;
    this.startingPositionStartTime = null;
    this.repStartTime = null;
    this.concentricStartTime = null;
    this.holdStartTime = null;
    this.eccentricStartTime = null;
    this.repCompletedStartTime = null;
    this.peakAngleInRep = 0;
    this.completedRepsList = [];
    this.activeDeviationsList = [];
    this.trackedSide = 'None';
  }

  public pause(): void {
    this.isPaused = true;
  }

  public resume(): void {
    this.isPaused = false;
  }

  public processFrame(
    landmarks: NormalizedLandmark[] | null,
    timestampMs: number
  ): FrameAnalysisResult {
    this.lastValidTimestamp = timestampMs;

    // Handle Paused state
    if (this.isPaused) {
      return this.buildResult(
        this.smoothedAngle,
        this.smoothedAngle,
        this.phase,
        0,
        0,
        'MODERATE',
        {
          category: 'SYSTEM',
          cue: 'Session Paused',
          explanation: 'Click Resume to continue tracking.',
          severity: 'info',
          timestampMs,
        }
      );
    }

    // 1. Validate Landmark Presence & Confidence
    if (!landmarks || landmarks.length < 33) {
      return this.buildResult(
        null,
        null,
        'IDLE',
        0,
        0,
        'UNRELIABLE',
        {
          category: 'SYSTEM',
          cue: 'Unable to assess movement',
          explanation: 'No body landmarks detected in frame. Please sit in view of the camera.',
          severity: 'warning',
          timestampMs,
        }
      );
    }

    const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
    const lKnee = landmarks[POSE_LANDMARKS.LEFT_KNEE];
    const lAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];

    const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
    const rKnee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
    const rAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];

    const leftValid =
      isLandmarkReliable(lHip) &&
      isLandmarkReliable(lKnee) &&
      isLandmarkReliable(lAnkle);

    const rightValid =
      isLandmarkReliable(rHip) &&
      isLandmarkReliable(rKnee) &&
      isLandmarkReliable(rAnkle);

    if (!leftValid && !rightValid) {
      return this.buildResult(
        null,
        null,
        'STARTING_CHECK',
        0,
        0,
        'UNRELIABLE',
        {
          category: 'POSITION',
          cue: 'Unable to assess movement',
          explanation: 'Your leg landmarks are not clearly visible. Adjust camera to side profile.',
          severity: 'warning',
          timestampMs,
        }
      );
    }

    // 2. Select Active Side (in profile, pick the leg with higher visibility sum / closest to camera)
    let activeSide: 'Left' | 'Right' = 'Left';
    let vertex = lKnee;
    let proximal = lHip;
    let distal = lAnkle;

    const leftScore = (lHip?.visibility ?? 0) + (lKnee?.visibility ?? 0) + (lAnkle?.visibility ?? 0);
    const rightScore = (rHip?.visibility ?? 0) + (rKnee?.visibility ?? 0) + (rAnkle?.visibility ?? 0);

    if (rightValid && (!leftValid || rightScore > leftScore)) {
      activeSide = 'Right';
      vertex = rKnee;
      proximal = rHip;
      distal = rAnkle;
    }

    this.trackedSide = activeSide;

    // 3. Raw and Smoothed Angle (Hip -> Knee -> Ankle interior angle)
    const rawAngle = calculate2DAngle(proximal, vertex, distal);
    const smoothed =
      this.smoothedAngle !== null
        ? applyEmaFilter(rawAngle, this.smoothedAngle, 0.4)
        : rawAngle;
    this.smoothedAngle = Math.round(smoothed * 10) / 10;

    // 4. Tracking Quality Indicator
    const minVis = Math.min(
      vertex.visibility ?? 1,
      proximal.visibility ?? 1,
      distal.visibility ?? 1
    );
    let trackingQuality: TrackingQuality = 'HIGH';
    if (minVis < 0.6) {
      trackingQuality = 'POOR';
    } else if (minVis < 0.75) {
      trackingQuality = 'MODERATE';
    }

    // 5. Observable Biomechanical Deviations Evaluation
    // (a) Posterior Pelvic Slump: Check if torso tilts backwards (> 18° from upright)
    const shoulder = activeSide === 'Left' ? landmarks[POSE_LANDMARKS.LEFT_SHOULDER] : landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
    let hasPosteriorSlump = false;
    if (shoulder && proximal && isLandmarkReliable(shoulder)) {
      const torsoDeltaX = shoulder.x - proximal.x;
      const torsoDeltaY = proximal.y - shoulder.y; // positive upwards
      const torsoLeanDeg = (Math.atan2(torsoDeltaX, torsoDeltaY) * 180) / Math.PI;
      // In profile view, backward slump causes a noticeable backward displacement
      hasPosteriorSlump = Math.abs(torsoLeanDeg) > 18;
      if (hasPosteriorSlump && (this.phase === 'CONCENTRIC' || this.phase === 'INFLECTION_HOLD' || this.smoothedAngle > this.config.baselineAngle + 12)) {
        this.recordDeviation('POSTERIOR_SLUMP', 'Posterior Slump', 'Upper torso is slumping backward in chair.', timestampMs);
      }
    }

    // 6. Finite State Machine for Movement Phases & Rep Counting
    let feedback: AnalysisFeedback = {
      category: 'FORM',
      cue: 'Sit in starting position',
      explanation: 'Sit upright with knees bent at ~90° and feet resting near floor.',
      severity: 'info',
      timestampMs,
    };
    let phaseProgress = 0;
    let holdElapsedSec = 0;

    const {
      baselineAngle,
      targetInflectionAngle,
      angleTolerance,
      minRomThreshold,
      targetHoldDurationSec,
      minRepDurationSec,
      minEccentricDurationSec,
    } = this.config;

    const angle = this.smoothedAngle;
    // For knee extension: baseline is ~90°, peak is ~170°-180°
    const isAtBaseline = Math.abs(angle - baselineAngle) <= angleTolerance + 5;
    const isAtPeak = angle >= targetInflectionAngle - angleTolerance;

    switch (this.phase) {
      case 'IDLE':
      case 'STARTING_CHECK': {
        if (isAtBaseline) {
          if (this.startingPositionStartTime === null) {
            this.startingPositionStartTime = timestampMs;
          }
          const holdTime = (timestampMs - this.startingPositionStartTime) / 1000;
          phaseProgress = Math.min(1, holdTime / 0.4);

          if (holdTime >= 0.4) {
            this.phase = 'STARTING_CONFIRMED';
            feedback = {
              category: 'POSITION',
              cue: 'Starting position confirmed',
              explanation: 'Ready. Begin straightening your knee upward toward full extension.',
              severity: 'info',
              timestampMs,
            };
          } else {
            feedback = {
              category: 'POSITION',
              cue: 'Holding starting position...',
              explanation: 'Hold knees bent at 90° to confirm baseline.',
              severity: 'info',
              timestampMs,
            };
          }
        } else {
          this.startingPositionStartTime = null;
          phaseProgress = 0;
          feedback = {
            category: 'POSITION',
            cue: 'Bend knee to 90° resting position',
            explanation: `Current knee angle is ${Math.round(angle)}°. Bend knee to ~${baselineAngle}° to start.`,
            severity: 'guidance',
            timestampMs,
          };
        }
        break;
      }

      case 'STARTING_CONFIRMED': {
        // Hysteresis initiation threshold: baseline + 12° (e.g. > 102°)
        if (angle > baselineAngle + 12) {
          this.phase = 'CONCENTRIC';
          this.concentricStartTime = timestampMs;
          this.repStartTime = timestampMs;
          this.peakAngleInRep = angle;
          this.activeDeviationsList = [];
          feedback = {
            category: 'PACING',
            cue: 'Straighten knee upward',
            explanation: `Extending toward target (${targetInflectionAngle}°).`,
            severity: 'info',
            timestampMs,
          };
        } else {
          feedback = {
            category: 'POSITION',
            cue: 'Ready — Straighten knee',
            explanation: `Extend your lower leg outward until your knee is straight (${targetInflectionAngle}°).`,
            severity: 'info',
            timestampMs,
          };
        }
        break;
      }

      case 'CONCENTRIC': {
        if (angle > this.peakAngleInRep) {
          this.peakAngleInRep = angle;
        }

        const romSpan = targetInflectionAngle - baselineAngle;
        phaseProgress = Math.min(1, Math.max(0, (angle - baselineAngle) / romSpan));

        // Check if peak inflection reached (full terminal extension)
        if (isAtPeak) {
          this.phase = 'INFLECTION_HOLD';
          this.holdStartTime = timestampMs;
          feedback = {
            category: 'PACING',
            cue: targetHoldDurationSec > 0 ? 'Hold terminal extension' : 'Target extension reached',
            explanation: `Maintain straight knee at ~${Math.round(angle)}° and contract thigh.`,
            severity: 'info',
            timestampMs,
          };
        }
        // Incomplete knee extension reversal check: angle drops > 10° from peak before reaching target
        else if (this.peakAngleInRep - angle > 10 && this.peakAngleInRep >= baselineAngle + minRomThreshold) {
          this.recordDeviation('INCOMPLETE_EXTENSION', 'Incomplete Knee Extension', 'Leg lowered before full terminal extension was achieved.', timestampMs);
          this.phase = 'ECCENTRIC';
          this.eccentricStartTime = timestampMs;
          feedback = {
            category: 'FORM',
            cue: 'Straighten your knee slightly further',
            explanation: `Target is ${targetInflectionAngle}°, but peak reached was ${Math.round(this.peakAngleInRep)}°.`,
            severity: 'guidance',
            timestampMs,
          };
        } else {
          if (hasPosteriorSlump) {
            feedback = {
              category: 'FORM',
              cue: 'Keep chest tall',
              explanation: 'Avoid slumping backward in chair during leg extension.',
              severity: 'warning',
              timestampMs,
            };
          } else {
            feedback = {
              category: 'PACING',
              cue: 'Straightening knee upward...',
              explanation: `Current: ${Math.round(angle)}° ➔ Target: ${targetInflectionAngle}°.`,
              severity: 'info',
              timestampMs,
            };
          }
        }
        break;
      }

      case 'INFLECTION_HOLD': {
        if (angle > this.peakAngleInRep) {
          this.peakAngleInRep = angle;
        }

        const holdDuration = this.holdStartTime !== null ? (timestampMs - this.holdStartTime) / 1000 : 0;
        holdElapsedSec = Math.round(holdDuration * 10) / 10;
        phaseProgress = Math.min(1, holdDuration / Math.max(0.1, targetHoldDurationSec));

        if (holdDuration >= targetHoldDurationSec || angle < targetInflectionAngle - angleTolerance - 8) {
          this.phase = 'ECCENTRIC';
          this.eccentricStartTime = timestampMs;
          feedback = {
            category: 'PACING',
            cue: 'Return slowly to starting position',
            explanation: 'Lower your foot slowly back toward the floor.',
            severity: 'info',
            timestampMs,
          };
        } else {
          feedback = {
            category: 'PACING',
            cue: `Holding extension (${holdElapsedSec.toFixed(1)}s / ${targetHoldDurationSec}s)`,
            explanation: 'Tighten front of thigh firmly like locking a door.',
            severity: 'info',
            timestampMs,
          };
        }
        break;
      }

      case 'ECCENTRIC': {
        const descentProgress = Math.max(0, (angle - baselineAngle) / (targetInflectionAngle - baselineAngle));
        phaseProgress = 1 - Math.min(1, descentProgress);

        // Check if returned to baseline resting position (~90°)
        if (angle <= baselineAngle + angleTolerance + 3) {
          const repDuration = this.repStartTime !== null ? (timestampMs - this.repStartTime) / 1000 : 0;
          const eccentricDuration = this.eccentricStartTime !== null ? (timestampMs - this.eccentricStartTime) / 1000 : 0;
          const concentricDuration =
            this.concentricStartTime !== null && this.holdStartTime !== null
              ? (this.holdStartTime - this.concentricStartTime) / 1000
              : 1.0;
          const holdDuration =
            this.holdStartTime !== null && this.eccentricStartTime !== null
              ? (this.eccentricStartTime - this.holdStartTime) / 1000
              : 0;

          // Check for rapid return deviation
          if (eccentricDuration < minEccentricDurationSec) {
            this.recordDeviation('FAST_DESCENT', 'Fast Drop', 'Foot dropped too rapidly without controlled eccentric deceleration.', timestampMs);
          }

          // Validate minimum rep criteria
          const romAchieved = this.peakAngleInRep - baselineAngle;
          const isValidRep = repDuration >= minRepDurationSec && romAchieved >= minRomThreshold;

          if (isValidRep) {
            this.repCount += 1;
            const completedRep: CompletedRepData = {
              repNumber: this.repCount,
              peakAngle: Math.round(this.peakAngleInRep),
              targetAngle: targetInflectionAngle,
              romAchieved: Math.round(romAchieved),
              holdDurationSec: Math.round(holdDuration * 10) / 10,
              concentricDurationSec: Math.round(concentricDuration * 10) / 10,
              eccentricDurationSec: Math.round(eccentricDuration * 10) / 10,
              totalDurationSec: Math.round(repDuration * 10) / 10,
              deviationsNoted: this.activeDeviationsList.map((d) => d.code),
              isTargetReached: this.peakAngleInRep >= targetInflectionAngle - angleTolerance,
              timestamp: new Date().toLocaleTimeString(),
            };
            this.completedRepsList.push(completedRep);

            this.phase = 'REP_COMPLETED';
            feedback = {
              category: 'RECOVERY',
              cue: `Repetition ${this.repCount} completed!`,
              explanation: `Peak extension: ${Math.round(this.peakAngleInRep)}°. Reset for next rep.`,
              severity: 'info',
              timestampMs,
            };
          } else {
            this.phase = 'STARTING_CHECK';
            feedback = {
              category: 'GUIDANCE' as any,
              cue: 'Movement incomplete',
              explanation: `Achieve full extension above ${baselineAngle + minRomThreshold}° with controlled tempo.`,
              severity: 'guidance',
              timestampMs,
            };
          }
        } else {
          feedback = {
            category: 'PACING',
            cue: 'Return slowly to starting position',
            explanation: `Lower leg smoothly toward ${baselineAngle}°. Current: ${Math.round(angle)}°.`,
            severity: 'info',
            timestampMs,
          };
        }
        break;
      }

      case 'REP_COMPLETED': {
        // Require stabilizing in baseline for at least 400ms before next rep can be initiated
        if (isAtBaseline) {
          if (this.repCompletedStartTime === null) {
            this.repCompletedStartTime = timestampMs;
          }
          if ((timestampMs - this.repCompletedStartTime) / 1000 >= 0.4) {
            this.phase = 'STARTING_CONFIRMED';
            this.repCompletedStartTime = null;
            this.activeDeviationsList = [];
            feedback = {
              category: 'POSITION',
              cue: 'Ready for next repetition',
              explanation: 'Begin straightening your leg when ready.',
              severity: 'info',
              timestampMs,
            };
          } else {
            feedback = {
              category: 'RECOVERY',
              cue: `Repetition ${this.repCount} completed!`,
              explanation: `Stabilize at baseline before next rep.`,
              severity: 'info',
              timestampMs,
            };
          }
        } else {
          this.repCompletedStartTime = null;
          feedback = {
            category: 'POSITION',
            cue: 'Reset at baseline',
            explanation: `Bend knee back to resting position (~${baselineAngle}°).`,
            severity: 'info',
            timestampMs,
          };
        }
        break;
      }
    }

    return this.buildResult(
      this.smoothedAngle,
      rawAngle,
      this.phase,
      phaseProgress,
      holdElapsedSec,
      trackingQuality,
      feedback
    );
  }

  private recordDeviation(code: DeviationCode, label: string, description: string, timestampMs: number): void {
    if (!this.activeDeviationsList.some((d) => d.code === code)) {
      this.activeDeviationsList.push({ code, label, description, timestampMs });
    }
  }

  private buildResult(
    currentAngle: number | null,
    rawAngle: number | null,
    phase: MovementPhase,
    phaseProgress: number,
    holdElapsedSec: number,
    trackingQuality: TrackingQuality,
    feedback: AnalysisFeedback
  ): FrameAnalysisResult {
    return {
      exerciseId: this.exerciseId,
      timestampMs: this.lastValidTimestamp,
      currentAngle,
      rawAngle,
      phase,
      phaseProgress: Math.round(phaseProgress * 100) / 100,
      repCount: this.repCount,
      holdElapsedSec,
      isStartingPositionConfirmed:
        this.phase === 'STARTING_CONFIRMED' ||
        this.phase === 'CONCENTRIC' ||
        this.phase === 'INFLECTION_HOLD' ||
        this.phase === 'ECCENTRIC',
      trackingQuality,
      feedback,
      activeDeviations: [...this.activeDeviationsList],
      completedReps: [...this.completedRepsList],
      trackedSide: this.trackedSide,
    };
  }
}
