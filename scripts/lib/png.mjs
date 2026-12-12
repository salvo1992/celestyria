/**
 * Small PNG reader for the asset pipeline. No external dependency, so the
 * importing scripts stay independent from any tool or service.
 *
 * readHeader() is cheap and only parses IHDR + the transparency chunks.
 * decodePng() inflates the pixels for the alpha measurements.
 */
import { inflateSync } from 'node:zlib';

export const PNG_SIGNATURE = 0x89504e47;

/** Read size, colour type and transparency without inflating the pixels. */
export function readHeader(buffer) {
  if (buffer.length < 33 || buffer.readUInt32BE(0) !== PNG_SIGNATURE) {
    throw new Error('Not a PNG file');
  }
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  const bitDepth = buffer[24];
  const colorType = buffer[25];
  let offset = 8;
  let hasTransparencyChunk = false;
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    if (type === 'tRNS') hasTransparencyChunk = true;
    if (type === 'IEND') break;
    offset += 12 + length;
  }
  // Colour type 6 is RGBA, 4 is grey + alpha, 3 is palette (alpha via tRNS).
  const alphaChannel = colorType === 6 || colorType === 4;
  return {
    width,
    height,
    bitDepth,
    colorType,
    hasTransparency: alphaChannel || hasTransparencyChunk,
    bytesPerPixel: colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : 1,
  };
}

export function decodePng(buffer) {
  if (buffer.readUInt32BE(0) !== PNG_SIGNATURE) throw new Error('Not a PNG');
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

/**
 * Bounding box, bottom tip and base width of a sprite.
 *
 * The bottom tip of an isometric building sits on the front corner of its
 * footprint. When the artist did not centre that tip, the sprite slides
 * sideways on the plot: `anchor` reports the correction in source pixels.
 */
export function measureSprite(png) {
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
  const bottomRows = rows.filter((row) => row.first >= 0 && row.y >= maxY - 40);
  const lastRow = rows[maxY] ?? { first: 0, last: 0 };
  const tipX = Math.round((lastRow.first + lastRow.last) / 2);
  const baseRow = rows[Math.max(minY, maxY - 12)] ?? lastRow;
  return {
    canvas: { width, height },
    bbox: { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 },
    alpha: channels === 4,
    subjectCenterX: (minX + maxX) / 2,
    bottomY: maxY,
    bottomGap: height - 1 - maxY,
    tipX,
    tipOffsetX: tipX - width / 2,
    baseWidth: baseRow.last - baseRow.first + 1,
    baseWidthRatio: (baseRow.last - baseRow.first + 1) / width,
    bottomRows: bottomRows
      .filter((_, index) => index % 8 === 0)
      .map((row) => ({
        y: row.y,
        width: row.last - row.first + 1,
        left: row.first,
        right: row.last,
        center: Math.round((row.first + row.last) / 2),
      })),
    sideGaps: { left: minX, right: width - 1 - maxX, top: minY },
  };
}

/**
 * World-pixel offset that moves the sprite so its measured bottom tip lands on
 * the footprint front corner. Source density 2 means 1 world px = 2 source px.
 */
export function anchorOffset(measure, density = 2) {
  return {
    x: Math.round((-measure.tipOffsetX / density) * 10) / 10,
    y: Math.round((measure.bottomGap / density) * 10) / 10,
  };
}
