import { describe, it, expect } from 'vitest';
import {
  calculate2DAngle,
  calculate3DAngle,
  applyEmaFilter,
  formatAngle
} from '../src/services/biomechanicsService';

describe('Biomechanics & Vector Geometry Engine', () => {
  it('correctly calculates a 90-degree right angle (e.g., 90° elbow bend)', () => {
    // Vertex at (0, 0)
    // Point A at (0, 1) [upper arm along Y-axis]
    // Point C at (1, 0) [forearm along X-axis]
    const a = { x: 0, y: 1 };
    const b = { x: 0, y: 0 };
    const c = { x: 1, y: 0 };

    const angle = calculate2DAngle(a, b, c);
    expect(Math.round(angle)).toBe(90);
  });

  it('correctly calculates a 180-degree straight line (full limb extension)', () => {
    const a = { x: 0, y: 1 };
    const b = { x: 0, y: 0 };
    const c = { x: 0, y: -1 };

    const angle = calculate2DAngle(a, b, c);
    expect(Math.round(angle)).toBe(180);
  });

  it('correctly calculates acute 45-degree angle', () => {
    const a = { x: 1, y: 0 };
    const b = { x: 0, y: 0 };
    const c = { x: 1, y: 1 };

    const angle = calculate2DAngle(a, b, c);
    expect(Math.round(angle)).toBe(45);
  });

  it('handles degenerate / zero-magnitude vectors gracefully without crashing', () => {
    const a = { x: 0, y: 0 };
    const b = { x: 0, y: 0 };
    const c = { x: 1, y: 0 };

    const angle = calculate2DAngle(a, b, c);
    expect(angle).toBe(0);
  });

  it('calculates 3D orthogonal angle accurately', () => {
    const a = { x: 0, y: 1, z: 0 };
    const b = { x: 0, y: 0, z: 0 };
    const c = { x: 0, y: 0, z: 1 };

    const angle = calculate3DAngle(a, b, c);
    expect(Math.round(angle)).toBe(90);
  });

  it('smooths real-time jitter using Exponential Moving Average', () => {
    const prev = 90;
    const current = 100;
    // alpha = 0.5 => 0.5 * 100 + 0.5 * 90 = 95
    const smoothed = applyEmaFilter(current, prev, 0.5);
    expect(smoothed).toBe(95);

    // alpha = 0 => should remain prev value
    expect(applyEmaFilter(120, 90, 0)).toBe(90);

    // alpha = 1 => should take current value
    expect(applyEmaFilter(120, 90, 1)).toBe(120);
  });

  it('formats angles cleanly into degrees and radians', () => {
    expect(formatAngle(90, 'DEGREES')).toBe('90°');
    expect(formatAngle(180, 'RADIANS')).toBe('3.14 rad');
  });
});
