import { NormalizedLandmark } from '../../types/vision';
import {
  ExerciseAnalyzer,
  ExerciseRuleConfig,
  FrameAnalysisResult,
  TrackingQuality,
} from './types';
import { ShoulderAbductionAnalyzer } from './shoulderAbductionRule';
import { SeatedKneeExtensionAnalyzer } from './seatedKneeExtensionRule';
import {
  ShoulderFlexionAnalyzer,
  ShoulderExtensionAnalyzer,
  ElbowFlexionExtensionAnalyzer,
  CrossBodyShoulderAnalyzer,
  WallSlidesAnalyzer,
  ShoulderExternalRotationAnalyzer,
  ShoulderInternalRotationAnalyzer,
} from './upperBodyAnalyzers';
import {
  StandingKneeFlexionAnalyzer,
  StraightLegRaiseAnalyzer,
  StandingHipAbductionAnalyzer,
  StandingHipExtensionAnalyzer,
  SitToStandAnalyzer,
  SupportedSquatsAnalyzer,
  SupportedHeelRaiseAnalyzer,
  MarchingInPlaceAnalyzer,
  StepUpDownAnalyzer,
} from './lowerBodyAnalyzers';
import {
  NeckLateralFlexionAnalyzer,
  GentleNeckRotationAnalyzer,
  SeatedTrunkRotationAnalyzer,
  KneeLiftsAnalyzer,
  SeatedMarchingAnalyzer,
  StandingWeightShiftsAnalyzer,
  AnkleDorsiPlantarflexionAnalyzer,
  HeelToToeRockingAnalyzer,
} from './mobilityAnalyzers';

export class ExerciseAnalysisEngine {
  private activeAnalyzer: ExerciseAnalyzer | null = null;
  private currentExerciseId: string | null = null;
  private customConfigs: Map<string, Partial<ExerciseRuleConfig>> = new Map();
  private registry: Map<string, (custom?: Partial<ExerciseRuleConfig>) => ExerciseAnalyzer> = new Map();

  constructor(initialExerciseId?: string) {
    this.registerAnalyzers();
    if (initialExerciseId) {
      this.setExercise(initialExerciseId);
    }
  }

  private registerAnalyzers(): void {
    // Upper Body
    this.registry.set('shoulder-abduction', (cfg) => new ShoulderAbductionAnalyzer(cfg));
    this.registry.set('shoulder-flexion', (cfg) => new ShoulderFlexionAnalyzer(cfg));
    this.registry.set('shoulder-extension', (cfg) => new ShoulderExtensionAnalyzer(cfg));
    this.registry.set('elbow-flexion-extension', (cfg) => new ElbowFlexionExtensionAnalyzer(cfg));
    this.registry.set('cross-body-shoulder', (cfg) => new CrossBodyShoulderAnalyzer(cfg));
    this.registry.set('wall-slides', (cfg) => new WallSlidesAnalyzer(cfg));
    this.registry.set('shoulder-external-rotation', (cfg) => new ShoulderExternalRotationAnalyzer(cfg));
    this.registry.set('shoulder-internal-rotation', (cfg) => new ShoulderInternalRotationAnalyzer(cfg));

    // Lower Body
    this.registry.set('seated-knee-extension', (cfg) => new SeatedKneeExtensionAnalyzer(cfg));
    this.registry.set('standing-knee-flexion', (cfg) => new StandingKneeFlexionAnalyzer(cfg));
    this.registry.set('straight-leg-raise', (cfg) => new StraightLegRaiseAnalyzer(cfg));
    this.registry.set('standing-hip-abduction', (cfg) => new StandingHipAbductionAnalyzer(cfg));
    this.registry.set('standing-hip-extension', (cfg) => new StandingHipExtensionAnalyzer(cfg));
    this.registry.set('sit-to-stand', (cfg) => new SitToStandAnalyzer(cfg));
    this.registry.set('supported-squats', (cfg) => new SupportedSquatsAnalyzer(cfg));
    this.registry.set('supported-squat', (cfg) => new SupportedSquatsAnalyzer(cfg));
    this.registry.set('supported-heel-raise', (cfg) => new SupportedHeelRaiseAnalyzer(cfg));
    this.registry.set('marching-in-place', (cfg) => new MarchingInPlaceAnalyzer(cfg));
    this.registry.set('step-up-down', (cfg) => new StepUpDownAnalyzer(cfg));

    // Mobility
    this.registry.set('neck-lateral-flexion', (cfg) => new NeckLateralFlexionAnalyzer(cfg));
    this.registry.set('gentle-neck-rotation', (cfg) => new GentleNeckRotationAnalyzer(cfg));
    this.registry.set('seated-trunk-rotation', (cfg) => new SeatedTrunkRotationAnalyzer(cfg));
    this.registry.set('knee-lifts', (cfg) => new KneeLiftsAnalyzer(cfg));
    this.registry.set('seated-marching', (cfg) => new SeatedMarchingAnalyzer(cfg));
    this.registry.set('standing-weight-shifts', (cfg) => new StandingWeightShiftsAnalyzer(cfg));
    this.registry.set('ankle-dorsi-plantarflexion', (cfg) => new AnkleDorsiPlantarflexionAnalyzer(cfg));
    this.registry.set('heel-to-toe-rocking', (cfg) => new HeelToToeRockingAnalyzer(cfg));
  }

  public isExerciseSupported(exerciseId: string): boolean {
    return this.registry.has(exerciseId);
  }

  public getSupportedExerciseIds(): string[] {
    return Array.from(this.registry.keys());
  }

  public setExercise(exerciseId: string, customConfig?: Partial<ExerciseRuleConfig>): void {
    this.currentExerciseId = exerciseId;

    if (customConfig) {
      this.customConfigs.set(exerciseId, customConfig);
    }

    const savedCustom = this.customConfigs.get(exerciseId);
    const factory = this.registry.get(exerciseId);

    if (factory) {
      this.activeAnalyzer = factory(savedCustom);
    } else {
      this.activeAnalyzer = null;
    }
  }

  public getActiveExerciseId(): string | null {
    return this.currentExerciseId;
  }

  public getActiveAnalyzer(): ExerciseAnalyzer | null {
    return this.activeAnalyzer;
  }

  public getConfig(): ExerciseRuleConfig | null {
    if (!this.activeAnalyzer) return null;
    return this.activeAnalyzer.getConfig();
  }

  public updateConfig(partial: Partial<ExerciseRuleConfig>): void {
    if (!this.activeAnalyzer || !this.currentExerciseId) return;
    this.activeAnalyzer.updateConfig(partial);
    const existing = this.customConfigs.get(this.currentExerciseId) || {};
    this.customConfigs.set(this.currentExerciseId, { ...existing, ...partial });
  }

  public reset(): void {
    if (this.activeAnalyzer) {
      this.activeAnalyzer.reset();
    }
  }

  public pause(): void {
    if (this.activeAnalyzer) {
      this.activeAnalyzer.pause();
    }
  }

  public resume(): void {
    if (this.activeAnalyzer) {
      this.activeAnalyzer.resume();
    }
  }

  public processFrame(
    landmarks: NormalizedLandmark[] | null,
    timestampMs: number
  ): FrameAnalysisResult {
    if (!this.activeAnalyzer) {
      return this.buildUnsupportedResult(timestampMs);
    }

    return this.activeAnalyzer.processFrame(landmarks, timestampMs);
  }

  private buildUnsupportedResult(timestampMs: number): FrameAnalysisResult {
    const quality: TrackingQuality = 'UNRELIABLE';
    const isAnkleCircle = this.currentExerciseId === 'seated-ankle-circles';
    const isPelvicTilt = this.currentExerciseId === 'pelvic-tilts';

    let explanation = 'Educational instructions active. Single 2D optical camera tracking pending multi-camera or sensor telemetry.';
    if (isAnkleCircle) {
      explanation = 'Continuous 3D ankle circumduction involves out-of-plane rotational trajectory not measurable reliably with single 2D camera.';
    } else if (isPelvicTilt) {
      explanation = 'Subtle anterior/posterior pelvic tilt beneath clothing cannot be resolved reliably by 2D optical pose landmarks without false positives.';
    }

    return {
      exerciseId: this.currentExerciseId || 'unsupported',
      timestampMs,
      currentAngle: null,
      rawAngle: null,
      phase: 'IDLE',
      phaseProgress: 0,
      repCount: 0,
      holdElapsedSec: 0,
      isStartingPositionConfirmed: false,
      trackingQuality: quality,
      feedback: {
        category: 'SYSTEM',
        cue: 'Educational Protocol Active',
        explanation,
        severity: 'info',
        timestampMs,
      },
      activeDeviations: [],
      completedReps: [],
      trackedSide: 'None',
    };
  }
}

// Global Singleton for application runtime
export const exerciseAnalysisEngine = new ExerciseAnalysisEngine('shoulder-abduction');
