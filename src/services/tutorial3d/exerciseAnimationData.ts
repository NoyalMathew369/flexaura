import {
  ExerciseTutorialDefinition,
} from '../../types/tutorial3d';
import { EXERCISE_DEFINITIONS } from '../../data/exerciseDefinitions';

/**
 * Baseline anatomical neutral standing pose.
 */
export const BASE_STANDING_POSE = {
  pelvisY: 0.95,
  pelvisZ: 0,
  spinePitch: 0,
  spineRoll: 0,
  spineYaw: 0,
  headPitch: 0,
  headYaw: 0,
  leftShoulderAbduction: 12,
  leftShoulderFlexion: 0,
  leftShoulderRotation: 0,
  leftElbowFlexion: 8,
  leftWristPitch: 0,
  rightShoulderAbduction: 12,
  rightShoulderFlexion: 0,
  rightShoulderRotation: 0,
  rightElbowFlexion: 8,
  rightWristPitch: 0,
  leftHipFlexion: 0,
  leftHipAbduction: 0,
  leftKneeFlexion: 0,
  leftAnkleDorsiflexion: 0,
  rightHipFlexion: 0,
  rightHipAbduction: 0,
  rightKneeFlexion: 0,
  rightAnkleDorsiflexion: 0,
};

/**
 * Baseline anatomical neutral seated pose on therapy bench.
 */
export const BASE_SEATED_POSE = {
  pelvisY: 0.52,
  pelvisZ: -0.04,
  spinePitch: 0,
  spineRoll: 0,
  spineYaw: 0,
  headPitch: 0,
  headYaw: 0,
  leftShoulderAbduction: 15,
  leftShoulderFlexion: 0,
  leftShoulderRotation: 0,
  leftElbowFlexion: 35, // Hands resting gently on lap
  leftWristPitch: 0,
  rightShoulderAbduction: 15,
  rightShoulderFlexion: 0,
  rightShoulderRotation: 0,
  rightElbowFlexion: 35,
  rightWristPitch: 0,
  leftHipFlexion: 85, // 85°-90° seated hip angle
  leftHipAbduction: 0,
  leftKneeFlexion: 90, // Knees bent at 90°
  leftAnkleDorsiflexion: 0,
  rightHipFlexion: 85,
  rightHipAbduction: 0,
  rightKneeFlexion: 90,
  rightAnkleDorsiflexion: 0,
};

/**
 * 10 Core Biomechanically Animated Exercise Tutorials.
 */
export const CORE_TUTORIAL_DEFINITIONS: Record<string, ExerciseTutorialDefinition> = {
  // 1. Shoulder Abduction (Scaption)
  'shoulder-abduction': {
    exerciseId: 'shoulder-abduction',
    exerciseName: 'Shoulder Abduction (Scaption)',
    posture: 'STANDING',
    hasChairSupport: false,
    defaultCameraPreset: 'FRONTAL',
    demonstrationFocus: 'Humeral elevation in the scapular plane with level torso alignment',
    instructions: [
      'Stand upright with spine neutral and arm relaxed at your side.',
      'Elevate arm outward and slightly forward (~30° scaption plane) toward 90° shoulder height.',
      'Hold at shoulder level without shrugging collarbone or tilting spine.',
      'Lower your arm back to your side with controlled deceleration.',
    ],
    clinicalNote:
      'Demonstration shows elevation to 90°. Patients with subacromial discomfort should respect pain-free limits.',
    isAnimationSupported: true,
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Starting Posture',
        durationSec: 1.2,
        instructionText: 'Stand tall with shoulders relaxed down away from ears.',
        narrationCue: 'Stand tall with arms relaxed at your sides.',
        targetPose: { ...BASE_STANDING_POSE, leftShoulderAbduction: 15 },
      },
      {
        phase: 'CONCENTRIC',
        label: 'Active Elevation',
        durationSec: 2.8,
        instructionText: 'Elevate your arm smoothly toward shoulder height (~90°).',
        narrationCue: 'Raise your arm slowly toward shoulder height.',
        targetPose: {
          ...BASE_STANDING_POSE,
          leftShoulderAbduction: 90,
          leftShoulderFlexion: 20, // 20° forward plane (scaption)
          leftElbowFlexion: 5,
        },
      },
      {
        phase: 'INFLECTION_HOLD',
        label: 'Peak Isometric Hold',
        durationSec: 1.2,
        instructionText: 'Hold steady at shoulder height without hiking your shoulder.',
        narrationCue: 'Hold steady at shoulder height.',
        targetPose: {
          ...BASE_STANDING_POSE,
          leftShoulderAbduction: 90,
          leftShoulderFlexion: 20,
          leftElbowFlexion: 5,
        },
      },
      {
        phase: 'ECCENTRIC',
        label: 'Controlled Lowering',
        durationSec: 2.6,
        instructionText: 'Lower arm smoothly over three seconds back to resting baseline.',
        narrationCue: 'Lower your arm slowly with control.',
        targetPose: { ...BASE_STANDING_POSE, leftShoulderAbduction: 15 },
      },
      {
        phase: 'REP_COMPLETED',
        label: 'Reset',
        durationSec: 0.8,
        instructionText: 'Pause briefly at starting position before starting next repetition.',
        narrationCue: 'Reset at baseline.',
        targetPose: { ...BASE_STANDING_POSE, leftShoulderAbduction: 15 },
      },
    ],
  },

  // 2. Shoulder Flexion
  'shoulder-flexion': {
    exerciseId: 'shoulder-flexion',
    exerciseName: 'Shoulder Flexion',
    posture: 'STANDING',
    hasChairSupport: false,
    defaultCameraPreset: 'ISOMETRIC',
    demonstrationFocus: 'Sagittal forward humeral elevation with neutral lumbar posture',
    instructions: [
      'Stand with spine upright and thumb pointing upward.',
      'Raise arm straight forward in front of you toward 90° to 100° elevation.',
      'Hold momentarily without arching lower back.',
      'Lower arm back down to hip with complete control.',
    ],
    clinicalNote:
      'Avoid hyperextending lumbar spine during forward arm reach.',
    isAnimationSupported: true,
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Starting Posture',
        durationSec: 1.2,
        instructionText: 'Stand upright with arm resting beside thigh, thumb pointing forward.',
        narrationCue: 'Stand tall with arms relaxed.',
        targetPose: { ...BASE_STANDING_POSE, leftShoulderFlexion: 0 },
      },
      {
        phase: 'CONCENTRIC',
        label: 'Forward Elevation',
        durationSec: 2.6,
        instructionText: 'Raise your arm straight forward to shoulder height.',
        narrationCue: 'Raise your arm straight forward in front of you.',
        targetPose: {
          ...BASE_STANDING_POSE,
          leftShoulderFlexion: 90,
          leftShoulderAbduction: 0,
          leftElbowFlexion: 0,
        },
      },
      {
        phase: 'INFLECTION_HOLD',
        label: 'Peak Hold',
        durationSec: 1.2,
        instructionText: 'Hold position steadily without arching your back.',
        narrationCue: 'Hold steady in front of you.',
        targetPose: {
          ...BASE_STANDING_POSE,
          leftShoulderFlexion: 90,
          leftShoulderAbduction: 0,
        },
      },
      {
        phase: 'ECCENTRIC',
        label: 'Controlled Lowering',
        durationSec: 2.4,
        instructionText: 'Lower arm slowly back down toward starting baseline.',
        narrationCue: 'Lower your arm smoothly.',
        targetPose: { ...BASE_STANDING_POSE, leftShoulderFlexion: 0 },
      },
      {
        phase: 'REP_COMPLETED',
        label: 'Reset',
        durationSec: 0.8,
        instructionText: 'Stabilize before next rep.',
        narrationCue: 'Reset.',
        targetPose: { ...BASE_STANDING_POSE, leftShoulderFlexion: 0 },
      },
    ],
  },

  // 3. Elbow Flexion and Extension
  'elbow-flexion-extension': {
    exerciseId: 'elbow-flexion-extension',
    exerciseName: 'Elbow Flexion & Extension (Bicep Curl)',
    posture: 'STANDING',
    hasChairSupport: false,
    defaultCameraPreset: 'ISOMETRIC',
    demonstrationFocus: 'Isolated humeroulnar flexion without anterior shoulder drift',
    instructions: [
      'Stand tall with upper arms pinned gently against sides of ribs.',
      'Bend elbow smoothly, bringing palm upward toward front of shoulder (~130°).',
      'Pause and squeeze at peak elbow flexion.',
      'Extend arm back downward until elbow is fully straight (~0°-5°).',
    ],
    clinicalNote: 'Keep upper arm stable; avoid swinging elbows forward during curl.',
    isAnimationSupported: true,
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Starting Posture',
        durationSec: 1.0,
        instructionText: 'Upper arm resting beside ribs with elbow fully extended.',
        narrationCue: 'Keep your elbows tucked beside your ribs.',
        targetPose: { ...BASE_STANDING_POSE, leftElbowFlexion: 5 },
      },
      {
        phase: 'CONCENTRIC',
        label: 'Elbow Flexion',
        durationSec: 2.2,
        instructionText: 'Bend elbow upward toward shoulder.',
        narrationCue: 'Bend your elbow smoothly upward.',
        targetPose: { ...BASE_STANDING_POSE, leftElbowFlexion: 130 },
      },
      {
        phase: 'INFLECTION_HOLD',
        label: 'Flexion Hold',
        durationSec: 1.0,
        instructionText: 'Hold contraction at peak flexion.',
        narrationCue: 'Hold at the top.',
        targetPose: { ...BASE_STANDING_POSE, leftElbowFlexion: 130 },
      },
      {
        phase: 'ECCENTRIC',
        label: 'Controlled Extension',
        durationSec: 2.4,
        instructionText: 'Extend elbow slowly back downward until fully straight.',
        narrationCue: 'Lower your forearm slowly back down.',
        targetPose: { ...BASE_STANDING_POSE, leftElbowFlexion: 5 },
      },
      {
        phase: 'REP_COMPLETED',
        label: 'Reset',
        durationSec: 0.6,
        instructionText: 'Pause briefly at full extension.',
        narrationCue: 'Reset.',
        targetPose: { ...BASE_STANDING_POSE, leftElbowFlexion: 5 },
      },
    ],
  },

  // 4. Seated Terminal Knee Extension
  'seated-knee-extension': {
    exerciseId: 'seated-knee-extension',
    exerciseName: 'Seated Terminal Knee Extension',
    posture: 'SEATED',
    hasChairSupport: true,
    defaultCameraPreset: 'ISOMETRIC',
    demonstrationFocus: 'Quadriceps terminal knee extension without posterior torso slouching',
    instructions: [
      'Sit tall on a sturdy chair with feet flat and knees flexed at 90°.',
      'Slowly straighten your knee until the leg is horizontal (~175°-180°).',
      'Hold knee straight and contract the front thigh muscles for 2 seconds.',
      'Lower foot back down under control to the floor.',
    ],
    clinicalNote:
      'Avoid slumping backward in chair to cheat knee height.',
    isAnimationSupported: true,
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Seated Baseline',
        durationSec: 1.2,
        instructionText: 'Sit tall with knees bent at 90° and feet flat near floor.',
        narrationCue: 'Sit upright with knees bent at ninety degrees.',
        targetPose: { ...BASE_SEATED_POSE },
      },
      {
        phase: 'CONCENTRIC',
        label: 'Terminal Extension',
        durationSec: 2.6,
        instructionText: 'Straighten knee slowly by lifting foot forward and up.',
        narrationCue: 'Straighten your knee slowly, lifting your foot.',
        targetPose: {
          ...BASE_SEATED_POSE,
          leftKneeFlexion: 5, // Fully straight knee
          leftAnkleDorsiflexion: 15,
        },
      },
      {
        phase: 'INFLECTION_HOLD',
        label: 'Quadriceps Hold',
        durationSec: 1.8,
        instructionText: 'Hold knee straight and contract quadriceps muscles.',
        narrationCue: 'Hold your knee straight and squeeze your thigh.',
        targetPose: {
          ...BASE_SEATED_POSE,
          leftKneeFlexion: 5,
          leftAnkleDorsiflexion: 15,
        },
      },
      {
        phase: 'ECCENTRIC',
        label: 'Controlled Lowering',
        durationSec: 2.2,
        instructionText: 'Lower foot smoothly back to starting position on floor.',
        narrationCue: 'Lower your foot slowly back down.',
        targetPose: { ...BASE_SEATED_POSE },
      },
      {
        phase: 'REP_COMPLETED',
        label: 'Reset',
        durationSec: 0.8,
        instructionText: 'Pause before commencing next repetition.',
        narrationCue: 'Reset.',
        targetPose: { ...BASE_SEATED_POSE },
      },
    ],
  },

  // 5. Straight Leg Raise
  'straight-leg-raise': {
    exerciseId: 'straight-leg-raise',
    exerciseName: 'Straight Leg Raise (Standing Hip Flexion)',
    posture: 'STANDING',
    hasChairSupport: false,
    defaultCameraPreset: 'ISOMETRIC',
    demonstrationFocus: 'Hip flexor strengthening maintaining knee extension without pelvic sway',
    instructions: [
      'Stand upright balancing steadily on supporting foot.',
      'Keeping exercising knee locked straight, lift leg forward to ~40°-45°.',
      'Hold momentarily maintaining an upright torso.',
      'Lower foot back to starting position with control.',
    ],
    clinicalNote: 'Do not bend the knee during leg elevation.',
    isAnimationSupported: true,
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Standing Baseline',
        durationSec: 1.2,
        instructionText: 'Stand tall with weight balanced evenly between feet.',
        narrationCue: 'Stand upright with good posture.',
        targetPose: { ...BASE_STANDING_POSE },
      },
      {
        phase: 'CONCENTRIC',
        label: 'Straight Leg Lift',
        durationSec: 2.4,
        instructionText: 'Lift leg straight forward keeping the knee locked.',
        narrationCue: 'Raise your leg straight forward with knee straight.',
        targetPose: {
          ...BASE_STANDING_POSE,
          leftHipFlexion: 42,
          leftKneeFlexion: 0,
          leftAnkleDorsiflexion: 10,
        },
      },
      {
        phase: 'INFLECTION_HOLD',
        label: 'Peak Hold',
        durationSec: 1.2,
        instructionText: 'Hold steady without leaning backward.',
        narrationCue: 'Hold steady in front of you.',
        targetPose: {
          ...BASE_STANDING_POSE,
          leftHipFlexion: 42,
          leftKneeFlexion: 0,
          leftAnkleDorsiflexion: 10,
        },
      },
      {
        phase: 'ECCENTRIC',
        label: 'Controlled Lowering',
        durationSec: 2.2,
        instructionText: 'Lower foot smoothly back to the floor.',
        narrationCue: 'Lower your foot slowly back down.',
        targetPose: { ...BASE_STANDING_POSE },
      },
      {
        phase: 'REP_COMPLETED',
        label: 'Reset',
        durationSec: 0.8,
        instructionText: 'Stabilize before next rep.',
        narrationCue: 'Reset.',
        targetPose: { ...BASE_STANDING_POSE },
      },
    ],
  },

  // 6. Standing Hip Abduction
  'standing-hip-abduction': {
    exerciseId: 'standing-hip-abduction',
    exerciseName: 'Standing Hip Abduction',
    posture: 'STANDING',
    hasChairSupport: false,
    defaultCameraPreset: 'FRONTAL',
    demonstrationFocus: 'Gluteus medius activation lifting leg sideways without trunk tilt',
    instructions: [
      'Stand tall facing forward with neutral pelvic alignment.',
      'Lift leg straight out to side (~30°) keeping toes facing forward.',
      'Pause at peak abduction without leaning torso in opposite direction.',
      'Return foot back to standing position slowly.',
    ],
    clinicalNote: 'Avoid turning toes outward; keep feet parallel.',
    isAnimationSupported: true,
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Standing Baseline',
        durationSec: 1.2,
        instructionText: 'Feet shoulder-width apart, spine aligned straight.',
        narrationCue: 'Stand tall with feet parallel.',
        targetPose: { ...BASE_STANDING_POSE },
      },
      {
        phase: 'CONCENTRIC',
        label: 'Lateral Abduction',
        durationSec: 2.4,
        instructionText: 'Lift leg outward to the side with toes facing forward.',
        narrationCue: 'Lift your leg outward to the side.',
        targetPose: {
          ...BASE_STANDING_POSE,
          leftHipAbduction: 30,
          leftKneeFlexion: 0,
        },
      },
      {
        phase: 'INFLECTION_HOLD',
        label: 'Peak Hold',
        durationSec: 1.2,
        instructionText: 'Hold outer hip contraction without tilting spine.',
        narrationCue: 'Hold your leg out to the side.',
        targetPose: {
          ...BASE_STANDING_POSE,
          leftHipAbduction: 30,
        },
      },
      {
        phase: 'ECCENTRIC',
        label: 'Controlled Return',
        durationSec: 2.2,
        instructionText: 'Lower leg smoothly back down to floor.',
        narrationCue: 'Lower your foot with control.',
        targetPose: { ...BASE_STANDING_POSE },
      },
      {
        phase: 'REP_COMPLETED',
        label: 'Reset',
        durationSec: 0.8,
        instructionText: 'Rebalance weight.',
        narrationCue: 'Reset.',
        targetPose: { ...BASE_STANDING_POSE },
      },
    ],
  },

  // 7. Sit-to-Stand
  'sit-to-stand': {
    exerciseId: 'sit-to-stand',
    exerciseName: 'Sit-to-Stand (Functional Chair Rise)',
    posture: 'SEATED',
    hasChairSupport: true,
    defaultCameraPreset: 'ISOMETRIC',
    demonstrationFocus: 'Bilateral lower limb extension and functional balance rising from chair',
    instructions: [
      'Sit on front third of chair with feet flat, hip-width apart.',
      'Lean chest slightly forward over knees and rise smoothly to standing.',
      'Fully extend hips and knees into upright standing.',
      'Lower yourself back down gently into chair without collapsing.',
    ],
    clinicalNote: 'Keep knees tracking over toes; prevent knees caving inward.',
    isAnimationSupported: true,
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Seated Preparation',
        durationSec: 1.2,
        instructionText: 'Sit tall with feet flat on the floor underneath knees.',
        narrationCue: 'Place both feet flat on the floor.',
        targetPose: { ...BASE_SEATED_POSE },
      },
      {
        phase: 'CONCENTRIC',
        label: 'Rising to Stand',
        durationSec: 2.4,
        instructionText: 'Lean chest slightly forward and stand up smoothly.',
        narrationCue: 'Move slowly and stand up with balance.',
        targetPose: {
          ...BASE_STANDING_POSE,
          pelvisY: 0.95,
          pelvisZ: 0.05,
          spinePitch: 0,
          leftHipFlexion: 0,
          rightHipFlexion: 0,
          leftKneeFlexion: 0,
          rightKneeFlexion: 0,
        },
      },
      {
        phase: 'INFLECTION_HOLD',
        label: 'Standing Balance',
        durationSec: 1.2,
        instructionText: 'Stand tall and steady with hips fully extended.',
        narrationCue: 'Stand tall and steady.',
        targetPose: {
          ...BASE_STANDING_POSE,
          pelvisY: 0.95,
          pelvisZ: 0.05,
        },
      },
      {
        phase: 'ECCENTRIC',
        label: 'Controlled Descent',
        durationSec: 2.4,
        instructionText: 'Hinge hips and lower gently back onto the chair.',
        narrationCue: 'Lower yourself gently back into the chair.',
        targetPose: { ...BASE_SEATED_POSE },
      },
      {
        phase: 'REP_COMPLETED',
        label: 'Reset',
        durationSec: 0.8,
        instructionText: 'Settle into starting posture before next rep.',
        narrationCue: 'Reset seated posture.',
        targetPose: { ...BASE_SEATED_POSE },
      },
    ],
  },

  // 8. Supported Heel Raise
  'supported-heel-raise': {
    exerciseId: 'supported-heel-raise',
    exerciseName: 'Supported Heel Raise (Calf Raises)',
    posture: 'STANDING',
    hasChairSupport: false,
    defaultCameraPreset: 'ISOMETRIC',
    demonstrationFocus: 'Gastrocnemius/soleus plantarflexion through full ankle excursion',
    instructions: [
      'Stand upright with feet hip-width apart.',
      'Rise up onto balls of both feet, elevating heels as high as comfortable.',
      'Pause at top of calf contraction.',
      'Lower heels back to floor with controlled deceleration.',
    ],
    clinicalNote: 'Keep weight centered over first and second metatarsal heads.',
    isAnimationSupported: true,
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Flat Foot Baseline',
        durationSec: 1.2,
        instructionText: 'Stand with feet flat and spine upright.',
        narrationCue: 'Stand tall with feet flat.',
        targetPose: { ...BASE_STANDING_POSE },
      },
      {
        phase: 'CONCENTRIC',
        label: 'Heel Elevation',
        durationSec: 2.2,
        instructionText: 'Rise up onto the balls of your feet, lifting heels high.',
        narrationCue: 'Rise up slowly onto your toes.',
        targetPose: {
          ...BASE_STANDING_POSE,
          pelvisY: 1.02, // Whole body rises ~7cm
          leftAnkleDorsiflexion: -32, // Plantarflexion
          rightAnkleDorsiflexion: -32,
        },
      },
      {
        phase: 'INFLECTION_HOLD',
        label: 'Calf Peak Hold',
        durationSec: 1.2,
        instructionText: 'Hold calf contraction at peak height.',
        narrationCue: 'Hold at the top.',
        targetPose: {
          ...BASE_STANDING_POSE,
          pelvisY: 1.02,
          leftAnkleDorsiflexion: -32,
          rightAnkleDorsiflexion: -32,
        },
      },
      {
        phase: 'ECCENTRIC',
        label: 'Controlled Lowering',
        durationSec: 2.2,
        instructionText: 'Lower heels slowly and smoothly back to the floor.',
        narrationCue: 'Lower your heels slowly with control.',
        targetPose: { ...BASE_STANDING_POSE },
      },
      {
        phase: 'REP_COMPLETED',
        label: 'Reset',
        durationSec: 0.8,
        instructionText: 'Reset flat foot stance.',
        narrationCue: 'Reset.',
        targetPose: { ...BASE_STANDING_POSE },
      },
    ],
  },

  // 9. Seated Marching
  'seated-marching': {
    exerciseId: 'seated-marching',
    exerciseName: 'Seated Marching',
    posture: 'SEATED',
    hasChairSupport: true,
    defaultCameraPreset: 'ISOMETRIC',
    demonstrationFocus: 'Rhythmic hip flexor activation and core pelvic stabilization in seated posture',
    instructions: [
      'Sit tall with knees at 90° and hands resting on thighs.',
      'Lift one knee upward toward chest (~3-4 inches off chair).',
      'Lower foot back to floor and smoothly lift the opposite knee.',
      'Maintain an upright torso without slumping backward.',
    ],
    clinicalNote: 'Avoid leaning backward as the knee lifts.',
    isAnimationSupported: true,
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Seated Posture',
        durationSec: 1.0,
        instructionText: 'Sit tall with spine straight and feet flat.',
        narrationCue: 'Sit tall with feet flat.',
        targetPose: { ...BASE_SEATED_POSE },
      },
      {
        phase: 'CONCENTRIC',
        label: 'Left Knee Lift',
        durationSec: 1.8,
        instructionText: 'Lift your left knee upward off the chair.',
        narrationCue: 'Lift your left knee upward.',
        targetPose: {
          ...BASE_SEATED_POSE,
          leftHipFlexion: 115,
          leftKneeFlexion: 90,
        },
      },
      {
        phase: 'INFLECTION_HOLD',
        label: 'Pause at Peak',
        durationSec: 0.8,
        instructionText: 'Hold steady for a moment.',
        narrationCue: 'Hold.',
        targetPose: {
          ...BASE_SEATED_POSE,
          leftHipFlexion: 115,
          leftKneeFlexion: 90,
        },
      },
      {
        phase: 'ECCENTRIC',
        label: 'Return Foot',
        durationSec: 1.6,
        instructionText: 'Lower foot smoothly back to the floor.',
        narrationCue: 'Lower your foot gently.',
        targetPose: { ...BASE_SEATED_POSE },
      },
      {
        phase: 'REP_COMPLETED',
        label: 'Reset',
        durationSec: 0.6,
        instructionText: 'Switch to opposite leg on next repetition.',
        narrationCue: 'Reset.',
        targetPose: { ...BASE_SEATED_POSE },
      },
    ],
  },

  // 10. Ankle Dorsiflexion and Plantarflexion
  'ankle-dorsi-plantarflexion': {
    exerciseId: 'ankle-dorsi-plantarflexion',
    exerciseName: 'Ankle Dorsiflexion & Plantarflexion (Foot Pumps)',
    posture: 'SEATED',
    hasChairSupport: true,
    defaultCameraPreset: 'SAGITTAL_LEFT',
    demonstrationFocus: 'Talocrural sagittal joint mobilization and lower leg circulation pumping',
    instructions: [
      'Sit comfortably with foot elevated slightly off floor.',
      'Pull toes and foot upward toward shin (dorsiflexion).',
      'Point toes and foot downward away from shin (plantarflexion).',
      'Move through full comfortable range of motion.',
    ],
    clinicalNote: 'Beneficial for venous return and post-operative ankle edema.',
    isAnimationSupported: true,
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Neutral Ankle',
        durationSec: 1.0,
        instructionText: 'Ankle resting in neutral position.',
        narrationCue: 'Relax your foot in neutral position.',
        targetPose: {
          ...BASE_SEATED_POSE,
          leftKneeFlexion: 65, // Leg slightly extended forward for ankle clearance
        },
      },
      {
        phase: 'CONCENTRIC',
        label: 'Dorsiflexion (Up)',
        durationSec: 2.0,
        instructionText: 'Pull your toes and foot upward toward your shin.',
        narrationCue: 'Pull your toes upward toward your shin.',
        targetPose: {
          ...BASE_SEATED_POSE,
          leftKneeFlexion: 65,
          leftAnkleDorsiflexion: 25,
        },
      },
      {
        phase: 'INFLECTION_HOLD',
        label: 'Hold Up',
        durationSec: 1.0,
        instructionText: 'Hold stretch in shin muscles.',
        narrationCue: 'Hold.',
        targetPose: {
          ...BASE_SEATED_POSE,
          leftKneeFlexion: 65,
          leftAnkleDorsiflexion: 25,
        },
      },
      {
        phase: 'ECCENTRIC',
        label: 'Plantarflexion (Point Down)',
        durationSec: 2.2,
        instructionText: 'Point foot and toes downward away from shin.',
        narrationCue: 'Point your toes downward.',
        targetPose: {
          ...BASE_SEATED_POSE,
          leftKneeFlexion: 65,
          leftAnkleDorsiflexion: -35,
        },
      },
      {
        phase: 'REP_COMPLETED',
        label: 'Reset',
        durationSec: 0.8,
        instructionText: 'Return to neutral position.',
        narrationCue: 'Return to neutral.',
        targetPose: {
          ...BASE_SEATED_POSE,
          leftKneeFlexion: 65,
          leftAnkleDorsiflexion: 0,
        },
      },
    ],
  },
};

/**
 * Returns a complete tutorial animation definition for an exercise ID.
 * If the exercise does not yet have a validated 3D animation, returns an honest
 * definition with instructional steps and `isAnimationSupported: false`.
 */
export function getExerciseTutorialDefinition(
  exerciseId: string
): ExerciseTutorialDefinition {
  if (CORE_TUTORIAL_DEFINITIONS[exerciseId]) {
    return CORE_TUTORIAL_DEFINITIONS[exerciseId];
  }

  // Look up exercise definition from clinical metadata
  const exDef = EXERCISE_DEFINITIONS.find((e) => e.id === exerciseId);
  const name = exDef?.name || exerciseId;
  const isSeated =
    exDef?.bodyArea === 'MOBILITY' &&
    (exerciseId.includes('seated') || exerciseId.includes('chair'));

  return {
    exerciseId,
    exerciseName: name,
    posture: isSeated ? 'SEATED' : 'STANDING',
    hasChairSupport: isSeated,
    defaultCameraPreset: 'FRONTAL',
    demonstrationFocus: exDef?.clinicalObjective || 'Educational physical therapy protocol',
    instructions: exDef?.steps.map((s) => s.instruction) || [
      'Adopt starting posture as instructed by your physiotherapist.',
      'Perform movement smoothly through comfortable range of motion.',
      'Lower with control back to resting baseline.',
    ],
    isAnimationSupported: false,
    unsupportedReason:
      '3D kinematic animation sequence for this protocol is currently pending clinical validation. Please refer to instructional steps and live webcam monitoring.',
    clinicalNote:
      'Always follow individualized prescribed parameters provided by your healthcare provider.',
    phases: [
      {
        phase: 'STARTING_CHECK',
        label: 'Instructional Guide',
        durationSec: 4.0,
        instructionText: exDef?.startingPositionDescription || 'Adopt baseline position.',
        narrationCue: 'Follow instructional guide.',
        targetPose: isSeated ? BASE_SEATED_POSE : BASE_STANDING_POSE,
      },
    ],
  };
}
