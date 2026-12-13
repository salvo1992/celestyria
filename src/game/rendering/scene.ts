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
  nearestWalkableTile,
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
import {
  CHARACTER_ROLES,
  characterLook,
  roleForBuilding,
  sharedFrame,
  stateForArrival,
  type CharacterState,
} from './characters';
import { dayProgress, seasonOf } from '../simulation/economy';
import {
  boatCell,
  buildWaterMask,
  chooseDestination,
  createBoat,
  isNavigable,
  planBoatRoute,
  screenHeading,
  setBoatRoute,
  stepBoat,
  type BoatAgent,
  type WaterMask,
} from '../world/water';
import { ANIMATION_STATES, walkFrame } from './animation';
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

/** Mean colour of the road material, used to fill the joint between two tiles. */
const ROAD_JOINT_COLOR = 0xa88656;

/**
 * Screen pixels the placement ghost sits above the finger. A touch has no
 * pointer arrow: without this lift the hand covers the tile it points at.
 */
const TOUCH_LIFT = 56;

/** Movement in screen pixels before a press counts as a drag, not a tap. */
const DRAG_THRESHOLD = 9;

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
  /** Direction of travel, for the future eight-direction sheets. */
  heading: number;
  /** World pixels walked, the only clock of the walk cycle. */
  travel: number;
  /** True once the citizen has a place on the map. */
  placed: boolean;
  role: string;
  /** What the citizen is doing. Selects the future animation cycle. */
  state: CharacterState;
  frame: number;
  frameCount: number;
  /** Frames per second of the current look. 0 means a single still image. */
  fps: number;
  /** Clock offset, so a crowd does not breathe in lockstep. */
  phase: number;
  /** Building the citizen is walking to. Empty while it has no route. */
  targetType: string;
}

interface BoatView {
  image: Phaser.GameObjects.Image;
  agent: BoatAgent;
  phase: number;
}

interface Petal {
  image: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
}

const AGENT_ROLES = CHARACTER_ROLES;

type Quality = 'low' | 'balanced' | 'high';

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
  private boats: BoatView[] = [];
  /** Water cells of the real map: the only ground a boat may use. */
  private waterMask?: WaterMask;
  private boatDebugGfx?: Phaser.GameObjects.Graphics;
  private boatDebugShown = false;
  /** Frames in which a boat centre left a navigable cell. Must stay 0. */
  private boatViolations = 0;
  private waterGlints: Phaser.GameObjects.Ellipse[] = [];
  private nightOverlay!: Phaser.GameObjects.Rectangle;
  private seasonOverlay!: Phaser.GameObjects.Rectangle;
  private glows: { image: Phaser.GameObjects.Image; buildingId: string }[] = [];
  private previewImage?: Phaser.GameObjects.Image;
  private previewKey = '';
  private unsubscribe?: () => void;
  private unsubscribeFx?: () => void;
  private lastSynced: GameState | null = null;
  /** The press that currently moves the map. One entry: extra fingers are pinch. */
  private drag: {
    id: number;
    x: number;
    y: number;
    scrollX: number;
    scrollY: number;
    moved: boolean;
    button: number;
    touch: boolean;
  } | null = null;
  private pinchDistance = 0;
  private pinchMid: { x: number; y: number } | null = null;
  /** True once a pointer touched the map. The ghost needs a place before that. */
  private pointerSeen = false;
  /** What the placement preview shows now, so an idle frame redraws nothing. */
  private previewSignature = '';
  /** The state whose roads are already drawn, to keep the check off the frame path. */
  private lastRoadState: GameState | null = null;
  private lastRoadTile = '';
  private elapsed = 0;
  private gridShown = false;
  private unsubscribeAssets?: () => void;
  private visualTime: AssetTime = 'day';
  private visualSeason: string = 'spring';
  private zoomLimits = { min: 0.45, max: 1.8 };
  private pendingTextures = new Set<string>();
  /** One continuous water surface, clipped to the water tiles. */
  private waterSurface?: Phaser.GameObjects.TileSprite;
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
  /** Slow landscape motion: mist bands, clouds and the waterfall foam. */
  private mistBands: { image: Phaser.GameObjects.Rectangle; phase: number; speed: number }[] = [];
  private clouds: { image: Phaser.GameObjects.Ellipse; phase: number; speed: number; base: number }[] = [];
  private waterfallFoam: Phaser.GameObjects.Ellipse[] = [];
  /** Small plants in the open tiles of the city: gardens and green gaps. */
  private cityGreen: Phaser.GameObjects.Image[] = [];
  private cityGreenSignature = '';
  /** Build timings in ms, reported by the dev harness. */
  private buildTimes: Record<string, number> = {};
  /** Frame rate from real frame timestamps; Phaser's own value is clamped. */
  private measuredFps = 0;
  private lastFrameAt = 0;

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
    const timed = (name: string, run: () => void) => {
      const started = performance.now();
      run();
      this.buildTimes[name] = Math.round(performance.now() - started);
    };
    timed('backdrop', () => this.spawnBackdrop());
    timed('terrain', () => this.drawTerrain());
    timed('scenery', () => this.spawnScenery());
    timed('waterLife', () => this.spawnWaterLife());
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
    // A normal alpha veil, not SOFT_LIGHT: a second special blend mode forces
    // another full-screen pipeline switch every frame.
    this.seasonOverlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0xff92ba, 0)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(19999);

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

  /** Dev harness: build timings, live FPS and object count of the scene. */
  perfStats(): { buildTimes: Record<string, number>; fps: number; objects: number; textures: number } {
    return {
      buildTimes: { ...this.buildTimes },
      fps: Math.round(this.measuredFps * 10) / 10,
      objects: this.children.length,
      textures: textureMemoryReport().textures,
    };
  }

  /** Dev harness: what each citizen wears, does and how deep it sits. */
  agentReport(): {
    role: string;
    state: string;
    texture: string;
    scale: number;
    alpha: number;
    depth: number;
    x: number;
    y: number;
    frame: number;
    frames: number;
    travel: number;
    heading: number;
    feetY: number;
    bob: number;
    target: string;
    pathLeft: number;
  }[] {
    return this.agents.map((agent) => ({
      role: agent.role,
      state: agent.state,
      texture: agent.image.texture.key,
      scale: Number(agent.image.scaleX.toFixed(2)),
      alpha: Number(agent.image.alpha.toFixed(2)),
      depth: Math.round(agent.image.depth),
      x: Math.round(agent.image.x),
      y: Math.round(agent.image.y),
      frame: agent.frame,
      frames: agent.frameCount,
      travel: Math.round(agent.travel),
      heading: Math.round(agent.heading * 100) / 100,
      feetY: Math.round(agent.groundY),
      // The painted feet never leave the ground: this is the proof.
      bob: Math.round((agent.image.y - agent.groundY) * 100) / 100,
      target: agent.targetType,
      pathLeft: Math.max(0, agent.path.length - agent.index),
    }));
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
    // The far ground is a green-teal haze, close to the meadow, so the edge of
    // the valley does not read as a dark void.
    far.fillGradientStyle(0x274d43, 0x2d564a, 0x4a7a5e, 0x3f6f57, 1);
    far.fillRect(center.x - 4200, center.y - 2800, 8400, 5400);

    // Three mountain ranges with atmospheric falloff.
    const ranges = [
      { base: center.y - 980, color: 0x51747a, alpha: 0.78, peaks: 15, h: 330, span: 4200 },
      { base: center.y - 690, color: 0x426a63, alpha: 0.88, peaks: 13, h: 260, span: 3600 },
      { base: center.y - 430, color: 0x385c4e, alpha: 0.96, peaks: 11, h: 200, span: 3100 },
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

    // Two more ranges behind the first three. Cooler and lighter with distance:
    // atmospheric depth without a dark filter over the valley.
    const farRanges = [
      { base: center.y - 1240, color: 0x8aa6ab, alpha: 0.46, peaks: 19, h: 420, span: 5000 },
      { base: center.y - 980, color: 0x74959a, alpha: 0.56, peaks: 17, h: 350, span: 4500 },
    ];
    for (const range of farRanges) {
      far.fillStyle(range.color, range.alpha);
      far.beginPath();
      far.moveTo(center.x - range.span, range.base + 260);
      for (let i = 0; i <= range.peaks; i += 1) {
        const x = center.x - range.span + (range.span * 2 * i) / range.peaks;
        const peak = hash2(i, range.peaks, 11) * 0.55 + 0.45;
        far.lineTo(x - range.span / (range.peaks * 2), range.base + (1 - peak) * range.h);
        far.lineTo(x, range.base - peak * range.h * 0.18);
      }
      far.lineTo(center.x + range.span, range.base + 260);
      far.closePath();
      far.fillPath();
    }

    // A nearer forest band, smaller and warmer than the far one.
    for (let i = 0; i < 220; i += 1) {
      const x = center.x - 3000 + hash2(i, 71, 9) * 6000;
      const y = center.y - 330 + hash2(i, 72, 9) * 90;
      const h = 22 + hash2(i, 73, 9) * 46;
      far.fillStyle(i % 4 === 0 ? 0x2a5343 : 0x35624c, 0.85);
      far.fillTriangle(x, y - h, x - h * 0.34, y, x + h * 0.34, y);
    }

    // Decorative waterfall: a mountain stream falls onto a rock shelf in the
    // north-west, far from the city. Painted, not simulated.
    const fallX = center.x - 700;
    const fallTop = center.y - 1020;
    const fallBottom = center.y - 560;
    far.fillStyle(0x4a5f63, 0.9);
    far.fillTriangle(fallX - 120, fallBottom + 30, fallX - 40, fallTop - 40, fallX + 30, fallBottom + 30);
    far.fillStyle(0x3c5054, 0.9);
    far.fillTriangle(fallX + 10, fallBottom + 30, fallX + 90, fallTop + 20, fallX + 150, fallBottom + 30);
    far.fillStyle(0x9fd6e0, 0.75);
    far.beginPath();
    far.moveTo(fallX - 26, fallTop);
    far.lineTo(fallX + 22, fallTop + 6);
    far.lineTo(fallX + 44, fallBottom);
    far.lineTo(fallX - 8, fallBottom);
    far.closePath();
    far.fillPath();
    far.fillStyle(0xe8fbff, 0.5);
    far.fillRect(fallX - 8, fallTop + 20, 9, fallBottom - fallTop - 30);
    far.fillStyle(0x8ecbd8, 0.85);
    far.fillEllipse(fallX + 16, fallBottom + 16, 190, 46);
    far.fillStyle(0xe8fbff, 0.35);
    far.fillEllipse(fallX + 16, fallBottom + 10, 120, 22);
    for (let i = 0; i < 3; i += 1) {
      const foam = this.add
        .ellipse(fallX + 16 + (i - 1) * 34, fallBottom + 12 + i * 4, 46 - i * 8, 12 - i * 2, 0xf2fdff, 0.35)
        .setDepth(-28900)
        .setScrollFactor(0.55);
      this.waterfallFoam.push(foam);
    }

    // Drifting mist bands and clouds: slow, very light, behind the map.
    for (let i = 0; i < 2; i += 1) {
      const band = this.add
        .rectangle(center.x, center.y - 760 + i * 220, 4200, 120 + i * 40, 0xdff2ee, 0.055 + i * 0.012)
        .setDepth(-28800)
        .setScrollFactor(0.5);
      this.mistBands.push({ image: band, phase: i * 2.1, speed: 3 + i });
    }
    for (let i = 0; i < 3; i += 1) {
      const cloud = this.add
        .ellipse(
          center.x - 2200 + i * 1100,
          center.y - 1500 + hash2(i, 81, 5) * 320,
          520 + hash2(i, 82, 5) * 380,
          90 + hash2(i, 83, 5) * 60,
          0xf4fbf8,
          0.14,
        )
        .setDepth(-28700)
        .setScrollFactor(0.35);
      this.clouds.push({ image: cloud, phase: i * 1.7, speed: 4 + i * 1.5, base: cloud.x });
    }

    // Pale light at the top of the world: the far ranges fade into the sky.
    const sky = this.add.graphics().setDepth(-28600).setScrollFactor(0.4);
    sky.fillGradientStyle(0xeaf7f4, 0xeaf7f4, 0xeaf7f4, 0xeaf7f4, 0.16, 0.16, 0, 0);
    sky.fillRect(center.x - 3600, center.y - 2600, 7200, 1200);

    // A soft shadow under the valley edge, so the map sits on the land and not
    // on a flat colour. Two offset diamonds, no blur, no per-frame cost.
    const shadow = this.add.graphics().setDepth(-10050);
    const corners = [
      gridToScreen(0, 0),
      gridToScreen(MAP_SIZE, 0),
      gridToScreen(MAP_SIZE, MAP_SIZE),
      gridToScreen(0, MAP_SIZE),
    ];
    for (const [offset, alpha] of [
      [26, 0.16],
      [64, 0.1],
      [120, 0.05],
    ] as [number, number][]) {
      shadow.fillStyle(0x123028, alpha);
      shadow.beginPath();
      shadow.moveTo(corners[0].x, corners[0].y + offset);
      for (let i = 1; i < corners.length; i += 1) shadow.lineTo(corners[i].x, corners[i].y + offset);
      shadow.closePath();
      shadow.fillPath();
    }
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
    // A Graphics re-tessellates every frame, so the painted grain is only drawn
    // when no delivered material covers it. With art present these 6 000 paths
    // sit under the meadow and the river, invisible, and cost a phone frames.
    const grass = resolveAsset({ category: 'terrain', id: 'grass', season: this.visualSeason as Season });
    const grassReady = !!grass && this.textures.exists(grass.textureKey);
    const water = resolveAsset({ category: 'water', id: 'surface', season: this.visualSeason as Season });
    const waterReady = !!water && this.textures.exists(water.textureKey);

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
    if (!grassReady) for (let i = 0; i < 520; i += 1) {
      const tx = hash2(i, 1) * MAP_SIZE;
      const ty = hash2(i, 2) * MAP_SIZE;
      if (terrainAt(Math.floor(tx), Math.floor(ty)) === 'water') continue;
      const c = gridToScreen(tx, ty);
      const rx = 8 + hash2(i, 3) * 20;
      g.fillStyle(patchColors[i % patchColors.length], 0.012 + hash2(i, 4) * 0.016);
      g.fillEllipse(c.x, c.y, rx, rx * 0.5);
    }
    const bladeColors = [0x5d9c44, 0x6cae4f, 0x7cbd5b, 0x89c96a, 0x4f8a3a, 0xa7bf62];
    if (!grassReady) for (let i = 0; i < 3400; i += 1) {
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
    // Covered by the delivered surface, so it is painted only without it.
    if (!waterReady) {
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

    // Soft edge haze, far from the valley, instead of dark tiles. A ring of
    // large ellipses replaces one ellipse per tile: the same look with a
    // fraction of the geometry, and no per-frame tessellation of 800 shapes.
    const fog = this.add.graphics().setDepth(-9000);
    const fogCentre = gridToScreen(MAP_SIZE / 2, MAP_SIZE / 2);
    for (let i = 0; i < 18; i += 1) {
      const angle = (i / 18) * Math.PI * 2;
      fog.fillStyle(0x173b4a, 0.05);
      fog.fillEllipse(fogCentre.x + Math.cos(angle) * 1500, fogCentre.y + Math.sin(angle) * 900, 980, 460);
    }

    // Optional external grass texture replaces the procedural grain.
    if (grassReady) {
      // One repeating surface, not one sprite per tile. 1 384 quads cost the
      // phone a dropped frame every time it redraws, and they all come from the
      // same material. The tile is made seamless first, so the surface has no
      // diamond edges and no chessboard.
      const key = this.seamlessTileTexture(grass!.textureKey, grass!.frame);
      const grassScale = grass!.scale * grass!.visualScale;
      const mapLeft = -MAP_SIZE * (TILE_W / 2);
      const surface = this.add
        .tileSprite(mapLeft, 0, MAP_SIZE * TILE_W, MAP_SIZE * TILE_H * 2, key)
        .setOrigin(0, 0)
        .setTileScale(grassScale, grassScale)
        .setDepth(-9950);
      surface.setMask(this.mapMask());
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

    // Optional external water surface: one continuous surface, clipped to the
    // water tiles. A sprite per tile always shows the antialiased edge of the
    // material, so the river read as a diamond grid. One masked tileSprite has
    // no tile edge at all, and the six frames still run at eight per second.
    if (water && waterReady) {
      const frames = water.frames && water.frames.length > 1 ? water.frames : [];
      const keys = frames.length
        ? frames.map((frame, index) => this.seamlessWaterTexture(water.textureKey, frame, index))
        : [this.seamlessWaterTexture(water.textureKey, water.frame, 0)];
      // The surface covers the water bounding box, not the whole map: a quad
      // the size of the map costs more fill than the rest of the scene.
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let y = 0; y < MAP_SIZE; y += 1) {
        for (let x = 0; x < MAP_SIZE; x += 1) {
          if (terrainAt(x, y) !== 'water') continue;
          for (const point of this.tilePoly(x, y)) {
            minX = Math.min(minX, point.x);
            maxX = Math.max(maxX, point.x);
            minY = Math.min(minY, point.y);
            maxY = Math.max(maxY, point.y);
          }
        }
      }
      const surface = this.add
        .tileSprite(minX, minY, maxX - minX, maxY - minY, keys[0])
        .setOrigin(0, 0)
        .setTileScale(1)
        .setDepth(-9900);
      const maskShape = this.make.graphics({}, false);
      maskShape.fillStyle(0xffffff, 1);
      for (let y = 0; y < MAP_SIZE; y += 1) {
        for (let x = 0; x < MAP_SIZE; x += 1) {
          if (terrainAt(x, y) !== 'water') continue;
          const pts = this.tilePoly(x, y);
          maskShape.beginPath();
          maskShape.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i += 1) maskShape.lineTo(pts[i].x, pts[i].y);
          maskShape.closePath();
          maskShape.fillPath();
        }
      }
      surface.setMask(maskShape.createGeometryMask());
      this.waterSurface = surface;
      this.waterFrames = keys;
      if (keys.length > 1) this.startWaterAnimation(keys, water.fps ?? 8, water.loop !== false);
    }

    // The bank is painted after the water, so it covers the slight overlap of
    // the material and the antialiased rim. Rounded blobs instead of straight
    // lines: the shore reads as a beach, not as a row of tile edges.
    this.paintShore();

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
   * Organic bank around every water tile.
   *
   * The old bank was one straight stroke per tile edge, so the shore followed
   * the grid. This version lays overlapping blobs of dry sand, wet sand and
   * foam along each land-water edge, with a deterministic jitter. The band is
   * dense at the waterline and breaks up toward the grass, so the edge reads as
   * a beach and hides the seam of the water material at the same time.
   */
  /**
   * Organic bank around every water tile, baked once into a texture.
   *
   * The old bank was one straight stroke per tile edge, so the shore followed
   * the grid. This version lays overlapping blobs of dry sand, wet sand and
   * foam along each land-water edge, with a deterministic jitter. The band is
   * dense at the waterline and breaks up toward the grass, so the edge reads as
   * a beach and hides the seam of the water surface at the same time.
   *
   * The blobs are drawn into a canvas at half resolution, not into a Graphics:
   * a Graphics re-tessellates every frame, and two thousand circles cost more
   * than the whole city. One image per water region costs nothing per frame.
   */
  private paintShore(): void {
    const isWater = (x: number, y: number) => terrainAt(x, y) === 'water';
    const regions = [
      { x0: 0, y0: 0, x1: 10, y1: 10 },
      { x0: 0, y0: 30, x1: MAP_SIZE - 1, y1: MAP_SIZE - 1 },
    ];
    regions.forEach((region, index) => {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let y = region.y0; y <= region.y1; y += 1) {
        for (let x = region.x0; x <= region.x1; x += 1) {
          if (!isWater(x, y)) continue;
          for (const point of this.tilePoly(x, y)) {
            minX = Math.min(minX, point.x);
            maxX = Math.max(maxX, point.x);
            minY = Math.min(minY, point.y);
            maxY = Math.max(maxY, point.y);
          }
        }
      }
      if (!Number.isFinite(minX)) return;
      // A margin for the widest blob.
      minX -= 12;
      minY -= 12;
      maxX += 12;
      maxY += 12;
      const width = Math.ceil(maxX - minX);
      const height = Math.ceil(maxY - minY);
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(width / 2);
      canvas.height = Math.ceil(height / 2);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(0.5, 0.5);
      ctx.translate(-minX, -minY);
      const blob = (x: number, y: number, radius: number, colour: string) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      };
      for (let y = region.y0; y <= region.y1; y += 1) {
        for (let x = region.x0; x <= region.x1; x += 1) {
          if (isWater(x, y)) continue;
          const pts = this.tilePoly(x, y);
          const centre = gridToScreen(x + 0.5, y + 0.5);
          const sides: [number, number, number][] = [
            [x + 1, y, 1],
            [x, y + 1, 2],
            [x - 1, y, 3],
            [x, y - 1, 0],
          ];
          for (const [nx, ny, side] of sides) {
            if (!isWater(nx, ny)) continue;
            const a = pts[side];
            const b = pts[(side + 1) % 4];
            const ex = b.x - a.x;
            const ey = b.y - a.y;
            const edgeLength = Math.hypot(ex, ey) || 1;
            const midX = (a.x + b.x) / 2;
            const midY = (a.y + b.y) / 2;
            const landLength = Math.hypot(centre.x - midX, centre.y - midY) || 1;
            const ux = (centre.x - midX) / landLength;
            const uy = (centre.y - midY) / landLength;
            // A continuous wet line ties the blobs together, so the bank reads
            // as one shore and not as a chain of separate stones.
            ctx.strokeStyle = 'rgba(181,154,114,0.34)';
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(a.x - ux * 1.5, a.y - uy * 1.5);
            ctx.lineTo(b.x - ux * 1.5, b.y - uy * 1.5);
            ctx.stroke();
            const steps = 9;
            for (let i = 0; i < steps; i += 1) {
              const t = (i + 0.5) / steps;
              const along = (hash2(x * 31 + i, y * 17 + side, 91) - 0.5) * 9;
              const cx = a.x + ex * t + (ey / edgeLength) * along;
              const cy = a.y + ey * t - (ex / edgeLength) * along;
              const size = 0.6 + hash2(x + i, y + side, 92) * 0.5;
              blob(
                cx + ux * 3.2 * size,
                cy + uy * 3.2 * size,
                (5.6 + 2.6 * hash2(i, x, 94)) * size,
                `rgba(216,192,142,${(0.3 + 0.2 * hash2(i, side, 93)).toFixed(3)})`,
              );
              blob(
                cx + ux * 7.5 * size,
                cy + uy * 7.5 * size,
                (4.2 + 2.2 * hash2(i, y, 99)) * size,
                `rgba(205,182,134,${(0.16 + 0.14 * hash2(i, x + i, 89)).toFixed(3)})`,
              );
              blob(
                cx - ux * 1.4 * size,
                cy - uy * 1.4 * size,
                (3.4 + 1.6 * hash2(i, y, 95)) * size,
                'rgba(169,143,104,0.28)',
              );
              if (hash2(i, x + y, 96) > 0.45) {
                blob(
                  cx - ux * 4.2 * size,
                  cy - uy * 4.2 * size,
                  (1.4 + 1.1 * hash2(i, x, 98)) * size,
                  `rgba(233,246,240,${(0.12 + 0.14 * hash2(i, y + x, 97)).toFixed(3)})`,
                );
              }
            }
          }
        }
      }
      const key = `shore_${index}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas);
      this.add.image(minX, minY, key).setOrigin(0, 0).setScale(2).setDepth(-9850);
    });
  }

  /** Geometry mask of the playable diamond, shared by the meadow surfaces. */
  private mapMask(): Phaser.Display.Masks.GeometryMask {
    const shape = this.make.graphics({}, false);
    const pts = [
      gridToScreen(0, 0),
      gridToScreen(MAP_SIZE, 0),
      gridToScreen(MAP_SIZE, MAP_SIZE),
      gridToScreen(0, MAP_SIZE),
    ];
    shape.fillStyle(0xffffff, 1);
    shape.beginPath();
    shape.moveTo(pts[0].x, pts[0].y);
    pts.slice(1).forEach((pt) => shape.lineTo(pt.x, pt.y));
    shape.closePath();
    shape.fillPath();
    return shape.createGeometryMask();
  }

  /**
   * Turn a diamond tile into a seamless square: the central patch is mirrored
   * into four quadrants, so every edge matches by construction. One repeating
   * surface replaces a sprite per tile with no visible seam.
   */
  private seamlessTileTexture(sourceKey: string, frame: string | undefined): string {
    const key = `seamless_${sourceKey}`;
    if (this.textures.exists(key)) return key;
    const texture = this.textures.get(sourceKey);
    const source = texture.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
    const found = frame !== undefined ? texture.get(frame) : texture.get();
    const cut = found && found.cutWidth ? found : { cutX: 0, cutY: 0, cutWidth: source.width, cutHeight: source.height };
    const patchW = Math.max(8, Math.round(cut.cutWidth / 2));
    const patchH = Math.max(8, Math.round(cut.cutHeight / 2));
    const patchX = cut.cutX + Math.round((cut.cutWidth - patchW) / 2);
    const patchY = cut.cutY + Math.round((cut.cutHeight - patchH) / 2);
    const canvas = document.createElement('canvas');
    canvas.width = cut.cutWidth;
    canvas.height = cut.cutHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return sourceKey;
    const halfW = canvas.width / 2;
    const halfH = canvas.height / 2;
    const quadrants = [
      { x: 0, y: 0, sx: 1, sy: 1 },
      { x: halfW, y: 0, sx: -1, sy: 1 },
      { x: 0, y: halfH, sx: 1, sy: -1 },
      { x: halfW, y: halfH, sx: -1, sy: -1 },
    ];
    for (const q of quadrants) {
      ctx.save();
      ctx.translate(q.x + (q.sx < 0 ? halfW : 0), q.y + (q.sy < 0 ? halfH : 0));
      ctx.scale(q.sx, q.sy);
      ctx.drawImage(source as CanvasImageSource, patchX, patchY, patchW, patchH, 0, 0, halfW, halfH);
      ctx.restore();
    }
    this.textures.addCanvas(key, canvas);
    return key;
  }

  private startWaterAnimation(frames: string[], fps: number, loop: boolean): void {
    this.waterFrames = frames;
    this.waterFrameIndex = 0;
    this.waterTimer?.remove(false);
    const delay = Math.max(40, Math.round(1000 / Math.max(1, fps)));
    this.waterTimer = this.time.addEvent({
      delay,
      loop,
      callback: () => {
        if (!this.waterFrames.length || !this.waterSurface) return;
        this.waterFrameIndex = (this.waterFrameIndex + 1) % this.waterFrames.length;
        this.waterSurface.setTexture(this.waterFrames[this.waterFrameIndex]);
      },
    });
  }

  /**
   * Build one seamless water texture from a frame of the delivered sheet.
   *
   * The frame is a diamond with a soft edge, so it cannot repeat. The central
   * patch is mirrored into four quadrants: the edges match by construction, the
   * texture repeats without a seam, and the detail stays at full size. The
   * result is a canvas texture, not a change to the delivered file.
   */
  private seamlessWaterTexture(sourceKey: string, frame: string | undefined, index: number): string {
    const key = `water_seamless_${index}`;
    if (this.textures.exists(key)) return key;
    const texture = this.textures.get(sourceKey);
    const source = texture.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
    const found = frame !== undefined ? texture.get(frame) : texture.get();
    const cut = found && found.cutWidth ? found : { cutX: 0, cutY: 0, cutWidth: source.width, cutHeight: source.height };
    const patchW = Math.max(8, Math.round(cut.cutWidth / 2));
    const patchH = Math.max(8, Math.round(cut.cutHeight / 2));
    const patchX = cut.cutX + Math.round((cut.cutWidth - patchW) / 2);
    const patchY = cut.cutY + Math.round((cut.cutHeight - patchH) / 2);
    const canvas = document.createElement('canvas');
    canvas.width = cut.cutWidth;
    canvas.height = cut.cutHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return sourceKey;
    const halfW = canvas.width / 2;
    const halfH = canvas.height / 2;
    const quadrants = [
      { x: 0, y: 0, sx: 1, sy: 1 },
      { x: halfW, y: 0, sx: -1, sy: 1 },
      { x: 0, y: halfH, sx: 1, sy: -1 },
      { x: halfW, y: halfH, sx: -1, sy: -1 },
    ];
    for (const q of quadrants) {
      ctx.save();
      ctx.translate(q.x + (q.sx < 0 ? halfW : 0), q.y + (q.sy < 0 ? halfH : 0));
      ctx.scale(q.sx, q.sy);
      ctx.drawImage(source as CanvasImageSource, patchX, patchY, patchW, patchH, 0, 0, halfW, halfH);
      ctx.restore();
    }
    // The mirrored patch keeps the shading of the delivered frame, and that
    // shading repeats as a visible grid. A flat wash plus fine noise keeps the
    // colour of the art but removes the structure that made the tiles read.
    const sample = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    for (let i = 0; i < sample.length; i += 16) {
      r += sample[i];
      g += sample[i + 1];
      b += sample[i + 2];
      count += 1;
    }
    r = Math.round(r / count);
    g = Math.round(g / count);
    b = Math.round(b / count);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (hash2(i, index, 77) - 0.5) * 9;
      data[i] = Math.max(0, Math.min(255, data[i] + n));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
    }
    ctx.putImageData(pixels, 0, 0);
    // Soft caustics, drawn across the seams so no edge is left bare.
    for (let i = 0; i < 26; i += 1) {
      const cx = hash2(i, index, 81) * canvas.width;
      const cy = hash2(i, index, 82) * canvas.height;
      const len = 10 + hash2(i, index, 83) * 26;
      ctx.strokeStyle = `rgba(226,248,252,${(0.05 + hash2(i, index, 84) * 0.07).toFixed(3)})`;
      ctx.lineWidth = 1.2 + hash2(i, index, 85) * 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - len, cy);
      ctx.quadraticCurveTo(cx, cy - 5 - hash2(i, index, 86) * 6, cx + len, cy + 1);
      ctx.stroke();
    }
    this.textures.addCanvas(key, canvas);
    return key;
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

  /**
   * Scenery in natural groups.
   *
   * The old version scattered single props on a hash grid, so the forest looked
   * like noise. Now every group has one dominant species, a radius, a count and
   * sometimes a clearing in the middle; a quarter of the props are bushes at the
   * edge. Groups keep away from the build zone, the water and each other, so the
   * valley reads as woods, groves and thickets.
   */
  private spawnScenery(): void {
    const q = this.quality();
    const clusters = q === 'low' ? 18 : q === 'high' ? 46 : 32;
    const maxItems = q === 'low' ? 110 : q === 'high' ? 300 : 200;
    let placed = 0;
    const centres: { x: number; y: number }[] = [];
    for (let c = 0; c < clusters && placed < maxItems; c += 1) {
      let cx = 0;
      let cy = 0;
      let ok = false;
      for (let attempt = 0; attempt < 14 && !ok; attempt += 1) {
        cx = 1 + hash2(c, 51 + attempt, 3) * (MAP_SIZE - 2);
        cy = 1 + hash2(c, 71 + attempt, 3) * (MAP_SIZE - 2);
        const inside =
          cx > BUILD_ZONE.x0 - 2 && cx < BUILD_ZONE.x1 + 2 && cy > BUILD_ZONE.y0 - 2 && cy < BUILD_ZONE.y1 + 2;
        if (inside) continue;
        if (terrainAt(Math.floor(cx), Math.floor(cy)) === 'water') continue;
        ok = centres.every((other) => Math.hypot(other.x - cx, other.y - cy) > 2.6);
      }
      if (!ok) continue;
      centres.push({ x: cx, y: cy });
      const baseKind = terrainAt(Math.floor(cx), Math.floor(cy));
      const nearWater =
        terrainAt(Math.floor(cx) + 1, Math.floor(cy)) === 'water' ||
        terrainAt(Math.floor(cx) - 1, Math.floor(cy)) === 'water' ||
        terrainAt(Math.floor(cx), Math.floor(cy) + 1) === 'water';
      const roll = hash2(c, 53, 4);
      const species = nearWater
        ? roll > 0.55
          ? 'tree_sakura'
          : 'tree_bamboo'
        : roll > 0.62
          ? 'tree_sakura'
          : roll > 0.3
            ? 'tree_pine'
            : 'tree_common';
      const count = 3 + Math.floor(hash2(c, 54, 4) * 5);
      const radius = 1.1 + hash2(c, 55, 4) * 1.7;
      const clearing = hash2(c, 56, 4) > 0.72;
      for (let i = 0; i < count && placed < maxItems; i += 1) {
        const angle = (i / count) * Math.PI * 2 + hash2(c, 60 + i, 4) * 0.9;
        const spread = clearing ? 0.55 + hash2(c, 70 + i, 4) * 0.45 : 0.25 + hash2(c, 70 + i, 4) * 0.75;
        const tx = cx + Math.cos(angle) * radius * spread;
        const ty = cy + Math.sin(angle) * radius * spread * 0.8;
        if (terrainAt(Math.floor(tx), Math.floor(ty)) === 'water') continue;
        if (
          tx > BUILD_ZONE.x0 - 1 &&
          tx < BUILD_ZONE.x1 + 2 &&
          ty > BUILD_ZONE.y0 - 1 &&
          ty < BUILD_ZONE.y1 + 2
        ) {
          continue;
        }
        const isBush = i > 0 && hash2(c, 80 + i, 4) > 0.74;
        const id = baseKind === 'rock' ? (hash2(c, 91) > 0.5 ? 'rock_cluster' : 'rock_moss') : isBush ? 'bush' : species;
        const center = gridToScreen(tx, ty);
        const external = this.externalScenery(id);
        if (external) {
          const img = this.add
            .image(center.x + external.offset.x, center.y + external.offset.y, external.textureKey)
            .setOrigin(0.5, 1)
            .setScale(external.scale * (0.94 + hash2(c, 96 + i) * 0.12))
            .setDepth(center.y);
          if (hash2(c, 97 + i) > 0.5) img.setFlipX(true);
          this.decorations.push({ image: img, phase: hash2(c, 98 + i) * 6.28, sway: id !== 'bush' && !id.startsWith('rock') });
          placed += 1;
          continue;
        }
        const key = this.proceduralSceneryKey(id, c, i);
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

  /** Procedural stand-in for one scenery id, with the same variant spread. */
  private proceduralSceneryKey(id: string, c: number, i: number): string {
    switch (id) {
      case 'tree_sakura':
        return `tree_sakura_${Math.floor(hash2(c, 90 + i) * 5)}`;
      case 'tree_pine':
        return `tree_pine_${Math.floor(hash2(c, 91 + i) * 4)}`;
      case 'tree_bamboo':
        return `tree_bamboo_${Math.floor(hash2(c, 92 + i) * 4)}`;
      case 'tree_common':
        return `tree_common_${Math.floor(hash2(c, 93 + i) * 3)}`;
      case 'bush':
        return `bush_${Math.floor(hash2(c, 94 + i) * 5)}`;
      default:
        return `stone_${Math.floor(hash2(c, 95 + i) * 5)}`;
    }
  }

  /**
   * Which external sprite stands in for one scenery prop, or null to keep the
   * procedural painter. The species comes from the group, so the distribution
   * of sakura, pine, bamboo and bushes follows the cluster, not a per-prop roll.
   */
  private externalScenery(
    id: string,
  ): { textureKey: string; scale: number; offset: { x: number; y: number }; sway: boolean } | null {
    const category = id.startsWith('rock') ? 'rock' : 'vegetation';
    const resolved = resolveAsset({ category, id });
    if (!resolved || !this.textures.exists(resolved.textureKey)) return null;
    return {
      textureKey: resolved.textureKey,
      scale: resolved.scale * resolved.visualScale,
      offset: { x: resolved.offset.x, y: resolved.offset.y },
      sway: false,
    };
  }

  private spawnWaterLife(): void {
    this.spawnBoats();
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

  /**
   * Three boats on the river, placed only on navigable cells.
   *
   * The old boats moved along a straight screen line at a fixed depth, so the
   * wavy bank left them on the grass and the wrap at x > 700 put them outside
   * the map. Now every boat has a water mask built from `terrainAt`, a planned
   * route between navigable cells and a new destination when it arrives.
   */
  private spawnBoats(): void {
    this.boats.forEach((boat) => boat.image.destroy());
    this.boats = [];
    const mask = buildWaterMask();
    this.waterMask = mask;
    if (!mask.cells.length) return;
    // The river holds most of the mask; the lake is a separate small basin.
    const river = mask.cells.filter((cell) => cell.y >= 30);
    const pool = river.length > 6 ? river : mask.cells;
    const sorted = [...pool].sort((a, b) => a.x - b.x || a.y - b.y);
    const fractions = [0.16, 0.5, 0.84];
    fractions.forEach((fraction, index) => {
      const cell = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))];
      const agent = createBoat(cell, 0.28 + index * 0.05, index === 0 ? 0 : Math.PI);
      const position = gridToScreen(agent.x, agent.y);
      const image = this.add
        .image(position.x, position.y, 'boat')
        .setOrigin(0.5, 0.7)
        .setDepth(position.y + 10);
      const boat: BoatView = { image, agent, phase: index * 2.1 };
      this.assignBoatDestination(boat, mask);
      this.boats.push(boat);
    });
  }

  /** Plan a new route for a boat, from its current cell. */
  private assignBoatDestination(boat: BoatView, mask: WaterMask): void {
    const from = boatCell(boat.agent);
    const destination = chooseDestination(mask, from);
    if (!destination) {
      boat.agent.wait = 3;
      boat.agent.blocked = true;
      return;
    }
    const route = planBoatRoute(mask, from, destination);
    if (!setBoatRoute(boat.agent, route)) {
      boat.agent.wait = 3;
      return;
    }
  }

  /**
   * Move the boats. Every frame is checked against the water mask, so an
   * invalid cell can never be drawn, not even between two waypoints.
   */
  private updateBoats(dt: number): void {
    const mask = this.waterMask;
    if (!mask) return;
    for (const boat of this.boats) {
      const agent = boat.agent;
      boat.phase += dt;
      const outcome = stepBoat(agent, mask, dt);
      if (outcome === 'arrived' || (outcome === 'blocked' && !agent.route.length)) {
        if (!agent.wait && !agent.blocked) this.assignBoatDestination(boat, mask);
      }
      const cell = boatCell(agent);
      if (!isNavigable(mask, cell.x, cell.y)) {
        // Safety net only: it never runs in a correct route.
        this.boatViolations += 1;
        agent.x = agent.lastCell.x + 0.5;
        agent.y = agent.lastCell.y + 0.5;
        agent.route = [];
        agent.wait = 1;
      }
      const position = gridToScreen(agent.x, agent.y);
      const bob = Math.sin(boat.phase * 1.3) * 0.25;
      boat.image.setPosition(position.x, position.y + 2 + bob);
      boat.image.setRotation(screenHeading(agent.heading));
      boat.image.setDepth(position.y + 10);
    }
    if (this.boatDebugShown) this.drawBoatDebug(mask);
  }

  /** Dev harness: where each boat is, in tiles and in screen pixels. */
  boatReport(): {
    id: number;
    tile: { x: number; y: number };
    navigable: boolean;
    destination: { x: number; y: number } | null;
    route: { x: number; y: number }[];
    wait: number;
    blocked: boolean;
    violations: number;
    screen: { x: number; y: number };
    heading: number;
  }[] {
    const mask = this.waterMask;
    return this.boats.map((boat, index) => {
      const cell = boatCell(boat.agent);
      const destination = boat.agent.route.length
        ? boat.agent.route[boat.agent.route.length - 1]
        : null;
      return {
        id: index,
        tile: cell,
        navigable: mask ? isNavigable(mask, cell.x, cell.y) : false,
        destination: destination ? { x: destination.x, y: destination.y } : null,
        route: boat.agent.route.map((point) => ({ x: point.x, y: point.y })),
        wait: Math.round(boat.agent.wait * 100) / 100,
        blocked: boat.agent.blocked,
        violations: boat.agent.violations,
        screen: { x: Math.round(boat.image.x), y: Math.round(boat.image.y) },
        heading: Math.round(boat.agent.heading * 100) / 100,
      };
    });
  }

  /**
   * Debug view: navigable cells, bank margin, obstacles, routes, destinations
   * and the logical cell of every boat. Dev only; never enabled by the game.
   */
  setBoatDebug(on: boolean): boolean {
    this.boatDebugShown = on;
    if (!on) {
      this.boatDebugGfx?.clear();
      this.boatDebugGfx?.setVisible(false);
      return false;
    }
    if (!this.boatDebugGfx) {
      this.boatDebugGfx = this.add.graphics().setDepth(9500);
    }
    this.boatDebugGfx.setVisible(true);
    if (this.waterMask) this.drawBoatDebug(this.waterMask);
    return true;
  }

  private drawBoatDebug(mask: WaterMask): void {
    const g = this.boatDebugGfx;
    if (!g) return;
    g.clear();
    for (const key of mask.margin) {
      const [x, y] = key.split(',').map(Number);
      const pts = this.tilePoly(x, y);
      g.lineStyle(1, 0xff8a65, 0.5);
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i += 1) g.lineTo(pts[i].x, pts[i].y);
      g.closePath();
      g.strokePath();
    }
    for (const cell of mask.cells) {
      const pts = this.tilePoly(cell.x, cell.y);
      g.fillStyle(0x2ecc71, 0.18);
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i += 1) g.lineTo(pts[i].x, pts[i].y);
      g.closePath();
      g.fillPath();
    }
    for (const boat of this.boats) {
      const route = boat.agent.route;
      if (route.length > 1) {
        g.lineStyle(2, 0xffe082, 0.9);
        g.beginPath();
        const first = gridToScreen(route[0].x, route[0].y);
        g.moveTo(first.x, first.y);
        for (let i = 1; i < route.length; i += 1) {
          const point = gridToScreen(route[i].x, route[i].y);
          g.lineTo(point.x, point.y);
        }
        g.strokePath();
        const last = gridToScreen(route[route.length - 1].x, route[route.length - 1].y);
        g.lineStyle(2, 0x80d8ff, 0.95);
        g.strokeCircle(last.x, last.y, 9);
        g.lineBetween(last.x - 12, last.y, last.x + 12, last.y);
        g.lineBetween(last.x, last.y - 12, last.x, last.y + 12);
      }
      const cell = boatCell(boat.agent);
      const pts = this.tilePoly(cell.x, cell.y);
      g.lineStyle(2, 0xffffff, 0.95);
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i += 1) g.lineTo(pts[i].x, pts[i].y);
      g.closePath();
      g.strokePath();
    }
    for (const key of mask.blocked) {
      const [x, y] = key.split(',').map(Number);
      const pts = this.tilePoly(x, y);
      g.lineStyle(2, 0xff1744, 0.8);
      g.lineBetween(pts[0].x, pts[0].y, pts[2].x, pts[2].y);
      g.lineBetween(pts[1].x, pts[1].y, pts[3].x, pts[3].y);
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
      this.pointerSeen = true;
      const touch = pointer.wasTouch === true;
      // Two fingers are a pinch. A single-finger drag must not fight it, and a
      // press that starts a pinch must never place a building.
      if (this.input.pointer1.isDown && this.input.pointer2.isDown) {
        this.drag = null;
        this.pinchDistance = 0;
        this.pinchMid = null;
        return;
      }
      this.drag = {
        id: pointer.id,
        x: pointer.x,
        y: pointer.y,
        scrollX: cam.scrollX,
        scrollY: cam.scrollY,
        moved: false,
        button: pointer.button,
        touch,
      };
      if (!touch && pointer.button === 2) {
        const store = useGameStore.getState();
        store.setBuildMode(null);
        store.selectBuilding(null);
        store.setPanel(null);
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerSeen = true;
      const drag = this.drag;
      if (!drag || drag.id !== pointer.id) return;
      // A pinch owns both fingers: the update loop moves the camera for it.
      if (this.input.pointer1.isDown && this.input.pointer2.isDown) return;
      const distance = Phaser.Math.Distance.Between(pointer.x, pointer.y, drag.x, drag.y);
      if (distance > DRAG_THRESHOLD) drag.moved = true;
      if (!drag.moved) return;
      const mode = useGameStore.getState().buildMode;
      // A finger always moves the map, also while a building waits to be placed.
      // A finger has no second button, so panning cannot be reserved for one.
      const panning = drag.touch || drag.button === 2 || !mode;
      if (panning) {
        cam.scrollX = drag.scrollX - (pointer.x - drag.x) / cam.zoom;
        cam.scrollY = drag.scrollY - (pointer.y - drag.y) / cam.zoom;
      } else if (mode === 'road' && pointer.isDown) {
        this.placeRoadAtPointer(pointer);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const drag = this.drag;
      this.drag = null;
      this.lastRoadTile = '';
      this.pinchDistance = 0;
      this.pinchMid = null;
      if (!drag || drag.id !== pointer.id) return;
      if (drag.moved) return;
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

  /**
   * Tile under the pointer. On a touch screen the point sits above the finger,
   * so the ghost and the tap show the same tile and the hand hides neither.
   */
  private pointerTile(pointer: Phaser.Input.Pointer): { x: number; y: number } {
    const lift = pointer.wasTouch === true ? TOUCH_LIFT : 0;
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y - lift);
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
    // A new game starts from scratch: no stale roads, no stale ghost.
    this.lastSynced = null;
    this.lastRoadState = null;
    this.roadSignature = '';
    this.previewSignature = '';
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
    this.refreshCityGreen(state);
  }

  /**
   * Small plants in the open tiles of the city.
   *
   * The gaps between the quarters were bare grass. This pass puts tufts,
   * flowers and low bushes on the free tiles, so a garden, a square or the space
   * between two houses has some life. It is decoration only: no state, no cost,
   * no collision. The layer is rebuilt only when a building or a road changes,
   * and a tile that gets a building loses its plants.
   */
  private refreshCityGreen(state: GameState): void {
    const signature =
      state.buildings.map((b) => `${b.type}:${b.x}:${b.y}`).join('|') + '#' + state.roads.join('|');
    if (signature === this.cityGreenSignature) return;
    this.cityGreenSignature = signature;
    this.cityGreen.forEach((prop) => prop.destroy());
    this.cityGreen = [];
    const occupied = new Set<string>(state.roads);
    for (const b of state.buildings) {
      const def = BUILDINGS[b.type];
      for (let i = 0; i < def.size.w; i += 1) {
        for (let j = 0; j < def.size.h; j += 1) occupied.add(`${b.x + i},${b.y + j}`);
      }
    }
    const q = this.quality();
    const density = q === 'low' ? 0.16 : q === 'high' ? 0.4 : 0.28;
    for (let y = BUILD_ZONE.y0; y <= BUILD_ZONE.y1; y += 1) {
      for (let x = BUILD_ZONE.x0; x <= BUILD_ZONE.x1; x += 1) {
        if (occupied.has(`${x},${y}`)) continue;
        if (hash2(x, y, 401) > density) continue;
        const roll = hash2(x, y, 402);
        let key = 'tuft';
        let scale = 0.4 + hash2(x, y, 403) * 0.3;
        if (roll > 0.74) {
          key = `flower_${Math.floor(hash2(x, y, 404) * 6)}`;
          scale = 0.45 + hash2(x, y, 405) * 0.3;
        } else if (roll > 0.5) {
          key = `bush_${Math.floor(hash2(x, y, 406) * 5)}`;
          scale = 0.28 + hash2(x, y, 407) * 0.24;
        }
        const c = gridToScreen(x + 0.2 + hash2(x, y, 408) * 0.6, y + 0.2 + hash2(x, y, 409) * 0.6);
        this.cityGreen.push(this.add.image(c.x, c.y, key).setOrigin(0.5, 0.94).setScale(scale).setDepth(c.y - 2));
      }
    }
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
      const image = this.add.image(0, 0, `agent_${role}`).setOrigin(0.5, 1).setScale(0.3).setDepth(5000).setAlpha(0);
      const agent: AgentView = {
        image,
        path: [],
        index: 0,
        speed: 16,
        wait: Math.random() * 2,
        groundY: 0,
        pauseAtEnd: 0,
        heading: 0,
        travel: 0,
        placed: false,
        role,
        state: 'idle',
        frame: 0,
        frameCount: 2,
        fps: 0,
        phase: Math.random() * 6.28,
        targetType: '',
      };
      this.applyAgentLook(agent);
      this.agents.push(agent);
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
    // A visible citizen starts the new route where it stands. Only the first
    // route may place it at a door; after that there is no teleport.
    const from = agent.placed
      ? nearestWalkableTile(state, screenToTile(agent.image.x, agent.image.y), 4)
      : doorTile(Phaser.Utils.Array.GetRandom(homes));
    const home = from ?? doorTile(Phaser.Utils.Array.GetRandom(homes));
    const target = targets.length ? Phaser.Utils.Array.GetRandom(targets) : Phaser.Utils.Array.GetRandom(homes);
    agent.role = roleForBuilding(target.type);
    agent.state = 'walk';
    agent.targetType = target.type;
    agent.frame = 0;
    this.applyAgentLook(agent);
    const path = this.buildAgentPath(state, home, target);
    agent.path = path;
    agent.index = 0;
    agent.wait = 0;
    agent.travel = 0;
    agent.speed = Phaser.Math.FloatBetween(14, 24);
    if (path.length) {
      if (!agent.placed) {
        agent.image.setPosition(path[0].x, path[0].y);
        agent.groundY = path[0].y;
        agent.image.setAlpha(1);
        agent.placed = true;
      }
    }
  }

  /**
   * Put the right art, scale and frame rate on one citizen.
   *
   * The delivered idle image is 96x96 at density 2, so its world scale is 0.5;
   * the procedural painter is a taller canvas and keeps 0.3. The state comes
   * from what the citizen is doing, so a future articulated sheet only has to
   * appear in `CHARACTER_STATE_ART`.
   */
  private applyAgentLook(agent: AgentView): void {
    const binding = resolveAsset({ category: 'character', id: agent.role, time: this.visualTime });
    const look = characterLook(agent.role, agent.state, binding, agent.frame);
    agent.image.setTexture(look.key, look.frame);
    agent.image.setScale(look.scale);
    if (look.external) {
      const frames = binding?.stateFrames?.length ?? binding?.frames?.length ?? 1;
      agent.frameCount = look.articulated ? Math.max(1, frames) : 1;
      agent.fps = look.articulated ? (look.fps ?? binding?.fps ?? 10) : 0;
    } else {
      agent.frameCount = 2;
      agent.fps = 4;
    }
    if (agent.frame >= agent.frameCount) agent.frame = 0;
  }

  private updateAgentTextures(): void {
    for (const agent of this.agents) this.applyAgentLook(agent);
  }

  /**
   * Walk from door to door on the walk grid. Water and built footprints are
   * blocked, so a citizen goes behind or around a building, never through it.
   */
  private buildAgentPath(
    state: GameState,
    from: { x: number; y: number },
    to: Building,
  ): { x: number; y: number }[] {
    const tiles = findWalkPath(state, from, doorTile(to));
    if (!tiles || !tiles.length) return [];
    const points = tiles.map((t) => {
      const c = gridToScreen(t.x + 0.5, t.y + 0.5);
      return { x: c.x, y: c.y + 3 };
    });
    // Straight runs become one segment, so the walk has no per-tile stutter.
    return points.filter((point, index) => {
      if (index === 0 || index === points.length - 1) return true;
      const previous = points[index - 1];
      const next = points[index + 1];
      const ax = point.x - previous.x;
      const ay = point.y - previous.y;
      const bx = next.x - point.x;
      const by = next.y - point.y;
      const cross = ax * by - ay * bx;
      return Math.abs(cross) > 0.01;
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
    // Phaser clamps its own delta, so its FPS reads high on a slow frame. The
    // wall clock does not lie.
    const now = performance.now();
    if (this.lastFrameAt > 0) {
      const real = now - this.lastFrameAt;
      if (real > 0) {
        const instant = 1000 / real;
        this.measuredFps = this.measuredFps === 0 ? instant : this.measuredFps * 0.85 + instant * 0.15;
      }
    }
    this.lastFrameAt = now;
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

    // Landscape motion: mist, clouds and the waterfall foam. Slow and light, so
    // the far hills breathe without pulling the eye from the city.
    for (const band of this.mistBands) {
      band.image.x += band.speed * dt;
      if (band.image.x > 2600) band.image.x = -2600;
    }
    for (const cloud of this.clouds) {
      cloud.image.x += cloud.speed * dt;
      if (cloud.image.x > cloud.base + 900) cloud.image.x = cloud.base - 900;
    }
    for (let i = 0; i < this.waterfallFoam.length; i += 1) {
      const foam = this.waterfallFoam[i];
      foam.setAlpha(0.2 + Math.abs(Math.sin(this.elapsed * 1.6 + i)) * 0.3);
      foam.setScale(0.85 + Math.abs(Math.sin(this.elapsed * 1.1 + i)) * 0.3, 1);
    }

    // Agents.
    for (const agent of this.agents) {
      if (agent.wait > 0) {
        agent.wait -= dt;
        if (agent.state !== 'idle') {
          agent.state = 'idle';
          agent.frame = 0;
          this.applyAgentLook(agent);
        }
        continue;
      }
      if (!agent.path.length) {
        // A citizen without a route keeps its feet on the ground and stays
        // visible: it rests, it does not blink in and out of the map.
        if (state && Math.random() < dt * 0.4) this.assignRoute(agent, state);
        continue;
      }
      let budget = agent.speed * dt;
      let guard = 0;
      while (budget > 0 && agent.path.length && guard < 64) {
        guard += 1;
        const target = agent.path[agent.index];
        if (!target) break;
        const dx = target.x - agent.image.x;
        const dy = target.y - agent.image.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.6) {
          agent.index += 1;
          if (agent.index >= agent.path.length) {
            agent.path = [];
            agent.index = 0;
            agent.wait = Phaser.Math.FloatBetween(0.4, 2.6);
            // Arrived: the worker starts working, the others rest.
            agent.state = stateForArrival(agent.role);
            agent.frame = 0;
            this.applyAgentLook(agent);
            if (state && Math.random() < 0.65) this.assignRoute(agent, state);
            break;
          }
          continue;
        }
        const step = Math.min(dist, budget);
        const nx = agent.image.x + (dx / dist) * step;
        const ny = agent.image.y + (dy / dist) * step;
        // The feet stay on the ground: no vertical bob, no scale change and no
        // rotation of the whole sprite. The walk cycle reads the distance.
        agent.image.setPosition(nx, ny);
        agent.groundY = ny;
        agent.travel += step;
        agent.heading = Math.atan2(dy, dx);
        budget -= step;
        const tile = screenToTile(nx, ny);
        const doorFloor = this.doorDepths.get(`${tile.x},${tile.y}`);
        agent.image.setDepth(doorFloor === undefined ? ny : Math.max(ny, doorFloor));
        if (Math.abs(dx) > 0.2) agent.image.setFlipX(dx < 0);
        agent.image.setAlpha(Math.min(1, agent.image.alpha + dt * 3));
        if (agent.state !== 'walk') {
          agent.state = 'walk';
          this.applyAgentLook(agent);
        }
        // The cycle advances with the distance walked, so the feet do not
        // skate at a slow speed and do not jump at a fast one.
        const cycle = walkFrame(agent.travel, ANIMATION_STATES.walk.frames, ANIMATION_STATES.walk.stridePx);
        if (cycle !== agent.frame && agent.frameCount > 1) {
          agent.frame = cycle;
          const look = characterLook(
            agent.role,
            agent.state,
            resolveAsset({ category: 'character', id: agent.role, time: this.visualTime }),
            agent.frame,
          );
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

    // Boats: routes on the water mask, never a straight line across land.
    this.updateBoats(dt);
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

    // Pinch: zoom around the two fingers, and move the map with them, so a
    // two-finger drag needs no separate gesture.
    const p1 = this.input.pointer1;
    const p2 = this.input.pointer2;
    if (p1.isDown && p2.isDown) {
      const distance = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      if (this.pinchDistance > 0 && distance > 0) {
        const before = cam.getWorldPoint(mid.x, mid.y);
        const factor = distance / this.pinchDistance;
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * factor, this.zoomLimits.min, this.zoomLimits.max));
        const after = cam.getWorldPoint(mid.x, mid.y);
        cam.scrollX += before.x - after.x;
        cam.scrollY += before.y - after.y;
        if (this.pinchMid) {
          cam.scrollX -= (mid.x - this.pinchMid.x) / cam.zoom;
          cam.scrollY -= (mid.y - this.pinchMid.y) / cam.zoom;
        }
      }
      this.pinchDistance = distance;
      this.pinchMid = mid;
    } else {
      this.pinchDistance = 0;
      this.pinchMid = null;
    }
  }

  /**
   * Draw the road network as a dirt path. Roads are part of the simulation but
   * had no visual before Phase 1.3.3: the demo city showed empty ground where
   * the citizens were already walking. Redrawn only when the network changes.
   */
  private updateRoads(state: GameState): void {
    // The state is a fresh clone on every change, so the signature is rebuilt
    // at most once per change, not on every frame.
    if (state === this.lastRoadState) return;
    this.lastRoadState = state;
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
    const tiles: { x: number; y: number; pts: { x: number; y: number }[]; center: { x: number; y: number } }[] = [];
    for (const key of state.roads) {
      const [x, y] = key.split(',').map(Number);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      tiles.push({ x, y, pts: this.tilePoly(x, y), center: gridToScreen(x + 0.5, y + 0.5) });
    }
    const sides: [number, number, number][] = [
      [1, 0, 1],
      [0, 1, 2],
      [-1, 0, 3],
      [0, -1, 0],
    ];

    // 1. The surface of every tile.
    for (const tile of tiles) {
      if (useMaterial) {
        this.roadTiles.push(
          this.add
            .image(tile.center.x, tile.center.y, material!.textureKey)
            .setOrigin(0.5, 0.5)
            .setScale(material!.scale * material!.visualScale)
            .setDepth(-8950),
        );
      } else {
        g.fillStyle(0xbfa179, 0.95);
        g.beginPath();
        g.moveTo(tile.pts[0].x, tile.pts[0].y);
        for (let i = 1; i < tile.pts.length; i += 1) g.lineTo(tile.pts[i].x, tile.pts[i].y);
        g.closePath();
        g.fillPath();
      }
    }

    // 1b. Shared vertices. Four diamonds meet at a point: antialiasing leaves
    // a one-pixel grass speck there, and that speck is the visible joint. A
    // small pad in the material colour closes every corner and every edge end.
    const vertices = new Map<string, { x: number; y: number; count: number }>();
    for (const tile of tiles) {
      for (const point of tile.pts) {
        const key = `${Math.round(point.x * 10)},${Math.round(point.y * 10)}`;
        const entry = vertices.get(key);
        if (entry) entry.count += 1;
        else vertices.set(key, { x: point.x, y: point.y, count: 1 });
      }
    }
    for (const vertex of vertices.values()) {
      if (vertex.count < 2) continue;
      g.fillStyle(useMaterial ? 0xc8ab7f : 0xbfa179, 1);
      g.fillCircle(vertex.x, vertex.y, 2.8);
    }

    // 2. Joints and wear. Two tiles of the same material meet on a soft,
    // antialiased edge, so the seam shows the grass underneath. A short stroke
    // of the material colour closes it; the worn centre and the gravel keep the
    // surface from reading as flat paint.
    for (const tile of tiles) {
      const { x, y, pts, center } = tile;
      for (const [dx, dy, side] of sides) {
        if (!roads.has(`${x + dx},${y + dy}`)) continue;
        const a = pts[side];
        const b = pts[(side + 1) % 4];
        // Wide underlay first: the stroke has round caps, so the seam is
        // sealed past both vertices, not only along the edge itself.
        g.lineStyle(8, useMaterial ? 0xc8ab7f : 0xbfa179, 1);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
        g.lineStyle(4.5, ROAD_JOINT_COLOR, 0.95);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
        for (let i = 0; i < 3; i += 1) {
          const t = 0.2 + 0.3 * i + hash2(x * 5 + i, y * 3, 61) * 0.12;
          const r = 1 + hash2(i, x + y, 62) * 1.4;
          g.fillStyle(0x9c7a4d, 0.28);
          g.fillRect(a.x + (b.x - a.x) * t - r, a.y + (b.y - a.y) * t - r, r * 2, r * 2);
        }
      }
      // Worn centre, inset toward the middle of the tile.
      g.fillStyle(0xd9c7a2, useMaterial ? 0.16 : 0.55);
      g.beginPath();
      pts.forEach((point, index) => {
        const px = point.x + (center.x - point.x) * 0.3;
        const py = point.y + (center.y - point.y) * 0.3;
        if (index === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      });
      g.closePath();
      g.fillPath();
      // A few pebbles, deterministic per tile.
      for (let i = 0; i < 4; i += 1) {
        const corner = pts[i % 4];
        const reach = 0.25 + hash2(x * 7 + i, y * 11, 63) * 0.5;
        const r = 0.9 + hash2(i, y, 65) * 1.3;
        g.fillStyle(0x9c7a4d, 0.22 + hash2(i, x, 64) * 0.18);
        g.fillRect(
          center.x + (corner.x - center.x) * reach - r,
          center.y + (corner.y - center.y) * reach - r,
          r * 2,
          r * 2,
        );
      }
    }

    // 2b. Dead ends. A tile with one neighbour is a termination: a round pad
    // inside the diamond reads as a turning place, not as a cut tile.
    for (const tile of tiles) {
      const links = sides.filter(([dx, dy]) => roads.has(`${tile.x + dx},${tile.y + dy}`)).length;
      if (links !== 1) continue;
      g.fillStyle(useMaterial ? 0xc8ab7f : 0xbfa179, 1);
      g.fillCircle(tile.center.x, tile.center.y, 19);
      g.lineStyle(1.6, 0x8d7048, 0.7);
      g.strokeCircle(tile.center.x, tile.center.y, 19);
    }

    // 3. Only the border between road and grass is drawn, with a rounded end
    // at every exposed corner so the outline has no sharp spikes.
    g.lineStyle(1.6, 0x8d7048, 0.7);
    for (const tile of tiles) {
      const { x, y, pts } = tile;
      for (const [dx, dy, side] of sides) {
        if (roads.has(`${x + dx},${y + dy}`)) continue;
        const a = pts[side];
        const b = pts[(side + 1) % 4];
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
        g.fillStyle(0x8d7048, 0.7);
        g.fillRect(a.x - 0.9, a.y - 0.9, 1.8, 1.8);
        g.fillRect(b.x - 0.9, b.y - 0.9, 1.8, 1.8);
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
    // The diamond lattice is two families of straight lines, not one diamond
    // per tile: 34 strokes instead of 256, and the same picture. A Graphics is
    // re-rendered every frame, so its path count is a frame cost.
    this.gridOverlay.lineStyle(1, 0xfff0c0, 0.1);
    for (let x = BUILD_ZONE.x0; x <= BUILD_ZONE.x1 + 1; x += 1) {
      const a = gridToScreen(x, BUILD_ZONE.y0);
      const b = gridToScreen(x, BUILD_ZONE.y1 + 1);
      this.gridOverlay.beginPath();
      this.gridOverlay.moveTo(a.x, a.y);
      this.gridOverlay.lineTo(b.x, b.y);
      this.gridOverlay.strokePath();
    }
    for (let y = BUILD_ZONE.y0; y <= BUILD_ZONE.y1 + 1; y += 1) {
      const a = gridToScreen(BUILD_ZONE.x0, y);
      const b = gridToScreen(BUILD_ZONE.x1 + 1, y);
      this.gridOverlay.beginPath();
      this.gridOverlay.moveTo(a.x, a.y);
      this.gridOverlay.lineTo(b.x, b.y);
      this.gridOverlay.strokePath();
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

  /**
   * Placement ghost under the pointer. It is redrawn only when the tile, the
   * mode or the verdict changes: a Graphics rebuilt every frame is a cost that
   * a phone pays in dropped frames, and the ghost is still in the same place.
   */
  private updatePreview(state: GameState): void {
    const store = useGameStore.getState();
    const mode = store.buildMode;
    if (!mode) {
      if (this.previewSignature) {
        this.previewSignature = '';
        this.highlight.clear();
      }
      this.previewImage?.setVisible(false);
      return;
    }
    const pointer = this.input.activePointer;
    const cam = this.cameras.main;
    // Before the first touch the ghost waits in the middle of the view, so the
    // player sees it at once after choosing a building.
    const onMap =
      this.pointerSeen &&
      pointer.x >= 0 &&
      pointer.y >= 0 &&
      pointer.x <= this.scale.width &&
      pointer.y <= this.scale.height;
    const tile = onMap ? this.pointerTile(pointer) : screenToTile(cam.midPoint.x, cam.midPoint.y);

    if (mode === 'demolish') {
      const target = buildingAt(state, tile.x, tile.y);
      const signature = `demolish:${target?.id ?? 'none'}`;
      if (signature === this.previewSignature) return;
      this.previewSignature = signature;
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
      const check = canPlaceRoad(state, tile.x, tile.y);
      const signature = `road:${tile.x},${tile.y}:${check.ok ? 1 : 0}`;
      if (signature === this.previewSignature) return;
      this.previewSignature = signature;
      this.previewImage?.setVisible(false);
      this.highlight.clear();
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
    const signature = `${mode}:${originX},${originY}:${valid ? 1 : 0}`;
    if (signature === this.previewSignature) return;
    this.previewSignature = signature;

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
        this.previewImage = this.add.image(0, 0, key).setDepth(9500);
      } else {
        this.previewImage.setTexture(key);
      }
      this.previewImage.setOrigin(art.originX, art.originY);
      this.previewImage.setDisplaySize(art.canvas.width / ART_SCALE, art.canvas.height / ART_SCALE);
      this.previewKey = key;
    }
    if (this.previewImage) {
      const center = footprintCenter(originX, originY, def.size.w, def.size.h);
      // Above the city: a tree or a roof must not hide where the house lands.
      this.previewImage.setVisible(true);
      this.previewImage.setPosition(center.x, center.y);
      this.previewImage.setDepth(9500);
      this.previewImage.setAlpha(0.78);
      this.previewImage.setTint(valid ? 0x9cf7c0 : 0xff9b96);
    }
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
    input: { activePointers: 3 },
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
