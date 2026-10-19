import { MovementPhase } from '../services/analysis/types';

/**
 * 3D Joint rotation in degrees (Euler XYZ order).
 */
export interface JointEulerAngles {
  x?: number; // Pitch
  y?: number; // Yaw
  z?: number; // Roll
}

/**
 * Articulated anatomical joints monitored and animated in the humanoid mannequin.
 */
export interface HumanoidJointPose {
  // Spine & Head
  pelvisY?: number;       // Vertical height (e.g. sit-to-stand displacement)
  pelvisZ?: number;       // Forward/backward displacement
  spinePitch?: number;    // Torso flexion/extension (degrees)
  spineRoll?: number;     // Torso lateral lean (degrees)
  spineYaw?: number;      // Torso axial rotation (degrees)
  headPitch?: number;     // Cervical flexion/extension
  headYaw?: number;       // Cervical rotation

  // Upper Body - Left
  leftShoulderAbduction?: number; // Elevation in coronal/scapular plane (degrees)
  leftShoulderFlexion?: number;   // Forward elevation in sagittal plane (degrees)
  leftShoulderRotation?: number;  // Internal/External rotation (degrees)
  leftElbowFlexion?: number;      // Elbow flexion (degrees, 0 = straight, 90+ = bent)
  leftWristPitch?: number;

  // Upper Body - Right
  rightShoulderAbduction?: number;
  rightShoulderFlexion?: number;
  rightShoulderRotation?: number;
  rightElbowFlexion?: number;
  rightWristPitch?: number;

  // Lower Body - Left
  leftHipFlexion?: number;       // Thigh forward lift (degrees)
  leftHipAbduction?: number;     // Leg lateral lift (degrees)
  leftKneeFlexion?: number;      // Knee bend (degrees, 0 = straight, 90 = seated, 140 = squat)
  leftAnkleDorsiflexion?: number;// Ankle dorsi (+) / plantar (-) flexion (degrees)

  // Lower Body - Right
  rightHipFlexion?: number;
  rightHipAbduction?: number;
  rightKneeFlexion?: number;
  rightAnkleDorsiflexion?: number;
}

/**
 * Clinical phase within a demonstration cycle.
 */
export interface TutorialAnimationPhase {
  phase: MovementPhase;
  label: string;
  durationSec: number;
  instructionText: string;
  narrationCue: string;
  targetPose: HumanoidJointPose;
}

export type BodyPosture = 'STANDING' | 'SEATED';

export type CameraPreset = 'FRONTAL' | 'SAGITTAL_LEFT' | 'SAGITTAL_RIGHT' | 'ISOMETRIC';

/**
 * Complete data-driven exercise tutorial specification.
 */
export interface ExerciseTutorialDefinition {
  exerciseId: string;
  exerciseName: string;
  posture: BodyPosture;
  hasChairSupport: boolean;
  defaultCameraPreset: CameraPreset;
  demonstrationFocus: string;
  instructions: string[];
  phases: TutorialAnimationPhase[];
  isAnimationSupported: boolean;
  unsupportedReason?: string;
  clinicalNote: string;
}

export interface TutorialPlaybackState {
  isPlaying: boolean;
  playbackSpeed: number; // 0.5 | 1.0 | 1.5
  currentPhaseIndex: number;
  currentPhaseProgress: number; // 0.0 - 1.0
  elapsedTotalSec: number;
  cycleDurationSec: number;
  completedCycles: number;
  cameraPreset: CameraPreset;
  voiceNarrationEnabled: boolean;
}
