import { useEffect, useRef } from 'react';
import type { BuildingTypeId } from '../game/core/types';
import { paintBuilding } from '../game/rendering/art';

/**
 * Renders the same procedural art used on the map, so menus and panels always
 * show the real building silhouette for the requested level.
 */
export function BuildingThumb({
  type,
  level,
  height = 108,
  className,
  eager = false,
}: {
  type: BuildingTypeId;
  level: number;
  height?: number;
  className?: string;
  eager?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const art = paintBuilding(type, level);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const ratio = art.canvas.width / art.canvas.height;
    const cssHeight = height;
    const cssWidth = Math.round(cssHeight * ratio);
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(art.canvas, 0, 0, canvas.width, canvas.height);
  }, [type, level, height]);

  return (
    <canvas
      ref={ref}
      className={`building-thumb ${className ?? ''}`}
      data-eager={eager || undefined}
      aria-hidden="true"
    />
  );
}
