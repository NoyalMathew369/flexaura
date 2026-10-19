import { MovementPhase, TrackingQuality } from '../services/analysis/types';

export type VoiceErrorCategory =
  | 'POSITION'
  | 'PACING'
  | 'FORM'
  | 'SAFETY'
  | 'TRACKING'
  | 'RECOVERY'
  | 'SYSTEM';

export type VoiceSeverity = 'info' | 'guidance' | 'warning' | 'safety';

/**
 * Structured coaching event generated from real-time exercise telemetry.
 */
export interface VoiceCoachEvent {
  id: string;
  exerciseId: string;
  phase: MovementPhase;
  measuredAngle: number | null;
  expectedRange: string;
  trackingConfidence: TrackingQuality;
  errorCategory: VoiceErrorCategory;
  suggestedInstruction: string;
  displayExplanation: string;
  timestampMs: number;
  severity: VoiceSeverity;
}

/**
 * User and clinician configurable voice coach settings.
 */
export interface VoiceCoachSettings {
  enabled: boolean;
  volume: number;       // 0.0 to 1.0 (default: 1.0)
  rate: number;         // 0.5 to 2.0 (default: 1.0)
  pitch: number;        // 0.5 to 1.5 (default: 1.0)
  cooldownMs: number;   // Minimum elapsed time between routine coaching cues (default: 4000ms)
  persistenceMs: number;// Time an error must persist before triggering speech (default: 500ms)
  positiveReinforcement: boolean; // Enable praise on valid completed repetitions
  language: string;     // e.g. 'en-US'
  voiceUri?: string;    // specific voice name or URI
}

export const DEFAULT_VOICE_SETTINGS: VoiceCoachSettings = {
  enabled: true,
  volume: 1.0,
  rate: 1.0,
  pitch: 1.0,
  cooldownMs: 4000,
  persistenceMs: 500,
  positiveReinforcement: true,
  language: 'en-US',
  voiceUri: undefined,
};

export interface VoiceCoachState {
  isSupported: boolean;
  isSpeaking: boolean;
  currentEvent: VoiceCoachEvent | null;
  history: VoiceCoachEvent[];
  settings: VoiceCoachSettings;
}
