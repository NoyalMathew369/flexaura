import { NormalizedLandmark } from '../../types/vision';
import { applyEmaFilter } from '../biomechanicsService';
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
import { JointAngleResult } from '../../types/vision';

export type MovementDirection = 'INCREASING' | 'DECREASING';

export interface BaseAnalyzerOptions {
  config: ExerciseRuleConfig;
  direction?: MovementDirection;
  startingHoldDurationSec?: number;
  hysteresisDeltaDeg?: number;
  emaAlpha?: number;
}

/**
 * Reusable base class implementing the biomechanical state-machine,
 * noise filtering, repetition cycle verification, and telemetry logging.
 */
export abstract class BaseExerciseAnalyzer implements ExerciseAnalyzer {
  public readonly exerciseId: string;

  protected config: ExerciseRuleConfig;
  protected direction: MovementDirection;
  protected startingHoldDurationSec: number;
  protected hysteresisDeltaDeg: number;
  protected emaAlpha: number;

  protected phase: MovementPhase = 'STARTING_CHECK';
  protected repCount = 0;
  protected smoothedAngle: number | null = null;
  protected isPaused = false;

  // Phase timing markers
  protected startingPositionStartTime: number | null = null;
  protected repStartTime: number | null = null;
  protected concentricStartTime: number | null = null;
  protected holdStartTime: number | null = null;
  protected eccentricStartTime: number | null = null;
  protected repCompletedStartTime: number | null = null;

  protected peakInflectionInRep = 0;
  protected completedRepsList: CompletedRepData[] = [];
  protected activeDeviationsList: ObservableDeviation[] = [];
  protected trackedSide: 'Left' | 'Right' | 'Both' | 'None' = 'None';
  protected lastValidTimestamp: number = 0;

  constructor(options: BaseAnalyzerOptions) {
    this.exerciseId = options.config.exerciseId;
    this.config = { ...options.config };
    this.direction = options.direction ?? 'INCREASING';
    this.startingHoldDurationSec = options.startingHoldDurationSec ?? 0.4;
    this.hysteresisDeltaDeg = options.hysteresisDeltaDeg ?? 10;
    this.emaAlpha = options.emaAlpha ?? 0.4;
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
    this.peakInflectionInRep = this.direction === 'INCREASING' ? -999 : 999;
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

  /**
   * Abstract hook: computes joint angle and tracked side from landmarks.
   */
  protected abstract computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null;

  /**
   * Optional hook: inspects posture for exercise-specific clinical deviations.
   */
  protected checkDeviations(
    _landmarks: NormalizedLandmark[],
    _angle: number,
    _phase: MovementPhase,
    _activeSide: 'Left' | 'Right' | 'Both' | 'None',
    _timestampMs: number
  ): ObservableDeviation[] {
    return [];
  }

  /**
   * Generates actionable feedback cues based on current movement state.
   */
  protected getMovementFeedback(
    angle: number,
    phase: MovementPhase,
    _progress: number,
    timestampMs: number
  ): AnalysisFeedback {
    const { baselineAngle, targetInflectionAngle, targetHoldDurationSec } = this.config;

    // Prioritize actionable corrective feedback when movement deviations are active
    if (this.activeDeviationsList.length > 0 && phase !== 'IDLE' && phase !== 'STARTING_CHECK' && phase !== 'REP_COMPLETED') {
      const latestDev = this.activeDeviationsList[this.activeDeviationsList.length - 1];
      return {
        category: 'FORM',
        cue: latestDev.description || latestDev.label,
        explanation: latestDev.label,
        severity: 'warning',
        timestampMs,
      };
    }

    switch (phase) {
      case 'IDLE':
      case 'STARTING_CHECK':
        return {
          category: 'POSITION',
          cue: 'Adopt starting posture',
          explanation: `Align to baseline position (~${baselineAngle}°).`,
          severity: 'info',
          timestampMs,
        };
      case 'STARTING_CONFIRMED':
        return {
          category: 'POSITION',
          cue: 'Ready — Begin movement',
          explanation: `Move toward target inflection (${targetInflectionAngle}°).`,
          severity: 'info',
          timestampMs,
        };
      case 'CONCENTRIC':
        return {
          category: 'PACING',
          cue: 'Smooth active movement',
          explanation: `Approaching target (${Math.round(angle)}° / ${targetInflectionAngle}°).`,
          severity: 'info',
          timestampMs,
        };
      case 'INFLECTION_HOLD':
        return {
          category: 'PACING',
          cue: targetHoldDurationSec > 0 ? 'Hold at peak position' : 'Target reached',
          explanation: `Maintain stability near ${Math.round(angle)}°.`,
          severity: 'info',
          timestampMs,
        };
      case 'ECCENTRIC':
        return {
          category: 'PACING',
          cue: 'Controlled return',
          explanation: `Lower smoothly back toward starting baseline (~${baselineAngle}°).`,
          severity: 'info',
          timestampMs,
        };
      case 'REP_COMPLETED':
        return {
          category: 'RECOVERY',
          cue: 'Repetition completed',
          explanation: 'Pause briefly at baseline before initiating next rep.',
          severity: 'info',
          timestampMs,
        };
    }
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

    // 1. Missing or out-of-frame landmarks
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

    // 2. Compute Joint Angle
    const angleRes = this.computeJointAngle(landmarks, this.smoothedAngle);
    if (!angleRes || !angleRes.isReliable) {
      return this.buildResult(
        null,
        null,
        'STARTING_CHECK',
        0,
        0,
        'UNRELIABLE',
        {
          category: 'POSITION',
          cue: 'Key landmarks occluded',
          explanation: 'Ensure required limb and joint landmarks are clearly visible to camera.',
          severity: 'warning',
          timestampMs,
        }
      );
    }

    this.trackedSide = angleRes.side;
    const rawAngle = angleRes.rawAngleDegrees;

    // Temporal Smoothing (EMA)
    const smoothed =
      this.smoothedAngle !== null
        ? applyEmaFilter(rawAngle, this.smoothedAngle, this.emaAlpha)
        : rawAngle;
    this.smoothedAngle = Math.round(smoothed * 10) / 10;
    const angle = this.smoothedAngle;

    // Determine Tracking Quality
    let trackingQuality: TrackingQuality = 'HIGH';
    if (angleRes.confidence < 0.6) {
      trackingQuality = 'POOR';
    } else if (angleRes.confidence < 0.75) {
      trackingQuality = 'MODERATE';
    }

    // 3. Check Observable Deviations
    const detectedDeviations = this.checkDeviations(
      landmarks,
      angle,
      this.phase,
      this.trackedSide,
      timestampMs
    );
    for (const dev of detectedDeviations) {
      if (!this.activeDeviationsList.some((d) => d.code === dev.code)) {
        this.activeDeviationsList.push(dev);
      }
    }

    // 4. Finite State Machine Evaluation
    const {
      baselineAngle,
      targetInflectionAngle,
      angleTolerance,
      minRomThreshold,
      targetHoldDurationSec,
      minRepDurationSec,
      minEccentricDurationSec,
    } = this.config;

    const isIncreasing = this.direction === 'INCREASING';
    const isAtBaseline = Math.abs(angle - baselineAngle) <= angleTolerance + 5;
    const isAtPeak = isIncreasing
      ? angle >= targetInflectionAngle - angleTolerance
      : angle <= targetInflectionAngle + angleTolerance;

    let phaseProgress = 0;
    let holdElapsedSec = 0;

    switch (this.phase) {
      case 'IDLE':
      case 'STARTING_CHECK': {
        if (isAtBaseline) {
          if (this.startingPositionStartTime === null) {
            this.startingPositionStartTime = timestampMs;
          }
          const holdTime = (timestampMs - this.startingPositionStartTime) / 1000;
          phaseProgress = Math.min(1, holdTime / this.startingHoldDurationSec);

          if (holdTime >= this.startingHoldDurationSec) {
            this.phase = 'STARTING_CONFIRMED';
          }
        } else {
          this.startingPositionStartTime = null;
          phaseProgress = 0;
        }
        break;
      }

      case 'STARTING_CONFIRMED': {
        const isInitiated = isIncreasing
          ? angle > baselineAngle + this.hysteresisDeltaDeg
          : angle < baselineAngle - this.hysteresisDeltaDeg;

        if (isInitiated) {
          this.phase = 'CONCENTRIC';
          this.concentricStartTime = timestampMs;
          this.repStartTime = timestampMs;
          this.peakInflectionInRep = angle;
          this.activeDeviationsList = [];
        }
        break;
      }

      case 'CONCENTRIC': {
        if (isIncreasing) {
          if (angle > this.peakInflectionInRep) this.peakInflectionInRep = angle;
        } else {
          if (angle < this.peakInflectionInRep) this.peakInflectionInRep = angle;
        }

        const romSpan = Math.abs(targetInflectionAngle - baselineAngle);
        const currentSpan = Math.abs(angle - baselineAngle);
        phaseProgress = Math.min(1, Math.max(0, currentSpan / Math.max(1, romSpan)));

        if (isAtPeak) {
          this.phase = 'INFLECTION_HOLD';
          this.holdStartTime = timestampMs;
        } else {
          // Reversal check before target
          const reversalDelta = isIncreasing
            ? this.peakInflectionInRep - angle
            : angle - this.peakInflectionInRep;
          const romAchievedSoFar = Math.abs(this.peakInflectionInRep - baselineAngle);

          if (reversalDelta > 10 && romAchievedSoFar >= minRomThreshold) {
            this.recordDeviation(
              'INCOMPLETE_ROM',
              'Incomplete Range of Motion',
              'Movement reversed before reaching target inflection.',
              timestampMs
            );
            this.phase = 'ECCENTRIC';
            this.eccentricStartTime = timestampMs;
          }
        }
        break;
      }

      case 'INFLECTION_HOLD': {
        if (this.holdStartTime === null) this.holdStartTime = timestampMs;
        holdElapsedSec = (timestampMs - this.holdStartTime) / 1000;
        phaseProgress = targetHoldDurationSec > 0
          ? Math.min(1, holdElapsedSec / targetHoldDurationSec)
          : 1;

        if (isIncreasing) {
          if (angle > this.peakInflectionInRep) this.peakInflectionInRep = angle;
        } else {
          if (angle < this.peakInflectionInRep) this.peakInflectionInRep = angle;
        }

        const holdSatisfied = targetHoldDurationSec <= 0 || holdElapsedSec >= targetHoldDurationSec;
        const beganEccentricReturn = isIncreasing
          ? angle < targetInflectionAngle - angleTolerance - 5
          : angle > targetInflectionAngle + angleTolerance + 5;

        if (holdSatisfied || beganEccentricReturn) {
          this.phase = 'ECCENTRIC';
          this.eccentricStartTime = timestampMs;
        }
        break;
      }

      case 'ECCENTRIC': {
        const romSpan = Math.abs(targetInflectionAngle - baselineAngle);
        const remainingSpan = Math.abs(angle - baselineAngle);
        phaseProgress = Math.min(1, Math.max(0, 1 - remainingSpan / Math.max(1, romSpan)));

        if (isAtBaseline) {
          const eccentricDuration = this.eccentricStartTime !== null
            ? (timestampMs - this.eccentricStartTime) / 1000
            : 1.5;
          const repDuration = this.repStartTime !== null
            ? (timestampMs - this.repStartTime) / 1000
            : 2.0;

          if (eccentricDuration < minEccentricDurationSec) {
            this.recordDeviation(
              'FAST_DESCENT',
              'Fast Return',
              'Descent was too rapid. Lower slowly under full control.',
              timestampMs
            );
          }

          const romAchieved = Math.abs(this.peakInflectionInRep - baselineAngle);
          const isTargetReached = isIncreasing
            ? this.peakInflectionInRep >= targetInflectionAngle - angleTolerance
            : this.peakInflectionInRep <= targetInflectionAngle + angleTolerance;

          // Commit valid repetition if duration and minimum ROM requirements met
          if (repDuration >= minRepDurationSec && romAchieved >= minRomThreshold) {
            this.repCount += 1;
            const concentricDuration = this.concentricStartTime && this.holdStartTime
              ? (this.holdStartTime - this.concentricStartTime) / 1000
              : 1.5;

            const repData: CompletedRepData = {
              repNumber: this.repCount,
              peakAngle: Math.round(this.peakInflectionInRep * 10) / 10,
              targetAngle: targetInflectionAngle,
              romAchieved: Math.round(romAchieved * 10) / 10,
              holdDurationSec: Math.round(holdElapsedSec * 10) / 10,
              concentricDurationSec: Math.round(concentricDuration * 10) / 10,
              eccentricDurationSec: Math.round(eccentricDuration * 10) / 10,
              totalDurationSec: Math.round(repDuration * 10) / 10,
              deviationsNoted: this.activeDeviationsList.map((d) => d.code),
              isTargetReached,
              timestamp: new Date().toISOString(),
            };
            this.completedRepsList.push(repData);
          }

          this.phase = 'REP_COMPLETED';
          this.repCompletedStartTime = timestampMs;
        }
        break;
      }

      case 'REP_COMPLETED': {
        const pauseTime = this.repCompletedStartTime !== null
          ? (timestampMs - this.repCompletedStartTime) / 1000
          : 0.5;
        if (pauseTime >= 0.4) {
          this.phase = 'STARTING_CONFIRMED';
          this.startingPositionStartTime = timestampMs;
          this.peakInflectionInRep = isIncreasing ? -999 : 999;
          this.activeDeviationsList = [];
        }
        break;
      }
    }

    const feedback = this.getMovementFeedback(angle, this.phase, phaseProgress, timestampMs);

    return this.buildResult(
      angle,
      rawAngle,
      this.phase,
      phaseProgress,
      holdElapsedSec,
      trackingQuality,
      feedback
    );
  }

  protected recordDeviation(code: DeviationCode, label: string, description: string, timestampMs: number): void {
    if (!this.activeDeviationsList.some((d) => d.code === code)) {
      this.activeDeviationsList.push({ code, label, description, timestampMs });
    }
  }

  protected buildResult(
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
      phaseProgress,
      repCount: this.repCount,
      holdElapsedSec,
      isStartingPositionConfirmed:
        phase !== 'IDLE' && phase !== 'STARTING_CHECK',
      trackingQuality,
      feedback,
      activeDeviations: [...this.activeDeviationsList],
      completedReps: [...this.completedRepsList],
      trackedSide: this.trackedSide,
    };
  }
}
