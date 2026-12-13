/**
 * Derives the icon set, PWA images and PDF logo export from the approved
 * master SVG. The geometry is never altered: the mark is only cropped from
 * the master (documented in assets/brand/DERIVAZIONI.md).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const brandDir = path.join(root, 'public', 'brand');
const iconsDir = path.join(root, 'public', 'icons');

const ivory = '#FAF5E9';
const bosco = '#203D32';

async function main() {
  await fs.mkdir(iconsDir, { recursive: true });

  const mark = await fs.readFile(path.join(brandDir, 'mark-celestyria.svg'), 'utf8');
  const logo = await fs.readFile(path.join(brandDir, 'logo-celestyria.svg'), 'utf8');

  // Favicon: master mark, untouched, on an ivory tile.
  const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="12" fill="${ivory}"/>
  <g transform="translate(4.8 8) scale(0.33)">${inner(mark)}</g>
</svg>`;
  await fs.writeFile(path.join(brandDir, 'favicon.svg'), favicon);

  const sizes: Array<[string, number, number]> = [
    ['icon-32.png', 32, 0],
    ['icon-192.png', 192, 0],
    ['icon-512.png', 512, 0],
    ['apple-touch-icon.png', 180, 0.16],
    ['icon-maskable-512.png', 512, 0.24],
    ['icon-adaptive-432.png', 432, 0.24],
  ];

  const tileSvg = (padding: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${bosco}"/>
  <g transform="translate(${12 + padding * 8} ${30 - padding * 2}) scale(${0.55 - padding})">${inner(mark)}</g>
</svg>`;

  for (const [file, size, padding] of sizes) {
    const svg = tileSvg(padding);
    await sharp(Buffer.from(svg)).resize(size, size, { fit: 'contain' }).png().toFile(path.join(iconsDir, file));
  }

  // App icon on ivory for stores / splash.
  const storeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${ivory}"/>
  <g transform="translate(17 20) scale(0.44)">${inner(mark)}</g>
</svg>`;
  await sharp(Buffer.from(storeSvg)).resize(1024, 1024).png().toFile(path.join(iconsDir, 'store-1024.png'));

  // PDF / print exports of the full master (transparent + ivory sheet).
  await sharp(Buffer.from(logo), { density: 600 })
    .resize({ width: 1600 })
    .png()
    .toFile(path.join(brandDir, 'logo-celestyria-1600.png'));
  await sharp(Buffer.from(logo), { density: 900 })
    .resize({ width: 3200 })
    .png()
    .toFile(path.join(brandDir, 'logo-celestyria-3200.png'));

  const logoIvory = await fs.readFile(path.join(brandDir, 'logo-celestyria-avorio.svg'), 'utf8');
  await sharp(Buffer.from(logoIvory), { density: 600 })
    .resize({ width: 1600 })
    .jpeg({ quality: 92 })
    .toFile(path.join(brandDir, 'logo-celestyria-avorio-1600.jpg'));

  // Social share card (1200x630) built from the avorio master.
  const og = await sharp(Buffer.from(logoIvory), { density: 600 })
    .resize({ width: 820 })
    .png()
    .toBuffer();
  const ogCanvas = sharp({
    create: { width: 1200, height: 630, channels: 4, background: ivory },
  });
  await ogCanvas
    .composite([{ input: og, gravity: 'center' }])
    .png()
    .toFile(path.join(brandDir, 'og-celestyria.png'));

  console.log('[icons] generated: favicon, PWA icons, store icon, PDF logo, OG card');
}

function inner(svg: string): string {
  return svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
}

main().catch((error) => {
  console.error('[icons] failed', error);
  process.exit(1);
});
