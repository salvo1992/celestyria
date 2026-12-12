import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Builds jade-dynasties-art-kit.zip from real engine output.
 *
 * Reference images are captured from the running game with the browser tools:
 *   docs/artkit/reference-sheet.png
 *   docs/artkit/graphics-test-day.png
 *   docs/artkit/graphics-test-night.png
 * The sample sprite is exported from the procedural painter
 * (public/assets/sample/palace_l1.png) and loaded back through the asset pack.
 *
 * Usage: node scripts/build-artkit.mjs
 */

const outDir = 'docs/artkit';
const kitDir = 'art-kit';
const kitName = 'jade-dynasties-art-kit.zip';

mkdirSync(kitDir, { recursive: true });

const samplePack = {
  version: 1,
  note: 'Working integration example: a real external PNG loaded through the asset pack. Swap the file with final art.',
  images: [{ key: 'sample_palace_l1', url: 'sample/palace_l1.png' }],
  bindings: [
    {
      category: 'building',
      id: 'palace',
      level: 1,
      textureKey: 'sample_palace_l1',
      sourceDensity: 1.5,
      origin: { x: 0.5, y: 1 },
      offset: { x: 0, y: 0 },
      label: 'Sample palace L1',
    },
  ],
};
writeFileSync('public/assets/asset-pack.example.json', `${JSON.stringify(samplePack, null, 2)}\n`);

const readme = `# Jade Dynasties — Art Kit (Phase 1.2)

Developed by The Viking of the Web.

This kit prepares external art production. The game is not yet finished art:
all current visuals are procedural placeholders with the correct size, pivot and
depth, ready to be replaced.

## Contents

- ASSET_MANIFEST.json — complete Dragon Dynasty catalogue, engine measurements,
  naming, priorities and memory budgets.
- docs/ASSET_REQUIREMENTS.md — exact sizes, pivots, light, shadows and acceptance.
- docs/ART_DIRECTION.md — style, palette, level language.
- docs/ASSET_NAMING.md — file naming contract.
- docs/SPRITE_INTEGRATION.md — runtime pack format and Asset Studio workflow.
- docs/ASSET_LICENSES.md — originality and licence record.
- docs/artkit/reference-sheet.png — isometric grid, footprint sizes, anchor and
  light guide, palette, building and character references, engine-generated.
- docs/artkit/graphics-test-day.png — every building and implemented level,
  ten citizen roles, vegetation, road and water, daylight.
- docs/artkit/graphics-test-night.png — the same scene at night.
- public/assets/sample/palace_l1.png — a real external PNG used to prove the
  pipeline.
- public/assets/asset-pack.example.json — minimal working pack. Copy it to
  public/assets/asset-pack.json and the game loads the sample over HTTP.
- README.md — this file.

## First delivery

Palace levels 1–5, house levels 1–5 (3 variants), paddy levels 1–5 plus growth
states, then level 1 of lumber, quarry, warehouse, market and temple. See the
manifest priority field.

## Non-negotiable rules

- Isometric 2:1, 96 × 48 world px per tile, source at 2× (192 × 96).
- Pivot 0.5 / 1.0 at the footprint front corner.
- No baked cast shadows; the shadow is a separate file.
- No grass painted under the building; no white matte; straight alpha.
- Lower case snake_case file names from ASSET_NAMING.md.

## Test a delivery

1. npm install, npm run dev.
2. Put files in public/assets/ and write asset-pack.json (see example).
3. Start a new dynasty. Missing entries use the procedural fallback.
4. Press Ctrl+Shift+A for Asset Studio; load a PNG to test pivot and scale.
5. Open /?dev=catalog for the graphics test scene.
6. npm test and npm run build.

Reference images were captured from the real engine at 1440 px width.
`;

writeFileSync(`${kitDir}/README.md`, readme);

const kitFiles = [
  'ASSET_MANIFEST.json',
  'docs/ART_DIRECTION.md',
  'docs/ASSET_REQUIREMENTS.md',
  'docs/ASSET_NAMING.md',
  'docs/SPRITE_INTEGRATION.md',
  'docs/ASSET_LICENSES.md',
  'docs/KNOWN_ISSUES.md',
  `${outDir}/reference-sheet.png`,
  `${outDir}/graphics-test-day.png`,
  `${outDir}/graphics-test-night.png`,
  'public/assets/sample/palace_l1.png',
  'public/assets/asset-pack.example.json',
  'docs/TEST_REPORT.md',
];

for (const file of kitFiles) {
  if (!existsSync(file)) throw new Error(`Missing kit file: ${file}`);
  const dest = `${kitDir}/${file}`;
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(file, dest);
}

execFileSync('rm', ['-f', kitName], { stdio: 'inherit' });
execFileSync('zip', ['-r', '-q', kitName, kitDir], { stdio: 'inherit' });
copyFileSync(kitName, `public/${kitName}`);

const size = readFileSync(kitName).length;
console.log(`art kit written: ${kitName} (${(size / 1024).toFixed(1)} kB)`);
