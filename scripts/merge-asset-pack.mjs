#!/usr/bin/env node
/**
 * Merge an incoming asset pack into public/assets/asset-pack.json.
 * Existing images and bindings stay untouched unless a binding has the same
 * category + id + level (and state, when present). Those are replaced.
 *
 * Usage: node scripts/merge-asset-pack.mjs <incoming-pack.json> [target.json]
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const incomingPath = process.argv[2];
const targetPath = process.argv[3] ?? 'public/assets/asset-pack.json';
if (!incomingPath) {
  console.error('Usage: node scripts/merge-asset-pack.mjs <incoming-pack.json> [target.json]');
  process.exit(1);
}

const incoming = JSON.parse(await readFile(incomingPath, 'utf8'));
let target = { version: 1, images: [], bindings: [] };
try {
  target = JSON.parse(await readFile(targetPath, 'utf8'));
} catch {
  // No pack yet: the incoming pack becomes the base.
}

const bindingKey = (b) =>
  [b.category, b.id, b.level ?? '', b.civ ?? '', b.season ?? '', b.state ?? ''].join('|');

const images = new Map((target.images ?? []).map((image) => [image.key, image]));
for (const image of incoming.images ?? []) images.set(image.key, image);

const bindings = new Map((target.bindings ?? []).map((binding) => [bindingKey(binding), binding]));
let replaced = 0;
for (const binding of incoming.bindings ?? []) {
  const key = bindingKey(binding);
  if (bindings.has(key)) replaced += 1;
  bindings.set(key, binding);
}

const merged = {
  ...target,
  version: incoming.version ?? target.version ?? 1,
  images: [...images.values()],
  bindings: [...bindings.values()],
};

await mkdir(path.dirname(targetPath), { recursive: true });
await writeFile(targetPath, `${JSON.stringify(merged, null, 2)}\n`);
console.log(
  `Merged ${incomingPath} into ${targetPath}: ${merged.images.length} images, ` +
    `${merged.bindings.length} bindings (${replaced} replaced).`,
);
