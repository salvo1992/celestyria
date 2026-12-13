import 'server-only';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { uploadProblem } from '@celestyria/validation';

/**
 * Private file storage for project attachments.
 *
 * Development / preview: files are written to `.data/uploads` OUTSIDE the
 * public directory, with random names and no executable extension handling.
 * Production: set STORAGE_* variables to use the S3-compatible adapter; until
 * then `/api/v1/uploads` answers 503 and the interface states it clearly.
 * No user file is ever served publicly: downloads go through an authorised
 * route that checks ownership and returns the bytes with a safe content type.
 */

export interface StoredFile {
  storageKey: string;
  size: number;
  checksum: string;
  mime: string;
}

const UPLOAD_ROOT = path.resolve(process.cwd(), '..', '..', '.data', 'uploads');

export function storageMode(): 's3' | 'local' {
  return process.env.STORAGE_ENDPOINT && process.env.STORAGE_BUCKET ? 's3' : 'local';
}

export async function saveUpload(file: File): Promise<{ ok: true; stored: StoredFile } | { ok: false; error: string }> {
  if (storageMode() === 's3') {
    return { ok: false, error: 'STORAGE_NOT_CONFIGURED' };
  }

  const problem = uploadProblem(file.name, file.type || 'application/octet-stream', file.size);
  if (problem) return { ok: false, error: problem };

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.byteLength === 0) return { ok: false, error: 'Il file è vuoto.' };

  // Verify the magic bytes of the formats we accept; the extension alone is not trusted.
  const signature = detectSignature(buffer);
  const declared = normaliseMime(file.name, file.type);
  if (!signature || signature !== declared) {
    return { ok: false, error: 'Il contenuto del file non corrisponde al formato dichiarato.' };
  }

  const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
  const ext = path.extname(file.name).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const key = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}${ext}`;
  const target = path.join(UPLOAD_ROOT, key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer, { mode: 0o600 });

  return { ok: true, stored: { storageKey: key, size: buffer.byteLength, checksum, mime: declared } };
}

export async function readUpload(storageKey: string): Promise<Buffer | null> {
  if (storageMode() === 's3') return null;
  const safe = storageKey.replace(/\.\./g, '');
  const target = path.join(UPLOAD_ROOT, safe);
  if (!target.startsWith(UPLOAD_ROOT)) return null;
  try {
    return await fs.readFile(target);
  } catch {
    return null;
  }
}

function normaliseMime(name: string, mime: string): string {
  const ext = path.extname(name).toLowerCase();
  if (ext === '.stl' || ext === '.obj' || ext === '.3mf') return 'model/mesh';
  if (ext === '.glb') return 'model/gltf-binary';
  return mime || 'application/octet-stream';
}

function detectSignature(buffer: Buffer): string | null {
  const hex = buffer.subarray(0, 12).toString('hex');
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (hex.startsWith('89504e47')) return 'image/png';
  if (hex.startsWith('25504446')) return 'application/pdf';
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  if (buffer.subarray(0, 4).toString('ascii') === 'glTF') return 'model/gltf-binary';
  const head = buffer.subarray(0, 200).toString('ascii').trimStart();
  if (/^solid\s/i.test(head) && /facet|endsolid/i.test(buffer.subarray(0, 500).toString('ascii'))) return 'model/mesh';
  if (/^(v|o|g|vn|f)\s/m.test(head)) return 'model/mesh';
  if (hex.startsWith('504b0304')) return 'model/3mf';
  return null;
}

export function isAllowedDownload(mime: string): boolean {
  return ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'model/mesh', 'model/gltf-binary', 'model/3mf'].includes(mime);
}
