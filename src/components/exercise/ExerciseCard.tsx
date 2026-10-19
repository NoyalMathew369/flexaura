import React from 'react';
import {
  BookOpen,
  Play
} from 'lucide-react';
import { ExerciseDefinition } from '../../types/exercise';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

export interface ExerciseCardProps {
  exercise: ExerciseDefinition;
  onOpenDetails: (exercise: ExerciseDefinition) => void;
  onStartMonitoring: (exerciseId: string) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  onOpenDetails,
  onStartMonitoring,
}) => {
  const isCameraSupported = exercise.monitoringSupport === 'CAMERA_SUPPORTED';
  const isExperimental = exercise.monitoringSupport === 'EXPERIMENTAL';
  const canStartCamera = isCameraSupported || isExperimental;

  const getDifficultyBadge = (difficulty: ExerciseDefinition['difficulty']) => {
    switch (difficulty) {
      case 'REHAB_BASIC':
        return <Badge variant="success" size="sm">Basic</Badge>;
      case 'INTERMEDIATE':
        return <Badge variant="warning" size="sm">Intermediate</Badge>;
      case 'ADVANCED':
        return <Badge variant="danger" size="sm">Advanced</Badge>;
    }
  };

  const getBodyAreaLabel = (area: ExerciseDefinition['bodyArea']) => {
    switch (area) {
      case 'SHOULDER_AND_ARM': return 'Shoulder & Arm';
      case 'LEG_AND_KNEE': return 'Leg & Knee';
      case 'MOBILITY': return 'Mobility & Spine';
    }
  };

  const formatEquipment = (items: ExerciseDefinition['equipment']) => {
    if (items.includes('NONE') || items.length === 0) return 'No equipment';
    return items.map((i) => i.replace(/_/g, ' ').toLowerCase()).join(', ');
  };

  return (
    <Card
      className="hover:border-navy-750 transition-colors flex flex-col justify-between"
      title={exercise.name}
      subtitle={`${exercise.code} • ${getBodyAreaLabel(exercise.bodyArea)}`}
      badge={
        <div className="flex items-center gap-1.5">
          {getDifficultyBadge(exercise.difficulty)}
          {isCameraSupported && (
            <Badge variant="info" size="sm">Camera Active</Badge>
          )}
          {isExperimental && (
            <Badge variant="warning" size="sm">Experimental</Badge>
          )}
          {!canStartCamera && (
            <Badge variant="neutral" size="sm">Guided Only</Badge>
          )}
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-2 w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenDetails(exercise)}
            leftIcon={<BookOpen className="w-3.5 h-3.5" />}
          >
            Instructions
          </Button>

          {canStartCamera ? (
            <Button
              variant={isCameraSupported ? "primary" : "outline"}
              size="sm"
              onClick={() => onStartMonitoring(exercise.id)}
              leftIcon={<Play className="w-3 h-3 fill-current" />}
            >
              {isCameraSupported ? "Start Monitoring" : "Test Camera"}
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onOpenDetails(exercise)}
              leftIcon={<BookOpen className="w-3 h-3" />}
              title="Camera tracking algorithm in development. Guided instructions available."
            >
              View Guidance
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-3.5 text-xs">
        <p className="text-slate-300 leading-relaxed line-clamp-2 min-h-[32px]">
          {exercise.shortDescription}
        </p>

        {/* Biomechanical Target Spec Box */}
        <div className="grid grid-cols-2 gap-2 text-xs font-mono p-2.5 rounded bg-navy-950/70 border border-navy-800">
          <div>
            <span className="text-[10px] text-slate-400 uppercase block font-sans">Primary Joint</span>
            <span className="text-teal-300 font-semibold truncate block">
              {exercise.primaryJoint.replace(/_/g, ' ')}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase block font-sans">Target ROM</span>
            <span className="text-white font-semibold tabular-nums">
              {exercise.baselineAngleDegrees}° ➔ {exercise.targetInflectionDegrees}°
            </span>
          </div>
        </div>

        {/* Equipment & Camera Orientation */}
        <div className="space-y-1.5 pt-1 text-[11px] text-slate-400 border-t border-navy-800/80">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Equipment:</span>
            <span className="text-slate-200 capitalize truncate max-w-[150px]">
              {formatEquipment(exercise.equipment)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Camera Angle:</span>
            <span className="text-slate-200 font-mono text-[10px]">
              {exercise.cameraGuidance.viewPlane.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Cadence:</span>
            <span className="text-slate-200 font-mono text-[10px]">
              {exercise.recommendedConcentricSec}s / {exercise.recommendedHoldSec}s / {exercise.recommendedEccentricSec}s
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
};
