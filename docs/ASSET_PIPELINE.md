# Asset pipeline — importing a pack

The pipeline is plain Node and has no dependency on any editor, service or
account. A producer delivers a folder with PNG files and a small JSON file; the
script validates it, merges it and writes a report.

## 1. What a pack contains

```
my-pack/
  public/assets/asset-pack.json
  public/assets/buildings/paddy_l1_v1.png
  public/assets/buildings/paddy_l2_v1.png
  …
```

`asset-pack.json`:

```json
{
  "version": 1,
  "images": [{ "key": "paddy_l1", "url": "buildings/paddy_l1_v1.png" }],
  "bindings": [
    {
      "category": "building",
      "id": "paddy",
      "level": 1,
      "textureKey": "paddy_l1",
      "sourceDensity": 2,
      "origin": { "x": 0.5, "y": 1 },
      "offset": { "x": 0, "y": 4 }
    }
  ]
}
```

Image URLs are relative to the pack file. The engine resolves them once, so the
same absolute address is used by the preload, the texture cache and the memory
ledger.

## 2. Import

```bash
# 1. Look first: validate and report, change nothing.
node scripts/merge-asset-pack.mjs my-pack/public/assets/asset-pack.json --dry-run

# 2. Copy the images, then merge for real.
cp -r my-pack/public/assets/buildings/* public/assets/buildings/
node scripts/merge-asset-pack.mjs my-pack/public/assets/asset-pack.json

# 3. Measure the new sprites and set the offsets.
node scripts/measure-sprite.mjs public/assets/buildings/paddy_*.png --compact

# 4. Check the plot fit in the browser.
#    http://localhost:3003/?dev=fit
```

The merge writes `public/assets/asset-pack.json.report.txt` with the validated
images, their size, their alpha channel, the warnings and the errors.

## 3. What the script checks

| Check | Behaviour |
| --- | --- |
| JSON shape | `images` and `bindings` arrays are required |
| Image file | must exist under `--asset-dir` and be a readable PNG |
| Image size | reported; above 4096 px is a warning |
| Transparency | a building, character or decoration without alpha is a warning |
| Duplicate image key | error |
| Duplicate binding | error |
| Existing binding | error unless `--allow-overwrite` |
| Unknown category | error |
| Unknown id | error, checked against `scripts/lib/asset-ids.json` |
| Binding without image | error |
| Level outside 1–10 | error |
| Variant below 1 | error |
| `origin` outside 0–1, bad `offset`, bad `visualScale` | error |

Exit codes: `0` ok, `1` bad usage, `2` validation errors. A rejected pack is
never written.

## 4. Backup and rollback

Every real merge copies the previous configuration to
`public/assets/backups/asset-pack-<timestamp>.json` before writing.

```bash
node scripts/merge-asset-pack.mjs --restore public/assets/backups/asset-pack-2026-12-12T18-00-00-000Z.json
```

A backup that is not valid JSON is refused, so a corrupt file cannot replace a
good pack.

## 5. Options

```
--target <file>       pack to update        (default public/assets/asset-pack.json)
--asset-dir <dir>     folder of the images  (default the target folder)
--dry-run             validate and report, change nothing
--allow-overwrite     replace a binding that already exists
--restore <file>      copy a backup back over the target and exit
--backup-dir <dir>    where backups go      (default <target dir>/backups)
--no-backup           skip the backup (not recommended)
--report <file>       report path           (default <target>.report.txt)
--no-report           do not write the report file
--suggest-anchors     measure every building sprite and print the offsets
```

## 6. Slots reserved for the next packs

`FUTURE_PACKS` in `src/game/rendering/assets.ts` lists the category, id and file
pattern of every announced pack (03 production, 04 civic, 05 landscape, 06
citizens, 07 levels 6–10, 08 Japanese civilisation). The engine accepts those
bindings today; no art is generated for them.

## 7. Tests

`tests/assetImport.test.ts` runs the real CLI in a temporary folder: dry-run,
merge, backup, rollback, conflict, overwrite and a corrupt backup. The test
suite is the contract of this document.
