import { afterAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  bindingKey,
  mergePacks,
  restorePack,
  validatePack,
} from '../scripts/lib/asset-pack-tools.mjs';

/**
 * Import pipeline: validation, dry-run, backup and rollback.
 *
 * The CLI is executed for real against a temporary folder, so these tests cover
 * the same code path that a producer uses to deliver a pack.
 */

const ROOT = process.cwd();
const CLI = path.join(ROOT, 'scripts/merge-asset-pack.mjs');
const HOUSE = path.join(ROOT, 'public/assets/buildings/house_l1_v1.png');
const PALACE = path.join(ROOT, 'public/assets/buildings/palace_l1_v1.png');
const tempDirs: string[] = [];

async function sandbox(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'jade-pack-'));
  tempDirs.push(dir);
  await mkdir(path.join(dir, 'buildings'), { recursive: true });
  await copyFile(HOUSE, path.join(dir, 'buildings/house_l1_v1.png'));
  await copyFile(PALACE, path.join(dir, 'buildings/palace_l1_v1.png'));
  return dir;
}

async function basePack(dir: string): Promise<void> {
  await writeFile(
    path.join(dir, 'asset-pack.json'),
    `${JSON.stringify(
      {
        version: 1,
        images: [{ key: 'palace_l1', url: 'buildings/palace_l1_v1.png' }],
        bindings: [
          {
            category: 'building',
            id: 'palace',
            level: 1,
            textureKey: 'palace_l1',
            sourceDensity: 2,
            origin: { x: 0.5, y: 1 },
            offset: { x: 0, y: 4 },
          },
        ],
      },
      null,
      2,
    )}\n`,
  );
}

function incomingHouse(): unknown {
  return {
    version: 1,
    images: [{ key: 'house_l1', url: 'buildings/house_l1_v1.png' }],
    bindings: [
      {
        category: 'building',
        id: 'house',
        level: 1,
        textureKey: 'house_l1',
        sourceDensity: 2,
        origin: { x: 0.5, y: 1 },
        offset: { x: 2.5, y: 4 },
        visualScale: 0.96,
      },
    ],
  };
}

function runCli(args: string[], cwd: string): { status: number; stdout: string } {
  try {
    const stdout = execFileSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8' });
    return { status: 0, stdout };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string };
    return { status: failure.status ?? 1, stdout: failure.stdout ?? '' };
  }
}

afterAll(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('pack validation', () => {
  it('accepts a compatible pack', async () => {
    const dir = await sandbox();
    const result = await validatePack(incomingHouse(), {
      assetDir: dir,
      current: { version: 1, images: [], bindings: [] },
    });
    expect(result.errors).toEqual([]);
    expect(result.images[0].width).toBe(416);
    expect(result.images[0].hasTransparency).toBe(true);
  });

  it('finds a missing file', async () => {
    const dir = await sandbox();
    const pack = incomingHouse() as { images: { url: string }[] };
    pack.images[0].url = 'buildings/not_here.png';
    const result = await validatePack(pack, { assetDir: dir, current: { images: [], bindings: [] } });
    expect(result.errors.join(' ')).toMatch(/missing file/);
  });

  it('finds an unknown identifier and an unknown category', async () => {
    const dir = await sandbox();
    const pack = incomingHouse() as { bindings: { id: string; category: string }[] };
    pack.bindings[0].id = 'castel';
    expect((await validatePack(pack, { assetDir: dir, current: { images: [], bindings: [] } })).errors.join(' ')).toMatch(
      /unknown id "castel"/,
    );
    pack.bindings[0].id = 'house';
    pack.bindings[0].category = 'buildings';
    expect((await validatePack(pack, { assetDir: dir, current: { images: [], bindings: [] } })).errors.join(' ')).toMatch(
      /unknown category/,
    );
  });

  it('finds a binding that points to a missing image', async () => {
    const dir = await sandbox();
    const pack = incomingHouse() as { bindings: { textureKey: string }[] };
    pack.bindings[0].textureKey = 'house_l9';
    const result = await validatePack(pack, { assetDir: dir, current: { images: [], bindings: [] } });
    expect(result.errors.join(' ')).toMatch(/not in the pack images/);
  });

  it('refuses to overwrite an existing binding without permission', async () => {
    const dir = await sandbox();
    const current = {
      version: 1,
      images: [] as { key: string; url: string }[],
      bindings: [] as { category: string; id: string; level?: number; textureKey: string }[],
    };
    const first = await validatePack(incomingHouse(), { assetDir: dir, current });
    current.bindings = first.bindings;
    const again = await validatePack(incomingHouse(), { assetDir: dir, current });
    expect(again.errors.join(' ')).toMatch(/already exists/);
    const allowed = await validatePack(incomingHouse(), { assetDir: dir, current, allowOverwrite: true });
    expect(allowed.errors).toEqual([]);
  });

  it('rejects bad numbers in a binding', async () => {
    const dir = await sandbox();
    const pack = incomingHouse() as { bindings: Record<string, unknown>[] };
    pack.bindings[0].level = 0;
    pack.bindings[0].variant = 0;
    pack.bindings[0].origin = { x: 2, y: 1 };
    pack.bindings[0].visualScale = 1.4;
    const result = await validatePack(pack, { assetDir: dir, current: { images: [], bindings: [] } });
    expect(result.errors.join(' ')).toMatch(/level must be an integer/);
    expect(result.errors.join(' ')).toMatch(/variant must be an integer/);
    expect(result.errors.join(' ')).toMatch(/origin must be two numbers/);
    expect(result.errors.join(' ')).toMatch(/visualScale/);
  });

  it('merges without losing the current bindings', () => {
    const current = {
      version: 1,
      images: [{ key: 'palace_l1', url: 'p.png' }],
      bindings: [{ category: 'building', id: 'palace', level: 1, textureKey: 'palace_l1' }],
    };
    const incoming = {
      version: 1,
      images: [{ key: 'house_l1', url: 'h.png' }],
      bindings: [{ category: 'building', id: 'house', level: 1, textureKey: 'house_l1' }],
    };
    const validated = { bindings: incoming.bindings };
    const merged = mergePacks(current, incoming, validated);
    expect(merged.pack.images.map((image: { key: string }) => image.key)).toEqual(['palace_l1', 'house_l1']);
    expect(merged.pack.bindings.map(bindingKey)).toEqual([
      'building|palace|1|1||',
      'building|house|1|1||',
    ]);
    expect(merged.stats.bindingsAdded).toBe(1);
  });
});

describe('merge CLI', () => {
  it('dry-run validates and changes nothing', async () => {
    const dir = await sandbox();
    await basePack(dir);
    const before = await readFile(path.join(dir, 'asset-pack.json'), 'utf8');
    await writeFile(path.join(dir, 'incoming.json'), JSON.stringify(incomingHouse()));
    const result = runCli(
      ['incoming.json', '--target', 'asset-pack.json', '--asset-dir', '.', '--dry-run'],
      dir,
    );
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/dry-run/);
    expect(result.stdout).toMatch(/RESULT: ok/);
    const after = await readFile(path.join(dir, 'asset-pack.json'), 'utf8');
    expect(after).toBe(before);
    const files = await readdir(dir);
    expect(files).not.toContain('backups');
  });

  it('merges, keeps a backup and can roll back', async () => {
    const dir = await sandbox();
    await basePack(dir);
    const before = await readFile(path.join(dir, 'asset-pack.json'), 'utf8');
    await writeFile(path.join(dir, 'incoming.json'), JSON.stringify(incomingHouse()));
    const result = runCli(['incoming.json', '--target', 'asset-pack.json', '--asset-dir', '.'], dir);
    expect(result.status).toBe(0);
    const merged = JSON.parse(await readFile(path.join(dir, 'asset-pack.json'), 'utf8'));
    expect(merged.bindings).toHaveLength(2);
    expect(merged.images).toHaveLength(2);
    expect(await readFile(path.join(dir, 'asset-pack.json.report.txt'), 'utf8')).toMatch(/RESULT: ok/);

    const backups = await readdir(path.join(dir, 'backups'));
    expect(backups).toHaveLength(1);
    const restored = runCli(['--restore', path.join('backups', backups[0]), '--target', 'asset-pack.json'], dir);
    expect(restored.status).toBe(0);
    expect(await readFile(path.join(dir, 'asset-pack.json'), 'utf8')).toBe(before);
  });

  it('rejects a conflicting binding with exit code 2 and keeps the pack', async () => {
    const dir = await sandbox();
    await basePack(dir);
    const before = await readFile(path.join(dir, 'asset-pack.json'), 'utf8');
    const conflict = {
      version: 1,
      images: [{ key: 'palace_l1', url: 'buildings/palace_l1_v1.png' }],
      bindings: [{ category: 'building', id: 'palace', level: 1, textureKey: 'palace_l1', offset: { x: 99, y: 0 } }],
    };
    await writeFile(path.join(dir, 'conflict.json'), JSON.stringify(conflict));
    const result = runCli(['conflict.json', '--target', 'asset-pack.json', '--asset-dir', '.', '--no-report'], dir);
    expect(result.status).toBe(2);
    expect(result.stdout).toMatch(/already exists/);
    expect(await readFile(path.join(dir, 'asset-pack.json'), 'utf8')).toBe(before);
  });

  it('replaces a binding only with --allow-overwrite', async () => {
    const dir = await sandbox();
    await basePack(dir);
    const conflict = {
      version: 1,
      images: [{ key: 'palace_l1', url: 'buildings/palace_l1_v1.png' }],
      bindings: [{ category: 'building', id: 'palace', level: 1, textureKey: 'palace_l1', offset: { x: 99, y: 0 } }],
    };
    await writeFile(path.join(dir, 'conflict.json'), JSON.stringify(conflict));
    const result = runCli(
      ['conflict.json', '--target', 'asset-pack.json', '--asset-dir', '.', '--allow-overwrite', '--no-report'],
      dir,
    );
    expect(result.status).toBe(0);
    const merged = JSON.parse(await readFile(path.join(dir, 'asset-pack.json'), 'utf8'));
    expect(merged.bindings[0].offset).toEqual({ x: 99, y: 0 });
  });

  it('refuses to restore a corrupt backup', async () => {
    const dir = await sandbox();
    await basePack(dir);
    const before = await readFile(path.join(dir, 'asset-pack.json'), 'utf8');
    const bad = path.join(dir, 'bad.json');
    await writeFile(bad, '{ not json');
    await expect(restorePack(bad, path.join(dir, 'asset-pack.json'))).rejects.toBeTruthy();
    expect(await readFile(path.join(dir, 'asset-pack.json'), 'utf8')).toBe(before);
  });
});
