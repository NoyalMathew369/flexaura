import { NormalizedLandmark, JointAngleResult, POSE_LANDMARKS } from '../../types/vision';
import { BaseExerciseAnalyzer } from './baseExerciseAnalyzer';
import { ExerciseRuleConfig, ObservableDeviation, MovementPhase } from './types';
import {
  calculateNeckLateralFlexionAngle,
  calculateMarchingAngle,
  isLandmarkReliable,
} from '../poseGeometry';
import { calculate2DAngle } from '../biomechanicsService';

// ============================================================================
// 1. NECK LATERAL FLEXION (Ear to Shoulder Tilt)
// ============================================================================
export const DEFAULT_NECK_LATERAL_FLEXION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'neck-lateral-flexion',
  exerciseName: 'Neck Lateral Flexion',
  baselineAngle: 0,
  targetInflectionAngle: 28,
  angleTolerance: 5,
  minRomThreshold: 12,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 50,
};

export class NeckLateralFlexionAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_NECK_LATERAL_FLEXION_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 6,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateNeckLateralFlexionAngle(landmarks, previousSmoothedAngle ?? undefined);
  }

  protected override checkDeviations(
    landmarks: NormalizedLandmark[],
    _angle: number,
    phase: MovementPhase,
    _activeSide: 'Left' | 'Right' | 'Both' | 'None',
    timestampMs: number
  ): ObservableDeviation[] {
    const devs: ObservableDeviation[] = [];
    if (phase !== 'CONCENTRIC' && phase !== 'INFLECTION_HOLD') return devs;

    const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
    const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];

    if (isLandmarkReliable(lShoulder) && isLandmarkReliable(rShoulder)) {
      // Check if shoulder is hiking upward toward tilting ear
      const shoulderDiff = Math.abs(lShoulder.y - rShoulder.y);
      if (shoulderDiff > 0.05) {
        devs.push({
          code: 'SHOULDER_HIKE',
          label: 'Shoulder Shrugging Upward',
          description: 'Keep both shoulders relaxed down; tilt only your neck.',
          timestampMs,
        });
      }
    }
    return devs;
  }
}

// ============================================================================
// 2. GENTLE NECK ROTATION (Experimental Head Turn)
// ============================================================================
export const DEFAULT_GENTLE_NECK_ROTATION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'gentle-neck-rotation',
  exerciseName: 'Gentle Neck Rotation',
  baselineAngle: 0,
  targetInflectionAngle: 45,
  angleTolerance: 8,
  minRomThreshold: 15,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 80,
};

export class GentleNeckRotationAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_GENTLE_NECK_ROTATION_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 8,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    _previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    const nose = landmarks[POSE_LANDMARKS.NOSE];
    const lEar = landmarks[POSE_LANDMARKS.LEFT_EAR];
    const rEar = landmarks[POSE_LANDMARKS.RIGHT_EAR];

    if (!isLandmarkReliable(nose) || (!isLandmarkReliable(lEar) && !isLandmarkReliable(rEar))) return null;

    // Transverse head turn: horizontal shift of nose relative to ears
    let rotDeg = 0;
    let activeSide: 'Left' | 'Right' = 'Left';

    if (isLandmarkReliable(lEar) && isLandmarkReliable(rEar)) {
      const midEarX = (lEar.x + rEar.x) / 2;
      const headWidth = Math.abs(rEar.x - lEar.x);
      const ratio = Math.min(1, Math.abs(nose.x - midEarX) / Math.max(0.01, headWidth / 2));
      rotDeg = ratio * 70;
      activeSide = nose.x < midEarX ? 'Right' : 'Left';
    } else if (isLandmarkReliable(lEar)) {
      // Right turn occludes right ear
      rotDeg = 45;
      activeSide = 'Right';
    } else {
      rotDeg = 45;
      activeSide = 'Left';
    }

    return {
      exerciseId: 'gentle-neck-rotation',
      jointName: 'Atlantoaxial (Cervical Rotation - Experimental)',
      side: activeSide,
      angleDegrees: Math.round(rotDeg * 10) / 10,
      rawAngleDegrees: Math.round(rotDeg * 10) / 10,
      confidence: 0.65,
      isReliable: true,
    };
  }
}

// ============================================================================
// 3. SEATED TRUNK ROTATION
// ============================================================================
export const DEFAULT_TRUNK_ROTATION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'seated-trunk-rotation',
  exerciseName: 'Seated Trunk Rotation',
  baselineAngle: 0,
  targetInflectionAngle: 35,
  angleTolerance: 8,
  minRomThreshold: 15,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 70,
};

export class SeatedTrunkRotationAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_TRUNK_ROTATION_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 8,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    _previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
    const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
    const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
    const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];

    if (!isLandmarkReliable(lShoulder) || !isLandmarkReliable(rShoulder) || !isLandmarkReliable(lHip) || !isLandmarkReliable(rHip)) {
      return null;
    }

    // Measure shoulder line shortening due to transverse rotation relative to pelvic base
    const shoulderWidth = Math.abs(rShoulder.x - lShoulder.x);
    const hipWidth = Math.abs(rHip.x - lHip.x);
    const cosAngle = Math.min(1, Math.max(0, shoulderWidth / Math.max(0.01, hipWidth * 1.2)));
    const rotDeg = (Math.acos(cosAngle) * 180) / Math.PI;

    const activeSide: 'Left' | 'Right' = lShoulder.z && rShoulder.z && lShoulder.z > rShoulder.z ? 'Right' : 'Left';

    return {
      exerciseId: 'seated-trunk-rotation',
      jointName: 'Thoracolumbar Spine (Trunk Rotation)',
      side: activeSide,
      angleDegrees: Math.round(rotDeg * 10) / 10,
      rawAngleDegrees: Math.round(rotDeg * 10) / 10,
      confidence: 0.7,
      isReliable: true,
    };
  }
}

// ============================================================================
// 4. KNEE LIFTS & SEATED MARCHING
// ============================================================================
export const DEFAULT_KNEE_LIFTS_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'knee-lifts',
  exerciseName: 'Knee Lifts',
  baselineAngle: 175,
  targetInflectionAngle: 85, // Thigh lifts above horizontal
  angleTolerance: 10,
  minRomThreshold: 40,
  targetHoldDurationSec: 0.5,
  minRepDurationSec: 1.0,
  minEccentricDurationSec: 0.5,
  maxRomAllowance: 180,
};

export class KneeLiftsAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_KNEE_LIFTS_CONFIG, ...customConfig },
      direction: 'DECREASING',
      hysteresisDeltaDeg: 15,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateMarchingAngle(landmarks, previousSmoothedAngle ?? undefined);
  }
}

export const DEFAULT_SEATED_MARCHING_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'seated-marching',
  exerciseName: 'Seated Marching',
  baselineAngle: 90, // Seated thigh resting
  targetInflectionAngle: 60, // Thigh lifted upward 30°
  angleTolerance: 8,
  minRomThreshold: 15,
  targetHoldDurationSec: 0.5,
  minRepDurationSec: 1.0,
  minEccentricDurationSec: 0.5,
  maxRomAllowance: 120,
};

export class SeatedMarchingAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_SEATED_MARCHING_CONFIG, ...customConfig },
      direction: 'DECREASING',
      hysteresisDeltaDeg: 8,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateMarchingAngle(landmarks, previousSmoothedAngle ?? undefined);
  }
}

// ============================================================================
// 5. STANDING WEIGHT SHIFTS
// ============================================================================
export const DEFAULT_WEIGHT_SHIFTS_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'standing-weight-shifts',
  exerciseName: 'Standing Weight Shifts',
  baselineAngle: 0,
  targetInflectionAngle: 25, // Lateral pelvic displacement index
  angleTolerance: 6,
  minRomThreshold: 10,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 45,
};

export class StandingWeightShiftsAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_WEIGHT_SHIFTS_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 6,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    _previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
    const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
    const lAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];
    const rAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];

    if (!isLandmarkReliable(lHip) || !isLandmarkReliable(rHip) || !isLandmarkReliable(lAnkle) || !isLandmarkReliable(rAnkle)) {
      return null;
    }

    const midHipX = (lHip.x + rHip.x) / 2;
    const midAnkleX = (lAnkle.x + rAnkle.x) / 2;
    const footSpan = Math.abs(rAnkle.x - lAnkle.x);

    const shiftRatio = Math.min(1, Math.abs(midHipX - midAnkleX) / Math.max(0.01, footSpan / 2));
    const shiftDeg = shiftRatio * 35;
    const activeSide: 'Left' | 'Right' = midHipX < midAnkleX ? 'Right' : 'Left';

    return {
      exerciseId: 'standing-weight-shifts',
      jointName: 'Pelvis / Base of Support (Weight Shift)',
      side: activeSide,
      angleDegrees: Math.round(shiftDeg * 10) / 10,
      rawAngleDegrees: Math.round(shiftDeg * 10) / 10,
      confidence: 0.8,
      isReliable: true,
    };
  }
}

// ============================================================================
// 6. ANKLE DORSI- & PLANTARFLEXION & HEEL-TO-TOE ROCKING
// ============================================================================
export const DEFAULT_ANKLE_MOBILITY_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'ankle-dorsi-plantarflexion',
  exerciseName: 'Ankle Dorsiflexion and Plantarflexion',
  baselineAngle: 90,
  targetInflectionAngle: 125, // Plantarflexion
  angleTolerance: 8,
  minRomThreshold: 15,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 150,
};

function computeTalocruralAngle(
  exerciseId: 'ankle-dorsi-plantarflexion' | 'heel-to-toe-rocking',
  landmarks: NormalizedLandmark[]
): JointAngleResult | null {
  const lKnee = landmarks[POSE_LANDMARKS.LEFT_KNEE];
  const lAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];
  const lFoot = landmarks[POSE_LANDMARKS.LEFT_FOOT_INDEX];

  const rKnee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
  const rAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];
  const rFoot = landmarks[POSE_LANDMARKS.RIGHT_FOOT_INDEX];

  const leftValid = isLandmarkReliable(lKnee) && isLandmarkReliable(lAnkle) && isLandmarkReliable(lFoot);
  const rightValid = isLandmarkReliable(rKnee) && isLandmarkReliable(rAnkle) && isLandmarkReliable(rFoot);

  if (!leftValid && !rightValid) return null;

  const side = rightValid ? 'Right' : 'Left';
  const knee = rightValid ? rKnee : lKnee;
  const ankle = rightValid ? rAnkle : lAnkle;
  const foot = rightValid ? rFoot : lFoot;

  const angle = calculate2DAngle(knee, ankle, foot);

  return {
    exerciseId,
    jointName: 'Talocrural Joint (Ankle Mobility)',
    side,
    angleDegrees: Math.round(angle * 10) / 10,
    rawAngleDegrees: Math.round(angle * 10) / 10,
    confidence: 0.75,
    isReliable: true,
  };
}

export class AnkleDorsiPlantarflexionAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_ANKLE_MOBILITY_CONFIG, ...customConfig },
      direction: 'DECREASING',
      hysteresisDeltaDeg: 8,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    _previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return computeTalocruralAngle('ankle-dorsi-plantarflexion', landmarks);
  }
}

export class HeelToToeRockingAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: {
        ...DEFAULT_ANKLE_MOBILITY_CONFIG,
        exerciseId: 'heel-to-toe-rocking',
        exerciseName: 'Heel-to-Toe Rocking',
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
    return computeTalocruralAngle('heel-to-toe-rocking', landmarks);
  }
}
