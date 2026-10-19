import { VoiceCoachSettings, DEFAULT_VOICE_SETTINGS } from '../../types/voice';

export type SpeechStateListener = (isSpeaking: boolean, currentText: string | null) => void;

/**
 * Reusable VoiceCoachService implementing the browser Web Speech API (speechSynthesis).
 * Encapsulates audio settings, voice selection, synthesis queue cancellation,
 * and robust browser-support fallback.
 */
export class VoiceCoachService {
  private settings: VoiceCoachSettings;
  private isSpeechActive = false;
  private currentUtteranceText: string | null = null;
  private listeners: Set<SpeechStateListener> = new Set();
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private isInitialized = false;

  constructor(initialSettings?: Partial<VoiceCoachSettings>) {
    this.settings = { ...DEFAULT_VOICE_SETTINGS, ...initialSettings };
    if (this.isSupported()) {
      this.initVoices();
    }
  }

  private getSynth(): SpeechSynthesis | null {
    if (typeof window !== 'undefined' && (window as any).speechSynthesis) {
      return (window as any).speechSynthesis;
    }
    if (typeof globalThis !== 'undefined' && (globalThis as any).speechSynthesis) {
      return (globalThis as any).speechSynthesis;
    }
    return null;
  }

  private getUtteranceClass(): typeof SpeechSynthesisUtterance | null {
    if (typeof window !== 'undefined' && (window as any).SpeechSynthesisUtterance) {
      return (window as any).SpeechSynthesisUtterance;
    }
    if (typeof globalThis !== 'undefined' && (globalThis as any).SpeechSynthesisUtterance) {
      return (globalThis as any).SpeechSynthesisUtterance;
    }
    return null;
  }

  /**
   * Checks whether the current environment supports Web Speech API synthesis.
   */
  public isSupported(): boolean {
    const synth = this.getSynth();
    const Utterance = this.getUtteranceClass();
    return !!(synth && Utterance);
  }

  /**
   * Initializes available English voices from the browser.
   */
  private initVoices(): void {
    const synth = this.getSynth();
    if (!synth) return;

    const pickVoice = () => {
      try {
        const voices = synth.getVoices ? synth.getVoices() : [];
        if (!voices || voices.length === 0) return;

        if (this.settings.voiceUri) {
          const match = voices.find(
            (v) => v.voiceURI === this.settings.voiceUri || v.name === this.settings.voiceUri
          );
          if (match) {
            this.selectedVoice = match;
            return;
          }
        }

        // Prioritize voices matching configured language or English
        const langPrefix = (this.settings.language || 'en').split('-')[0];
        const langVoices = voices.filter(
          (v) => v.lang.startsWith(this.settings.language) || v.lang.startsWith(langPrefix)
        );

        const preferred =
          langVoices.find(
            (v) =>
              v.name.includes('Natural') ||
              v.name.includes('Neural') ||
              v.name.includes('Google') ||
              v.name.includes('Samantha') ||
              v.name.includes('Daniel')
          ) ||
          langVoices[0] ||
          voices[0];

        if (preferred) {
          this.selectedVoice = preferred;
        }
      } catch (err) {
        console.warn('VoiceCoachService voice enumeration error:', err);
      }
    };

    pickVoice();
    if (typeof synth.onvoiceschanged !== 'undefined') {
      synth.onvoiceschanged = () => {
        pickVoice();
      };
    }
  }

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    const synth = this.getSynth();
    if (!synth || !synth.getVoices) return [];
    try {
      return synth.getVoices() || [];
    } catch {
      return [];
    }
  }

  public getAvailableLanguages(): { code: string; label: string }[] {
    const voices = this.getAvailableVoices();
    const map = new Map<string, string>();
    voices.forEach((v) => {
      if (v.lang && !map.has(v.lang)) {
        map.set(v.lang, v.name ? `${v.lang} (${v.name})` : v.lang);
      }
    });
    if (!map.has('en-US')) {
      map.set('en-US', 'en-US (Default)');
    }
    return Array.from(map.entries()).map(([code, label]) => ({ code, label }));
  }

  public setVoice(voiceUri: string): void {
    const voices = this.getAvailableVoices();
    const match = voices.find((v) => v.voiceURI === voiceUri || v.name === voiceUri);
    if (match) {
      this.selectedVoice = match;
      this.settings.voiceUri = match.voiceURI || match.name;
      this.settings.language = match.lang || this.settings.language;
    }
  }

  public setLanguage(lang: string): void {
    this.settings.language = lang;
    const voices = this.getAvailableVoices();
    const match = voices.find((v) => v.lang.startsWith(lang));
    if (match) {
      this.selectedVoice = match;
      this.settings.voiceUri = match.voiceURI || match.name;
    }
  }

  /**
   * Initializes audio context or speaks a blank token during an explicit user interaction.
   * Browsers require user interaction before playing audio or speech synthesis.
   */
  public unlockAudioContext(): void {
    const synth = this.getSynth();
    if (!synth || this.isInitialized) return;
    this.isInitialized = true;
    try {
      if (synth.paused && synth.resume) {
        synth.resume();
      }
    } catch {
      // Ignore initial interaction test errors
    }
  }

  public getSettings(): VoiceCoachSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<VoiceCoachSettings>): void {
    this.settings = { ...this.settings, ...partial };
    if (partial.voiceUri) {
      this.setVoice(partial.voiceUri);
    } else if (partial.language) {
      this.setLanguage(partial.language);
    }
    // If voice guidance is turned off, immediately cancel any active or queued speech
    if (partial.enabled === false) {
      this.cancel();
    }
  }

  public isSpeaking(): boolean {
    const synth = this.getSynth();
    if (!synth) return false;
    return this.isSpeechActive || !!synth.speaking;
  }

  public getCurrentText(): string | null {
    return this.currentUtteranceText;
  }

  /**
   * Speaks the provided actionable coaching text.
   * If priority is true (e.g. safety warning), interrupts any ongoing routine speech immediately.
   */
  public speak(
    text: string,
    options: {
      priority?: boolean;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: any) => void;
    } = {}
  ): boolean {
    const synth = this.getSynth();
    const UtteranceClass = this.getUtteranceClass();
    if (!synth || !UtteranceClass) {
      return false;
    }

    if (!this.settings.enabled) {
      return false;
    }

    const trimmed = text.trim();
    if (!trimmed) {
      return false;
    }

    this.unlockAudioContext();

    // If urgent or priority, immediately clear queue and preempt current speech
    if (options.priority) {
      this.cancel();
    } else if (this.isSpeaking()) {
      // In non-priority mode, do not talk over ongoing instructions
      return false;
    }

    try {
      const utterance = new UtteranceClass(trimmed);
      utterance.volume = Math.max(0, Math.min(1, this.settings.volume));
      utterance.rate = Math.max(0.5, Math.min(2.0, this.settings.rate));
      utterance.pitch = Math.max(0.5, Math.min(1.5, this.settings.pitch));
      utterance.lang = this.settings.language || 'en-US';

      if (this.selectedVoice) {
        utterance.voice = this.selectedVoice;
      } else if (this.settings.voiceUri) {
        const voices = this.getAvailableVoices();
        const match = voices.find(
          (v) => v.voiceURI === this.settings.voiceUri || v.name === this.settings.voiceUri
        );
        if (match) utterance.voice = match;
      }

      utterance.onstart = () => {
        this.isSpeechActive = true;
        this.currentUtteranceText = trimmed;
        this.notifyListeners();
        options.onStart?.();
      };

      utterance.onend = () => {
        this.isSpeechActive = false;
        this.currentUtteranceText = null;
        this.notifyListeners();
        options.onEnd?.();
      };

      utterance.onerror = (event: any) => {
        // Speech cancellation can emit an 'interrupted' or 'canceled' error, which is expected
        this.isSpeechActive = false;
        this.currentUtteranceText = null;
        this.notifyListeners();
        options.onError?.(event);
      };

      // Ensure synthesizer is not in a paused state before speaking
      if (synth.paused && synth.resume) {
        synth.resume();
      }

      synth.speak(utterance);
      return true;
    } catch (err) {
      console.warn('VoiceCoachService speak failed:', err);
      this.isSpeechActive = false;
      this.currentUtteranceText = null;
      this.notifyListeners();
      return false;
    }
  }

  /**
   * Cancels all current and pending speech synthesis utterances immediately.
   */
  public cancel(): void {
    const synth = this.getSynth();
    if (!synth) return;
    try {
      if (synth.cancel) {
        synth.cancel();
      }
    } catch (err) {
      console.warn('VoiceCoachService cancel error:', err);
    }
    this.isSpeechActive = false;
    this.currentUtteranceText = null;
    this.notifyListeners();
  }

  /**
   * Speaks a predefined test phrase to confirm voice volume, pitch, and output.
   */
  public testVoice(): void {
    this.speak(
      'Flexaura voice guidance is ready. Move smoothly and follow your clinician\'s guidance.',
      { priority: true }
    );
  }

  public subscribe(listener: SpeechStateListener): () => void {
    this.listeners.add(listener);
    // Initial notification
    listener(this.isSpeaking(), this.currentUtteranceText);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    const speaking = this.isSpeaking();
    const text = this.currentUtteranceText;
    this.listeners.forEach((l) => {
      try {
        l(speaking, text);
      } catch (err) {
        console.error('Listener callback error:', err);
      }
    });
  }
}

// Global Singleton for application runtime
export const voiceCoachService = new VoiceCoachService();
