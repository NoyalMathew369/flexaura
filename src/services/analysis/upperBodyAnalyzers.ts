import { NormalizedLandmark, JointAngleResult, POSE_LANDMARKS } from '../../types/vision';
import { BaseExerciseAnalyzer } from './baseExerciseAnalyzer';
import { ExerciseRuleConfig, ObservableDeviation, MovementPhase } from './types';
import {
  calculateShoulderFlexionAngle,
  calculateShoulderExtensionAngle,
  calculateElbowFlexionAngle,
  calculateCrossBodyShoulderAngle,
  isLandmarkReliable,
} from '../poseGeometry';
import { calculate2DAngle } from '../biomechanicsService';

// ============================================================================
// 1. SHOULDER FORWARD FLEXION
// ============================================================================
export const DEFAULT_SHOULDER_FLEXION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'shoulder-flexion',
  exerciseName: 'Shoulder Forward Flexion',
  baselineAngle: 15,
  targetInflectionAngle: 90,
  angleTolerance: 10,
  minRomThreshold: 35,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 180,
};

export class ShoulderFlexionAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_SHOULDER_FLEXION_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 12,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateShoulderFlexionAngle(landmarks, previousSmoothedAngle ?? undefined);
  }

  protected override checkDeviations(
    landmarks: NormalizedLandmark[],
    _angle: number,
    phase: MovementPhase,
    activeSide: 'Left' | 'Right' | 'Both' | 'None',
    timestampMs: number
  ): ObservableDeviation[] {
    const devs: ObservableDeviation[] = [];
    if (phase !== 'CONCENTRIC' && phase !== 'INFLECTION_HOLD') return devs;

    const shoulderIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_SHOULDER : POSE_LANDMARKS.LEFT_SHOULDER;
    const hipIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_HIP : POSE_LANDMARKS.LEFT_HIP;
    const kneeIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_KNEE : POSE_LANDMARKS.LEFT_KNEE;

    // Check for excessive lumbar arch / trunk backward lean in sagittal view
    const shoulder = landmarks[shoulderIdx];
    const hip = landmarks[hipIdx];
    const knee = landmarks[kneeIdx];
    if (isLandmarkReliable(shoulder) && isLandmarkReliable(hip) && isLandmarkReliable(knee)) {
      const torsoAngle = calculate2DAngle(shoulder, hip, knee);
      if (torsoAngle < 165) {
        devs.push({
          code: 'LUMBAR_HYPERLORDOSIS',
          label: 'Lower Back Arching',
          description: 'Spine is arching backward to compensate for shoulder elevation.',
          timestampMs,
        });
      }
    }
    return devs;
  }
}

// ============================================================================
// 2. SHOULDER EXTENSION
// ============================================================================
export const DEFAULT_SHOULDER_EXTENSION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'shoulder-extension',
  exerciseName: 'Shoulder Extension',
  baselineAngle: 10,
  targetInflectionAngle: 45,
  angleTolerance: 8,
  minRomThreshold: 20,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 90,
};

export class ShoulderExtensionAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_SHOULDER_EXTENSION_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 8,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateShoulderExtensionAngle(landmarks, previousSmoothedAngle ?? undefined);
  }
}

// ============================================================================
// 3. ELBOW FLEXION AND EXTENSION
// ============================================================================
export const DEFAULT_ELBOW_FLEXION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'elbow-flexion-extension',
  exerciseName: 'Elbow Flexion and Extension',
  baselineAngle: 165, // Extended arm
  targetInflectionAngle: 60, // Flexed bicep position
  angleTolerance: 10,
  minRomThreshold: 45,
  targetHoldDurationSec: 0.5,
  minRepDurationSec: 1.2,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 180,
};

export class ElbowFlexionExtensionAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_ELBOW_FLEXION_CONFIG, ...customConfig },
      direction: 'DECREASING', // Angle decreases as elbow flexes
      hysteresisDeltaDeg: 12,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateElbowFlexionAngle(landmarks, previousSmoothedAngle ?? undefined);
  }

  protected override checkDeviations(
    landmarks: NormalizedLandmark[],
    _angle: number,
    phase: MovementPhase,
    activeSide: 'Left' | 'Right' | 'Both' | 'None',
    timestampMs: number
  ): ObservableDeviation[] {
    const devs: ObservableDeviation[] = [];
    if (phase !== 'CONCENTRIC' && phase !== 'INFLECTION_HOLD') return devs;

    const shoulderIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_SHOULDER : POSE_LANDMARKS.LEFT_SHOULDER;
    const elbowIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_ELBOW : POSE_LANDMARKS.LEFT_ELBOW;
    const hipIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_HIP : POSE_LANDMARKS.LEFT_HIP;

    const shoulder = landmarks[shoulderIdx];
    const elbow = landmarks[elbowIdx];
    const hip = landmarks[hipIdx];

    if (isLandmarkReliable(shoulder) && isLandmarkReliable(elbow) && isLandmarkReliable(hip)) {
      // Check if elbow drifts anteriorly or swings away from the torso
      const armTrunkAngle = calculate2DAngle(hip, shoulder, elbow);
      if (armTrunkAngle > 35) {
        devs.push({
          code: 'ELBOW_DRIFT',
          label: 'Elbow Drifting Forward',
          description: 'Keep your upper arm pinned close to your side during curls.',
          timestampMs,
        });
      }
    }
    return devs;
  }
}

// ============================================================================
// 4. CROSS-BODY SHOULDER MOVEMENT (Horizontal Adduction)
// ============================================================================
export const DEFAULT_CROSS_BODY_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'cross-body-shoulder',
  exerciseName: 'Cross-Body Shoulder Adduction',
  baselineAngle: 85,
  targetInflectionAngle: 35,
  angleTolerance: 10,
  minRomThreshold: 25,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 120,
};

export class CrossBodyShoulderAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_CROSS_BODY_CONFIG, ...customConfig },
      direction: 'DECREASING',
      hysteresisDeltaDeg: 10,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateCrossBodyShoulderAngle(landmarks, previousSmoothedAngle ?? undefined);
  }
}

// ============================================================================
// 5. WALL SLIDES
// ============================================================================
export const DEFAULT_WALL_SLIDES_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'wall-slides',
  exerciseName: 'Wall Slides',
  baselineAngle: 85,
  targetInflectionAngle: 145,
  angleTolerance: 12,
  minRomThreshold: 30,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 180,
};

export class WallSlidesAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_WALL_SLIDES_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 10,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    _previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    // Wall slide tracks shoulder/elbow abduction elevation upward into 'Y'
    const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
    const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
    const lElbow = landmarks[POSE_LANDMARKS.LEFT_ELBOW];
    const rElbow = landmarks[POSE_LANDMARKS.RIGHT_ELBOW];
    const lWrist = landmarks[POSE_LANDMARKS.LEFT_WRIST];
    const rWrist = landmarks[POSE_LANDMARKS.RIGHT_WRIST];

    if (!isLandmarkReliable(lShoulder) || !isLandmarkReliable(rShoulder)) return null;

    // Measure angle between shoulder line and arm upward reach
    const leftAngle = isLandmarkReliable(lElbow) && isLandmarkReliable(lWrist)
      ? calculate2DAngle(rShoulder, lShoulder, lWrist)
      : null;
    const rightAngle = isLandmarkReliable(rElbow) && isLandmarkReliable(rWrist)
      ? calculate2DAngle(lShoulder, rShoulder, rWrist)
      : null;

    if (leftAngle === null && rightAngle === null) return null;

    const angle = leftAngle !== null && rightAngle !== null
      ? (leftAngle + rightAngle) / 2
      : (leftAngle ?? rightAngle ?? 90);

    return {
      exerciseId: 'wall-slides',
      jointName: 'Scapulothoracic (Wall Slide)',
      side: 'Both',
      angleDegrees: Math.round(angle * 10) / 10,
      rawAngleDegrees: Math.round(angle * 10) / 10,
      confidence: 0.85,
      isReliable: true,
    };
  }
}

// ============================================================================
// 6. EXPERIMENTAL: SHOULDER ROTATION (External & Internal)
// ============================================================================
export const DEFAULT_SHOULDER_ROTATION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'shoulder-external-rotation',
  exerciseName: 'Shoulder External Rotation',
  baselineAngle: 15,
  targetInflectionAngle: 65,
  angleTolerance: 10,
  minRomThreshold: 20,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 90,
};

export class ShoulderExternalRotationAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_SHOULDER_ROTATION_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 8,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    _previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    // Experimental 2D projection: elbow at 90°, forearm sweeps laterally
    const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
    const lElbow = landmarks[POSE_LANDMARKS.LEFT_ELBOW];
    const lWrist = landmarks[POSE_LANDMARKS.LEFT_WRIST];
    const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
    const rElbow = landmarks[POSE_LANDMARKS.RIGHT_ELBOW];
    const rWrist = landmarks[POSE_LANDMARKS.RIGHT_WRIST];

    const leftValid = isLandmarkReliable(lElbow) && isLandmarkReliable(lWrist);
    const rightValid = isLandmarkReliable(rElbow) && isLandmarkReliable(rWrist);
    if (!leftValid && !rightValid) return null;

    let side: 'Left' | 'Right' = 'Left';
    let elbow = lElbow;
    let wrist = lWrist;
    let shoulder = lShoulder;

    if (rightValid && (!leftValid || Math.abs(rWrist.x - rElbow.x) > Math.abs(lWrist.x - lElbow.x))) {
      side = 'Right';
      elbow = rElbow;
      wrist = rWrist;
      shoulder = rShoulder;
    }

    // Horizontal forearm delta relative to elbow
    const forearmSpanX = Math.abs(wrist.x - elbow.x);
    const upperArmLength = Math.hypot(elbow.x - shoulder.x, elbow.y - shoulder.y);
    const ratio = Math.min(1, forearmSpanX / Math.max(0.01, upperArmLength));
    const estimatedAngle = (Math.asin(ratio) * 180) / Math.PI;

    return {
      exerciseId: 'shoulder-external-rotation',
      jointName: 'Glenohumeral (External Rotation - Experimental)',
      side,
      angleDegrees: Math.round(estimatedAngle * 10) / 10,
      rawAngleDegrees: Math.round(estimatedAngle * 10) / 10,
      confidence: 0.65,
      isReliable: true,
    };
  }
}

export class ShoulderInternalRotationAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: {
        ...DEFAULT_SHOULDER_ROTATION_CONFIG,
        exerciseId: 'shoulder-internal-rotation',
        exerciseName: 'Shoulder Internal Rotation',
        ...customConfig,
      },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 8,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    _previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    // Similar to external rotation, measuring inward medial excursion toward belly
    const lElbow = landmarks[POSE_LANDMARKS.LEFT_ELBOW];
    const lWrist = landmarks[POSE_LANDMARKS.LEFT_WRIST];
    if (!isLandmarkReliable(lElbow) || !isLandmarkReliable(lWrist)) return null;

    const deltaX = Math.abs(lWrist.x - lElbow.x) * 100;
    return {
      exerciseId: 'shoulder-internal-rotation',
      jointName: 'Glenohumeral (Internal Rotation - Experimental)',
      side: 'Left',
      angleDegrees: Math.round(deltaX * 10) / 10,
      rawAngleDegrees: Math.round(deltaX * 10) / 10,
      confidence: 0.65,
      isReliable: true,
    };
  }
}
