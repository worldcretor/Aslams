import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  isPlaying: boolean;
  barCount?: number;
  height?: number;
  className?: string;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  isPlaying,
  barCount = 44,
  height = 48,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let phase = 0;

    const renderFrame = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssWidth = canvas.clientWidth || 360;
      const cssHeight = height;

      if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
        canvas.width = Math.round(cssWidth * dpr);
        canvas.height = Math.round(cssHeight * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      if (!prefersReduced) {
        phase += isPlaying ? 0.065 : 0.014;
      }

      const gap = 3;
      const barWidth = Math.max(2, (cssWidth - gap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        const positionNorm = i / Math.max(1, barCount - 1);
        // Gentle bell curve envelope so the visualizer breathes outward from center
        const envelope = Math.sin(positionNorm * Math.PI);

        let energy: number;
        if (isPlaying && !prefersReduced) {
          const w1 = Math.sin(phase * 1.15 + i * 0.34);
          const w2 = Math.sin(phase * 0.72 - i * 0.21);
          const w3 = Math.cos(phase * 1.85 + i * 0.56);
          const combined = (w1 + w2 + w3 + 3) / 6;
          energy = 0.14 + combined * 0.86 * (0.45 + envelope * 0.55);
        } else {
          const calm = Math.sin(phase + i * 0.25) * 0.05;
          energy = 0.12 + envelope * 0.14 + Math.max(0, calm);
        }

        const barH = Math.max(3, energy * (cssHeight - 4));
        const x = i * (barWidth + gap);
        const y = (cssHeight - barH) / 2;

        const alpha = isPlaying ? 0.55 + envelope * 0.45 : 0.25 + envelope * 0.2;
        ctx.fillStyle = isPlaying
          ? `rgba(201, 164, 76, ${alpha.toFixed(3)})`
          : `rgba(245, 242, 234, ${alpha.toFixed(3)})`;

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, 999);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafRef.current = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isPlaying, barCount, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height: `${height}px` }}
      className={`w-full block ${className}`}
      aria-hidden="true"
    />
  );
};
