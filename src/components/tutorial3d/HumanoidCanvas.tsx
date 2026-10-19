import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HumanoidMannequin } from '../../services/tutorial3d/humanoidMannequin';
import { TutorialAnimationPlayer } from '../../services/tutorial3d/animationPlayer';
import { CameraPreset, ExerciseTutorialDefinition } from '../../types/tutorial3d';
import { RotateCcw, VideoOff } from 'lucide-react';
import { Button } from '../common/Button';

export interface HumanoidCanvasProps {
  definition: ExerciseTutorialDefinition;
  animationPlayer: TutorialAnimationPlayer;
  cameraPreset?: CameraPreset;
  className?: string;
}

/**
 * Checks whether WebGL 1/2 is supported and accessible in the current browser.
 */
function isWebGLSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export const HumanoidCanvas: React.FC<HumanoidCanvasProps> = ({
  definition,
  animationPlayer,
  cameraPreset = 'FRONTAL',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hasWebGL, setHasWebGL] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Three.js runtime refs
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const mannequinRef = useRef<HumanoidMannequin | null>(null);

  // Position presets for clinical observation
  const applyCameraPreset = useCallback(
    (preset: CameraPreset, animate = true) => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls) return;

      let pos: [number, number, number];
      const target: [number, number, number] = [
        0,
        definition.posture === 'SEATED' ? 0.65 : 0.85,
        0,
      ];

      switch (preset) {
        case 'FRONTAL':
          pos = [0, 1.05, 2.7];
          break;
        case 'SAGITTAL_LEFT':
          pos = [2.7, 1.05, 0];
          break;
        case 'SAGITTAL_RIGHT':
          pos = [-2.7, 1.05, 0];
          break;
        case 'ISOMETRIC':
        default:
          pos = [1.8, 1.35, 2.0];
          break;
      }

      if (animate) {
        camera.position.set(...pos);
        controls.target.set(...target);
        controls.update();
      } else {
        camera.position.set(...pos);
        controls.target.set(...target);
      }
    },
    [definition.posture]
  );

  // Initialize Three.js Scene, Camera, Lighting, and Animation Loop
  useEffect(() => {
    if (!isWebGLSupported()) {
      setHasWebGL(false);
      setIsLoading(false);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let isDisposed = false;
    let rafId: number | null = null;

    // 1. Scene & Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070d1e); // Dark Navy 950 Rehabilitation Studio

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    container.appendChild(renderer.domElement);

    // 2. Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      20
    );
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.4;
    controls.maxDistance = 5.5;
    controls.maxPolarAngle = Math.PI / 2 + 0.05; // Prevent camera from clipping beneath stage
    controlsRef.current = controls;

    // 3. Clinical Stage Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(2.5, 4.0, 3.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.6); // Soft sky fill
    fillLight.position.set(-3.0, 2.0, 2.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x14b8a6, 0.5); // Teal rim contour
    rimLight.position.set(0, 3.0, -3.0);
    scene.add(rimLight);

    // 4. Ground Stage & Target Platform
    const gridHelper = new THREE.GridHelper(3.6, 12, 0x1e293b, 0x0f172a);
    gridHelper.position.y = 0.001;
    scene.add(gridHelper);

    const ringGeometry = new THREE.RingGeometry(0.55, 0.58, 48);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    });
    const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.002;
    scene.add(ringMesh);

    const floorShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6),
      new THREE.ShadowMaterial({ opacity: 0.35 })
    );
    floorShadow.rotation.x = -Math.PI / 2;
    floorShadow.receiveShadow = true;
    scene.add(floorShadow);

    // 5. Build Humanoid Mannequin
    const mannequin = new HumanoidMannequin();
    mannequinRef.current = mannequin;
    mannequin.setPosture(definition.posture, definition.hasChairSupport);
    scene.add(mannequin.rootGroup);

    applyCameraPreset(cameraPreset, false);
    setIsLoading(false);

    // 6. Animation Render Loop
    const clock = new THREE.Clock();
    const renderLoop = () => {
      if (isDisposed) return;
      const delta = Math.min(0.1, clock.getDelta());

      // Advance joint animation and apply keyframes to articulated pivots
      const interpolatedPose = animationPlayer.update(delta);
      mannequin.applyPose(interpolatedPose);

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);

    // 7. Responsive Resizing
    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries[0] || isDisposed) return;
      const { width, height } = entries[0].contentRect;
      if (width === 0 || height === 0) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });

    resizeObserver.observe(container);

    // 8. Disposal Cleanup
    return () => {
      isDisposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();

      controls.dispose();
      mannequin.dispose();
      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }

      ringGeometry.dispose();
      ringMaterial.dispose();
      floorShadow.geometry.dispose();
      (floorShadow.material as THREE.Material).dispose();

      controlsRef.current = null;
      cameraRef.current = null;
      mannequinRef.current = null;
    };
  }, [definition, cameraPreset, applyCameraPreset, animationPlayer]);

  // Update posture when exercise definition changes
  useEffect(() => {
    if (mannequinRef.current) {
      mannequinRef.current.setPosture(definition.posture, definition.hasChairSupport);
      applyCameraPreset(definition.defaultCameraPreset, true);
    }
  }, [definition, applyCameraPreset]);

  return (
    <div className={`relative w-full h-full min-h-[360px] select-none ${className}`}>
      {/* 3D WebGL Canvas Container */}
      <div
        ref={containerRef}
        className="w-full h-full rounded-lg overflow-hidden cursor-grab active:cursor-grabbing"
      />

      {/* Loading Overlay */}
      {isLoading && hasWebGL && (
        <div className="absolute inset-0 bg-navy-950/80 flex items-center justify-center text-xs text-teal-400 font-mono">
          <span className="w-2 h-2 rounded-full bg-teal-400 animate-ping mr-2" />
          Initializing 3D Instructor Model...
        </div>
      )}

      {/* WebGL Unsupported Fallback */}
      {!hasWebGL && (
        <div className="absolute inset-0 p-6 flex flex-col items-center justify-center text-center bg-navy-950 border border-navy-800 rounded-lg space-y-3">
          <div className="w-12 h-12 rounded-lg bg-navy-900 border border-navy-800 flex items-center justify-center text-amber-400">
            <VideoOff className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white">WebGL Hardware Acceleration Unavailable</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">
              Your browser or graphics environment does not support real-time WebGL rendering.
              Complete step-by-step movement instructions are presented below.
            </p>
          </div>
        </div>
      )}

      {/* Top Camera Controls Quick Overlay */}
      {hasWebGL && (
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 pointer-events-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => applyCameraPreset(definition.defaultCameraPreset, true)}
            className="text-[10px] py-1 px-2 h-auto bg-navy-950/80 backdrop-blur-sm border-navy-800 text-slate-300 hover:text-white"
            leftIcon={<RotateCcw className="w-3 h-3 text-teal-400" />}
            title="Reset Camera View"
          >
            Reset View
          </Button>
        </div>
      )}

      {/* Interactive Helper Tip */}
      {hasWebGL && (
        <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-navy-950/80 border border-navy-800 text-[10px] text-slate-400 font-mono pointer-events-none">
          Drag to rotate • Scroll to zoom
        </div>
      )}
    </div>
  );
};
