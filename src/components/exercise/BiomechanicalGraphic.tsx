import React from 'react';
import { CameraViewPlane } from '../../types/exercise';

export interface BiomechanicalGraphicProps {
  viewPlane: CameraViewPlane;
  baselineAngle: number;
  targetAngle: number;
  primaryJointName: string;
  className?: string;
}

export const BiomechanicalGraphic: React.FC<BiomechanicalGraphicProps> = ({
  viewPlane,
  baselineAngle,
  targetAngle,
  primaryJointName,
  className = '',
}) => {
  const isCoronal = viewPlane === 'FRONTAL_CORONAL';

  return (
    <div
      className={`relative w-full h-32 bg-navy-950/90 rounded-md border border-navy-800 p-2.5 flex items-center justify-between overflow-hidden ${className}`}
      aria-label={`Biomechanical diagram for ${primaryJointName} in ${viewPlane} plane`}
    >
      {/* Schematic SVG Vector Graphics */}
      <svg
        viewBox="0 0 200 100"
        className="w-48 h-full shrink-0"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Coordinate Plane Grid Line */}
        <line x1="20" y1="85" x2="180" y2="85" stroke="#172540" strokeWidth="1.5" strokeDasharray="3 3" />
        <line x1="100" y1="15" x2="100" y2="85" stroke="#172540" strokeWidth="1.5" strokeDasharray="3 3" />

        {/* Anatomical Kinematic Link Schema */}
        {isCoronal ? (
          // Coronal (Frontal) Kinematic Representation
          <g>
            {/* Trunk Vector */}
            <line x1="100" y1="40" x2="100" y2="85" stroke="#385285" strokeWidth="3" strokeLinecap="round" />
            {/* Shoulder Vertex */}
            <circle cx="100" cy="40" r="4" fill="#14b8a6" />
            {/* Baseline Limb Position */}
            <line x1="100" y1="40" x2="115" y2="78" stroke="#1f3052" strokeWidth="2.5" strokeDasharray="2 2" strokeLinecap="round" />
            {/* Target Inflection Limb Position */}
            <line x1="100" y1="40" x2="155" y2="40" stroke="#0d9488" strokeWidth="2.5" strokeLinecap="round" />
            {/* End Effector Marker */}
            <circle cx="155" cy="40" r="3" fill="#2dd4bf" />
            {/* Angle Arc Indicator */}
            <path d="M 112 68 A 30 30 0 0 1 140 40" stroke="#5eead4" strokeWidth="1.5" strokeDasharray="2 2" fill="none" />
          </g>
        ) : (
          // Sagittal (Lateral Profile) Kinematic Representation
          <g>
            {/* Femur / Upper Segment */}
            <line x1="60" y1="45" x2="105" y2="45" stroke="#385285" strokeWidth="3" strokeLinecap="round" />
            {/* Joint Center Vertex */}
            <circle cx="105" cy="45" r="4" fill="#14b8a6" />
            {/* Starting / Resting Lower Segment */}
            <line x1="105" y1="45" x2="105" y2="85" stroke="#1f3052" strokeWidth="2.5" strokeDasharray="2 2" strokeLinecap="round" />
            {/* Active Extension / Flexion Target Vector */}
            <line x1="105" y1="45" x2="155" y2="52" stroke="#0d9488" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="155" cy="52" r="3" fill="#2dd4bf" />
            {/* Angle Sweep Arc */}
            <path d="M 105 70 A 25 25 0 0 0 138 52" stroke="#5eead4" strokeWidth="1.5" strokeDasharray="2 2" fill="none" />
          </g>
        )}

        {/* Vertex Annotation */}
        <text x="30" y="25" fill="#8899ac" fontSize="9" fontFamily="JetBrains Mono">
          PLANE: {isCoronal ? 'CORONAL (FRONT)' : 'SAGITTAL (SIDE)'}
        </text>
      </svg>

      {/* Numerical Biomechanical Legend */}
      <div className="flex-1 pl-3 text-right font-mono text-xs border-l border-navy-800 space-y-1">
        <div>
          <span className="text-[10px] text-slate-400 block font-sans uppercase">Baseline Start</span>
          <span className="text-white font-semibold tabular-nums">{baselineAngle}°</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 block font-sans uppercase">Target Peak</span>
          <span className="text-teal-400 font-bold tabular-nums">{targetAngle}°</span>
        </div>
        <div className="text-[9px] text-slate-400 font-sans truncate">
          Arc: {Math.abs(targetAngle - baselineAngle)}° excursion
        </div>
      </div>
    </div>
  );
};
