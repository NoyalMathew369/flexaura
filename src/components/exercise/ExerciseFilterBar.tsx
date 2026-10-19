import React from 'react';
import { Search, X, RotateCcw } from 'lucide-react';
import {
  BodyArea,
  ClinicalGoal,
  ExerciseDifficulty,
  MonitoringSupportStatus
} from '../../types/exercise';
import { Input } from '../common/Input';
import { Button } from '../common/Button';

export interface ExerciseFiltersState {
  searchQuery: string;
  bodyArea: BodyArea | 'ALL';
  clinicalGoal: ClinicalGoal | 'ALL';
  difficulty: ExerciseDifficulty | 'ALL';
  monitoringSupport: MonitoringSupportStatus | 'ALL';
}

export interface ExerciseFilterBarProps {
  filters: ExerciseFiltersState;
  onFilterChange: (newFilters: ExerciseFiltersState) => void;
  onResetFilters: () => void;
  totalCount: number;
  filteredCount: number;
}

export const ExerciseFilterBar: React.FC<ExerciseFilterBarProps> = ({
  filters,
  onFilterChange,
  onResetFilters,
  totalCount,
  filteredCount,
}) => {
  const hasActiveFilters =
    filters.searchQuery !== '' ||
    filters.bodyArea !== 'ALL' ||
    filters.clinicalGoal !== 'ALL' ||
    filters.difficulty !== 'ALL' ||
    filters.monitoringSupport !== 'ALL';

  return (
    <div className="p-4 rounded-lg bg-navy-900 border border-navy-800 space-y-3.5 shadow-subtle">
      {/* Top Search & Filter Count Row */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Search Input */}
        <div className="w-full sm:max-w-sm">
          <Input
            value={filters.searchQuery}
            onChange={(e) =>
              onFilterChange({ ...filters, searchQuery: e.target.value })
            }
            placeholder="Search exercises by name, code, or joint..."
            leftIcon={<Search className="w-3.5 h-3.5" />}
            rightElement={
              filters.searchQuery ? (
                <button
                  onClick={() => onFilterChange({ ...filters, searchQuery: '' })}
                  className="text-slate-400 hover:text-white p-0.5"
                  aria-label="Clear search query"
                >
                  <X className="w-3 h-3" />
                </button>
              ) : null
            }
          />
        </div>

        {/* Counter and Reset Action */}
        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
          <span className="font-mono text-slate-400 text-[11px]">
            Showing <strong className="text-white">{filteredCount}</strong> of{' '}
            <strong className="text-slate-300">{totalCount}</strong> protocols
          </span>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              leftIcon={<RotateCcw className="w-3 h-3 text-slate-400" />}
            >
              Reset Filters
            </Button>
          )}
        </div>
      </div>

      {/* Filter Selectors Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
        {/* Body Area */}
        <div>
          <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1 font-mono">
            Body Area
          </label>
          <select
            value={filters.bodyArea}
            onChange={(e) =>
              onFilterChange({ ...filters, bodyArea: e.target.value as any })
            }
            className="w-full bg-navy-950 border border-navy-750 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500 font-medium"
          >
            <option value="ALL">All Body Areas</option>
            <option value="SHOULDER_AND_ARM">Shoulder & Arm</option>
            <option value="LEG_AND_KNEE">Leg & Knee</option>
            <option value="MOBILITY">Mobility & Spine</option>
          </select>
        </div>

        {/* Clinical Goal */}
        <div>
          <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1 font-mono">
            Clinical Goal
          </label>
          <select
            value={filters.clinicalGoal}
            onChange={(e) =>
              onFilterChange({ ...filters, clinicalGoal: e.target.value as any })
            }
            className="w-full bg-navy-950 border border-navy-750 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500 font-medium"
          >
            <option value="ALL">All Clinical Goals</option>
            <option value="RANGE_OF_MOTION">Range of Motion</option>
            <option value="STRENGTH_AND_ENDURANCE">Strength & Endurance</option>
            <option value="MOTOR_CONTROL">Motor Control</option>
            <option value="POSTURAL_ALIGNMENT">Postural Alignment</option>
          </select>
        </div>

        {/* Difficulty */}
        <div>
          <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1 font-mono">
            Difficulty
          </label>
          <select
            value={filters.difficulty}
            onChange={(e) =>
              onFilterChange({ ...filters, difficulty: e.target.value as any })
            }
            className="w-full bg-navy-950 border border-navy-750 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500 font-medium"
          >
            <option value="ALL">All Levels</option>
            <option value="REHAB_BASIC">Rehab Basic</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>
        </div>

        {/* Monitoring Support */}
        <div>
          <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1 font-mono">
            Monitoring Support
          </label>
          <select
            value={filters.monitoringSupport}
            onChange={(e) =>
              onFilterChange({ ...filters, monitoringSupport: e.target.value as any })
            }
            className="w-full bg-navy-950 border border-navy-750 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500 font-medium"
          >
            <option value="ALL">All Support Types</option>
            <option value="CAMERA_SUPPORTED">Video-Supported (Verified)</option>
            <option value="EXPERIMENTAL">Experimental Video Tracking</option>
            <option value="INSTRUCTION_ONLY">Guided Instruction Only</option>
          </select>
        </div>
      </div>
    </div>
  );
};
