import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { VoiceCoachService } from '../src/services/voice/voiceCoachService';
import { evaluateVoiceCoachingCandidate } from '../src/services/voice/voiceRules';
import { VoiceCoachingEngine } from '../src/services/voice/voiceCoachingEngine';
import {
  FrameAnalysisResult,
  ExerciseRuleConfig,
  TrackingQuality,
  MovementPhase,
} from '../src/services/analysis/types';
import { VisionGuidance } from '../src/types/vision';

// Mock Web Speech API environment helper
function createMockSpeechSynthesis() {
  let speaking = false;
  let paused = false;
  const speakMock = vi.fn((utterance: any) => {
    speaking = true;
    if (utterance.onstart) {
      setTimeout(() => {
        utterance.onstart();
      }, 0);
    }
  });

  const cancelMock = vi.fn(() => {
    speaking = false;
  });

  const resumeMock = vi.fn(() => {
    paused = false;
  });

  const getVoicesMock = vi.fn(() => [
    { name: 'Google US English', lang: 'en-US', default: true },
    { name: 'Microsoft David', lang: 'en-US', default: false },
    { name: 'French Voice', lang: 'fr-FR', default: false },
  ]);

  return {
    speechSynthesis: {
      speaking,
      paused,
      speak: speakMock,
      cancel: cancelMock,
      resume: resumeMock,
      getVoices: getVoicesMock,
      onvoiceschanged: null,
    },
    speakMock,
    cancelMock,
  };
}

class MockSpeechSynthesisUtterance {
  public text: string;
  public volume = 1;
  public rate = 1;
  public pitch = 1;
  public lang = 'en-US';
  public voice: any = null;
  public onstart: (() => void) | null = null;
  public onend: (() => void) | null = null;
  public onerror: ((e: any) => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

describe('VoiceCoachService (Web Speech API Integration)', () => {
  let originalSpeechSynthesis: any;
  let originalUtterance: any;
  let mockSynth: ReturnType<typeof createMockSpeechSynthesis>;

  beforeEach(() => {
    originalSpeechSynthesis = (globalThis as any).speechSynthesis;
    originalUtterance = (globalThis as any).SpeechSynthesisUtterance;

    mockSynth = createMockSpeechSynthesis();
    (globalThis as any).speechSynthesis = mockSynth.speechSynthesis;
    (globalThis as any).SpeechSynthesisUtterance = MockSpeechSynthesisUtterance;
    if (typeof window !== 'undefined') {
      (window as any).speechSynthesis = mockSynth.speechSynthesis;
      (window as any).SpeechSynthesisUtterance = MockSpeechSynthesisUtterance;
    }
  });

  afterEach(() => {
    (globalThis as any).speechSynthesis = originalSpeechSynthesis;
    (globalThis as any).SpeechSynthesisUtterance = originalUtterance;
    if (typeof window !== 'undefined') {
      (window as any).speechSynthesis = originalSpeechSynthesis;
      (window as any).SpeechSynthesisUtterance = originalUtterance;
    }
  });

  it('detects browser Web Speech API support correctly', () => {
    const service = new VoiceCoachService();
    expect(service.isSupported()).toBe(true);
  });

  it('gracefully handles unsupported browsers where speechSynthesis is missing', () => {
    (globalThis as any).speechSynthesis = undefined;
    if (typeof window !== 'undefined') {
      (window as any).speechSynthesis = undefined;
    }
    const service = new VoiceCoachService();
    expect(service.isSupported()).toBe(false);

    // Speak should safely return false without crashing
    const spoke = service.speak('Testing speech fallback');
    expect(spoke).toBe(false);

    // Cancel should safely no-op
    expect(() => service.cancel()).not.toThrow();
  });

  it('speaks text and applies configurable volume, pitch, and rate', () => {
    const service = new VoiceCoachService({
      volume: 0.8,
      rate: 1.2,
      pitch: 0.9,
    });

    const result = service.speak('Straighten your knee slowly.');
    expect(result).toBe(true);
    expect(mockSynth.speakMock).toHaveBeenCalledTimes(1);

    const callArg = mockSynth.speakMock.mock.calls[0][0];
    expect(callArg.text).toBe('Straighten your knee slowly.');
    expect(callArg.volume).toBeCloseTo(0.8);
    expect(callArg.rate).toBeCloseTo(1.2);
    expect(callArg.pitch).toBeCloseTo(0.9);
  });

  it('cancels speech immediately when user disables voice or stops session', () => {
    const service = new VoiceCoachService({ enabled: true });
    service.speak('Raise your arm smoothly.');

    // Disabling voice cancels queued speech
    service.updateSettings({ enabled: false });
    expect(mockSynth.cancelMock).toHaveBeenCalled();

    // Does not speak when disabled
    const spoke = service.speak('This should be muted.');
    expect(spoke).toBe(false);
  });

  it('handles Test Voice button with priority', () => {
    const service = new VoiceCoachService();
    service.testVoice();
    expect(mockSynth.speakMock).toHaveBeenCalled();
    const callArg = mockSynth.speakMock.mock.calls[0][0];
    expect(callArg.text).toContain('Flexaura voice guidance is ready');
  });

  it('supports voice language configuration and custom voice profile selection', () => {
    const service = new VoiceCoachService({
      language: 'en-US',
      voiceUri: 'Microsoft David',
    });

    const voices = service.getAvailableVoices();
    expect(voices.length).toBeGreaterThan(0);

    const languages = service.getAvailableLanguages();
    expect(languages.some((l) => l.code === 'en-US')).toBe(true);

    service.speak('Testing voice profile');
    const callArg = mockSynth.speakMock.mock.calls[0][0];
    expect(callArg.lang).toBe('en-US');
    expect(callArg.voice?.name).toBe('Microsoft David');
  });
});

describe('Exercise-Specific Coaching Rules & Telemetry', () => {
  const dummyConfig: ExerciseRuleConfig = {
    exerciseId: 'shoulder-abduction',
    exerciseName: 'Shoulder Abduction',
    baselineAngle: 15,
    targetInflectionAngle: 90,
    angleTolerance: 10,
    minRomThreshold: 35,
    targetHoldDurationSec: 1.0,
    minRepDurationSec: 1.5,
    minEccentricDurationSec: 1.0,
    maxRomAllowance: 180,
  };

  const createDummyResult = (
    exerciseId: string,
    phase: MovementPhase,
    angle: number | null,
    quality: TrackingQuality,
    deviations: any[] = []
  ): FrameAnalysisResult => ({
    exerciseId,
    timestampMs: 1000,
    currentAngle: angle,
    rawAngle: angle,
    phase,
    phaseProgress: 0.5,
    repCount: 0,
    holdElapsedSec: 0,
    isStartingPositionConfirmed: true,
    trackingQuality: quality,
    feedback: {
      category: 'FORM',
      cue: 'Test feedback',
      explanation: 'Test explanation',
      severity: 'info',
      timestampMs: 1000,
    },
    activeDeviations: deviations,
    completedReps: [],
    trackedSide: 'Left',
  });

  it('suppresses movement coaching when tracking confidence is UNRELIABLE', () => {
    const frame = createDummyResult('shoulder-abduction', 'CONCENTRIC', 45, 'UNRELIABLE');
    const event = evaluateVoiceCoachingCandidate(frame, null, dummyConfig);

    expect(event).not.toBeNull();
    expect(event?.errorCategory).toBe('TRACKING');
    expect(event?.suggestedInstruction).toBe(
      'I cannot see your movement clearly. Please adjust your position.'
    );
  });

  it('generates camera view cues when subject is missing or standing too close', () => {
    const frame = createDummyResult('shoulder-abduction', 'IDLE', null, 'UNRELIABLE');

    // No person detected
    const noPersonGuidance: VisionGuidance = {
      code: 'NO_PERSON',
      title: 'No Person',
      message: 'Position yourself in front of camera.',
      severity: 'alert',
    };
    const event1 = evaluateVoiceCoachingCandidate(frame, noPersonGuidance, dummyConfig);
    expect(event1?.suggestedInstruction).toBe('Please move into the camera view.');

    // Standing too close
    const stepBackGuidance: VisionGuidance = {
      code: 'STEP_BACK',
      title: 'Too close',
      message: 'Standing too close.',
      severity: 'warning',
    };
    const event2 = evaluateVoiceCoachingCandidate(frame, stepBackGuidance, dummyConfig);
    expect(event2?.suggestedInstruction).toBe('Step back so your body is visible.');
  });

  it('generates specific corrections for Shoulder Abduction deviations', () => {
    // 1. Trunk Lean compensation
    const trunkLeanFrame = createDummyResult('shoulder-abduction', 'CONCENTRIC', 60, 'HIGH', [
      {
        code: 'TRUNK_LEAN',
        label: 'Contralateral Trunk Lean',
        description: 'Torso is tilting sideways away from arm.',
        timestampMs: 1000,
      },
    ]);
    const event1 = evaluateVoiceCoachingCandidate(trunkLeanFrame, null, dummyConfig);
    expect(event1?.suggestedInstruction).toBe('Keep your torso upright and level.');

    // 2. Shoulder Hike compensation
    const shoulderHikeFrame = createDummyResult('shoulder-abduction', 'CONCENTRIC', 50, 'HIGH', [
      {
        code: 'SHOULDER_HIKE',
        label: 'Shoulder Hike',
        description: 'Upper trapezius shrugging upward.',
        timestampMs: 1000,
      },
    ]);
    const event2 = evaluateVoiceCoachingCandidate(shoulderHikeFrame, null, dummyConfig);
    expect(event2?.suggestedInstruction).toBe('Relax your shoulder down away from your ear.');

    // 3. Normal concentric movement pacing
    const normalConcentric = createDummyResult('shoulder-abduction', 'CONCENTRIC', 50, 'HIGH');
    const event3 = evaluateVoiceCoachingCandidate(normalConcentric, null, dummyConfig);
    expect(event3?.suggestedInstruction).toBe('Raise your arm slowly toward shoulder height.');

    // 4. Peak inflection hold
    const holdFrame = createDummyResult('shoulder-abduction', 'INFLECTION_HOLD', 90, 'HIGH');
    const event4 = evaluateVoiceCoachingCandidate(holdFrame, null, dummyConfig);
    expect(event4?.suggestedInstruction).toBe('Hold steady at shoulder height.');
  });

  it('generates specific corrections for Seated Knee Extension', () => {
    const kneeConfig: ExerciseRuleConfig = {
      exerciseId: 'seated-knee-extension',
      exerciseName: 'Seated Knee Extension',
      baselineAngle: 90,
      targetInflectionAngle: 175,
      angleTolerance: 10,
      minRomThreshold: 45,
      targetHoldDurationSec: 2.0,
      minRepDurationSec: 2.0,
      minEccentricDurationSec: 1.2,
      maxRomAllowance: 185,
    };

    // 1. Posterior Slump compensation
    const slumpFrame = createDummyResult('seated-knee-extension', 'CONCENTRIC', 130, 'HIGH', [
      {
        code: 'POSTERIOR_SLUMP',
        label: 'Posterior Slump',
        description: 'Torso is slumping backward.',
        timestampMs: 1000,
      },
    ]);
    const event1 = evaluateVoiceCoachingCandidate(slumpFrame, null, kneeConfig);
    expect(event1?.suggestedInstruction).toBe('Sit tall. Avoid slumping backward.');

    // 2. Concentric extension pacing
    const concentricFrame = createDummyResult('seated-knee-extension', 'CONCENTRIC', 130, 'HIGH');
    const event2 = evaluateVoiceCoachingCandidate(concentricFrame, null, kneeConfig);
    expect(event2?.suggestedInstruction).toBe(
      'Straighten your knee slowly, then return to the starting position.'
    );

    // 3. Peak hold
    const holdFrame = createDummyResult('seated-knee-extension', 'INFLECTION_HOLD', 175, 'HIGH');
    const event3 = evaluateVoiceCoachingCandidate(holdFrame, null, kneeConfig);
    expect(event3?.suggestedInstruction).toBe('Hold your knee straight and squeeze your thigh.');
  });

  it('generates specific corrections for Sit-to-Stand', () => {
    const sitToStandConfig: ExerciseRuleConfig = {
      exerciseId: 'sit-to-stand',
      exerciseName: 'Sit-to-Stand',
      baselineAngle: 90,
      targetInflectionAngle: 170,
      angleTolerance: 10,
      minRomThreshold: 45,
      targetHoldDurationSec: 1.0,
      minRepDurationSec: 1.8,
      minEccentricDurationSec: 1.2,
      maxRomAllowance: 180,
    };

    // 1. Knee valgus compensation
    const valgusFrame = createDummyResult('sit-to-stand', 'CONCENTRIC', 120, 'HIGH', [
      {
        code: 'KNEE_VALGUS',
        label: 'Knee Valgus',
        description: 'Knees collapsing inward.',
        timestampMs: 1000,
      },
    ]);
    const event1 = evaluateVoiceCoachingCandidate(valgusFrame, null, sitToStandConfig);
    expect(event1?.suggestedInstruction).toBe('Keep your knees tracking over your toes.');

    // 2. Concentric movement
    const concentricFrame = createDummyResult('sit-to-stand', 'CONCENTRIC', 120, 'HIGH');
    const event2 = evaluateVoiceCoachingCandidate(concentricFrame, null, sitToStandConfig);
    expect(event2?.suggestedInstruction).toBe('Move slowly and keep your balance.');
  });

  it('generates specific corrections for Supported Squats (back straight, bend knees more)', () => {
    const squatConfig: ExerciseRuleConfig = {
      exerciseId: 'supported-squats',
      exerciseName: 'Supported Squats',
      baselineAngle: 175,
      targetInflectionAngle: 95,
      angleTolerance: 10,
      minRomThreshold: 45,
      targetHoldDurationSec: 1.0,
      minRepDurationSec: 2.0,
      minEccentricDurationSec: 1.2,
      maxRomAllowance: 180,
    };

    // 1. Excessive forward lean -> "Keep your back straight."
    const leanFrame = createDummyResult('supported-squats', 'ECCENTRIC', 110, 'HIGH', [
      {
        code: 'EXCESSIVE_FORWARD_LEAN',
        label: 'Excessive Forward Lean',
        description: 'Torso is leaning too far forward.',
        timestampMs: 1000,
      },
    ]);
    const event1 = evaluateVoiceCoachingCandidate(leanFrame, null, squatConfig);
    expect(event1?.suggestedInstruction).toBe('Keep your back straight.');

    // 2. Incomplete ROM -> "Bend your knees a little more."
    const romFrame = createDummyResult('supported-squats', 'ECCENTRIC', 140, 'HIGH', [
      {
        code: 'INCOMPLETE_ROM',
        label: 'Incomplete Depth',
        description: 'Knee flexion depth insufficient.',
        timestampMs: 1000,
      },
    ]);
    const event2 = evaluateVoiceCoachingCandidate(romFrame, null, squatConfig);
    expect(event2?.suggestedInstruction).toBe('Bend your knees a little more.');

    // 3. Knee valgus -> "Keep your knees tracking over your toes."
    const valgusFrame = createDummyResult('supported-squats', 'ECCENTRIC', 105, 'HIGH', [
      {
        code: 'KNEE_VALGUS',
        label: 'Knee Valgus',
        description: 'Knees collapsing inward.',
        timestampMs: 1000,
      },
    ]);
    const event3 = evaluateVoiceCoachingCandidate(valgusFrame, null, squatConfig);
    expect(event3?.suggestedInstruction).toBe('Keep your knees tracking over your toes.');
  });

  it('provides positive reinforcement only on valid completed repetitions', () => {
    const frame = createDummyResult('shoulder-abduction', 'REP_COMPLETED', 15, 'HIGH');
    frame.repCount = 1;
    frame.completedReps = [
      {
        repNumber: 1,
        peakAngle: 92,
        targetAngle: 90,
        romAchieved: 77,
        holdDurationSec: 1.0,
        concentricDurationSec: 1.5,
        eccentricDurationSec: 1.5,
        totalDurationSec: 4.0,
        deviationsNoted: [],
        isTargetReached: true,
        timestamp: '10:00:00',
      },
    ];

    const event = evaluateVoiceCoachingCandidate(frame, null, dummyConfig);
    expect(event).not.toBeNull();
    expect(event?.errorCategory).toBe('RECOVERY');
    expect(event?.suggestedInstruction).toContain('Good repetition!');
  });

  it('triggers urgent safety stop event when angle exceeds safe anatomical ceiling', () => {
    const frame = createDummyResult('shoulder-abduction', 'CONCENTRIC', 210, 'HIGH');
    const event = evaluateVoiceCoachingCandidate(frame, null, dummyConfig);

    expect(event).not.toBeNull();
    expect(event?.severity).toBe('safety');
    expect(event?.suggestedInstruction).toBe(
      'Please stop the movement and follow your clinician\'s guidance.'
    );
  });
});

describe('Smart Speech Control (Persistence, Deduplication, Cooldown, Priorities)', () => {
  let mockService: any;
  let engine: VoiceCoachingEngine;

  const dummyConfig: ExerciseRuleConfig = {
    exerciseId: 'shoulder-abduction',
    exerciseName: 'Shoulder Abduction',
    baselineAngle: 15,
    targetInflectionAngle: 90,
    angleTolerance: 10,
    minRomThreshold: 35,
    targetHoldDurationSec: 1.0,
    minRepDurationSec: 1.5,
    minEccentricDurationSec: 1.0,
    maxRomAllowance: 180,
  };

  const createFrame = (
    timestampMs: number,
    deviations: any[] = [],
    phase: MovementPhase = 'CONCENTRIC',
    angle = 60
  ): FrameAnalysisResult => ({
    exerciseId: 'shoulder-abduction',
    timestampMs,
    currentAngle: angle,
    rawAngle: angle,
    phase,
    phaseProgress: 0.5,
    repCount: 0,
    holdElapsedSec: 0,
    isStartingPositionConfirmed: true,
    trackingQuality: 'HIGH',
    feedback: {
      category: 'FORM',
      cue: 'Test',
      explanation: 'Test',
      severity: 'info',
      timestampMs,
    },
    activeDeviations: deviations,
    completedReps: [],
    trackedSide: 'Left',
  });

  beforeEach(() => {
    mockService = {
      isSupported: vi.fn(() => true),
      isSpeaking: vi.fn(() => false),
      speak: vi.fn(() => true),
      cancel: vi.fn(),
      testVoice: vi.fn(),
      getSettings: vi.fn(() => ({})),
      updateSettings: vi.fn(),
      subscribe: vi.fn((cb) => {
        cb(false, null);
        return () => {};
      }),
    };

    engine = new VoiceCoachingEngine(mockService, {
      enabled: true,
      cooldownMs: 4000,
      persistenceMs: 500, // Error must persist for 500ms
    });
    engine.setSessionActive(true);
  });

  it('does not speak on a single-frame jitter artifact until persistence duration is met', () => {
    const trunkLeanDev = [
      {
        code: 'TRUNK_LEAN',
        label: 'Contralateral Trunk Lean',
        description: 'Torso lean',
        timestampMs: 1000,
      },
    ];

    // Frame 1 at t = 1000ms: error initiates
    const f1 = engine.processFrame(createFrame(1000, trunkLeanDev), null, dummyConfig);
    expect(f1).toBeNull();
    expect(mockService.speak).not.toHaveBeenCalled();

    // Frame 2 at t = 1300ms (elapsed 300ms < 500ms): should still not speak
    const f2 = engine.processFrame(createFrame(1300, trunkLeanDev), null, dummyConfig);
    expect(f2).toBeNull();
    expect(mockService.speak).not.toHaveBeenCalled();

    // Frame 3 at t = 1550ms (elapsed 550ms >= 500ms): persistence threshold satisfied!
    const f3 = engine.processFrame(createFrame(1550, trunkLeanDev), null, dummyConfig);
    expect(f3).not.toBeNull();
    expect(f3?.suggestedInstruction).toBe('Keep your torso upright and level.');
    expect(mockService.speak).toHaveBeenCalledWith('Keep your torso upright and level.', {
      priority: false,
      onStart: expect.any(Function),
      onEnd: expect.any(Function),
    });
  });

  it('enforces cooldown period between routine coaching cues', () => {
    const trunkLeanDev = [
      {
        code: 'TRUNK_LEAN',
        label: 'Contralateral Trunk Lean',
        description: 'Torso lean',
        timestampMs: 1000,
      },
    ];

    // Trigger first cue at t = 1600ms
    engine.processFrame(createFrame(1000, trunkLeanDev), null, dummyConfig);
    engine.processFrame(createFrame(1600, trunkLeanDev), null, dummyConfig);
    expect(mockService.speak).toHaveBeenCalledTimes(1);

    // Switch to shoulder hike error at t = 2000ms
    const shoulderHikeDev = [
      {
        code: 'SHOULDER_HIKE',
        label: 'Shoulder Hike',
        description: 'Shoulder hike',
        timestampMs: 2000,
      },
    ];
    engine.processFrame(createFrame(2000, shoulderHikeDev), null, dummyConfig);
    // At t = 2600ms, persistence is met (600ms), but cooldown (4000ms from 1600ms = 5600ms) has NOT elapsed
    const blockedEvent = engine.processFrame(createFrame(2600, shoulderHikeDev), null, dummyConfig);
    expect(blockedEvent).toBeNull();
    expect(mockService.speak).toHaveBeenCalledTimes(1);

    // At t = 5800ms (> 1600ms + 4000ms cooldown = 5600ms), cue should be allowed
    const allowedEvent = engine.processFrame(createFrame(5800, shoulderHikeDev), null, dummyConfig);
    expect(allowedEvent).not.toBeNull();
    expect(mockService.speak).toHaveBeenCalledTimes(2);
  });

  it('deduplicates repeating identical routine cues consecutively', () => {
    const trunkLeanDev = [
      {
        code: 'TRUNK_LEAN',
        label: 'Contralateral Trunk Lean',
        description: 'Torso lean',
        timestampMs: 1000,
      },
    ];

    // Trigger cue 1 at t = 1600ms
    engine.processFrame(createFrame(1000, trunkLeanDev), null, dummyConfig);
    engine.processFrame(createFrame(1600, trunkLeanDev), null, dummyConfig);
    expect(mockService.speak).toHaveBeenCalledTimes(1);

    // After cooldown at t = 6000ms, user still has the SAME trunk lean error
    engine.processFrame(createFrame(6000, trunkLeanDev), null, dummyConfig);
    const repeatEvent = engine.processFrame(createFrame(6600, trunkLeanDev), null, dummyConfig);

    // Deduplication should suppress repeating the identical phrase consecutively
    expect(repeatEvent).toBeNull();
    expect(mockService.speak).toHaveBeenCalledTimes(1);
  });

  it('prioritizes safety stop cues immediately, interrupting routine speech and bypassing cooldown', () => {
    const trunkLeanDev = [
      {
        code: 'TRUNK_LEAN',
        label: 'Contralateral Trunk Lean',
        description: 'Torso lean',
        timestampMs: 1000,
      },
    ];

    // Routine cue at t = 1600ms
    engine.processFrame(createFrame(1000, trunkLeanDev), null, dummyConfig);
    engine.processFrame(createFrame(1600, trunkLeanDev), null, dummyConfig);
    expect(mockService.speak).toHaveBeenCalledTimes(1);

    // At t = 2000ms (strictly within cooldown), an extreme unsafe joint angle occurs
    const safetyFrame = createFrame(2000, [], 'CONCENTRIC', 210); // > 180 + 15
    const safetyEvent = engine.processFrame(safetyFrame, null, dummyConfig);

    // Safety event must trigger immediately with priority: true
    expect(safetyEvent).not.toBeNull();
    expect(safetyEvent?.severity).toBe('safety');
    expect(mockService.speak).toHaveBeenCalledTimes(2);
    expect(mockService.speak).toHaveBeenLastCalledWith(
      'Please stop the movement and follow your clinician\'s guidance.',
      expect.objectContaining({ priority: true })
    );
  });

  it('cancels speech and resets candidates when session pauses or stops', () => {
    const trunkLeanDev = [
      {
        code: 'TRUNK_LEAN',
        label: 'Contralateral Trunk Lean',
        description: 'Torso lean',
        timestampMs: 1000,
      },
    ];

    engine.processFrame(createFrame(1000, trunkLeanDev), null, dummyConfig);

    // Pause session
    engine.setSessionActive(false);
    expect(mockService.cancel).toHaveBeenCalled();

    // While session is inactive, frame processing returns null
    const result = engine.processFrame(createFrame(1600, trunkLeanDev), null, dummyConfig);
    expect(result).toBeNull();
  });
});
