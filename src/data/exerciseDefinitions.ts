import { ExerciseDefinition } from '../types/exercise';

export const EXERCISE_DEFINITIONS: ExerciseDefinition[] = [
  // =========================================================================
  // GROUP 1: SHOULDER AND ARM (6 exercises)
  // =========================================================================
  {
    id: 'shoulder-abduction',
    code: 'PT-SA-01',
    name: 'Shoulder Abduction (Scaption)',
    bodyArea: 'SHOULDER_AND_ARM',
    category: 'UPPER_BODY',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'SHOULDER_ABDUCTION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Elevation of the arm in the plane of the scapula to preserve subacromial clearance.',
    clinicalObjective: 'Retrain supraspinatus and middle deltoid activation through progressive humeral elevation without impingement.',
    startingPositionDescription: 'Stand upright with neutral spine, feet shoulder-width apart, arms resting by sides with thumbs pointing forward/upward.',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Posture',
        instruction: 'Stand tall with shoulders relaxed down away from ears, eyes facing straight forward.',
        cue: 'Drop shoulders down away from ears.'
      },
      {
        stepNumber: 2,
        title: 'Scapular Plane Elevation',
        instruction: 'Elevate the arm outward and roughly 30° forward from your side (scaption plane), keeping thumb pointed toward ceiling.',
        cue: 'Raise your arm like pouring from a glass, thumb up.'
      },
      {
        stepNumber: 3,
        title: 'Peak Inflection & Hold',
        instruction: 'Pause smoothly when your arm reaches shoulder level (~90°) or your pain-free limit.',
        cue: 'Pause without hiking your collarbone.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Descent',
        instruction: 'Slowly lower the arm back to your side over 3 seconds with complete control.',
        cue: 'Control the descent slowly; resist gravity.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Mid-torso height (~1.0 m / 3.3 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Clear 2m x 2m standing area with lateral arm clearance',
      framingInstructions: 'Full torso, head, and extended arm span must remain in frame throughout the motion.'
    },
    landmarks: {
      primaryJointName: 'Glenohumeral Joint (Shoulder)',
      vertexLandmark: 'Shoulder (Landmark 11 or 12)',
      proximalLandmark: 'Hip (Landmark 23 or 24)',
      distalLandmark: 'Elbow (Landmark 13 or 14)',
      measuredAngleDescription: 'Angle between trunk vertical vector (hip-shoulder) and humerus vector (shoulder-elbow).',
      planeOfMeasurement: 'Coronal / Scapular Plane (Frontal View)'
    },
    baselineAngleDegrees: 15,
    targetInflectionDegrees: 90,
    toleranceAngleDegrees: 8,
    recommendedConcentricSec: 3,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 3,
    movementPhases: [
      { phase: 'STARTING', targetAngleDegrees: 15, durationSeconds: 1, description: 'Arm relaxed at side in neutral position' },
      { phase: 'CONCENTRIC', targetAngleDegrees: 90, durationSeconds: 3, description: 'Smooth upward scaption elevation' },
      { phase: 'INFLECTION_HOLD', targetAngleDegrees: 90, durationSeconds: 1, description: 'Brief isometric stability pause at shoulder height' },
      { phase: 'ECCENTRIC', targetAngleDegrees: 15, durationSeconds: 3, description: 'Controlled downward descent' }
    ],
    compensatoryMovements: [
      {
        id: 'cm-shoulder-hiking',
        name: 'Upper Trapezius Shrug (Shoulder Hike)',
        description: 'Lifting the clavicle/scapula excessively before humeral abduction begins.',
        warningText: 'Avoid hiking shoulder toward ear.',
        correctiveCue: 'Keep your shoulder blades pressed gently downward while lifting.'
      },
      {
        id: 'cm-lateral-trunk-lean',
        name: 'Contralateral Trunk Lean',
        description: 'Tilting spine sideways to artificially increase arm height.',
        warningText: 'Do not lean torso away from the exercising arm.',
        correctiveCue: 'Keep your ribs level and spine straight like a pillar.'
      }
    ],
    safety: {
      stopConditions: [
        'Sharp, pinching pain inside the top of the shoulder joint (> 3/10 severity)',
        'Clicking accompanied by sudden weakness or inability to sustain the arm',
        'Radicular pain or numbness traveling down into the hand'
      ],
      precautions: [
        'Patients with diagnosed subacromial bursitis should limit elevation to 70° initially',
        'Avoid internal rotation (thumb down) as this narrows the subacromial space'
      ]
    },
    contraindications: [
      'Acute rotator cuff full-thickness rupture prior to surgical review',
      'Recent shoulder dislocation with persistent multidirectional instability',
      'Acute fracture of proximal humerus or clavicle'
    ]
  },
  {
    id: 'shoulder-flexion',
    code: 'PT-SA-02',
    name: 'Shoulder Forward Flexion',
    bodyArea: 'SHOULDER_AND_ARM',
    category: 'UPPER_BODY',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'SHOULDER_FLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Forward elevation of the arm in the sagittal plane targeting anterior deltoid and coracobrachialis.',
    clinicalObjective: 'Restore functional overhead reaching capability while maintaining thoracic extension and neutral lumbar curvature.',
    startingPositionDescription: 'Stand upright facing forward, arm resting by side, thumb pointing forward.',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Alignment',
        instruction: 'Stand upright with your core gently engaged, arms hanging naturally at your sides.',
        cue: 'Keep your chest open and tall.'
      },
      {
        stepNumber: 2,
        title: 'Forward Elevation',
        instruction: 'Smoothly lift your arm directly forward and upward in front of your body, keeping elbow straight.',
        cue: 'Reach straight forward and up as if pointing to the wall in front.'
      },
      {
        stepNumber: 3,
        title: 'Target Inflection',
        instruction: 'Raise arm to eye level (~90°) or comfortable overhead elevation (up to 120°).',
        cue: 'Stop if lower back begins to arch.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Lowering',
        instruction: 'Lower arm smoothly along the same forward path over 3 seconds.',
        cue: 'Keep arm moving in a straight vertical track.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Mid-torso height (~1.0 m / 3.3 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Clear 2m x 2m area with space to elevate arm forward',
      framingInstructions: 'Patient must stand in 90° profile to camera so side of body from head to knee is visible.'
    },
    landmarks: {
      primaryJointName: 'Shoulder Joint',
      vertexLandmark: 'Shoulder (Landmark 11 or 12)',
      proximalLandmark: 'Hip (Landmark 23 or 24)',
      distalLandmark: 'Elbow (Landmark 13 or 14)',
      measuredAngleDescription: 'Angle between vertical spine axis (hip-to-shoulder) and forward humerus (shoulder-to-elbow).',
      planeOfMeasurement: 'Sagittal Plane (Side Profile View)'
    },
    baselineAngleDegrees: 10,
    targetInflectionDegrees: 90,
    toleranceAngleDegrees: 8,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-lumbar-hyperlordosis',
        name: 'Lumbar Spine Arching',
        description: 'Arching lower back backward to fake higher arm elevation.',
        warningText: 'Do not arch your lower back.',
        correctiveCue: 'Gently tuck your tailbone and brace your abdomen.'
      },
      {
        id: 'cm-elbow-bend',
        name: 'Compensatory Elbow Flexion',
        description: 'Bending the elbow to reduce lever arm load.',
        warningText: 'Keep elbow extended straight.',
        correctiveCue: 'Maintain a long, straight arm throughout the reach.'
      }
    ],
    safety: {
      stopConditions: [
        'Anterior shoulder pinching or sharp pain',
        'Sudden loss of control or tremor'
      ],
      precautions: ['For cervical radiculopathy patients, do not exceed 90° flexion']
    },
    contraindications: [
      'Acute proximal humerus fracture',
      'Acute anterior shoulder labral detachment without medical clearance'
    ]
  },
  {
    id: 'shoulder-external-rotation',
    code: 'PT-SA-03',
    name: 'Shoulder External Rotation',
    bodyArea: 'SHOULDER_AND_ARM',
    category: 'UPPER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'SHOULDER_ROTATION',
    difficulty: 'INTERMEDIATE',
    monitoringSupport: 'INSTRUCTION_ONLY',
    shortDescription: 'Infraspinatus and teres minor recruitment with elbow tucked at 90° against the ribcage.',
    clinicalObjective: 'Strengthen posterior rotator cuff stabilizers to counteract rounded shoulder posture and humerus anterior glide.',
    startingPositionDescription: 'Sit or stand tall. Bend elbow to 90°, tucking a small folded towel between elbow and ribs. Forearm points forward.',
    equipment: ['SMALL_TOWEL_ROLL', 'LIGHT_RESISTANCE_BAND'],
    steps: [
      {
        stepNumber: 1,
        title: 'Setup & Pinning',
        instruction: 'Bend elbow to 90 degrees with thumb pointing up. Squeeze folded towel gently against ribs.',
        cue: 'Keep your elbow pinned to your side throughout.'
      },
      {
        stepNumber: 2,
        title: 'Outward Rotation',
        instruction: 'Rotate your forearm outward away from your abdomen while keeping your elbow stationary at your side.',
        cue: 'Rotate like a gate opening on a hinge.'
      },
      {
        stepNumber: 3,
        title: 'End-Range Squeeze',
        instruction: 'Hold for 2 seconds at end of comfortable rotation (typically 30°–45° outward).',
        cue: 'Feel the muscle working behind your shoulder blade.'
      },
      {
        stepNumber: 4,
        title: 'Return Path',
        instruction: 'Slowly return forearm back across to the starting forward position over 3 seconds.',
        cue: 'Do not let the towel drop.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '1.5 - 2.0 meters (5-6 ft)',
      cameraHeight: 'Chest height (~1.1 m / 3.6 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Small seated or standing footprint',
      framingInstructions: 'Upper body and torso framed from waist to head.'
    },
    landmarks: {
      primaryJointName: 'Shoulder Transverse Rotation',
      vertexLandmark: 'Elbow (Landmark 13 or 14)',
      proximalLandmark: 'Shoulder (Landmark 11 or 12)',
      distalLandmark: 'Wrist (Landmark 15 or 16)',
      measuredAngleDescription: 'Transverse plane rotational arc of forearm relative to coronal torso plane.',
      planeOfMeasurement: 'Transverse Plane (Requires 3D IMU or Top-down Depth View)'
    },
    baselineAngleDegrees: 0,
    targetInflectionDegrees: 45,
    toleranceAngleDegrees: 6,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 2,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-elbow-drifting',
        name: 'Elbow Winging (Abduction Cheat)',
        description: 'Allowing elbow to float outward away from ribcage to simulate greater rotation.',
        warningText: 'Do not let elbow drift away from ribs.',
        correctiveCue: 'Maintain firm, constant pressure against the towel roll.'
      },
      {
        id: 'cm-wrist-cocking',
        name: 'Wrist Extension Cheat',
        description: 'Cocking wrist backward instead of rotating the humerus.',
        warningText: 'Keep wrist straight in line with forearm.',
        correctiveCue: 'Keep wrist rigid like a steel rod.'
      }
    ],
    safety: {
      stopConditions: [
        'Sharp anterior joint capsule pain',
        'Clicking accompanied by apprehension or instability'
      ],
      precautions: ['Use light tension only; rotator cuff responds to endurance, not maximal loading']
    },
    contraindications: [
      'Subscapularis surgical repair in acute immobilization phase',
      'Acute anterior shoulder instability'
    ]
  },
  {
    id: 'elbow-flexion-extension',
    code: 'PT-SA-04',
    name: 'Elbow Flexion & Extension (Bicep Curl)',
    bodyArea: 'SHOULDER_AND_ARM',
    category: 'UPPER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'ELBOW_FLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Controlled sagittal elbow flexion and extension isolating biceps brachii and brachialis.',
    clinicalObjective: 'Restore functional elbow joint mobility and muscular endurance without anterior shoulder cheat.',
    startingPositionDescription: 'Stand upright with arms fully extended at sides (~170°), palms facing forward (supinated).',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Position',
        instruction: 'Stand tall with feet hip-width apart. Arms hanging straight down with elbows extended.',
        cue: 'Keep upper arms anchored straight down along your ribs.'
      },
      {
        stepNumber: 2,
        title: 'Flexion Curl',
        instruction: 'Bend your elbows to lift wrists toward shoulders over 2 seconds, keeping elbows stationary.',
        cue: 'Squeeze biceps without swinging your torso.'
      },
      {
        stepNumber: 3,
        title: 'Contraction Peak',
        instruction: 'Pause momentarily at full comfortable curl inflection (~50° interior angle).',
        cue: 'Brief squeeze at top.'
      },
      {
        stepNumber: 4,
        title: 'Full Extension Return',
        instruction: 'Lower arms smoothly over 3 seconds until elbows return to full straight extension.',
        cue: 'Lower all the way down until elbows are fully straight.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Mid-torso height (~1.0 m / 3.3 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Clear 2m x 2m standing area',
      framingInstructions: 'Torso, shoulders, elbows, and wrists must remain visible throughout the curl.'
    },
    landmarks: {
      primaryJointName: 'Elbow Joint',
      vertexLandmark: 'Elbow (Landmark 13 or 14)',
      proximalLandmark: 'Shoulder (Landmark 11 or 12)',
      distalLandmark: 'Wrist (Landmark 15 or 16)',
      measuredAngleDescription: 'Interior angle formed between shoulder-elbow vector and elbow-wrist vector.',
      planeOfMeasurement: 'Coronal / Sagittal Plane (Frontal View)'
    },
    baselineAngleDegrees: 170,
    targetInflectionDegrees: 50,
    toleranceAngleDegrees: 10,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-anterior-elbow-drift',
        name: 'Anterior Shoulder Flexion Swing',
        description: 'Elbow moves forward during ascent, engaging anterior deltoid instead of biceps.',
        warningText: 'Elbows drifting forward during lift.',
        correctiveCue: 'Imagine elbows glued to your waist; only the forearms should move.'
      },
      {
        id: 'cm-incomplete-extension',
        name: 'Incomplete Extension (Half Reps)',
        description: 'Stopping lowering phase at 120° rather than full terminal extension.',
        warningText: 'Incomplete extension detected.',
        correctiveCue: 'Lower arms completely until elbows are straight before starting next rep.'
      }
    ],
    safety: {
      stopConditions: [
        'Acute pain at anterior cubital fossa or distal biceps tendon insertion',
        'Medial or lateral epicondylar burning pain'
      ],
      precautions: ['Avoid ballistic momentum or dropping weights rapidly']
    },
    contraindications: [
      'Acute distal biceps tendon rupture',
      'Active elbow joint effusion'
    ]
  },
  {
    id: 'wrist-flexion-extension',
    code: 'PT-SA-05',
    name: 'Wrist Flexion & Extension',
    bodyArea: 'SHOULDER_AND_ARM',
    category: 'UPPER_BODY',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'WRIST_FLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'INSTRUCTION_ONLY',
    shortDescription: 'Forearm-supported wrist flexion and extension restoring radiocarpal mobility and tendon glide.',
    clinicalObjective: 'Mobilize wrist flexor/extensor tendon complexes and restore functional wrist extension for weight-bearing tasks.',
    startingPositionDescription: 'Sit beside a table. Rest forearm flat along the table edge with hand hanging over the side, palm facing down.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Forearm Support',
        instruction: 'Rest forearm flat on table with wrist positioned directly over the edge, fingers relaxed.',
        cue: 'Keep forearm completely flat against surface.'
      },
      {
        stepNumber: 2,
        title: 'Extension Phase',
        instruction: 'Slowly curl hand upward toward ceiling as far as comfortable over 2 seconds.',
        cue: 'Lift knuckles upward while keeping forearm down.'
      },
      {
        stepNumber: 3,
        title: 'Hold & Lower',
        instruction: 'Hold at top for 2 seconds, then smoothly lower hand down past neutral into gentle flexion.',
        cue: 'Lower smoothly through full pain-free arc.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '1.0 - 1.5 meters (3-5 ft)',
      cameraHeight: 'Tabletop height (~0.8 m / 2.6 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Tabletop or desk surface with chair',
      framingInstructions: 'Close-up framing of forearm and hand from side view.'
    },
    landmarks: {
      primaryJointName: 'Radiocarpal Joint (Wrist)',
      vertexLandmark: 'Wrist (Landmark 15 or 16)',
      proximalLandmark: 'Elbow (Landmark 13 or 14)',
      distalLandmark: 'Index Finger Base (Landmark 19 or 20)',
      measuredAngleDescription: 'Angle between forearm axis and metacarpal plane.',
      planeOfMeasurement: 'Sagittal Plane (Tabletop Profile)'
    },
    baselineAngleDegrees: 180,
    targetInflectionDegrees: 135,
    toleranceAngleDegrees: 8,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 2,
    recommendedEccentricSec: 2,
    compensatoryMovements: [
      {
        id: 'cm-forearm-lifting',
        name: 'Forearm Lifting Off Surface',
        description: 'Lifting elbow or forearm off table to fake wrist angle.',
        warningText: 'Forearm must stay pinned to table.',
        correctiveCue: 'Press your forearm gently into the table; only your hand should move.'
      }
    ],
    safety: {
      stopConditions: [
        'Sharp electrical shooting sensation or numbness into fingers (carpal tunnel irritation)',
        'Severe dorsal wrist impingement pain'
      ],
      precautions: ['Perform gentle active motion before adding any resistance bands or dumbbells']
    },
    contraindications: [
      'Acute distal radius Colles fracture without orthopedic healing clearance',
      'Acute scaphoid fracture'
    ]
  },
  {
    id: 'scapular-retraction',
    code: 'PT-SA-06',
    name: 'Scapular Retraction (Blade Squeeze)',
    bodyArea: 'SHOULDER_AND_ARM',
    category: 'UPPER_BODY',
    clinicalGoal: 'POSTURAL_ALIGNMENT',
    primaryJoint: 'SCAPULAR_RETRACTION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'INSTRUCTION_ONLY',
    shortDescription: 'Rhomboid and middle trapezius recruitment drawing scapulae medial and downward.',
    clinicalObjective: 'Correct protracted shoulder girdle posture and restore optimal scapulothoracic resting position.',
    startingPositionDescription: 'Sit or stand tall with spine erect, arms resting relaxed by sides, elbows bent at 90°.',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Neutral Spine Alignment',
        instruction: 'Sit tall with feet flat on floor. Relax shoulders away from ears.',
        cue: 'Grow tall through the crown of your head.'
      },
      {
        stepNumber: 2,
        title: 'Retraction Squeeze',
        instruction: 'Gently draw your shoulder blades backward toward each other and slightly downward as if tucking them into your back pockets.',
        cue: 'Imagine squeezing an orange between your shoulder blades.'
      },
      {
        stepNumber: 3,
        title: 'Sustained Hold',
        instruction: 'Hold the isometric squeeze for 5 full seconds while breathing naturally.',
        cue: 'Do not hold your breath; breathe calmly.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Release',
        instruction: 'Slowly release shoulder blades back to neutral position over 3 seconds.',
        cue: 'Release slowly; do not snap forward into a slump.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 meters (6 ft)',
      cameraHeight: 'Mid-back height (~1.1 m / 3.6 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Small seated space',
      framingInstructions: 'Patient seated facing away from camera or 45° angle to capture scapular glide.'
    },
    landmarks: {
      primaryJointName: 'Scapulothoracic Articulation',
      vertexLandmark: 'Mid-Thoracic Spine (Virtual midpoint between Landmarks 11 & 12)',
      proximalLandmark: 'Left Shoulder (Landmark 11)',
      distalLandmark: 'Right Shoulder (Landmark 12)',
      measuredAngleDescription: 'Bilateral medial scapular translation distance relative to spinal column.',
      planeOfMeasurement: 'Coronal Plane Posterior (Best monitored with dual IMU sensor)'
    },
    baselineAngleDegrees: 90,
    targetInflectionDegrees: 110,
    toleranceAngleDegrees: 8,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 5,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-shoulder-shrug-retract',
        name: 'Shoulder Shrug During Squeeze',
        description: 'Elevating shoulders toward ears instead of squeezing backward and downward.',
        warningText: 'Do not hike shoulders upward.',
        correctiveCue: 'Slide shoulder blades down toward your back pockets.'
      },
      {
        id: 'cm-cervical-protraction',
        name: 'Head Poking Forward',
        description: 'Jutting chin forward while pulling shoulder blades back.',
        warningText: 'Keep neck tall and chin tucked.',
        correctiveCue: 'Keep ears aligned directly over your shoulders.'
      }
    ],
    safety: {
      stopConditions: [
        'Sharp mid-thoracic rib subluxation pain',
        'Dizziness or numbness in arms'
      ],
      precautions: ['Avoid over-retracting into lumbar hyperlordosis']
    },
    contraindications: [
      'Acute sternal fracture or costochondritis flare-up',
      'Acute posterior thoracic disc prolapse'
    ]
  },

  // =========================================================================
  {
    id: 'shoulder-extension',
    code: 'PT-SA-07',
    name: 'Shoulder Extension',
    bodyArea: 'SHOULDER_AND_ARM',
    category: 'UPPER_BODY',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'SHOULDER_EXTENSION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Posterior reach of the arm backward in the sagittal plane.',
    clinicalObjective: 'Retrain posterior deltoid, latissimus dorsi, and teres major activation with neutral spine.',
    startingPositionDescription: 'Stand upright facing forward, arms resting comfortably by sides.',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Posture',
        instruction: 'Stand upright with ribs knit down and abdominal muscles gently braced.',
        cue: 'Keep chest upright without leaning forward.'
      },
      {
        stepNumber: 2,
        title: 'Posterior Arm Reach',
        instruction: 'Smoothly draw arm backward behind your hip while keeping elbow straight.',
        cue: 'Reach arm straight back behind your body.'
      },
      {
        stepNumber: 3,
        title: 'End Range Pause',
        instruction: 'Pause for 1 second at comfortable end range (~45°).',
        cue: 'Hold without tipping your shoulders forward.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Return',
        instruction: 'Return arm slowly to neutral starting position over 2 seconds.',
        cue: 'Return arm smoothly under control.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Mid-torso height (~1.0 m / 3.3 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Clear area allowing arm to extend backward without hitting walls',
      framingInstructions: 'Stand at 90° profile so camera clearly sees shoulder, hip, and rearward arm path.'
    },
    landmarks: {
      primaryJointName: 'Glenohumeral Joint (Posterior)',
      vertexLandmark: 'Shoulder (Landmark 11 or 12)',
      proximalLandmark: 'Hip (Landmark 23 or 24)',
      distalLandmark: 'Elbow (Landmark 13 or 14)',
      measuredAngleDescription: 'Angle between vertical spine axis and humerus projecting posteriorly.',
      planeOfMeasurement: 'Sagittal Plane (Side Profile View)'
    },
    baselineAngleDegrees: 10,
    targetInflectionDegrees: 45,
    toleranceAngleDegrees: 8,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 2,
    compensatoryMovements: [
      {
        id: 'cm-forward-trunk-lean-ext',
        name: 'Anterior Trunk Tipping',
        description: 'Bending torso forward to artificially make arm look higher.',
        warningText: 'Do not bend chest forward.',
        correctiveCue: 'Stay tall like a tree trunk while arm reaches back.'
      }
    ],
    safety: {
      stopConditions: [
        'Anterior shoulder capsule pinching pain',
        'Numbness or tingling down arm'
      ],
      precautions: [
        'Patients with anterior shoulder instability should avoid excessive hyperextension'
      ]
    },
    contraindications: [
      'Acute anterior labral tear with active apprehension',
      'Recent shoulder surgery with posterior motion restriction'
    ]
  },
  {
    id: 'shoulder-internal-rotation',
    code: 'PT-SA-08',
    name: 'Shoulder Internal Rotation',
    bodyArea: 'SHOULDER_AND_ARM',
    category: 'UPPER_BODY',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'SHOULDER_ROTATION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'EXPERIMENTAL',
    shortDescription: 'Medial rotation of the humerus bringing the forearm inward toward the abdomen.',
    clinicalObjective: 'Condition subscapularis rotator cuff musculature while keeping elbow pinned to side.',
    startingPositionDescription: 'Stand upright, elbow flexed at 90° tucked against ribs, forearm pointing forward.',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Setup',
        instruction: 'Bend elbow to 90 degrees with upper arm resting against your ribcage.',
        cue: 'Pin elbow gently to side.'
      },
      {
        stepNumber: 2,
        title: 'Inward Sweep',
        instruction: 'Rotate forearm inward across your stomach without letting elbow lift away from ribs.',
        cue: 'Draw hand inward across your belly button.'
      },
      {
        stepNumber: 3,
        title: 'Peak Hold',
        instruction: 'Hold for 1 second as hand touches abdomen.',
        cue: 'Keep shoulders relaxed and level.'
      },
      {
        stepNumber: 4,
        title: 'Return to Center',
        instruction: 'Slowly return forearm forward to neutral position.',
        cue: 'Control the motion on the way out.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '1.8 - 2.2 meters (6-7 ft)',
      cameraHeight: 'Chest height (~1.1 m / 3.6 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Standing space facing camera',
      framingInstructions: 'Upper torso and both arms visible from waist to head.'
    },
    landmarks: {
      primaryJointName: 'Glenohumeral Joint (Internal Rotation)',
      vertexLandmark: 'Elbow (Landmark 13 or 14)',
      proximalLandmark: 'Shoulder (Landmark 11 or 12)',
      distalLandmark: 'Wrist (Landmark 15 or 16)',
      measuredAngleDescription: 'Transverse medial excursion of wrist toward torso centerline.',
      planeOfMeasurement: 'Transverse Plane (Frontal Camera Approximation)'
    },
    baselineAngleDegrees: 15,
    targetInflectionDegrees: 60,
    toleranceAngleDegrees: 10,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 2,
    compensatoryMovements: [
      {
        id: 'cm-elbow-flaring-in',
        name: 'Elbow Abduction Flare',
        description: 'Lifting elbow away from ribs during rotation.',
        warningText: 'Keep elbow pinned to your side.',
        correctiveCue: 'Imagine holding a magazine between your elbow and your ribs.'
      }
    ],
    safety: {
      stopConditions: ['Sharp pain in front of shoulder'],
      precautions: ['Maintain 90 degree elbow flexion']
    },
    contraindications: ['Acute subscapularis tendon repair within protective phase']
  },
  {
    id: 'cross-body-shoulder',
    code: 'PT-SA-09',
    name: 'Cross-Body Shoulder Adduction',
    bodyArea: 'SHOULDER_AND_ARM',
    category: 'UPPER_BODY',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'SHOULDER_ABDUCTION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Horizontal adduction of the arm across the chest to stretch the posterior shoulder capsule.',
    clinicalObjective: 'Mobilize posterior glenohumeral capsule and stretch infraspinatus / posterior deltoid.',
    startingPositionDescription: 'Stand upright facing camera, arm elevated to chest height pointing forward.',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Position',
        instruction: 'Bring arm up to chest height directly in front of you.',
        cue: 'Raise arm to chest height.'
      },
      {
        stepNumber: 2,
        title: 'Cross-Body Reach',
        instruction: 'Gently draw the arm horizontally across your chest toward the opposite shoulder.',
        cue: 'Reach across your chest toward opposite shoulder.'
      },
      {
        stepNumber: 3,
        title: 'Stretch Pause',
        instruction: 'Hold the gentle stretch across chest for 2 seconds without twisting spine.',
        cue: 'Keep chest facing forward.'
      },
      {
        stepNumber: 4,
        title: 'Return Path',
        instruction: 'Smoothly return arm back to forward neutral.',
        cue: 'Open arm back to starting point.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Chest height (~1.1 m / 3.6 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Standing clearance in front of camera',
      framingInstructions: 'Face camera directly; shoulders, chest, and arms fully visible.'
    },
    landmarks: {
      primaryJointName: 'Glenohumeral Joint (Horizontal Adduction)',
      vertexLandmark: 'Ipsilateral Shoulder (Landmark 11 or 12)',
      proximalLandmark: 'Contralateral Shoulder (Landmark 12 or 11)',
      distalLandmark: 'Elbow (Landmark 13 or 14)',
      measuredAngleDescription: 'Angle between clavicular line and adducted humerus vector.',
      planeOfMeasurement: 'Transverse / Coronal Plane (Frontal View)'
    },
    baselineAngleDegrees: 85,
    targetInflectionDegrees: 35,
    toleranceAngleDegrees: 10,
    recommendedConcentricSec: 3,
    recommendedHoldSec: 2,
    recommendedEccentricSec: 2,
    compensatoryMovements: [
      {
        id: 'cm-torso-twisting-cross',
        name: 'Trunk Rotation Compensation',
        description: 'Twisting torso to fake arm cross-body reach.',
        warningText: 'Do not rotate your chest.',
        correctiveCue: 'Keep shoulders square to the camera lens.'
      }
    ],
    safety: {
      stopConditions: ['Pinching on top of shoulder (AC joint pain)'],
      precautions: ['Do not yank arm with opposite hand aggressively']
    },
    contraindications: ['Acute AC joint sprain (Grade II/III)']
  },
  {
    id: 'wall-slides',
    code: 'PT-SA-10',
    name: 'Wall Slides',
    bodyArea: 'SHOULDER_AND_ARM',
    category: 'UPPER_BODY',
    clinicalGoal: 'MOTOR_CONTROL',
    primaryJoint: 'SCAPULAR_RETRACTION',
    difficulty: 'INTERMEDIATE',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Upward sliding of forearms in a W to Y pattern to train serratus anterior upward rotation.',
    clinicalObjective: 'Retrain serratus anterior activation and upward scapular rotation during bilateral elevation.',
    startingPositionDescription: 'Stand facing camera (or against wall), arms in "W" shape with elbows bent ~90° at shoulder width.',
    equipment: ['WALL'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting "W" Position',
        instruction: 'Set elbows at shoulder height bent 90 degrees with hands up.',
        cue: 'Make a W shape with your arms.'
      },
      {
        stepNumber: 2,
        title: 'Upward Slide to "Y"',
        instruction: 'Slowly glide arms upward into a wide "Y" shape while engaging your core.',
        cue: 'Slide arms up and outward into a Y.'
      },
      {
        stepNumber: 3,
        title: 'Overhead Extension',
        instruction: 'Pause at the peak for 1 second with shoulder blades wrapping around ribs.',
        cue: 'Hold at top without arching lower back.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Reset',
        instruction: 'Glide arms slowly back down into starting "W" shape over 3 seconds.',
        cue: 'Pull elbows gently down and in.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Mid-torso height (~1.0 m / 3.3 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Clear area allowing bilateral arm extension overhead',
      framingInstructions: 'Full upper body from hips to overhead reach must remain in frame.'
    },
    landmarks: {
      primaryJointName: 'Scapulothoracic & Glenohumeral Joints',
      vertexLandmark: 'Shoulder (Landmarks 11 and 12)',
      proximalLandmark: 'Hip (Landmarks 23 and 24)',
      distalLandmark: 'Wrist (Landmarks 15 and 16)',
      measuredAngleDescription: 'Bilateral humeral elevation angle from horizontal W position to overhead Y position.',
      planeOfMeasurement: 'Coronal Plane (Frontal View)'
    },
    baselineAngleDegrees: 85,
    targetInflectionDegrees: 145,
    toleranceAngleDegrees: 12,
    recommendedConcentricSec: 3,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-lumbar-arch-wall',
        name: 'Lumbar Hyperextension',
        description: 'Arching lower back away from wall as arms elevate.',
        warningText: 'Avoid arching your lower back.',
        correctiveCue: 'Keep ribs gently braced down toward belt buckle.'
      }
    ],
    safety: {
      stopConditions: ['Impingement pain in top of shoulder'],
      precautions: ['Stop below pain threshold if rotator cuff tendinopathy exists']
    },
    contraindications: ['Acute shoulder dislocation with multi-directional instability']
  },

  // =========================================================================
// GROUP 2: LEG AND KNEE (6 exercises)
  // =========================================================================
  {
    id: 'seated-knee-extension',
    code: 'PT-LK-01',
    name: 'Seated Terminal Knee Extension',
    bodyArea: 'LEG_AND_KNEE',
    category: 'LOWER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'KNEE_FLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Open-kinetic chain knee extension activating vastus medialis oblique (VMO) and quadriceps.',
    clinicalObjective: 'Restore terminal 0°–10° knee extension post-ACL reconstruction or total knee arthroplasty (TKA).',
    startingPositionDescription: 'Sit upright on a sturdy chair with thighs fully supported, knees bent at 90°, feet resting near floor.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Seated Posture',
        instruction: 'Sit tall on a sturdy chair with back supported and hands holding chair sides.',
        cue: 'Sit tall on sit-bones; avoid slumping.'
      },
      {
        stepNumber: 2,
        title: 'Extension Kick',
        instruction: 'Slowly straighten your exercising knee upward until leg is completely straight out in front.',
        cue: 'Straighten your knee fully and pull toes toward your nose.'
      },
      {
        stepNumber: 3,
        title: 'Terminal Contraction Hold',
        instruction: 'Hold the leg completely straight for 2 seconds while tightening quadriceps muscle.',
        cue: 'Tighten thigh muscle firmly like locking a door.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Descent',
        instruction: 'Lower foot slowly back to the 90° resting position over 3 seconds.',
        cue: 'Control the lower; do not let your leg drop down.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Knee height (~0.6 m / 2.0 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Clear lateral space for chair and full leg extension',
      framingInstructions: 'Patient seated in lateral profile. Hip, knee, and ankle of exercising leg must be clearly visible.'
    },
    landmarks: {
      primaryJointName: 'Tibiofemoral Joint (Knee)',
      vertexLandmark: 'Knee (Landmark 25 or 26)',
      proximalLandmark: 'Hip (Landmark 23 or 24)',
      distalLandmark: 'Ankle (Landmark 27 or 28)',
      measuredAngleDescription: 'Interior angle formed between hip-to-knee and knee-to-ankle segments.',
      planeOfMeasurement: 'Sagittal Plane (Side Profile View)'
    },
    baselineAngleDegrees: 90,
    targetInflectionDegrees: 175,
    toleranceAngleDegrees: 8,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 2,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-posterior-pelvic-slump',
        name: 'Posterior Pelvic Slump',
        description: 'Slumping backward in chair to relieve hamstring tension during extension.',
        warningText: 'Avoid slumping backward.',
        correctiveCue: 'Keep your chest tall and maintain a slight natural arch in your lower back.'
      },
      {
        id: 'cm-incomplete-knee-extension',
        name: 'Incomplete Terminal Extension',
        description: 'Failing to reach terminal 170°–180° extension due to quadriceps lag.',
        warningText: 'Extension incomplete (lag detected).',
        correctiveCue: 'Try to achieve that last 5 degrees of straightness and tighten the front of your thigh.'
      }
    ],
    safety: {
      stopConditions: [
        'Sharp retropatellar catching pain under the kneecap',
        'Inability to hold the leg up due to sudden quadriceps inhibition'
      ],
      precautions: ['For acute patellofemoral syndrome, limit extension to 90°–45° arc initially']
    },
    contraindications: [
      'Early ACL autograft healing without physician clearance for active open-chain extension',
      'Acute patellar dislocation with ligamentous disruption'
    ]
  },
  {
    id: 'standing-knee-flexion',
    code: 'PT-LK-02',
    name: 'Standing Knee Flexion (Hamstring Curl)',
    bodyArea: 'LEG_AND_KNEE',
    category: 'LOWER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'KNEE_FLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Active hamstring curl performed in standing with support, isolating knee flexor musculature.',
    clinicalObjective: 'Improve hamstring strength and active knee flexion range while preserving neutral pelvic alignment.',
    startingPositionDescription: 'Stand upright holding a sturdy chair or wall for light balance support, feet hip-width apart.',
    equipment: ['STURDY_CHAIR', 'WALL'],
    steps: [
      {
        stepNumber: 1,
        title: 'Stable Stance',
        instruction: 'Stand tall with fingertips lightly touching chair or wall for balance. Knees aligned side by side.',
        cue: 'Keep standing leg slightly soft, do not lock out.'
      },
      {
        stepNumber: 2,
        title: 'Backward Curl',
        instruction: 'Bend your exercising knee backward, lifting your heel toward your buttocks over 2 seconds.',
        cue: 'Keep your thighs parallel; do not let exercising thigh drift forward.'
      },
      {
        stepNumber: 3,
        title: 'Peak Flexion Hold',
        instruction: 'Hold at top inflection (~90° or greater) for 1 second while maintaining level hips.',
        cue: 'Keep your pelvis level like a bucket of water.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Descent',
        instruction: 'Slowly lower foot back to floor over 3 seconds.',
        cue: 'Lower with control until foot touches floor.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Mid-thigh height (~0.8 m / 2.6 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Clear 2m x 2m standing area with chair or wall',
      framingInstructions: 'Patient in side lateral profile. Hip, knee, and ankle clearly in view.'
    },
    landmarks: {
      primaryJointName: 'Knee Joint (Posterior Arc)',
      vertexLandmark: 'Knee (Landmark 25 or 26)',
      proximalLandmark: 'Hip (Landmark 23 or 24)',
      distalLandmark: 'Ankle (Landmark 27 or 28)',
      measuredAngleDescription: 'Angle formed between thigh axis and lower leg axis during backward curl.',
      planeOfMeasurement: 'Sagittal Plane (Side Profile View)'
    },
    baselineAngleDegrees: 175,
    targetInflectionDegrees: 90,
    toleranceAngleDegrees: 10,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-hip-flexion-cheat',
        name: 'Thigh Drifting Forward (Hip Flexion)',
        description: 'Swinging thigh forward to reduce hamstring workload.',
        warningText: 'Thigh is drifting forward.',
        correctiveCue: 'Keep knees side by side throughout the curl.'
      },
      {
        id: 'cm-lumbar-lordosis-curl',
        name: 'Lower Back Arching',
        description: 'Arching lower back to gain heel height.',
        warningText: 'Avoid arching lower back.',
        correctiveCue: 'Keep your core braced and tailbone tucked.'
      }
    ],
    safety: {
      stopConditions: [
        'Sudden hamstring muscle cramp or acute tearing sensation',
        'Loss of balance'
      ],
      precautions: ['Always maintain light touch balance support']
    },
    contraindications: [
      'Acute grade 2 or 3 hamstring strain',
      'Acute baker cyst rupture'
    ]
  },
  {
    id: 'straight-leg-raise',
    code: 'PT-LK-03',
    name: 'Straight Leg Raise (Supine SLR)',
    bodyArea: 'LEG_AND_KNEE',
    category: 'LOWER_BODY',
    clinicalGoal: 'MOTOR_CONTROL',
    primaryJoint: 'HIP_FLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'INSTRUCTION_ONLY',
    shortDescription: 'Isometric quadriceps locking followed by active hip flexion to 45° in supine position.',
    clinicalObjective: 'Retrain quadriceps active extension lock and hip flexor coordination without patellofemoral shear.',
    startingPositionDescription: 'Lie flat on your back on a firm mat. Non-exercising knee bent with foot flat on floor. Exercising leg fully straight.',
    equipment: ['EXERCISE_MAT'],
    steps: [
      {
        stepNumber: 1,
        title: 'Quad Set Lock',
        instruction: 'Tighten thigh muscle on your straight leg, pressing back of knee firmly toward floor and pulling toes up.',
        cue: 'Lock knee completely straight before lifting.'
      },
      {
        stepNumber: 2,
        title: 'Controlled Lift',
        instruction: 'Lift straight leg smoothly upward about 12 to 18 inches off the floor (level with opposite bent knee).',
        cue: 'Keep leg rigid as a plank; do not let knee bend.'
      },
      {
        stepNumber: 3,
        title: 'Top Hold',
        instruction: 'Hold for 2 seconds at peak height with knee locked completely straight.',
        cue: 'Hold steady without holding your breath.'
      },
      {
        stepNumber: 4,
        title: 'Slow Lowering',
        instruction: 'Lower leg slowly back to floor over 3 seconds, keeping quad engaged until heel touches down.',
        cue: 'Gentle touchdown with the heel.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 meters (6 ft)',
      cameraHeight: 'Low floor height (~0.4 m / 1.3 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Floor space for full-length exercise mat',
      framingInstructions: 'Lateral profile capturing entire body lying down on floor mat.'
    },
    landmarks: {
      primaryJointName: 'Coxofemoral Joint (Hip)',
      vertexLandmark: 'Hip (Landmark 23 or 24)',
      proximalLandmark: 'Shoulder (Landmark 11 or 12)',
      distalLandmark: 'Knee (Landmark 25 or 26)',
      measuredAngleDescription: 'Angle between torso plane and elevated femur vector.',
      planeOfMeasurement: 'Sagittal Plane (Floor Profile)'
    },
    baselineAngleDegrees: 0,
    targetInflectionDegrees: 45,
    toleranceAngleDegrees: 6,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 2,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-knee-extension-lag',
        name: 'Quadriceps Extension Lag',
        description: 'Knee bends during lift due to weak quadriceps.',
        warningText: 'Knee is bending during lift (extensor lag).',
        correctiveCue: 'Squeeze the front of your thigh harder and keep your knee locked tight.'
      },
      {
        id: 'cm-pelvic-rotation-slr',
        name: 'Pelvic Tilting / Arching',
        description: 'Lower back arching off mat during elevation.',
        warningText: 'Lower back arching off floor.',
        correctiveCue: 'Keep your lower back flat against the mat.'
      }
    ],
    safety: {
      stopConditions: [
        'Sharp groin pinching or labral catching pain',
        'Lumbar spine shooting pain radiating down leg'
      ],
      precautions: ['Never perform if significant extensor lag (> 15°) is present without therapist assistance']
    },
    contraindications: [
      'Acute lumbar disc herniation with positive sciatic tension signs',
      'Recent hip labral tear repair in restricted flexion phase'
    ]
  },
  {
    id: 'standing-hip-abduction',
    code: 'PT-LK-04',
    name: 'Standing Hip Abduction',
    bodyArea: 'LEG_AND_KNEE',
    category: 'LOWER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'HIP_ABDUCTION',
    difficulty: 'INTERMEDIATE',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Lateral leg elevation in standing targeting gluteus medius and pelvic stabilizers.',
    clinicalObjective: 'Strengthen hip abductors to resolve Trendelenburg gait and prevent dynamic knee valgus collapse.',
    startingPositionDescription: 'Stand upright holding a sturdy chair or wall for balance. Feet pointed straight ahead, hip-width apart.',
    equipment: ['STURDY_CHAIR', 'WALL'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Alignment',
        instruction: 'Stand tall with fingertips touching chair for light balance. Weight balanced on standing foot.',
        cue: 'Keep standing knee slightly soft and pelvis level.'
      },
      {
        stepNumber: 2,
        title: 'Lateral Lift',
        instruction: 'Lift your outer leg directly out to the side (~30°–35°), keeping toes pointing straight forward.',
        cue: 'Lead with your heel; do not turn your toes outward.'
      },
      {
        stepNumber: 3,
        title: 'Glute Squeeze Hold',
        instruction: 'Hold for 1 to 2 seconds at top of comfortable lateral abduction.',
        cue: 'Feel the muscle working on the side of your hip.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Return',
        instruction: 'Slowly lower foot back to starting position over 3 seconds.',
        cue: 'Resist the return; do not swing the leg back.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Hip height (~0.9 m / 3.0 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Clear 2m x 2m standing area with lateral leg clearance',
      framingInstructions: 'Patient facing camera directly. Both hips, legs, and feet in frame.'
    },
    landmarks: {
      primaryJointName: 'Hip Joint (Coronal Abduction)',
      vertexLandmark: 'Hip (Landmark 23 or 24)',
      proximalLandmark: 'Shoulder (Landmark 11 or 12)',
      distalLandmark: 'Ankle (Landmark 27 or 28)',
      measuredAngleDescription: 'Angle between vertical spine/pelvic midline and abducted lower limb axis.',
      planeOfMeasurement: 'Coronal Plane (Frontal View)'
    },
    baselineAngleDegrees: 0,
    targetInflectionDegrees: 35,
    toleranceAngleDegrees: 6,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 2,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-lateral-trunk-tilt-hip',
        name: 'Trunk Leaning Away',
        description: 'Tilting torso toward the chair to artificially lift leg higher.',
        warningText: 'Torso leaning sideways.',
        correctiveCue: 'Keep your spine vertical like a flagpole; only the leg moves.'
      },
      {
        id: 'cm-external-foot-rotation',
        name: 'Toes Turning Outward (Hip Flexor Cheat)',
        description: 'Rotating toes outward engages TFL and hip flexors instead of gluteus medius.',
        warningText: 'Toes pointing outward.',
        correctiveCue: 'Keep your toes pointing straight ahead or slightly turned inward.'
      }
    ],
    safety: {
      stopConditions: [
        'Sharp lateral trochanteric bursitis pain',
        'Loss of balance on stance leg'
      ],
      precautions: ['Ensure standing leg glute is strong enough to stabilize pelvis without dipping']
    },
    contraindications: [
      'Acute greater trochanteric pain syndrome flare-up',
      'Recent total hip arthroplasty with specific lateral precaution orders'
    ]
  },
  {
    id: 'sit-to-stand',
    code: 'PT-LK-05',
    name: 'Sit-to-Stand Functional Chair Rise',
    bodyArea: 'LEG_AND_KNEE',
    category: 'LOWER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'KNEE_FLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Functional closed-chain lower limb extension transitioning from seated to full upright standing.',
    clinicalObjective: 'Enhance quadriceps and gluteal concentric/eccentric strength for independent functional transfers and fall prevention.',
    startingPositionDescription: 'Sit on front third of a sturdy chair. Feet flat on floor, shoulder-width apart, pulled slightly behind knees. Arms crossed over chest.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Seated Setup',
        instruction: 'Sit tall near edge of chair. Feet shoulder-width apart, pulled back slightly. Arms crossed over chest.',
        cue: 'Nose over toes before standing.'
      },
      {
        stepNumber: 2,
        title: 'Forward Lean & Rise',
        instruction: 'Lean torso slightly forward from hips (nose over toes) and push down through your heels to stand fully upright.',
        cue: 'Drive through your heels; stand all the way tall.'
      },
      {
        stepNumber: 3,
        title: 'Upright Extension Lock',
        instruction: 'Fully extend hips and knees at top, squeezing glutes momentarily.',
        cue: 'Stand tall with knees soft and hips open.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Seated Descent',
        instruction: 'Hinge hips backward and slowly lower yourself back onto chair over 3 seconds without plopping.',
        cue: 'Sit down gently; do not plop onto the seat.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.5 meters (8 ft)',
      cameraHeight: 'Chair seat height (~0.8 m / 2.6 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Clear 2m x 2m area with space for chair',
      framingInstructions: 'Camera at 90° side profile capturing entire body from head to floor in both seated and standing states.'
    },
    landmarks: {
      primaryJointName: 'Knee and Hip Joint Complexes',
      vertexLandmark: 'Knee (Landmark 25 or 26)',
      proximalLandmark: 'Hip (Landmark 23 or 24)',
      distalLandmark: 'Ankle (Landmark 27 or 28)',
      measuredAngleDescription: 'Bilateral knee flexion angle transitioning from ~90° seated to ~175° standing.',
      planeOfMeasurement: 'Sagittal Plane (Side Profile View)'
    },
    baselineAngleDegrees: 90,
    targetInflectionDegrees: 175,
    toleranceAngleDegrees: 10,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-knee-valgus-collapse',
        name: 'Knee Valgus (Knees Caving Inward)',
        description: 'Knees collapse inward toward midline during ascent or descent.',
        warningText: 'Knees collapsing inward.',
        correctiveCue: 'Keep knees tracking directly over your second toe; do not let them touch.'
      },
      {
        id: 'cm-plopping-down',
        name: 'Eccentric Plopping',
        description: 'Loss of eccentric quadriceps control, dropping abruptly into seat.',
        warningText: 'Loss of control on descent.',
        correctiveCue: 'Control the descent slowly; act like you are sitting onto eggshells.'
      }
    ],
    safety: {
      stopConditions: [
        'Dizziness or orthostatic lightheadedness upon standing',
        'Severe acute patellofemoral catching pain'
      ],
      precautions: ['Ensure chair is securely placed against a wall or non-slip floor']
    },
    contraindications: [
      'Severe vestibular instability with unassisted fall risk',
      'Acute non-weight bearing lower extremity restriction'
    ]
  },
  {
    id: 'supported-heel-raise',
    code: 'PT-LK-06',
    name: 'Supported Heel Raises (Calf Raise)',
    bodyArea: 'LEG_AND_KNEE',
    category: 'LOWER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'ANKLE_PLANTARFLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'INSTRUCTION_ONLY',
    shortDescription: 'Bilateral gastrocnemius and soleus concentric plantarflexion with fingertip balance support.',
    clinicalObjective: 'Improve triceps surae plantarflexor strength and dynamic ankle stabilization during terminal stance phase of gait.',
    startingPositionDescription: 'Stand tall facing a wall or sturdy counter. Place fingertips lightly on surface for balance. Feet hip-width apart.',
    equipment: ['WALL', 'STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Stance',
        instruction: 'Stand tall with feet hip-width apart, weight balanced across balls of both feet. Fingertips lightly resting on wall.',
        cue: 'Keep posture tall and knees straight.'
      },
      {
        stepNumber: 2,
        title: 'Plantarflexion Elevation',
        instruction: 'Push down through big toes and balls of feet to elevate heels as high as comfortable over 2 seconds.',
        cue: 'Rise straight up like an elevator, not forward.'
      },
      {
        stepNumber: 3,
        title: 'Top Hold',
        instruction: 'Pause for 1 to 2 seconds at peak heel elevation.',
        cue: 'Hold balance high on your toes.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Lowering',
        instruction: 'Lower heels slowly back to floor over 3 seconds.',
        cue: 'Lower smoothly until heels touch down lightly.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 meters (6 ft)',
      cameraHeight: 'Lower leg height (~0.5 m / 1.6 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Standing area facing wall or chair',
      framingInstructions: 'Side view of feet, ankles, and lower legs to observe heel elevation height.'
    },
    landmarks: {
      primaryJointName: 'Talocrural Joint (Ankle)',
      vertexLandmark: 'Ankle (Landmark 27 or 28)',
      proximalLandmark: 'Knee (Landmark 25 or 26)',
      distalLandmark: 'Foot Index / Ball of Foot (Landmark 31 or 32)',
      measuredAngleDescription: 'Angle between tibial shaft and foot plantar plane.',
      planeOfMeasurement: 'Sagittal Plane (Lateral Profile)'
    },
    baselineAngleDegrees: 90,
    targetInflectionDegrees: 125,
    toleranceAngleDegrees: 6,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 2,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-ankle-supination-roll',
        name: 'Rolling Onto Outer Foot (Supination)',
        description: 'Heels rolling outward, losing pressure on big toe.',
        warningText: 'Ankles rolling outward.',
        correctiveCue: 'Press down firmly through the balls of your big toes.'
      },
      {
        id: 'cm-forward-hip-thrust',
        name: 'Forward Pelvic Thrust',
        description: 'Thrusting hips forward into wall instead of rising vertically.',
        warningText: 'Do not thrust hips forward.',
        correctiveCue: 'Rise straight up toward the ceiling.'
      }
    ],
    safety: {
      stopConditions: [
        'Acute sharp pain in Achilles tendon or posterior heel',
        'Severe plantar fascial tearing sensation'
      ],
      precautions: ['For diabetic neuropathy patients, inspect skin and balance carefully']
    },
    contraindications: [
      'Acute Achilles tendon partial or full tear',
      'Acute deep vein thrombosis (DVT) in calf'
    ]
  },

  // =========================================================================
  {
    id: 'standing-hip-extension',
    code: 'PT-LK-07',
    name: 'Standing Hip Extension',
    bodyArea: 'LEG_AND_KNEE',
    category: 'LOWER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'HIP_EXTENSION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Posterior drive of the thigh with knee straight to strengthen gluteus maximus.',
    clinicalObjective: 'Isolate gluteus maximus hip extension without compensatory lumbar hyperextension.',
    startingPositionDescription: 'Stand upright holding a chair or counter for light balance support.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Stance',
        instruction: 'Stand upright on support leg with gentle core engagement.',
        cue: 'Stand tall with light hand support on chair.'
      },
      {
        stepNumber: 2,
        title: 'Rearward Leg Drive',
        instruction: 'Press exercising leg backward behind you, keeping knee straight and toe pointing down.',
        cue: 'Squeeze glute and press heel straight back.'
      },
      {
        stepNumber: 3,
        title: 'Peak Squeeze',
        instruction: 'Pause for 1 second at comfortable end range (~25° extension).',
        cue: 'Hold without arching lower back.'
      },
      {
        stepNumber: 4,
        title: 'Return Step',
        instruction: 'Return foot forward to meet the support leg over 2 seconds.',
        cue: 'Lower foot smoothly back to ground.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Hip height (~0.9 m / 3.0 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Clear 2m x 2m area with chair for balance',
      framingInstructions: 'Stand in 90° profile so side of body from torso to feet is visible.'
    },
    landmarks: {
      primaryJointName: 'Coxafemoral Joint (Posterior)',
      vertexLandmark: 'Hip (Landmark 23 or 24)',
      proximalLandmark: 'Shoulder (Landmark 11 or 12)',
      distalLandmark: 'Knee (Landmark 25 or 26)',
      measuredAngleDescription: 'Angle between torso vertical and posterior femur axis.',
      planeOfMeasurement: 'Sagittal Plane (Side Profile View)'
    },
    baselineAngleDegrees: 0,
    targetInflectionDegrees: 25,
    toleranceAngleDegrees: 6,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 2,
    compensatoryMovements: [
      {
        id: 'cm-lumbar-arch-hipext',
        name: 'Lumbar Hyperextension',
        description: 'Arching lower back rather than extending from hip joint.',
        warningText: 'Do not arch your lower back.',
        correctiveCue: 'Brace your stomach muscles and move only your leg.'
      }
    ],
    safety: {
      stopConditions: ['Sharp pain in anterior hip or lower back'],
      precautions: ['Use sturdy chair or counter for balance']
    },
    contraindications: ['Acute lumbar disc herniation aggravated by extension']
  },
  {
    id: 'supported-squats',
    code: 'PT-LK-08',
    name: 'Supported Squats',
    bodyArea: 'LEG_AND_KNEE',
    category: 'LOWER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'KNEE_FLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Partial knee bending to parallel with light hand support on chair or counter.',
    clinicalObjective: 'Rebuild functional quadriceps and gluteal strength with safe patellofemoral loading.',
    startingPositionDescription: 'Stand facing camera with feet shoulder-width apart, holding a sturdy support.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Stance',
        instruction: 'Stand tall with feet shoulder-width apart, toes pointing slightly outward.',
        cue: 'Feet shoulder-width apart, hands resting lightly on support.'
      },
      {
        stepNumber: 2,
        title: 'Descending Hips',
        instruction: 'Hinge hips backward and bend knees smoothly, lowering hips as if sitting into chair.',
        cue: 'Send hips back like sitting into a chair.'
      },
      {
        stepNumber: 3,
        title: 'Target Depth',
        instruction: 'Lower until knees reach ~105 degrees or comfortable pain-free depth.',
        cue: 'Pause smoothly at comfortable depth.'
      },
      {
        stepNumber: 4,
        title: 'Drive Upward',
        instruction: 'Push through heels and midfoot to return smoothly to standing upright.',
        cue: 'Drive through heels to stand tall.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Hip height (~0.9 m / 3.0 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Clear area with chair or counter support in front/side',
      framingInstructions: 'Full body from feet to head must remain in view throughout squat.'
    },
    landmarks: {
      primaryJointName: 'Bilateral Tibiofemoral Joints',
      vertexLandmark: 'Knee (Landmarks 25 and 26)',
      proximalLandmark: 'Hip (Landmarks 23 and 24)',
      distalLandmark: 'Ankle (Landmarks 27 and 28)',
      measuredAngleDescription: 'Angle between femur (hip-knee) and tibia (knee-ankle).',
      planeOfMeasurement: 'Coronal / Sagittal Plane'
    },
    baselineAngleDegrees: 175,
    targetInflectionDegrees: 105,
    toleranceAngleDegrees: 10,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 2,
    compensatoryMovements: [
      {
        id: 'cm-knee-valgus-squat',
        name: 'Knee Valgus (Inward Buckling)',
        description: 'Knees collapsing medially toward each other during descent or ascent.',
        warningText: 'Do not let knees cave inward.',
        correctiveCue: 'Press knees outward so they track directly over your second toe.'
      }
    ],
    safety: {
      stopConditions: ['Sharp pain behind kneecap (> 3/10)'],
      precautions: ['Do not drop below 90 degrees if patellofemoral pain is present']
    },
    contraindications: ['Acute meniscus tear with mechanical locking']
  },
  {
    id: 'marching-in-place',
    code: 'PT-LK-09',
    name: 'Marching in Place',
    bodyArea: 'LEG_AND_KNEE',
    category: 'LOWER_BODY',
    clinicalGoal: 'MOTOR_CONTROL',
    primaryJoint: 'HIP_FLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Rhythmic alternating knee lifts to hip height in standing posture.',
    clinicalObjective: 'Improve single-leg weight bearing stability, hip flexor endurance, and dynamic gait cadence.',
    startingPositionDescription: 'Stand upright facing camera with arms relaxed or resting lightly on balance support.',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Stance',
        instruction: 'Stand tall with feet hip-width apart and eyes forward.',
        cue: 'Stand tall with core engaged.'
      },
      {
        stepNumber: 2,
        title: 'Knee Lift',
        instruction: 'Smoothly lift one knee upward until thigh is roughly horizontal (~90° hip flexion).',
        cue: 'Lift knee to hip height.'
      },
      {
        stepNumber: 3,
        title: 'Balance Pause',
        instruction: 'Pause briefly at the peak of the march.',
        cue: 'Balance steady on standing leg.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Step Down',
        instruction: 'Lower foot smoothly back to floor and prepare to switch sides.',
        cue: 'Place foot down quietly.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Mid-torso height (~1.0 m / 3.3 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Clear area for standing marching',
      framingInstructions: 'Full body from head to floor in view.'
    },
    landmarks: {
      primaryJointName: 'Coxafemoral Joint (Hip Flexion)',
      vertexLandmark: 'Hip (Landmark 23 or 24)',
      proximalLandmark: 'Shoulder (Landmark 11 or 12)',
      distalLandmark: 'Knee (Landmark 25 or 26)',
      measuredAngleDescription: 'Angle between torso vertical and elevated femur.',
      planeOfMeasurement: 'Coronal Plane (Frontal View)'
    },
    baselineAngleDegrees: 175,
    targetInflectionDegrees: 95,
    toleranceAngleDegrees: 10,
    recommendedConcentricSec: 1,
    recommendedHoldSec: 0.5,
    recommendedEccentricSec: 1,
    compensatoryMovements: [
      {
        id: 'cm-trunk-swaying-march',
        name: 'Lateral Trunk Swaying',
        description: 'Excessive leaning side to side to hoist leg up.',
        warningText: 'Avoid swaying your upper body.',
        correctiveCue: 'Keep your chest steady like a pendulum centered over your hips.'
      }
    ],
    safety: {
      stopConditions: ['Sudden loss of balance or dizziness'],
      precautions: ['Keep a chair nearby if balance is unsteady']
    },
    contraindications: ['Severe vestibular disorder without therapist supervision']
  },
  {
    id: 'step-up-down',
    code: 'PT-LK-10',
    name: 'Step-Up and Step-Down',
    bodyArea: 'LEG_AND_KNEE',
    category: 'LOWER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'KNEE_FLEXION',
    difficulty: 'INTERMEDIATE',
    monitoringSupport: 'EXPERIMENTAL',
    shortDescription: 'Stepping up onto an elevated step or low platform and stepping down under control.',
    clinicalObjective: 'Retrain concentric and eccentric quadriceps control during stair ascent and descent.',
    startingPositionDescription: 'Stand in front of a low sturdy step (4-6 inches) with hands free or near rail.',
    equipment: ['RAISED_STEP'],
    steps: [
      {
        stepNumber: 1,
        title: 'Step Placement',
        instruction: 'Place lead foot completely onto step platform.',
        cue: 'Plant entire foot firmly on step.'
      },
      {
        stepNumber: 2,
        title: 'Drive to Stand',
        instruction: 'Push through the lead heel to straighten leg and bring trailing foot up onto step.',
        cue: 'Step up tall without pushing off back toes.'
      },
      {
        stepNumber: 3,
        title: 'Top Pause',
        instruction: 'Stand tall on step for 1 second.',
        cue: 'Stand steady on top of step.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Step Down',
        instruction: 'Step backward down smoothly, bending lead knee under full control.',
        cue: 'Step down gently without dropping hard.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.2 - 2.8 meters (7-9 ft)',
      cameraHeight: 'Hip height (~0.9 m / 3.0 ft)',
      viewPlane: 'OBLIQUE_45',
      spaceRequirement: 'Space accommodating step platform and clear landing zone',
      framingInstructions: 'Camera must view step platform and full body from floor to head.'
    },
    landmarks: {
      primaryJointName: 'Tibiofemoral & Coxafemoral Joints',
      vertexLandmark: 'Lead Knee (Landmark 25 or 26)',
      proximalLandmark: 'Hip (Landmark 23 or 24)',
      distalLandmark: 'Ankle (Landmark 27 or 28)',
      measuredAngleDescription: 'Lead knee extension angle transitioning from flexed stance to full upright standing on step.',
      planeOfMeasurement: 'Oblique / Sagittal View'
    },
    baselineAngleDegrees: 105,
    targetInflectionDegrees: 170,
    toleranceAngleDegrees: 10,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 2,
    compensatoryMovements: [
      {
        id: 'cm-push-off-back-foot',
        name: 'Springing Off Back Foot',
        description: 'Using back calf to launch upward rather than loading lead leg.',
        warningText: 'Do not bounce off back foot.',
        correctiveCue: 'Pull yourself up entirely using the front leg on the step.'
      }
    ],
    safety: {
      stopConditions: ['Sharp knee pain or loss of footing'],
      precautions: ['Use secure, non-slip step surface with handrail nearby']
    },
    contraindications: ['Unstable balance without handrail or supervision']
  },

  // =========================================================================
// GROUP 3: MOBILITY (5 exercises)
  // =========================================================================
  {
    id: 'gentle-neck-rotation',
    code: 'PT-MB-01',
    name: 'Gentle Neck Rotation',
    bodyArea: 'MOBILITY',
    category: 'SPINE_AND_POSTURE',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'CERVICAL_SPINE',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'INSTRUCTION_ONLY',
    shortDescription: 'Slow, controlled transverse cervical axial rotation restoring atlas-axis and subaxial neck mobility.',
    clinicalObjective: 'Restore pain-free transverse cervical rotation to improve head turning for driving and functional awareness.',
    startingPositionDescription: 'Sit tall in a supportive chair with shoulders relaxed down, chin level with the horizon, eyes forward.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Seated Posture',
        instruction: 'Sit tall with your back supported. Relax shoulders and keep your chin level.',
        cue: 'Keep eyes level with the horizon.'
      },
      {
        stepNumber: 2,
        title: 'Slow Turn to Side',
        instruction: 'Slowly turn your head to look over your right shoulder until a gentle stretch is felt.',
        cue: 'Turn smoothly like scanning the horizon.'
      },
      {
        stepNumber: 3,
        title: 'Gentle Hold',
        instruction: 'Hold the position for 3 to 5 seconds within comfortable, pain-free limits.',
        cue: 'Breathe normally; do not force or bounce.'
      },
      {
        stepNumber: 4,
        title: 'Return & Repeat Contralateral',
        instruction: 'Return slowly to center, pause for 1 second, then repeat slowly to the left side.',
        cue: 'Return smoothly to center before turning the other way.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '1.2 - 1.5 meters (4-5 ft)',
      cameraHeight: 'Eye level (~1.2 m / 4.0 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Seated chair space',
      framingInstructions: 'Head, neck, and shoulders centered in camera frame.'
    },
    landmarks: {
      primaryJointName: 'Atlantoaxial and Subaxial Cervical Joints',
      vertexLandmark: 'Nose / Mid-Face (Landmark 0)',
      proximalLandmark: 'Midpoint between Shoulders (Landmarks 11 & 12)',
      distalLandmark: 'Left/Right Ear (Landmark 7 or 8)',
      measuredAngleDescription: 'Transverse plane rotational yaw angle of head relative to stationary shoulder girdle.',
      planeOfMeasurement: 'Transverse Plane (Requires face mesh or IMU)'
    },
    baselineAngleDegrees: 0,
    targetInflectionDegrees: 65,
    toleranceAngleDegrees: 8,
    recommendedConcentricSec: 3,
    recommendedHoldSec: 4,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-shoulder-turning-neck',
        name: 'Torso / Shoulder Twist Cheat',
        description: 'Turning shoulders along with head to fake neck range.',
        warningText: 'Shoulders turning with head.',
        correctiveCue: 'Keep your shoulders completely still; only your neck turns.'
      },
      {
        id: 'cm-neck-tilting-rotation',
        name: 'Lateral Head Tilt During Turn',
        description: 'Tilting ear down toward shoulder during rotation.',
        warningText: 'Head tilting sideways.',
        correctiveCue: 'Keep your chin level as if resting on a flat shelf.'
      }
    ],
    safety: {
      stopConditions: [
        'Dizziness, lightheadedness, nausea, or visual disturbances (VBI red flags)',
        'Sharp pain radiating down into arms, hands, or fingers'
      ],
      precautions: ['Never force rotation into sharp pain or resistance']
    },
    contraindications: [
      'Vertebrobasilar artery insufficiency (VBI) positive signs',
      'Acute cervical spine fracture or unstable cervical spondylolisthesis'
    ]
  },
  {
    id: 'neck-lateral-flexion',
    code: 'PT-MB-02',
    name: 'Neck Lateral Flexion (Ear to Shoulder)',
    bodyArea: 'MOBILITY',
    category: 'SPINE_AND_POSTURE',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'CERVICAL_SPINE',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Coronal plane cervical lateral tilt stretching upper trapezius, scalenes, and levator scapulae.',
    clinicalObjective: 'Mobilize unilateral cervical facet joints and release tension in upper cervical lateral stabilizers.',
    startingPositionDescription: 'Sit upright in a chair with shoulders relaxed and depressed, eyes gazing straight ahead.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Setup',
        instruction: 'Sit tall with shoulders relaxed down away from ears, looking straight ahead.',
        cue: 'Relax your shoulders and unclench your jaw.'
      },
      {
        stepNumber: 2,
        title: 'Ear to Shoulder Tilt',
        instruction: 'Gently tilt your right ear toward your right shoulder without turning your head.',
        cue: 'Direct your ear straight toward your shoulder tip.'
      },
      {
        stepNumber: 3,
        title: 'Mild Stretch Hold',
        instruction: 'Hold for 4 to 5 seconds where a mild, comfortable stretch is felt along the opposite side of the neck.',
        cue: 'Gentle tension only; do not strain.'
      },
      {
        stepNumber: 4,
        title: 'Return to Center',
        instruction: 'Slowly return head to upright center position over 3 seconds before repeating on other side.',
        cue: 'Return head upright smoothly.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '1.2 - 1.5 meters (4-5 ft)',
      cameraHeight: 'Eye level (~1.2 m / 4.0 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Seated chair space',
      framingInstructions: 'Head, neck, and both shoulders clearly visible from front.'
    },
    landmarks: {
      primaryJointName: 'Cervical Spine (Lateral Coronal Flexion)',
      vertexLandmark: 'Neck Base / Mid-Shoulder Line (Midpoint Landmarks 11 & 12)',
      proximalLandmark: 'Nose / Mid-Face (Landmark 0)',
      distalLandmark: 'Shoulder (Landmark 11 or 12)',
      measuredAngleDescription: 'Coronal angle between vertical facial midline and horizontal shoulder line.',
      planeOfMeasurement: 'Coronal Plane (Frontal View)'
    },
    baselineAngleDegrees: 0,
    targetInflectionDegrees: 35,
    toleranceAngleDegrees: 6,
    recommendedConcentricSec: 3,
    recommendedHoldSec: 4,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-shoulder-shrug-lateral',
        name: 'Shoulder Hiking to Meet Ear',
        description: 'Lifting shoulder up to meet ear instead of tilting neck.',
        warningText: 'Shoulder is hiking upward.',
        correctiveCue: 'Keep both shoulders anchored down; let your ear move toward the stationary shoulder.'
      },
      {
        id: 'cm-head-rotation-tilt',
        name: 'Rotational Twisting',
        description: 'Turning chin toward shoulder while tilting.',
        warningText: 'Head twisting out of plane.',
        correctiveCue: 'Keep eyes facing straight ahead like looking in a mirror.'
      }
    ],
    safety: {
      stopConditions: [
        'Electric shock sensation, burning, or pins/needles radiating into arm',
        'Dizziness or blurred vision'
      ],
      precautions: ['Avoid aggressive overpressure']
    },
    contraindications: [
      'Acute cervical radiculopathy with progressive motor deficit',
      'Cervical facet joint acute locking'
    ]
  },
  {
    id: 'seated-trunk-rotation',
    code: 'PT-MB-03',
    name: 'Seated Trunk Rotation',
    bodyArea: 'MOBILITY',
    category: 'SPINE_AND_POSTURE',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'THORACIC_SPINE',
    difficulty: 'INTERMEDIATE',
    monitoringSupport: 'INSTRUCTION_ONLY',
    shortDescription: 'Thoracic rotational mobilization with pelvis stabilized in seated position.',
    clinicalObjective: 'Restore thoracic axial rotation mobility and unload compensatory lumbar rotational stress.',
    startingPositionDescription: 'Sit tall on a sturdy chair with feet flat on floor. Cross arms across chest with hands on opposite shoulders.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Seated Spine Alignment',
        instruction: 'Sit tall with feet flat on floor. Cross arms across chest, hands resting on shoulders.',
        cue: 'Grow tall through your spine; keep knees and hips facing forward.'
      },
      {
        stepNumber: 2,
        title: 'Thoracic Turn',
        instruction: 'Slowly rotate your ribcage and shoulders to the right over 3 seconds, keeping hips glued to the chair.',
        cue: 'Turn from your ribcage, not your hips.'
      },
      {
        stepNumber: 3,
        title: 'End-Range Hold',
        instruction: 'Hold for 3 to 4 seconds at comfortable rotational limit.',
        cue: 'Breathe out gently as you hold the turn.'
      },
      {
        stepNumber: 4,
        title: 'Return & Opposite Turn',
        instruction: 'Return smoothly to center, then slowly repeat rotation to the left side.',
        cue: 'Smooth return to center.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 meters (6 ft)',
      cameraHeight: 'Mid-chest height (~1.1 m / 3.6 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Seated chair space',
      framingInstructions: 'Framing patient from waist to top of head facing camera.'
    },
    landmarks: {
      primaryJointName: 'Thoracolumbar Spine',
      vertexLandmark: 'Midpoint of Hips (Landmarks 23 & 24)',
      proximalLandmark: 'Midpoint of Shoulders (Landmarks 11 & 12)',
      distalLandmark: 'Right/Left Acromion (Landmark 11 or 12)',
      measuredAngleDescription: 'Axial transverse rotation angle of shoulder girdle relative to pelvis plane.',
      planeOfMeasurement: 'Transverse Plane (Requires Dual IMU Sensor)'
    },
    baselineAngleDegrees: 0,
    targetInflectionDegrees: 40,
    toleranceAngleDegrees: 6,
    recommendedConcentricSec: 3,
    recommendedHoldSec: 3,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-pelvic-sliding-turn',
        name: 'Pelvis / Knees Shifting',
        description: 'Shifting knees or letting hip lift off chair to create false rotation.',
        warningText: 'Knees shifting forward and back.',
        correctiveCue: 'Keep knees even and glued side by side; only your chest turns.'
      }
    ],
    safety: {
      stopConditions: [
        'Sharp rib cage or costochondral catching pain',
        'Nerve pain shooting down buttocks or legs'
      ],
      precautions: ['Move within pain-free boundaries, especially for osteoporotic patients']
    },
    contraindications: [
      'Acute thoracic vertebral compression fracture',
      'Recent spinal fusion surgery prior to rotational clearance'
    ]
  },
  {
    id: 'pelvic-tilts',
    code: 'PT-MB-04',
    name: 'Pelvic Tilts (Anterior & Posterior)',
    bodyArea: 'MOBILITY',
    category: 'SPINE_AND_POSTURE',
    clinicalGoal: 'MOTOR_CONTROL',
    primaryJoint: 'LUMBOSACRAL_SPINE',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'INSTRUCTION_ONLY',
    shortDescription: 'Sagittal pelvic rocking establishing lumbopelvic rhythm and deep transverse abdominis control.',
    clinicalObjective: 'Retrain voluntary lumbopelvic dissociation, relieve lumbar stiffness, and activate transverse abdominis.',
    startingPositionDescription: 'Lie on your back on a mat with knees bent and feet flat on floor, arms relaxed by sides.',
    equipment: ['EXERCISE_MAT'],
    steps: [
      {
        stepNumber: 1,
        title: 'Supine Hooklying Setup',
        instruction: 'Lie on back with knees bent at 90 degrees, feet flat on floor hip-width apart.',
        cue: 'Relax neck, jaw, and shoulders.'
      },
      {
        stepNumber: 2,
        title: 'Posterior Tilt (Flatten)',
        instruction: 'Exhale gently, tighten lower abdominals, and flatten your lower back completely against the floor.',
        cue: 'Gently tuck your tailbone and flatten your lower back to the mat.'
      },
      {
        stepNumber: 3,
        title: 'Hold Flattened',
        instruction: 'Hold the flattened posterior tilt position for 3 to 5 seconds.',
        cue: 'Feel your deep lower stomach muscles engage.'
      },
      {
        stepNumber: 4,
        title: 'Anterior Tilt (Gentle Arch)',
        instruction: 'Inhale and gently rock pelvis forward, creating a small natural arch under lower back.',
        cue: 'Roll pelvis forward slightly; do not strain lower back.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 meters (6 ft)',
      cameraHeight: 'Low floor height (~0.4 m / 1.3 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Floor space for full-length exercise mat',
      framingInstructions: 'Side profile of pelvis, hips, and lumbar spine lying on mat.'
    },
    landmarks: {
      primaryJointName: 'Lumbosacral Joint / Pelvic Angle',
      vertexLandmark: 'Pelvis (Landmark 23 or 24)',
      proximalLandmark: 'Mid-Thoracic Spine / Shoulder (Landmark 11 or 12)',
      distalLandmark: 'Knee (Landmark 25 or 26)',
      measuredAngleDescription: 'Sagittal pelvic tilt angle relative to floor surface.',
      planeOfMeasurement: 'Sagittal Plane (Floor Profile)'
    },
    baselineAngleDegrees: 0,
    targetInflectionDegrees: 15,
    toleranceAngleDegrees: 5,
    recommendedConcentricSec: 3,
    recommendedHoldSec: 4,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-glute-bridge-lifting',
        name: 'Glute Lifting (Bridging)',
        description: 'Lifting buttocks completely off floor instead of rolling pelvis.',
        warningText: 'Buttocks lifting off floor.',
        correctiveCue: 'Keep hips resting on the floor; simply roll the pelvis like a wheel.'
      }
    ],
    safety: {
      stopConditions: [
        'Sharp radicular pain down back of leg (sciatica aggravation)',
        'Acute lumbar spasm'
      ],
      precautions: ['Keep movement small, fluid, and gentle']
    },
    contraindications: [
      'Acute unstable lumbar spondylolisthesis grade 3 or 4',
      'Severe acute cauda equina symptoms (emergency)'
    ]
  },
  {
    id: 'ankle-dorsi-plantarflexion',
    code: 'PT-MB-05',
    name: 'Ankle Dorsiflexion & Plantarflexion',
    bodyArea: 'MOBILITY',
    category: 'LOWER_BODY',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'ANKLE_DORSIFLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'INSTRUCTION_ONLY',
    shortDescription: 'Active non-weight-bearing ankle pumping restoring talocrural flexion and venous return.',
    clinicalObjective: 'Mobilize ankle joint post-cast or post-sprain, prevent calf stiffness, and encourage lower limb lymphatic circulation.',
    startingPositionDescription: 'Sit in a chair with leg extended forward resting on a stool or elevated slightly, foot hanging free.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Seated Leg Setup',
        instruction: 'Sit comfortably with exercising leg extended straight out and foot free in the air.',
        cue: 'Relax ankle and toes.'
      },
      {
        stepNumber: 2,
        title: 'Dorsiflexion (Pull Up)',
        instruction: 'Pull your foot and toes upward toward your shin as far as comfortable over 2 seconds.',
        cue: 'Pull your toes toward your nose.'
      },
      {
        stepNumber: 3,
        title: 'Plantarflexion (Point Down)',
        instruction: 'Point your foot and toes downward away from you like a ballerina over 2 seconds.',
        cue: 'Point your toes away like pushing a gas pedal.'
      },
      {
        stepNumber: 4,
        title: 'Fluid Pumping',
        instruction: 'Continue alternating between pointing up and pointing down in a smooth, rhythmic cadence.',
        cue: 'Smooth continuous pumping.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '1.2 - 1.5 meters (4-5 ft)',
      cameraHeight: 'Ankle height (~0.5 m / 1.6 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Seated chair space',
      framingInstructions: 'Lateral close-up view of lower leg and foot.'
    },
    landmarks: {
      primaryJointName: 'Talocrural Joint',
      vertexLandmark: 'Ankle (Landmark 27 or 28)',
      proximalLandmark: 'Knee (Landmark 25 or 26)',
      distalLandmark: 'Foot Index (Landmark 31 or 32)',
      measuredAngleDescription: 'Sagittal angle between tibial axis and plantar foot plane.',
      planeOfMeasurement: 'Sagittal Plane (Side Profile)'
    },
    baselineAngleDegrees: 90,
    targetInflectionDegrees: 120,
    toleranceAngleDegrees: 8,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 2,
    compensatoryMovements: [
      {
        id: 'cm-knee-bobbing',
        name: 'Knee / Hip Bobbing',
        description: 'Bouncing knee up and down instead of isolating ankle.',
        warningText: 'Knee moving instead of ankle.',
        correctiveCue: 'Keep your knee and leg still; only your ankle should move.'
      }
    ],
    safety: {
      stopConditions: [
        'Acute Achilles tendon snapping or burning pain',
        'Signs of acute DVT: unilateral calf heat, redness, swelling, and severe tenderness'
      ],
      precautions: ['Avoid curling toes aggressively into cramps']
    },
    contraindications: [
      'Acute ankle syndesmosis (high ankle) sprain in non-weight bearing period',
      'Acute talus or calcaneus fracture without immobilization clearance'
    ]
  },
  {
    id: 'heel-to-toe-rocking',
    code: 'PT-MB-06',
    name: 'Heel-to-Toe Rocking',
    bodyArea: 'MOBILITY',
    category: 'LOWER_BODY',
    clinicalGoal: 'MOTOR_CONTROL',
    primaryJoint: 'ANKLE_DORSIFLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'EXPERIMENTAL',
    shortDescription: 'Alternating rocking between heels and balls of feet to improve ankle mobility and balance.',
    clinicalObjective: 'Mobilize talocrural joint across both dorsiflexion and plantarflexion boundaries while challenging proprioception.',
    startingPositionDescription: 'Stand tall with feet hip-width apart near a wall or counter for light safety support.',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Stance',
        instruction: 'Stand tall with equal weight across both feet.',
        cue: 'Even weight on both feet.'
      },
      {
        stepNumber: 2,
        title: 'Rock to Toes',
        instruction: 'Shift weight forward and elevate heels off floor onto balls of feet.',
        cue: 'Roll up onto toes.'
      },
      {
        stepNumber: 3,
        title: 'Rock to Heels',
        instruction: 'Lower heels and roll back onto heels, lifting toes gently off the ground.',
        cue: 'Roll back onto heels, lifting toes.'
      },
      {
        stepNumber: 4,
        title: 'Smooth Rhythm',
        instruction: 'Continue alternating rocking motion with smooth, controlled cadence.',
        cue: 'Maintain smooth rocking rhythm.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Mid-shin height (~0.5 m / 1.6 ft)',
      viewPlane: 'SAGITTAL_LATERAL',
      spaceRequirement: 'Standing clearance with hand support nearby',
      framingInstructions: 'Lower legs and feet must be clearly visible against contrasting floor.'
    },
    landmarks: {
      primaryJointName: 'Talocrural Joint',
      vertexLandmark: 'Ankle (Landmarks 27 and 28)',
      proximalLandmark: 'Knee (Landmarks 25 and 26)',
      distalLandmark: 'Foot Index (Landmarks 31 and 32)',
      measuredAngleDescription: 'Ankle excursion angle alternating between dorsiflexion (< 85°) and plantarflexion (> 115°).',
      planeOfMeasurement: 'Sagittal Plane (Side Profile View)'
    },
    baselineAngleDegrees: 90,
    targetInflectionDegrees: 120,
    toleranceAngleDegrees: 8,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 2,
    compensatoryMovements: [
      {
        id: 'cm-hip-buckling-rock',
        name: 'Excessive Hip Hinging',
        description: 'Bending hips backward excessively during heel rocking.',
        warningText: 'Avoid bending deeply at your hips.',
        correctiveCue: 'Keep body tall like a pillar while ankles rock.'
      }
    ],
    safety: {
      stopConditions: ['Loss of balance'],
      precautions: ['Perform near a wall or sturdy counter']
    },
    contraindications: ['Acute ankle sprain with active swelling']
  },
  {
    id: 'seated-ankle-circles',
    code: 'PT-MB-07',
    name: 'Seated Ankle Circles',
    bodyArea: 'MOBILITY',
    category: 'LOWER_BODY',
    clinicalGoal: 'RANGE_OF_MOTION',
    primaryJoint: 'ANKLE_PLANTARFLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'INSTRUCTION_ONLY',
    shortDescription: 'Gentle circular rotation of the foot to mobilize the talocrural and subtalar joints.',
    clinicalObjective: 'Mobilize ankle across all planes of motion to promote synovial fluid circulation and reduce stiffness.',
    startingPositionDescription: 'Sit tall in a sturdy chair with foot elevated slightly off the floor.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Seated Setup',
        instruction: 'Sit tall in chair and elevate one foot slightly off the floor.',
        cue: 'Lift foot slightly off floor.'
      },
      {
        stepNumber: 2,
        title: 'Clockwise Circles',
        instruction: 'Rotate foot slowly in smooth clockwise circles, making the circle as large as comfortable.',
        cue: 'Draw a slow, round circle in the air with your big toe.'
      },
      {
        stepNumber: 3,
        title: 'Direction Switch',
        instruction: 'Reverse direction and draw smooth counterclockwise circles.',
        cue: 'Switch and draw circles the other way.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '1.5 - 2.0 meters (5-6 ft)',
      cameraHeight: 'Knee height (~0.6 m / 2.0 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Seated in chair',
      framingInstructions: 'Foot and lower leg clearly visible in frame.'
    },
    landmarks: {
      primaryJointName: 'Subtalar & Talocrural Joints',
      vertexLandmark: 'Ankle (Landmark 27 or 28)',
      proximalLandmark: 'Knee (Landmark 25 or 26)',
      distalLandmark: 'Foot Index (Landmark 31 or 32)',
      measuredAngleDescription: 'Multi-planar circumduction trajectory around subtalar neutral.',
      planeOfMeasurement: '3D Spherical Coordinate Space (Visual Tracking Limited)'
    },
    baselineAngleDegrees: 90,
    targetInflectionDegrees: 120,
    toleranceAngleDegrees: 10,
    recommendedConcentricSec: 3,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 3,
    compensatoryMovements: [
      {
        id: 'cm-knee-circling',
        name: 'Whole Leg Circling',
        description: 'Moving whole thigh/knee instead of isolating the ankle joint.',
        warningText: 'Keep knee steady.',
        correctiveCue: 'Isolate movement to your ankle joint only.'
      }
    ],
    safety: {
      stopConditions: ['Sharp pain or locking sensation inside ankle'],
      precautions: ['Move within pain-free boundaries']
    },
    contraindications: ['Acute ankle fracture or acute severe ligamentous tear']
  },
  {
    id: 'seated-marching',
    code: 'PT-MB-08',
    name: 'Seated Marching',
    bodyArea: 'MOBILITY',
    category: 'LOWER_BODY',
    clinicalGoal: 'MOTOR_CONTROL',
    primaryJoint: 'HIP_FLEXION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Alternating knee lifts while seated in a chair to safely condition hip flexors.',
    clinicalObjective: 'Condition iliopsoas and rectus femoris without standing balance demands.',
    startingPositionDescription: 'Sit tall in a sturdy chair with feet flat on the floor and neutral spine.',
    equipment: ['STURDY_CHAIR'],
    steps: [
      {
        stepNumber: 1,
        title: 'Seated Posture',
        instruction: 'Sit upright away from chair backrest with feet flat on floor.',
        cue: 'Sit tall with flat feet.'
      },
      {
        stepNumber: 2,
        title: 'Knee Lift',
        instruction: 'Lift one knee smoothly off the chair seat toward your chest.',
        cue: 'Lift knee upward toward ceiling.'
      },
      {
        stepNumber: 3,
        title: 'Brief Pause',
        instruction: 'Pause for 1 second at comfortable height (~3-4 inches off seat).',
        cue: 'Hold without slumping backward.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Lowering',
        instruction: 'Lower foot smoothly back to floor and switch to opposite leg.',
        cue: 'Lower foot quietly.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Mid-torso height (~1.0 m / 3.3 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Chair seated position',
      framingInstructions: 'Torso, hips, knees, and feet in frame.'
    },
    landmarks: {
      primaryJointName: 'Coxafemoral Joint (Seated)',
      vertexLandmark: 'Hip (Landmark 23 or 24)',
      proximalLandmark: 'Shoulder (Landmark 11 or 12)',
      distalLandmark: 'Knee (Landmark 25 or 26)',
      measuredAngleDescription: 'Angle between torso vertical and elevated femur while seated.',
      planeOfMeasurement: 'Coronal Plane (Frontal View)'
    },
    baselineAngleDegrees: 90,
    targetInflectionDegrees: 60,
    toleranceAngleDegrees: 8,
    recommendedConcentricSec: 1,
    recommendedHoldSec: 0.5,
    recommendedEccentricSec: 1,
    compensatoryMovements: [
      {
        id: 'cm-slumping-seated-march',
        name: 'Posterior Pelvic Slump',
        description: 'Slumping backward into chair as knee lifts.',
        warningText: 'Avoid rounding your lower back.',
        correctiveCue: 'Sit tall with ribs lifted as your knee elevates.'
      }
    ],
    safety: {
      stopConditions: ['Sharp hip joint pain'],
      precautions: ['Use sturdy non-rolling chair']
    },
    contraindications: ['Acute hip replacement with anterior/posterior precautions violated']
  },
  {
    id: 'knee-lifts',
    code: 'PT-MB-09',
    name: 'Standing Knee Lifts (High Knees)',
    bodyArea: 'MOBILITY',
    category: 'LOWER_BODY',
    clinicalGoal: 'STRENGTH_AND_ENDURANCE',
    primaryJoint: 'HIP_FLEXION',
    difficulty: 'INTERMEDIATE',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'High knee elevation above hip level in standing stance to test dynamic hip flexion.',
    clinicalObjective: 'Challenge hip flexor strength, core stabilization, and single-leg balance.',
    startingPositionDescription: 'Stand upright facing camera, feet hip-width apart.',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Stance',
        instruction: 'Stand tall with hands relaxed or at waist.',
        cue: 'Stand tall and balanced.'
      },
      {
        stepNumber: 2,
        title: 'High Knee Drive',
        instruction: 'Drive knee upward toward chest to 90 degrees or slightly higher.',
        cue: 'Drive knee up toward chest.'
      },
      {
        stepNumber: 3,
        title: 'Peak Balance Hold',
        instruction: 'Hold for 0.5 seconds at top position.',
        cue: 'Stay tall on standing leg.'
      },
      {
        stepNumber: 4,
        title: 'Controlled Return',
        instruction: 'Lower foot smoothly back to ground.',
        cue: 'Lower foot quietly.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Mid-torso height (~1.0 m / 3.3 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Standing clearance in front of camera',
      framingInstructions: 'Full body from feet to head in view.'
    },
    landmarks: {
      primaryJointName: 'Coxafemoral Joint',
      vertexLandmark: 'Hip (Landmark 23 or 24)',
      proximalLandmark: 'Shoulder (Landmark 11 or 12)',
      distalLandmark: 'Knee (Landmark 25 or 26)',
      measuredAngleDescription: 'Angle between torso vertical and elevated femur.',
      planeOfMeasurement: 'Coronal Plane (Frontal View)'
    },
    baselineAngleDegrees: 175,
    targetInflectionDegrees: 85,
    toleranceAngleDegrees: 10,
    recommendedConcentricSec: 1,
    recommendedHoldSec: 0.5,
    recommendedEccentricSec: 1,
    compensatoryMovements: [
      {
        id: 'cm-forward-bend-high-knee',
        name: 'Trunk Forward Collapse',
        description: 'Bending chest down to meet knee rather than lifting knee up.',
        warningText: 'Do not bend your torso forward.',
        correctiveCue: 'Keep your chest tall; bring knee to your chest, not chest to knee.'
      }
    ],
    safety: {
      stopConditions: ['Loss of balance or groin pinching'],
      precautions: ['Maintain stable footing']
    },
    contraindications: ['Severe osteoarthritic hip joint destruction']
  },
  {
    id: 'standing-weight-shifts',
    code: 'PT-MB-10',
    name: 'Standing Weight Shifts',
    bodyArea: 'MOBILITY',
    category: 'LOWER_BODY',
    clinicalGoal: 'MOTOR_CONTROL',
    primaryJoint: 'HIP_ABDUCTION',
    difficulty: 'REHAB_BASIC',
    monitoringSupport: 'CAMERA_SUPPORTED',
    shortDescription: 'Controlled lateral pelvic weight transfers from one foot to the other.',
    clinicalObjective: 'Retrain sensory-motor proprioception, abductor stability, and vestibular balance recovery.',
    startingPositionDescription: 'Stand upright facing camera with feet slightly wider than shoulder width.',
    equipment: ['NONE'],
    steps: [
      {
        stepNumber: 1,
        title: 'Starting Stance',
        instruction: 'Stand with feet slightly wider than shoulder width with weight centered.',
        cue: 'Stand centered with knees soft.'
      },
      {
        stepNumber: 2,
        title: 'Shift to Right',
        instruction: 'Smoothly glide your hips and weight over onto your right foot, loading the right leg.',
        cue: 'Shift weight smoothly over to right foot.'
      },
      {
        stepNumber: 3,
        title: 'Balance Pause',
        instruction: 'Pause for 1 second feeling the weight firmly planted through the right foot.',
        cue: 'Hold weight steady on right leg.'
      },
      {
        stepNumber: 4,
        title: 'Shift to Left',
        instruction: 'Glide smoothly through center and transfer weight over onto left foot.',
        cue: 'Glide weight across to left foot.'
      }
    ],
    cameraGuidance: {
      recommendedDistance: '2.0 - 2.5 meters (6-8 ft)',
      cameraHeight: 'Hip height (~0.9 m / 3.0 ft)',
      viewPlane: 'FRONTAL_CORONAL',
      spaceRequirement: 'Standing clearance in front of camera',
      framingInstructions: 'Full body from feet to head visible in camera.'
    },
    landmarks: {
      primaryJointName: 'Pelvis / Base of Support',
      vertexLandmark: 'Mid-Hip (Landmarks 23 and 24)',
      proximalLandmark: 'Mid-Shoulder (Landmarks 11 and 12)',
      distalLandmark: 'Ankle (Landmarks 27 and 28)',
      measuredAngleDescription: 'Lateral displacement ratio of pelvic center relative to base of support.',
      planeOfMeasurement: 'Coronal Plane (Frontal View)'
    },
    baselineAngleDegrees: 0,
    targetInflectionDegrees: 25,
    toleranceAngleDegrees: 6,
    recommendedConcentricSec: 2,
    recommendedHoldSec: 1,
    recommendedEccentricSec: 2,
    compensatoryMovements: [
      {
        id: 'cm-trunk-collapse-weightshift',
        name: 'Trunk Collapse',
        description: 'Bending waist sideways rather than gliding hips across.',
        warningText: 'Do not bend your spine sideways.',
        correctiveCue: 'Glide your hips like sliding on rails; keep your spine upright.'
      }
    ],
    safety: {
      stopConditions: ['Dizziness or stumbling'],
      precautions: ['Perform near a wall or counter for safety support']
    },
    contraindications: ['Acute uncompensated vestibular crisis']
  },

];
