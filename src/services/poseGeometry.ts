import {
  NormalizedLandmark,
  POSE_LANDMARKS,
  JointAngleResult,
  VisionGuidance
} from '../types/vision';
import { calculate2DAngle, applyEmaFilter } from './biomechanicsService';

const VISIBILITY_THRESHOLD = 0.5;

/**
 * Checks if landmark is present with adequate confidence.
 */
export function isLandmarkReliable(
  landmark?: NormalizedLandmark,
  minVisibility: number = VISIBILITY_THRESHOLD
): boolean {
  if (!landmark) return false;
  // If visibility is undefined (e.g. some web models), check coordinate bounds
  if (landmark.visibility === undefined && landmark.presence === undefined) {
    return landmark.x >= 0 && landmark.x <= 1 && landmark.y >= 0 && landmark.y <= 1;
  }
  const score = landmark.visibility ?? landmark.presence ?? 0;
  return score >= minVisibility;
}

/**
 * Computes Shoulder Abduction angle from landmarks.
 * Vertex is Shoulder; proximal is Hip; distal is Elbow.
 */
export function calculateShoulderAbductionAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  if (!landmarks || landmarks.length < 33) return null;

  const leftShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const leftElbow = landmarks[POSE_LANDMARKS.LEFT_ELBOW];
  const leftHip = landmarks[POSE_LANDMARKS.LEFT_HIP];

  const rightShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const rightElbow = landmarks[POSE_LANDMARKS.RIGHT_ELBOW];
  const rightHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];

  const leftValid =
    isLandmarkReliable(leftShoulder) &&
    isLandmarkReliable(leftElbow) &&
    isLandmarkReliable(leftHip);

  const rightValid =
    isLandmarkReliable(rightShoulder) &&
    isLandmarkReliable(rightElbow) &&
    isLandmarkReliable(rightHip);

  if (!leftValid && !rightValid) return null;

  let activeSide: 'Left' | 'Right' = 'Left';
  let vertex = leftShoulder;
  let proximal = leftHip;
  let distal = leftElbow;

  if (leftValid && rightValid) {
    // Determine active arm by larger elevation from neutral vertical
    const leftRaw = calculate2DAngle(leftHip, leftShoulder, leftElbow);
    const rightRaw = calculate2DAngle(rightHip, rightShoulder, rightElbow);

    if (rightRaw > leftRaw) {
      activeSide = 'Right';
      vertex = rightShoulder;
      proximal = rightHip;
      distal = rightElbow;
    }
  } else if (rightValid) {
    activeSide = 'Right';
    vertex = rightShoulder;
    proximal = rightHip;
    distal = rightElbow;
  }

  const rawDegrees = calculate2DAngle(proximal, vertex, distal);
  const smoothed =
    previousSmoothedAngle !== undefined
      ? applyEmaFilter(rawDegrees, previousSmoothedAngle, 0.4)
      : rawDegrees;

  const minScore = Math.min(
    vertex.visibility ?? 1,
    proximal.visibility ?? 1,
    distal.visibility ?? 1
  );

  return {
    exerciseId: 'shoulder-abduction',
    jointName: 'Glenohumeral (Shoulder)',
    side: activeSide,
    angleDegrees: Math.round(smoothed * 10) / 10,
    rawAngleDegrees: Math.round(rawDegrees * 10) / 10,
    confidence: Math.round(minScore * 100) / 100,
    isReliable: true,
    activeLandmarks: {
      vertex,
      proximal,
      distal,
    },
  };
}

/**
 * Computes Seated Knee Extension angle from landmarks.
 * Vertex is Knee; proximal is Hip; distal is Ankle.
 * Typically monitored in lateral/sagittal profile view.
 */
export function calculateSeatedKneeExtensionAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  if (!landmarks || landmarks.length < 33) return null;

  const leftHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
  const leftKnee = landmarks[POSE_LANDMARKS.LEFT_KNEE];
  const leftAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];

  const rightHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
  const rightKnee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
  const rightAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];

  const leftScore =
    (leftHip?.visibility ?? 0) + (leftKnee?.visibility ?? 0) + (leftAnkle?.visibility ?? 0);
  const rightScore =
    (rightHip?.visibility ?? 0) + (rightKnee?.visibility ?? 0) + (rightAnkle?.visibility ?? 0);

  const leftValid =
    isLandmarkReliable(leftHip) &&
    isLandmarkReliable(leftKnee) &&
    isLandmarkReliable(leftAnkle);

  const rightValid =
    isLandmarkReliable(rightHip) &&
    isLandmarkReliable(rightKnee) &&
    isLandmarkReliable(rightAnkle);

  if (!leftValid && !rightValid) return null;

  let activeSide: 'Left' | 'Right' = 'Left';
  let vertex = leftKnee;
  let proximal = leftHip;
  let distal = leftAnkle;

  // In lateral profile, pick the leg with higher visibility sum (closer to camera)
  if (rightValid && (!leftValid || rightScore > leftScore)) {
    activeSide = 'Right';
    vertex = rightKnee;
    proximal = rightHip;
    distal = rightAnkle;
  }

  const rawDegrees = calculate2DAngle(proximal, vertex, distal);
  const smoothed =
    previousSmoothedAngle !== undefined
      ? applyEmaFilter(rawDegrees, previousSmoothedAngle, 0.4)
      : rawDegrees;

  const minScore = Math.min(
    vertex.visibility ?? 1,
    proximal.visibility ?? 1,
    distal.visibility ?? 1
  );

  return {
    exerciseId: 'seated-knee-extension',
    jointName: 'Tibiofemoral (Knee)',
    side: activeSide,
    angleDegrees: Math.round(smoothed * 10) / 10,
    rawAngleDegrees: Math.round(rawDegrees * 10) / 10,
    confidence: Math.round(minScore * 100) / 100,
    isReliable: true,
    activeLandmarks: {
      vertex,
      proximal,
      distal,
    },
  };
}

/**
 * Evaluates setup conditions and framing to provide clinical feedback.
 */
export function evaluateVisionGuidance(
  landmarks: NormalizedLandmark[] | null,
  exerciseId: string
): VisionGuidance {
  if (!landmarks || landmarks.length === 0) {
    return {
      code: 'NO_PERSON',
      title: 'No Person Detected',
      message: 'Position yourself in front of the camera so your body is clearly visible.',
      actionCue: 'Step into the camera frame and ensure adequate lighting.',
      severity: 'alert',
    };
  }

  const nose = landmarks[POSE_LANDMARKS.NOSE];
  const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
  const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];

  const upperBodyVisible =
    isLandmarkReliable(nose, 0.3) &&
    (isLandmarkReliable(lShoulder, 0.4) || isLandmarkReliable(rShoulder, 0.4));

  if (!upperBodyVisible) {
    return {
      code: 'LOW_CONFIDENCE',
      title: 'Upper Body Partially Occluded',
      message: 'Your head or shoulders are not clearly detected.',
      actionCue: 'Adjust lighting and face the camera lens.',
      severity: 'warning',
    };
  }

  // Check if standing too close (e.g. shoulders take up > 70% of frame width)
  if (lShoulder && rShoulder && Math.abs(lShoulder.x - rShoulder.x) > 0.65) {
    return {
      code: 'STEP_BACK',
      title: 'Standing Too Close to Camera',
      message: 'Your body is filling too much of the screen.',
      actionCue: 'Step back 1 to 2 paces (approx. 2 meters / 6 feet).',
      severity: 'warning',
    };
  }

  // Exercise-specific checks
  if (exerciseId === 'shoulder-abduction') {
    const lArmOk =
      isLandmarkReliable(lShoulder) &&
      isLandmarkReliable(landmarks[POSE_LANDMARKS.LEFT_ELBOW]) &&
      isLandmarkReliable(lHip);
    const rArmOk =
      isLandmarkReliable(rShoulder) &&
      isLandmarkReliable(landmarks[POSE_LANDMARKS.RIGHT_ELBOW]) &&
      isLandmarkReliable(rHip);

    if (!lArmOk && !rArmOk) {
      return {
        code: 'SHOULDER_OCCLUDED',
        title: 'Arm Landmarks Occluded',
        message: 'Cannot detect shoulder, elbow, and hip on either side.',
        actionCue: 'Ensure both arms have lateral space and are not hidden behind furniture.',
        severity: 'warning',
      };
    }
  }

  if (exerciseId === 'seated-knee-extension') {
    const lLegOk =
      isLandmarkReliable(lHip) &&
      isLandmarkReliable(landmarks[POSE_LANDMARKS.LEFT_KNEE]) &&
      isLandmarkReliable(landmarks[POSE_LANDMARKS.LEFT_ANKLE]);
    const rLegOk =
      isLandmarkReliable(rHip) &&
      isLandmarkReliable(landmarks[POSE_LANDMARKS.RIGHT_KNEE]) &&
      isLandmarkReliable(landmarks[POSE_LANDMARKS.RIGHT_ANKLE]);

    if (!lLegOk && !rLegOk) {
      return {
        code: 'LEG_OCCLUDED',
        title: 'Lower Extremity Occluded',
        message: 'Cannot see full hip, knee, and ankle segment.',
        actionCue: 'Position camera at 90° side profile so your leg is visible from hip to ankle.',
        severity: 'warning',
      };
    }
  }

  return {
    code: 'OPTIMAL',
    title: 'Optimal Camera Framing',
    message: 'Body landmarks locked. Ready for movement tracking.',
    severity: 'success',
  };
}

/**
 * Computes Shoulder Forward Flexion angle from landmarks.
 * Vertex is Shoulder; proximal is Hip; distal is Elbow.
 * Sagittal / lateral view.
 */
export function calculateShoulderFlexionAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  if (!landmarks || landmarks.length < 33) return null;

  const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const lElbow = landmarks[POSE_LANDMARKS.LEFT_ELBOW];
  const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];

  const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const rElbow = landmarks[POSE_LANDMARKS.RIGHT_ELBOW];
  const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];

  const leftValid = isLandmarkReliable(lShoulder) && isLandmarkReliable(lElbow) && isLandmarkReliable(lHip);
  const rightValid = isLandmarkReliable(rShoulder) && isLandmarkReliable(rElbow) && isLandmarkReliable(rHip);

  if (!leftValid && !rightValid) return null;

  let activeSide: 'Left' | 'Right' = 'Left';
  let vertex = lShoulder;
  let proximal = lHip;
  let distal = lElbow;

  if (leftValid && rightValid) {
    const leftRaw = calculate2DAngle(lHip, lShoulder, lElbow);
    const rightRaw = calculate2DAngle(rHip, rShoulder, rElbow);
    if (rightRaw > leftRaw + 5) {
      activeSide = 'Right';
      vertex = rShoulder;
      proximal = rHip;
      distal = rElbow;
    }
  } else if (rightValid) {
    activeSide = 'Right';
    vertex = rShoulder;
    proximal = rHip;
    distal = rElbow;
  }

  const rawDegrees = calculate2DAngle(proximal, vertex, distal);
  const smoothed = previousSmoothedAngle !== undefined
    ? applyEmaFilter(rawDegrees, previousSmoothedAngle, 0.4)
    : rawDegrees;

  const minScore = Math.min(vertex.visibility ?? 1, proximal.visibility ?? 1, distal.visibility ?? 1);

  return {
    exerciseId: 'shoulder-flexion',
    jointName: 'Glenohumeral (Forward Flexion)',
    side: activeSide,
    angleDegrees: Math.round(smoothed * 10) / 10,
    rawAngleDegrees: Math.round(rawDegrees * 10) / 10,
    confidence: Math.round(minScore * 100) / 100,
    isReliable: true,
    activeLandmarks: { vertex, proximal, distal },
  };
}

/**
 * Computes Shoulder Extension angle from landmarks.
 * Vertex is Shoulder; proximal is Hip; distal is Elbow.
 * Sagittal / lateral view, measuring posterior arm excursion.
 */
export function calculateShoulderExtensionAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  const flexRes = calculateShoulderFlexionAngle(landmarks, previousSmoothedAngle);
  if (!flexRes) return null;
  return {
    ...flexRes,
    exerciseId: 'shoulder-extension',
    jointName: 'Glenohumeral (Posterior Extension)',
  };
}

/**
 * Computes Elbow Flexion & Extension angle.
 * Vertex is Elbow; proximal is Shoulder; distal is Wrist.
 */
export function calculateElbowFlexionAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  if (!landmarks || landmarks.length < 33) return null;

  const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const lElbow = landmarks[POSE_LANDMARKS.LEFT_ELBOW];
  const lWrist = landmarks[POSE_LANDMARKS.LEFT_WRIST];

  const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const rElbow = landmarks[POSE_LANDMARKS.RIGHT_ELBOW];
  const rWrist = landmarks[POSE_LANDMARKS.RIGHT_WRIST];

  const leftValid = isLandmarkReliable(lShoulder) && isLandmarkReliable(lElbow) && isLandmarkReliable(lWrist);
  const rightValid = isLandmarkReliable(rShoulder) && isLandmarkReliable(rElbow) && isLandmarkReliable(rWrist);

  if (!leftValid && !rightValid) return null;

  let activeSide: 'Left' | 'Right' = 'Left';
  let vertex = lElbow;
  let proximal = lShoulder;
  let distal = lWrist;

  if (leftValid && rightValid) {
    // Determine active arm by smaller angle (greater flexion away from 180° extension)
    const leftRaw = calculate2DAngle(lShoulder, lElbow, lWrist);
    const rightRaw = calculate2DAngle(rShoulder, rElbow, rWrist);
    if (rightRaw < leftRaw - 5) {
      activeSide = 'Right';
      vertex = rElbow;
      proximal = rShoulder;
      distal = rWrist;
    }
  } else if (rightValid) {
    activeSide = 'Right';
    vertex = rElbow;
    proximal = rShoulder;
    distal = rWrist;
  }

  const rawDegrees = calculate2DAngle(proximal, vertex, distal);
  const smoothed = previousSmoothedAngle !== undefined
    ? applyEmaFilter(rawDegrees, previousSmoothedAngle, 0.4)
    : rawDegrees;

  const minScore = Math.min(vertex.visibility ?? 1, proximal.visibility ?? 1, distal.visibility ?? 1);

  return {
    exerciseId: 'elbow-flexion-extension',
    jointName: 'Humeroulnar (Elbow)',
    side: activeSide,
    angleDegrees: Math.round(smoothed * 10) / 10,
    rawAngleDegrees: Math.round(rawDegrees * 10) / 10,
    confidence: Math.round(minScore * 100) / 100,
    isReliable: true,
    activeLandmarks: { vertex, proximal, distal },
  };
}

/**
 * Computes Standing Knee Flexion angle.
 * Vertex is Knee; proximal is Hip; distal is Ankle.
 * Measuring flexion as leg bends back toward buttock.
 */
export function calculateStandingKneeFlexionAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  const res = calculateSeatedKneeExtensionAngle(landmarks, previousSmoothedAngle);
  if (!res) return null;
  return {
    ...res,
    exerciseId: 'standing-knee-flexion',
    jointName: 'Tibiofemoral (Standing Knee Flexion)',
  };
}

/**
 * Computes Straight Leg Raise angle.
 * Vertex is Hip; proximal is Shoulder; distal is Ankle.
 * Evaluates hip elevation while ensuring knee remains straight.
 */
export function calculateStraightLegRaiseAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  if (!landmarks || landmarks.length < 33) return null;

  const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
  const lAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];

  const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
  const rAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];

  const leftValid = isLandmarkReliable(lShoulder) && isLandmarkReliable(lHip) && isLandmarkReliable(lAnkle);
  const rightValid = isLandmarkReliable(rShoulder) && isLandmarkReliable(rHip) && isLandmarkReliable(rAnkle);

  if (!leftValid && !rightValid) return null;

  let activeSide: 'Left' | 'Right' = 'Left';
  let vertex = lHip;
  let proximal = lShoulder;
  let distal = lAnkle;

  if (leftValid && rightValid) {
    const leftHipAngle = calculate2DAngle(lShoulder, lHip, lAnkle);
    const rightHipAngle = calculate2DAngle(rShoulder, rHip, rAnkle);
    // Lower angle means greater hip flexion from 180°
    if (rightHipAngle < leftHipAngle - 5) {
      activeSide = 'Right';
      vertex = rHip;
      proximal = rShoulder;
      distal = rAnkle;
    }
  } else if (rightValid) {
    activeSide = 'Right';
    vertex = rHip;
    proximal = rShoulder;
    distal = rAnkle;
  }

  const rawDegrees = calculate2DAngle(proximal, vertex, distal);
  const smoothed = previousSmoothedAngle !== undefined
    ? applyEmaFilter(rawDegrees, previousSmoothedAngle, 0.4)
    : rawDegrees;

  const minScore = Math.min(vertex.visibility ?? 1, proximal.visibility ?? 1, distal.visibility ?? 1);

  return {
    exerciseId: 'straight-leg-raise',
    jointName: 'Acetabulofemoral (Hip Flexion)',
    side: activeSide,
    angleDegrees: Math.round(smoothed * 10) / 10,
    rawAngleDegrees: Math.round(rawDegrees * 10) / 10,
    confidence: Math.round(minScore * 100) / 100,
    isReliable: true,
    activeLandmarks: { vertex, proximal, distal },
  };
}

/**
 * Computes Standing Hip Abduction angle.
 * Vertex is Hip; proximal is opposite Hip (or vertical spine vector); distal is Ankle.
 * Frontal view measuring lateral leg abduction.
 */
export function calculateStandingHipAbductionAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  if (!landmarks || landmarks.length < 33) return null;

  const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
  const lAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];
  const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
  const rAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];
  const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];

  const leftValid = isLandmarkReliable(lHip) && isLandmarkReliable(lAnkle) && isLandmarkReliable(lShoulder);
  const rightValid = isLandmarkReliable(rHip) && isLandmarkReliable(rAnkle) && isLandmarkReliable(rShoulder);

  if (!leftValid && !rightValid) return null;

  let activeSide: 'Left' | 'Right' = 'Left';
  let vertex = lHip;
  let proximal = lShoulder;
  let distal = lAnkle;

  if (leftValid && rightValid) {
    // In frontal view, angle between torso and leg (normally ~180° when standing, decreases/increases with abduction)
    const leftDelta = Math.abs(calculate2DAngle(lShoulder, lHip, lAnkle) - 180);
    const rightDelta = Math.abs(calculate2DAngle(rShoulder, rHip, rAnkle) - 180);
    if (rightDelta > leftDelta + 3) {
      activeSide = 'Right';
      vertex = rHip;
      proximal = rShoulder;
      distal = rAnkle;
    }
  } else if (rightValid) {
    activeSide = 'Right';
    vertex = rHip;
    proximal = rShoulder;
    distal = rAnkle;
  }

  // Abduction excursion degrees from vertical neutral
  const rawSpineLeg = calculate2DAngle(proximal, vertex, distal);
  const abductionDeg = Math.abs(180 - rawSpineLeg);
  const smoothed = previousSmoothedAngle !== undefined
    ? applyEmaFilter(abductionDeg, previousSmoothedAngle, 0.4)
    : abductionDeg;

  const minScore = Math.min(vertex.visibility ?? 1, proximal.visibility ?? 1, distal.visibility ?? 1);

  return {
    exerciseId: 'standing-hip-abduction',
    jointName: 'Coxafemoral (Hip Abduction)',
    side: activeSide,
    angleDegrees: Math.round(smoothed * 10) / 10,
    rawAngleDegrees: Math.round(abductionDeg * 10) / 10,
    confidence: Math.round(minScore * 100) / 100,
    isReliable: true,
    activeLandmarks: { vertex, proximal, distal },
  };
}

/**
 * Computes Sit-to-Stand or Supported Squat knee angle.
 * Vertex is Knee; proximal is Hip; distal is Ankle.
 */
export function calculateSquatOrSitToStandAngle(
  exerciseId: 'sit-to-stand' | 'supported-squats',
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  if (!landmarks || landmarks.length < 33) return null;

  const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
  const lKnee = landmarks[POSE_LANDMARKS.LEFT_KNEE];
  const lAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];

  const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
  const rKnee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
  const rAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];

  const leftValid = isLandmarkReliable(lHip) && isLandmarkReliable(lKnee) && isLandmarkReliable(lAnkle);
  const rightValid = isLandmarkReliable(rHip) && isLandmarkReliable(rKnee) && isLandmarkReliable(rAnkle);

  if (!leftValid && !rightValid) return null;

  let activeSide: 'Left' | 'Right' = 'Left';
  let vertex = lKnee;
  let proximal = lHip;
  let distal = lAnkle;

  if (leftValid && rightValid) {
    // Average bilateral knees or pick side with higher visibility
    const lVis = (lHip.visibility ?? 0) + (lKnee.visibility ?? 0) + (lAnkle.visibility ?? 0);
    const rVis = (rHip.visibility ?? 0) + (rKnee.visibility ?? 0) + (rAnkle.visibility ?? 0);
    if (rVis > lVis) {
      activeSide = 'Right';
      vertex = rKnee;
      proximal = rHip;
      distal = rAnkle;
    }
  } else if (rightValid) {
    activeSide = 'Right';
    vertex = rKnee;
    proximal = rHip;
    distal = rAnkle;
  }

  const rawDegrees = calculate2DAngle(proximal, vertex, distal);
  const smoothed = previousSmoothedAngle !== undefined
    ? applyEmaFilter(rawDegrees, previousSmoothedAngle, 0.4)
    : rawDegrees;

  const minScore = Math.min(vertex.visibility ?? 1, proximal.visibility ?? 1, distal.visibility ?? 1);

  return {
    exerciseId,
    jointName: 'Tibiofemoral (Bilateral Knee)',
    side: activeSide,
    angleDegrees: Math.round(smoothed * 10) / 10,
    rawAngleDegrees: Math.round(rawDegrees * 10) / 10,
    confidence: Math.round(minScore * 100) / 100,
    isReliable: true,
    activeLandmarks: { vertex, proximal, distal },
  };
}

/**
 * Computes Marching in Place / Knee Lifts angle.
 * Vertex is Hip; proximal is Shoulder; distal is Knee.
 */
export function calculateMarchingAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  if (!landmarks || landmarks.length < 33) return null;

  const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
  const lKnee = landmarks[POSE_LANDMARKS.LEFT_KNEE];

  const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
  const rKnee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];

  const leftValid = isLandmarkReliable(lShoulder) && isLandmarkReliable(lHip) && isLandmarkReliable(lKnee);
  const rightValid = isLandmarkReliable(rShoulder) && isLandmarkReliable(rHip) && isLandmarkReliable(rKnee);

  if (!leftValid && !rightValid) return null;

  let activeSide: 'Left' | 'Right' = 'Left';
  let vertex = lHip;
  let proximal = lShoulder;
  let distal = lKnee;

  if (leftValid && rightValid) {
    const leftHip = calculate2DAngle(lShoulder, lHip, lKnee);
    const rightHip = calculate2DAngle(rShoulder, rHip, rKnee);
    // Lower angle indicates higher thigh lift
    if (rightHip < leftHip - 5) {
      activeSide = 'Right';
      vertex = rHip;
      proximal = rShoulder;
      distal = rKnee;
    }
  } else if (rightValid) {
    activeSide = 'Right';
    vertex = rHip;
    proximal = rShoulder;
    distal = rKnee;
  }

  const rawDegrees = calculate2DAngle(proximal, vertex, distal);
  const smoothed = previousSmoothedAngle !== undefined
    ? applyEmaFilter(rawDegrees, previousSmoothedAngle, 0.4)
    : rawDegrees;

  const minScore = Math.min(vertex.visibility ?? 1, proximal.visibility ?? 1, distal.visibility ?? 1);

  return {
    exerciseId: 'marching-in-place',
    jointName: 'Coxafemoral (High Knee Lift)',
    side: activeSide,
    angleDegrees: Math.round(smoothed * 10) / 10,
    rawAngleDegrees: Math.round(rawDegrees * 10) / 10,
    confidence: Math.round(minScore * 100) / 100,
    isReliable: true,
    activeLandmarks: { vertex, proximal, distal },
  };
}

/**
 * Computes Neck Lateral Flexion angle.
 * Measures head coronal tilt from vertical in frontal view.
 */
export function calculateNeckLateralFlexionAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  if (!landmarks || landmarks.length < 33) return null;

  const nose = landmarks[POSE_LANDMARKS.NOSE];
  const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];

  if (!isLandmarkReliable(nose) || !isLandmarkReliable(lShoulder) || !isLandmarkReliable(rShoulder)) {
    return null;
  }

  const midShoulderX = (lShoulder.x + rShoulder.x) / 2;
  const midShoulderY = (lShoulder.y + rShoulder.y) / 2;

  // Vector from mid-shoulder to nose
  const dx = nose.x - midShoulderX;
  const dy = midShoulderY - nose.y; // positive upwards
  const tiltDeg = (Math.atan2(dx, dy) * 180) / Math.PI;

  const activeSide: 'Left' | 'Right' = tiltDeg < 0 ? 'Left' : 'Right';
  const magTilt = Math.abs(tiltDeg);

  const smoothed = previousSmoothedAngle !== undefined
    ? applyEmaFilter(magTilt, previousSmoothedAngle, 0.4)
    : magTilt;

  const minScore = Math.min(nose.visibility ?? 1, lShoulder.visibility ?? 1, rShoulder.visibility ?? 1);

  return {
    exerciseId: 'neck-lateral-flexion',
    jointName: 'Cervical Spine (Lateral Flexion)',
    side: activeSide,
    angleDegrees: Math.round(smoothed * 10) / 10,
    rawAngleDegrees: Math.round(magTilt * 10) / 10,
    confidence: Math.round(minScore * 100) / 100,
    isReliable: true,
    activeLandmarks: { vertex: nose, proximal: lShoulder, distal: rShoulder },
  };
}

/**
 * Computes Cross-Body Shoulder horizontal adduction angle.
 */
export function calculateCrossBodyShoulderAngle(
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  if (!landmarks || landmarks.length < 33) return null;

  const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const lElbow = landmarks[POSE_LANDMARKS.LEFT_ELBOW];
  const rElbow = landmarks[POSE_LANDMARKS.RIGHT_ELBOW];

  const leftValid = isLandmarkReliable(lShoulder) && isLandmarkReliable(rShoulder) && isLandmarkReliable(lElbow);
  const rightValid = isLandmarkReliable(lShoulder) && isLandmarkReliable(rShoulder) && isLandmarkReliable(rElbow);

  if (!leftValid && !rightValid) return null;

  let activeSide: 'Left' | 'Right' = 'Left';
  let vertex = lShoulder;
  let proximal = rShoulder;
  let distal = lElbow;

  if (leftValid && rightValid) {
    // Cross-body adduction: angle between opposite shoulder, ipsilateral shoulder, ipsilateral elbow
    const leftAngle = calculate2DAngle(rShoulder, lShoulder, lElbow);
    const rightAngle = calculate2DAngle(lShoulder, rShoulder, rElbow);
    if (rightAngle < leftAngle - 5) {
      activeSide = 'Right';
      vertex = rShoulder;
      proximal = lShoulder;
      distal = rElbow;
    }
  } else if (rightValid) {
    activeSide = 'Right';
    vertex = rShoulder;
    proximal = lShoulder;
    distal = rElbow;
  }

  const rawDegrees = calculate2DAngle(proximal, vertex, distal);
  const smoothed = previousSmoothedAngle !== undefined
    ? applyEmaFilter(rawDegrees, previousSmoothedAngle, 0.4)
    : rawDegrees;

  const minScore = Math.min(vertex.visibility ?? 1, proximal.visibility ?? 1, distal.visibility ?? 1);

  return {
    exerciseId: 'cross-body-shoulder',
    jointName: 'Glenohumeral (Horizontal Adduction)',
    side: activeSide,
    angleDegrees: Math.round(smoothed * 10) / 10,
    rawAngleDegrees: Math.round(rawDegrees * 10) / 10,
    confidence: Math.round(minScore * 100) / 100,
    isReliable: true,
    activeLandmarks: { vertex, proximal, distal },
  };
}

/**
 * Universal Joint Angle Dispatcher for any registered exercise.
 */
export function calculateJointAngleForExercise(
  exerciseId: string,
  landmarks: NormalizedLandmark[],
  previousSmoothedAngle?: number
): JointAngleResult | null {
  switch (exerciseId) {
    case 'shoulder-abduction':
      return calculateShoulderAbductionAngle(landmarks, previousSmoothedAngle);
    case 'shoulder-flexion':
      return calculateShoulderFlexionAngle(landmarks, previousSmoothedAngle);
    case 'shoulder-extension':
      return calculateShoulderExtensionAngle(landmarks, previousSmoothedAngle);
    case 'elbow-flexion-extension':
      return calculateElbowFlexionAngle(landmarks, previousSmoothedAngle);
    case 'seated-knee-extension':
      return calculateSeatedKneeExtensionAngle(landmarks, previousSmoothedAngle);
    case 'standing-knee-flexion':
      return calculateStandingKneeFlexionAngle(landmarks, previousSmoothedAngle);
    case 'straight-leg-raise':
      return calculateStraightLegRaiseAngle(landmarks, previousSmoothedAngle);
    case 'standing-hip-abduction':
      return calculateStandingHipAbductionAngle(landmarks, previousSmoothedAngle);
    case 'sit-to-stand':
      return calculateSquatOrSitToStandAngle('sit-to-stand', landmarks, previousSmoothedAngle);
    case 'supported-squats':
    case 'supported-squat':
      return calculateSquatOrSitToStandAngle('supported-squats', landmarks, previousSmoothedAngle);
    case 'marching-in-place':
    case 'knee-lifts':
    case 'seated-marching':
      return calculateMarchingAngle(landmarks, previousSmoothedAngle);
    case 'neck-lateral-flexion':
      return calculateNeckLateralFlexionAngle(landmarks, previousSmoothedAngle);
    case 'cross-body-shoulder':
      return calculateCrossBodyShoulderAngle(landmarks, previousSmoothedAngle);
    default:
      // Fallback check if shoulder or knee
      if (exerciseId.includes('shoulder')) {
        return calculateShoulderAbductionAngle(landmarks, previousSmoothedAngle);
      } else if (exerciseId.includes('knee') || exerciseId.includes('leg')) {
        return calculateSeatedKneeExtensionAngle(landmarks, previousSmoothedAngle);
      }
      return null;
  }
}
