#!/usr/bin/env node
/**
 * Measure a PNG sprite for isometric integration.
 * Reports the alpha bounding box, the bottom vertex and the width of the
 * lowest rows, so the base diamond can be matched to the 4x4 footprint.
 *
 * Usage: node scripts/measure-sprite.mjs <file.png> [...]
 */
import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import path from 'node:path';

function decodePng(buffer) {
  if (buffer.readUInt32BE(0) !== 0x89504e47) throw new Error('Not a PNG');
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }
  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
    throw new Error(`Unsupported PNG (bitDepth ${bitDepth}, colorType ${colorType})`);
  }
  const channels = colorType === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(width * height * channels);
  let previous = Buffer.alloc(stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = pixels.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? out[x - channels] : 0;
      const up = previous[x];
      const upLeft = x >= channels ? previous[x - channels] : 0;
      let value = line[x];
      if (filter === 1) value += left;
      else if (filter === 2) value += up;
      else if (filter === 3) value += (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        value += pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      }
      out[x] = value & 0xff;
    }
    previous = out;
  }
  return { width, height, channels, pixels };
}

function measure(file, png) {
  const { width, height, channels, pixels } = png;
  const alphaAt = (x, y) => (channels === 4 ? pixels[(y * width + x) * channels + 3] : 255);
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;
  const rows = [];
  for (let y = 0; y < height; y += 1) {
    let first = -1;
    let last = -1;
    for (let x = 0; x < width; x += 1) {
      if (alphaAt(x, y) > 8) {
        if (first < 0) first = x;
        last = x;
      }
    }
    rows.push({ y, first, last });
    if (first >= 0) {
      minX = Math.min(minX, first);
      maxX = Math.max(maxX, last);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  const bottomRun = rows.filter((row) => row.first >= 0 && row.y >= maxY - 40);
  return {
    file: path.basename(file),
    canvas: `${width}x${height}`,
    alpha: channels === 4 ? 'yes' : 'no',
    bbox: { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 },
    subjectCenterX: (minX + maxX) / 2,
    bottomY: maxY,
    bottomGap: height - 1 - maxY,
    bottomRows: bottomRun.filter((_, index) => index % 8 === 0).map((row) => ({
      y: row.y,
      width: row.last - row.first + 1,
      left: row.first,
      right: row.last,
      center: Math.round((row.first + row.last) / 2),
    })),
    sideGaps: { left: minX, right: width - 1 - maxX, top: minY },
  };
}

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Usage: node scripts/measure-sprite.mjs <file.png> [...]');
  process.exit(1);
}
for (const file of files) {
  const png = decodePng(await readFile(file));
  console.log(JSON.stringify(measure(file, png), null, 2));
}
