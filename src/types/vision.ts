export const POSE_LANDMARKS = {
  NOSE: 0,
  LEFT_EYE_INNER: 1,
  LEFT_EYE: 2,
  LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4,
  RIGHT_EYE: 5,
  RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  MOUTH_LEFT: 9,
  MOUTH_RIGHT: 10,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_PINKY: 17,
  RIGHT_PINKY: 18,
  LEFT_INDEX: 19,
  RIGHT_INDEX: 20,
  LEFT_THUMB: 21,
  RIGHT_THUMB: 22,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
} as const;

export type PoseLandmarkName = keyof typeof POSE_LANDMARKS;

export interface NormalizedLandmark {
  x: number;       // [0.0, 1.0] normalized image width
  y: number;       // [0.0, 1.0] normalized image height
  z: number;       // depth relative to midpoint of hips
  visibility?: number; // [0.0, 1.0] confidence that point is in frame
  presence?: number;   // [0.0, 1.0] confidence that point is not occluded
}

export type SupportedExerciseId =
  | 'shoulder-abduction'
  | 'shoulder-flexion'
  | 'shoulder-extension'
  | 'shoulder-external-rotation'
  | 'shoulder-internal-rotation'
  | 'elbow-flexion-extension'
  | 'wrist-flexion-extension'
  | 'scapular-retraction'
  | 'cross-body-shoulder'
  | 'wall-slides'
  | 'seated-knee-extension'
  | 'standing-knee-flexion'
  | 'straight-leg-raise'
  | 'standing-hip-abduction'
  | 'standing-hip-extension'
  | 'sit-to-stand'
  | 'supported-squats'
  | 'supported-squat'
  | 'supported-heel-raise'
  | 'marching-in-place'
  | 'step-up-down'
  | 'neck-lateral-flexion'
  | 'gentle-neck-rotation'
  | 'seated-trunk-rotation'
  | 'knee-lifts'
  | 'seated-marching'
  | 'standing-weight-shifts'
  | 'ankle-dorsi-plantarflexion'
  | 'heel-to-toe-rocking'
  | string;

export interface JointAngleResult {
  exerciseId: SupportedExerciseId;
  jointName: string;
  side: 'Left' | 'Right' | 'Both' | 'None';
  angleDegrees: number;
  rawAngleDegrees: number;
  confidence: number;
  isReliable: boolean;
  activeLandmarks?: {
    vertex: NormalizedLandmark;
    proximal: NormalizedLandmark;
    distal: NormalizedLandmark;
  } | null;
}

export type VisionGuidanceCode =
  | 'OPTIMAL'
  | 'NO_PERSON'
  | 'LOW_CONFIDENCE'
  | 'STEP_BACK'
  | 'SHOULDER_OCCLUDED'
  | 'LEG_OCCLUDED'
  | 'UNSUITABLE_ANGLE';

export interface VisionGuidance {
  code: VisionGuidanceCode;
  title: string;
  message: string;
  actionCue?: string;
  severity: 'success' | 'info' | 'warning' | 'alert';
}

export interface SkeletonConnection {
  start: number;
  end: number;
}

// Canonical MediaPipe standard skeleton connectivity
export const POSE_CONNECTIONS: SkeletonConnection[] = [
  // Torso
  { start: 11, end: 12 }, // Shoulder to shoulder
  { start: 11, end: 23 }, // Left shoulder to left hip
  { start: 12, end: 24 }, // Right shoulder to right hip
  { start: 23, end: 24 }, // Hip to hip
  // Left arm
  { start: 11, end: 13 }, // Left shoulder to elbow
  { start: 13, end: 15 }, // Left elbow to wrist
  // Right arm
  { start: 12, end: 14 }, // Right shoulder to elbow
  { start: 14, end: 16 }, // Right elbow to wrist
  // Left leg
  { start: 23, end: 25 }, // Left hip to knee
  { start: 25, end: 27 }, // Left knee to ankle
  { start: 27, end: 29 }, // Left ankle to heel
  { start: 29, end: 31 }, // Left heel to toe
  // Right leg
  { start: 24, end: 26 }, // Right hip to knee
  { start: 26, end: 28 }, // Right knee to ankle
  { start: 28, end: 30 }, // Right ankle to heel
  { start: 30, end: 32 }, // Right heel to toe
];
