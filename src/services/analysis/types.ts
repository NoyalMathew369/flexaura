import { NormalizedLandmark } from '../../types/vision';

/**
 * Explicit movement phases for biomechanical rehabilitation tracking.
 */
export type MovementPhase =
  | 'IDLE'                 // Session inactive or waiting to begin
  | 'STARTING_CHECK'       // User in frame, verifying steady starting posture
  | 'STARTING_CONFIRMED'   // User confirmed in correct starting baseline position
  | 'CONCENTRIC'           // Active movement toward target inflection (e.g. raising arm, extending knee)
  | 'INFLECTION_HOLD'      // Isometric hold at or near peak target angle
  | 'ECCENTRIC'            // Controlled descent / return to starting baseline position
  | 'REP_COMPLETED';       // Repetition completed; stabilizing before next rep

/**
 * Detection quality based on actual MediaPipe confidence and tracking stability.
 */
export type TrackingQuality =
  | 'HIGH'         // Key landmarks confidence >= 0.75, stable geometry
  | 'MODERATE'     // Key landmarks confidence 0.50 - 0.75, minor noise
  | 'POOR'         // Key landmarks near minimum threshold or borderline visibility
  | 'UNRELIABLE';  // Key landmarks occluded, missing, or out of frame

/**
 * Clinically observable deviations detected during movement.
 */
export type DeviationCode =
  | 'TRUNK_LEAN'           // Contralateral or ipsilateral spinal tilt
  | 'SHOULDER_HIKE'        // Clavicular elevation / upper trapezius shrug
  | 'INCOMPLETE_ROM'       // Reversing direction before target angle is achieved
  | 'FAST_DESCENT'         // Eccentric return too rapid (< threshold)
  | 'POSTERIOR_SLUMP'      // Slumping backward during seated leg movement
  | 'INCOMPLETE_EXTENSION' // Knee lag / failing terminal extension
  | 'UNSTEADY_START'       // Commencing motion before stabilizing in starting posture
  | 'OCCLUDED_LANDMARKS'   // Key tracking vertices obscured
  | 'KNEE_VALGUS'          // Medial knee collapse
  | 'FORWARD_HEAD'         // Cervical protraction
  | 'LUMBAR_HYPERLORDOSIS' // Excessive lumbar hyperextension
  | 'ELBOW_DRIFT'          // Elbow drifting away from ribs during rotation
  | 'ASYMMETRIC_WEIGHT'    // Unequal weight distribution between feet
  | 'EXCESSIVE_FORWARD_LEAN'; // Excessive trunk forward tilt

export interface ObservableDeviation {
  code: DeviationCode;
  label: string;
  description: string;
  timestampMs: number;
}

/**
 * Actionable feedback cue presented to the patient or clinician.
 */
export interface AnalysisFeedback {
  category: 'POSITION' | 'PACING' | 'FORM' | 'RECOVERY' | 'SYSTEM';
  cue: string;
  explanation: string;
  severity: 'info' | 'guidance' | 'warning';
  timestampMs: number;
}

/**
 * Configurable movement settings per exercise, adjustable by physiotherapist.
 */
export interface ExerciseRuleConfig {
  exerciseId: string;
  exerciseName: string;
  baselineAngle: number;            // Resting starting angle (deg)
  targetInflectionAngle: number;    // Target peak inflection angle (deg)
  angleTolerance: number;           // Acceptable tolerance around target (deg)
  minRomThreshold: number;          // Minimum excursion delta from baseline to count as a rep (deg)
  targetHoldDurationSec: number;    // Desired isometric hold time at peak (seconds)
  minRepDurationSec: number;        // Minimum duration for valid rep to prevent spike artifacts (seconds)
  minEccentricDurationSec: number;  // Recommended controlled descent duration (seconds)
  maxRomAllowance: number;          // Sanity upper bound on joint angle (deg)
}

/**
 * Telemetry record for a single completed repetition.
 */
export interface CompletedRepData {
  repNumber: number;
  peakAngle: number;
  targetAngle: number;
  romAchieved: number;
  holdDurationSec: number;
  concentricDurationSec: number;
  eccentricDurationSec: number;
  totalDurationSec: number;
  deviationsNoted: DeviationCode[];
  isTargetReached: boolean;
  timestamp: string;
}

/**
 * Complete evaluation state returned for each video frame.
 */
export interface FrameAnalysisResult {
  exerciseId: string;
  timestampMs: number;
  currentAngle: number | null;
  rawAngle: number | null;
  phase: MovementPhase;
  phaseProgress: number;          // 0.0 to 1.0 progress toward current phase goal
  repCount: number;
  holdElapsedSec: number;
  isStartingPositionConfirmed: boolean;
  trackingQuality: TrackingQuality;
  feedback: AnalysisFeedback;
  activeDeviations: ObservableDeviation[];
  completedReps: CompletedRepData[];
  trackedSide: 'Left' | 'Right' | 'Both' | 'None';
}

/**
 * Common interface for exercise-specific rules analyzers.
 */
export interface ExerciseAnalyzer {
  readonly exerciseId: string;
  getConfig(): ExerciseRuleConfig;
  updateConfig(partial: Partial<ExerciseRuleConfig>): void;
  reset(): void;
  pause(): void;
  resume(): void;
  processFrame(
    landmarks: NormalizedLandmark[] | null,
    timestampMs: number
  ): FrameAnalysisResult;
}
