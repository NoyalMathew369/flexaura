import { describe, it, expect, beforeEach } from 'vitest';
import { NormalizedLandmark, POSE_LANDMARKS } from '../src/types/vision';
import { ShoulderAbductionAnalyzer } from '../src/services/analysis/shoulderAbductionRule';
import { SeatedKneeExtensionAnalyzer } from '../src/services/analysis/seatedKneeExtensionRule';
import {
  ShoulderFlexionAnalyzer,
  ElbowFlexionExtensionAnalyzer,
  CrossBodyShoulderAnalyzer,
  WallSlidesAnalyzer,
} from '../src/services/analysis/upperBodyAnalyzers';
import {
  StandingKneeFlexionAnalyzer,
  StraightLegRaiseAnalyzer,
  SitToStandAnalyzer,
  SupportedSquatsAnalyzer,
  MarchingInPlaceAnalyzer,
  StandingHipAbductionAnalyzer,
} from '../src/services/analysis/lowerBodyAnalyzers';
import {
  NeckLateralFlexionAnalyzer,
  GentleNeckRotationAnalyzer,
  StandingWeightShiftsAnalyzer,
} from '../src/services/analysis/mobilityAnalyzers';
import { ExerciseAnalysisEngine } from '../src/services/analysis/exerciseAnalysisEngine';

/**
 * TEST FIXTURE GENERATORS
 * NOTE: These synthetic inputs are strictly deterministic mathematical models
 * for unit testing algorithmic edge cases, NOT real clinical patient recordings.
 */

function createEmptyLandmarks(): NormalizedLandmark[] {
  const landmarks: NormalizedLandmark[] = [];
  for (let i = 0; i < 33; i++) {
    landmarks.push({ x: 0.5, y: 0.5, z: 0, visibility: 0.95 });
  }
  return landmarks;
}

/**
 * Generates synthetic frontal landmarks for shoulder abduction test verification.
 * @param angleDeg Humeral elevation angle relative to torso vertical (0° = arm hanging straight down, 90° = horizontal).
 */
function createSyntheticShoulderPose(
  angleDeg: number,
  options: {
    trunkTiltDeg?: number;
    shoulderHike?: boolean;
    visibility?: number;
  } = {}
): NormalizedLandmark[] {
  const lm = createEmptyLandmarks();
  const vis = options.visibility ?? 0.95;

  const trunkTiltRad = ((options.trunkTiltDeg ?? 0) * Math.PI) / 180;
  const torsoLength = 0.35;
  const armLength = 0.25;

  // Midpoint of hips at (0.5, 0.7)
  const hipY = 0.7;
  const hipHalfWidth = 0.08;
  lm[POSE_LANDMARKS.LEFT_HIP] = { x: 0.5 - hipHalfWidth, y: hipY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_HIP] = { x: 0.5 + hipHalfWidth, y: hipY, z: 0, visibility: vis };

  // Mid-shoulder location calculated by tilting trunk vector from mid-hip
  const midHipX = 0.5;
  const midShoulderX = midHipX + torsoLength * Math.sin(trunkTiltRad);
  const midShoulderY = hipY - torsoLength * Math.cos(trunkTiltRad);

  const shoulderHalfWidth = 0.12;
  const lShoulderY = midShoulderY - (options.shoulderHike ? 0.06 : 0);
  lm[POSE_LANDMARKS.LEFT_SHOULDER] = { x: midShoulderX - shoulderHalfWidth, y: lShoulderY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: midShoulderX + shoulderHalfWidth, y: midShoulderY, z: 0, visibility: vis };

  // Left arm elevation vector
  const rad = (angleDeg * Math.PI) / 180;
  const elbowX = lm[POSE_LANDMARKS.LEFT_SHOULDER].x - armLength * Math.sin(rad);
  const elbowY = lm[POSE_LANDMARKS.LEFT_SHOULDER].y + armLength * Math.cos(rad);

  lm[POSE_LANDMARKS.LEFT_ELBOW] = { x: elbowX, y: elbowY, z: 0, visibility: vis };
  // Keep right arm resting at neutral (15°)
  lm[POSE_LANDMARKS.RIGHT_ELBOW] = {
    x: lm[POSE_LANDMARKS.RIGHT_SHOULDER].x + armLength * Math.sin((15 * Math.PI) / 180),
    y: lm[POSE_LANDMARKS.RIGHT_SHOULDER].y + armLength * Math.cos((15 * Math.PI) / 180),
    z: 0,
    visibility: vis,
  };

  return lm;
}

/**
 * Generates synthetic lateral profile landmarks for seated knee extension test verification.
 * @param kneeAngleDeg Interior angle at knee (90° = bent knee sitting, 180° = fully straight).
 */
function createSyntheticKneePose(
  kneeAngleDeg: number,
  options: {
    posteriorSlump?: boolean;
    visibility?: number;
  } = {}
): NormalizedLandmark[] {
  const lm = createEmptyLandmarks();
  const vis = options.visibility ?? 0.95;

  const hipX = options.posteriorSlump ? 0.45 : 0.4;
  const hipY = 0.5;
  const femurLength = 0.25;
  const tibiaLength = 0.25;

  // Thigh is horizontal (sitting on chair): Knee is forward at (hipX + femurLength, hipY)
  const kneeX = hipX + femurLength;
  const kneeY = hipY;

  // Ankle position:
  const angleRad = (kneeAngleDeg * Math.PI) / 180;
  const ankleX = kneeX - tibiaLength * Math.cos(angleRad);
  const ankleY = kneeY + tibiaLength * Math.sin(angleRad);

  lm[POSE_LANDMARKS.LEFT_HIP] = { x: hipX, y: hipY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.LEFT_KNEE] = { x: kneeX, y: kneeY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.LEFT_ANKLE] = { x: ankleX, y: ankleY, z: 0, visibility: vis };

  // Set shoulder for trunk posture evaluation
  const shoulderX = options.posteriorSlump ? hipX - 0.14 : hipX;
  const shoulderY = hipY - 0.3;
  lm[POSE_LANDMARKS.LEFT_SHOULDER] = { x: shoulderX, y: shoulderY, z: 0, visibility: vis };

  return lm;
}

/**
 * Synthetic sagittal pose for Shoulder Flexion (arm elevating forwards from torso).
 */
function createSyntheticArmFlexionPose(
  flexionAngleDeg: number,
  options: { trunkArch?: boolean; visibility?: number } = {}
): NormalizedLandmark[] {
  const lm = createEmptyLandmarks();
  const vis = options.visibility ?? 0.95;

  const hipY = 0.7;
  const shoulderY = 0.35;
  const armLength = 0.28;

  lm[POSE_LANDMARKS.LEFT_HIP] = { x: 0.5, y: hipY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_HIP] = { x: 0.52, y: hipY, z: 0, visibility: 0 };

  const shoulderX = options.trunkArch ? 0.34 : 0.5;
  lm[POSE_LANDMARKS.LEFT_SHOULDER] = { x: shoulderX, y: shoulderY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: shoulderX + 0.02, y: shoulderY, z: 0, visibility: 0 };

  // Knee for torso alignment checking
  lm[POSE_LANDMARKS.LEFT_KNEE] = { x: 0.5, y: 0.9, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_KNEE] = { x: 0.5, y: 0.9, z: 0, visibility: 0 };

  const rad = (flexionAngleDeg * Math.PI) / 180;
  const elbowX = shoulderX + armLength * Math.sin(rad);
  const elbowY = shoulderY + armLength * Math.cos(rad);

  lm[POSE_LANDMARKS.LEFT_ELBOW] = { x: elbowX, y: elbowY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_ELBOW] = { x: elbowX, y: elbowY, z: 0, visibility: 0 };
  lm[POSE_LANDMARKS.LEFT_WRIST] = {
    x: elbowX + 0.2 * Math.sin(rad),
    y: elbowY + 0.2 * Math.cos(rad),
    z: 0,
    visibility: vis,
  };
  lm[POSE_LANDMARKS.RIGHT_WRIST] = { x: elbowX, y: elbowY, z: 0, visibility: 0 };

  return lm;
}

/**
 * Synthetic pose for Elbow Flexion & Extension (Biceps curl).
 */
function createSyntheticElbowPose(
  elbowAngleDeg: number,
  options: { visibility?: number } = {}
): NormalizedLandmark[] {
  const lm = createEmptyLandmarks();
  const vis = options.visibility ?? 0.95;

  const shoulderY = 0.3;
  const upperArmLength = 0.25;
  const forearmLength = 0.22;

  lm[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.5, y: shoulderY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 0.65, y: shoulderY, z: 0, visibility: 0 };

  const elbowX = 0.5;
  const elbowY = shoulderY + upperArmLength;
  lm[POSE_LANDMARKS.LEFT_ELBOW] = { x: elbowX, y: elbowY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_ELBOW] = { x: 0.65, y: shoulderY + upperArmLength, z: 0, visibility: 0 };

  const angleRad = ((180 - elbowAngleDeg) * Math.PI) / 180;
  const wristX = elbowX + forearmLength * Math.sin(angleRad);
  const wristY = elbowY + forearmLength * Math.cos(angleRad);
  lm[POSE_LANDMARKS.LEFT_WRIST] = { x: wristX, y: wristY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_WRIST] = { x: 0.65, y: shoulderY + upperArmLength + forearmLength, z: 0, visibility: 0 };

  return lm;
}

/**
 * Synthetic pose for Standing Knee Flexion (Hamstring curl).
 */
function createSyntheticStandingKneePose(
  kneeAngleDeg: number,
  options: { thighDrift?: boolean; visibility?: number } = {}
): NormalizedLandmark[] {
  const lm = createEmptyLandmarks();
  const vis = options.visibility ?? 0.95;

  const shoulderY = 0.25;
  const hipY = 0.5;
  const femurLength = 0.25;
  const tibiaLength = 0.25;

  lm[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.5, y: shoulderY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 0.5, y: shoulderY, z: 0, visibility: 0 };
  lm[POSE_LANDMARKS.LEFT_HIP] = { x: 0.5, y: hipY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_HIP] = { x: 0.5, y: hipY, z: 0, visibility: 0 };

  const kneeX = options.thighDrift ? 0.62 : 0.5;
  const kneeY = hipY + femurLength;
  lm[POSE_LANDMARKS.LEFT_KNEE] = { x: kneeX, y: kneeY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_KNEE] = { x: 0.5, y: kneeY, z: 0, visibility: 0 };

  const angleRad = ((180 - kneeAngleDeg) * Math.PI) / 180;
  const ankleX = kneeX - tibiaLength * Math.sin(angleRad);
  const ankleY = kneeY + tibiaLength * Math.cos(angleRad);
  lm[POSE_LANDMARKS.LEFT_ANKLE] = { x: ankleX, y: ankleY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_ANKLE] = { x: 0.5, y: kneeY + tibiaLength, z: 0, visibility: 0 };

  return lm;
}

/**
 * Synthetic pose for Neck Lateral Flexion.
 */
function createSyntheticNeckTiltPose(
  tiltDeg: number,
  options: { shoulderHike?: boolean; visibility?: number } = {}
): NormalizedLandmark[] {
  const lm = createEmptyLandmarks();
  const vis = options.visibility ?? 0.95;

  const shoulderY = 0.45;
  const lShoulderY = shoulderY - (options.shoulderHike ? 0.08 : 0);
  lm[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.38, y: lShoulderY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 0.62, y: shoulderY, z: 0, visibility: vis };

  const midShoulderX = 0.5;
  const midShoulderY = (lShoulderY + shoulderY) / 2;
  const neckLength = 0.16;

  const rad = (tiltDeg * Math.PI) / 180;
  const noseX = midShoulderX + neckLength * Math.sin(rad);
  const noseY = midShoulderY - neckLength * Math.cos(rad);

  lm[POSE_LANDMARKS.NOSE] = { x: noseX, y: noseY, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.LEFT_EAR] = { x: noseX - 0.04, y: noseY - 0.02, z: 0, visibility: vis };
  lm[POSE_LANDMARKS.RIGHT_EAR] = { x: noseX + 0.04, y: noseY - 0.02, z: 0, visibility: vis };

  return lm;
}

/**
 * Helper to feed multiple consecutive frames to let EMA filter converge realistically.
 */
function feedPose(
  analyzer: any,
  pose: NormalizedLandmark[],
  startMs: number,
  count: number = 4,
  stepMs: number = 100
) {
  let result: any;
  for (let i = 0; i < count; i++) {
    result = analyzer.processFrame(pose, startMs + i * stepMs);
  }
  return result;
}

describe('Shoulder Abduction Exercise Rules Engine', () => {
  let analyzer: ShoulderAbductionAnalyzer;

  beforeEach(() => {
    analyzer = new ShoulderAbductionAnalyzer();
  });

  it('detects and confirms starting position when held steady at baseline (~15°)', () => {
    const pose = createSyntheticShoulderPose(15);

    // Initial frame
    const r1 = analyzer.processFrame(pose, 100);
    expect(r1.phase).toBe('STARTING_CHECK');
    expect(r1.trackingQuality).toBe('HIGH');
    expect(r1.isStartingPositionConfirmed).toBe(false);

    // After holding steady for 500ms
    const r2 = analyzer.processFrame(pose, 600);
    expect(r2.phase).toBe('STARTING_CONFIRMED');
    expect(r2.isStartingPositionConfirmed).toBe(true);
    expect(r2.feedback.cue).toContain('Starting position confirmed');
  });

  it('progresses through concentric raising, peak hold, eccentric descent, and counts valid repetition', () => {
    // 1. Establish starting position (100ms - 600ms)
    feedPose(analyzer, createSyntheticShoulderPose(15), 100, 5, 100);
    const ready = analyzer.processFrame(createSyntheticShoulderPose(15), 600);
    expect(ready.phase).toBe('STARTING_CONFIRMED');

    // 2. Concentric Phase (800ms - 1500ms): Arm elevates from 20° to 85°
    const conc = feedPose(analyzer, createSyntheticShoulderPose(45), 800, 3, 100);
    expect(conc.phase).toBe('CONCENTRIC');
    expect(conc.repCount).toBe(0);

    feedPose(analyzer, createSyntheticShoulderPose(70), 1200, 3, 100);

    // 3. Peak Inflection & Hold (1600ms - 3000ms): Arm reaches 90° target
    const peak = feedPose(analyzer, createSyntheticShoulderPose(90), 1600, 4, 100);
    expect(peak.phase).toBe('INFLECTION_HOLD');

    const held = analyzer.processFrame(createSyntheticShoulderPose(90), 2700);
    expect(held.holdElapsedSec).toBeGreaterThanOrEqual(1.0);

    // 4. Eccentric Descent (3200ms - 4200ms): Arm lowers from 90° back to 15°
    const desc = feedPose(analyzer, createSyntheticShoulderPose(50), 3200, 3, 100);
    expect(desc.phase).toBe('ECCENTRIC');

    feedPose(analyzer, createSyntheticShoulderPose(30), 3800, 3, 100);

    // 5. Completion: Arm reaches resting baseline (~15°)
    feedPose(analyzer, createSyntheticShoulderPose(15), 4400, 3, 100);
    const finish = analyzer.processFrame(createSyntheticShoulderPose(15), 4700);
    expect(finish.phase).toBe('REP_COMPLETED');
    expect(finish.repCount).toBe(1);
    expect(finish.completedReps).toHaveLength(1);
    expect(finish.completedReps[0].peakAngle).toBeGreaterThanOrEqual(85);
    expect(finish.completedReps[0].isTargetReached).toBe(true);
  });

  it('rejects jitter and micro-movements below minimum ROM threshold', () => {
    feedPose(analyzer, createSyntheticShoulderPose(15), 100, 5, 100);

    // Small nervous twitch from 15° to 25° (delta = 10°, below minRomThreshold of 35°)
    feedPose(analyzer, createSyntheticShoulderPose(25), 800, 3, 100);
    feedPose(analyzer, createSyntheticShoulderPose(28), 1200, 3, 100);
    const finish = feedPose(analyzer, createSyntheticShoulderPose(15), 2500, 5, 100);

    expect(finish.repCount).toBe(0);
    expect(finish.completedReps).toHaveLength(0);
  });

  it('prevents duplicate rep counts when remaining in baseline resting position', () => {
    // Complete 1 rep
    feedPose(analyzer, createSyntheticShoulderPose(15), 100, 5, 100);
    feedPose(analyzer, createSyntheticShoulderPose(45), 800, 3, 100);
    feedPose(analyzer, createSyntheticShoulderPose(70), 1200, 3, 100);
    feedPose(analyzer, createSyntheticShoulderPose(90), 1600, 4, 100);
    feedPose(analyzer, createSyntheticShoulderPose(90), 2800, 3, 100);
    feedPose(analyzer, createSyntheticShoulderPose(50), 3200, 3, 100);
    feedPose(analyzer, createSyntheticShoulderPose(30), 3800, 3, 100);
    feedPose(analyzer, createSyntheticShoulderPose(15), 4400, 5, 100);

    expect(analyzer.processFrame(createSyntheticShoulderPose(15), 5000).repCount).toBe(1);

    // Multiple subsequent frames idling at 15°
    feedPose(analyzer, createSyntheticShoulderPose(15), 5200, 5, 100);
    const check = analyzer.processFrame(createSyntheticShoulderPose(15), 6000);
    expect(check.repCount).toBe(1);
  });

  it('detects incomplete ROM deviation and displays corrective cue', () => {
    feedPose(analyzer, createSyntheticShoulderPose(15), 100, 5, 100);

    // Elevate to ~60° (target is 90°), then user gives up and lowers early
    feedPose(analyzer, createSyntheticShoulderPose(40), 800, 3, 100);
    feedPose(analyzer, createSyntheticShoulderPose(60), 1200, 5, 100);
    const reversed = analyzer.processFrame(createSyntheticShoulderPose(25), 1800);

    expect(reversed.phase).toBe('ECCENTRIC');
    expect(reversed.activeDeviations.some((d) => d.code === 'INCOMPLETE_ROM')).toBe(true);
    expect(reversed.feedback.cue).toContain('Move slightly farther upward');
  });

  it('detects lateral trunk lean deviation during concentric elevation', () => {
    feedPose(analyzer, createSyntheticShoulderPose(15), 100, 5, 100);

    // Elevate with 15° spine lean
    feedPose(analyzer, createSyntheticShoulderPose(35, { trunkTiltDeg: 15 }), 800, 3, 100);
    const tilted = feedPose(analyzer, createSyntheticShoulderPose(60, { trunkTiltDeg: 16 }), 1200, 3, 100);

    expect(tilted.activeDeviations.some((d) => d.code === 'TRUNK_LEAN')).toBe(true);
    expect(tilted.feedback.cue).toContain('Keep torso upright');
  });

  it('handles missing landmarks and returns UNRELIABLE quality indicator without crashing', () => {
    // Frame with null landmarks
    const nullRes = analyzer.processFrame(null, 1000);
    expect(nullRes.trackingQuality).toBe('UNRELIABLE');
    expect(nullRes.feedback.cue).toBe('Unable to assess movement');

    // Frame with occluded shoulder landmark (vis < 0.5)
    const occluded = createSyntheticShoulderPose(45, { visibility: 0.2 });
    const occludedRes = analyzer.processFrame(occluded, 2000);
    expect(occludedRes.trackingQuality).toBe('UNRELIABLE');
    expect(occludedRes.feedback.cue).toBe('Unable to assess movement');
    expect(occludedRes.feedback.explanation).toContain('shoulder landmarks are not clearly visible');
  });
});

describe('Seated Knee Extension Exercise Rules Engine', () => {
  let analyzer: SeatedKneeExtensionAnalyzer;

  beforeEach(() => {
    analyzer = new SeatedKneeExtensionAnalyzer();
  });

  it('detects starting position and completes full repetition with terminal extension and hold', () => {
    // 1. Establish 90° seated resting posture
    feedPose(analyzer, createSyntheticKneePose(90), 100, 5, 100);
    const ready = analyzer.processFrame(createSyntheticKneePose(90), 600);
    expect(ready.phase).toBe('STARTING_CONFIRMED');

    // 2. Concentric Extension: 90° -> 175°
    const conc = feedPose(analyzer, createSyntheticKneePose(135), 800, 3, 100);
    expect(conc.phase).toBe('CONCENTRIC');

    // 3. Terminal Extension Hold (~175°)
    const peak = feedPose(analyzer, createSyntheticKneePose(175), 1400, 5, 100);
    expect(peak.phase).toBe('INFLECTION_HOLD');

    const held = analyzer.processFrame(createSyntheticKneePose(175), 3700);
    expect(held.holdElapsedSec).toBeGreaterThanOrEqual(1.9);

    // 4. Controlled Lowering: 175° -> 90°
    const desc = feedPose(analyzer, createSyntheticKneePose(135), 4200, 3, 100);
    expect(desc.phase).toBe('ECCENTRIC');

    feedPose(analyzer, createSyntheticKneePose(110), 4800, 3, 100);

    // 5. Completion at baseline (~90°)
    feedPose(analyzer, createSyntheticKneePose(90), 5400, 3, 100);
    const finish = analyzer.processFrame(createSyntheticKneePose(90), 5700);
    expect(finish.phase).toBe('REP_COMPLETED');
    expect(finish.repCount).toBe(1);
    expect(finish.completedReps[0].peakAngle).toBeGreaterThanOrEqual(170);
  });

  it('detects incomplete terminal extension (quadriceps lag)', () => {
    feedPose(analyzer, createSyntheticKneePose(90), 100, 5, 100);

    // Extends to only 145° (target is 175°), then drops
    feedPose(analyzer, createSyntheticKneePose(120), 800, 3, 100);
    feedPose(analyzer, createSyntheticKneePose(145), 1200, 5, 100);
    const reversed = analyzer.processFrame(createSyntheticKneePose(110), 1800);

    expect(reversed.phase).toBe('ECCENTRIC');
    expect(reversed.activeDeviations.some((d) => d.code === 'INCOMPLETE_EXTENSION')).toBe(true);
    expect(reversed.feedback.cue).toContain('Straighten your knee slightly further');
  });

  it('detects posterior slump deviation during knee extension', () => {
    feedPose(analyzer, createSyntheticKneePose(90), 100, 5, 100);

    // Extends while slumping backward
    feedPose(analyzer, createSyntheticKneePose(120, { posteriorSlump: true }), 800, 3, 100);
    const slumpRes = feedPose(analyzer, createSyntheticKneePose(145, { posteriorSlump: true }), 1200, 3, 100);
    expect(slumpRes.activeDeviations.some((d) => d.code === 'POSTERIOR_SLUMP')).toBe(true);
    expect(slumpRes.feedback.cue).toContain('Keep chest tall');
  });
});

describe('ExerciseAnalysisEngine Coordinator & Configuration', () => {
  let engine: ExerciseAnalysisEngine;

  beforeEach(() => {
    engine = new ExerciseAnalysisEngine('shoulder-abduction');
  });

  it('allows physiotherapist to dynamically adjust movement range parameters', () => {
    expect(engine.getConfig()?.targetInflectionAngle).toBe(90);

    // Adjust target angle to 110° and hold time to 2.5s for advanced progression
    engine.updateConfig({
      targetInflectionAngle: 110,
      targetHoldDurationSec: 2.5,
    });

    const updatedConfig = engine.getConfig();
    expect(updatedConfig?.targetInflectionAngle).toBe(110);
    expect(updatedConfig?.targetHoldDurationSec).toBe(2.5);
  });

  it('handles pause, resume, and session reset cleanly', () => {
    feedPose(engine, createSyntheticShoulderPose(15), 100, 5, 100);

    // Pause session
    engine.pause();
    const pausedRes = engine.processFrame(createSyntheticShoulderPose(45), 1000);
    expect(pausedRes.feedback.cue).toBe('Session Paused');

    // Resume session
    engine.resume();
    const resumedRes = engine.processFrame(createSyntheticShoulderPose(45), 1500);
    expect(resumedRes.feedback.cue).not.toBe('Session Paused');

    // Reset session
    engine.reset();
    const resetRes = engine.processFrame(createSyntheticShoulderPose(15), 2000);
    expect(resetRes.repCount).toBe(0);
    expect(resetRes.phase).toBe('STARTING_CHECK');
  });

  it('dynamically instantiates all 28 video-supported and experimental exercise analyzers', () => {
    const supportedIds = engine.getSupportedExerciseIds();
    expect(supportedIds.length).toBe(27);

    supportedIds.forEach((id) => {
      engine.setExercise(id);
      expect(engine.getActiveExerciseId()).toBe(id);
      expect(engine.getActiveAnalyzer()).not.toBeNull();
      const cfg = engine.getConfig();
      expect(cfg).not.toBeNull();
      if (id === 'supported-squat') {
        expect(cfg?.exerciseId).toBe('supported-squats');
      } else {
        expect(cfg?.exerciseId).toBe(id);
      }
    });
  });

  it('correctly reports unsupported exercises (e.g. instruction-only)', () => {
    expect(engine.isExerciseSupported('seated-ankle-circles')).toBe(false);
    expect(engine.isExerciseSupported('pelvic-tilts')).toBe(false);
    expect(engine.isExerciseSupported('non-existent-exercise')).toBe(false);

    engine.setExercise('seated-ankle-circles');
    expect(engine.getActiveAnalyzer()).toBeNull();
    expect(engine.getConfig()).toBeNull();
  });

  it('retains custom therapist configurations per exercise across switches', () => {
    engine.setExercise('shoulder-flexion', { targetInflectionAngle: 120 });
    expect(engine.getConfig()?.targetInflectionAngle).toBe(120);

    // Switch to another exercise
    engine.setExercise('elbow-flexion-extension', { targetInflectionAngle: 40 });
    expect(engine.getConfig()?.targetInflectionAngle).toBe(40);

    // Switch back to shoulder-flexion
    engine.setExercise('shoulder-flexion');
    expect(engine.getConfig()?.targetInflectionAngle).toBe(120);
  });
});

describe('Shoulder Forward Flexion Exercise Rules Engine', () => {
  let analyzer: ShoulderFlexionAnalyzer;

  beforeEach(() => {
    analyzer = new ShoulderFlexionAnalyzer();
  });

  it('detects starting position and completes full concentric/eccentric cycle with rep count', () => {
    // 1. Starting position (baseline ~15°)
    feedPose(analyzer, createSyntheticArmFlexionPose(15), 100, 5, 100);
    const ready = analyzer.processFrame(createSyntheticArmFlexionPose(15), 600);
    expect(ready.phase).toBe('STARTING_CONFIRMED');

    // 2. Concentric elevation: 15° -> 90°
    feedPose(analyzer, createSyntheticArmFlexionPose(45), 800, 3, 100);
    feedPose(analyzer, createSyntheticArmFlexionPose(70), 1100, 3, 100);

    // 3. Peak hold at 90°
    const peak = feedPose(analyzer, createSyntheticArmFlexionPose(90), 1400, 2, 100);
    expect(peak.phase).toBe('INFLECTION_HOLD');
    const held = analyzer.processFrame(createSyntheticArmFlexionPose(90), 2500);
    expect(held.phase).toBe('ECCENTRIC');

    // 4. Eccentric lowering: 90° -> 15°
    feedPose(analyzer, createSyntheticArmFlexionPose(50), 2800, 3, 100);
    feedPose(analyzer, createSyntheticArmFlexionPose(30), 3200, 3, 100);

    // 5. Completion
    feedPose(analyzer, createSyntheticArmFlexionPose(15), 3600, 4, 100);
    const finish = analyzer.processFrame(createSyntheticArmFlexionPose(15), 4100);
    expect(finish.repCount).toBe(1);
    expect(finish.completedReps).toHaveLength(1);
    expect(finish.completedReps[0].peakAngle).toBeGreaterThanOrEqual(80);
  });

  it('detects lumbar arch compensation when torso leans backward during elevation', () => {
    feedPose(analyzer, createSyntheticArmFlexionPose(15), 100, 5, 100);

    // Elevate with excessive lumbar extension
    feedPose(analyzer, createSyntheticArmFlexionPose(45, { trunkArch: true }), 800, 3, 100);
    const arched = feedPose(analyzer, createSyntheticArmFlexionPose(75, { trunkArch: true }), 1200, 3, 100);

    expect(arched.activeDeviations.some((d) => d.code === 'LUMBAR_HYPERLORDOSIS')).toBe(true);
    expect(arched.feedback.cue).toContain('Spine is arching backward');
  });

  it('handles occluded landmarks with UNRELIABLE quality indicator', () => {
    const occluded = createSyntheticArmFlexionPose(45, { visibility: 0.2 });
    const res = analyzer.processFrame(occluded, 1000);
    expect(res.trackingQuality).toBe('UNRELIABLE');
  });
});

describe('Elbow Flexion & Extension Rules Engine', () => {
  let analyzer: ElbowFlexionExtensionAnalyzer;

  beforeEach(() => {
    analyzer = new ElbowFlexionExtensionAnalyzer();
  });

  it('tracks decreasing angle curl from 160° extended to 50° flexed and returns for valid rep', () => {
    // 1. Starting posture: arm extended straight down (~160°)
    feedPose(analyzer, createSyntheticElbowPose(160), 100, 5, 100);
    const ready = analyzer.processFrame(createSyntheticElbowPose(160), 600);
    expect(ready.phase).toBe('STARTING_CONFIRMED');

    // 2. Concentric curl: angle decreases 160° -> 50°
    feedPose(analyzer, createSyntheticElbowPose(120), 800, 3, 100);
    feedPose(analyzer, createSyntheticElbowPose(80), 1100, 3, 100);

    // 3. Peak flex hold at 50°
    const peak = feedPose(analyzer, createSyntheticElbowPose(50), 1400, 2, 100);
    expect(peak.phase).toBe('INFLECTION_HOLD');
    const held = analyzer.processFrame(createSyntheticElbowPose(50), 2500);
    expect(held.phase).toBe('ECCENTRIC');

    // 4. Eccentric uncurling: 50° -> 160°
    feedPose(analyzer, createSyntheticElbowPose(100), 2800, 3, 100);
    feedPose(analyzer, createSyntheticElbowPose(140), 3200, 3, 100);

    // 5. Completion
    feedPose(analyzer, createSyntheticElbowPose(160), 3600, 4, 100);
    const finish = analyzer.processFrame(createSyntheticElbowPose(160), 4100);
    expect(finish.repCount).toBe(1);
    expect(finish.completedReps[0].peakAngle).toBeLessThanOrEqual(60);
  });

  it('detects incomplete flexion when curl reverses prematurely above 75°', () => {
    feedPose(analyzer, createSyntheticElbowPose(160), 100, 5, 100);

    // Curls only to 95° (target is 50°), then extends back
    feedPose(analyzer, createSyntheticElbowPose(120), 800, 3, 100);
    feedPose(analyzer, createSyntheticElbowPose(95), 1100, 4, 100);
    const reversed = analyzer.processFrame(createSyntheticElbowPose(130), 1700);

    expect(reversed.phase).toBe('ECCENTRIC');
    expect(reversed.activeDeviations.some((d) => d.code === 'INCOMPLETE_ROM')).toBe(true);
  });
});

describe('Standing Knee Flexion Rules Engine', () => {
  let analyzer: StandingKneeFlexionAnalyzer;

  beforeEach(() => {
    analyzer = new StandingKneeFlexionAnalyzer();
  });

  it('completes standing hamstring curl from 175° to 90° and returns', () => {
    // 1. Standing posture: knee straight (~175°)
    feedPose(analyzer, createSyntheticStandingKneePose(175), 100, 5, 100);
    const ready = analyzer.processFrame(createSyntheticStandingKneePose(175), 600);
    expect(ready.phase).toBe('STARTING_CONFIRMED');

    // 2. Concentric curl: 175° -> 90°
    feedPose(analyzer, createSyntheticStandingKneePose(135), 800, 3, 100);
    feedPose(analyzer, createSyntheticStandingKneePose(90), 1200, 4, 100);

    // 3. Peak hold
    const held = analyzer.processFrame(createSyntheticStandingKneePose(90), 2300);
    expect(held.phase).toBe('INFLECTION_HOLD');

    // 4. Eccentric lowering: 90° -> 175°
    feedPose(analyzer, createSyntheticStandingKneePose(135), 2600, 3, 100);

    // 5. Completion
    feedPose(analyzer, createSyntheticStandingKneePose(175), 3200, 4, 100);
    const finish = analyzer.processFrame(createSyntheticStandingKneePose(175), 3700);
    expect(finish.repCount).toBe(1);
  });

  it('detects thigh drifting forward deviation', () => {
    feedPose(analyzer, createSyntheticStandingKneePose(175), 100, 5, 100);

    // Curl with thigh drifting forward
    feedPose(analyzer, createSyntheticStandingKneePose(130, { thighDrift: true }), 800, 3, 100);
    const drifted = feedPose(analyzer, createSyntheticStandingKneePose(100, { thighDrift: true }), 1200, 3, 100);

    expect(drifted.activeDeviations.some((d) => d.code === 'POSTERIOR_SLUMP')).toBe(true);
    expect(drifted.feedback.cue).toContain('exercising thigh aligned');
  });
});

describe('Sit-to-Stand and Supported Squats Rules Engines', () => {
  it('SitToStand completes movement from seated (85°) to standing (170°) and back', () => {
    const analyzer = new SitToStandAnalyzer();

    // 1. Seated starting position (~85°)
    feedPose(analyzer, createSyntheticKneePose(85), 100, 5, 100);
    expect(analyzer.processFrame(createSyntheticKneePose(85), 600).phase).toBe('STARTING_CONFIRMED');

    // 2. Rising to standing (~170°)
    feedPose(analyzer, createSyntheticKneePose(130), 800, 3, 100);
    feedPose(analyzer, createSyntheticKneePose(170), 1200, 4, 100);

    // 3. Hold standing
    const held = analyzer.processFrame(createSyntheticKneePose(170), 2300);
    expect(held.phase).toBe('INFLECTION_HOLD');

    // 4. Sitting back down (~85°)
    feedPose(analyzer, createSyntheticKneePose(130), 2600, 3, 100);
    feedPose(analyzer, createSyntheticKneePose(85), 3200, 4, 100);

    const finish = analyzer.processFrame(createSyntheticKneePose(85), 3700);
    expect(finish.repCount).toBe(1);
  });

  it('SupportedSquats completes downward movement from standing (175°) to squat (95°) and back', () => {
    const analyzer = new SupportedSquatsAnalyzer();

    // 1. Standing starting position (~175°)
    feedPose(analyzer, createSyntheticKneePose(175), 100, 5, 100);
    expect(analyzer.processFrame(createSyntheticKneePose(175), 600).phase).toBe('STARTING_CONFIRMED');

    // 2. Descending to squat (~95°)
    feedPose(analyzer, createSyntheticKneePose(135), 800, 3, 100);
    const peak = feedPose(analyzer, createSyntheticKneePose(95), 1200, 2, 100);
    expect(peak.phase).toBe('INFLECTION_HOLD');

    // 3. Hold bottom and transition
    const held = analyzer.processFrame(createSyntheticKneePose(95), 2300);
    expect(held.phase).toBe('ECCENTRIC');

    // 4. Rising back to standing (~175°)
    feedPose(analyzer, createSyntheticKneePose(135), 2600, 3, 100);
    feedPose(analyzer, createSyntheticKneePose(175), 3200, 4, 100);

    const finish = analyzer.processFrame(createSyntheticKneePose(175), 3700);
    expect(finish.repCount).toBe(1);
  });

  it('SupportedSquats detects EXCESSIVE_FORWARD_LEAN posture error during squat', () => {
    const analyzer = new SupportedSquatsAnalyzer();
    // Confirmed starting position
    feedPose(analyzer, createSyntheticKneePose(175), 100, 5, 100);

    // Create a squat pose with excessive forward trunk lean
    const squatPose = createSyntheticKneePose(95);
    // Move shoulder far forward and down relative to hip
    const hipX = squatPose[POSE_LANDMARKS.LEFT_HIP].x;
    const hipY = squatPose[POSE_LANDMARKS.LEFT_HIP].y;
    squatPose[POSE_LANDMARKS.LEFT_SHOULDER] = {
      x: hipX + 0.35,
      y: hipY - 0.12,
      z: 0,
      visibility: 0.95,
    };

    feedPose(analyzer, squatPose, 800, 3, 100);
    const result = analyzer.processFrame(squatPose, 1200);

    expect(result.activeDeviations.some((d) => d.code === 'EXCESSIVE_FORWARD_LEAN')).toBe(true);
    expect(result.feedback.cue).toContain('back straight');
  });

  it('SupportedSquats detects KNEE_VALGUS when knees collapse inward', () => {
    const analyzer = new SupportedSquatsAnalyzer();
    feedPose(analyzer, createSyntheticKneePose(175), 100, 5, 100);

    // Create squat pose with collapsed knees (knee width < 0.72 of hip width)
    const valgusPose = createSyntheticKneePose(95);
    valgusPose[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.4, y: 0.2, z: 0, visibility: 0.95 };
    valgusPose[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 0.6, y: 0.2, z: 0, visibility: 0.95 };
    valgusPose[POSE_LANDMARKS.LEFT_HIP] = { x: 0.4, y: 0.5, z: 0, visibility: 0.95 };
    valgusPose[POSE_LANDMARKS.RIGHT_HIP] = { x: 0.6, y: 0.5, z: 0, visibility: 0.95 }; // hip width = 0.20
    valgusPose[POSE_LANDMARKS.LEFT_KNEE] = { x: 0.46, y: 0.65, z: 0, visibility: 0.95 };
    valgusPose[POSE_LANDMARKS.RIGHT_KNEE] = { x: 0.54, y: 0.65, z: 0, visibility: 0.95 }; // knee width = 0.08 < 0.144
    valgusPose[POSE_LANDMARKS.LEFT_ANKLE] = { x: 0.4, y: 0.85, z: 0, visibility: 0.95 };
    valgusPose[POSE_LANDMARKS.RIGHT_ANKLE] = { x: 0.6, y: 0.85, z: 0, visibility: 0.95 }; // ankle width = 0.20

    feedPose(analyzer, valgusPose, 800, 3, 100);
    const result = analyzer.processFrame(valgusPose, 1200);

    expect(result.activeDeviations.some((d) => d.code === 'KNEE_VALGUS')).toBe(true);
    expect(result.feedback.cue).toContain('tracking over your toes');
  });
});

describe('Neck Lateral Flexion Rules Engine', () => {
  let analyzer: NeckLateralFlexionAnalyzer;

  beforeEach(() => {
    analyzer = new NeckLateralFlexionAnalyzer();
  });

  it('tracks coronal head tilt from upright 0° to 35° and back with valid rep count', () => {
    // 1. Neutral starting position (0°)
    feedPose(analyzer, createSyntheticNeckTiltPose(0), 100, 5, 100);
    expect(analyzer.processFrame(createSyntheticNeckTiltPose(0), 600).phase).toBe('STARTING_CONFIRMED');

    // 2. Concentric side tilt: 0° -> 35°
    feedPose(analyzer, createSyntheticNeckTiltPose(18), 800, 3, 100);
    const peak = feedPose(analyzer, createSyntheticNeckTiltPose(35), 1200, 2, 100);
    expect(peak.phase).toBe('INFLECTION_HOLD');

    // 3. Hold and return
    feedPose(analyzer, createSyntheticNeckTiltPose(15), 2600, 3, 100);
    feedPose(analyzer, createSyntheticNeckTiltPose(0), 3200, 4, 100);

    const finish = analyzer.processFrame(createSyntheticNeckTiltPose(0), 3700);
    expect(finish.repCount).toBe(1);
  });

  it('detects shoulder hike compensation when shoulder rises toward tilting ear', () => {
    feedPose(analyzer, createSyntheticNeckTiltPose(0), 100, 5, 100);

    // Tilt with shoulder hiking
    feedPose(analyzer, createSyntheticNeckTiltPose(18, { shoulderHike: true }), 800, 3, 100);
    const hiked = feedPose(analyzer, createSyntheticNeckTiltPose(30, { shoulderHike: true }), 1200, 3, 100);

    expect(hiked.activeDeviations.some((d) => d.code === 'SHOULDER_HIKE')).toBe(true);
    expect(hiked.feedback.cue).toContain('Keep both shoulders relaxed down');
  });
});
