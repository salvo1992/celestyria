import Phaser from 'phaser';
import type { Building, GameState, Season } from '../core/types';
import { BUILDINGS } from '../config/buildings';
import { BUILD_ZONE, MAP_SIZE, terrainAt, tileKey } from '../world/terrain';
import {
  TILE_H,
  TILE_W,
  buildingAt,
  canPlaceRoad,
  checkPlacement,
  doorTile,
  findWalkPath,
  footprintCenter,
  gridToScreen,
  screenToTile,
} from '../world/grid';
import { useGameStore } from '../../store/gameStore';
import {
  ART_SCALE,
  paintBoat,
  paintBuilding,
  paintBushSprite,
  paintCitizen,
  paintFlowerSprite,
  paintGlow,
  paintGrassNoise,
  paintLilySprite,
  paintPetal,
  paintReedSprite,
  paintRockSprite,
  paintScaffold,
  paintSmoke,
  paintTreeSprite,
  paintTuftSprite,
} from './art';
import { emitFx, onFx, type FxEvent } from './bridge';
import { dayProgress, seasonOf } from '../simulation/economy';
import {
  assetRevision,
  availableVariants,
  resolveAsset,
  subscribeAssets,
  type AssetBinding,
  type AssetTime,
} from './assets';
import { applyPackFromCache, ensureBindingTexture, releaseTexture } from './assetLoader';
import { doorDepth, footprintFrontY } from './depth';
import { normaliseVariant, pickVariant } from './variants';
import { ENVIRONMENT_CATEGORIES, cachedPack, fetchAssetPack } from './preload';
import {
  TEXTURE_RELEASE_TARGET_MB,
  planTextureRelease,
  textureMemoryReport,
  trackedTextures,
} from './assetMemory';

const HW = TILE_W / 2;
const HH = TILE_H / 2;

interface BuildingView {
  image: Phaser.GameObjects.Image;
  scaffold?: Phaser.GameObjects.Image;
  shadow?: Phaser.GameObjects.Image;
  /** Small grass and flower props that soften the gap between houses. */
  garden?: Phaser.GameObjects.Image[];
  signature: string;
}

interface BuildingVisual {
  x: number;
  y: number;
  textureKey: string;
  frame?: string;
  originX: number;
  originY: number;
  scaleX: number;
  scaleY: number;
  frontY: number;
  external: boolean;
  binding?: AssetBinding;
}

interface AgentView {
  image: Phaser.GameObjects.Image;
  path: { x: number; y: number }[];
  index: number;
  speed: number;
  wait: number;
  groundY: number;
  pauseAtEnd: number;
  role: string;
  frame: number;
  frameCount: number;
  frameSec: number;
  frameAt: number;
}

interface Petal {
  image: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
}

const AGENT_ROLES = ['farmer', 'farmerWoman', 'merchant', 'artisan', 'woodcutter', 'miner', 'builder', 'monk', 'child', 'guard'] as const;

type Quality = 'low' | 'balanced' | 'high';

/** Visible job follows the building the citizen walks to. */
function roleForBuilding(type: string): string {
  switch (type) {
    case 'lumber':
      return 'woodcutter';
    case 'quarry':
      return 'miner';
    case 'market':
      return 'merchant';
    case 'temple':
      return 'monk';
    case 'warehouse':
      return 'artisan';
    case 'palace':
      return 'guard';
    case 'house':
      return Math.random() < 0.5 ? 'farmerWoman' : 'child';
    default:
      return 'farmer';
  }
}

/** Deterministic 0..1 noise for terrain and scenery placement. */
function hash2(x: number, y: number, salt = 0): number {
  let h = Math.imul(x + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(y + salt * 131, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class CityScene extends Phaser.Scene {
  private terrain!: Phaser.GameObjects.Graphics;
  private highlight!: Phaser.GameObjects.Graphics;
  private decorations: { image: Phaser.GameObjects.Image; phase: number; sway: boolean }[] = [];
  private groundProps: { image: Phaser.GameObjects.Image; phase: number }[] = [];
  private gridOverlay!: Phaser.GameObjects.Graphics;
  private roadsGfx!: Phaser.GameObjects.Graphics;
  private roadSignature = '';
  private waterRipples: Phaser.GameObjects.Ellipse[] = [];
  private fish: { body: Phaser.GameObjects.Ellipse; phase: number; x: number; y: number }[] = [];
  private lilies: { image: Phaser.GameObjects.Image; phase: number }[] = [];
  private buildingViews = new Map<string, BuildingView>();
  private agents: AgentView[] = [];
  private agentRouteIn = 0;
  private petals: Petal[] = [];
  private boats: { image: Phaser.GameObjects.Image; phase: number; speed: number }[] = [];
  private waterGlints: Phaser.GameObjects.Ellipse[] = [];
  private nightOverlay!: Phaser.GameObjects.Rectangle;
  private seasonOverlay!: Phaser.GameObjects.Rectangle;
  private glows: { image: Phaser.GameObjects.Image; buildingId: string }[] = [];
  private previewImage?: Phaser.GameObjects.Image;
  private previewKey = '';
  private unsubscribe?: () => void;
  private unsubscribeFx?: () => void;
  private lastSynced: GameState | null = null;
  private pointerStart: { x: number; y: number; scrollX: number; scrollY: number; moved: boolean; button: number } | null = null;
  private pinchDistance = 0;
  private lastRoadTile = '';
  private elapsed = 0;
  private gridShown = false;
  private unsubscribeAssets?: () => void;
  private visualTime: AssetTime = 'day';
  private visualSeason: string = 'spring';
  private zoomLimits = { min: 0.45, max: 1.8 };
  private pendingTextures = new Set<string>();
  /** Water tiles that share one animation timer. */
  private waterTiles: Phaser.GameObjects.Sprite[] = [];
  private waterFrames: string[] = [];
  private waterFrameIndex = 0;
  private waterTimer?: Phaser.Time.TimerEvent;
  /** Road tiles drawn with the external material, rebuilt when the network changes. */
  private roadTiles: Phaser.GameObjects.Image[] = [];
  /** Depth floor for a citizen standing on a door tile, by tile key. */
  private doorDepths = new Map<string, number>();
  /** Last simulation second each external texture was drawn, for the LRU. */
  private textureLastUsed = new Map<string, number>();
  private nextBudgetCheck = 0;
  private lastRelease = { released: 0, freedMegabytes: 0 };

  constructor() {
    super('city');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#1d3a4f');
    // Bindings and the essential textures are already in memory, so the pack
    // is applied before the terrain is drawn: grass, water, roads and scenery
    // use the real art on the first frame, never one frame later.
    const pack = cachedPack();
    if (pack) applyPackFromCache(this, pack);
    this.ensureTextures();
    this.spawnBackdrop();
    this.drawTerrain();
    this.spawnScenery();
    this.spawnWaterLife();
    this.spawnPetals();

    // Roads sit on the ground, under every building and citizen. They use the
    // procedural dirt look until PACK 05 delivers road art.
    this.roadsGfx = this.add.graphics().setDepth(-8900);

    this.highlight = this.add.graphics().setDepth(9000);
    this.nightOverlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x1b2a5c, 0)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(20000)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.seasonOverlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0xff92ba, 0)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(19999)
      .setBlendMode(Phaser.BlendModes.SOFT_LIGHT);

    const state = useGameStore.getState().game;
    this.cameras.main.setBounds(-2400, -900, 4800, 3400);
    this.frameCamera();
    this.time.delayedCall(0, () => this.frameCamera());

    this.setupInput();
    this.setupSync();
    this.unsubscribeAssets = subscribeAssets(() => this.refreshExternalArt());
    if (!pack) {
      void fetchAssetPack().then((loaded) => {
        if (!loaded) return;
        applyPackFromCache(this, loaded);
        this.refreshExternalArt();
      });
    }
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdownScene, this);
    if (state) this.syncState(state);
  }

  /**
   * Re-apply art after the Asset Studio or a new asset pack changes a binding.
   * The simulation state is untouched: only textures and pivots change.
   */
  private refreshExternalArt(): void {
    this.lastSynced = null;
    const state = useGameStore.getState().game;
    if (state) {
      this.syncBuildings(state);
      this.updateAgentTextures();
    }
  }

  /**
   * Keep the decoded art inside the memory budget for a long session.
   *
   * The preload only fetches what the save uses, and a level is added on
   * demand. A player who levels every building still touches the whole pack,
   * so old levels are released: the textures of the buildings and the scenery
   * on screen are pinned, and the least recently used of the rest go first.
   * Nothing reserved for Phase 2 is ever loaded, because nothing binds it.
   */
  private enforceTextureBudget(): void {
    if (this.elapsed < this.nextBudgetCheck) return;
    this.nextBudgetCheck = this.elapsed + 5;
    this.releaseUnusedTextures();
  }

  private releaseUnusedTextures(): void {
    const entries = trackedTextures();
    if (!entries.length) return;
    const pinned = new Set<string>();
    for (const view of this.buildingViews.values()) pinned.add(view.image.texture.key);
    if (this.previewImage?.visible) pinned.add(this.previewImage.texture.key);
    const pack = cachedPack();
    for (const binding of pack?.bindings ?? []) {
      if ((ENVIRONMENT_CATEGORIES as readonly string[]).includes(binding.category)) {
        pinned.add(binding.textureKey);
      }
    }
    const plan = planTextureRelease(
      entries.map((entry) => ({ ...entry, lastUsed: this.textureLastUsed.get(entry.key) ?? 0 })),
      { pinned, budgetBytes: TEXTURE_RELEASE_TARGET_MB * 1024 * 1024 },
    );
    for (const key of plan.release) {
      const entry = entries.find((item) => item.key === key);
      releaseTexture(this, key, entry?.url);
      this.textureLastUsed.delete(key);
    }
    if (plan.release.length) {
      this.lastRelease = {
        released: plan.release.length,
        freedMegabytes: Math.round((plan.freedBytes / (1024 * 1024)) * 100) / 100,
      };
    }
  }

  /** Dev harness: run the release step now and report the result. */
  trimTexturesNow(): { released: number; freedMegabytes: number; report: ReturnType<typeof textureMemoryReport> } {
    this.releaseUnusedTextures();
    return { ...this.lastRelease, report: textureMemoryReport() };
  }

  private initialZoom(): number {
    // Keep the whole 16x16 valley in view, but never zoom out so far that the
    // buildings become unreadable.
    const byWidth = this.scale.width / 1150;
    const byHeight = this.scale.height / 1000;
    return Phaser.Math.Clamp(Math.min(byWidth, byHeight), 0.5, 1.1);
  }

  /** Centre on the palace and fit the valley. Used at start and after resizes. */
  private frameCamera(center?: { x: number; y: number }): void {
    const cam = this.cameras.main;
    const state = useGameStore.getState().game;
    const palace = state?.buildings.find((b) => b.type === 'palace');
    const focus = center ?? (palace ? footprintCenter(palace.x, palace.y, 4, 4) : { x: 0, y: 900 });
    cam.setZoom(this.initialZoom());
    // The palace is the tallest sprite: lift the view a little so its roof is
    // not hidden under the top bar on short screens.
    const lift = (cam.height / cam.zoom) * 0.06;
    cam.centerOn(focus.x, focus.y - lift);
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.nightOverlay?.setSize(gameSize.width, gameSize.height);
    this.seasonOverlay?.setSize(gameSize.width, gameSize.height);
    // Keep the player's gaze, but refit the valley to the new aspect ratio.
    const cam = this.cameras.main;
    const center = { x: cam.midPoint.x, y: cam.midPoint.y };
    this.time.delayedCall(0, () => this.frameCamera(center));
  }

  /* -------------------------------------------------------------- */
  /* Textures                                                        */
  /* -------------------------------------------------------------- */

  private addCanvas(key: string, canvas: HTMLCanvasElement): void {
    if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas);
  }

  /**
   * Decorative world outside the playable diamond. Nothing here is simulated:
   * no collisions, no grid, no economy. It only stops the valley from looking
   * like a platform floating in a void.
   */
  private spawnBackdrop(): void {
    const center = gridToScreen(MAP_SIZE / 2, MAP_SIZE / 2);
    const far = this.add.graphics().setDepth(-30000).setScrollFactor(0.3);
    far.fillGradientStyle(0x18364a, 0x1c4356, 0x3d6a5c, 0x31604f, 1);
    far.fillRect(center.x - 4200, center.y - 2800, 8400, 3600);

    // Three mountain ranges with atmospheric falloff.
    const ranges = [
      { base: center.y - 980, color: 0x51747a, alpha: 0.55, peaks: 15, h: 330, span: 4200 },
      { base: center.y - 690, color: 0x426a63, alpha: 0.7, peaks: 13, h: 260, span: 3600 },
      { base: center.y - 430, color: 0x385c4e, alpha: 0.85, peaks: 11, h: 200, span: 3100 },
    ];
    for (const range of ranges) {
      far.fillStyle(range.color, range.alpha);
      far.beginPath();
      far.moveTo(center.x - range.span, range.base + 260);
      for (let i = 0; i <= range.peaks; i += 1) {
        const x = center.x - range.span + (range.span * 2 * i) / range.peaks;
        const peak = hash2(i, range.peaks, 3) * 0.55 + 0.45;
        far.lineTo(x - range.span / (range.peaks * 2), range.base + (1 - peak) * range.h);
        far.lineTo(x, range.base - peak * range.h * 0.18);
      }
      far.lineTo(center.x + range.span, range.base + 260);
      far.closePath();
      far.fillPath();
    }

    // Alpine snow on the nearest peaks.
    for (let i = 0; i < 11; i += 1) {
      const x = center.x - 3000 + (6000 * i) / 11;
      const peak = hash2(i, 13, 5);
      const top = center.y - 690 - peak * 120;
      far.fillStyle(0xe8f1ef, 0.22);
      far.beginPath();
      far.moveTo(x, top);
      far.lineTo(x + 26 + peak * 20, top + 30);
      far.lineTo(x - 22 - peak * 16, top + 34);
      far.closePath();
      far.fillPath();
    }

    // Forest line and rolling hills.
    far.fillStyle(0x2f5744, 0.85);
    far.fillEllipse(center.x - 1500, center.y - 210, 1700, 300);
    far.fillEllipse(center.x + 1350, center.y - 180, 2000, 330);
    for (let i = 0; i < 150; i += 1) {
      const x = center.x - 2600 + hash2(i, 61, 7) * 5200;
      const y = center.y - 430 + hash2(i, 62, 7) * 120;
      const h = 34 + hash2(i, 63, 7) * 66;
      far.fillStyle(i % 3 === 0 ? 0x2c5546 : 0x34604b, 0.9);
      far.fillTriangle(x, y - h, x - h * 0.36, y, x + h * 0.36, y);
    }

    // The river continues beyond the playable map, then fades into haze.
    const riverY = gridToScreen(0, 35.5).y;
    far.fillStyle(0x2b6d80, 0.75);
    far.beginPath();
    far.moveTo(center.x - 3400, riverY + 40);
    far.lineTo(center.x - 900, riverY - 40);
    far.lineTo(center.x + 3400, riverY + 30);
    far.lineTo(center.x + 3400, riverY + 190);
    far.lineTo(center.x - 3400, riverY + 220);
    far.closePath();
    far.fillPath();

    // Light atmospheric bands between the ranges.
    for (let i = 0; i < 4; i += 1) {
      far.fillStyle(0xbfe3df, 0.045);
      far.fillRect(center.x - 4200, center.y - 1200 + i * 240, 8400, 120);
    }

    // Ground haze at the horizon; drawn above mountains, below the map.
    const haze = this.add.graphics().setDepth(-29000).setScrollFactor(0.55);
    haze.fillGradientStyle(0xd8efe8, 0xd8efe8, 0x87b6a7, 0x87b6a7, 0);
    haze.fillRect(center.x - 3200, center.y - 420, 6400, 500);
  }

  private ensureTextures(): void {
    this.addCanvas('petal', paintPetal());
    this.addCanvas('smoke', paintSmoke());
    this.addCanvas('glow', paintGlow());
    this.addCanvas('grass_noise', paintGrassNoise());
    this.addCanvas('boat', paintBoat());
    for (let i = 0; i < 5; i++) this.addCanvas(`tree_sakura_${i}`, paintTreeSprite('sakura', i));
    for (let i = 0; i < 4; i++) this.addCanvas(`tree_pine_${i}`, paintTreeSprite('pine', i));
    for (let i = 0; i < 4; i++) this.addCanvas(`tree_bamboo_${i}`, paintTreeSprite('bamboo', i));
    for (let i = 0; i < 3; i++) this.addCanvas(`tree_common_${i}`, paintTreeSprite('common', i));
    for (let i = 0; i < 5; i++) this.addCanvas(`bush_${i}`, paintBushSprite(i));
    for (let i = 0; i < 6; i++) this.addCanvas(`flower_${i}`, paintFlowerSprite(i));
    for (let i = 0; i < 5; i++) this.addCanvas(`stone_${i}`, paintRockSprite(i));
    this.addCanvas('tuft', paintTuftSprite());
    this.addCanvas('reed', paintReedSprite());
    this.addCanvas('lily', paintLilySprite());
    for (const role of AGENT_ROLES) {
      this.addCanvas(`agent_${role}`, paintCitizen(role, 0));
      this.addCanvas(`agent_${role}_b`, paintCitizen(role, 1));
    }
  }

  private quality(): Quality {
    const q = useGameStore.getState().game?.settings?.graphicsQuality;
    return q === 'low' || q === 'high' ? q : 'balanced';
  }

  /* -------------------------------------------------------------- */
  /* Terrain                                                         */
  /* -------------------------------------------------------------- */

  private tilePoly(x: number, y: number): { x: number; y: number }[] {
    return [gridToScreen(x, y), gridToScreen(x + 1, y), gridToScreen(x + 1, y + 1), gridToScreen(x, y + 1)];
  }

  private drawTile(g: Phaser.GameObjects.Graphics, x: number, y: number, fill: number, alpha = 1): void {
    const pts = this.tilePoly(x, y);
    g.fillStyle(fill, alpha);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    g.lineTo(pts[1].x, pts[1].y);
    g.lineTo(pts[2].x, pts[2].y);
    g.lineTo(pts[3].x, pts[3].y);
    g.closePath();
    g.fillPath();
  }

  private drawTerrain(): void {
    const g = this.add.graphics().setDepth(-10000);
    this.terrain = g;

    // One continuous meadow base. No per-tile fills, so no chessboard.
    const mapPoly = [
      gridToScreen(0, 0),
      gridToScreen(MAP_SIZE, 0),
      gridToScreen(MAP_SIZE, MAP_SIZE),
      gridToScreen(0, MAP_SIZE),
    ];
    g.fillStyle(0x6fae50, 1);
    g.beginPath();
    g.moveTo(mapPoly[0].x, mapPoly[0].y);
    for (let i = 1; i < mapPoly.length; i++) g.lineTo(mapPoly[i].x, mapPoly[i].y);
    g.closePath();
    g.fillPath();

    // Fine meadow grain: small colour patches, then thousands of grass strokes.
    const patchColors = [0x83c15f, 0x609d45, 0x8ecb69, 0x578f3f, 0x9aab5c, 0x6da34c];
    for (let i = 0; i < 520; i += 1) {
      const tx = hash2(i, 1) * MAP_SIZE;
      const ty = hash2(i, 2) * MAP_SIZE;
      if (terrainAt(Math.floor(tx), Math.floor(ty)) === 'water') continue;
      const c = gridToScreen(tx, ty);
      const rx = 8 + hash2(i, 3) * 20;
      g.fillStyle(patchColors[i % patchColors.length], 0.012 + hash2(i, 4) * 0.016);
      g.fillEllipse(c.x, c.y, rx, rx * 0.5);
    }
    const bladeColors = [0x5d9c44, 0x6cae4f, 0x7cbd5b, 0x89c96a, 0x4f8a3a, 0xa7bf62];
    for (let i = 0; i < 3400; i += 1) {
      const tx = hash2(i, 201) * MAP_SIZE;
      const ty = hash2(i, 202) * MAP_SIZE;
      if (terrainAt(Math.floor(tx), Math.floor(ty)) === 'water') continue;
      const c = gridToScreen(tx, ty);
      const lean = (hash2(i, 203) - 0.5) * 3;
      const len = 1.6 + hash2(i, 204) * 2.6;
      g.lineStyle(1, bladeColors[i % bladeColors.length], 0.16 + hash2(i, 205) * 0.22);
      g.beginPath();
      g.moveTo(c.x, c.y);
      g.lineTo(c.x + lean, c.y - len);
      g.strokePath();
    }

    // Water: one calm surface tone per region, then soft depth painting.
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        if (terrainAt(x, y) !== 'water') continue;
        this.drawTile(g, x, y, 0x2f7f95, 1);
      }
    }
    for (let i = 0; i < 70; i += 1) {
      const tx = hash2(i, 11) * 42;
      const ty = 32 + hash2(i, 12) * 9;
      if (terrainAt(Math.floor(tx), Math.floor(ty)) !== 'water') continue;
      const c = gridToScreen(tx, ty);
      g.fillStyle(i % 2 ? 0x286b80 : 0x3f9fb4, 0.07 + hash2(i, 13) * 0.09);
      g.fillEllipse(c.x, c.y, 50 + hash2(i, 14) * 120, 18 + hash2(i, 15) * 34);
    }
    // Turquoise shallows just inside the bank.
    for (let y = 0; y < MAP_SIZE; y += 1) {
      for (let x = 0; x < MAP_SIZE; x += 1) {
        if (terrainAt(x, y) !== 'water') continue;
        const p = [gridToScreen(x, y), gridToScreen(x + 1, y), gridToScreen(x + 1, y + 1), gridToScreen(x, y + 1)];
        const sides: [number, number, number][] = [[x + 1, y, 1], [x, y + 1, 2], [x - 1, y, 3], [x, y - 1, 0]];
        for (const [nx, ny, side] of sides) {
          if (terrainAt(nx, ny) === 'water') continue;
          const a = p[side];
          const b = p[(side + 1) % 4];
          g.lineStyle(5, 0x74c4c4, 0.32);
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.strokePath();
        }
      }
    }
    // Ripples across the whole surface.
    for (let i = 0; i < 120; i += 1) {
      const tx = hash2(i, 21) * MAP_SIZE;
      const ty = hash2(i, 22) * MAP_SIZE;
      if (terrainAt(Math.floor(tx), Math.floor(ty)) !== 'water') continue;
      const c = gridToScreen(tx, ty);
      const len = 8 + hash2(i, 23) * 22;
      g.lineStyle(1.2, 0xbfeff7, 0.12 + hash2(i, 24) * 0.16);
      g.beginPath();
      g.moveTo(c.x - len / 2, c.y + hash2(i, 25) * 3);
      g.lineTo(c.x - len / 6, c.y - 1);
      g.lineTo(c.x + len / 6, c.y + 1);
      g.lineTo(c.x + len / 2, c.y - 1);
      g.strokePath();
    }

    // Sandy banks and foam along every land-water edge.
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        if (terrainAt(x, y) === 'water') continue;
        const p = [
          gridToScreen(x, y),
          gridToScreen(x + 1, y),
          gridToScreen(x + 1, y + 1),
          gridToScreen(x, y + 1),
        ];
        const sides: [number, number, number][] = [
          [x + 1, y, 1],
          [x, y + 1, 2],
          [x - 1, y, 3],
          [x, y - 1, 0],
        ];
        for (const [nx, ny, side] of sides) {
          if (terrainAt(nx, ny) !== 'water') continue;
          const a = p[side];
          const b = p[(side + 1) % 4];
          g.lineStyle(4, 0xcdb98c, 0.75);
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.strokePath();
          g.lineStyle(1.4, 0xe4f7f2, 0.35);
          g.beginPath();
          g.moveTo(a.x, a.y + 2.5);
          g.lineTo(b.x, b.y + 2.5);
          g.strokePath();
        }
      }
    }

    // A faint boundary only; the yellow chessboard border is gone.
    const corners = [
      gridToScreen(BUILD_ZONE.x0, BUILD_ZONE.y0),
      gridToScreen(BUILD_ZONE.x1 + 1, BUILD_ZONE.y0),
      gridToScreen(BUILD_ZONE.x1 + 1, BUILD_ZONE.y1 + 1),
      gridToScreen(BUILD_ZONE.x0, BUILD_ZONE.y1 + 1),
    ];
    g.lineStyle(1.4, 0xffe7a8, 0.12);
    g.beginPath();
    g.moveTo(corners[0].x, corners[0].y);
    corners.slice(1).forEach((c) => g.lineTo(c.x, c.y));
    g.closePath();
    g.strokePath();

    // Soft edge haze, far from the valley, instead of dark tiles.
    const fog = this.add.graphics().setDepth(-9000);
    for (let y = 0; y < MAP_SIZE; y += 1) {
      for (let x = 0; x < MAP_SIZE; x += 1) {
        if (x >= BUILD_ZONE.x0 - 6 && x <= BUILD_ZONE.x1 + 6 && y >= BUILD_ZONE.y0 - 6 && y <= BUILD_ZONE.y1 + 6) continue;
        if (terrainAt(x, y) === 'water') continue;
        const c = gridToScreen(x + 0.5, y + 0.5);
        fog.fillStyle(0x173b4a, 0.05);
        fog.fillEllipse(c.x, c.y, 96, 48);
      }
    }

    // Optional external grass texture replaces the procedural grain.
    // The delivered tile is a diamond with transparent corners, so it must be
    // drawn once per tile: a rectangle lattice would leave holes and rebuild
    // the chessboard. One shared texture keeps this to a single draw call.
    const grass = resolveAsset({ category: 'terrain', id: 'grass', season: this.visualSeason as Season });
    const grassReady = !!grass && this.textures.exists(grass.textureKey);
    if (grassReady) {
      for (let y = 0; y < MAP_SIZE; y += 1) {
        for (let x = 0; x < MAP_SIZE; x += 1) {
          if (terrainAt(x, y) === 'water') continue;
          const c = gridToScreen(x + 0.5, y + 0.5);
          this.add
            .image(c.x, c.y, grass!.textureKey)
            .setOrigin(0.5, 0.5)
            .setScale(grass!.scale * grass!.visualScale)
            .setDepth(-9950);
        }
      }
      // The tile hides the fine blades drawn under it, so a thin layer of the
      // same strokes goes on top: the meadow keeps its life without extra art.
      this.paintGrassBlades(this.add.graphics().setDepth(-9940), 1500, 301);
    } else {
      const mapLeft = -MAP_SIZE * (TILE_W / 2);
      const grain = this.add
        .tileSprite(mapLeft, 0, MAP_SIZE * TILE_W, MAP_SIZE * TILE_H * 2, 'grass_noise')
        .setOrigin(0, 0)
        .setAlpha(0.5)
        .setDepth(-9950);
      const maskShape = this.make.graphics({}, false);
      const maskPts = [
        gridToScreen(0, 0),
        gridToScreen(MAP_SIZE, 0),
        gridToScreen(MAP_SIZE, MAP_SIZE),
        gridToScreen(0, MAP_SIZE),
      ];
      maskShape.fillStyle(0xffffff, 1);
      maskShape.beginPath();
      maskShape.moveTo(maskPts[0].x, maskPts[0].y);
      maskPts.slice(1).forEach((pt) => maskShape.lineTo(pt.x, pt.y));
      maskShape.closePath();
      maskShape.fillPath();
      grain.setMask(maskShape.createGeometryMask());
    }

    // Optional external water surface: one sprite per water tile, all sharing
    // one timer, so six frames run at eight frames per second with no drift.
    const water = resolveAsset({ category: 'water', id: 'surface', season: this.visualSeason as Season });
    if (water && this.textures.exists(water.textureKey)) {
      const frames = water.frames && water.frames.length > 1 ? water.frames : [];
      const first = frames[0] ?? water.frame;
      for (let y = 0; y < MAP_SIZE; y += 1) {
        for (let x = 0; x < MAP_SIZE; x += 1) {
          if (terrainAt(x, y) !== 'water') continue;
          const c = gridToScreen(x + 0.5, y + 0.5);
          // One tile per water tile, at the exact density scale. The delivered
          // tile carries a thin rim: it is part of the art, not a seam of ours.
          this.waterTiles.push(
            this.add
              .sprite(c.x, c.y, water.textureKey, first)
              .setOrigin(0.5, 0.5)
              .setScale(water.scale * water.visualScale)
              .setDepth(-9900),
          );
        }
      }
      if (frames.length > 1) this.startWaterAnimation(frames, water.fps ?? 8, water.loop !== false);
    }

    this.gridOverlay = this.add.graphics().setDepth(7900);
    this.spawnGroundDetail();
  }

  /** Fine grass strokes over the meadow, deterministic and cheap. */
  private paintGrassBlades(g: Phaser.GameObjects.Graphics, count: number, salt: number): void {
    const bladeColors = [0x5d9c44, 0x6cae4f, 0x7cbd5b, 0x89c96a, 0x4f8a3a, 0xa7bf62];
    for (let i = 0; i < count; i += 1) {
      const tx = hash2(i, salt) * MAP_SIZE;
      const ty = hash2(i, salt + 1) * MAP_SIZE;
      if (terrainAt(Math.floor(tx), Math.floor(ty)) === 'water') continue;
      const c = gridToScreen(tx, ty);
      const lean = (hash2(i, salt + 2) - 0.5) * 3;
      const len = 1.6 + hash2(i, salt + 3) * 2.6;
      g.lineStyle(1, bladeColors[i % bladeColors.length], 0.14 + hash2(i, salt + 4) * 0.2);
      g.beginPath();
      g.moveTo(c.x, c.y);
      g.lineTo(c.x + lean, c.y - len);
      g.strokePath();
    }
  }

  /**
   * One timer for every water tile. Six frames at 8 fps: setting the frame on
   * shared sprites is cheaper than one animation object per tile and keeps the
   * whole river in step.
   */
  private startWaterAnimation(frames: string[], fps: number, loop: boolean): void {
    this.waterFrames = frames;
    this.waterFrameIndex = 0;
    this.waterTimer?.remove(false);
    const delay = Math.max(40, Math.round(1000 / Math.max(1, fps)));
    this.waterTimer = this.time.addEvent({
      delay,
      loop,
      callback: () => {
        if (!this.waterFrames.length) return;
        this.waterFrameIndex = (this.waterFrameIndex + 1) % this.waterFrames.length;
        const frame = this.waterFrames[this.waterFrameIndex];
        for (const sprite of this.waterTiles) sprite.setFrame(frame);
      },
    });
  }

  /** Grass tufts, flowers, stones and reeds drawn as sprites over the meadow. */
  private spawnGroundDetail(): void {
    const q = this.quality();
    const amount = q === 'low' ? 160 : q === 'high' ? 640 : 380;
    for (let i = 0; i < amount; i += 1) {
      const tx = 1 + hash2(i, 31) * (MAP_SIZE - 2);
      const ty = 1 + hash2(i, 32) * (MAP_SIZE - 2);
      const x = Math.floor(tx);
      const y = Math.floor(ty);
      const inside = x >= BUILD_ZONE.x0 - 1 && x <= BUILD_ZONE.x1 + 1 && y >= BUILD_ZONE.y0 - 1 && y <= BUILD_ZONE.y1 + 1;
      if (inside) continue;
      const kind = terrainAt(x, y);
      if (kind === 'water') continue;
      const nearWater = terrainAt(x + 1, y) === 'water' || terrainAt(x - 1, y) === 'water' || terrainAt(x, y + 1) === 'water' || terrainAt(x, y - 1) === 'water';
      let key = 'tuft';
      let scale = 0.5 + hash2(i, 33) * 0.4;
      if (nearWater && hash2(i, 34) > 0.45) {
        key = 'reed';
        scale = 0.7 + hash2(i, 35) * 0.5;
      } else if (hash2(i, 36) > 0.82) {
        key = `flower_${Math.floor(hash2(i, 37) * 6)}`;
        scale = 0.55 + hash2(i, 38) * 0.5;
      } else if (hash2(i, 39) > 0.74) {
        key = `bush_${Math.floor(hash2(i, 40) * 5)}`;
        scale = 0.45 + hash2(i, 41) * 0.45;
      } else if (hash2(i, 42) > 0.9) {
        key = `stone_${Math.floor(hash2(i, 43) * 5)}`;
        scale = 0.4 + hash2(i, 44) * 0.4;
      }
      const c = gridToScreen(tx, ty);
      const image = this.add.image(c.x, c.y, key).setOrigin(0.5, 0.94).setScale(scale).setDepth(c.y - 4);
      if (hash2(i, 45) > 0.5) image.setFlipX(true);
      this.groundProps.push({ image, phase: hash2(i, 46) * 6.28 });
    }
  }

  private spawnScenery(): void {
    const q = this.quality();
    const clusters = q === 'low' ? 16 : q === 'high' ? 40 : 28;
    let placed = 0;
    const maxItems = q === 'low' ? 90 : q === 'high' ? 230 : 160;
    for (let c = 0; c < clusters && placed < maxItems; c += 1) {
      const cx = 1 + hash2(c, 51) * (MAP_SIZE - 2);
      const cy = 1 + hash2(c, 52) * (MAP_SIZE - 2);
      const inside = cx > BUILD_ZONE.x0 - 2 && cx < BUILD_ZONE.x1 + 2 && cy > BUILD_ZONE.y0 - 2 && cy < BUILD_ZONE.y1 + 2;
      if (inside) continue;
      const baseKind = terrainAt(Math.floor(cx), Math.floor(cy));
      if (baseKind === 'water') continue;
      const nearWater = terrainAt(Math.floor(cx) + 1, Math.floor(cy)) === 'water'
        || terrainAt(Math.floor(cx) - 1, Math.floor(cy)) === 'water'
        || terrainAt(Math.floor(cx), Math.floor(cy) + 1) === 'water';
      const items = 2 + Math.floor(hash2(c, 53) * 4);
      for (let i = 0; i < items && placed < maxItems; i += 1) {
        const tx = cx + (hash2(c, 60 + i) - 0.5) * 3.6;
        const ty = cy + (hash2(c, 70 + i) - 0.5) * 3.6;
        if (terrainAt(Math.floor(tx), Math.floor(ty)) === 'water') continue;
        const roll = hash2(c, 80 + i);
        const center = gridToScreen(tx, ty);
        // External nature art replaces the procedural prop for the same role.
        // A missing binding, or a texture that is not loaded, keeps the painter.
        const external = this.externalScenery(baseKind, nearWater, roll, c, i);
        if (external) {
          const img = this.add
            .image(center.x + external.offset.x, center.y + external.offset.y, external.textureKey)
            .setOrigin(0.5, 1)
            .setScale(external.scale * (0.94 + hash2(c, 96 + i) * 0.12))
            .setDepth(center.y);
          if (hash2(c, 97 + i) > 0.5) img.setFlipX(true);
          this.decorations.push({ image: img, phase: hash2(c, 98 + i) * 6.28, sway: external.sway });
          placed += 1;
          continue;
        }
        let key: string;
        if (baseKind === 'rock') {
          key = `stone_${Math.floor(roll * 5)}`;
        } else if (nearWater) {
          key = roll > 0.62 ? `tree_sakura_${Math.floor(hash2(c, 90) * 5)}` : `tree_bamboo_${Math.floor(hash2(c, 91) * 4)}`;
        } else if (roll > 0.72) {
          key = `tree_sakura_${Math.floor(hash2(c, 92) * 5)}`;
        } else if (roll > 0.4) {
          key = `tree_pine_${Math.floor(hash2(c, 93) * 4)}`;
        } else if (roll > 0.18) {
          key = `tree_common_${Math.floor(hash2(c, 94) * 3)}`;
        } else {
          key = `bush_${Math.floor(hash2(c, 95) * 5)}`;
        }
        const isTree = key.startsWith('tree_');
        const scale = (isTree ? 0.95 : 0.7) + hash2(c, 96 + i) * (isTree ? 0.42 : 0.35);
        const img = this.add
          .image(center.x, center.y, key)
          .setOrigin(0.5, 0.94)
          .setScale(scale)
          .setDepth(center.y);
        if (hash2(c, 97 + i) > 0.5) img.setFlipX(true);
        this.decorations.push({ image: img, phase: hash2(c, 98 + i) * 6.28, sway: isTree });
        placed += 1;
      }
    }
  }

  /**
   * Which external sprite stands in for one scenery prop, or null to keep the
   * procedural painter. The role comes from the existing placement rules, so
   * the distribution of sakura, pine, bamboo and bushes does not change.
   */
  private externalScenery(
    baseKind: string,
    nearWater: boolean,
    roll: number,
    c: number,
    i: number,
  ): { textureKey: string; scale: number; offset: { x: number; y: number }; sway: boolean } | null {
    const pick = (category: 'vegetation' | 'rock', id: string) => {
      const resolved = resolveAsset({ category, id });
      if (!resolved || !this.textures.exists(resolved.textureKey)) return null;
      return {
        textureKey: resolved.textureKey,
        scale: resolved.scale * resolved.visualScale,
        offset: { x: resolved.offset.x, y: resolved.offset.y },
        sway: false,
      };
    };
    if (baseKind === 'rock') {
      return pick('rock', hash2(c, 91) > 0.5 ? 'rock_cluster' : 'rock_moss');
    }
    let id = 'bush';
    if (nearWater) id = roll > 0.62 ? 'tree_sakura' : 'tree_bamboo';
    else if (roll > 0.72) id = 'tree_sakura';
    else if (roll > 0.4) id = 'tree_pine';
    else if (roll > 0.18) id = 'tree_common';
    const found = pick('vegetation', id);
    if (found) found.sway = id !== 'bush' && hash2(c, 92 + i) > 0.25;
    return found;
  }

  private spawnWaterLife(): void {
    // Boats travel along the river.
    for (let i = 0; i < 3; i++) {
      const start = gridToScreen(4 + i * 9, 35.5);
      const boat = this.add.image(start.x, start.y, 'boat').setOrigin(0.5, 0.7).setDepth(start.y + 10);
      this.boats.push({ image: boat, phase: i * 2.1, speed: 8 + i * 2.5 });
    }
    const q = this.quality();
    const glintCount = q === 'low' ? 10 : q === 'high' ? 34 : 22;
    for (let i = 0; i < glintCount; i += 1) {
      const x = 2 + hash2(i, 101) * 36;
      const y = 33.6 + hash2(i, 102) * 4;
      if (terrainAt(Math.floor(x), Math.floor(y)) !== 'water') continue;
      const c = gridToScreen(x, y);
      const glint = this.add
        .ellipse(c.x, c.y, 14 + hash2(i, 103) * 26, 2.2, 0xd6f7ff, 0.3)
        .setDepth(-9500);
      this.waterGlints.push(glint);
    }
    for (let i = 0; i < 10; i += 1) {
      const x = 3 + hash2(i, 111) * 34;
      const y = 34.2 + hash2(i, 112) * 2.4;
      if (terrainAt(Math.floor(x), Math.floor(y)) !== 'water') continue;
      const c = gridToScreen(x, y);
      const rip = this.add.ellipse(c.x, c.y, 26 + hash2(i, 113) * 30, 7, 0xbdeff7, 0).setStrokeStyle(1, 0xd6f7ff, 0.35).setDepth(-9500);
      this.waterRipples.push(rip);
    }
    for (let i = 0; i < 8; i += 1) {
      const x = 5 + hash2(i, 121) * 30;
      const y = 34.4 + hash2(i, 122) * 2;
      if (terrainAt(Math.floor(x), Math.floor(y)) !== 'water') continue;
      const c = gridToScreen(x, y);
      const lily = this.add.image(c.x, c.y, 'lily').setOrigin(0.5, 0.7).setScale(0.7 + hash2(i, 123) * 0.5).setDepth(-9400);
      this.lilies.push({ image: lily, phase: hash2(i, 124) * 6.28 });
    }
    for (let i = 0; i < 6; i += 1) {
      const x = 4 + hash2(i, 131) * 32;
      const y = 34.6 + hash2(i, 132) * 1.8;
      if (terrainAt(Math.floor(x), Math.floor(y)) !== 'water') continue;
      const c = gridToScreen(x, y);
      const body = this.add.ellipse(c.x, c.y, 6, 2.4, 0x1f4e5e, 0.55).setDepth(-9400);
      this.fish.push({ body, phase: hash2(i, 133) * 6.28, x: c.x, y: c.y });
    }
  }

  private spawnPetals(): void {
    for (let i = 0; i < 26; i++) {
      const x = Phaser.Math.Between(-900, 1200);
      const y = Phaser.Math.Between(-300, 1500);
      const image = this.add
        .image(x, y, 'petal')
        .setDepth(15000)
        .setScale(Phaser.Math.FloatBetween(0.5, 1.1))
        .setAlpha(Phaser.Math.FloatBetween(0.35, 0.8));
      this.petals.push({
        image,
        vx: Phaser.Math.FloatBetween(-9, 14),
        vy: Phaser.Math.FloatBetween(5, 15),
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  /* -------------------------------------------------------------- */
  /* Input                                                           */
  /* -------------------------------------------------------------- */

  private setupInput(): void {
    const cam = this.cameras.main;
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.pointerStart = {
        x: pointer.x,
        y: pointer.y,
        scrollX: cam.scrollX,
        scrollY: cam.scrollY,
        moved: false,
        button: pointer.button,
      };
      if (pointer.button === 2) {
        const store = useGameStore.getState();
        store.setBuildMode(null);
        store.selectBuilding(null);
        store.setPanel(null);
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.pointerStart) return;
      const distance = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.pointerStart.x, this.pointerStart.y);
      if (distance > 8) this.pointerStart.moved = true;
      const mode = useGameStore.getState().buildMode;
      const panning = this.pointerStart.button === 2 || (!mode && this.pointerStart.moved);
      if (panning) {
        cam.scrollX = this.pointerStart.scrollX - (pointer.x - this.pointerStart.x) / cam.zoom;
        cam.scrollY = this.pointerStart.scrollY - (pointer.y - this.pointerStart.y) / cam.zoom;
      } else if (mode === 'road' && pointer.isDown && this.pointerStart.moved) {
        this.placeRoadAtPointer(pointer);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const start = this.pointerStart;
      this.pointerStart = null;
      this.lastRoadTile = '';
      if (!start) return;
      if (start.moved) return;
      this.handleClick(pointer);
    });

    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
      const pointer = this.input.activePointer;
      const before = cam.getWorldPoint(pointer.x, pointer.y);
      const nextZoom = Phaser.Math.Clamp(cam.zoom - dy * 0.0012, this.zoomLimits.min, this.zoomLimits.max);
      cam.setZoom(nextZoom);
      const after = cam.getWorldPoint(pointer.x, pointer.y);
      cam.scrollX += before.x - after.x;
      cam.scrollY += before.y - after.y;
    });

    const keyboard = this.input.keyboard;
    keyboard?.on('keydown', (event: KeyboardEvent) => {
      const step = 60 / cam.zoom;
      if (event.key === 'ArrowLeft' || event.key === 'a') cam.scrollX -= step;
      if (event.key === 'ArrowRight' || event.key === 'd') cam.scrollX += step;
      if (event.key === 'ArrowUp' || event.key === 'w') cam.scrollY -= step;
      if (event.key === 'ArrowDown' || event.key === 's') cam.scrollY += step;
      if (event.key === 'Escape') {
        const store = useGameStore.getState();
        store.setBuildMode(null);
        store.selectBuilding(null);
        store.setPanel(null);
      }
    });
  }

  private pointerTile(pointer: Phaser.Input.Pointer): { x: number; y: number } {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return screenToTile(world.x, world.y);
  }

  private handleClick(pointer: Phaser.Input.Pointer): void {
    const store = useGameStore.getState();
    const state = store.game;
    if (!state) return;
    const tile = this.pointerTile(pointer);
    const building = buildingAt(state, tile.x, tile.y);
    const mode = store.buildMode;

    if (mode === 'demolish') {
      if (building) store.requestDemolish(building.id);
      return;
    }
    if (mode === 'road') {
      this.placeRoadAtPointer(pointer);
      return;
    }
    if (mode) {
      const def = BUILDINGS[mode];
      const originX = tile.x - Math.floor(def.size.w / 2);
      const originY = tile.y - Math.floor(def.size.h / 2);
      store.placeAt(originX, originY);
      this.lastSynced = null;
      return;
    }
    if (building) {
      store.selectBuilding(building.id);
      this.lastSynced = null;
    } else {
      store.selectBuilding(null);
      this.lastSynced = null;
    }
  }

  private placeRoadAtPointer(pointer: Phaser.Input.Pointer): void {
    const store = useGameStore.getState();
    const tile = this.pointerTile(pointer);
    const key = tileKey(tile.x, tile.y);
    if (key === this.lastRoadTile) return;
    this.lastRoadTile = key;
    const state = store.game;
    if (!state) return;
    const check = canPlaceRoad(state, tile.x, tile.y);
    if (!check.ok) return;
    store.placeAt(tile.x, tile.y);
    this.lastSynced = null;
  }

  /* -------------------------------------------------------------- */
  /* Sync                                                            */
  /* -------------------------------------------------------------- */

  private setupSync(): void {
    this.unsubscribe = useGameStore.subscribe((state) => {
      if (state.game) this.syncState(state.game);
      else this.clearCity();
    });
    this.unsubscribeFx = onFx((fx) => this.playFx(fx));
  }

  private clearCity(): void {
    this.buildingViews.forEach((view) => {
      view.image.destroy();
      view.scaffold?.destroy();
      view.shadow?.destroy();
      view.garden?.forEach((prop) => prop.destroy());
    });
    this.buildingViews.clear();
    this.agents.forEach((a) => a.image.destroy());
    this.agents = [];
    this.glows.forEach((g) => g.image.destroy());
    this.glows = [];
  }

  private syncState(state: GameState): void {
    this.refreshDoorDepths(state);
    this.syncBuildings(state);
    this.syncAgents(state);
    this.syncGlows(state);
  }

  /**
   * Door tiles are the one place where the ground rule needs help: on a wide
   * footprint the door centre sits behind the front corner. A citizen on that
   * tile is drawn from the front of the building, so it never vanishes into a
   * wall while it enters or leaves.
   */
  private refreshDoorDepths(state: GameState): void {
    this.doorDepths.clear();
    for (const building of state.buildings) {
      const door = doorTile(building);
      const key = `${door.x},${door.y}`;
      const depth = doorDepth(building);
      const previous = this.doorDepths.get(key);
      if (previous === undefined || depth > previous) this.doorDepths.set(key, depth);
    }
  }

  /**
   * Resolve one building to a drawable visual. External art wins when a
   * binding exists; otherwise the procedural painter is used. The pivot for
   * external art is the front (south) corner of the footprint diamond, so the
   * plot never moves when an image is replaced.
   */
  private buildingVisual(b: Building): BuildingVisual {
    const def = BUILDINGS[b.type];
    const front = gridToScreen(b.x + def.size.w, b.y + def.size.h);
    const center = footprintCenter(b.x, b.y, def.size.w, def.size.h);
    const variants = availableVariants({
      category: 'building',
      id: b.type,
      level: b.level,
      season: this.visualSeason as Season,
      time: this.visualTime,
    });
    // A stored look wins; otherwise the id decides, so the same house keeps
    // the same facade after a save and a reload.
    const variant = b.variant
      ? normaliseVariant(b.variant, variants.length)
      : pickVariant(b.id, variants.length);
    const external = resolveAsset({
      category: 'building',
      id: b.type,
      level: b.level,
      season: this.visualSeason as Season,
      time: this.visualTime,
      variant,
    });
    if (external && !this.textures.exists(external.textureKey)) {
      // Load this one file once, then redraw. Until it arrives the painter is
      // used, so a missing file never leaves an empty plot.
      if (!this.pendingTextures.has(external.textureKey)) {
        this.pendingTextures.add(external.textureKey);
        void ensureBindingTexture(this, external).then((ok) => {
          this.pendingTextures.delete(external.textureKey);
          if (ok) this.lastSynced = null;
        });
      }
    }
    if (external && this.textures.exists(external.textureKey)) {
      // Art on screen is pinned; art the player leaves behind can be released.
      this.textureLastUsed.set(external.textureKey, this.elapsed);
      const scale = external.scale * external.visualScale;
      return {
        x: front.x + external.offset.x,
        y: front.y + external.offset.y,
        textureKey: external.textureKey,
        frame: external.frame,
        originX: external.origin.x,
        originY: external.origin.y,
        scaleX: scale,
        scaleY: scale,
        frontY: footprintFrontY(b.x, b.y, def.size.w, def.size.h),
        external: true,
        binding: external,
      };
    }
    const art = paintBuilding(b.type, b.level);
    const key = `bld:${b.type}:${b.level}`;
    this.addCanvas(key, art.canvas);
    return {
      x: center.x,
      y: center.y,
      textureKey: key,
      originX: art.originX,
      originY: art.originY,
      scaleX: 1 / ART_SCALE,
      scaleY: 1 / ART_SCALE,
      frontY: front.y,
      external: false,
    };
  }

  private applyVisual(view: BuildingView, visual: BuildingVisual): void {
    const image = view.image;
    if (image.texture.key !== visual.textureKey) {
      image.setTexture(visual.textureKey, visual.frame);
    }
    image.setOrigin(visual.originX, visual.originY);
    image.setScale(visual.scaleX, visual.scaleY);
    image.setPosition(visual.x, visual.y);
    image.setDepth(visual.frontY);

    if (visual.binding?.shadowTextureKey) {
      const offset = visual.binding.shadowOffset ?? { x: 0, y: 0 };
      if (!view.shadow) {
        view.shadow = this.add.image(0, 0, visual.binding.shadowTextureKey).setAlpha(0.55);
      } else if (view.shadow.texture.key !== visual.binding.shadowTextureKey) {
        view.shadow.setTexture(visual.binding.shadowTextureKey);
      }
      view.shadow
        .setOrigin(visual.originX, visual.originY)
        .setScale(visual.scaleX, visual.scaleY)
        .setPosition(visual.x + offset.x, visual.y + offset.y)
        .setDepth(visual.frontY - 1);
    } else if (view.shadow) {
      view.shadow.destroy();
      view.shadow = undefined;
    }
  }

  private syncBuildings(state: GameState): void {
    const seen = new Set<string>();
    const store = useGameStore.getState();
    const season = seasonOf(state.elapsed);
    this.visualSeason = season;
    const revision = assetRevision();
    for (const b of state.buildings) {
      seen.add(b.id);
      const def = BUILDINGS[b.type];
      const signature = `${b.type}:${b.level}:${b.status}:${b.variant ?? 0}:${b.pendingEndsAt ?? 0}:${revision}:${this.visualTime}:${season}`;
      const visual = this.buildingVisual(b);
      let view = this.buildingViews.get(b.id);

      if (!view) {
        const image = this.add
          .image(visual.x, visual.y, visual.textureKey, visual.frame)
          .setOrigin(visual.originX, visual.originY)
          .setScale(visual.scaleX, visual.scaleY)
          .setDepth(visual.frontY);
        view = { image, signature };
        this.buildingViews.set(b.id, view);
        this.applyVisual(view, visual);
        this.applyGarden(view, b);
        image.setScale(image.scaleX * 1.06, image.scaleY * 1.06);
        this.tweens.add({
          targets: image,
          scaleX: visual.scaleX,
          scaleY: visual.scaleY,
          duration: 320,
          ease: 'Back.easeOut',
        });
      } else if (view.signature !== signature) {
        this.applyVisual(view, visual);
        this.applyGarden(view, b);
        view.signature = signature;
      } else {
        view.image.setDepth(visual.frontY);
      }

      // Construction visuals.
      const needsScaffold = b.status !== 'ready';
      if (needsScaffold && !view.scaffold) {
        const art = paintScaffold(def.size.w, def.size.h);
        const key = `scaffold:${def.size.w}x${def.size.h}`;
        this.addCanvas(key, art.canvas);
        view.scaffold = this.add
          .image(visual.x, visual.y, key)
          .setOrigin(art.originX, art.originY)
          .setDisplaySize(art.canvas.width / ART_SCALE, art.canvas.height / ART_SCALE)
          .setDepth(visual.frontY + 2)
          .setAlpha(0.9);
      } else if (!needsScaffold && view.scaffold) {
        view.scaffold.destroy();
        view.scaffold = undefined;
      }
      if (view.scaffold) view.scaffold.setDepth(visual.frontY + 2);
      view.image.setAlpha(b.status === 'building' ? 0.45 : b.status === 'upgrading' ? 0.82 : 1);
    }

    for (const [id, view] of this.buildingViews) {
      if (seen.has(id)) continue;
      view.image.destroy();
      view.scaffold?.destroy();
      view.shadow?.destroy();
      view.garden?.forEach((prop) => prop.destroy());
      this.buildingViews.delete(id);
    }

    // Selection ring.
    this.highlight.clear();
    const selected = store.selectedId ? state.buildings.find((b) => b.id === store.selectedId) : null;
    if (selected) {
      const def = BUILDINGS[selected.type];
      for (let i = 0; i < def.size.w; i++) {
        for (let j = 0; j < def.size.h; j++) {
          const pts = this.tilePoly(selected.x + i, selected.y + j);
          this.highlight.lineStyle(2, 0xffc83d, 0.9);
          this.highlight.beginPath();
          this.highlight.moveTo(pts[0].x, pts[0].y);
          this.highlight.lineTo(pts[1].x, pts[1].y);
          this.highlight.lineTo(pts[2].x, pts[2].y);
          this.highlight.lineTo(pts[3].x, pts[3].y);
          this.highlight.closePath();
          this.highlight.strokePath();
        }
      }
    }
  }

  /**
   * Houses sit close together on a 2x2 grid. Two small garden props on the
   * open corners of the plot give the eye a natural gap between neighbours.
   * They are decorative only: no collision, no cost, no simulation state.
   */
  private applyGarden(view: BuildingView, b: Building): void {
    const def = BUILDINGS[b.type];
    const wanted = def.category === 'housing' ? [`flower_${Math.floor(hash2(b.x, b.y, 4) * 6)}`, 'tuft'] : [];
    if (!wanted.length) {
      view.garden?.forEach((prop) => prop.destroy());
      view.garden = undefined;
      return;
    }
    const corners = [
      { x: b.x + 0.28, y: b.y + def.size.h - 0.16 },
      { x: b.x + def.size.w - 0.3, y: b.y + def.size.h + 0.12 },
    ];
    if (!view.garden) {
      view.garden = corners.map((corner, index) => {
        const screen = gridToScreen(corner.x, corner.y);
        return this.add
          .image(screen.x, screen.y, wanted[index % wanted.length])
          .setOrigin(0.5, 0.94)
          .setScale(0.42)
          .setDepth(screen.y - 1);
      });
    } else {
      view.garden.forEach((prop, index) => {
        const corner = corners[index % corners.length];
        const screen = gridToScreen(corner.x, corner.y);
        prop.setPosition(screen.x, screen.y).setDepth(screen.y - 1);
      });
    }
    view.garden.forEach((prop) => prop.setAlpha(1));
  }

  private syncGlows(state: GameState): void {
    const candidates = state.buildings.filter((b) => b.type === 'lantern' || b.type === 'temple' || b.type === 'palace' || b.type === 'market');
    const seen = new Set<string>();
    for (const b of candidates) {
      seen.add(b.id);
      let glow = this.glows.find((g) => g.buildingId === b.id);
      const def = BUILDINGS[b.type];
      const center = footprintCenter(b.x, b.y, def.size.w, def.size.h);
      // The lantern lamp sits high on its post: a glow at the base would light
      // the grass, not the lantern.
      const lift = b.type === 'palace' ? 40 : b.type === 'lantern' ? 34 : 10;
      if (!glow) {
        const image = this.add
          .image(center.x, center.y - lift, 'glow')
          .setScale(b.type === 'palace' ? 2.4 : 1)
          .setAlpha(0)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(center.y + 4);
        glow = { image, buildingId: b.id };
        this.glows.push(glow);
      }
      const front = gridToScreen(b.x + def.size.w, b.y + def.size.h);
      glow.image.setPosition(center.x, center.y - lift);
      glow.image.setDepth(front.y + 4);
    }
    this.glows = this.glows.filter((g) => {
      if (seen.has(g.buildingId)) return true;
      g.image.destroy();
      return false;
    });
  }

  private syncAgents(state: GameState): void {
    const desired = Math.min(34, Math.max(6, Math.floor(state.population / 1.6)));
    while (this.agents.length > desired) {
      this.agents.pop()?.image.destroy();
    }
    while (this.agents.length < desired) {
      const role = AGENT_ROLES[this.agents.length % AGENT_ROLES.length];
      const look = this.agentTexture(role, 0);
      const image = this.add
        .image(0, 0, look.key, look.frame)
        .setOrigin(0.5, 1)
        .setScale(0.3)
        .setDepth(5000)
        .setAlpha(0);
      this.agents.push({
        image,
        path: [],
        index: 0,
        speed: 16,
        wait: Math.random() * 2,
        groundY: 0,
        pauseAtEnd: 0,
        role,
        frame: 0,
        frameCount: 2,
        frameSec: 0.2,
        frameAt: 0,
      });
    }
    if (this.elapsed >= this.agentRouteIn) {
      this.agentRouteIn = this.elapsed + 4 + Math.random() * 4;
      this.agents.forEach((agent) => {
        if (agent.wait <= 0 && agent.path.length === 0) this.assignRoute(agent, state);
      });
    }
  }

  private assignRoute(agent: AgentView, state: GameState): void {
    const homes = state.buildings.filter((b) => b.type === 'palace' || b.type === 'house');
    const targets = state.buildings.filter(
      (b) => b.status === 'ready' && ['paddy', 'lumber', 'quarry', 'market', 'temple', 'warehouse', 'palace', 'pond', 'sakura'].includes(b.type),
    );
    if (!homes.length) {
      agent.path = [];
      return;
    }
    const home = Phaser.Utils.Array.GetRandom(homes);
    const target = targets.length ? Phaser.Utils.Array.GetRandom(targets) : Phaser.Utils.Array.GetRandom(homes);
    agent.role = roleForBuilding(target.type);
    const look = this.agentTexture(agent.role, 0);
    const external = resolveAsset({ category: 'character', id: agent.role, time: this.visualTime });
    agent.frame = 0;
    agent.frameCount = Math.max(2, external?.frames?.length ?? 2);
    agent.frameSec = external?.fps ? 1 / external.fps : 0.2;
    agent.image.setTexture(look.key, look.frame);
    const path = this.buildAgentPath(state, home, target);
    agent.path = path;
    agent.index = 0;
    agent.wait = 0;
    agent.speed = Phaser.Math.FloatBetween(14, 24);
    if (path.length) {
      agent.image.setPosition(path[0].x, path[0].y);
      agent.image.setAlpha(1);
    }
  }

  private agentTexture(role: string, frame: number): { key: string; frame?: string } {
    const external = resolveAsset({ category: 'character', id: role, time: this.visualTime });
    if (external) {
      return { key: external.textureKey, frame: external.frames?.[frame] ?? external.frame };
    }
    return { key: `agent_${role}${frame ? '_b' : ''}` };
  }

  private updateAgentTextures(): void {
    for (const agent of this.agents) {
      const look = this.agentTexture(agent.role, agent.frame);
      agent.image.setTexture(look.key, look.frame);
    }
  }

  /**
   * Walk from door to door on the walk grid. Water and built footprints are
   * blocked, so a citizen goes behind or around a building, never through it.
   */
  private buildAgentPath(state: GameState, from: Building, to: Building): { x: number; y: number }[] {
    const tiles = findWalkPath(state, doorTile(from), doorTile(to));
    if (!tiles || !tiles.length) return [];
    return tiles.map((t, i) => {
      const c = gridToScreen(t.x + 0.5, t.y + 0.5);
      const sway = i === 0 || i === tiles.length - 1 ? 0 : hash2(t.x, t.y, 17) * 6 - 3;
      return { x: c.x + sway, y: c.y + 3 };
    });
  }

  /* -------------------------------------------------------------- */
  /* Effects                                                         */
  /* -------------------------------------------------------------- */

  private playFx(fx: FxEvent): void {
    if (fx.kind === 'focus') {
      this.cameras.main.pan(gridToScreen(fx.x, fx.y).x, gridToScreen(fx.x, fx.y).y, 650, 'Sine.easeInOut');
      return;
    }
    if (fx.kind === 'celebrate') {
      for (let i = 0; i < 5; i++) {
        const x = Phaser.Math.Between(-700, 700);
        const y = Phaser.Math.Between(-100, 700);
        this.time.delayedCall(i * 220, () => this.burst(x, y, [0xffc83d, 0x20c997, 0xff92ba, 0x30cfe3][i % 4]));
      }
      this.cameras.main.flash(320, 255, 220, 140, false);
      return;
    }
    if (fx.kind === 'build' || fx.kind === 'upgrade') {
      const state = useGameStore.getState().game;
      const building = state?.buildings.find((b) => b.id === fx.buildingId);
      if (!building) return;
      const def = BUILDINGS[building.type];
      const center = footprintCenter(building.x, building.y, def.size.w, def.size.h);
      this.burst(center.x, center.y - 20, fx.kind === 'upgrade' ? 0xffc83d : 0x9be8a0);
      const view = this.buildingViews.get(building.id);
      if (view && fx.kind === 'upgrade') {
        view.image.setScale(view.image.scaleX * 0.94, view.image.scaleY * 0.94);
        this.tweens.add({
          targets: view.image,
          scaleX: view.image.scaleX / 0.94,
          scaleY: view.image.scaleY / 0.94,
          duration: 420,
          ease: 'Back.easeOut',
        });
      }
      return;
    }
    if (fx.kind === 'reward') {
      this.cameras.main.flash(180, 255, 236, 180, false);
    }
  }

  private burst(x: number, y: number, color: number): void {
    const particles = this.add.particles(x, y, 'petal', {
      speed: { min: 40, max: 170 },
      angle: { min: 200, max: 340 },
      gravityY: 90,
      lifespan: { min: 500, max: 1100 },
      scale: { start: 1.4, end: 0 },
      quantity: 18,
      tint: [color, 0xffffff],
      emitting: false,
    });
    particles.setDepth(16000);
    particles.explode(18);
    this.time.delayedCall(1400, () => particles.destroy());
  }

  /* -------------------------------------------------------------- */
  /* Frame update                                                    */
  /* -------------------------------------------------------------- */

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.elapsed += dt;
    const store = useGameStore.getState();
    const state = store.game;

    if (state) {
      this.syncBuildingsIfNeeded(state);
      this.updateRoads(state);
      this.updatePreview(state);
      this.updateTimeOfDay(state);
      this.updateGridOverlay();
      this.enforceTextureBudget();
    } else {
      this.highlight.clear();
    }

    // Vegetation breathes with the wind. Rotation only: no extra draw calls.
    const motion = !useGameStore.getState().game?.settings.reduceMotion;
    if (motion) {
      for (const deco of this.decorations) {
        if (!deco.sway) continue;
        deco.image.rotation = Math.sin(this.elapsed * 0.75 + deco.phase) * 0.012;
      }
      for (const prop of this.groundProps) {
        prop.image.rotation = Math.sin(this.elapsed * 1.1 + prop.phase) * 0.02;
      }
    }

    // Agents.
    for (const agent of this.agents) {
      if (agent.wait > 0) {
        agent.wait -= dt;
        agent.image.setAlpha(Math.max(0, agent.image.alpha - dt * 2));
        continue;
      }
      if (!agent.path.length) {
        agent.image.setAlpha(Math.max(0, agent.image.alpha - dt * 2));
        if (state && Math.random() < dt * 0.4) this.assignRoute(agent, state);
        continue;
      }
      const target = agent.path[agent.index];
      const dx = target.x - agent.image.x;
      const dy = target.y - agent.image.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 3) {
        agent.index += 1;
        if (agent.index >= agent.path.length) {
          agent.path = [];
          agent.index = 0;
          agent.wait = Phaser.Math.FloatBetween(0.4, 2.6);
          if (state && Math.random() < 0.65) this.assignRoute(agent, state);
        }
      } else {
        const step = Math.min(dist, agent.speed * dt);
        agent.image.x += (dx / dist) * step;
        agent.image.y += (dy / dist) * step;
        agent.groundY = agent.image.y;
        // Depth uses the feet on the ground, not the walking bob, so a citizen
        // never flickers in front of and behind a wall. On a door tile the
        // building wins, so entry and exit stay visible.
        const tile = screenToTile(agent.image.x, agent.image.y);
        const doorFloor = this.doorDepths.get(`${tile.x},${tile.y}`);
        agent.image.setDepth(doorFloor === undefined ? agent.groundY : Math.max(agent.groundY, doorFloor));
        agent.image.setFlipX(dx < 0);
        agent.image.y += Math.sin(this.elapsed * 9 + agent.image.x * 0.05) * 0.25;
        agent.image.setAlpha(Math.min(1, agent.image.alpha + dt * 3));
        agent.frameAt += dt;
        if (agent.frameAt > agent.frameSec) {
          agent.frameAt = 0;
          agent.frame = (agent.frame + 1) % agent.frameCount;
          const look = this.agentTexture(agent.role, agent.frame);
          agent.image.setTexture(look.key, look.frame);
        }
      }
    }

    // Petals.
    const cam = this.cameras.main;
    const view = cam.worldView;
    for (const petal of this.petals) {
      petal.phase += dt;
      petal.image.x += (petal.vx + Math.sin(petal.phase) * 11) * dt;
      petal.image.y += petal.vy * dt;
      petal.image.rotation += dt * 0.8;
      if (petal.image.y > view.bottom + 80) {
        petal.image.y = view.top - 60;
        petal.image.x = Phaser.Math.Between(view.left - 200, view.right + 200);
      }
      if (petal.image.x > view.right + 120) petal.image.x = view.left - 100;
      if (petal.image.x < view.left - 120) petal.image.x = view.right + 100;
    }

    // Boats and glints.
    for (const boat of this.boats) {
      boat.phase += dt;
      boat.image.x += boat.speed * dt;
      boat.image.y += Math.sin(boat.phase * 1.4) * 0.25;
      if (boat.image.x > 700) boat.image.x = -1100;
    }
    for (let i = 0; i < this.waterGlints.length; i++) {
      const glint = this.waterGlints[i];
      glint.setAlpha(0.16 + Math.abs(Math.sin(this.elapsed * 0.9 + i)) * 0.3);
      glint.x += Math.cos(this.elapsed * 0.4 + i) * 0.05;
    }
    for (let i = 0; i < this.waterRipples.length; i++) {
      const rip = this.waterRipples[i];
      const pulse = (this.elapsed * 0.35 + i * 0.31) % 1;
      rip.setScale(0.6 + pulse * 1.1, 0.6 + pulse * 1.1);
      rip.setAlpha((1 - pulse) * 0.3);
    }
    for (const lily of this.lilies) {
      lily.image.rotation = Math.sin(this.elapsed * 0.8 + lily.phase) * 0.06;
      lily.image.y += Math.sin(this.elapsed * 1.3 + lily.phase) * 0.03;
    }
    for (const fish of this.fish) {
      const t = this.elapsed * 0.6 + fish.phase;
      fish.body.x = fish.x + Math.sin(t) * 26;
      fish.body.y = fish.y + Math.cos(t * 1.7) * 5;
      fish.body.setScale(Math.cos(t) > 0 ? 1 : -1, 1);
    }

    // Pinch zoom.
    const p1 = this.input.pointer1;
    const p2 = this.input.pointer2;
    if (p1.isDown && p2.isDown) {
      const distance = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
      if (this.pinchDistance > 0) {
        const factor = distance / this.pinchDistance;
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * factor, this.zoomLimits.min, this.zoomLimits.max));
      }
      this.pinchDistance = distance;
    } else {
      this.pinchDistance = 0;
    }
  }

  /**
   * Draw the road network as a dirt path. Roads are part of the simulation but
   * had no visual before Phase 1.3.3: the demo city showed empty ground where
   * the citizens were already walking. Redrawn only when the network changes.
   */
  private updateRoads(state: GameState): void {
    const signature = state.roads.join('|');
    if (signature === this.roadSignature) return;
    this.roadSignature = signature;
    const g = this.roadsGfx;
    g.clear();
    // Road tiles drawn with the external material. The material is a full
    // diamond tile, not a directional autotile: one image per road tile keeps
    // the existing network shape and the existing tile masks.
    this.roadTiles.forEach((tile) => tile.destroy());
    this.roadTiles = [];
    if (!state.roads.length) return;
    const roads = new Set(state.roads);
    const material = resolveAsset({ category: 'road', id: 'straight' });
    const useMaterial = !!material && this.textures.exists(material.textureKey);
    for (const key of state.roads) {
      const [x, y] = key.split(',').map(Number);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const pts = this.tilePoly(x, y);
      const center = gridToScreen(x + 0.5, y + 0.5);
      if (useMaterial) {
        this.roadTiles.push(
          this.add
            .image(center.x, center.y, material!.textureKey)
            .setOrigin(0.5, 0.5)
            .setScale(material!.scale * material!.visualScale)
            .setDepth(-8950),
        );
        // A faint worn centre keeps the surface from reading as flat paint.
        g.fillStyle(0xd9c7a2, 0.16);
        g.beginPath();
        pts.forEach((point, index) => {
          const px = point.x + (center.x - point.x) * 0.3;
          const py = point.y + (center.y - point.y) * 0.3;
          if (index === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        });
        g.closePath();
        g.fillPath();
      } else {
        g.fillStyle(0xbfa179, 0.95);
        g.beginPath();
        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i].x, pts[i].y);
        g.closePath();
        g.fillPath();
        // Lighter centre: a worn path, not a flat tile.
        g.fillStyle(0xd6bd95, 0.55);
        g.beginPath();
        pts.forEach((point, index) => {
          const px = point.x + (center.x - point.x) * 0.22;
          const py = point.y + (center.y - point.y) * 0.22;
          if (index === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        });
        g.closePath();
        g.fillPath();
      }
      // Only the border between road and grass is drawn.
      const sides: [number, number, number][] = [
        [x + 1, y, 1],
        [x, y + 1, 2],
        [x - 1, y, 3],
        [x, y - 1, 0],
      ];
      g.lineStyle(1.6, 0x8d7048, 0.7);
      for (const [nx, ny, side] of sides) {
        if (roads.has(`${nx},${ny}`)) continue;
        const a = pts[side];
        const b = pts[(side + 1) % 4];
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
      }
    }
  }

  private updateGridOverlay(): void {
    const store = useGameStore.getState();
    const show = !!store.buildMode || !!store.selectedId;
    if (show === this.gridShown) return;
    this.gridShown = show;
    this.gridOverlay.clear();
    if (!show) return;
    this.gridOverlay.lineStyle(1, 0xfff0c0, 0.10);
    for (let y = BUILD_ZONE.y0; y <= BUILD_ZONE.y1; y += 1) {
      for (let x = BUILD_ZONE.x0; x <= BUILD_ZONE.x1; x += 1) {
        const pts = this.tilePoly(x, y);
        this.gridOverlay.beginPath();
        this.gridOverlay.moveTo(pts[0].x, pts[0].y);
        this.gridOverlay.lineTo(pts[1].x, pts[1].y);
        this.gridOverlay.lineTo(pts[2].x, pts[2].y);
        this.gridOverlay.lineTo(pts[3].x, pts[3].y);
        this.gridOverlay.closePath();
        this.gridOverlay.strokePath();
      }
    }
    this.gridOverlay.lineStyle(1.6, 0xffe7a8, 0.4);
    const corners = [
      gridToScreen(BUILD_ZONE.x0, BUILD_ZONE.y0),
      gridToScreen(BUILD_ZONE.x1 + 1, BUILD_ZONE.y0),
      gridToScreen(BUILD_ZONE.x1 + 1, BUILD_ZONE.y1 + 1),
      gridToScreen(BUILD_ZONE.x0, BUILD_ZONE.y1 + 1),
    ];
    this.gridOverlay.beginPath();
    this.gridOverlay.moveTo(corners[0].x, corners[0].y);
    corners.slice(1).forEach((c) => this.gridOverlay.lineTo(c.x, c.y));
    this.gridOverlay.closePath();
    this.gridOverlay.strokePath();
  }

  private syncBuildingsIfNeeded(state: GameState): void {
    if (this.lastSynced === state) return;
    this.lastSynced = state;
    this.syncState(state);
  }

  private updatePreview(state: GameState): void {
    const store = useGameStore.getState();
    const mode = store.buildMode;
    const pointer = this.input.activePointer;
    if (!mode) {
      this.previewImage?.setVisible(false);
      this.highlight.clear();
      return;
    }
    const tile = this.pointerTile(pointer);
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

    if (mode === 'demolish') {
      const target = buildingAt(state, tile.x, tile.y);
      this.previewImage?.setVisible(false);
      this.highlight.clear();
      if (target) {
        const def = BUILDINGS[target.type];
        for (let i = 0; i < def.size.w; i++) {
          for (let j = 0; j < def.size.h; j++) {
            this.fillTile(this.highlight, target.x + i, target.y + j, 0xe53935, 0.35, 0xe53935, 0.9);
          }
        }
      }
      return;
    }

    if (mode === 'road') {
      this.previewImage?.setVisible(false);
      this.highlight.clear();
      const check = canPlaceRoad(state, tile.x, tile.y);
      this.fillTile(
        this.highlight,
        tile.x,
        tile.y,
        check.ok ? 0x63e6a0 : 0xe53935,
        0.35,
        check.ok ? 0x20c997 : 0xe53935,
        0.95,
      );
      return;
    }

    const def = BUILDINGS[mode];
    const originX = tile.x - Math.floor(def.size.w / 2);
    const originY = tile.y - Math.floor(def.size.h / 2);
    const check = checkPlacement(state, mode, originX, originY);
    const valid = check.ok;

    this.highlight.clear();
    for (let i = 0; i < def.size.w; i++) {
      for (let j = 0; j < def.size.h; j++) {
        this.fillTile(
          this.highlight,
          originX + i,
          originY + j,
          valid ? 0x63e6a0 : 0xe53935,
          0.32,
          valid ? 0x20c997 : 0xe53935,
          0.95,
        );
      }
    }

    const key = `bld:${mode}:1`;
    if (this.previewKey !== key) {
      const art = paintBuilding(mode, 1);
      this.addCanvas(key, art.canvas);
      if (!this.previewImage) {
        this.previewImage = this.add.image(0, 0, key).setDepth(8000);
      } else {
        this.previewImage.setTexture(key);
      }
      this.previewImage.setOrigin(art.originX, art.originY);
      this.previewImage.setDisplaySize(art.canvas.width / ART_SCALE, art.canvas.height / ART_SCALE);
      this.previewKey = key;
    }
    if (this.previewImage) {
      const center = footprintCenter(originX, originY, def.size.w, def.size.h);
      this.previewImage.setVisible(true);
      this.previewImage.setPosition(center.x, center.y);
      this.previewImage.setDepth(center.y + 1);
      this.previewImage.setAlpha(0.6);
      this.previewImage.setTint(valid ? 0x9cf7c0 : 0xff9b96);
      this.previewImage.setPosition(center.x, center.y);
    }
    void world;
  }

  private fillTile(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    fill: number,
    fillAlpha: number,
    stroke: number,
    strokeAlpha: number,
  ): void {
    const pts = this.tilePoly(x, y);
    g.fillStyle(fill, fillAlpha);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    g.lineTo(pts[1].x, pts[1].y);
    g.lineTo(pts[2].x, pts[2].y);
    g.lineTo(pts[3].x, pts[3].y);
    g.closePath();
    g.fillPath();
    g.lineStyle(1.6, stroke, strokeAlpha);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    g.lineTo(pts[1].x, pts[1].y);
    g.lineTo(pts[2].x, pts[2].y);
    g.lineTo(pts[3].x, pts[3].y);
    g.closePath();
    g.strokePath();
  }

  private updateTimeOfDay(state: GameState): void {
    // Visual day starts at ~08:00: a new dynasty opens on a bright morning.
    const fraction = (dayProgress(state.elapsed).fraction + 0.34) % 1;
    const daylight = Phaser.Math.Clamp((Math.sin((fraction - 0.25) * Math.PI * 2) + 0.35) * 1.4, 0, 1);
    // Moonlight stays readable: a deep blue evening, never a black screen.
    const nightAlpha = (1 - daylight) * 0.5;
    this.nightOverlay.setAlpha(nightAlpha);
    const bucket: AssetTime = daylight < 0.35 ? 'night' : 'day';
    if (bucket !== this.visualTime) {
      this.visualTime = bucket;
      // Only rebuild when the artist supplied time-specific art.
      this.lastSynced = null;
    }
    const season = seasonOf(state.elapsed);
    const seasonColor = season === 'spring' ? 0xff92ba : season === 'summer' ? 0xffc83d : season === 'autumn' ? 0xe58a3a : 0x9fc7ff;
    this.seasonOverlay.setFillStyle(seasonColor, 0.07);
    const glowAlpha = (1 - daylight) * 0.6;
    for (const glow of this.glows) glow.image.setAlpha(glowAlpha);
    this.boats.forEach((boat) => boat.image.setTint(daylight < 0.35 ? 0x9fb4d0 : 0xffffff));
  }

  private shutdownScene(): void {
    this.unsubscribe?.();
    this.unsubscribeFx?.();
    this.unsubscribeAssets?.();
    this.scale.off('resize', this.handleResize, this);
  }
}

let activeGame: Phaser.Game | null = null;

export function getActiveGame(): Phaser.Game | null {
  return activeGame;
}

/** Screen position of a tile, used by the dev harness and by automated checks. */
export function projectTileToPage(tx: number, ty: number): { x: number; y: number } | null {
  const game = activeGame;
  if (!game) return null;
  const scene = game.scene.getScene('city') as CityScene | null;
  if (!scene) return null;
  const cam = scene.cameras.main;
  const world = gridToScreen(tx, ty);
  const rect = game.canvas.getBoundingClientRect();
  const scaleX = rect.width > 0 ? rect.width / game.scale.width : 1;
  const scaleY = rect.height > 0 ? rect.height / game.scale.height : 1;
  return {
    x: rect.left + (world.x - cam.worldView.x) * cam.zoom * scaleX,
    y: rect.top + (world.y - cam.worldView.y) * cam.zoom * scaleY,
  };
}

/** Zoom from the HUD buttons, clamped to the same limits as wheel and pinch. */
export function zoomCamera(delta: number): void {
  const cam = activeGame?.scene.getScene('city')?.cameras.main;
  if (!cam) return;
  cam.zoomTo(Phaser.Math.Clamp(cam.zoom + delta, 0.45, 1.8), 180, 'Sine.easeOut');
}

/** Camera home: back to the palace, at a readable zoom. */
export function focusPalace(): void {
  const game = activeGame;
  const scene = game?.scene.getScene('city') as CityScene | null;
  const state = useGameStore.getState().game;
  const palace = state?.buildings.find((b) => b.type === 'palace');
  if (!scene || !palace) return;
  const def = BUILDINGS[palace.type];
  const center = footprintCenter(palace.x, palace.y, def.size.w, def.size.h);
  const cam = scene.cameras.main;
  cam.pan(center.x, center.y, 550, 'Sine.easeInOut');
  if (cam.zoom < 0.7) cam.zoomTo(0.95, 400);
}

/** Dev helper: centre the camera on a tile at a given zoom. */
export function focusTile(tx: number, ty: number, zoom = 1.4): void {
  const game = activeGame;
  const scene = game?.scene.getScene('city') as CityScene | null;
  if (!scene) return;
  const cam = scene.cameras.main;
  const world = gridToScreen(tx, ty);
  cam.setZoom(zoom);
  cam.centerOn(world.x, world.y);
}

export function createCityGame(parent: HTMLElement): Phaser.Game {
  activeGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#16283c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: parent.clientWidth,
      height: parent.clientHeight,
    },
    render: {
      antialias: true,
      roundPixels: false,
      powerPreference: 'high-performance',
    },
    audio: { noAudio: true },
    fps: { target: 60, min: 30 },
    scene: [CityScene],
  });
  return activeGame;
}

export function cameraFocus(x: number, y: number): void {
  emitFx({ kind: 'focus', x, y });
}

export const BUILD_ZONE_CENTER = gridToScreen((BUILD_ZONE.x0 + BUILD_ZONE.x1) / 2, (BUILD_ZONE.y0 + BUILD_ZONE.y1) / 2);
export { TILE_W, TILE_H };

export function tileFromWorld(wx: number, wy: number): { x: number; y: number } {
  return screenToTile(wx, wy);
}

export function screenPositionOfBuilding(b: Building): { x: number; y: number } {
  const def = BUILDINGS[b.type];
  return footprintCenter(b.x, b.y, def.size.w, def.size.h);
}

export const isoHalf = { w: HW, h: HH };
