import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Mic,
  Activity,
  AlertCircle,
  Sliders,
  Sparkles,
  Info,
  Clock,
} from 'lucide-react';
import { VoiceCoachEvent, VoiceCoachSettings } from '../../types/voice';
import { voiceCoachingEngine } from '../../services/voice/voiceCoachingEngine';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { TrackingQuality } from '../../services/analysis/types';

export interface VoiceCoachPanelProps {
  trackingQuality?: TrackingQuality;
  isSessionActive?: boolean;
}

export const VoiceCoachPanel: React.FC<VoiceCoachPanelProps> = ({
  trackingQuality = 'UNRELIABLE',
  isSessionActive = false,
}) => {
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [settings, setSettings] = useState<VoiceCoachSettings>(() =>
    voiceCoachingEngine.getSettings()
  );
  const [currentEvent, setCurrentEvent] = useState<VoiceCoachEvent | null>(() =>
    voiceCoachingEngine.getCurrentEvent()
  );
  const [history, setHistory] = useState<VoiceCoachEvent[]>(() =>
    voiceCoachingEngine.getHistory()
  );
  const [showSettingsDrawer, setShowSettingsDrawer] = useState<boolean>(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [availableLanguages, setAvailableLanguages] = useState<{ code: string; label: string }[]>([]);

  useEffect(() => {
    setIsSupported(voiceCoachingEngine.isSupported());
    setAvailableVoices(voiceCoachingEngine.getAvailableVoices());
    setAvailableLanguages(voiceCoachingEngine.getAvailableLanguages());

    const unsubscribe = voiceCoachingEngine.subscribe((event, hist, speaking) => {
      setCurrentEvent(event);
      setHistory(hist);
      setIsSpeaking(speaking);

      const voices = voiceCoachingEngine.getAvailableVoices();
      if (voices.length > 0) {
        setAvailableVoices(voices);
        setAvailableLanguages(voiceCoachingEngine.getAvailableLanguages());
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleToggleEnabled = () => {
    const updated = !settings.enabled;
    const newSettings = { ...settings, enabled: updated };
    setSettings(newSettings);
    voiceCoachingEngine.updateSettings({ enabled: updated });
  };

  const handleVolumeChange = (volume: number) => {
    const newSettings = { ...settings, volume };
    setSettings(newSettings);
    voiceCoachingEngine.updateSettings({ volume });
  };

  const handleRateChange = (rate: number) => {
    const newSettings = { ...settings, rate };
    setSettings(newSettings);
    voiceCoachingEngine.updateSettings({ rate });
  };

  const handleLanguageChange = (language: string) => {
    const newSettings = { ...settings, language };
    setSettings(newSettings);
    voiceCoachingEngine.updateSettings({ language });
  };

  const handleVoiceChange = (voiceUri: string) => {
    const newSettings = { ...settings, voiceUri };
    setSettings(newSettings);
    voiceCoachingEngine.updateSettings({ voiceUri });
  };

  const handleTestVoice = () => {
    voiceCoachingEngine.testVoice();
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'safety':
        return <Badge variant="danger">Safety Alert</Badge>;
      case 'warning':
        return <Badge variant="warning">Form Correction</Badge>;
      case 'guidance':
        return <Badge variant="info">Pacing Cue</Badge>;
      case 'info':
      default:
        return <Badge variant="success">Positive Feedback</Badge>;
    }
  };

  const getTrackingStatusBadge = () => {
    switch (trackingQuality) {
      case 'HIGH':
        return <Badge variant="success">Optical Lock (High)</Badge>;
      case 'MODERATE':
        return <Badge variant="neutral">Tracking (Moderate)</Badge>;
      case 'POOR':
        return <Badge variant="warning">Low Confidence</Badge>;
      case 'UNRELIABLE':
      default:
        return <Badge variant="danger">Low Tracking Confidence</Badge>;
    }
  };

  return (
    <Card
      title="Intelligent Voice Coach"
      badge={
        isSpeaking ? (
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-teal-500/20 border border-teal-500/40 text-teal-300 text-[10px] font-mono animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
            <span>Speaking Now</span>
          </div>
        ) : settings.enabled ? (
          <Badge variant="success">Guidance Active</Badge>
        ) : (
          <Badge variant="neutral">Muted</Badge>
        )
      }
      action={
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSettingsDrawer(!showSettingsDrawer)}
            className="text-xs p-1.5 h-auto text-slate-400 hover:text-white"
            title="Voice Coach Settings"
          >
            <Sliders className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant={settings.enabled ? 'outline' : 'secondary'}
            size="sm"
            onClick={handleToggleEnabled}
            className={`text-xs py-1 px-2.5 h-auto ${
              settings.enabled ? 'text-teal-400 border-teal-500/50' : 'text-slate-400'
            }`}
            leftIcon={
              settings.enabled ? (
                <Volume2 className="w-3 h-3 text-teal-400" />
              ) : (
                <VolumeX className="w-3 h-3 text-slate-500" />
              )
            }
          >
            {settings.enabled ? 'Voice On' : 'Muted'}
          </Button>
        </div>
      }
    >
      <div className="space-y-3.5">
        {/* Unsupported Browser Fallback Notice */}
        {!isSupported && (
          <div className="p-3 rounded-lg bg-amber-950/60 border border-amber-800 text-amber-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold block">Browser Speech Synthesis Unavailable</span>
              <p className="text-[11px] text-amber-300/80 leading-relaxed">
                Your browser does not support the Web Speech API. Real-time text cues will remain
                displayed below for visual accessibility.
              </p>
            </div>
          </div>
        )}

        {/* Real-time Tracking & Confidence Readout */}
        <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-navy-950/70 border border-navy-800">
          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-300 text-[11px]">Camera Tracking Status:</span>
          </div>
          {getTrackingStatusBadge()}
        </div>

        {/* Low Confidence Guidance Warning */}
        {trackingQuality === 'UNRELIABLE' && isSessionActive && (
          <div className="p-2.5 rounded bg-rose-950/40 border border-rose-800/60 text-rose-300 text-[11px] flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>
              Low tracking confidence. Corrective coaching voice paused until pose is clearly visible.
            </span>
          </div>
        )}

        {/* Active Verbal Feedback Display Banner */}
        <div
          className={`p-3.5 rounded-lg border transition-all ${
            isSpeaking
              ? 'bg-teal-950/40 border-teal-500/80 shadow-[0_0_15px_rgba(20,184,166,0.15)]'
              : currentEvent?.severity === 'safety'
              ? 'bg-rose-950/50 border-rose-800 text-rose-200'
              : currentEvent?.severity === 'warning'
              ? 'bg-amber-950/40 border-amber-800/80 text-amber-200'
              : 'bg-navy-950 border-navy-800 text-slate-200'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                isSpeaking
                  ? 'bg-teal-500/20 text-teal-400 ring-2 ring-teal-500/50 animate-pulse'
                  : 'bg-navy-900 text-slate-400'
              }`}
            >
              {isSpeaking ? (
                <Mic className="w-4 h-4 text-teal-400 animate-bounce" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </div>

            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                  Spoken Guidance Cue
                </span>
                {currentEvent && getSeverityBadge(currentEvent.severity)}
              </div>

              <p className="text-sm font-semibold text-white tracking-tight leading-snug">
                {currentEvent?.suggestedInstruction ||
                  (isSessionActive
                    ? 'Listening to movement... Follow your exercise pace.'
                    : 'Start a session to activate real-time voice coaching.')}
              </p>

              {currentEvent?.displayExplanation && (
                <p className="text-[11px] text-slate-400 leading-relaxed pt-0.5">
                  {currentEvent.displayExplanation}
                </p>
              )}

              {currentEvent?.measuredAngle !== null && currentEvent?.measuredAngle !== undefined && (
                <div className="flex items-center gap-3 pt-1 text-[10px] font-mono text-slate-400">
                  <span>
                    Angle: <strong className="text-teal-300">{currentEvent.measuredAngle}°</strong>
                  </span>
                  <span>Target Range: {currentEvent.expectedRange}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Collapsible Audio & Speed Settings Drawer */}
        {showSettingsDrawer && (
          <div className="p-3.5 rounded-lg bg-navy-950 border border-navy-800 space-y-3 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-navy-850 pb-2">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-teal-400" />
                Voice Parameters
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleTestVoice}
                className="text-[11px] py-0.5 px-2 h-auto"
                leftIcon={<Sparkles className="w-3 h-3 text-teal-400" />}
              >
                Test Voice
              </Button>
            </div>

            {/* Language Selection */}
            {availableLanguages.length > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Voice Language</span>
                  <span className="font-mono text-teal-400">{settings.language}</span>
                </div>
                <select
                  value={settings.language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="w-full bg-navy-900 border border-navy-800 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                >
                  {availableLanguages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Synthesizer Voice Selection */}
            {availableVoices.length > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Voice Profile</span>
                  <span className="font-mono text-slate-400 text-[10px]">
                    {availableVoices.length} available
                  </span>
                </div>
                <select
                  value={settings.voiceUri || ''}
                  onChange={(e) => handleVoiceChange(e.target.value)}
                  className="w-full bg-navy-900 border border-navy-800 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                >
                  <option value="">System Default Voice</option>
                  {availableVoices.map((v) => (
                    <option key={v.voiceURI || v.name} value={v.voiceURI || v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Volume Control */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-300">Volume</span>
                <span className="font-mono text-teal-400">
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-full accent-teal-500 h-1 bg-navy-850 rounded cursor-pointer"
              />
            </div>

            {/* Speaking Rate / Speed Control */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-300">Speaking Pace</span>
                <span className="font-mono text-teal-400">{settings.rate.toFixed(1)}x</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-xs font-mono">
                {[0.8, 1.0, 1.2].map((r) => (
                  <button
                    key={r}
                    onClick={() => handleRateChange(r)}
                    className={`py-1 rounded text-center transition-all ${
                      Math.abs(settings.rate - r) < 0.05
                        ? 'bg-teal-600/30 border border-teal-500 text-white font-semibold'
                        : 'bg-navy-900 border border-navy-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {r.toFixed(1)}x {r === 1.0 ? '(Normal)' : r < 1.0 ? '(Gentle)' : '(Brisk)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Positive Reinforcement Toggle */}
            <label className="flex items-center justify-between text-xs pt-1 cursor-pointer">
              <span className="text-slate-300 text-[11px]">Positive Reinforcement Praise</span>
              <input
                type="checkbox"
                checked={settings.positiveReinforcement}
                onChange={(e) => {
                  const updated = { ...settings, positiveReinforcement: e.target.checked };
                  setSettings(updated);
                  voiceCoachingEngine.updateSettings({ positiveReinforcement: e.target.checked });
                }}
                className="w-3.5 h-3.5 rounded text-teal-600 bg-navy-900 border-navy-700 focus:ring-teal-500"
              />
            </label>
          </div>
        )}

        {/* Quick Action Test Voice Button (When settings closed) */}
        {!showSettingsDrawer && (
          <div className="flex items-center justify-between pt-0.5">
            <span className="text-[11px] text-slate-400">Verify audio output:</span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleTestVoice}
              className="text-xs py-1 px-3 h-auto"
              leftIcon={<Sparkles className="w-3 h-3 text-teal-400" />}
            >
              Test Voice
            </Button>
          </div>
        )}

        {/* Session Coaching History */}
        {history.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-navy-850">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1 font-semibold text-slate-300">
                <Clock className="w-3 h-3" />
                Session Coaching Log
              </span>
              <span>{history.length} events</span>
            </div>

            <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
              {history.map((ev) => (
                <div
                  key={ev.id}
                  className="p-2 rounded bg-navy-950/80 border border-navy-800 text-[11px] flex items-center justify-between gap-2"
                >
                  <div className="truncate flex-1">
                    <span className="text-slate-200 font-medium truncate block">
                      &ldquo;{ev.suggestedInstruction}&rdquo;
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Phase: {ev.phase} • Category: {ev.errorCategory}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-[10px] text-slate-400 block font-mono">
                      {new Date(ev.timestampMs).toLocaleTimeString([], {
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Clinical Safety & Accessibility Notice */}
        <div className="pt-1 text-[10px] text-slate-500 flex items-center gap-1.5">
          <Info className="w-3 h-3 text-slate-400 shrink-0" />
          <span>
            Voice guidance is an automated biomechanical aid. In case of pain, stop immediately and
            follow clinician advice.
          </span>
        </div>
      </div>
    </Card>
  );
};
