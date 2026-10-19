export type BodyArea =
  | 'SHOULDER_AND_ARM'
  | 'LEG_AND_KNEE'
  | 'MOBILITY';

export type AnatomicalCategory =
  | 'UPPER_BODY'
  | 'LOWER_BODY'
  | 'SPINE_AND_POSTURE'
  | 'CORE';

export type ClinicalGoal =
  | 'RANGE_OF_MOTION'
  | 'STRENGTH_AND_ENDURANCE'
  | 'MOTOR_CONTROL'
  | 'POSTURAL_ALIGNMENT';

export type JointTarget =
  | 'ELBOW_FLEXION'
  | 'SHOULDER_ABDUCTION'
  | 'SHOULDER_FLEXION'
  | 'SHOULDER_EXTENSION'
  | 'SHOULDER_ROTATION'
  | 'WRIST_FLEXION'
  | 'SCAPULAR_RETRACTION'
  | 'KNEE_FLEXION'
  | 'HIP_FLEXION'
  | 'HIP_ABDUCTION'
  | 'HIP_EXTENSION'
  | 'ANKLE_PLANTARFLEXION'
  | 'ANKLE_DORSIFLEXION'
  | 'CERVICAL_SPINE'
  | 'THORACIC_SPINE'
  | 'LUMBOSACRAL_SPINE'
  | 'TRUNK_ROTATION'
  | 'GENERAL_MOBILITY';

export type ExerciseDifficulty = 'REHAB_BASIC' | 'INTERMEDIATE' | 'ADVANCED';

export type MonitoringSupportStatus =
  | 'CAMERA_SUPPORTED'   // Algorithm implemented and validated for browser camera tracking
  | 'EXPERIMENTAL'      // Algorithm implemented with planar or landmark constraints; experimental tracking
  | 'INSTRUCTION_ONLY'   // Educational guidance only; optical model pending future phase
  | 'SENSOR_SUPPORTED';  // Requires hardware IMU or EMG telemetry

export type CameraViewPlane =
  | 'FRONTAL_CORONAL'    // Camera facing patient directly (front-to-back view)
  | 'SAGITTAL_LATERAL'   // Camera positioned at 90° side profile
  | 'OBLIQUE_45';        // Camera positioned at 45° angle

export interface CameraGuidance {
  recommendedDistance: string; // e.g. "2.0 - 2.5 meters (6-8 ft)"
  cameraHeight: string;         // e.g. "Mid-torso height (~1.0 m / 3.3 ft)"
  viewPlane: CameraViewPlane;
  spaceRequirement: string;     // e.g. "Clear 2m x 2m area free of obstacles"
  framingInstructions: string;  // e.g. "Full body from head to floor must be in view"
}

export interface LandmarkDefinition {
  primaryJointName: string;
  vertexLandmark: string;          // Joint vertex (e.g. "Elbow — Landmark 13 / 14")
  proximalLandmark: string;        // Upstream anchor (e.g. "Shoulder — Landmark 11 / 12")
  distalLandmark: string;          // Downstream lever (e.g. "Wrist — Landmark 15 / 16")
  measuredAngleDescription: string;
  planeOfMeasurement: string;
}

export interface ExerciseStep {
  stepNumber: number;
  title: string;
  instruction: string;
  cue?: string;
}

export interface MovementPhaseRule {
  phase: 'STARTING' | 'CONCENTRIC' | 'INFLECTION_HOLD' | 'ECCENTRIC';
  targetAngleDegrees: number;
  durationSeconds: number;
  description: string;
}

export interface CompensatoryMovement {
  id: string;
  name: string;
  description: string;
  warningText: string;
  correctiveCue: string;
}

export interface SafetyGuidelines {
  stopConditions: string[]; // Immediate conditions requiring cessation
  precautions: string[];    // Cautions for specific clinical sub-populations
}

export type EquipmentRequirement =
  | 'NONE'
  | 'STURDY_CHAIR'
  | 'WALL'
  | 'LIGHT_RESISTANCE_BAND'
  | 'EXERCISE_MAT'
  | 'SMALL_TOWEL_ROLL'
  | 'RAISED_STEP';

export interface ExerciseDefinition {
  id: string;
  code: string;
  name: string;
  bodyArea: BodyArea;
  category: AnatomicalCategory;
  clinicalGoal: ClinicalGoal;
  primaryJoint: JointTarget;
  difficulty: ExerciseDifficulty;
  monitoringSupport: MonitoringSupportStatus;
  
  shortDescription: string;
  clinicalObjective: string;
  startingPositionDescription: string;
  equipment: EquipmentRequirement[];
  
  // Step-by-step instructions
  steps: ExerciseStep[];
  
  // Camera & Space Setup
  cameraGuidance: CameraGuidance;
  
  // Landmarks & Biomechanical definition
  landmarks: LandmarkDefinition;
  
  // Angle thresholds (in degrees)
  baselineAngleDegrees: number;
  targetInflectionDegrees: number;
  toleranceAngleDegrees: number;
  
  // Repetition cadence guidelines (seconds)
  recommendedConcentricSec: number;
  recommendedEccentricSec: number;
  recommendedHoldSec: number;
  movementPhases?: MovementPhaseRule[];
  
  // Compensatory movements & form correction
  compensatoryMovements: CompensatoryMovement[];
  
  // Safety & clinical precautions
  safety: SafetyGuidelines;
  contraindications: string[];
}
