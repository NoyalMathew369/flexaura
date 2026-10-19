import {
  VoiceCoachEvent,
  VoiceCoachSettings,
  DEFAULT_VOICE_SETTINGS,
} from '../../types/voice';
import {
  FrameAnalysisResult,
  ExerciseRuleConfig,
} from '../analysis/types';
import { VisionGuidance } from '../../types/vision';
import { VoiceCoachService, voiceCoachService } from './voiceCoachService';
import { evaluateVoiceCoachingCandidate } from './voiceRules';

export type VoiceEngineListener = (
  currentEvent: VoiceCoachEvent | null,
  history: VoiceCoachEvent[],
  isSpeaking: boolean
) => void;

/**
 * Intelligent Real-Time Voice Coaching Controller.
 * Manages frame telemetry consumption, error persistence timing, deduplication,
 * cooldown enforcement, and speech priority preemption.
 */
export class VoiceCoachingEngine {
  private service: VoiceCoachService;
  private settings: VoiceCoachSettings;

  // Real-time state
  private lastSpokenTimestampMs = -999999;
  private lastSpokenText: string | null = null;
  private lastSpokenCategory: string | null = null;
  private currentEvent: VoiceCoachEvent | null = null;
  private eventHistory: VoiceCoachEvent[] = [];

  // Persistence tracking (Debouncing frame-by-frame noise)
  private candidateText: string | null = null;
  private candidateStartTimeMs: number | null = null;

  // Session state
  private isSessionActive = false;
  private listeners: Set<VoiceEngineListener> = new Set();
  private unsubscribeService: (() => void) | null = null;

  constructor(
    service: VoiceCoachService = voiceCoachService,
    initialSettings?: Partial<VoiceCoachSettings>
  ) {
    this.service = service;
    this.settings = { ...DEFAULT_VOICE_SETTINGS, ...initialSettings };

    // Bind to service state changes to notify UI
    this.unsubscribeService = this.service.subscribe((isSpeaking) => {
      this.notifyListeners(isSpeaking);
    });
  }

  public getSettings(): VoiceCoachSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<VoiceCoachSettings>): void {
    this.settings = { ...this.settings, ...partial };
    this.service.updateSettings(partial);
    if (partial.enabled === false) {
      this.resetCandidate();
    }
    this.notifyListeners(this.service.isSpeaking());
  }

  public setSessionActive(active: boolean): void {
    this.isSessionActive = active;
    if (!active) {
      this.resetCandidate();
      this.service.cancel();
      this.currentEvent = null;
    } else {
      this.lastSpokenTimestampMs = -999999;
      this.lastSpokenText = null;
      this.lastSpokenCategory = null;
    }
  }

  public isSupported(): boolean {
    return this.service.isSupported();
  }

  public isSpeaking(): boolean {
    return this.service.isSpeaking();
  }

  public getCurrentEvent(): VoiceCoachEvent | null {
    return this.currentEvent;
  }

  public getHistory(): VoiceCoachEvent[] {
    return [...this.eventHistory];
  }

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    return this.service.getAvailableVoices();
  }

  public getAvailableLanguages(): { code: string; label: string }[] {
    return this.service.getAvailableLanguages();
  }

  public testVoice(): void {
    this.service.testVoice();
  }

  public cancel(): void {
    this.service.cancel();
    this.resetCandidate();
    this.notifyListeners(false);
  }

  /**
   * Processes each video frame from the pose estimation loop.
   * Deterministically decides whether an actionable verbal cue should be spoken.
   */
  public processFrame(
    analysis: FrameAnalysisResult | null,
    guidance: VisionGuidance | null,
    config: ExerciseRuleConfig | null
  ): VoiceCoachEvent | null {
    if (!this.settings.enabled) {
      return null;
    }

    const timestampMs = analysis?.timestampMs ?? performance.now();

    // 1. Evaluate candidate rule event
    const candidate = evaluateVoiceCoachingCandidate(analysis, guidance, config, {
      positiveReinforcement: this.settings.positiveReinforcement,
      isSessionActive: this.isSessionActive,
    });

    if (!candidate) {
      // Condition cleared; reset persistence tracker
      this.resetCandidate();
      return null;
    }

    // 2. High-Priority Safety Interruption
    // Safety stop cues immediately interrupt active speech and bypass standard cooldown
    if (candidate.severity === 'safety') {
      return this.dispatchSpokenEvent(candidate, timestampMs, true);
    }

    // 3. Error Persistence / Debouncing
    // Movement errors must persist across frames for at least persistenceMs before speaking
    const instruction = candidate.suggestedInstruction;
    if (this.candidateText !== instruction) {
      // New candidate condition detected; start timer
      this.candidateText = instruction;
      this.candidateStartTimeMs = timestampMs;
      return null;
    }

    const elapsedCandidateMs = timestampMs - (this.candidateStartTimeMs ?? timestampMs);
    if (elapsedCandidateMs < this.settings.persistenceMs) {
      // Not persisted long enough yet
      return null;
    }

    // 4. Cooldown Enforcement
    const timeSinceLastSpoken = timestampMs - this.lastSpokenTimestampMs;
    if (timeSinceLastSpoken < this.settings.cooldownMs) {
      return null;
    }

    // 5. Message Deduplication
    // Avoid repeating identical routine cues consecutively unless at least 15s elapsed
    if (this.lastSpokenText === instruction && timeSinceLastSpoken < 15000) {
      return null;
    }

    // 6. Contradiction Avoidance
    // Avoid speaking conflicting pacing immediately following recovery
    if (this.lastSpokenCategory === 'RECOVERY' && candidate.errorCategory === 'POSITION') {
      return null;
    }

    // Dispatches the spoken event through the speech synthesis engine
    return this.dispatchSpokenEvent(candidate, timestampMs, false);
  }

  private dispatchSpokenEvent(
    event: VoiceCoachEvent,
    timestampMs: number,
    priority: boolean
  ): VoiceCoachEvent | null {
    const spoken = this.service.speak(event.suggestedInstruction, {
      priority,
      onStart: () => {
        this.currentEvent = event;
        this.notifyListeners(true);
      },
      onEnd: () => {
        this.notifyListeners(false);
      },
    });

    if (spoken || !this.service.isSupported()) {
      // Record telemetry even if browser audio is mock/unsupported for UI accessibility
      this.lastSpokenTimestampMs = timestampMs;
      this.lastSpokenText = event.suggestedInstruction;
      this.lastSpokenCategory = event.errorCategory;
      this.currentEvent = event;

      // Add to session history (keep last 5)
      this.eventHistory = [event, ...this.eventHistory.slice(0, 4)];
      this.resetCandidate();
      this.notifyListeners(this.service.isSpeaking());
      return event;
    }

    return null;
  }

  private resetCandidate(): void {
    this.candidateText = null;
    this.candidateStartTimeMs = null;
  }

  public subscribe(listener: VoiceEngineListener): () => void {
    this.listeners.add(listener);
    listener(this.currentEvent, this.eventHistory, this.service.isSpeaking());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(isSpeaking: boolean): void {
    this.listeners.forEach((l) => {
      try {
        l(this.currentEvent, this.eventHistory, isSpeaking);
      } catch (err) {
        console.error('VoiceCoachingEngine listener error:', err);
      }
    });
  }

  public destroy(): void {
    if (this.unsubscribeService) {
      this.unsubscribeService();
      this.unsubscribeService = null;
    }
    this.cancel();
    this.listeners.clear();
  }
}

// Global Singleton for runtime
export const voiceCoachingEngine = new VoiceCoachingEngine(voiceCoachService);
