import React, { useState } from 'react';
import {
  RotateCcw,
  CheckCircle2,
  Save
} from 'lucide-react';
import { AppSettings } from '../types/settings';
import { storageService } from '../services/storageService';
import { voiceCoachingEngine } from '../services/voice/voiceCoachingEngine';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(storageService.getSettings());
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  const handleSave = () => {
    storageService.saveSettings(settings);
    voiceCoachingEngine.updateSettings({
      enabled: settings.voiceCoachEnabled,
      volume: settings.voiceCoachVolume,
      rate: settings.voiceCoachRate,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleReset = () => {
    if (window.confirm('Reset all settings to default values?')) {
      const def = storageService.resetSettings();
      setSettings(def);
      voiceCoachingEngine.updateSettings({
        enabled: def.voiceCoachEnabled,
        volume: def.voiceCoachVolume,
        rate: def.voiceCoachRate,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {saveSuccess && (
        <div className="p-3.5 rounded bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Preferences successfully persisted to Local Storage.</span>
          </div>
          <button onClick={() => setSaveSuccess(false)} className="underline text-[11px]">
            Dismiss
          </button>
        </div>
      )}

      {/* Biomechanical Angle & Strictness */}
      <Card
        title="Biomechanical Tolerances & Strictness"
        subtitle="Defines angular precision and range of motion sensitivity"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-300 font-semibold block mb-1">
                Form Strictness Level
              </label>
              <select
                value={settings.formStrictness}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    formStrictness: e.target.value as any,
                    strictnessToleranceDegrees:
                      e.target.value === 'STRICT' ? 5 : e.target.value === 'STANDARD' ? 10 : 15,
                  })
                }
                className="w-full bg-navy-950 border border-navy-750 rounded-md p-2 text-white focus:outline-none focus:border-teal-500 font-medium"
              >
                <option value="STRICT">Strict (±5° margin of error)</option>
                <option value="STANDARD">Standard (±10° margin of error)</option>
                <option value="LENIENT">Lenient (±15° margin of error)</option>
              </select>
              <p className="text-slate-400 text-[11px] mt-1">
                Higher strictness requires precise joint alignment to register valid reps.
              </p>
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">
                Measurement Angular Unit
              </label>
              <select
                value={settings.angleUnit}
                onChange={(e) =>
                  setSettings({ ...settings, angleUnit: e.target.value as any })
                }
                className="w-full bg-navy-950 border border-navy-750 rounded-md p-2 text-white focus:outline-none focus:border-teal-500 font-medium"
              >
                <option value="DEGREES">Degrees (°)</option>
                <option value="RADIANS">Radians (rad)</option>
              </select>
              <p className="text-slate-400 text-[11px] mt-1">
                Controls the clinical angle readout across HUD gauges and charts.
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Auditory Feedback */}
      <Card
        title="Auditory Guidance & Alerts"
        subtitle="Procedural sound cues and real-time voice coaching during exercise execution"
      >
        <div className="space-y-3 text-xs">
          {/* Intelligent Voice Coaching Master Toggle */}
          <label className="flex items-center justify-between p-3 rounded bg-navy-950/60 border border-navy-800 cursor-pointer">
            <div>
              <span className="font-semibold text-white block">Intelligent Real-Time Voice Guidance</span>
              <span className="text-slate-400 text-[11px]">
                Speaks concise, actionable verbal corrections and pacing cues during exercise tracking.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.voiceCoachEnabled}
              onChange={(e) =>
                setSettings({ ...settings, voiceCoachEnabled: e.target.checked })
              }
              className="w-4 h-4 rounded text-teal-600 bg-navy-900 border-navy-700 focus:ring-teal-500"
            />
          </label>

          {/* Voice Volume & Rate Sliders when enabled */}
          {settings.voiceCoachEnabled && (
            <div className="p-3 rounded bg-navy-950/40 border border-navy-850 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-semibold">Speech Volume</span>
                    <span className="font-mono text-teal-400">{Math.round(settings.voiceCoachVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={settings.voiceCoachVolume}
                    onChange={(e) =>
                      setSettings({ ...settings, voiceCoachVolume: parseFloat(e.target.value) })
                    }
                    className="w-full accent-teal-500 h-1 bg-navy-850 rounded cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-semibold">Speaking Pace</span>
                    <span className="font-mono text-teal-400">{settings.voiceCoachRate.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.7"
                    max="1.5"
                    step="0.1"
                    value={settings.voiceCoachRate}
                    onChange={(e) =>
                      setSettings({ ...settings, voiceCoachRate: parseFloat(e.target.value) })
                    }
                    className="w-full accent-teal-500 h-1 bg-navy-850 rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          <label className="flex items-center justify-between p-3 rounded bg-navy-950/60 border border-navy-800 cursor-pointer">
            <div>
              <span className="font-semibold text-white block">Repetition Completion Ding</span>
              <span className="text-slate-400 text-[11px]">
                Plays a clean chime tone when full target range of motion is achieved.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.audioRepDing}
              onChange={(e) =>
                setSettings({ ...settings, audioRepDing: e.target.checked })
              }
              className="w-4 h-4 rounded text-teal-600 bg-navy-900 border-navy-700 focus:ring-teal-500"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded bg-navy-950/60 border border-navy-800 cursor-pointer">
            <div>
              <span className="font-semibold text-white block">Compensatory Deviation Warning Buzz</span>
              <span className="text-slate-400 text-[11px]">
                Plays a low alert tone when compensatory limb motion or posture fault is detected.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.audioViolationBuzz}
              onChange={(e) =>
                setSettings({ ...settings, audioViolationBuzz: e.target.checked })
              }
              className="w-4 h-4 rounded text-teal-600 bg-navy-900 border-navy-700 focus:ring-teal-500"
            />
          </label>
        </div>
      </Card>

      {/* Optical Vision Preferences */}
      <Card
        title="Vision Viewport & Camera Configuration"
        subtitle="WebRTC camera stream resolution and canvas overlay behavior"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-300 font-semibold block mb-1">
                Target Capture Resolution
              </label>
              <select
                value={settings.cameraResolution}
                onChange={(e) =>
                  setSettings({ ...settings, cameraResolution: e.target.value as any })
                }
                className="w-full bg-navy-950 border border-navy-750 rounded-md p-2 text-white focus:outline-none focus:border-teal-500 font-medium"
              >
                <option value="720p">720p HD (Balanced performance)</option>
                <option value="1080p">1080p Full HD (High visual detail)</option>
                <option value="480p">480p Standard (Low-power devices)</option>
              </select>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.mirrorCameraFeed}
                  onChange={(e) =>
                    setSettings({ ...settings, mirrorCameraFeed: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-teal-600 bg-navy-900 border-navy-700"
                />
                <span className="text-slate-200">Mirror Camera Viewport (Selfie Mode)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showSkeletonOverlay}
                  onChange={(e) =>
                    setSettings({ ...settings, showSkeletonOverlay: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-teal-600 bg-navy-900 border-navy-700"
                />
                <span className="text-slate-200">Render 33-Landmark Pose Skeleton Overlay</span>
              </label>
            </div>
          </div>
        </div>
      </Card>

      {/* Save / Reset Actions */}
      <div className="flex items-center justify-between pt-2">
        <Button
          variant="outline"
          size="md"
          onClick={handleReset}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
        >
          Reset to Defaults
        </Button>

        <Button
          variant="primary"
          size="md"
          onClick={handleSave}
          leftIcon={<Save className="w-3.5 h-3.5" />}
        >
          Save All Preferences
        </Button>
      </div>
    </div>
  );
};
