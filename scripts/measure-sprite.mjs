#!/usr/bin/env node
/**
 * Measure a PNG sprite for isometric integration.
 * Reports the alpha bounding box, the bottom tip, the base width and the
 * world-pixel offset that puts the base corner on the footprint front corner.
 *
 * Usage: node scripts/measure-sprite.mjs <file.png> [...] [--compact]
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { anchorOffset, decodePng, measureSprite } from './lib/png.mjs';

const args = process.argv.slice(2);
const compact = args.includes('--compact');
const files = args.filter((arg) => !arg.startsWith('--'));
if (!files.length) {
  console.error('Usage: node scripts/measure-sprite.mjs <file.png> [...] [--compact]');
  process.exit(1);
}

for (const file of files) {
  const measure = measureSprite(decodePng(await readFile(file)));
  const offset = anchorOffset(measure);
  if (compact) {
    console.log(
      [
        path.basename(file).padEnd(22),
        `${measure.canvas.width}x${measure.canvas.height}`,
        `bbox ${measure.bbox.width}x${measure.bbox.height}`,
        `base ${measure.baseWidth} (${Math.round(measure.baseWidthRatio * 100)}%)`,
        `tip ${measure.tipX} (${measure.tipOffsetX >= 0 ? '+' : ''}${measure.tipOffsetX})`,
        `gapY ${measure.bottomGap}`,
        `offset ${offset.x}/${offset.y}`,
      ].join('  '),
    );
  } else {
    console.log(
      JSON.stringify({ file: path.basename(file), ...measure, suggestedOffset: offset }, null, 2),
    );
  }
}
