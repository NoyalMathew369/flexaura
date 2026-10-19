export type RepetitionQuality = 'CLEAN' | 'DEVIATED' | 'INCOMPLETE';

export interface RepetitionRecord {
  repNumber: number;
  quality: RepetitionQuality;
  peakAngleDegrees: number;
  durationSeconds: number;
  notes?: string;
}

export interface SessionRecord {
  id: string;
  exerciseId: string;
  exerciseName: string;
  startTime: string; // ISO 8601 string
  endTime: string;   // ISO 8601 string
  durationSeconds: number;
  targetReps: number;
  completedReps: number;
  validReps: number;
  compliancePercentage: number; // 0 - 100
  averageRomDegrees: number;
  repetitionLogs: RepetitionRecord[];
  isDiagnosticTest?: boolean; // True if created via diagnostic generator
}

export interface SessionMetricsSummary {
  totalSessions: number;
  totalCompletedReps: number;
  overallComplianceAvg: number;
  totalDurationMinutes: number;
}
