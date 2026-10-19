import React, { useEffect, useRef } from 'react';
import {
  NormalizedLandmark,
  POSE_CONNECTIONS,
  JointAngleResult
} from '../../types/vision';

export interface PoseCanvasOverlayProps {
  landmarks: NormalizedLandmark[] | null;
  activeJointResult: JointAngleResult | null;
  videoWidth: number;
  videoHeight: number;
  isMirrored?: boolean;
}

export const PoseCanvasOverlay: React.FC<PoseCanvasOverlayProps> = ({
  landmarks,
  activeJointResult,
  videoWidth,
  videoHeight,
  isMirrored = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high-DPI
    const dpr = window.devicePixelRatio || 1;
    canvas.width = videoWidth * dpr;
    canvas.height = videoHeight * dpr;
    ctx.scale(dpr, dpr);

    // Clear previous frame
    ctx.clearRect(0, 0, videoWidth, videoHeight);

    if (!landmarks || landmarks.length < 33) return;

    // Transform helper for mirrored vs normal display
    const transformX = (x: number) => (isMirrored ? (1 - x) * videoWidth : x * videoWidth);
    const transformY = (y: number) => y * videoHeight;

    // 1. Draw Skeleton Bones
    POSE_CONNECTIONS.forEach(({ start, end }) => {
      const p1 = landmarks[start];
      const p2 = landmarks[end];

      if (!p1 || !p2) return;
      const v1 = p1.visibility ?? p1.presence ?? 1;
      const v2 = p2.visibility ?? p2.presence ?? 1;
      if (v1 < 0.4 || v2 < 0.4) return;

      const x1 = transformX(p1.x);
      const y1 = transformY(p1.y);
      const x2 = transformX(p2.x);
      const y2 = transformY(p2.y);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = 'rgba(56, 82, 133, 0.6)'; // subtle navy-blue bone line
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    });

    // 2. Draw Active Joint Segments with Highlight
    if (activeJointResult && activeJointResult.activeLandmarks) {
      const { vertex, proximal, distal } = activeJointResult.activeLandmarks;
      const vx = transformX(vertex.x);
      const vy = transformY(vertex.y);
      const px = transformX(proximal.x);
      const py = transformY(proximal.y);
      const dx = transformX(distal.x);
      const dy = transformY(distal.y);

      // Highlight active bone 1 (proximal to vertex)
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(vx, vy);
      ctx.strokeStyle = '#0d9488'; // teal
      ctx.lineWidth = 4;
      ctx.stroke();

      // Highlight active bone 2 (vertex to distal)
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.lineTo(dx, dy);
      ctx.strokeStyle = '#0d9488'; // teal
      ctx.lineWidth = 4;
      ctx.stroke();

      // Draw vertex angle arc
      const angle1 = Math.atan2(py - vy, px - vx);
      const angle2 = Math.atan2(dy - vy, dx - vx);
      ctx.beginPath();
      ctx.arc(vx, vy, 28, angle1, angle2, false);
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Angle label bubble near vertex
      ctx.fillStyle = '#0c1527';
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 1.5;
      const text = `${activeJointResult.angleDegrees}°`;
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      const textWidth = ctx.measureText(text).width;
      const bubbleX = vx + 14;
      const bubbleY = vy - 14;

      ctx.beginPath();
      ctx.roundRect(bubbleX - 4, bubbleY - 14, textWidth + 8, 18, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.fillText(text, bubbleX, bubbleY);
    }

    // 3. Draw Landmark Joint Nodes
    landmarks.forEach((p, idx) => {
      // Skip face details except nose for clean clinical display
      if (idx > 0 && idx < 11) return;

      const v = p.visibility ?? p.presence ?? 1;
      if (v < 0.4) return;

      const x = transformX(p.x);
      const y = transformY(p.y);

      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      ctx.fillStyle = '#14b8a6'; // teal node
      ctx.fill();
      ctx.strokeStyle = '#070c18';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
  }, [landmarks, activeJointResult, videoWidth, videoHeight, isMirrored]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%' }}
      className="absolute inset-0 pointer-events-none"
    />
  );
};
