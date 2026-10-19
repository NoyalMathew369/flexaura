import React, { useState, useEffect } from 'react';
import {
  Activity,
  Dumbbell,
  History,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Play,
  ArrowRight,
  PlusCircle,
  Trash2,
  Video
} from 'lucide-react';
import { AppRoute } from '../types/navigation';
import { EXERCISE_DEFINITIONS } from '../data/exerciseDefinitions';
import { storageService } from '../services/storageService';
import { deviceService } from '../services/deviceService';
import { SessionRecord } from '../types/session';
import { StatCard } from '../components/common/StatCard';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';
import { Table, Column } from '../components/common/Table';

export interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [capabilities, setCapabilities] = useState(deviceService.getCapabilities());

  const loadSessions = () => {
    setSessions(storageService.getSessions());
  };

  useEffect(() => {
    loadSessions();
    setCapabilities(deviceService.getCapabilities());
  }, []);

  const totalSessions = sessions.length;
  const totalReps = sessions.reduce((acc, s) => acc + s.completedReps, 0);
  const avgCompliance =
    totalSessions > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.compliancePercentage, 0) / totalSessions)
      : 0;

  // Allows creating an authentic diagnostic benchmark session to test persistence & table rendering
  const handleCreateBenchmarkSession = () => {
    const exercise = EXERCISE_DEFINITIONS[0]; // Bicep Curl
    const benchmark: SessionRecord = {
      id: `diag-${Date.now()}`,
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      startTime: new Date(Date.now() - 180000).toISOString(),
      endTime: new Date().toISOString(),
      durationSeconds: 180,
      targetReps: 10,
      completedReps: 10,
      validReps: 8,
      compliancePercentage: 80,
      averageRomDegrees: 124,
      isDiagnosticTest: true,
      repetitionLogs: [
        { repNumber: 1, quality: 'CLEAN', peakAngleDegrees: 52, durationSeconds: 4.8 },
        { repNumber: 2, quality: 'CLEAN', peakAngleDegrees: 50, durationSeconds: 5.1 },
        { repNumber: 3, quality: 'DEVIATED', peakAngleDegrees: 64, durationSeconds: 4.2, notes: 'Anterior shoulder swing detected' },
        { repNumber: 4, quality: 'CLEAN', peakAngleDegrees: 48, durationSeconds: 5.0 },
        { repNumber: 5, quality: 'CLEAN', peakAngleDegrees: 51, durationSeconds: 5.2 },
        { repNumber: 6, quality: 'CLEAN', peakAngleDegrees: 49, durationSeconds: 5.0 },
        { repNumber: 7, quality: 'DEVIATED', peakAngleDegrees: 62, durationSeconds: 4.5, notes: 'Lumbar extension cheat' },
        { repNumber: 8, quality: 'CLEAN', peakAngleDegrees: 50, durationSeconds: 5.3 },
        { repNumber: 9, quality: 'CLEAN', peakAngleDegrees: 53, durationSeconds: 5.1 },
        { repNumber: 10, quality: 'CLEAN', peakAngleDegrees: 51, durationSeconds: 4.9 },
      ],
    };
    storageService.saveSession(benchmark);
    loadSessions();
  };

  const handleClearSessions = () => {
    if (window.confirm('Clear all stored session logs from local storage?')) {
      storageService.clearSessions();
      loadSessions();
    }
  };

  const sessionColumns: Column<SessionRecord>[] = [
    {
      header: 'Exercise Protocol',
      accessor: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-white">{row.exerciseName}</span>
          {row.isDiagnosticTest && (
            <Badge variant="neutral" size="sm">Benchmark</Badge>
          )}
        </div>
      ),
    },
    {
      header: 'Timestamp',
      accessor: (row) => (
        <span className="text-slate-400 font-mono text-[11px]">
          {new Date(row.startTime).toLocaleDateString()} {new Date(row.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      ),
    },
    {
      header: 'Duration',
      accessor: (row) => (
        <span className="font-mono text-slate-300">
          {Math.round(row.durationSeconds)}s
        </span>
      ),
    },
    {
      header: 'Repetitions',
      accessor: (row) => (
        <span className="font-mono text-slate-200">
          <span className="text-emerald-400 font-semibold">{row.validReps}</span>
          <span className="text-slate-500"> / {row.completedReps}</span>
        </span>
      ),
    },
    {
      header: 'Compliance',
      accessor: (row) => (
        <span
          className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded ${
            row.compliancePercentage >= 80
              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
              : 'bg-amber-950 text-amber-300 border border-amber-800'
          }`}
        >
          {row.compliancePercentage}%
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      headerClassName: 'text-right',
      accessor: () => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onNavigate('history')}
          rightIcon={<ArrowRight className="w-3 h-3" />}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Main Action Hub Header */}
      <div className="p-5 sm:p-6 rounded-lg bg-navy-900 border border-navy-800 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-semibold uppercase text-teal-400 tracking-wider">
              Clinical Motion Platform
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-navy-850 text-slate-400 border border-navy-750">
              Active Station
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            Physiotherapy Movement Assessment
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Execute real-time optical movement tracking, observe joint alignment feedback, and evaluate patient adherence against standardized rehabilitation protocols.
          </p>
        </div>

        {/* Clear Action Triggers */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="primary"
            size="md"
            onClick={() => onNavigate('monitoring')}
            leftIcon={<Play className="w-4 h-4 fill-current" />}
          >
            Start Exercise Session
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={() => onNavigate('exercises')}
            leftIcon={<Dumbbell className="w-4 h-4" />}
          >
            Browse Library ({EXERCISE_DEFINITIONS.length})
          </Button>
        </div>
      </div>

      {/* 2. Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Protocols"
          value={EXERCISE_DEFINITIONS.length}
          unit="exercises"
          subtext="Standardized biomechanical rules"
          icon={<Dumbbell className="w-4 h-4" />}
          trend={{ value: 'Validated', isPositive: true }}
        />
        <StatCard
          label="Logged Sessions"
          value={totalSessions}
          unit="trials"
          subtext={totalSessions === 0 ? 'No sessions logged yet' : `${totalReps} total repetitions recorded`}
          icon={<History className="w-4 h-4" />}
          trend={totalSessions > 0 ? { value: `${totalSessions} stored`, neutral: true } : undefined}
        />
        <StatCard
          label="Form Compliance"
          value={totalSessions > 0 ? `${avgCompliance}%` : '—'}
          subtext={totalSessions > 0 ? 'Average clean rep fidelity' : 'Awaiting trial data'}
          icon={<Activity className="w-4 h-4" />}
          trend={totalSessions > 0 ? { value: avgCompliance >= 75 ? 'Optimal' : 'Needs attention', isPositive: avgCompliance >= 75 } : undefined}
        />
        <StatCard
          label="Sensor Telemetry"
          value="Standby"
          subtext="ESP32 + EMG + MPU6050"
          icon={<Cpu className="w-4 h-4" />}
          trend={{ value: 'Decoupled', neutral: true }}
        />
      </div>

      {/* 3. Monitoring Readiness Section */}
      <Card
        title="Monitoring Station Readiness"
        subtitle="Verification of optical input, browser APIs, and hardware peripherals"
        badge={<Badge variant="info">Client Diagnostics</Badge>}
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate('monitoring')}
            leftIcon={<Video className="w-3.5 h-3.5" />}
          >
            Test Camera Feed
          </Button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* WebRTC Camera */}
          <div className="p-3.5 rounded bg-navy-950/60 border border-navy-800 flex items-start gap-3">
            <div
              className={`p-1.5 rounded shrink-0 ${
                capabilities.hasGetUserMedia
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'bg-rose-950 text-rose-400 border border-rose-800'
              }`}
            >
              {capabilities.hasGetUserMedia ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertTriangle className="w-4 h-4" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-white">WebRTC Camera</span>
                <span
                  className={`text-[9px] font-mono px-1 py-0.2 rounded ${
                    capabilities.hasGetUserMedia
                      ? 'bg-emerald-950 text-emerald-400'
                      : 'bg-rose-950 text-rose-400'
                  }`}
                >
                  {capabilities.hasGetUserMedia ? 'AVAILABLE' : 'BLOCKED'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Optical sensor input for joint tracking and posture assessment.
              </p>
            </div>
          </div>

          {/* Web Serial */}
          <div className="p-3.5 rounded bg-navy-950/60 border border-navy-800 flex items-start gap-3">
            <div
              className={`p-1.5 rounded shrink-0 ${
                capabilities.hasWebSerial
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'bg-amber-950 text-amber-400 border border-amber-800'
              }`}
            >
              {capabilities.hasWebSerial ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertTriangle className="w-4 h-4" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-white">Web Serial (USB)</span>
                <span
                  className={`text-[9px] font-mono px-1 py-0.2 rounded ${
                    capabilities.hasWebSerial
                      ? 'bg-emerald-950 text-emerald-400'
                      : 'bg-amber-950 text-amber-400'
                  }`}
                >
                  {capabilities.hasWebSerial ? 'AVAILABLE' : 'LIMITED'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                High-speed USB bridge for ESP32 EMG and MPU6050 telemetry packets.
              </p>
            </div>
          </div>

          {/* Web Bluetooth */}
          <div className="p-3.5 rounded bg-navy-950/60 border border-navy-800 flex items-start gap-3">
            <div
              className={`p-1.5 rounded shrink-0 ${
                capabilities.hasWebBluetooth
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'bg-amber-950 text-amber-400 border border-amber-800'
              }`}
            >
              {capabilities.hasWebBluetooth ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertTriangle className="w-4 h-4" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-white">Web Bluetooth</span>
                <span
                  className={`text-[9px] font-mono px-1 py-0.2 rounded ${
                    capabilities.hasWebBluetooth
                      ? 'bg-emerald-950 text-emerald-400'
                      : 'bg-amber-950 text-amber-400'
                  }`}
                >
                  {capabilities.hasWebBluetooth ? 'AVAILABLE' : 'OPTIONAL'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Wireless GATT channel for cable-free patient monitoring.
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* 4. Protocol Library Spotlight */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Core Exercise Protocols</h3>
            <p className="text-xs text-slate-400">Select a standardized protocol to start monitoring</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('exercises')}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            View All ({EXERCISE_DEFINITIONS.length})
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {EXERCISE_DEFINITIONS.slice(0, 3).map((ex) => (
            <div
              key={ex.id}
              className="p-4 rounded-lg bg-navy-900 border border-navy-800 hover:border-navy-750 transition-colors flex flex-col justify-between space-y-3 shadow-subtle"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-mono font-semibold text-teal-400 uppercase">
                    {ex.code}
                  </span>
                  <Badge variant="neutral" size="sm">{ex.category.replace('_', ' ')}</Badge>
                </div>
                <h4 className="text-sm font-semibold text-white">{ex.name}</h4>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {ex.shortDescription}
                </p>
              </div>

              <div className="pt-2 border-t border-navy-800/80 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400 text-[11px]">
                  Target: <strong className="text-slate-200">{ex.baselineAngleDegrees}° ➔ {ex.targetInflectionDegrees}°</strong>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onNavigate('monitoring')}
                  leftIcon={<Play className="w-3 h-3 fill-current" />}
                >
                  Launch
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Recent Sessions Area */}
      <Card
        title="Recent Rehabilitation Sessions"
        subtitle="Chronological records of completed movement trials"
        action={
          <div className="flex items-center gap-2">
            {sessions.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearSessions}
                leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-400" />}
              >
                Clear
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCreateBenchmarkSession}
              leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
            >
              Log Benchmark Record
            </Button>
          </div>
        }
      >
        {sessions.length === 0 ? (
          <EmptyState
            icon={<History className="w-5 h-5 text-teal-400" />}
            title="No Rehabilitation Sessions Recorded"
            description="Complete a movement assessment in Live Monitoring or generate a diagnostic benchmark session to inspect session metrics and compliance logs."
            actionLabel="Start Exercise Session"
            onAction={() => onNavigate('monitoring')}
            secondaryActionLabel="Log Diagnostic Benchmark"
            onSecondaryAction={handleCreateBenchmarkSession}
          />
        ) : (
          <Table
            columns={sessionColumns}
            data={sessions.slice(0, 5)}
            keyExtractor={(row) => row.id}
          />
        )}
      </Card>
    </div>
  );
};
