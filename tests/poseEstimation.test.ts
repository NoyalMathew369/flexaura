import { describe, it, expect } from 'vitest';
import {
  calculateShoulderAbductionAngle,
  calculateSeatedKneeExtensionAngle,
  evaluateVisionGuidance,
  isLandmarkReliable
} from '../src/services/poseGeometry';
import { NormalizedLandmark, POSE_LANDMARKS } from '../src/types/vision';

// Helper to construct a synthetic 33-landmark skeleton array
function createEmptyLandmarkSet(): NormalizedLandmark[] {
  return Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0.0,
    visibility: 0.9,
    presence: 0.9,
  }));
}

describe('Real-Time Pose Estimation Geometry Engine [Automated Unit Tests]', () => {
  describe('Shoulder Abduction Geometry', () => {
    it('calculates approximately 90° when arm is abducted horizontally to shoulder level', () => {
      const landmarks = createEmptyLandmarkSet();

      // Left Side:
      // Shoulder at (0.5, 0.4)
      // Hip straight down at (0.5, 0.8) -> downward vertical vector
      // Elbow extended to the left at (0.2, 0.4) -> horizontal vector
      landmarks[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.5, y: 0.4, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.LEFT_HIP] = { x: 0.5, y: 0.8, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.LEFT_ELBOW] = { x: 0.2, y: 0.4, z: 0, visibility: 0.95 };

      // Make right side low confidence so left side is chosen
      landmarks[POSE_LANDMARKS.RIGHT_SHOULDER].visibility = 0.1;

      const result = calculateShoulderAbductionAngle(landmarks);
      expect(result).not.toBeNull();
      expect(result?.side).toBe('Left');
      expect(Math.round(result?.angleDegrees || 0)).toBe(90);
      expect(result?.isReliable).toBe(true);
    });

    it('calculates near 0°-10° when arm is resting straight down along the torso', () => {
      const landmarks = createEmptyLandmarkSet();

      landmarks[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.5, y: 0.4, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.LEFT_HIP] = { x: 0.5, y: 0.8, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.LEFT_ELBOW] = { x: 0.5, y: 0.6, z: 0, visibility: 0.95 }; // collinear along torso
      landmarks[POSE_LANDMARKS.RIGHT_SHOULDER].visibility = 0.1;

      const result = calculateShoulderAbductionAngle(landmarks);
      expect(result).not.toBeNull();
      expect(Math.round(result?.angleDegrees || 0)).toBe(0);
    });

    it('returns null when active arm landmarks have low visibility (< 0.5)', () => {
      const landmarks = createEmptyLandmarkSet();

      // Set visibility below threshold
      landmarks[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.5, y: 0.4, z: 0, visibility: 0.3 };
      landmarks[POSE_LANDMARKS.LEFT_HIP] = { x: 0.5, y: 0.8, z: 0, visibility: 0.9 };
      landmarks[POSE_LANDMARKS.LEFT_ELBOW] = { x: 0.2, y: 0.4, z: 0, visibility: 0.9 };

      landmarks[POSE_LANDMARKS.RIGHT_SHOULDER].visibility = 0.2;
      landmarks[POSE_LANDMARKS.RIGHT_ELBOW].visibility = 0.2;

      const result = calculateShoulderAbductionAngle(landmarks);
      expect(result).toBeNull();
    });

    it('returns null on invalid input arrays or missing landmarks', () => {
      expect(calculateShoulderAbductionAngle([])).toBeNull();
      expect(calculateShoulderAbductionAngle(null as any)).toBeNull();
      expect(calculateShoulderAbductionAngle(undefined as any)).toBeNull();
      expect(calculateShoulderAbductionAngle(Array(10) as any)).toBeNull();
    });
  });

  describe('Seated Knee Extension Geometry', () => {
    it('calculates 90° interior knee angle when leg is in seated 90° resting flexion', () => {
      const landmarks = createEmptyLandmarkSet();

      // Right leg in sagittal profile view:
      // Hip at (0.3, 0.5)
      // Knee at (0.6, 0.5) (horizontal femur)
      // Ankle straight down at (0.6, 0.8) (vertical shank)
      landmarks[POSE_LANDMARKS.RIGHT_HIP] = { x: 0.3, y: 0.5, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.RIGHT_KNEE] = { x: 0.6, y: 0.5, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.RIGHT_ANKLE] = { x: 0.6, y: 0.8, z: 0, visibility: 0.95 };

      // Left leg occluded
      landmarks[POSE_LANDMARKS.LEFT_KNEE].visibility = 0.1;

      const result = calculateSeatedKneeExtensionAngle(landmarks);
      expect(result).not.toBeNull();
      expect(result?.side).toBe('Right');
      expect(Math.round(result?.angleDegrees || 0)).toBe(90);
    });

    it('calculates approximately 180° when knee is fully extended in terminal extension', () => {
      const landmarks = createEmptyLandmarkSet();

      // Right leg fully extended horizontally:
      // Hip at (0.3, 0.5)
      // Knee at (0.6, 0.5)
      // Ankle at (0.9, 0.5)
      landmarks[POSE_LANDMARKS.RIGHT_HIP] = { x: 0.3, y: 0.5, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.RIGHT_KNEE] = { x: 0.6, y: 0.5, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.RIGHT_ANKLE] = { x: 0.9, y: 0.5, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.LEFT_KNEE].visibility = 0.1;

      const result = calculateSeatedKneeExtensionAngle(landmarks);
      expect(result).not.toBeNull();
      expect(Math.round(result?.angleDegrees || 0)).toBe(180);
    });

    it('returns null when knee or ankle is occluded (< 0.5 visibility)', () => {
      const landmarks = createEmptyLandmarkSet();

      landmarks[POSE_LANDMARKS.RIGHT_HIP] = { x: 0.3, y: 0.5, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.RIGHT_KNEE] = { x: 0.6, y: 0.5, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.RIGHT_ANKLE] = { x: 0.9, y: 0.5, z: 0, visibility: 0.2 }; // occluded

      landmarks[POSE_LANDMARKS.LEFT_KNEE].visibility = 0.1;

      const result = calculateSeatedKneeExtensionAngle(landmarks);
      expect(result).toBeNull();
    });
  });

  describe('Clinical Setup & Framing Guidance Engine', () => {
    it('returns NO_PERSON alert when input landmarks are null or empty', () => {
      const guidance = evaluateVisionGuidance(null, 'shoulder-abduction');
      expect(guidance.code).toBe('NO_PERSON');
      expect(guidance.severity).toBe('alert');
    });

    it('returns STEP_BACK warning when person shoulders occupy too much of the screen', () => {
      const landmarks = createEmptyLandmarkSet();
      // Shoulders spread across 80% of screen width
      landmarks[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.1, y: 0.3, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 0.9, y: 0.3, z: 0, visibility: 0.95 };

      const guidance = evaluateVisionGuidance(landmarks, 'shoulder-abduction');
      expect(guidance.code).toBe('STEP_BACK');
      expect(guidance.severity).toBe('warning');
    });

    it('returns SHOULDER_OCCLUDED when arms are obscured during shoulder abduction', () => {
      const landmarks = createEmptyLandmarkSet();
      // Face and torso visible, but both elbows occluded
      landmarks[POSE_LANDMARKS.LEFT_ELBOW].visibility = 0.1;
      landmarks[POSE_LANDMARKS.RIGHT_ELBOW].visibility = 0.1;

      const guidance = evaluateVisionGuidance(landmarks, 'shoulder-abduction');
      expect(guidance.code).toBe('SHOULDER_OCCLUDED');
    });

    it('returns OPTIMAL when all criteria and joint visibility are satisfied', () => {
      const landmarks = createEmptyLandmarkSet();
      landmarks[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.4, y: 0.3, z: 0, visibility: 0.95 };
      landmarks[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 0.6, y: 0.3, z: 0, visibility: 0.95 };

      const guidance = evaluateVisionGuidance(landmarks, 'shoulder-abduction');
      expect(guidance.code).toBe('OPTIMAL');
      expect(guidance.severity).toBe('success');
    });
  });

  describe('Landmark Reliability Filtering', () => {
    it('evaluates threshold boundaries accurately', () => {
      expect(isLandmarkReliable({ x: 0.5, y: 0.5, z: 0, visibility: 0.51 })).toBe(true);
      expect(isLandmarkReliable({ x: 0.5, y: 0.5, z: 0, visibility: 0.49 })).toBe(false);
      expect(isLandmarkReliable(undefined)).toBe(false);
    });
  });
});
