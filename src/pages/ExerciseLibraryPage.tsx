import React, { useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { AppRoute } from '../types/navigation';
import { ExerciseDefinition } from '../types/exercise';
import { EXERCISE_DEFINITIONS } from '../data/exerciseDefinitions';
import { ExerciseCard } from '../components/exercise/ExerciseCard';
import { ExerciseFilterBar, ExerciseFiltersState } from '../components/exercise/ExerciseFilterBar';
import { ExerciseDetailModal } from '../components/exercise/ExerciseDetailModal';
import { EmptyState } from '../components/common/EmptyState';

export interface ExerciseLibraryPageProps {
  onSelectExerciseForMonitoring: (exerciseId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

const DEFAULT_FILTERS: ExerciseFiltersState = {
  searchQuery: '',
  bodyArea: 'ALL',
  clinicalGoal: 'ALL',
  difficulty: 'ALL',
  monitoringSupport: 'ALL',
};

export const ExerciseLibraryPage: React.FC<ExerciseLibraryPageProps> = ({
  onSelectExerciseForMonitoring,
  onNavigate,
}) => {
  const [filters, setFilters] = useState<ExerciseFiltersState>(DEFAULT_FILTERS);
  const [activeModalExercise, setActiveModalExercise] = useState<ExerciseDefinition | null>(null);

  const filteredExercises = EXERCISE_DEFINITIONS.filter((ex) => {
    // 1. Search Query
    const query = filters.searchQuery.toLowerCase().trim();
    if (query) {
      const matchesSearch =
        ex.name.toLowerCase().includes(query) ||
        ex.code.toLowerCase().includes(query) ||
        ex.shortDescription.toLowerCase().includes(query) ||
        ex.primaryJoint.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // 2. Body Area
    if (filters.bodyArea !== 'ALL' && ex.bodyArea !== filters.bodyArea) {
      return false;
    }

    // 3. Clinical Goal
    if (filters.clinicalGoal !== 'ALL' && ex.clinicalGoal !== filters.clinicalGoal) {
      return false;
    }

    // 4. Difficulty
    if (filters.difficulty !== 'ALL' && ex.difficulty !== filters.difficulty) {
      return false;
    }

    // 5. Monitoring Support
    if (filters.monitoringSupport !== 'ALL' && ex.monitoringSupport !== filters.monitoringSupport) {
      return false;
    }

    return true;
  });

  const handleStartMonitoring = (exerciseId: string) => {
    onSelectExerciseForMonitoring(exerciseId);
    onNavigate('monitoring');
  };

  return (
    <div className="space-y-6">
      {/* Exercise Filter & Search Console */}
      <ExerciseFilterBar
        filters={filters}
        onFilterChange={setFilters}
        onResetFilters={() => setFilters(DEFAULT_FILTERS)}
        totalCount={EXERCISE_DEFINITIONS.length}
        filteredCount={filteredExercises.length}
      />

      {/* Grid of Exercises */}
      {filteredExercises.length === 0 ? (
        <EmptyState
          icon={<Dumbbell className="w-5 h-5 text-teal-400" />}
          title="No Movement Protocols Found"
          description="No exercises match the selected search query and filter criteria. Try adjusting or clearing your filters."
          actionLabel="Reset All Filters"
          onAction={() => setFilters(DEFAULT_FILTERS)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredExercises.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              onOpenDetails={setActiveModalExercise}
              onStartMonitoring={handleStartMonitoring}
            />
          ))}
        </div>
      )}

      {/* Comprehensive Clinical Inspection Modal */}
      <ExerciseDetailModal
        exercise={activeModalExercise}
        onClose={() => setActiveModalExercise(null)}
        onStartMonitoring={handleStartMonitoring}
      />
    </div>
  );
};
