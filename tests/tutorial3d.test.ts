import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  CORE_TUTORIAL_DEFINITIONS,
  getExerciseTutorialDefinition,
  BASE_STANDING_POSE,
  BASE_SEATED_POSE,
} from '../src/services/tutorial3d/exerciseAnimationData';
import { TutorialAnimationPlayer } from '../src/services/tutorial3d/animationPlayer';
import { TutorialVoiceCoordinator } from '../src/services/tutorial3d/tutorialVoiceCoordinator';
import { voiceCoachService } from '../src/services/voice/voiceCoachService';

describe('3D Exercise Tutorial Definitions & Registry', () => {
  const requiredCoreExercises = [
    'shoulder-abduction',
    'shoulder-flexion',
    'elbow-flexion-extension',
    'seated-knee-extension',
    'straight-leg-raise',
    'standing-hip-abduction',
    'sit-to-stand',
    'supported-heel-raise',
    'seated-marching',
    'ankle-dorsi-plantarflexion',
  ];

  it('contains validated 3D animation definitions for all 10 core exercises', () => {
    requiredCoreExercises.forEach((id) => {
      const def = CORE_TUTORIAL_DEFINITIONS[id];
      expect(def, `Missing definition for core exercise ${id}`).toBeDefined();
      expect(def.isAnimationSupported).toBe(true);
      expect(def.phases.length).toBeGreaterThanOrEqual(4);
      expect(def.instructions.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('correctly configures seated exercises with chair support', () => {
    const seatedIds = ['seated-knee-extension', 'sit-to-stand', 'seated-marching', 'ankle-dorsi-plantarflexion'];
    seatedIds.forEach((id) => {
      const def = getExerciseTutorialDefinition(id);
      expect(def.posture).toBe('SEATED');
      expect(def.hasChairSupport).toBe(true);
    });
  });

  it('correctly configures standing exercises without chair support', () => {
    const standingIds = [
      'shoulder-abduction',
      'shoulder-flexion',
      'elbow-flexion-extension',
      'straight-leg-raise',
      'standing-hip-abduction',
      'supported-heel-raise',
    ];
    standingIds.forEach((id) => {
      const def = getExerciseTutorialDefinition(id);
      expect(def.posture).toBe('STANDING');
      expect(def.hasChairSupport).toBe(false);
    });
  });

  it('gracefully handles exercises without validated 3D animations as instructions-only fallback', () => {
    const def = getExerciseTutorialDefinition('unsupported-custom-exercise');
    expect(def.isAnimationSupported).toBe(false);
    expect(def.unsupportedReason).toBeDefined();
    expect(def.phases.length).toBeGreaterThan(0);
  });
});

describe('TutorialAnimationPlayer (Kinematic Phase State Machine)', () => {
  let player: TutorialAnimationPlayer;

  beforeEach(() => {
    const def = getExerciseTutorialDefinition('shoulder-abduction');
    player = new TutorialAnimationPlayer(def);
  });

  it('initializes with active playing state at phase 0', () => {
    const state = player.getState();
    expect(state.isPlaying).toBe(true);
    expect(state.playbackSpeed).toBe(1.0);
    expect(state.currentPhaseIndex).toBe(0);
    expect(state.currentPhaseProgress).toBe(0);
    expect(state.completedCycles).toBe(0);
  });

  it('toggles play/pause and restarts correctly', () => {
    player.pause();
    expect(player.getState().isPlaying).toBe(false);

    player.play();
    expect(player.getState().isPlaying).toBe(true);

    player.togglePlay();
    expect(player.getState().isPlaying).toBe(false);

    // Advance timeline while paused (should not advance)
    player.update(2.0);
    expect(player.getState().elapsedTotalSec).toBe(0);

    // Play and advance
    player.play();
    player.update(1.0);
    expect(player.getState().elapsedTotalSec).toBeCloseTo(1.0);

    // Restart resets elapsed time and phase index
    player.restart();
    expect(player.getState().currentPhaseIndex).toBe(0);
    expect(player.getState().elapsedTotalSec).toBe(0);
    expect(player.getState().isPlaying).toBe(true);
  });

  it('applies speed multipliers to advance time appropriately', () => {
    player.setSpeed(1.5);
    expect(player.getSpeed()).toBe(1.5);

    player.update(1.0); // 1.0 real second at 1.5x speed = 1.5 animation seconds
    expect(player.getState().elapsedTotalSec).toBeCloseTo(1.5);

    player.setSpeed(0.5);
    player.update(1.0); // +0.5 animation seconds = 2.0 total
    expect(player.getState().elapsedTotalSec).toBeCloseTo(2.0);
  });

  it('advances through movement phases and loops cycles', () => {
    const cycleDuration = player.getCycleDurationSec();
    expect(cycleDuration).toBeGreaterThan(0);

    // Fast-forward through a complete cycle plus a bit
    player.update(cycleDuration + 0.1);

    const state = player.getState();
    expect(state.completedCycles).toBe(1);
    expect(state.currentPhaseIndex).toBe(0);
  });

  it('smoothly interpolates joint angles between phase keyframes', () => {
    const def = getExerciseTutorialDefinition('shoulder-abduction');
    player.setDefinition(def);

    // Starting check phase target is leftShoulderAbduction = 15°
    // Concentric phase target is leftShoulderAbduction = 90°
    const phase0Duration = def.phases[0].durationSec;

    // Advance past phase 0 into concentric phase
    player.update(phase0Duration);
    expect(player.getState().currentPhaseIndex).toBe(1);

    // Advance halfway through concentric phase
    const phase1Duration = def.phases[1].durationSec;
    const midPose = player.update(phase1Duration * 0.5);

    // Midpoint between 15° and 90° is approximately 52.5°
    expect(midPose.leftShoulderAbduction).toBeGreaterThan(25);
    expect(midPose.leftShoulderAbduction).toBeLessThan(85);
  });

  it('notifies subscribers on phase changes', () => {
    const phaseListener = vi.fn();
    player.subscribePhase(phaseListener);

    const phase0Duration = player.getDefinition().phases[0].durationSec;
    player.update(phase0Duration + 0.05);

    expect(phaseListener).toHaveBeenCalled();
    const [phaseIndex, phaseObj] = phaseListener.mock.calls[0];
    expect(phaseIndex).toBe(1);
    expect(phaseObj.phase).toBe('CONCENTRIC');
  });
});

describe('TutorialVoiceCoordinator', () => {
  let coordinator: TutorialVoiceCoordinator;

  beforeEach(() => {
    coordinator = new TutorialVoiceCoordinator();
  });

  it('is disabled by default and supports toggle', () => {
    expect(coordinator.isEnabled()).toBe(false);

    coordinator.setEnabled(true);
    expect(coordinator.isEnabled()).toBe(true);

    coordinator.toggleEnabled();
    expect(coordinator.isEnabled()).toBe(false);
  });

  it('narrates tutorial phase cues when enabled and avoids repetition in same phase', () => {
    coordinator.setEnabled(true);
    const speakSpy = vi.spyOn(voiceCoachService, 'speak').mockReturnValue(true);
    vi.spyOn(voiceCoachService, 'isSupported').mockReturnValue(true);
    vi.spyOn(voiceCoachService, 'isSpeaking').mockReturnValue(false);

    const phase = {
      phase: 'CONCENTRIC' as const,
      label: 'Active Movement',
      durationSec: 2.0,
      instructionText: 'Elevate arm slowly.',
      narrationCue: 'Raise your arm slowly toward shoulder height.',
      targetPose: {},
    };

    coordinator.onPhaseChange(1, phase);
    expect(speakSpy).toHaveBeenCalledWith('Raise your arm slowly toward shoulder height.', expect.any(Object));

    // Calling again on the same phase does not duplicate speech
    coordinator.onPhaseChange(1, phase);
    expect(speakSpy).toHaveBeenCalledTimes(1);

    speakSpy.mockRestore();
  });

  it('does not speak when disabled', () => {
    coordinator.setEnabled(false);
    const speakSpy = vi.spyOn(voiceCoachService, 'speak');

    const phase = {
      phase: 'CONCENTRIC' as const,
      label: 'Active Movement',
      durationSec: 2.0,
      instructionText: 'Elevate arm slowly.',
      narrationCue: 'Raise your arm slowly.',
      targetPose: {},
    };

    coordinator.onPhaseChange(1, phase);
    expect(speakSpy).not.toHaveBeenCalled();
    speakSpy.mockRestore();
  });
});
