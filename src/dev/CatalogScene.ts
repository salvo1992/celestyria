import Phaser from 'phaser';
import type { BuildingTypeId } from '../game/core/types';
import { BUILDINGS } from '../game/config/buildings';
import { gridToScreen } from '../game/world/grid';
import { ART_SCALE, paintBuilding, paintCitizen, paintTreeSprite, paintBushSprite, paintRockSprite } from '../game/rendering/art';

/**
 * Development-only visual catalogue.
 *
 * Shows every building, every implemented level, actors in front of and behind
 * a structure, vegetation, roads, water, shadows and a day/night switch. It is
 * not part of the commercial build: App mounts it only in DEV.
 */

const ROLES = ['farmer', 'farmerWoman', 'merchant', 'artisan', 'woodcutter', 'miner', 'builder', 'monk', 'child', 'guard'];

interface Walker {
  image: Phaser.GameObjects.Image;
  role: string;
  range: { x0: number; x1: number; y0: number; y1: number };
  t: number;
  speed: number;
  frame: number;
  frameAt: number;
}

export class CatalogScene extends Phaser.Scene {
  private walkers: Walker[] = [];
  private elapsed = 0;

  constructor() {
    super('catalog');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#20364a');
    this.cameras.main.setBounds(-400, -600, 4000, 5600);
    this.fitSheet();
    this.scale.on('resize', () => this.fitSheet());
    this.ensureTextures();
    this.drawGround();
    this.drawBuildings();
    this.drawCast();
    this.drawWaterAndRoads();
    this.spawnWalkers();
    this.drawLabels();
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) {
        const cam = this.cameras.main;
        cam.scrollX -= (pointer.x - pointer.prevPosition.x) / cam.zoom;
        cam.scrollY -= (pointer.y - pointer.prevPosition.y) / cam.zoom;
      }
    });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      const cam = this.cameras.main;
      cam.setZoom(Phaser.Math.Clamp(cam.zoom - dy * 0.0008, 0.3, 2));
    });
  }

  private fitSheet(): void {
    const cam = this.cameras.main;
    const zoom = Math.min(this.scale.width / 3000, this.scale.height / 4900);
    cam.setZoom(Phaser.Math.Clamp(zoom, 0.14, 0.9));
    cam.centerOn(1350, 2350);
  }

  private ensureTextures(): void {
    const beds = ['palace', 'house', 'paddy', 'lumber', 'quarry', 'warehouse', 'market', 'temple', 'lantern', 'sakura', 'pond'] as BuildingTypeId[];
    for (const type of beds) {
      for (let level = 1; level <= 5; level += 1) {
        const art = paintBuilding(type, level);
        const key = `cat_${type}_${level}`;
        if (!this.textures.exists(key)) this.textures.addCanvas(key, art.canvas);
      }
    }
    ROLES.forEach((role) => {
      const key = `cat_${role}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, paintCitizen(role, 0));
    });
    (['sakura', 'pine', 'bamboo', 'common'] as const).forEach((kind, i) => {
      const key = `cat_tree_${kind}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, paintTreeSprite(kind, i % 4));
    });
    for (let i = 0; i < 3; i += 1) {
      const bush = `cat_bush_${i}`;
      if (!this.textures.exists(bush)) this.textures.addCanvas(bush, paintBushSprite(i));
      const rock = `cat_rock_${i}`;
      if (!this.textures.exists(rock)) this.textures.addCanvas(rock, paintRockSprite(i));
    }
  }

  private drawGround(): void {
    const g = this.add.graphics().setDepth(-9000);
    // A continuous pasture under the whole sheet: nothing floats in the void.
    g.fillStyle(0x6fae50, 1);
    g.fillRect(-1200, -800, 5600, 5400);
    for (let i = 0; i < 2600; i += 1) {
      const x = -1100 + Math.random() * 5300;
      const y = -700 + Math.random() * 5200;
      g.lineStyle(1, i % 3 ? 0x5d9c44 : 0x83c15f, 0.18);
      g.lineBetween(x, y, x + 1.4, y - 4);
    }
    for (let i = 0; i < 220; i += 1) {
      g.fillStyle(i % 2 ? 0x7cbd5b : 0x609d45, 0.06);
      g.fillEllipse(-1000 + Math.random() * 5000, -600 + Math.random() * 5000, 90 + Math.random() * 190, 40 + Math.random() * 80);
    }
  }

  private addBuilding(type: BuildingTypeId, level: number, x: number, y: number, label: string): void {
    const art = paintBuilding(type, level);
    const key = `cat_${type}_${level}`;
    this.add
      .image(x, y, key)
      .setOrigin(art.originX, art.originY)
      .setScale(1 / ART_SCALE)
      .setDepth(y);
    this.add
      .text(x, y + 48, label, { fontFamily: 'Georgia, serif', fontSize: '46px', color: '#0d2a20' })
      .setOrigin(0.5, 0)
      .setDepth(80000);
  }

  private drawBuildings(): void {
    const bed = (type: BuildingTypeId, rowY: number, startX: number, step: number, levels = 5) => {
      for (let level = 1; level <= levels; level += 1) {
        this.addBuilding(type, level, startX + (level - 1) * step, rowY, `${type} L${level}`);
      }
    };
    bed('palace', 420, 350, 560);
    bed('house', 1150, 300, 430);
    bed('paddy', 1800, 300, 430);
    bed('temple', 2450, 400, 490);
    const singles: BuildingTypeId[] = ['lumber', 'quarry', 'warehouse', 'market', 'lantern', 'sakura', 'pond'];
    singles.forEach((type, i) => {
      this.addBuilding(type, 1, 300 + i * 360, 3250, type);
    });
  }

  private drawCast(): void {
    // Characters walk in two lanes: one behind the hall, one in front of it.
    this.addBuilding('house', 3, 750, 4020, 'depth test');
    this.addBuilding('palace', 3, 1450, 4320, 'occlusion test');
    // Vegetation, rocks and bushes frame the sheet.
    let i = 0;
    for (const kind of ['sakura', 'pine', 'bamboo', 'common'] as const) {
      for (let v = 0; v < 3; v += 1) {
        const x = 1950 + (i % 4) * 170;
        const y = 3180 + Math.floor(i / 4) * 190;
        const key = `cat_tree_${kind}`;
        const art = paintTreeSprite(kind, v);
        if (!this.textures.exists(`${key}_${v}`)) this.textures.addCanvas(`${key}_${v}`, art);
        this.add.image(x, y, `${key}_${v}`).setOrigin(0.5, 0.94).setScale(0.9).setDepth(y);
        i += 1;
      }
    }
    for (let k = 0; k < 3; k += 1) {
      this.add.image(2100 + k * 100, 2950, `cat_rock_${k}`).setOrigin(0.5, 0.94).setDepth(2950);
      this.add.image(2100 + k * 100, 3720, `cat_bush_${k}`).setOrigin(0.5, 0.94).setDepth(3720);
    }
  }

  private drawWaterAndRoads(): void {
    const g = this.add.graphics().setDepth(-8000);
    // A decorative pond, bottom right of the sheet.
    const cx = 2350;
    const cy = 4180;
    g.fillStyle(0xcdb98c, 0.9);
    g.fillEllipse(cx, cy, 420, 210);
    g.fillStyle(0x2f7f95, 1);
    g.fillEllipse(cx, cy, 380, 180);
    for (let i = 0; i < 26; i += 1) {
      g.lineStyle(1, 0xbfeff7, 0.4);
      g.lineBetween(cx - 150 + Math.random() * 300, cy - 60 + Math.random() * 120, cx - 140 + Math.random() * 300, cy - 58 + Math.random() * 120);
    }
    // Road strip, bottom left.
    g.fillStyle(0x8f7b58, 1);
    g.fillRect(240, 4270, 760, 90);
    g.fillStyle(0xb9a27a, 1);
    g.fillRect(240, 4278, 760, 74);
    for (let x = 240; x < 1000; x += 76) {
      g.lineStyle(1, 0x8f7b58, 0.6);
      g.lineBetween(x, 4278, x, 4352);
    }
    this.add
      .text(cx, cy + 130, 'water', { fontFamily: 'Georgia, serif', fontSize: '40px', color: '#0b2a1d' })
      .setOrigin(0.5)
      .setDepth(80000);
    this.add
      .text(620, 4380, 'road', { fontFamily: 'Georgia, serif', fontSize: '40px', color: '#0b2a1d' })
      .setOrigin(0.5)
      .setDepth(80000);
  }

  private spawnWalkers(): void {
    ROLES.forEach((role, index) => {
      const key = `cat_${role}`;
      const image = this.add.image(0, 0, key).setOrigin(0.5, 1).setScale(0.42).setDepth(1000);
      const behind = index % 2 === 0;
      this.walkers.push({
        image,
        role,
        range: behind
          ? { x0: 480, x1: 1040, y0: 3740, y1: 3950 }
          : { x0: 1080, x1: 1900, y0: 4120, y1: 4460 },
        t: index / ROLES.length,
        speed: 0.014 + index * 0.0012,
        frame: 0,
        frameAt: 0,
      });
    });
  }

  private drawLabels(): void {
    const heading = (x: number, y: number, text: string) =>
      this.add
        .text(x, y, text, { fontFamily: 'Georgia, serif', fontSize: '64px', color: '#0b2a1d' })
        .setOrigin(0.5)
        .setDepth(80000);
    heading(1350, 40, 'Buildings and levels 1–5');
    heading(1350, 3620, 'Characters, vegetation, water, roads and depth');
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.elapsed += dt;
    for (const walker of this.walkers) {
      walker.t += walker.speed * dt;
      if (walker.t > 1) walker.t = 0;
      const x = walker.range.x0 + (walker.range.x1 - walker.range.x0) * walker.t;
      const y = walker.range.y0 + (walker.range.y1 - walker.range.y0) * walker.t;
      walker.image.setPosition(x, y);
      // Depth from the feet: the same rule as the city scene.
      walker.image.setDepth(y);
      walker.image.setFlipX(walker.t > 0.5);
      walker.frameAt += dt;
      if (walker.frameAt > 0.22) {
        walker.frameAt = 0;
        walker.frame = (walker.frame + 1) % 2;
        const nextKey = `cat_${walker.role}`;
        if (this.textures.exists(nextKey)) walker.image.setTexture(nextKey);
      }
    }
  }
}

let catalogGame: Phaser.Game | null = null;

export function createCatalogGame(parent: HTMLElement): Phaser.Game {
  catalogGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#20364a',
    scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth, height: parent.clientHeight },
    render: { antialias: true },
    audio: { noAudio: true },
    scene: [CatalogScene],
  });
  return catalogGame;
}


