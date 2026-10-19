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

export const DEFAULT_SHOULDER_ABDUCTION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'shoulder-abduction',
  exerciseName: 'Shoulder Abduction (Scaption)',
  baselineAngle: 15,            // Resting angle by side
  targetInflectionAngle: 90,    // Target shoulder elevation height
  angleTolerance: 10,           // ±10° around targets
  minRomThreshold: 35,          // Minimum excursion delta from baseline to qualify as a rep
  targetHoldDurationSec: 1.0,   // Isometric hold at peak
  minRepDurationSec: 1.5,       // Minimum duration for valid rep to prevent spike artifacts
  minEccentricDurationSec: 1.0, // Descent duration minimum for controlled eccentric phase
  maxRomAllowance: 180,         // Ceiling
};

export class ShoulderAbductionAnalyzer implements ExerciseAnalyzer {
  public readonly exerciseId = 'shoulder-abduction';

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
    this.config = { ...DEFAULT_SHOULDER_ABDUCTION_CONFIG, ...customConfig };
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
          explanation: 'Click Resume to continue real-time tracking.',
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
          explanation: 'No body landmarks detected in frame. Please stand in front of the camera.',
          severity: 'warning',
          timestampMs,
        }
      );
    }

    const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
    const lElbow = landmarks[POSE_LANDMARKS.LEFT_ELBOW];
    const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];

    const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
    const rElbow = landmarks[POSE_LANDMARKS.RIGHT_ELBOW];
    const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];

    const leftValid =
      isLandmarkReliable(lShoulder) &&
      isLandmarkReliable(lElbow) &&
      isLandmarkReliable(lHip);

    const rightValid =
      isLandmarkReliable(rShoulder) &&
      isLandmarkReliable(rElbow) &&
      isLandmarkReliable(rHip);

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
          explanation: 'Your shoulder landmarks are not clearly visible. Adjust your position.',
          severity: 'warning',
          timestampMs,
        }
      );
    }

    // 2. Select Active Side by greater elevation or singular valid side
    let activeSide: 'Left' | 'Right' = 'Left';
    let vertex = lShoulder;
    let proximal = lHip;
    let distal = lElbow;

    if (leftValid && rightValid) {
      const leftRaw = calculate2DAngle(lHip, lShoulder, lElbow);
      const rightRaw = calculate2DAngle(rHip, rShoulder, rElbow);

      if (rightRaw > leftRaw + 5) {
        activeSide = 'Right';
        vertex = rShoulder;
        proximal = rHip;
        distal = rElbow;
      } else {
        activeSide = 'Left';
        vertex = lShoulder;
        proximal = lHip;
        distal = lElbow;
      }
    } else if (rightValid) {
      activeSide = 'Right';
      vertex = rShoulder;
      proximal = rHip;
      distal = rElbow;
    }

    this.trackedSide = activeSide;

    // 3. Raw and Smoothed Angle
    const rawAngle = calculate2DAngle(proximal, vertex, distal);
    const smoothed =
      this.smoothedAngle !== null
        ? applyEmaFilter(rawAngle, this.smoothedAngle, 0.4)
        : rawAngle;
    this.smoothedAngle = Math.round(smoothed * 10) / 10;

    // 4. Determine Tracking Quality Indicator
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
    // (a) Trunk Lateral Lean: Check angle between vertical and mid-hip to mid-shoulder vector
    const midHipX = (lHip.x + rHip.x) / 2;
    const midHipY = (lHip.y + rHip.y) / 2;
    const midShoulderX = (lShoulder.x + rShoulder.x) / 2;
    const midShoulderY = (lShoulder.y + rShoulder.y) / 2;
    const spineDeltaX = midShoulderX - midHipX;
    const spineDeltaY = midHipY - midShoulderY; // positive upwards
    const trunkTiltDeg = Math.abs((Math.atan2(spineDeltaX, spineDeltaY) * 180) / Math.PI);

    const hasTrunkLean = trunkTiltDeg > 11;
    if (hasTrunkLean && (this.phase === 'CONCENTRIC' || this.phase === 'INFLECTION_HOLD' || this.smoothedAngle > this.config.baselineAngle + 12)) {
      this.recordDeviation('TRUNK_LEAN', 'Contralateral Trunk Lean', 'Torso is tilting sideways away from arm.', timestampMs);
    }

    // (b) Shoulder Shrug / Hiking: Check if elevating shoulder is raised abnormally above opposite
    const shoulderHeightDiff =
      activeSide === 'Left' ? rShoulder.y - lShoulder.y : lShoulder.y - rShoulder.y;
    const hasShoulderHike = shoulderHeightDiff > 0.055 && this.smoothedAngle < 65;
    if (hasShoulderHike && (this.phase === 'CONCENTRIC' || this.phase === 'INFLECTION_HOLD' || this.smoothedAngle > this.config.baselineAngle + 12)) {
      this.recordDeviation('SHOULDER_HIKE', 'Shoulder Hike', 'Upper trapezius shrugging upward toward ear.', timestampMs);
    }

    // 6. Finite State Machine for Movement Phases & Rep Counting
    let feedback: AnalysisFeedback = {
      category: 'FORM',
      cue: 'Stand in starting position',
      explanation: 'Arms relaxed at sides with thumbs pointing forward.',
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
    const isAtBaseline = Math.abs(angle - baselineAngle) <= angleTolerance + 5;
    const isAtPeak = angle >= targetInflectionAngle - angleTolerance;

    switch (this.phase) {
      case 'IDLE':
      case 'STARTING_CHECK': {
        if (isAtBaseline && !hasTrunkLean) {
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
              explanation: 'Ready. Begin elevating your arm smoothly in the scapular plane.',
              severity: 'info',
              timestampMs,
            };
          } else {
            feedback = {
              category: 'POSITION',
              cue: 'Holding starting position...',
              explanation: 'Hold still for a moment to confirm resting baseline.',
              severity: 'info',
              timestampMs,
            };
          }
        } else {
          this.startingPositionStartTime = null;
          phaseProgress = 0;
          feedback = {
            category: 'POSITION',
            cue: 'Lower arm to side',
            explanation: `Bring your arm down to baseline (~${baselineAngle}°) to begin.`,
            severity: 'guidance',
            timestampMs,
          };
        }
        break;
      }

      case 'STARTING_CONFIRMED': {
        // Hysteresis initiation threshold: baseline + 12°
        if (angle > baselineAngle + 12) {
          this.phase = 'CONCENTRIC';
          this.concentricStartTime = timestampMs;
          this.repStartTime = timestampMs;
          this.peakAngleInRep = angle;
          this.activeDeviationsList = [];
          feedback = {
            category: 'PACING',
            cue: 'Elevate arm smoothly',
            explanation: `Raising toward target (${targetInflectionAngle}°).`,
            severity: 'info',
            timestampMs,
          };
        } else {
          feedback = {
            category: 'POSITION',
            cue: 'Ready — Begin movement',
            explanation: `Elevate arm in the scapular plane toward ${targetInflectionAngle}°.`,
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

        // Progress toward target
        const romSpan = targetInflectionAngle - baselineAngle;
        phaseProgress = Math.min(1, Math.max(0, (angle - baselineAngle) / romSpan));

        // Check if peak inflection reached
        if (isAtPeak) {
          this.phase = 'INFLECTION_HOLD';
          this.holdStartTime = timestampMs;
          feedback = {
            category: 'PACING',
            cue: targetHoldDurationSec > 0 ? 'Hold at peak position' : 'Target reached',
            explanation: `Maintain arm elevation at ~${Math.round(angle)}°.`,
            severity: 'info',
            timestampMs,
          };
        }
        // Incomplete elevation reversal check: angle drops > 10° from peak before reaching target
        else if (this.peakAngleInRep - angle > 10 && this.peakAngleInRep >= baselineAngle + minRomThreshold) {
          this.recordDeviation('INCOMPLETE_ROM', 'Incomplete Range of Motion', 'Movement reversed before target angle was achieved.', timestampMs);
          this.phase = 'ECCENTRIC';
          this.eccentricStartTime = timestampMs;
          feedback = {
            category: 'FORM',
            cue: 'Move slightly farther upward',
            explanation: `Target is ${targetInflectionAngle}°, but peak reached was ${Math.round(this.peakAngleInRep)}°.`,
            severity: 'guidance',
            timestampMs,
          };
        } else {
          // Normal raising feedback
          if (hasTrunkLean) {
            feedback = {
              category: 'FORM',
              cue: 'Keep torso upright',
              explanation: 'Avoid leaning sideways away from your arm.',
              severity: 'warning',
              timestampMs,
            };
          } else if (hasShoulderHike) {
            feedback = {
              category: 'FORM',
              cue: 'Relax your shoulders down',
              explanation: 'Avoid shrugging your shoulder blade toward your ear.',
              severity: 'warning',
              timestampMs,
            };
          } else {
            feedback = {
              category: 'PACING',
              cue: 'Raising arm upward...',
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

        // If hold duration completed OR user begins descent
        if (holdDuration >= targetHoldDurationSec || angle < targetInflectionAngle - angleTolerance - 8) {
          this.phase = 'ECCENTRIC';
          this.eccentricStartTime = timestampMs;
          feedback = {
            category: 'PACING',
            cue: 'Return slowly to starting position',
            explanation: 'Lower your arm with complete control; resist gravity.',
            severity: 'info',
            timestampMs,
          };
        } else {
          feedback = {
            category: 'PACING',
            cue: `Holding peak (${holdElapsedSec.toFixed(1)}s / ${targetHoldDurationSec}s)`,
            explanation: 'Maintain steady posture without shrugging collarbone.',
            severity: 'info',
            timestampMs,
          };
        }
        break;
      }

      case 'ECCENTRIC': {
        const descentProgress = Math.max(0, (angle - baselineAngle) / (targetInflectionAngle - baselineAngle));
        phaseProgress = 1 - Math.min(1, descentProgress);

        // Check if returned to baseline resting position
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
            this.recordDeviation('FAST_DESCENT', 'Fast Descent', 'Arm lowered too quickly without controlled deceleration.', timestampMs);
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
              explanation: `Peak: ${Math.round(this.peakAngleInRep)}°. Reset at starting position.`,
              severity: 'info',
              timestampMs,
            };
          } else {
            // Did not meet minimum criteria; reset to starting check without incrementing rep
            this.phase = 'STARTING_CHECK';
            feedback = {
              category: 'GUIDANCE' as any,
              cue: 'Movement incomplete',
              explanation: `Ensure full excursion above ${baselineAngle + minRomThreshold}° and controlled pace.`,
              severity: 'guidance',
              timestampMs,
            };
          }
        } else {
          feedback = {
            category: 'PACING',
            cue: 'Return slowly to starting position',
            explanation: `Lower arm smoothly toward ${baselineAngle}°. Current: ${Math.round(angle)}°.`,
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
              explanation: 'Begin elevating your arm when ready.',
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
            explanation: `Lower arm to resting side (~${baselineAngle}°).`,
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
