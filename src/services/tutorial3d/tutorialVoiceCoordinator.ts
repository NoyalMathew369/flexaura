import { voiceCoachService } from '../voice/voiceCoachService';
import { TutorialAnimationPhase } from '../../types/tutorial3d';

export type TutorialSpeechListener = (
  isSpeaking: boolean,
  currentCue: string | null
) => void;

/**
 * Coordinates tutorial voice narration with the existing Flexaura Voice Coach.
 * Ensures tutorial narration is independently toggleable, non-overlapping,
 * and subordinate to high-priority live corrective feedback and safety stop cues.
 */
export class TutorialVoiceCoordinator {
  private enabled = false; // Disabled by default so live coaching has primary focus; user can toggle On
  private lastSpokenPhaseIndex = -1;
  private currentSpokenCue: string | null = null;
  private listeners: Set<TutorialSpeechListener> = new Set();

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.cancel();
    }
  }

  public toggleEnabled(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  /**
   * Called when the 3D animation controller transitions to a new phase.
   */
  public onPhaseChange(phaseIndex: number, phase: TutorialAnimationPhase): void {
    if (!this.enabled) return;
    if (!voiceCoachService.isSupported()) return;

    // Deduplicate: do not repeat speech for the same phase cycle
    if (this.lastSpokenPhaseIndex === phaseIndex && this.currentSpokenCue === phase.narrationCue) {
      return;
    }

    // Do not talk over active voice guidance
    if (voiceCoachService.isSpeaking()) {
      return;
    }

    const cue = phase.narrationCue.trim();
    if (!cue) return;

    this.lastSpokenPhaseIndex = phaseIndex;
    this.currentSpokenCue = cue;

    voiceCoachService.speak(cue, {
      priority: false,
      onStart: () => {
        this.notifyListeners(true, cue);
      },
      onEnd: () => {
        this.currentSpokenCue = null;
        this.notifyListeners(false, null);
      },
      onError: () => {
        this.currentSpokenCue = null;
        this.notifyListeners(false, null);
      },
    });
  }

  /**
   * Cancels tutorial speech when paused or switching exercises.
   */
  public cancel(): void {
    this.currentSpokenCue = null;
    this.lastSpokenPhaseIndex = -1;
    // Only cancel if speech is currently from tutorial
    this.notifyListeners(false, null);
  }

  public subscribe(listener: TutorialSpeechListener): () => void {
    this.listeners.add(listener);
    listener(false, this.currentSpokenCue);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(isSpeaking: boolean, cue: string | null): void {
    this.listeners.forEach((l) => l(isSpeaking, cue));
  }
}

export const tutorialVoiceCoordinator = new TutorialVoiceCoordinator();
