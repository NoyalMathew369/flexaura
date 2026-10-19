import {
  FrameAnalysisResult,
  ExerciseRuleConfig,
  TrackingQuality,
  MovementPhase,
} from '../analysis/types';
import { VisionGuidance } from '../../types/vision';
import { VoiceCoachEvent, VoiceErrorCategory, VoiceSeverity } from '../../types/voice';

/**
 * Generates an appropriate expected range string for telemetry and display.
 */
function formatExpectedRange(
  phase: MovementPhase,
  config: ExerciseRuleConfig | null
): string {
  if (!config) return 'Standard range';
  const tol = config.angleTolerance;
  switch (phase) {
    case 'STARTING_CHECK':
    case 'STARTING_CONFIRMED':
    case 'REP_COMPLETED':
      return `${config.baselineAngle - tol}° - ${config.baselineAngle + tol}°`;
    case 'INFLECTION_HOLD':
      return `${config.targetInflectionAngle - tol}° - ${config.targetInflectionAngle + tol}°`;
    case 'CONCENTRIC':
    case 'ECCENTRIC':
      return `${Math.min(config.baselineAngle, config.targetInflectionAngle)}° - ${Math.max(
        config.baselineAngle,
        config.targetInflectionAngle
      )}°`;
    default:
      return `${config.targetInflectionAngle}°`;
  }
}

/**
 * Exercise-specific coaching rule evaluator.
 * Evaluates the real-time frame telemetry and generates an actionable candidate coaching cue.
 * Strictly adheres to observed measurements and does not fabricate errors or clinical claims.
 */
export function evaluateVoiceCoachingCandidate(
  analysis: FrameAnalysisResult | null,
  guidance: VisionGuidance | null,
  config: ExerciseRuleConfig | null,
  options: {
    positiveReinforcement?: boolean;
    isSessionActive?: boolean;
  } = {}
): VoiceCoachEvent | null {
  const timestampMs = analysis?.timestampMs ?? performance.now();
  const exerciseId = analysis?.exerciseId ?? 'generic';
  const phase = analysis?.phase ?? 'IDLE';
  const currentAngle = analysis?.currentAngle ?? null;
  const trackingConfidence = analysis?.trackingQuality ?? 'UNRELIABLE';
  const expectedRange = formatExpectedRange(phase, config);

  // Helper to build a strongly-typed VoiceCoachEvent
  const makeEvent = (
    errorCategory: VoiceErrorCategory,
    suggestedInstruction: string,
    displayExplanation: string,
    severity: VoiceSeverity,
    confidence: TrackingQuality = trackingConfidence
  ): VoiceCoachEvent => ({
    id: `cue-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    exerciseId,
    phase,
    measuredAngle: currentAngle,
    expectedRange,
    trackingConfidence: confidence,
    errorCategory,
    suggestedInstruction,
    displayExplanation,
    timestampMs,
    severity,
  });

  // =========================================================================
  // 1. CAMERA FRAMING & TRACKING QUALITY CHECK
  // Rule: Only speak movement corrections when landmarks and measurements are reliable.
  // =========================================================================
  if (guidance) {
    if (guidance.code === 'NO_PERSON') {
      return makeEvent(
        'TRACKING',
        'Please move into the camera view.',
        guidance.message || 'No subject detected in camera view.',
        'warning',
        'UNRELIABLE'
      );
    }

    if (guidance.code === 'STEP_BACK') {
      return makeEvent(
        'POSITION',
        'Step back so your body is visible.',
        guidance.message || 'Subject standing too close to the camera lens.',
        'warning',
        'POOR'
      );
    }

    if (guidance.code === 'SHOULDER_OCCLUDED' || guidance.code === 'LEG_OCCLUDED') {
      return makeEvent(
        'TRACKING',
        'I cannot see your movement clearly. Please adjust your position.',
        guidance.message || 'Required joint landmarks are obstructed.',
        'warning',
        'UNRELIABLE'
      );
    }
  }

  // If tracking quality is flagged as UNRELIABLE by the biomechanics engine
  if (trackingConfidence === 'UNRELIABLE') {
    return makeEvent(
      'TRACKING',
      'I cannot see your movement clearly. Please adjust your position.',
      'Key biomechanical vertices are occluded or out of frame.',
      'warning',
      'UNRELIABLE'
    );
  }

  // If there is no active analysis yet or session is paused/idle
  if (!analysis || phase === 'IDLE') {
    return null;
  }

  // =========================================================================
  // 2. SAFETY & UNHEALTHY RANGE PROTECTION
  // If extreme deviation or unsafe range is encountered
  // =========================================================================
  if (config?.maxRomAllowance && currentAngle !== null && currentAngle > config.maxRomAllowance + 15) {
    return makeEvent(
      'SAFETY',
      'Please stop the movement and follow your clinician\'s guidance.',
      `Joint angle exceeded safe threshold (${Math.round(currentAngle)}° > ${config.maxRomAllowance}°).`,
      'safety'
    );
  }

  // =========================================================================
  // 3. CLINICALLY OBSERVABLE DEVIATIONS (PRIORITY CORRECTIONS)
  // When active deviations exist and confidence is reliable (HIGH / MODERATE)
  // =========================================================================
  if (analysis.activeDeviations && analysis.activeDeviations.length > 0) {
    const primaryDeviation = analysis.activeDeviations[analysis.activeDeviations.length - 1];

    switch (primaryDeviation.code) {
      case 'TRUNK_LEAN':
        if (
          exerciseId === 'supported-squats' ||
          exerciseId === 'supported-squat' ||
          exerciseId === 'sit-to-stand'
        ) {
          return makeEvent(
            'FORM',
            'Keep your back straight.',
            'Maintain upright spine and keep chest raised during squat.',
            'warning'
          );
        }
        return makeEvent(
          'FORM',
          'Keep your torso upright and level.',
          'Contralateral or ipsilateral spine tilt detected during movement.',
          'warning'
        );

      case 'EXCESSIVE_FORWARD_LEAN':
        return makeEvent(
          'FORM',
          'Keep your back straight.',
          'Excessive forward trunk lean detected. Lift chest and maintain neutral spine.',
          'warning'
        );

      case 'SHOULDER_HIKE':
        return makeEvent(
          'FORM',
          'Relax your shoulder down away from your ear.',
          'Upper trapezius shrugging detected prior to or during arm elevation.',
          'warning'
        );

      case 'POSTERIOR_SLUMP':
        return makeEvent(
          'FORM',
          'Sit tall. Avoid slumping backward.',
          'Posterior lumbar or thoracic slouch detected in seated posture.',
          'warning'
        );

      case 'KNEE_VALGUS':
        return makeEvent(
          'FORM',
          'Keep your knees tracking over your toes.',
          'Medial knee collapse detected relative to ankle alignment.',
          'warning'
        );

      case 'FAST_DESCENT':
        return makeEvent(
          'PACING',
          'Lower with control. Do not drop down quickly.',
          'Eccentric return velocity exceeded safe rehabilitation pace.',
          'warning'
        );

      case 'INCOMPLETE_ROM':
        if (exerciseId === 'supported-squats' || exerciseId === 'supported-squat') {
          return makeEvent(
            'FORM',
            'Bend your knees a little more.',
            'Squat depth was shallow. Lower smoothly toward target knee flexion if comfortable.',
            'guidance'
          );
        }
        if (exerciseId.includes('shoulder')) {
          return makeEvent(
            'FORM',
            'Raise your arm a little higher.',
            'Elevation reversed before reaching target shoulder angle.',
            'guidance'
          );
        }
        return makeEvent(
          'FORM',
          'Try to reach full range smoothly if comfortable.',
          'Movement reversed prior to achieving target inflection angle.',
          'guidance'
        );

      case 'INCOMPLETE_EXTENSION':
        return makeEvent(
          'FORM',
          'Straighten your knee fully if comfortable.',
          'Terminal knee extension was not achieved prior to descent.',
          'guidance'
        );

      case 'UNSTEADY_START':
        return makeEvent(
          'POSITION',
          'Hold still at the starting position to begin.',
          'Movement initiated prior to confirming steady starting posture.',
          'guidance'
        );

      default:
        return makeEvent(
          'FORM',
          primaryDeviation.description || primaryDeviation.label,
          primaryDeviation.label,
          'warning'
        );
    }
  }

  // =========================================================================
  // 4. POSITIVE REINFORCEMENT & COMPLETED REPS
  // Only triggered when movement conditions are satisfied (clean rep)
  // =========================================================================
  if (phase === 'REP_COMPLETED') {
    if (options.positiveReinforcement !== false) {
      const recentRep = analysis.completedReps[analysis.completedReps.length - 1];
      if (recentRep && recentRep.isTargetReached && recentRep.deviationsNoted.length === 0) {
        return makeEvent(
          'RECOVERY',
          `Good repetition! Good job, your posture looks correct.`,
          `Repetition ${analysis.repCount} achieved target ROM with no deviations.`,
          'info'
        );
      } else if (recentRep && recentRep.isTargetReached) {
        return makeEvent(
          'RECOVERY',
          `Repetition completed. Return to the starting position.`,
          `Repetition ${analysis.repCount} achieved target ROM.`,
          'info'
        );
      }
    }
    return null;
  }

  // =========================================================================
  // 5. EXERCISE-SPECIFIC PHASE GUIDANCE
  // Context-aware cues adapted to each exercise definition
  // =========================================================================
  switch (exerciseId) {
    case 'shoulder-abduction': {
      if (phase === 'STARTING_CHECK') {
        return makeEvent(
          'POSITION',
          'Stand tall with your arm relaxed at your side.',
          'Align to baseline starting position (~15°).',
          'info'
        );
      }
      if (phase === 'STARTING_CONFIRMED') {
        return makeEvent(
          'POSITION',
          'Ready. Raise your arm slowly toward shoulder height.',
          'Starting baseline locked. Begin scapular elevation.',
          'info'
        );
      }
      if (phase === 'CONCENTRIC') {
        return makeEvent(
          'PACING',
          'Raise your arm slowly toward shoulder height.',
          `Approaching target inflection (${Math.round(currentAngle ?? 0)}° / 90°).`,
          'info'
        );
      }
      if (phase === 'INFLECTION_HOLD') {
        return makeEvent(
          'PACING',
          'Hold steady at shoulder height.',
          'Maintain isometric arm elevation at target.',
          'info'
        );
      }
      if (phase === 'ECCENTRIC') {
        return makeEvent(
          'PACING',
          'Lower your arm slowly with control.',
          'Controlled eccentric return to resting baseline.',
          'info'
        );
      }
      break;
    }

    case 'seated-knee-extension': {
      if (phase === 'STARTING_CHECK') {
        return makeEvent(
          'POSITION',
          'Sit upright with your knees bent at ninety degrees.',
          'Align to baseline seated posture (~90°).',
          'info'
        );
      }
      if (phase === 'STARTING_CONFIRMED') {
        return makeEvent(
          'POSITION',
          'Ready. Straighten your knee slowly, then return to the starting position.',
          'Starting baseline locked. Begin terminal extension.',
          'info'
        );
      }
      if (phase === 'CONCENTRIC') {
        return makeEvent(
          'PACING',
          'Straighten your knee slowly, then return to the starting position.',
          `Extending toward terminal angle (${Math.round(currentAngle ?? 0)}° / 175°).`,
          'info'
        );
      }
      if (phase === 'INFLECTION_HOLD') {
        return makeEvent(
          'PACING',
          'Hold your knee straight and squeeze your thigh.',
          'Maintain isometric hold at terminal knee extension.',
          'info'
        );
      }
      if (phase === 'ECCENTRIC') {
        return makeEvent(
          'PACING',
          'Lower your foot slowly back to the floor.',
          'Controlled descent to starting knee flexion.',
          'info'
        );
      }
      break;
    }

    case 'sit-to-stand': {
      if (phase === 'STARTING_CHECK') {
        return makeEvent(
          'POSITION',
          'Sit tall with your feet flat on the floor.',
          'Prepare steady seated starting posture.',
          'info'
        );
      }
      if (phase === 'STARTING_CONFIRMED') {
        return makeEvent(
          'POSITION',
          'Ready. Rise smoothly to standing.',
          'Starting baseline locked. Begin standing extension.',
          'info'
        );
      }
      if (phase === 'CONCENTRIC') {
        return makeEvent(
          'PACING',
          'Move slowly and keep your balance.',
          'Rising smoothly toward upright standing.',
          'info'
        );
      }
      if (phase === 'INFLECTION_HOLD') {
        return makeEvent(
          'PACING',
          'Stand tall and steady.',
          'Maintain balanced upright standing posture.',
          'info'
        );
      }
      if (phase === 'ECCENTRIC') {
        return makeEvent(
          'PACING',
          'Lower yourself gently back into the chair.',
          'Controlled descent to seated posture.',
          'info'
        );
      }
      break;
    }

    case 'supported-squats':
    case 'supported-squat': {
      if (phase === 'STARTING_CHECK') {
        return makeEvent(
          'POSITION',
          'Stand tall with feet shoulder-width apart.',
          'Prepare steady standing starting posture (~175°).',
          'info'
        );
      }
      if (phase === 'STARTING_CONFIRMED') {
        return makeEvent(
          'POSITION',
          'Ready. Bend your knees smoothly and keep your back straight.',
          'Starting baseline locked. Begin squat descent.',
          'info'
        );
      }
      if (phase === 'CONCENTRIC') {
        return makeEvent(
          'PACING',
          'Lower smoothly into your squat.',
          `Descending toward target knee angle (${Math.round(currentAngle ?? 0)}° / 105°).`,
          'info'
        );
      }
      if (phase === 'INFLECTION_HOLD') {
        return makeEvent(
          'PACING',
          'Hold this position.',
          'Maintain stable squat depth and upright torso.',
          'info'
        );
      }
      if (phase === 'ECCENTRIC') {
        return makeEvent(
          'PACING',
          'Push through your heels to return to standing.',
          'Controlled return to starting upright posture.',
          'info'
        );
      }
      break;
    }

    case 'standing-knee-flexion': {
      if (phase === 'STARTING_CHECK') {
        return makeEvent(
          'POSITION',
          'Stand tall near a stable support.',
          'Prepare steady standing posture (~175°).',
          'info'
        );
      }
      if (phase === 'STARTING_CONFIRMED') {
        return makeEvent(
          'POSITION',
          'Ready. Bend your knee smoothly back toward your hip.',
          'Starting baseline locked. Begin knee flexion.',
          'info'
        );
      }
      if (phase === 'CONCENTRIC') {
        return makeEvent(
          'PACING',
          'Bend your knee smoothly back.',
          `Curling toward 90° (${Math.round(currentAngle ?? 0)}°).`,
          'info'
        );
      }
      if (phase === 'INFLECTION_HOLD') {
        return makeEvent(
          'PACING',
          'Hold this position.',
          'Maintain isometric hamstring contraction.',
          'info'
        );
      }
      if (phase === 'ECCENTRIC') {
        return makeEvent(
          'PACING',
          'Lower your foot slowly to the floor.',
          'Controlled descent to starting posture.',
          'info'
        );
      }
      break;
    }

    case 'straight-leg-raise': {
      if (phase === 'STARTING_CHECK') {
        return makeEvent(
          'POSITION',
          'Lie flat with legs extended and knee straight.',
          'Prepare steady starting posture (~180°).',
          'info'
        );
      }
      if (phase === 'STARTING_CONFIRMED') {
        return makeEvent(
          'POSITION',
          'Ready. Lift your leg smoothly, keeping knee locked.',
          'Starting baseline locked. Begin hip flexion.',
          'info'
        );
      }
      if (phase === 'CONCENTRIC') {
        return makeEvent(
          'PACING',
          'Raise your leg keeping your knee locked.',
          `Lifting toward target (${Math.round(currentAngle ?? 0)}°).`,
          'info'
        );
      }
      if (phase === 'INFLECTION_HOLD') {
        return makeEvent(
          'PACING',
          'Hold this position.',
          'Maintain leg elevation with quadriceps engaged.',
          'info'
        );
      }
      if (phase === 'ECCENTRIC') {
        return makeEvent(
          'PACING',
          'Lower leg slowly with full control.',
          'Controlled descent to resting position.',
          'info'
        );
      }
      break;
    }

    case 'shoulder-flexion': {
      if (phase === 'STARTING_CHECK') {
        return makeEvent(
          'POSITION',
          'Stand tall with arm relaxed by your side.',
          'Align to baseline starting posture (~15°).',
          'info'
        );
      }
      if (phase === 'STARTING_CONFIRMED') {
        return makeEvent(
          'POSITION',
          'Ready. Raise your arm forward in front of you.',
          'Starting baseline locked. Begin forward elevation.',
          'info'
        );
      }
      if (phase === 'CONCENTRIC') {
        return makeEvent(
          'PACING',
          'Raise your arm forward smoothly.',
          `Approaching shoulder height (${Math.round(currentAngle ?? 0)}° / 90°).`,
          'info'
        );
      }
      if (phase === 'INFLECTION_HOLD') {
        return makeEvent(
          'PACING',
          'Hold at shoulder height.',
          'Maintain steady isometric hold in front of you.',
          'info'
        );
      }
      if (phase === 'ECCENTRIC') {
        return makeEvent(
          'PACING',
          'Lower your arm slowly.',
          'Controlled eccentric return to baseline.',
          'info'
        );
      }
      break;
    }

    case 'elbow-flexion-extension': {
      if (phase === 'STARTING_CHECK') {
        return makeEvent(
          'POSITION',
          'Keep your upper arm pinned gently by your side.',
          'Align elbow to resting extension.',
          'info'
        );
      }
      if (phase === 'STARTING_CONFIRMED') {
        return makeEvent(
          'POSITION',
          'Ready. Bend your elbow slowly.',
          'Starting baseline locked. Begin bicep curl.',
          'info'
        );
      }
      if (phase === 'CONCENTRIC') {
        return makeEvent(
          'PACING',
          'Bend your elbow smoothly.',
          `Curling toward chest (${Math.round(currentAngle ?? 0)}°).`,
          'info'
        );
      }
      if (phase === 'INFLECTION_HOLD') {
        return makeEvent(
          'PACING',
          'Hold this position.',
          'Maintain isometric hold at peak flexion.',
          'info'
        );
      }
      if (phase === 'ECCENTRIC') {
        return makeEvent(
          'PACING',
          'Straighten your arm with control.',
          'Controlled return to extended arm.',
          'info'
        );
      }
      break;
    }

    default: {
      // Generic fallback utilizing the existing analyzer's feedback cue
      if (analysis.feedback && analysis.feedback.category !== 'SYSTEM') {
        const sev: VoiceSeverity =
          analysis.feedback.severity === 'warning'
            ? 'warning'
            : analysis.feedback.severity === 'guidance'
            ? 'guidance'
            : 'info';

        return makeEvent(
          analysis.feedback.category,
          analysis.feedback.cue,
          analysis.feedback.explanation,
          sev
        );
      }
      break;
    }
  }

  return null;
}
