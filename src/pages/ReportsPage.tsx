import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Activity,
  PlusCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { AppRoute } from '../types/navigation';
import { SessionRecord } from '../types/session';
import { storageService } from '../services/storageService';
import { EXERCISE_DEFINITIONS } from '../data/exerciseDefinitions';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';

export interface ReportsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ onNavigate }) => {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);

  const loadSessions = () => {
    setSessions(storageService.getSessions());
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleCreateBenchmark = () => {
    const ex = EXERCISE_DEFINITIONS[0];
    const newBenchmark: SessionRecord = {
      id: `diag-${Date.now()}`,
      exerciseId: ex.id,
      exerciseName: ex.name,
      startTime: new Date(Date.now() - 120000).toISOString(),
      endTime: new Date().toISOString(),
      durationSeconds: 120,
      targetReps: 10,
      completedReps: 10,
      validReps: 9,
      compliancePercentage: 90,
      averageRomDegrees: 125,
      isDiagnosticTest: true,
      repetitionLogs: [
        { repNumber: 1, quality: 'CLEAN', peakAngleDegrees: 51, durationSeconds: 5.0 },
        { repNumber: 2, quality: 'CLEAN', peakAngleDegrees: 50, durationSeconds: 5.1 },
        { repNumber: 3, quality: 'CLEAN', peakAngleDegrees: 49, durationSeconds: 5.2 },
        { repNumber: 4, quality: 'CLEAN', peakAngleDegrees: 50, durationSeconds: 5.0 },
        { repNumber: 5, quality: 'DEVIATED', peakAngleDegrees: 62, durationSeconds: 4.4, notes: 'Compensatory trunk sway' },
        { repNumber: 6, quality: 'CLEAN', peakAngleDegrees: 51, durationSeconds: 5.0 },
        { repNumber: 7, quality: 'CLEAN', peakAngleDegrees: 50, durationSeconds: 5.1 },
        { repNumber: 8, quality: 'CLEAN', peakAngleDegrees: 49, durationSeconds: 5.3 },
        { repNumber: 9, quality: 'CLEAN', peakAngleDegrees: 52, durationSeconds: 5.0 },
        { repNumber: 10, quality: 'CLEAN', peakAngleDegrees: 50, durationSeconds: 5.1 },
      ],
    };
    storageService.saveSession(newBenchmark);
    loadSessions();
  };

  // Prepare chart data chronologically
  const sortedSessions = [...sessions].reverse();
  const complianceChartData = sortedSessions.map((s, index) => ({
    name: `S${index + 1}`,
    exercise: s.exerciseName,
    compliance: s.compliancePercentage,
    avgRom: s.averageRomDegrees,
    validReps: s.validReps,
    faultyReps: Math.max(0, s.completedReps - s.validReps),
  }));

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">Rehabilitation Compliance Analytics</h3>
          <p className="text-xs text-slate-400">
            Biomechanical range of motion trends and movement fidelity metrics
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleCreateBenchmark}
          leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
        >
          Add Benchmark Record
        </Button>
      </div>

      {sessions.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="w-5 h-5 text-teal-400" />}
          title="Insufficient Session Data"
          description="At least one completed rehabilitation session is required to generate compliance curves and range of motion telemetry graphs."
          actionLabel="Go to Live Monitoring"
          onAction={() => onNavigate('monitoring')}
          secondaryActionLabel="Generate Diagnostic Benchmark"
          onSecondaryAction={handleCreateBenchmark}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Chart 1: Compliance % Over Sessions */}
          <Card
            title="Form Compliance Progression"
            subtitle="Percentage of repetitions adhering to joint alignment constraints"
            badge={<Badge variant="success">Active Data</Badge>}
          >
            <div className="h-60 w-full pt-2 font-mono text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={complianceChartData}>
                  <CartesianGrid strokeDasharray="2 2" stroke="#172540" />
                  <XAxis
                    dataKey="name"
                    stroke="#8899ac"
                    tick={{ fill: '#8899ac', fontSize: 11 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke="#8899ac"
                    tick={{ fill: '#8899ac', fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1527',
                      borderColor: '#172540',
                      borderRadius: '6px',
                      fontSize: '11px',
                    }}
                    labelStyle={{ color: '#cbd5e1' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="compliance"
                    name="Compliance (%)"
                    stroke="#0d9488"
                    strokeWidth={2}
                    dot={{ fill: '#0d9488', r: 3.5 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Chart 2: Clean vs Deviated Repetitions */}
          <Card
            title="Repetition Quality Distribution"
            subtitle="Clean compliant repetitions versus detected compensatory deviations"
            badge={<Badge variant="info">Rep Breakdown</Badge>}
          >
            <div className="h-60 w-full pt-2 font-mono text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={complianceChartData}>
                  <CartesianGrid strokeDasharray="2 2" stroke="#172540" />
                  <XAxis
                    dataKey="name"
                    stroke="#8899ac"
                    tick={{ fill: '#8899ac', fontSize: 11 }}
                  />
                  <YAxis
                    stroke="#8899ac"
                    tick={{ fill: '#8899ac', fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1527',
                      borderColor: '#172540',
                      borderRadius: '6px',
                      fontSize: '11px',
                    }}
                    labelStyle={{ color: '#cbd5e1' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar
                    dataKey="validReps"
                    name="Valid Reps"
                    fill="#059669"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="faultyReps"
                    name="Deviated Reps"
                    fill="#d97706"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Metric Overview Callout */}
          <div className="lg:col-span-2 p-3.5 rounded bg-navy-900 border border-navy-800 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300">
              <Activity className="w-3.5 h-3.5 text-teal-400" />
              <span>
                Analytics derived from {sessions.length} local session records. No external API telemetry transmitted.
              </span>
            </div>
            <span className="font-mono text-emerald-400 text-[10px]">ALL METRICS TESTABLE</span>
          </div>
        </div>
      )}
    </div>
  );
};
