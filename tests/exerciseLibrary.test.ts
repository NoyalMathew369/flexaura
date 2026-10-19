import { describe, it, expect } from 'vitest';
import { EXERCISE_DEFINITIONS } from '../src/data/exerciseDefinitions';
import { BodyArea, MonitoringSupportStatus, ExerciseDifficulty } from '../src/types/exercise';

describe('Flexaura Exercise Library & Clinical Metadata', () => {
  it('contains all 30 clinical exercise protocols across 3 groups', () => {
    expect(EXERCISE_DEFINITIONS.length).toBe(30);

    const shoulderAndArm = EXERCISE_DEFINITIONS.filter(
      (e) => e.bodyArea === 'SHOULDER_AND_ARM'
    );
    const legAndKnee = EXERCISE_DEFINITIONS.filter(
      (e) => e.bodyArea === 'LEG_AND_KNEE'
    );
    const mobility = EXERCISE_DEFINITIONS.filter(
      (e) => e.bodyArea === 'MOBILITY'
    );

    expect(shoulderAndArm.length).toBe(10);
    expect(legAndKnee.length).toBe(10);
    expect(mobility.length).toBe(10);
  });

  it('includes all 10 specified Upper Body and Shoulder exercises', () => {
    const requiredIds = [
      'shoulder-abduction',
      'shoulder-flexion',
      'shoulder-extension',
      'shoulder-external-rotation',
      'shoulder-internal-rotation',
      'elbow-flexion-extension',
      'wrist-flexion-extension',
      'scapular-retraction',
      'cross-body-shoulder',
      'wall-slides',
    ];

    requiredIds.forEach((id) => {
      const found = EXERCISE_DEFINITIONS.find((e) => e.id === id);
      expect(found).toBeDefined();
      expect(found?.bodyArea).toBe('SHOULDER_AND_ARM');
    });
  });

  it('includes all 10 specified Lower Body and Knee exercises', () => {
    const requiredIds = [
      'seated-knee-extension',
      'standing-knee-flexion',
      'straight-leg-raise',
      'standing-hip-abduction',
      'standing-hip-extension',
      'sit-to-stand',
      'supported-squats',
      'supported-heel-raise',
      'marching-in-place',
      'step-up-down',
    ];

    requiredIds.forEach((id) => {
      const found = EXERCISE_DEFINITIONS.find((e) => e.id === id);
      expect(found).toBeDefined();
      expect(found?.bodyArea).toBe('LEG_AND_KNEE');
    });
  });

  it('includes all 10 specified Ankle and Mobility exercises', () => {
    const requiredIds = [
      'ankle-dorsi-plantarflexion',
      'heel-to-toe-rocking',
      'seated-ankle-circles',
      'seated-trunk-rotation',
      'pelvic-tilts',
      'gentle-neck-rotation',
      'neck-lateral-flexion',
      'seated-marching',
      'knee-lifts',
      'standing-weight-shifts',
    ];

    requiredIds.forEach((id) => {
      const found = EXERCISE_DEFINITIONS.find((e) => e.id === id);
      expect(found).toBeDefined();
      expect(found?.bodyArea).toBe('MOBILITY');
    });
  });

  it('verifies that each exercise has complete clinical setup, camera guidance, and safety rules', () => {
    const uniqueIds = new Set<string>();
    const uniqueCodes = new Set<string>();

    EXERCISE_DEFINITIONS.forEach((ex) => {
      // Uniqueness
      expect(uniqueIds.has(ex.id)).toBe(false);
      expect(uniqueCodes.has(ex.code)).toBe(false);
      uniqueIds.add(ex.id);
      uniqueCodes.add(ex.code);

      // Step-by-step instructions
      expect(ex.steps.length).toBeGreaterThanOrEqual(2);
      ex.steps.forEach((s) => {
        expect(s.instruction.length).toBeGreaterThan(10);
      });

      // Camera guidance & space setup
      expect(ex.cameraGuidance.recommendedDistance).toBeDefined();
      expect(ex.cameraGuidance.cameraHeight).toBeDefined();
      expect(['FRONTAL_CORONAL', 'SAGITTAL_LATERAL', 'OBLIQUE_45']).toContain(
        ex.cameraGuidance.viewPlane
      );
      expect(ex.cameraGuidance.spaceRequirement).toBeDefined();

      // Landmarks & Angle specifications
      expect(ex.landmarks.primaryJointName).toBeDefined();
      expect(ex.landmarks.vertexLandmark).toBeDefined();
      expect(ex.baselineAngleDegrees).toBeGreaterThanOrEqual(0);
      expect(ex.targetInflectionDegrees).toBeGreaterThanOrEqual(0);

      // Safety and stop conditions
      expect(ex.safety.stopConditions.length).toBeGreaterThanOrEqual(1);

      // Compensatory movements & corrective cues
      expect(ex.compensatoryMovements.length).toBeGreaterThanOrEqual(1);
      ex.compensatoryMovements.forEach((cm) => {
        expect(cm.correctiveCue.length).toBeGreaterThan(5);
        expect(cm.warningText.length).toBeGreaterThan(5);
      });

      // Explicit implementation status
      expect(['CAMERA_SUPPORTED', 'EXPERIMENTAL', 'INSTRUCTION_ONLY', 'SENSOR_SUPPORTED']).toContain(
        ex.monitoringSupport
      );
    });
  });

  describe('Filtering and Lookup logic', () => {
    it('correctly filters exercises by Body Area', () => {
      const filterByArea = (area: BodyArea) =>
        EXERCISE_DEFINITIONS.filter((e) => e.bodyArea === area);

      expect(filterByArea('SHOULDER_AND_ARM').length).toBe(10);
      expect(filterByArea('LEG_AND_KNEE').length).toBe(10);
      expect(filterByArea('MOBILITY').length).toBe(10);
    });

    it('correctly filters exercises by Monitoring Support', () => {
      const cameraSupported = EXERCISE_DEFINITIONS.filter(
        (e) => e.monitoringSupport === 'CAMERA_SUPPORTED'
      );
      const experimental = EXERCISE_DEFINITIONS.filter(
        (e) => e.monitoringSupport === 'EXPERIMENTAL'
      );
      const instructionOnly = EXERCISE_DEFINITIONS.filter(
        (e) => e.monitoringSupport === 'INSTRUCTION_ONLY'
      );

      // Verify that not all exercises are marked camera-supported (honest implementation status)
      expect(cameraSupported.length).toBeGreaterThan(0);
      expect(experimental.length).toBeGreaterThan(0);
      expect(instructionOnly.length).toBeGreaterThan(0);
      expect(cameraSupported.length + experimental.length + instructionOnly.length).toBe(30);
    });

    it('searches exercises by query string (case-insensitive substring match)', () => {
      const search = (q: string) =>
        EXERCISE_DEFINITIONS.filter(
          (e) =>
            e.name.toLowerCase().includes(q.toLowerCase()) ||
            e.code.toLowerCase().includes(q.toLowerCase()) ||
            e.primaryJoint.toLowerCase().includes(q.toLowerCase())
        );

      expect(search('Shoulder').length).toBeGreaterThanOrEqual(3);
      expect(search('Knee').length).toBeGreaterThanOrEqual(2);
      expect(search('PT-SA-01').length).toBe(1);
      expect(search('PT-SA-01')[0].name).toBe('Shoulder Abduction (Scaption)');
      expect(search('NonExistentTerm').length).toBe(0);
    });
  });
});
