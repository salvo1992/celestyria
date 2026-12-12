/**
 * Types for the PNG tools, so the project typecheck covers the tests that
 * measure the shipped sprites. The implementation is plain Node ESM.
 */

export interface PngImage {
  width: number;
  height: number;
  channels: number;
  pixels: Uint8Array;
}

export interface SpriteMeasure {
  canvas: { width: number; height: number };
  bbox: { x: number; y: number; width: number; height: number };
  alpha: boolean;
  subjectCenterX: number;
  bottomY: number;
  bottomGap: number;
  tipX: number;
  tipOffsetX: number;
  baseWidth: number;
  baseWidthRatio: number;
  bottomRows: { y: number; width: number; left: number; right: number; center: number }[];
  sideGaps: { left: number; right: number; top: number };
}

export const PNG_SIGNATURE: number;

export function readHeader(buffer: Uint8Array): {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  channels: number;
};

export function decodePng(buffer: Uint8Array): PngImage;
export function measureSprite(png: PngImage): SpriteMeasure;
export function anchorOffset(measure: SpriteMeasure, density?: number): { x: number; y: number };
