import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HumanoidMannequin } from '../../services/tutorial3d/humanoidMannequin';
import { TutorialAnimationPlayer } from '../../services/tutorial3d/animationPlayer';
import { CameraPreset, ExerciseTutorialDefinition } from '../../types/tutorial3d';
import { RotateCcw, VideoOff, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button';

export interface HumanoidCanvasProps {
  definition: ExerciseTutorialDefinition;
  animationPlayer: TutorialAnimationPlayer;
  cameraPreset?: CameraPreset;
  className?: string;
}

/**
 * Checks whether WebGL 1/2 is supported without leaking a WebGL context.
 */
function isWebGLSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!gl) return false;
    // Immediately release the probe context so we don't consume a GPU context slot
    const loseExt = (gl as WebGLRenderingContext).getExtension?.('WEBGL_lose_context');
    loseExt?.loseContext();
    return true;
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
  const [renderError, setRenderError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState<number>(0);

  // Three.js runtime refs
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const mannequinRef = useRef<HumanoidMannequin | null>(null);
  const definitionRef = useRef<ExerciseTutorialDefinition>(definition);
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);

  definitionRef.current = definition;
  cameraPresetRef.current = cameraPreset;

  // Position presets for clinical observation
  const applyCameraPreset = useCallback(
    (preset: CameraPreset, animate = true, posture = definitionRef.current.posture) => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls) return;

      let pos: [number, number, number];
      const target: [number, number, number] = [
        0,
        posture === 'SEATED' ? 0.65 : 0.85,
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

      camera.position.set(...pos);
      controls.target.set(...target);
      if (animate) {
        controls.update();
      }
    },
    []
  );

  // Initialize Three.js Scene, Camera, Lighting, and Animation Loop once per animationPlayer/retry
  useEffect(() => {
    setIsLoading(true);
    setRenderError(null);

    if (!isWebGLSupported()) {
      setHasWebGL(false);
      setIsLoading(false);
      return;
    }

    const container = containerRef.current;
    if (!container) {
      setIsLoading(false);
      return;
    }

    let isDisposed = false;
    let rafId: number | null = null;
    let renderer: THREE.WebGLRenderer | null = null;
    let controls: OrbitControls | null = null;
    let mannequin: HumanoidMannequin | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let ringGeometry: THREE.RingGeometry | null = null;
    let ringMaterial: THREE.MeshBasicMaterial | null = null;
    let floorShadowGeometry: THREE.PlaneGeometry | null = null;
    let floorShadowMaterial: THREE.ShadowMaterial | null = null;
    let handleContextLost: ((e: Event) => void) | null = null;
    let handleContextRestored: (() => void) | null = null;

    try {
      // 1. Scene & Renderer (with fallback if high-performance/antialias fails)
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x070d1e); // Dark Navy 950 Rehabilitation Studio

      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        });
      } catch {
        renderer = new THREE.WebGLRenderer({
          antialias: false,
          alpha: false,
          powerPreference: 'default',
        });
      }

      const initialWidth = Math.max(container.clientWidth, 1);
      const initialHeight = Math.max(container.clientHeight, 1);

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(initialWidth, initialHeight);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;

      handleContextLost = (e: Event) => {
        e.preventDefault();
        if (!isDisposed) {
          setRenderError('3D graphics context was interrupted. Click Retry to reload.');
        }
      };

      handleContextRestored = () => {
        if (!isDisposed) {
          setRenderError(null);
        }
      };

      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      container.appendChild(renderer.domElement);

      // 2. Camera & OrbitControls
      const camera = new THREE.PerspectiveCamera(
        40,
        initialWidth / initialHeight,
        0.1,
        20
      );
      cameraRef.current = camera;

      controls = new OrbitControls(camera, renderer.domElement);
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

      ringGeometry = new THREE.RingGeometry(0.55, 0.58, 48);
      ringMaterial = new THREE.MeshBasicMaterial({
        color: 0x14b8a6,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
      });
      const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.002;
      scene.add(ringMesh);

      floorShadowGeometry = new THREE.PlaneGeometry(3.6, 3.6);
      floorShadowMaterial = new THREE.ShadowMaterial({ opacity: 0.35 });
      const floorShadow = new THREE.Mesh(floorShadowGeometry, floorShadowMaterial);
      floorShadow.rotation.x = -Math.PI / 2;
      floorShadow.receiveShadow = true;
      scene.add(floorShadow);

      // 5. Build Humanoid Mannequin
      mannequin = new HumanoidMannequin();
      mannequinRef.current = mannequin;
      mannequin.setPosture(
        definitionRef.current.posture,
        definitionRef.current.hasChairSupport
      );
      scene.add(mannequin.rootGroup);

      applyCameraPreset(cameraPresetRef.current, false, definitionRef.current.posture);
      setHasWebGL(true);
      setIsLoading(false);

      // 6. Animation Render Loop
      const clock = new THREE.Clock();
      const activeRenderer = renderer;
      const activeControls = controls;
      const activeMannequin = mannequin;

      const renderLoop = () => {
        if (isDisposed) return;
        const delta = Math.min(0.1, clock.getDelta());

        // Advance joint animation and apply keyframes to articulated pivots
        const interpolatedPose = animationPlayer.update(delta);
        activeMannequin.applyPose(interpolatedPose);

        activeControls.update();
        activeRenderer.render(scene, camera);
        rafId = requestAnimationFrame(renderLoop);
      };

      rafId = requestAnimationFrame(renderLoop);

      // 7. Responsive Resizing
      const syncRendererSize = (width: number, height: number) => {
        if (width <= 0 || height <= 0 || isDisposed) return;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        activeRenderer.setSize(width, height);
      };

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver((entries) => {
          if (!entries[0] || isDisposed) return;
          const { width, height } = entries[0].contentRect;
          syncRendererSize(width, height);
        });
        resizeObserver.observe(container);
      }

      // Ensure size snaps cleanly on first layout frame
      requestAnimationFrame(() => {
        if (!isDisposed && container) {
          syncRendererSize(container.clientWidth, container.clientHeight);
        }
      });
    } catch (err: any) {
      console.error('Failed to initialize 3D HumanoidCanvas:', err);
      setRenderError(
        err?.message || 'Failed to initialize 3D WebGL renderer in this browser.'
      );
      setIsLoading(false);
    }

    // 8. Disposal Cleanup
    return () => {
      isDisposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();

      if (renderer && handleContextLost) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      }
      if (renderer && handleContextRestored) {
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      }

      controls?.dispose();
      mannequin?.dispose();
      renderer?.dispose();

      if (renderer && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }

      ringGeometry?.dispose();
      ringMaterial?.dispose();
      floorShadowGeometry?.dispose();
      floorShadowMaterial?.dispose();

      controlsRef.current = null;
      cameraRef.current = null;
      mannequinRef.current = null;
    };
  }, [animationPlayer, applyCameraPreset, retryToken]);

  // Update posture & camera preset smoothly without recreating the WebGL context
  useEffect(() => {
    if (mannequinRef.current) {
      mannequinRef.current.setPosture(definition.posture, definition.hasChairSupport);
      applyCameraPreset(cameraPreset, true, definition.posture);
    }
  }, [definition, cameraPreset, applyCameraPreset]);

  return (
    <div className={`relative w-full h-full min-h-[240px] select-none ${className}`}>
      {/* 3D WebGL Canvas Container (absolute inset-0 guarantees non-zero height inside aspect/min-h parents) */}
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full rounded-lg overflow-hidden cursor-grab active:cursor-grabbing"
      />

      {/* Loading Overlay */}
      {isLoading && hasWebGL && !renderError && (
        <div className="absolute inset-0 bg-navy-950/85 flex items-center justify-center text-xs text-teal-400 font-mono z-10">
          <span className="w-2 h-2 rounded-full bg-teal-400 animate-ping mr-2" />
          Initializing 3D Instructor Model...
        </div>
      )}

      {/* Runtime / WebGL Error Fallback */}
      {renderError && (
        <div className="absolute inset-0 p-5 flex flex-col items-center justify-center text-center bg-navy-950/95 border border-rose-800/70 rounded-lg space-y-3 z-10">
          <div className="w-10 h-10 rounded-lg bg-rose-950 border border-rose-800 flex items-center justify-center text-rose-400">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white">3D Renderer Error</h4>
            <p className="text-xs text-slate-300 mt-1 max-w-xs">{renderError}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRetryToken((prev) => prev + 1)}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Retry 3D View
          </Button>
        </div>
      )}

      {/* WebGL Unsupported Fallback */}
      {!hasWebGL && !renderError && (
        <div className="absolute inset-0 p-6 flex flex-col items-center justify-center text-center bg-navy-950 border border-navy-800 rounded-lg space-y-3 z-10">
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
      {hasWebGL && !renderError && (
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 pointer-events-auto z-10">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              applyCameraPreset(
                definition.defaultCameraPreset,
                true,
                definition.posture
              )
            }
            className="text-[10px] py-1 px-2 h-auto bg-navy-950/80 backdrop-blur-sm border-navy-800 text-slate-300 hover:text-white"
            leftIcon={<RotateCcw className="w-3 h-3 text-teal-400" />}
            title="Reset Camera View"
          >
            Reset View
          </Button>
        </div>
      )}

      {/* Interactive Helper Tip */}
      {hasWebGL && !renderError && (
        <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-navy-950/80 border border-navy-800 text-[10px] text-slate-400 font-mono pointer-events-none z-10">
          Drag to rotate • Scroll to zoom
        </div>
      )}
    </div>
  );
};
