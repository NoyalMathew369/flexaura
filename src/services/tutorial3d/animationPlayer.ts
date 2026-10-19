import {
  ExerciseTutorialDefinition,
  HumanoidJointPose,
  TutorialAnimationPhase,
  TutorialPlaybackState,
} from '../../types/tutorial3d';

export type PoseUpdateListener = (
  pose: HumanoidJointPose,
  state: TutorialPlaybackState
) => void;

export type PhaseChangeListener = (
  phaseIndex: number,
  phase: TutorialAnimationPhase
) => void;

/**
 * Reusable mathematical animation controller for 3D physiotherapy exercises.
 * Computes smooth sinusoidal ease-in-out joint interpolation across clinical movement phases,
 * supports variable playback speeds (0.5x, 1x, 1.5x), looping, pause/play, and timeline scrubbing.
 */
export class TutorialAnimationPlayer {
  private definition: ExerciseTutorialDefinition;
  private isPlaying = true;
  private playbackSpeed = 1.0;

  private currentPhaseIndex = 0;
  private currentPhaseElapsedSec = 0;
  private totalElapsedSec = 0;
  private completedCycles = 0;

  private poseListeners: Set<PoseUpdateListener> = new Set();
  private phaseListeners: Set<PhaseChangeListener> = new Set();

  constructor(definition: ExerciseTutorialDefinition) {
    this.definition = definition;
  }

  public setDefinition(def: ExerciseTutorialDefinition): void {
    this.definition = def;
    this.currentPhaseIndex = 0;
    this.currentPhaseElapsedSec = 0;
    this.totalElapsedSec = 0;
    this.completedCycles = 0;
    this.notifyPhaseChange();
  }

  public getDefinition(): ExerciseTutorialDefinition {
    return this.definition;
  }

  public play(): void {
    this.isPlaying = true;
  }

  public pause(): void {
    this.isPlaying = false;
  }

  public togglePlay(): boolean {
    this.isPlaying = !this.isPlaying;
    return this.isPlaying;
  }

  public restart(): void {
    this.currentPhaseIndex = 0;
    this.currentPhaseElapsedSec = 0;
    this.totalElapsedSec = 0;
    this.isPlaying = true;
    this.notifyPhaseChange();
  }

  public setSpeed(speed: number): void {
    this.playbackSpeed = Math.max(0.2, Math.min(3.0, speed));
  }

  public getSpeed(): number {
    return this.playbackSpeed;
  }

  public getCycleDurationSec(): number {
    return this.definition.phases.reduce((sum, p) => sum + p.durationSec, 0);
  }

  public getState(): TutorialPlaybackState {
    const cycleDuration = this.getCycleDurationSec();
    const currentPhase = this.definition.phases[this.currentPhaseIndex];
    const phaseDuration = currentPhase ? currentPhase.durationSec : 1;
    const progress = Math.min(1, Math.max(0, this.currentPhaseElapsedSec / phaseDuration));

    return {
      isPlaying: this.isPlaying,
      playbackSpeed: this.playbackSpeed,
      currentPhaseIndex: this.currentPhaseIndex,
      currentPhaseProgress: progress,
      elapsedTotalSec: this.totalElapsedSec,
      cycleDurationSec: cycleDuration,
      completedCycles: this.completedCycles,
      cameraPreset: this.definition.defaultCameraPreset,
      voiceNarrationEnabled: true,
    };
  }

  /**
   * Advances the animation timeline by deltaSeconds (scaled by playbackSpeed).
   * Computes the interpolated joint angles for the current frame.
   */
  public update(deltaSec: number): HumanoidJointPose {
    const phases = this.definition.phases;
    if (phases.length === 0) {
      return {};
    }

    if (this.isPlaying && deltaSec > 0) {
      const scaledDelta = deltaSec * this.playbackSpeed;
      this.totalElapsedSec += scaledDelta;
      this.currentPhaseElapsedSec += scaledDelta;

      while (
        this.currentPhaseElapsedSec >= phases[this.currentPhaseIndex].durationSec &&
        phases.length > 0
      ) {
        // Transition to next phase
        this.currentPhaseElapsedSec -= phases[this.currentPhaseIndex].durationSec;
        const prevIndex = this.currentPhaseIndex;
        this.currentPhaseIndex = (this.currentPhaseIndex + 1) % phases.length;

        if (this.currentPhaseIndex === 0 && prevIndex === phases.length - 1) {
          this.completedCycles += 1;
        }

        this.notifyPhaseChange();
      }
    }

    // Compute interpolated pose between previous phase target and current phase target
    const currentPhase = phases[this.currentPhaseIndex];
    const prevPhaseIndex =
      (this.currentPhaseIndex - 1 + phases.length) % phases.length;
    const prevPhase = phases[prevPhaseIndex];

    const duration = Math.max(0.001, currentPhase.durationSec);
    const rawT = Math.min(1, Math.max(0, this.currentPhaseElapsedSec / duration));

    // Smooth sinusoidal ease-in-out interpolation: smooth start and deceleration
    const easedT = 0.5 * (1 - Math.cos(Math.PI * rawT));

    const interpolatedPose = this.interpolatePose(
      prevPhase.targetPose,
      currentPhase.targetPose,
      easedT
    );

    const state = this.getState();
    this.poseListeners.forEach((l) => l(interpolatedPose, state));

    return interpolatedPose;
  }

  /**
   * Smoothly interpolates all numeric joint rotation keys between startPose and targetPose.
   */
  private interpolatePose(
    start: HumanoidJointPose,
    target: HumanoidJointPose,
    t: number
  ): HumanoidJointPose {
    const result: HumanoidJointPose = {};
    const keys = new Set([...Object.keys(start), ...Object.keys(target)]) as Set<
      keyof HumanoidJointPose
    >;

    keys.forEach((key) => {
      const v0 = start[key] ?? 0;
      const v1 = target[key] ?? v0;
      result[key] = v0 + (v1 - v0) * t;
    });

    return result;
  }

  public subscribePose(listener: PoseUpdateListener): () => void {
    this.poseListeners.add(listener);
    return () => this.poseListeners.delete(listener);
  }

  public subscribePhase(listener: PhaseChangeListener): () => void {
    this.phaseListeners.add(listener);
    return () => this.phaseListeners.delete(listener);
  }

  private notifyPhaseChange(): void {
    const currentPhase = this.definition.phases[this.currentPhaseIndex];
    if (currentPhase) {
      this.phaseListeners.forEach((l) => l(this.currentPhaseIndex, currentPhase));
    }
  }

  public dispose(): void {
    this.pause();
    this.poseListeners.clear();
    this.phaseListeners.clear();
  }
}
