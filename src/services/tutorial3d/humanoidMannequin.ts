import * as THREE from 'three';
import { HumanoidJointPose, BodyPosture } from '../../types/tutorial3d';

/**
 * Procedural Articulated Humanoid Mannequin for 3D Physiotherapy Exercise Demonstrations.
 *
 * Implements an anatomical joint-pivot hierarchy in Three.js with accurate joint centers
 * and 3-DOF articulation for upper-body, lower-body, spinal, and cervical kinematics.
 * Includes an integrated therapy bench for seated rehabilitation exercises.
 */
export class HumanoidMannequin {
  public readonly rootGroup: THREE.Group;

  // Joint Pivot Groups for Hierarchical Kinematic Forward Articulation
  private pelvisPivot!: THREE.Group;
  private spinePivot!: THREE.Group;
  private chestPivot!: THREE.Group;
  private neckPivot!: THREE.Group;
  private headPivot!: THREE.Group;

  // Upper Limbs
  private leftShoulderPivot!: THREE.Group;
  private leftElbowPivot!: THREE.Group;
  private leftWristPivot!: THREE.Group;

  private rightShoulderPivot!: THREE.Group;
  private rightElbowPivot!: THREE.Group;
  private rightWristPivot!: THREE.Group;

  // Lower Limbs
  private leftHipPivot!: THREE.Group;
  private leftKneePivot!: THREE.Group;
  private leftAnklePivot!: THREE.Group;

  private rightHipPivot!: THREE.Group;
  private rightKneePivot!: THREE.Group;
  private rightAnklePivot!: THREE.Group;

  // Furniture / Exercise Support (Bench for Seated Protocols)
  private chairGroup!: THREE.Group;

  // Shared Geometries & Materials for Clean Resource Management
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  constructor() {
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'HumanoidRoot';
    this.buildMannequin();
    this.buildTherapyBench();
  }

  private registerGeometry<T extends THREE.BufferGeometry>(geom: T): T {
    this.geometries.push(geom);
    return geom;
  }

  private registerMaterial<T extends THREE.Material>(mat: T): T {
    this.materials.push(mat);
    return mat;
  }

  private buildMannequin(): void {
    // Shared Clinical Aesthetics Palette
    const bodyMat = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x334155, // Slate 700
        roughness: 0.45,
        metalness: 0.25,
      })
    );

    const jointMat = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x0d9488, // Teal 600
        roughness: 0.3,
        metalness: 0.4,
      })
    );

    const accentMat = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8, // Sky 400
        roughness: 0.2,
        metalness: 0.5,
      })
    );

    const headMat = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x475569, // Slate 600
        roughness: 0.4,
        metalness: 0.3,
      })
    );

    // 1. Pelvis Base (Center of mass at standing height ~ 0.95m)
    this.pelvisPivot = new THREE.Group();
    this.pelvisPivot.position.set(0, 0.95, 0);
    this.rootGroup.add(this.pelvisPivot);

    const pelvisMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.14, 0.12, 0.14, 16)),
      bodyMat
    );
    pelvisMesh.castShadow = true;
    this.pelvisPivot.add(pelvisMesh);

    // 2. Spine & Torso Hierarchy
    this.spinePivot = new THREE.Group();
    this.spinePivot.position.set(0, 0.08, 0);
    this.pelvisPivot.add(this.spinePivot);

    const spineMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.12, 0.13, 0.18, 16)),
      bodyMat
    );
    spineMesh.position.set(0, 0.09, 0);
    spineMesh.castShadow = true;
    this.spinePivot.add(spineMesh);

    // 3. Chest / Ribcage
    this.chestPivot = new THREE.Group();
    this.chestPivot.position.set(0, 0.18, 0);
    this.spinePivot.add(this.chestPivot);

    const chestMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.16, 0.13, 0.24, 16)),
      bodyMat
    );
    chestMesh.position.set(0, 0.12, 0);
    chestMesh.castShadow = true;
    this.chestPivot.add(chestMesh);

    // 4. Neck & Head
    this.neckPivot = new THREE.Group();
    this.neckPivot.position.set(0, 0.24, 0);
    this.chestPivot.add(this.neckPivot);

    const neckMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 12)),
      jointMat
    );
    neckMesh.position.set(0, 0.04, 0);
    this.neckPivot.add(neckMesh);

    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.08, 0);
    this.neckPivot.add(this.headPivot);

    const headMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.SphereGeometry(0.11, 20, 16)),
      headMat
    );
    headMesh.position.set(0, 0.09, 0);
    headMesh.scale.set(0.9, 1.15, 1.0);
    headMesh.castShadow = true;
    this.headPivot.add(headMesh);

    // Facial Visor (gives clear orientation of gaze direction)
    const visorMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.BoxGeometry(0.13, 0.04, 0.06)),
      accentMat
    );
    visorMesh.position.set(0, 0.1, 0.09);
    this.headPivot.add(visorMesh);

    // 5. Left Upper Extremity (Shoulder -> Elbow -> Wrist)
    this.leftShoulderPivot = new THREE.Group();
    this.leftShoulderPivot.position.set(0.20, 0.20, 0); // Lateral clavicle tip
    this.chestPivot.add(this.leftShoulderPivot);

    const lShoulderBall = new THREE.Mesh(
      this.registerGeometry(new THREE.SphereGeometry(0.065, 16, 12)),
      jointMat
    );
    this.leftShoulderPivot.add(lShoulderBall);

    const lUpperArmMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.05, 0.045, 0.26, 14)),
      bodyMat
    );
    lUpperArmMesh.position.set(0, -0.13, 0);
    lUpperArmMesh.castShadow = true;
    this.leftShoulderPivot.add(lUpperArmMesh);

    this.leftElbowPivot = new THREE.Group();
    this.leftElbowPivot.position.set(0, -0.26, 0);
    this.leftShoulderPivot.add(this.leftElbowPivot);

    const lElbowBall = new THREE.Mesh(
      this.registerGeometry(new THREE.SphereGeometry(0.05, 14, 12)),
      jointMat
    );
    this.leftElbowPivot.add(lElbowBall);

    const lForearmMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.042, 0.038, 0.24, 14)),
      bodyMat
    );
    lForearmMesh.position.set(0, -0.12, 0);
    lForearmMesh.castShadow = true;
    this.leftElbowPivot.add(lForearmMesh);

    this.leftWristPivot = new THREE.Group();
    this.leftWristPivot.position.set(0, -0.24, 0);
    this.leftElbowPivot.add(this.leftWristPivot);

    const lHandMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.BoxGeometry(0.04, 0.08, 0.06)),
      jointMat
    );
    lHandMesh.position.set(0, -0.04, 0);
    this.leftWristPivot.add(lHandMesh);

    // 6. Right Upper Extremity
    this.rightShoulderPivot = new THREE.Group();
    this.rightShoulderPivot.position.set(-0.20, 0.20, 0);
    this.chestPivot.add(this.rightShoulderPivot);

    const rShoulderBall = new THREE.Mesh(
      this.registerGeometry(new THREE.SphereGeometry(0.065, 16, 12)),
      jointMat
    );
    this.rightShoulderPivot.add(rShoulderBall);

    const rUpperArmMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.05, 0.045, 0.26, 14)),
      bodyMat
    );
    rUpperArmMesh.position.set(0, -0.13, 0);
    rUpperArmMesh.castShadow = true;
    this.rightShoulderPivot.add(rUpperArmMesh);

    this.rightElbowPivot = new THREE.Group();
    this.rightElbowPivot.position.set(0, -0.26, 0);
    this.rightShoulderPivot.add(this.rightElbowPivot);

    const rElbowBall = new THREE.Mesh(
      this.registerGeometry(new THREE.SphereGeometry(0.05, 14, 12)),
      jointMat
    );
    this.rightElbowPivot.add(rElbowBall);

    const rForearmMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.042, 0.038, 0.24, 14)),
      bodyMat
    );
    rForearmMesh.position.set(0, -0.12, 0);
    rForearmMesh.castShadow = true;
    this.rightElbowPivot.add(rForearmMesh);

    this.rightWristPivot = new THREE.Group();
    this.rightWristPivot.position.set(0, -0.24, 0);
    this.rightElbowPivot.add(this.rightWristPivot);

    const rHandMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.BoxGeometry(0.04, 0.08, 0.06)),
      jointMat
    );
    rHandMesh.position.set(0, -0.04, 0);
    this.rightWristPivot.add(rHandMesh);

    // 7. Left Lower Extremity (Hip -> Knee -> Ankle -> Foot)
    this.leftHipPivot = new THREE.Group();
    this.leftHipPivot.position.set(0.10, -0.06, 0); // Acetabular joint center
    this.pelvisPivot.add(this.leftHipPivot);

    const lHipBall = new THREE.Mesh(
      this.registerGeometry(new THREE.SphereGeometry(0.065, 16, 12)),
      jointMat
    );
    this.leftHipPivot.add(lHipBall);

    const lThighMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.07, 0.055, 0.42, 16)),
      bodyMat
    );
    lThighMesh.position.set(0, -0.21, 0);
    lThighMesh.castShadow = true;
    this.leftHipPivot.add(lThighMesh);

    this.leftKneePivot = new THREE.Group();
    this.leftKneePivot.position.set(0, -0.42, 0);
    this.leftHipPivot.add(this.leftKneePivot);

    const lKneeBall = new THREE.Mesh(
      this.registerGeometry(new THREE.SphereGeometry(0.06, 16, 12)),
      jointMat
    );
    this.leftKneePivot.add(lKneeBall);

    const lShinMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.052, 0.045, 0.42, 16)),
      bodyMat
    );
    lShinMesh.position.set(0, -0.21, 0);
    lShinMesh.castShadow = true;
    this.leftKneePivot.add(lShinMesh);

    this.leftAnklePivot = new THREE.Group();
    this.leftAnklePivot.position.set(0, -0.42, 0);
    this.leftKneePivot.add(this.leftAnklePivot);

    const lFootMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.BoxGeometry(0.08, 0.06, 0.18)),
      jointMat
    );
    lFootMesh.position.set(0, -0.03, 0.06);
    lFootMesh.castShadow = true;
    this.leftAnklePivot.add(lFootMesh);

    // 8. Right Lower Extremity
    this.rightHipPivot = new THREE.Group();
    this.rightHipPivot.position.set(-0.10, -0.06, 0);
    this.pelvisPivot.add(this.rightHipPivot);

    const rHipBall = new THREE.Mesh(
      this.registerGeometry(new THREE.SphereGeometry(0.065, 16, 12)),
      jointMat
    );
    this.rightHipPivot.add(rHipBall);

    const rThighMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.07, 0.055, 0.42, 16)),
      bodyMat
    );
    rThighMesh.position.set(0, -0.21, 0);
    rThighMesh.castShadow = true;
    this.rightHipPivot.add(rThighMesh);

    this.rightKneePivot = new THREE.Group();
    this.rightKneePivot.position.set(0, -0.42, 0);
    this.rightHipPivot.add(this.rightKneePivot);

    const rKneeBall = new THREE.Mesh(
      this.registerGeometry(new THREE.SphereGeometry(0.06, 16, 12)),
      jointMat
    );
    this.rightKneePivot.add(rKneeBall);

    const rShinMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.CylinderGeometry(0.052, 0.045, 0.42, 16)),
      bodyMat
    );
    rShinMesh.position.set(0, -0.21, 0);
    rShinMesh.castShadow = true;
    this.rightKneePivot.add(rShinMesh);

    this.rightAnklePivot = new THREE.Group();
    this.rightAnklePivot.position.set(0, -0.42, 0);
    this.rightKneePivot.add(this.rightAnklePivot);

    const rFootMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.BoxGeometry(0.08, 0.06, 0.18)),
      jointMat
    );
    rFootMesh.position.set(0, -0.03, 0.06);
    rFootMesh.castShadow = true;
    this.rightAnklePivot.add(rFootMesh);
  }

  /**
   * Builds the physiotherapy clinical bench/chair used in seated rehabilitation protocols.
   */
  private buildTherapyBench(): void {
    this.chairGroup = new THREE.Group();
    this.chairGroup.name = 'TherapyBench';

    const seatMat = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b, // Slate 800 (navy leather)
        roughness: 0.7,
        metalness: 0.1,
      })
    );

    const frameMat = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x64748b, // Slate 500 (aluminum frame)
        roughness: 0.35,
        metalness: 0.7,
      })
    );

    // Bench Seat Cushion (standard ergonomic chair height = 0.48m)
    const seatMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.BoxGeometry(0.48, 0.06, 0.48)),
      seatMat
    );
    seatMesh.position.set(0, 0.46, -0.04);
    seatMesh.castShadow = true;
    seatMesh.receiveShadow = true;
    this.chairGroup.add(seatMesh);

    // Bench Backrest
    const backMesh = new THREE.Mesh(
      this.registerGeometry(new THREE.BoxGeometry(0.44, 0.48, 0.05)),
      seatMat
    );
    backMesh.position.set(0, 0.72, -0.26);
    backMesh.castShadow = true;
    this.chairGroup.add(backMesh);

    // 4 Chair Legs
    const legPositions: [number, number, number][] = [
      [0.2, 0.23, 0.16],
      [-0.2, 0.23, 0.16],
      [0.2, 0.23, -0.24],
      [-0.2, 0.23, -0.24],
    ];

    legPositions.forEach((pos) => {
      const leg = new THREE.Mesh(
        this.registerGeometry(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 12)),
        frameMat
      );
      leg.position.set(...pos);
      leg.castShadow = true;
      this.chairGroup.add(leg);
    });

    this.chairGroup.visible = false;
    this.rootGroup.add(this.chairGroup);
  }

  /**
   * Sets whether the character is in a standing posture or seated on the therapy bench.
   */
  public setPosture(posture: BodyPosture, showChair = posture === 'SEATED'): void {
    this.chairGroup.visible = showChair;
    if (posture === 'SEATED') {
      // Position pelvis comfortably on bench seat (y ≈ 0.52m, slight backward offset)
      this.pelvisPivot.position.set(0, 0.52, -0.04);
    } else {
      // Natural standing height
      this.pelvisPivot.position.set(0, 0.95, 0);
    }
  }

  /**
   * Applies joint angles and vertical displacement to the articulated character.
   * Angle parameters are in degrees.
   */
  public applyPose(pose: HumanoidJointPose): void {
    const toRad = (deg?: number) => ((deg ?? 0) * Math.PI) / 180;

    // Pelvis displacement (e.g. rising up in sit-to-stand)
    if (pose.pelvisY !== undefined) {
      this.pelvisPivot.position.y = pose.pelvisY;
    }
    if (pose.pelvisZ !== undefined) {
      this.pelvisPivot.position.z = pose.pelvisZ;
    }

    // Spine & Torso
    this.spinePivot.rotation.x = toRad(pose.spinePitch);
    this.spinePivot.rotation.y = toRad(pose.spineYaw);
    this.spinePivot.rotation.z = toRad(pose.spineRoll);

    // Head & Visor
    this.headPivot.rotation.x = toRad(pose.headPitch);
    this.headPivot.rotation.y = toRad(pose.headYaw);

    // Left Upper Extremity
    // Shoulder abduction: rotation in Z (coronal plane elevation)
    // Shoulder flexion: rotation in X (sagittal plane elevation)
    // Shoulder rotation: rotation in Y (axial humerus rotation)
    this.leftShoulderPivot.rotation.set(
      toRad(pose.leftShoulderFlexion),
      toRad(pose.leftShoulderRotation),
      toRad(pose.leftShoulderAbduction)
    );
    this.leftElbowPivot.rotation.x = toRad(pose.leftElbowFlexion);
    this.leftWristPivot.rotation.x = toRad(pose.leftWristPitch);

    // Right Upper Extremity (Z is mirrored for lateral abduction)
    this.rightShoulderPivot.rotation.set(
      toRad(pose.rightShoulderFlexion),
      toRad(pose.rightShoulderRotation),
      -toRad(pose.rightShoulderAbduction)
    );
    this.rightElbowPivot.rotation.x = toRad(pose.rightElbowFlexion);
    this.rightWristPivot.rotation.x = toRad(pose.rightWristPitch);

    // Left Lower Extremity
    this.leftHipPivot.rotation.set(
      -toRad(pose.leftHipFlexion), // Negative X brings thigh forward
      0,
      toRad(pose.leftHipAbduction) // Positive Z abducts leg outward
    );
    this.leftKneePivot.rotation.x = toRad(pose.leftKneeFlexion); // Positive X bends knee backward
    this.leftAnklePivot.rotation.x = toRad(pose.leftAnkleDorsiflexion);

    // Right Lower Extremity
    this.rightHipPivot.rotation.set(
      -toRad(pose.rightHipFlexion),
      0,
      -toRad(pose.rightHipAbduction) // Negative Z abducts right leg outward
    );
    this.rightKneePivot.rotation.x = toRad(pose.rightKneeFlexion);
    this.rightAnklePivot.rotation.x = toRad(pose.rightAnkleDorsiflexion);
  }

  /**
   * Thorough resource cleanup for WebGL memory management.
   */
  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.geometries = [];
    this.materials = [];
  }
}
