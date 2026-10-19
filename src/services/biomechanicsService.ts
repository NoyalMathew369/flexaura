export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D extends Point2D {
  z: number;
}

/**
 * Calculates the interior angle (in degrees) at vertex B given three 2D points A, B, C.
 * Returns angle between [0, 180] degrees.
 */
export function calculate2DAngle(a: Point2D, b: Point2D, c: Point2D): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };

  const dot = v1.x * v2.x + v1.y * v2.y;
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

  if (mag1 === 0 || mag2 === 0) return 0;

  let cosTheta = dot / (mag1 * mag2);
  // Guard against floating point inaccuracies beyond [-1, 1]
  cosTheta = Math.max(-1, Math.min(1, cosTheta));

  const rad = Math.acos(cosTheta);
  return (rad * 180) / Math.PI;
}

/**
 * Calculates the 3D angle (in degrees) at vertex B given three 3D points A, B, C.
 */
export function calculate3DAngle(a: Point3D, b: Point3D, c: Point3D): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  const v2 = { x: c.x - b.x, y: c.y - b.y, z: c.z - b.z };

  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);

  if (mag1 === 0 || mag2 === 0) return 0;

  let cosTheta = dot / (mag1 * mag2);
  cosTheta = Math.max(-1, Math.min(1, cosTheta));

  const rad = Math.acos(cosTheta);
  return (rad * 180) / Math.PI;
}

/**
 * Exponential Moving Average (EMA) filter to smooth real-time joint angles
 * alpha = 0: no update; alpha = 1: no smoothing (raw value).
 */
export function applyEmaFilter(currentValue: number, previousValue: number, alpha: number = 0.35): number {
  const boundedAlpha = Math.max(0, Math.min(1, alpha));
  return boundedAlpha * currentValue + (1 - boundedAlpha) * previousValue;
}

/**
 * Normalizes an angle into degrees or radians
 */
export function formatAngle(degrees: number, unit: 'DEGREES' | 'RADIANS' = 'DEGREES'): string {
  if (unit === 'RADIANS') {
    const rad = (degrees * Math.PI) / 180;
    return `${rad.toFixed(2)} rad`;
  }
  return `${Math.round(degrees)}°`;
}
