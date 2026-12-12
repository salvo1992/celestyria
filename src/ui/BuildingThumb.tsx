import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { BuildingTypeId } from '../game/core/types';
import { paintBuilding } from '../game/rendering/art';
import { assetRevision, getAssetImage, resolveAsset, subscribeAssets } from '../game/rendering/assets';

/**
 * Renders the same art used on the map, so menus and panels always show the
 * real building silhouette for the requested level. External art replaces the
 * procedural painter as soon as a binding is registered.
 */
export function BuildingThumb({
  type,
  level,
  variant,
  height = 108,
  className,
  eager = false,
}: {
  type: BuildingTypeId;
  level: number;
  variant?: number;
  height?: number;
  className?: string;
  eager?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useSyncExternalStore(subscribeAssets, assetRevision, assetRevision);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const external = resolveAsset({ category: 'building', id: type, level, variant });
    const image = getAssetImage(external?.textureKey);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.height = `${height}px`;

    if (external && image) {
      const ratio = image.width / Math.max(1, image.height);
      const cssWidth = Math.round(height * ratio);
      canvas.style.width = `${cssWidth}px`;
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      return;
    }

    const art = paintBuilding(type, level);
    // Crop the empty sky above the roof so the building fills the thumbnail.
    const cropH = art.canvas.height * 0.7;
    const cropY = art.canvas.height - cropH;
    const cropW = art.canvas.width * 0.88;
    const cropX = (art.canvas.width - cropW) / 2;
    const ratio = cropW / cropH;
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
    ctx.drawImage(art.canvas, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height);
  }, [type, level, variant, height]);

  return (
    <canvas
      ref={ref}
      className={`building-thumb ${className ?? ''}`}
      data-eager={eager || undefined}
      aria-hidden="true"
    />
  );
}
