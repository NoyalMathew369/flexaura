import React, { useState, useEffect } from 'react';
import {
  History,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  Eye,
  Filter
} from 'lucide-react';
import { AppRoute } from '../types/navigation';
import { SessionRecord, RepetitionRecord } from '../types/session';
import { EXERCISE_DEFINITIONS } from '../data/exerciseDefinitions';
import { storageService } from '../services/storageService';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { EmptyState } from '../components/common/EmptyState';
import { Table, Column } from '../components/common/Table';

export interface SessionHistoryPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const SessionHistoryPage: React.FC<SessionHistoryPageProps> = ({ onNavigate }) => {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [selectedSessionForModal, setSelectedSessionForModal] = useState<SessionRecord | null>(null);
  const [filterExercise, setFilterExercise] = useState<string>('ALL');

  const loadSessions = () => {
    setSessions(storageService.getSessions());
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleDeleteSession = (sessionId: string) => {
    if (window.confirm('Delete this session record?')) {
      storageService.deleteSession(sessionId);
      loadSessions();
    }
  };

  const handleClearAll = () => {
    if (window.confirm('Clear all stored sessions? This cannot be undone.')) {
      storageService.clearSessions();
      loadSessions();
    }
  };

  const handleCreateBenchmark = () => {
    const ex = EXERCISE_DEFINITIONS[0];
    const newBenchmark: SessionRecord = {
      id: `diag-${Date.now()}`,
      exerciseId: ex.id,
      exerciseName: ex.name,
      startTime: new Date(Date.now() - 150000).toISOString(),
      endTime: new Date().toISOString(),
      durationSeconds: 150,
      targetReps: 8,
      completedReps: 8,
      validReps: 7,
      compliancePercentage: 88,
      averageRomDegrees: 122,
      isDiagnosticTest: true,
      repetitionLogs: [
        { repNumber: 1, quality: 'CLEAN', peakAngleDegrees: 51, durationSeconds: 4.9 },
        { repNumber: 2, quality: 'CLEAN', peakAngleDegrees: 49, durationSeconds: 5.0 },
        { repNumber: 3, quality: 'CLEAN', peakAngleDegrees: 52, durationSeconds: 5.2 },
        { repNumber: 4, quality: 'DEVIATED', peakAngleDegrees: 63, durationSeconds: 4.1, notes: 'Anterior elbow drift detected' },
        { repNumber: 5, quality: 'CLEAN', peakAngleDegrees: 50, durationSeconds: 5.1 },
        { repNumber: 6, quality: 'CLEAN', peakAngleDegrees: 51, durationSeconds: 5.0 },
        { repNumber: 7, quality: 'CLEAN', peakAngleDegrees: 48, durationSeconds: 5.3 },
        { repNumber: 8, quality: 'CLEAN', peakAngleDegrees: 50, durationSeconds: 5.1 },
      ],
    };
    storageService.saveSession(newBenchmark);
    loadSessions();
  };

  const filteredSessions = sessions.filter((s) => {
    if (filterExercise === 'ALL') return true;
    return s.exerciseId === filterExercise;
  });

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
      header: 'Date & Time',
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
      header: 'Reps (Valid / Total)',
      accessor: (row) => (
        <span className="font-mono text-slate-200">
          <span className="text-emerald-400 font-semibold">{row.validReps}</span>
          <span className="text-slate-500"> / {row.completedReps}</span>
        </span>
      ),
    },
    {
      header: 'Avg Peak ROM',
      accessor: (row) => (
        <span className="font-mono text-slate-300">
          {row.averageRomDegrees}°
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
      accessor: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          {row.repetitionLogs && row.repetitionLogs.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedSessionForModal(row)}
              leftIcon={<Eye className="w-3 h-3" />}
            >
              Inspect
            </Button>
          )}
          <button
            onClick={() => handleDeleteSession(row.id)}
            className="p-1.5 rounded text-slate-500 hover:text-rose-400 hover:bg-navy-800 transition-colors"
            title="Delete record"
            aria-label="Delete session"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const repColumns: Column<RepetitionRecord>[] = [
    {
      header: 'Rep #',
      accessor: (r) => <span className="font-mono font-bold text-white">#{r.repNumber}</span>,
    },
    {
      header: 'Form Quality',
      accessor: (r) =>
        r.quality === 'CLEAN' ? (
          <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-mono">
            <CheckCircle2 className="w-3 h-3" />
            <span>Clean</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-amber-400 text-xs font-mono">
            <AlertTriangle className="w-3 h-3" />
            <span>Deviated</span>
          </span>
        ),
    },
    {
      header: 'Peak Angle',
      accessor: (r) => <span className="font-mono text-slate-200">{r.peakAngleDegrees}°</span>,
    },
    {
      header: 'Duration',
      accessor: (r) => <span className="font-mono text-slate-300">{r.durationSeconds}s</span>,
    },
    {
      header: 'Biomechanical Notes',
      accessor: (r) => (
        <span className="text-slate-400 text-[11px]">
          {r.notes || 'Normal joint alignment maintained'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={filterExercise}
            onChange={(e) => setFilterExercise(e.target.value)}
            className="bg-navy-900 border border-navy-750 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500 font-medium"
          >
            <option value="ALL">All Exercises ({sessions.length})</option>
            {EXERCISE_DEFINITIONS.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCreateBenchmark}
            leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
          >
            Log Benchmark Session
          </Button>

          {sessions.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearAll}
              leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-400" />}
            >
              Clear Records
            </Button>
          )}
        </div>
      </div>

      {/* Sessions Display */}
      {sessions.length === 0 ? (
        <EmptyState
          icon={<History className="w-5 h-5 text-teal-400" />}
          title="No Sessions Recorded"
          description="Your completed exercise trials will be saved here with detailed repetition logs and form quality analysis."
          actionLabel="Go to Live Monitoring"
          onAction={() => onNavigate('monitoring')}
          secondaryActionLabel="Log Diagnostic Benchmark"
          onSecondaryAction={handleCreateBenchmark}
        />
      ) : filteredSessions.length === 0 ? (
        <EmptyState
          icon={<Filter className="w-5 h-5 text-slate-400" />}
          title="No Sessions Match Filter"
          description="No sessions match the selected exercise filter."
          actionLabel="Show All Sessions"
          onAction={() => setFilterExercise('ALL')}
        />
      ) : (
        <Table
          columns={sessionColumns}
          data={filteredSessions}
          keyExtractor={(row) => row.id}
        />
      )}

      {/* Repetition Breakdown Modal */}
      {selectedSessionForModal && (
        <Modal
          isOpen={!!selectedSessionForModal}
          onClose={() => setSelectedSessionForModal(null)}
          title={`Repetition Breakdown — ${selectedSessionForModal.exerciseName}`}
          subtitle={`Session ID: ${selectedSessionForModal.id} • ${new Date(selectedSessionForModal.startTime).toLocaleString()}`}
          maxWidth="xl"
          footer={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedSessionForModal(null)}
            >
              Close
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-xs font-mono p-3 rounded bg-navy-950/80 border border-navy-800">
              <div>
                <span className="text-[10px] text-slate-400 block font-sans uppercase">Total Reps</span>
                <span className="text-sm font-bold text-white tabular-nums">{selectedSessionForModal.completedReps}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-sans uppercase">Valid Clean Reps</span>
                <span className="text-sm font-bold text-emerald-400 tabular-nums">{selectedSessionForModal.validReps}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-sans uppercase">Compliance</span>
                <span className="text-sm font-bold text-teal-400 tabular-nums">{selectedSessionForModal.compliancePercentage}%</span>
              </div>
            </div>

            <Table
              columns={repColumns}
              data={selectedSessionForModal.repetitionLogs}
              keyExtractor={(r) => r.repNumber}
            />
          </div>
        </Modal>
      )}
    </div>
  );
};
