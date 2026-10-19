import { describe, it, expect } from 'vitest';
import { EXERCISE_DEFINITIONS } from '../src/data/exerciseDefinitions';

describe('Exercise Definition Registry Integrity', () => {
  it('contains at least 6 verified clinical movement protocols', () => {
    expect(EXERCISE_DEFINITIONS.length).toBeGreaterThanOrEqual(6);
  });

  it('ensures each exercise has a unique ID and code', () => {
    const ids = new Set();
    const codes = new Set();

    EXERCISE_DEFINITIONS.forEach((ex) => {
      expect(ids.has(ex.id)).toBe(false);
      expect(codes.has(ex.code)).toBe(false);
      ids.add(ex.id);
      codes.add(ex.code);
    });
  });

  it('validates angular constraints and cadence rules', () => {
    EXERCISE_DEFINITIONS.forEach((ex) => {
      expect(ex.baselineAngleDegrees).toBeGreaterThanOrEqual(0);
      expect(ex.baselineAngleDegrees).toBeLessThanOrEqual(180);

      expect(ex.targetInflectionDegrees).toBeGreaterThanOrEqual(0);
      expect(ex.targetInflectionDegrees).toBeLessThanOrEqual(180);

      expect(ex.toleranceAngleDegrees).toBeGreaterThan(0);
      expect(ex.recommendedConcentricSec).toBeGreaterThan(0);
      expect(ex.recommendedEccentricSec).toBeGreaterThan(0);

      expect(ex.compensatoryMovements.length).toBeGreaterThan(0);
    });
  });
});
