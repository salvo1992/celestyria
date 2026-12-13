#!/usr/bin/env node
/**
 * Build a small animated GIF from a folder of PNG frames.
 *
 * Used only for the Phase 1.3.9 visual checks: the cloud VM has no ffmpeg, so
 * the motion of the boats and of the walk cycle is recorded as PNG frames by
 * the browser and assembled here. No dependency is added to the game.
 *
 * Usage: node scripts/make-gif.mjs <frames-dir> <out.gif> [scale] [delayCs]
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { decodePng } from './lib/png.mjs';

function luminance(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/** 6 x 6 x 6 cube, 216 colours plus a dark end. Stable between frames. */
function palette() {
  const table = Buffer.alloc(256 * 3);
  let index = 0;
  for (let r = 0; r < 6; r += 1) {
    for (let g = 0; g < 6; g += 1) {
      for (let b = 0; b < 6; b += 1) {
        table[index * 3] = Math.round((r * 255) / 5);
        table[index * 3 + 1] = Math.round((g * 255) / 5);
        table[index * 3 + 2] = Math.round((b * 255) / 5);
        index += 1;
      }
    }
  }
  for (; index < 256; index += 1) {
    const grey = Math.round(((index - 216) * 255) / 39);
    table[index * 3] = grey;
    table[index * 3 + 1] = grey;
    table[index * 3 + 2] = grey;
  }
  return table;
}

function quantize(pixel) {
  const level = (value) => Math.max(0, Math.min(5, Math.round((value / 255) * 5)));
  return level(pixel[0]) * 36 + level(pixel[1]) * 6 + level(pixel[2]);
}

function bitsPush(bits, value, size) {
  for (let i = 0; i < size; i += 1) bits.push((value >> i) & 1);
}

function lzwEncode(indices, minCodeSize) {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let nextCode = endCode + 1;
  let codeSize = minCodeSize + 1;
  const bits = [];
  const emit = (code) => bitsPush(bits, code, codeSize);
  emit(clearCode);
  let dictionary = new Map();
  let prefix = null;
  for (const value of indices) {
    if (prefix === null) {
      prefix = value;
      continue;
    }
    const key = `${prefix},${value}`;
    if (dictionary.has(key)) {
      prefix = dictionary.get(key);
      continue;
    }
    emit(prefix);
    dictionary.set(key, nextCode);
    nextCode += 1;
    // The decoder's table lags one entry behind the encoder, so the wider
    // code is needed one entry later than the naive threshold.
    if (nextCode === (1 << codeSize) + 1) {
      if (codeSize < 12) codeSize += 1;
      else {
        emit(clearCode);
        dictionary = new Map();
        nextCode = endCode + 1;
        codeSize = minCodeSize + 1;
      }
    }
    prefix = value;
  }
  if (prefix !== null) emit(prefix);
  emit(endCode);
  const bytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let value = 0;
    for (let bit = 0; bit < 8; bit += 1) value |= (bits[i + bit] ?? 0) << bit;
    bytes.push(value);
  }
  return Buffer.from(bytes);
}

function subBlocks(data) {
  const out = [];
  for (let i = 0; i < data.length; i += 255) {
    const chunk = data.subarray(i, i + 255);
    out.push(Buffer.from([chunk.length]), chunk);
  }
  out.push(Buffer.from([0]));
  return Buffer.concat(out);
}

function main() {
  const [, , inputDir, output, scaleArg, delayArg] = process.argv;
  if (!inputDir || !output) {
    console.error('Usage: node scripts/make-gif.mjs <frames-dir> <out.gif> [scale] [delayCs]');
    process.exit(1);
  }
  const scale = Number(scaleArg ?? 2);
  const delay = Number(delayArg ?? 10);
  const files = readdirSync(inputDir)
    .filter((file) => file.endsWith('.png'))
    .sort();
  if (!files.length) throw new Error('No PNG frames');
  const frames = files.map((file) => decodePng(readFileSync(path.join(inputDir, file))));
  const width = Math.floor(frames[0].width / scale);
  const height = Math.floor(frames[0].height / scale);
  const table = palette();
  const out = [];
  out.push(Buffer.from('GIF89a', 'ascii'));
  const lsd = Buffer.alloc(7);
  lsd.writeUInt16LE(width, 0);
  lsd.writeUInt16LE(height, 2);
  lsd[4] = 0xf7; // global table, 256 entries, 8 bit colour
  lsd[5] = 0;
  lsd[6] = 0;
  out.push(lsd, table);
  out.push(Buffer.from([0x21, 0xff, 0x0b]), Buffer.from('NETSCAPE2.0', 'ascii'), Buffer.from([0x03, 0x01, 0x00, 0x00, 0x00]));
  for (const frame of frames) {
    const gce = Buffer.from([0x21, 0xf9, 0x04, 0x04, 0x0a, 0x00, 0x00, 0x00]);
    gce[4] = delay & 0xff;
    gce[5] = (delay >> 8) & 0xff;
    out.push(gce);
    const descriptor = Buffer.alloc(10);
    descriptor[0] = 0x2c;
    descriptor.writeUInt16LE(0, 1);
    descriptor.writeUInt16LE(0, 3);
    descriptor.writeUInt16LE(width, 5);
    descriptor.writeUInt16LE(height, 7);
    descriptor[9] = 0;
    out.push(descriptor);
    const indices = new Uint8Array(width * height);
    const { width: sourceWidth, channels, pixels } = frame;
    let index = 0;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const sx = x * scale;
        const sy = y * scale;
        const offset = (sy * sourceWidth + sx) * channels;
        const pixel = [pixels[offset], pixels[offset + 1], pixels[offset + 2]];
        indices[index] = quantize(pixel);
        index += 1;
      }
    }
    out.push(Buffer.from([0x08]));
    out.push(subBlocks(lzwEncode(indices, 8)));
    void luminance;
  }
  out.push(Buffer.from([0x3b]));
  const buffer = Buffer.concat(out);
  writeFileSync(output, buffer);
  console.log(`${frames.length} frames, ${width}x${height}, ${(buffer.length / 1024).toFixed(1)} kB -> ${output}`);
}

main();
