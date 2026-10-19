import { NormalizedLandmark, JointAngleResult, POSE_LANDMARKS } from '../../types/vision';
import { BaseExerciseAnalyzer } from './baseExerciseAnalyzer';
import { ExerciseRuleConfig, ObservableDeviation, MovementPhase } from './types';
import {
  calculateStandingKneeFlexionAngle,
  calculateStraightLegRaiseAngle,
  calculateStandingHipAbductionAngle,
  calculateSquatOrSitToStandAngle,
  calculateMarchingAngle,
  isLandmarkReliable,
} from '../poseGeometry';
import { calculate2DAngle } from '../biomechanicsService';

// ============================================================================
// 1. STANDING KNEE FLEXION (Hamstring Curl)
// ============================================================================
export const DEFAULT_STANDING_KNEE_FLEXION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'standing-knee-flexion',
  exerciseName: 'Standing Knee Flexion',
  baselineAngle: 175,
  targetInflectionAngle: 90,
  angleTolerance: 10,
  minRomThreshold: 45,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 180,
};

export class StandingKneeFlexionAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_STANDING_KNEE_FLEXION_CONFIG, ...customConfig },
      direction: 'DECREASING', // Angle decreases as heel reaches toward buttock
      hysteresisDeltaDeg: 12,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateStandingKneeFlexionAngle(landmarks, previousSmoothedAngle ?? undefined);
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

    const hipIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_HIP : POSE_LANDMARKS.LEFT_HIP;
    const shoulderIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_SHOULDER : POSE_LANDMARKS.LEFT_SHOULDER;
    const kneeIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_KNEE : POSE_LANDMARKS.LEFT_KNEE;

    const hip = landmarks[hipIdx];
    const shoulder = landmarks[shoulderIdx];
    const knee = landmarks[kneeIdx];

    if (isLandmarkReliable(hip) && isLandmarkReliable(shoulder) && isLandmarkReliable(knee)) {
      // Check for excessive hip flexion (thigh drifting forward instead of bending knee purely)
      const hipThighAngle = calculate2DAngle(shoulder, hip, knee);
      if (hipThighAngle < 160) {
        devs.push({
          code: 'POSTERIOR_SLUMP',
          label: 'Thigh Drifting Forward',
          description: 'Keep your exercising thigh aligned vertically with your torso.',
          timestampMs,
        });
      }
    }
    return devs;
  }
}

// ============================================================================
// 2. STRAIGHT LEG RAISE
// ============================================================================
export const DEFAULT_STRAIGHT_LEG_RAISE_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'straight-leg-raise',
  exerciseName: 'Straight Leg Raise',
  baselineAngle: 180,
  targetInflectionAngle: 140, // 40° hip flexion
  angleTolerance: 8,
  minRomThreshold: 20,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 180,
};

export class StraightLegRaiseAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_STRAIGHT_LEG_RAISE_CONFIG, ...customConfig },
      direction: 'DECREASING', // Angle between torso and raised leg decreases from 180°
      hysteresisDeltaDeg: 10,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateStraightLegRaiseAngle(landmarks, previousSmoothedAngle ?? undefined);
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

    const hipIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_HIP : POSE_LANDMARKS.LEFT_HIP;
    const kneeIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_KNEE : POSE_LANDMARKS.LEFT_KNEE;
    const ankleIdx = activeSide === 'Right' ? POSE_LANDMARKS.RIGHT_ANKLE : POSE_LANDMARKS.LEFT_ANKLE;

    const hip = landmarks[hipIdx];
    const knee = landmarks[kneeIdx];
    const ankle = landmarks[ankleIdx];

    if (isLandmarkReliable(hip) && isLandmarkReliable(knee) && isLandmarkReliable(ankle)) {
      // Check knee extension lag: knee must remain locked straight (> 165°)
      const kneeAngle = calculate2DAngle(hip, knee, ankle);
      if (kneeAngle < 165) {
        devs.push({
          code: 'INCOMPLETE_EXTENSION',
          label: 'Knee Extension Lag',
          description: 'Keep your knee locked completely straight throughout the lift.',
          timestampMs,
        });
      }
    }
    return devs;
  }
}

// ============================================================================
// 3. STANDING HIP ABDUCTION
// ============================================================================
export const DEFAULT_STANDING_HIP_ABDUCTION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'standing-hip-abduction',
  exerciseName: 'Standing Hip Abduction',
  baselineAngle: 5,
  targetInflectionAngle: 38,
  angleTolerance: 6,
  minRomThreshold: 15,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 60,
};

export class StandingHipAbductionAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_STANDING_HIP_ABDUCTION_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 6,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateStandingHipAbductionAngle(landmarks, previousSmoothedAngle ?? undefined);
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
    const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
    const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];

    if (isLandmarkReliable(lShoulder) && isLandmarkReliable(rShoulder) && isLandmarkReliable(lHip) && isLandmarkReliable(rHip)) {
      // Check for contralateral trunk tilting
      const midShoulderX = (lShoulder.x + rShoulder.x) / 2;
      const midShoulderY = (lShoulder.y + rShoulder.y) / 2;
      const midHipX = (lHip.x + rHip.x) / 2;
      const midHipY = (lHip.y + rHip.y) / 2;
      const spineTilt = Math.abs((Math.atan2(midShoulderX - midHipX, midHipY - midShoulderY) * 180) / Math.PI);
      if (spineTilt > 10) {
        devs.push({
          code: 'TRUNK_LEAN',
          label: 'Trunk Tilting',
          description: 'Keep your upper torso upright; avoid leaning away from the lifting leg.',
          timestampMs,
        });
      }
    }
    return devs;
  }
}

// ============================================================================
// 4. STANDING HIP EXTENSION
// ============================================================================
export const DEFAULT_STANDING_HIP_EXTENSION_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'standing-hip-extension',
  exerciseName: 'Standing Hip Extension',
  baselineAngle: 0,
  targetInflectionAngle: 25, // 25° posterior excursion
  angleTolerance: 6,
  minRomThreshold: 10,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 50,
};

export class StandingHipExtensionAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_STANDING_HIP_EXTENSION_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 5,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    // Sagittal view: shoulder-hip-knee posterior angle
    const flexRes = calculateStraightLegRaiseAngle(landmarks, previousSmoothedAngle ?? undefined);
    if (!flexRes) return null;
    // Angle increases as leg pushes back from vertical
    const extAngle = Math.abs(180 - flexRes.angleDegrees);
    return {
      ...flexRes,
      exerciseId: 'standing-hip-extension',
      jointName: 'Coxafemoral (Posterior Hip Extension)',
      angleDegrees: Math.round(extAngle * 10) / 10,
      rawAngleDegrees: Math.round(Math.abs(180 - flexRes.rawAngleDegrees) * 10) / 10,
    };
  }
}

// ============================================================================
// 5. SIT-TO-STAND
// ============================================================================
export const DEFAULT_SIT_TO_STAND_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'sit-to-stand',
  exerciseName: 'Sit-to-Stand',
  baselineAngle: 90, // Seated knee flexed
  targetInflectionAngle: 170, // Full standing extension
  angleTolerance: 10,
  minRomThreshold: 45,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.8,
  minEccentricDurationSec: 1.2,
  maxRomAllowance: 180,
};

export class SitToStandAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_SIT_TO_STAND_CONFIG, ...customConfig },
      direction: 'INCREASING', // Knee angle increases from 90° to 170° as patient stands
      hysteresisDeltaDeg: 15,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateSquatOrSitToStandAngle('sit-to-stand', landmarks, previousSmoothedAngle ?? undefined);
  }

  protected override checkDeviations(
    landmarks: NormalizedLandmark[],
    _angle: number,
    phase: MovementPhase,
    _activeSide: 'Left' | 'Right' | 'None',
    timestampMs: number
  ): ObservableDeviation[] {
    const devs: ObservableDeviation[] = [];
    if (phase !== 'CONCENTRIC' && phase !== 'ECCENTRIC') return devs;

    const lKnee = landmarks[POSE_LANDMARKS.LEFT_KNEE];
    const rKnee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
    const lAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];
    const rAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];

    if (isLandmarkReliable(lKnee) && isLandmarkReliable(rKnee) && isLandmarkReliable(lAnkle) && isLandmarkReliable(rAnkle)) {
      // Check knee valgus collapse (knees closer together than ankles) in frontal view
      const kneeSpan = Math.abs(rKnee.x - lKnee.x);
      const ankleSpan = Math.abs(rAnkle.x - lAnkle.x);
      if (kneeSpan < ankleSpan * 0.75 && ankleSpan > 0.1) {
        devs.push({
          code: 'KNEE_VALGUS',
          label: 'Knee Valgus (Inward Collapse)',
          description: 'Keep your knees tracking over your toes; avoid letting them buckle inward.',
          timestampMs,
        });
      }
    }
    return devs;
  }
}

// ============================================================================
// 6. SUPPORTED SQUATS
// ============================================================================
export const DEFAULT_SUPPORTED_SQUATS_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'supported-squats',
  exerciseName: 'Supported Squats',
  baselineAngle: 175, // Standing upright
  targetInflectionAngle: 105, // Descending into squat
  angleTolerance: 10,
  minRomThreshold: 35,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.8,
  minEccentricDurationSec: 1.2,
  maxRomAllowance: 180,
};

export class SupportedSquatsAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_SUPPORTED_SQUATS_CONFIG, ...customConfig },
      direction: 'DECREASING', // Knee angle decreases from 175° to 105° as patient descends
      hysteresisDeltaDeg: 15,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateSquatOrSitToStandAngle('supported-squats', landmarks, previousSmoothedAngle ?? undefined);
  }

  protected override checkDeviations(
    landmarks: NormalizedLandmark[],
    angle: number,
    phase: MovementPhase,
    _activeSide: 'Left' | 'Right' | 'Both' | 'None',
    timestampMs: number
  ): ObservableDeviation[] {
    const devs: ObservableDeviation[] = [];
    const lKnee = landmarks[POSE_LANDMARKS.LEFT_KNEE];
    const rKnee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
    const lAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];
    const rAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];
    const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
    const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
    const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
    const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];

    // 1. Check Knee Valgus (knees caving inward relative to feet)
    if (
      isLandmarkReliable(lKnee) &&
      isLandmarkReliable(rKnee) &&
      isLandmarkReliable(lAnkle) &&
      isLandmarkReliable(rAnkle)
    ) {
      const kneeSpan = Math.abs(rKnee.x - lKnee.x);
      const ankleSpan = Math.abs(rAnkle.x - lAnkle.x);
      if (kneeSpan < ankleSpan * 0.75 && ankleSpan > 0.1) {
        devs.push({
          code: 'KNEE_VALGUS',
          label: 'Knees Caving Inward',
          description: 'Keep your knees tracking over your toes.',
          timestampMs,
        });
      }
    }

    // 2. Check Back Straight / Excessive Forward Lean & Trunk Lean
    const hip = isLandmarkReliable(lHip) ? lHip : rHip;
    const shoulder = isLandmarkReliable(lShoulder) ? lShoulder : rShoulder;
    const knee = isLandmarkReliable(lKnee) ? lKnee : rKnee;

    if (isLandmarkReliable(hip) && isLandmarkReliable(shoulder)) {
      // (a) Lateral spinal tilt in frontal view
      if (
        isLandmarkReliable(lShoulder) &&
        isLandmarkReliable(rShoulder) &&
        isLandmarkReliable(lHip) &&
        isLandmarkReliable(rHip)
      ) {
        const midShoulderX = (lShoulder.x + rShoulder.x) / 2;
        const midShoulderY = (lShoulder.y + rShoulder.y) / 2;
        const midHipX = (lHip.x + rHip.x) / 2;
        const midHipY = (lHip.y + rHip.y) / 2;
        const dx = midShoulderX - midHipX;
        const dy = midHipY - midShoulderY;
        const lateralTiltDeg = Math.abs((Math.atan2(dx, dy) * 180) / Math.PI);
        if (lateralTiltDeg > 14) {
          devs.push({
            code: 'TRUNK_LEAN',
            label: 'Torso Leaning Sideways',
            description: 'Keep your back straight and shoulders level.',
            timestampMs,
          });
        }
      }

      // (b) Excessive forward trunk inclination (slumping chest forward instead of bending knees)
      if (isLandmarkReliable(knee)) {
        const torsoThighAngle = calculate2DAngle(shoulder, hip, knee);
        if (torsoThighAngle < 65 && angle > 110 && (phase === 'CONCENTRIC' || phase === 'INFLECTION_HOLD')) {
          devs.push({
            code: 'EXCESSIVE_FORWARD_LEAN',
            label: 'Excessive Forward Lean',
            description: 'Keep your chest up and your back straight.',
            timestampMs,
          });
        }
      }

      // Sagittal / lateral view tilt from vertical
      const spineDx = Math.abs(shoulder.x - hip.x);
      const spineDy = Math.abs(hip.y - shoulder.y);
      const sagittalTiltDeg = (Math.atan2(spineDx, spineDy) * 180) / Math.PI;
      if (sagittalTiltDeg > 42 && (phase === 'CONCENTRIC' || phase === 'INFLECTION_HOLD')) {
        if (!devs.some((d) => d.code === 'EXCESSIVE_FORWARD_LEAN')) {
          devs.push({
            code: 'EXCESSIVE_FORWARD_LEAN',
            label: 'Excessive Forward Lean',
            description: 'Keep your chest up and your back straight.',
            timestampMs,
          });
        }
      }
    }

    return devs;
  }
}

// ============================================================================
// 7. SUPPORTED HEEL RAISES (Calf Raises)
// ============================================================================
export const DEFAULT_SUPPORTED_HEEL_RAISE_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'supported-heel-raise',
  exerciseName: 'Supported Heel Raises',
  baselineAngle: 90,
  targetInflectionAngle: 125, // Plantarflexion rise
  angleTolerance: 8,
  minRomThreshold: 15,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 150,
};

export class SupportedHeelRaiseAnalyzer extends BaseExerciseAnalyzer {
  private initialAnkleY: number | null = null;

  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_SUPPORTED_HEEL_RAISE_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 8,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    _previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    const lAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];
    const rAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];
    const lHeel = landmarks[POSE_LANDMARKS.LEFT_HEEL];
    const rHeel = landmarks[POSE_LANDMARKS.RIGHT_HEEL];
    const lFoot = landmarks[POSE_LANDMARKS.LEFT_FOOT_INDEX];
    const rFoot = landmarks[POSE_LANDMARKS.RIGHT_FOOT_INDEX];

    if (!isLandmarkReliable(lAnkle) && !isLandmarkReliable(rAnkle)) return null;

    const ankle = isLandmarkReliable(rAnkle) ? rAnkle : lAnkle;
    const heel = isLandmarkReliable(rHeel) ? rHeel : lHeel;
    const foot = isLandmarkReliable(rFoot) ? rFoot : lFoot;

    if (this.initialAnkleY === null && ankle) {
      this.initialAnkleY = ankle.y;
    }

    // Vertical displacement + ankle plantarflexion angle
    let plantarflexDeg = 90;
    if (ankle && foot && heel) {
      plantarflexDeg = calculate2DAngle(heel, ankle, foot);
    } else if (ankle && this.initialAnkleY !== null) {
      // Delta upward displacement (y is top-to-bottom, so lower y means elevated)
      const liftDelta = Math.max(0, this.initialAnkleY - ankle.y) * 500;
      plantarflexDeg = 90 + Math.min(45, liftDelta);
    }

    return {
      exerciseId: 'supported-heel-raise',
      jointName: 'Talocrural (Plantarflexion)',
      side: 'Both',
      angleDegrees: Math.round(plantarflexDeg * 10) / 10,
      rawAngleDegrees: Math.round(plantarflexDeg * 10) / 10,
      confidence: 0.8,
      isReliable: true,
    };
  }
}

// ============================================================================
// 8. MARCHING IN PLACE
// ============================================================================
export const DEFAULT_MARCHING_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'marching-in-place',
  exerciseName: 'Marching in Place',
  baselineAngle: 175,
  targetInflectionAngle: 95, // Thigh lifts to ~90° hip flexion
  angleTolerance: 10,
  minRomThreshold: 35,
  targetHoldDurationSec: 0.5,
  minRepDurationSec: 1.0,
  minEccentricDurationSec: 0.5,
  maxRomAllowance: 180,
};

export class MarchingInPlaceAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_MARCHING_CONFIG, ...customConfig },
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

// ============================================================================
// 9. STEP-UP AND STEP-DOWN (Experimental)
// ============================================================================
export const DEFAULT_STEP_UP_DOWN_CONFIG: ExerciseRuleConfig = {
  exerciseId: 'step-up-down',
  exerciseName: 'Step-Up and Step-Down',
  baselineAngle: 105, // Foot on step with flexed knee
  targetInflectionAngle: 170, // Full extension on top of step
  angleTolerance: 10,
  minRomThreshold: 35,
  targetHoldDurationSec: 1.0,
  minRepDurationSec: 1.5,
  minEccentricDurationSec: 1.0,
  maxRomAllowance: 180,
};

export class StepUpDownAnalyzer extends BaseExerciseAnalyzer {
  constructor(customConfig?: Partial<ExerciseRuleConfig>) {
    super({
      config: { ...DEFAULT_STEP_UP_DOWN_CONFIG, ...customConfig },
      direction: 'INCREASING',
      hysteresisDeltaDeg: 12,
    });
  }

  protected computeJointAngle(
    landmarks: NormalizedLandmark[],
    previousSmoothedAngle: number | null
  ): JointAngleResult | null {
    return calculateSquatOrSitToStandAngle('supported-squats', landmarks, previousSmoothedAngle ?? undefined);
  }
}
