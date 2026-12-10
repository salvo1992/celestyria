import Phaser from 'phaser';
import type { Building, GameState } from '../core/types';
import { BUILDINGS } from '../config/buildings';
import { BUILD_ZONE, MAP_SIZE, terrainAt, tileKey, tileShade } from '../world/terrain';
import {
  TILE_H,
  TILE_W,
  buildingAt,
  canPlaceRoad,
  checkPlacement,
  findRoadPath,
  footprintCenter,
  gridToScreen,
  nearestRoad,
  screenToTile,
} from '../world/grid';
import { useGameStore } from '../../store/gameStore';
import {
  ART_SCALE,
  TERRAIN_COLORS,
  paintBoat,
  paintBuilding,
  paintCitizen,
  paintGlow,
  paintPetal,
  paintRockSprite,
  paintScaffold,
  paintSmoke,
  paintTreeSprite,
} from './art';
import { emitFx, onFx, type FxEvent } from './bridge';
import { dayProgress, seasonOf } from '../simulation/economy';

const HW = TILE_W / 2;
const HH = TILE_H / 2;

interface BuildingView {
  image: Phaser.GameObjects.Image;
  scaffold?: Phaser.GameObjects.Image;
  signature: string;
}

interface AgentView {
  image: Phaser.GameObjects.Image;
  path: { x: number; y: number }[];
  index: number;
  speed: number;
  wait: number;
  groundY: number;
  pauseAtEnd: number;
}

interface Petal {
  image: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
}

const AGENT_ROLES = ['farmer', 'artisan', 'merchant', 'scholar', 'noble'] as const;

export class CityScene extends Phaser.Scene {
  private terrain!: Phaser.GameObjects.Graphics;
  private highlight!: Phaser.GameObjects.Graphics;
  private decorations: Phaser.GameObjects.Image[] = [];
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

  constructor() {
    super('city');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#1d3a4f');
    this.ensureTextures();
    this.drawTerrain();
    this.spawnScenery();
    this.spawnWaterLife();
    this.spawnPetals();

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
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdownScene, this);
    if (state) this.syncState(state);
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
    cam.centerOn(focus.x, focus.y);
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

  private ensureTextures(): void {
    this.addCanvas('petal', paintPetal());
    this.addCanvas('smoke', paintSmoke());
    this.addCanvas('glow', paintGlow());
    this.addCanvas('boat', paintBoat());
    this.addCanvas('tree_sakura', paintTreeSprite('sakura'));
    this.addCanvas('tree_pine', paintTreeSprite('pine'));
    this.addCanvas('tree_bamboo', paintTreeSprite('bamboo'));
    this.addCanvas('rock_prop', paintRockSprite());
    for (const role of AGENT_ROLES) {
      this.addCanvas(`agent_${role}`, paintCitizen(role));
    }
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
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const kind = terrainAt(x, y);
        const palette = TERRAIN_COLORS[kind] ?? TERRAIN_COLORS.grass;
        const shade = tileShade(x, y);
        const color = Phaser.Display.Color.HexStringToColor(palette[Math.floor(shade * palette.length)]).color;
        this.drawTile(g, x, y, color, 1);
        if (kind === 'water') {
          // A lighter bank line on the upper edge.
          const a = gridToScreen(x, y);
          const b = gridToScreen(x + 1, y);
          g.lineStyle(1.5, 0x9be8f0, 0.25);
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.strokePath();
        } else if (kind === 'grass') {
          g.fillStyle(0x4f8f3a, 0.18 + shade * 0.1);
          const c = gridToScreen(x + 0.5, y + 0.5);
          g.fillCircle(c.x + (shade - 0.5) * 26, c.y + (shade - 0.5) * 10, 1.4 + shade * 1.6);
        }
      }
    }

    // Buildable area border: a soft gold line.
    const corners = [
      gridToScreen(BUILD_ZONE.x0, BUILD_ZONE.y0),
      gridToScreen(BUILD_ZONE.x1 + 1, BUILD_ZONE.y0),
      gridToScreen(BUILD_ZONE.x1 + 1, BUILD_ZONE.y1 + 1),
      gridToScreen(BUILD_ZONE.x0, BUILD_ZONE.y1 + 1),
    ];
    g.lineStyle(2, 0xffc83d, 0.35);
    g.beginPath();
    g.moveTo(corners[0].x, corners[0].y);
    corners.slice(1).forEach((c) => g.lineTo(c.x, c.y));
    g.closePath();
    g.strokePath();

    // Fog outside the valley.
    const fog = this.add.graphics().setDepth(-9000);
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        if (x >= BUILD_ZONE.x0 - 2 && x <= BUILD_ZONE.x1 + 2 && y >= BUILD_ZONE.y0 - 2 && y <= BUILD_ZONE.y1 + 2) continue;
        if (terrainAt(x, y) === 'water') continue;
        this.drawTile(fog, x, y, 0x14243d, 0.16);
      }
    }
    fog.setDepth(-9000);
  }

  private spawnScenery(): void {
    let count = 0;
    for (let y = 0; y < MAP_SIZE && count < 150; y++) {
      for (let x = 0; x < MAP_SIZE && count < 150; x++) {
        const kind = terrainAt(x, y);
        if (kind !== 'forest' && kind !== 'rock') continue;
        const shade = tileShade(x, y);
        if (shade < 0.28) continue;
        const center = gridToScreen(x + 0.5 + (shade - 0.5) * 0.4, y + 0.5);
        const key =
          kind === 'rock'
            ? 'rock_prop'
            : shade > 0.72
              ? 'tree_sakura'
              : shade > 0.45
                ? 'tree_pine'
                : 'tree_bamboo';
        const img = this.add
          .image(center.x, center.y, key)
          .setOrigin(0.5, 0.92)
          .setScale(0.7 + shade * 0.5)
          .setDepth(center.y);
        if (shade > 0.86) img.setFlipX(true);
        this.decorations.push(img);
        count += 1;
      }
    }
    // Bamboo and sakura inside the valley, on the border cells only.
    const border = [
      { x: BUILD_ZONE.x0 - 1, y: BUILD_ZONE.y0 + 2 },
      { x: BUILD_ZONE.x0 - 1, y: BUILD_ZONE.y1 - 2 },
      { x: BUILD_ZONE.x1 + 1, y: BUILD_ZONE.y0 + 3 },
      { x: BUILD_ZONE.x1 + 1, y: BUILD_ZONE.y1 - 1 },
    ];
    border.forEach((t, i) => {
      const c = gridToScreen(t.x + 0.5, t.y + 0.5);
      this.add
        .image(c.x, c.y, i % 2 ? 'tree_sakura' : 'tree_bamboo')
        .setOrigin(0.5, 0.92)
        .setScale(0.9)
        .setDepth(c.y);
    });
  }

  private spawnWaterLife(): void {
    // Boats travel along the river.
    for (let i = 0; i < 3; i++) {
      const start = gridToScreen(4 + i * 9, 35.5);
      const boat = this.add.image(start.x, start.y, 'boat').setOrigin(0.5, 0.7).setDepth(start.y + 10);
      this.boats.push({ image: boat, phase: i * 2.1, speed: 8 + i * 2.5 });
    }
    // Water glints.
    for (let i = 0; i < 14; i++) {
      const x = 2 + ((i * 7) % 36);
      const y = 34 + (i % 4);
      const c = gridToScreen(x + 0.5, y + 0.5);
      const glint = this.add
        .ellipse(c.x, c.y, 16 + (i % 3) * 8, 3, 0xd6f7ff, 0.35)
        .setDepth(-9500);
      this.waterGlints.push(glint);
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
      const nextZoom = Phaser.Math.Clamp(cam.zoom - dy * 0.0012, 0.4, 1.9);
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
    });
    this.buildingViews.clear();
    this.agents.forEach((a) => a.image.destroy());
    this.agents = [];
    this.glows.forEach((g) => g.image.destroy());
    this.glows = [];
  }

  private syncState(state: GameState): void {
    this.syncBuildings(state);
    this.syncAgents(state);
    this.syncGlows(state);
  }

  private syncBuildings(state: GameState): void {
    const seen = new Set<string>();
    const store = useGameStore.getState();
    for (const b of state.buildings) {
      seen.add(b.id);
      const def = BUILDINGS[b.type];
      const signature = `${b.type}:${b.level}:${b.status}:${b.pendingEndsAt ?? 0}`;
      const center = footprintCenter(b.x, b.y, def.size.w, def.size.h);
      let view = this.buildingViews.get(b.id);

      if (!view) {
        const art = paintBuilding(b.type, b.level);
        const key = `bld:${b.type}:${b.level}`;
        this.addCanvas(key, art.canvas);
        const image = this.add
          .image(center.x, center.y, key)
          .setOrigin(art.originX, art.originY)
          .setDisplaySize(art.canvas.width / ART_SCALE, art.canvas.height / ART_SCALE)
          .setDepth(center.y);
        view = { image, signature };
        this.buildingViews.set(b.id, view);
        image.setScale(image.scaleX * 1.06, image.scaleY * 1.06);
        this.tweens.add({
          targets: image,
          scaleX: image.scaleX / 1.06,
          scaleY: image.scaleY / 1.06,
          duration: 320,
          ease: 'Back.easeOut',
        });
      } else if (view.signature !== signature) {
        const art = paintBuilding(b.type, b.level);
        const key = `bld:${b.type}:${b.level}`;
        this.addCanvas(key, art.canvas);
        view.image.setTexture(key);
        view.image.setOrigin(art.originX, art.originY);
        view.image.setDisplaySize(art.canvas.width / ART_SCALE, art.canvas.height / ART_SCALE);
        view.signature = signature;
      }
      view.image.setDepth(center.y);

      // Construction visuals.
      const needsScaffold = b.status !== 'ready';
      if (needsScaffold && !view.scaffold) {
        const art = paintScaffold(def.size.w, def.size.h);
        const key = `scaffold:${def.size.w}x${def.size.h}`;
        this.addCanvas(key, art.canvas);
        view.scaffold = this.add
          .image(center.x, center.y, key)
          .setOrigin(art.originX, art.originY)
          .setDisplaySize(art.canvas.width / ART_SCALE, art.canvas.height / ART_SCALE)
          .setDepth(center.y + 2)
          .setAlpha(0.9);
      } else if (!needsScaffold && view.scaffold) {
        view.scaffold.destroy();
        view.scaffold = undefined;
      }
      if (view.scaffold) view.scaffold.setDepth(center.y + 2);
      view.image.setAlpha(b.status === 'building' ? 0.45 : b.status === 'upgrading' ? 0.82 : 1);
    }

    for (const [id, view] of this.buildingViews) {
      if (seen.has(id)) continue;
      view.image.destroy();
      view.scaffold?.destroy();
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

  private syncGlows(state: GameState): void {
    const candidates = state.buildings.filter((b) => b.type === 'lantern' || b.type === 'temple' || b.type === 'palace' || b.type === 'market');
    const seen = new Set<string>();
    for (const b of candidates) {
      seen.add(b.id);
      let glow = this.glows.find((g) => g.buildingId === b.id);
      const def = BUILDINGS[b.type];
      const center = footprintCenter(b.x, b.y, def.size.w, def.size.h);
      if (!glow) {
        const image = this.add
          .image(center.x, center.y - (b.type === 'palace' ? 40 : 10), 'glow')
          .setScale(b.type === 'palace' ? 2.4 : 1)
          .setAlpha(0)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(center.y + 4);
        glow = { image, buildingId: b.id };
        this.glows.push(glow);
      }
      glow.image.setPosition(center.x, center.y - (b.type === 'palace' ? 40 : 10));
      glow.image.setDepth(center.y + 4);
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
      const image = this.add
        .image(0, 0, `agent_${role}`)
        .setOrigin(0.5, 1)
        .setScale(0.85)
        .setDepth(5000)
        .setAlpha(0);
      this.agents.push({ image, path: [], index: 0, speed: 16, wait: Math.random() * 2, groundY: 0, pauseAtEnd: 0 });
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

  private entryTile(b: Building): { x: number; y: number } {
    const def = BUILDINGS[b.type];
    return { x: b.x + Math.floor(def.size.w / 2), y: b.y + def.size.h };
  }

  private buildAgentPath(state: GameState, from: Building, to: Building): { x: number; y: number }[] {
    const fromTile = this.entryTile(from);
    const toTile = this.entryTile(to);
    const points: { x: number; y: number }[] = [];
    const fromCenter = footprintCenter(from.x, from.y, BUILDINGS[from.type].size.w, BUILDINGS[from.type].size.h);
    const toCenter = footprintCenter(to.x, to.y, BUILDINGS[to.type].size.w, BUILDINGS[to.type].size.h);
    points.push({ x: fromCenter.x, y: fromCenter.y + 6 });

    const startRoad = nearestRoad(state, fromTile, 8);
    const endRoad = nearestRoad(state, toTile, 8);
    if (startRoad && endRoad) {
      const path = findRoadPath(new Set(state.roads), tileKey(startRoad.x, startRoad.y), tileKey(endRoad.x, endRoad.y));
      if (path && path.length > 1) {
        path.forEach((key, i) => {
          if (i === 0) return;
          const [x, y] = key.split(',').map(Number);
          const c = gridToScreen(x + 0.5, y + 0.5);
          points.push({ x: c.x + Phaser.Math.FloatBetween(-6, 6), y: c.y + 4 });
        });
      }
    }
    points.push({ x: toCenter.x, y: toCenter.y + 8 });
    return points;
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
      this.updatePreview(state);
      this.updateTimeOfDay(state);
    } else {
      this.highlight.clear();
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
        agent.image.setDepth(agent.image.y);
        agent.image.setFlipX(dx < 0);
        agent.image.y += Math.sin(this.elapsed * 9 + agent.image.x * 0.05) * 0.25;
        agent.image.setAlpha(Math.min(1, agent.image.alpha + dt * 3));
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
      glint.setAlpha(0.18 + Math.abs(Math.sin(this.elapsed * 0.9 + i)) * 0.28);
    }

    // Pinch zoom.
    const p1 = this.input.pointer1;
    const p2 = this.input.pointer2;
    if (p1.isDown && p2.isDown) {
      const distance = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
      if (this.pinchDistance > 0) {
        const factor = distance / this.pinchDistance;
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * factor, 0.4, 1.9));
      }
      this.pinchDistance = distance;
    } else {
      this.pinchDistance = 0;
    }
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
    const { fraction } = dayProgress(state.elapsed);
    const daylight = Phaser.Math.Clamp((Math.sin((fraction - 0.25) * Math.PI * 2) + 0.35) * 1.4, 0, 1);
    const nightAlpha = (1 - daylight) * 0.5;
    this.nightOverlay.setAlpha(nightAlpha);
    const season = seasonOf(state.elapsed);
    const seasonColor = season === 'spring' ? 0xff92ba : season === 'summer' ? 0xffc83d : season === 'autumn' ? 0xe58a3a : 0x9fc7ff;
    this.seasonOverlay.setFillStyle(seasonColor, 0.07);
    const glowAlpha = (1 - daylight) * 0.75;
    for (const glow of this.glows) glow.image.setAlpha(glowAlpha);
    this.boats.forEach((boat) => boat.image.setTint(daylight < 0.35 ? 0x9fb4d0 : 0xffffff));
  }

  private shutdownScene(): void {
    this.unsubscribe?.();
    this.unsubscribeFx?.();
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
