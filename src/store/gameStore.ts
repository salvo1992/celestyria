import { create } from 'zustand';
import type {
  BuildingTypeId,
  DifficultyId,
  EconomyReport,
  GameSettings,
  GameState,
  OfflineSummary,
  ResourceId,
  SimNote,
} from '../game/core/types';
import { computeEconomy } from '../game/simulation/economy';
import {
  advanceCity,
  advanceTutorial,
  chooseEventChoice,
  claimQuest,
  createNewGame,
  demolishBuilding,
  placeBuilding,
  placeRoad,
  requestAid,
  skipTutorial,
  stepGame,
  tradeResource,
  updateSettings,
  upgradeBuilding,
} from '../game/simulation/engine';
import { advisorTips, type AdvisorTip } from '../game/simulation/advisor';
import { DEFAULT_SETTINGS, loadSettings, persistSettings } from '../game/config/settings';
import {
  applyOfflineProgress,
  deserialize,
  exportSaveText,
  importSaveText,
  serialize,
} from '../game/save/savegame';
import { clearSaves, hasSave as hasSaveDb, loadSlot, saveSlot } from '../game/save/storage';
import type { SaveFile } from '../game/core/types';
import { audio } from '../game/audio/audio';
import { emitFx } from '../game/rendering/bridge';

type Lang = 'it' | 'en';
export type PanelId = 'build' | 'market' | 'city' | 'settings' | 'quests' | 'advisor';
export type BuildMode = BuildingTypeId | 'road' | 'demolish' | null;

export interface Toast {
  id: string;
  key: string;
  params?: Record<string, string | number>;
  tone: 'info' | 'good' | 'bad';
}

export interface ConfirmRequest {
  kind: 'demolish' | 'reset';
  buildingId?: string;
  titleKey: string;
  bodyKey: string;
  params?: Record<string, string | number>;
}

interface Store {
  game: GameState | null;
  report: EconomyReport | null;
  tips: AdvisorTip[];
  screen: 'menu' | 'game';
  lang: Lang;
  ready: boolean;
  hasSave: boolean;
  selectedId: string | null;
  buildMode: BuildMode;
  panel: PanelId | null;
  resourceDetail: ResourceId | null;
  paused: boolean;
  speed: 1 | 2;
  toasts: Toast[];
  /** Consultable log of the most recent notifications. */
  notices: Toast[];
  noticeLogOpen: boolean;
  offline: OfflineSummary | null;
  confirm: ConfirmRequest | null;
  eventOpen: boolean;
  questsOpen: boolean;
  mobileSheet: 'quests' | 'advisor' | null;
  saveAt: number | null;

  init: () => Promise<void>;
  newGame: (difficulty: DifficultyId) => void;
  loadGame: () => Promise<void>;
  saveNow: () => Promise<void>;
  quitToMenu: () => void;
  tick: (seconds: number) => void;
  selectBuilding: (id: string | null) => void;
  setBuildMode: (mode: BuildMode) => void;
  setPanel: (panel: PanelId | null) => void;
  setResourceDetail: (resource: ResourceId | null) => void;
  toggleQuests: () => void;
  placeAt: (x: number, y: number) => void;
  requestDemolish: (id: string) => void;
  upgrade: (id: string) => void;
  confirmAction: () => void;
  cancelConfirm: () => void;
  requestReset: () => void;
  chooseEvent: (index: number) => void;
  claim: (questId: string) => void;
  advanceCityAction: () => void;
  trade: (resource: ResourceId, units: number, mode: 'buy' | 'sell') => void;
  askAid: () => void;
  changeSettings: (patch: Partial<GameSettings>) => void;
  setDifficulty: (difficulty: DifficultyId) => void;
  nextTutorialStep: () => void;
  skipTutorialStep: () => void;
  replayTutorial: () => void;
  dismissOffline: () => void;
  togglePause: () => void;
  setSpeed: (speed: 1 | 2) => void;
  setMobileSheet: (sheet: 'quests' | 'advisor' | null) => void;
  pushToast: (toast: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;
  toggleNoticeLog: (open?: boolean) => void;
  clearNotices: () => void;
  exportSave: () => void;
  importSave: (text: string) => boolean;
  resetGame: () => Promise<void>;
}

let toastSeq = 0;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function describeErrorKey(error: string): string {
  return `error.${error}`;
}

export const useGameStore = create<Store>()((set, get) => {
  function pushToastInternal(toast: Omit<Toast, 'id'>): void {
    const id = `t${++toastSeq}`;
    const entry = { ...toast, id };
    // One temporary message at a time; the rest go to the notice log.
    set((s) => ({ toasts: [entry], notices: [entry, ...s.notices].slice(0, 40) }));
    window.setTimeout(
      () => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      },
      toast.tone === 'bad' ? 7000 : 5200,
    );
  }

  function commit(state: GameState, notes: SimNote[], extra: Partial<Store> = {}): void {
    const report = computeEconomy(state);
    const tips = advisorTips(state, report);
    set({
      game: state,
      report,
      tips,
      selectedId: state.buildings.some((b) => b.id === get().selectedId) ? get().selectedId : null,
      ...extra,
    });
    notes.forEach((note) => {
      const tone: Toast['tone'] =
        note.kind === 'warning'
          ? 'bad'
          : note.kind === 'buildComplete' ||
              note.kind === 'upgradeComplete' ||
              note.kind === 'cityLevel' ||
              note.kind === 'questReward' ||
              note.kind === 'questReady' ||
              note.kind === 'aid'
            ? 'good'
            : 'info';
      pushToastInternal({ key: note.key, params: note.params, tone });

      switch (note.kind) {
        case 'buildComplete':
          audio.play('complete');
          emitFx({ kind: 'build', buildingId: note.buildingId });
          break;
        case 'upgradeComplete':
          audio.play('upgrade');
          emitFx({ kind: 'upgrade', buildingId: note.buildingId });
          break;
        case 'cityLevel':
          audio.play('fanfare');
          emitFx({ kind: 'celebrate' });
          break;
        case 'questReward':
          audio.play('reward');
          emitFx({ kind: 'reward' });
          break;
        case 'questReady':
          audio.play('coin');
          break;
        case 'event':
          audio.play('gong');
          set({ eventOpen: true });
          break;
        case 'eventResult':
          audio.play('complete');
          break;
        case 'aid':
          audio.play('reward');
          break;
        case 'trade':
          audio.play('coin');
          break;
        default:
          break;
      }
    });
    scheduleSave();
  }

  function scheduleSave(): void {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      void get().saveNow();
    }, 1200);
  }

  function handleError(error?: string): void {
    if (!error) return;
    audio.play('error');
    pushToastInternal({ key: describeErrorKey(error), tone: 'bad' });
  }

  return {
    game: null,
    report: null,
    tips: [],
    screen: 'menu',
    lang: loadSettings().lang,
    ready: false,
    hasSave: false,
    selectedId: null,
    buildMode: null,
    panel: null,
    resourceDetail: null,
    paused: false,
    speed: 1,
    toasts: [],
    notices: [],
    noticeLogOpen: false,
    offline: null,
    confirm: null,
    eventOpen: false,
    questsOpen: true,
    mobileSheet: null,
    saveAt: null,

    init: async () => {
      const settings = loadSettings();
      const existing = await hasSaveDb();
      audio.setVolumes({ music: settings.musicVolume, sfx: settings.sfxVolume, ambience: settings.ambienceVolume });
      set({ ready: true, hasSave: existing, lang: settings.lang });
    },

    newGame: (difficulty) => {
      audio.start();
      audio.play('click');
      const settings = { ...loadSettings(), tutorialDone: false };
      persistSettings(settings);
      const state = createNewGame(Date.now() % 2147483647, difficulty, settings);
      const report = computeEconomy(state);
      set({
        game: state,
        report,
        tips: advisorTips(state, report),
        screen: 'game',
        hasSave: true,
        selectedId: null,
        buildMode: null,
        panel: null,
        paused: false,
        speed: 1,
        eventOpen: false,
        offline: null,
        lang: settings.lang,
      });
      void get().saveNow();
    },

    loadGame: async () => {
      audio.start();
      const main = await loadSlot<SaveFile>('main');
      let state = main ? deserialize(main) : null;
      if (!state) {
        const backup = await loadSlot<SaveFile>('backup');
        state = backup ? deserialize(backup) : null;
      }
      if (!state) {
        pushToastInternal({ key: 'error.saveCorrupt', tone: 'bad' });
        set({ hasSave: false });
        return;
      }
      const { state: advanced, summary } = applyOfflineProgress(state);
      const report = computeEconomy(advanced);
      persistSettings(advanced.settings);
      audio.setVolumes({
        music: advanced.settings.musicVolume,
        sfx: advanced.settings.sfxVolume,
        ambience: advanced.settings.ambienceVolume,
      });
      set({
        game: advanced,
        report,
        tips: advisorTips(advanced, report),
        screen: 'game',
        hasSave: true,
        lang: advanced.settings.lang,
        offline: summary,
        selectedId: null,
        buildMode: null,
        panel: null,
        paused: false,
        eventOpen: !!advanced.events.active,
      });
      void get().saveNow();
    },

    saveNow: async () => {
      const game = get().game;
      if (!game) return;
      const stamped: GameState = { ...game, lastSavedAt: Date.now() };
      await saveSlot('main', serialize(stamped));
      set((s) => ({
        game: s.game ? { ...s.game, lastSavedAt: stamped.lastSavedAt } : null,
        saveAt: stamped.lastSavedAt,
        hasSave: true,
      }));
    },

    quitToMenu: () => {
      void get().saveNow();
      set({ screen: 'menu', panel: null, buildMode: null, selectedId: null, eventOpen: false, hasSave: true });
    },

    tick: (seconds) => {
      const current = get();
      if (!current.game || current.screen !== 'game') return;
      const state = structuredClone(current.game);
      const notes: SimNote[] = [];
      let remaining = seconds;
      let guard = 0;
      while (remaining > 0.001 && guard < 6) {
        const chunk = Math.min(1, remaining);
        notes.push(...stepGame(state, chunk));
        remaining -= chunk;
        guard += 1;
      }
      commit(state, notes);
    },

    selectBuilding: (id) => {
      audio.play('click');
      set({ selectedId: id, buildMode: null, panel: null });
    },

    setBuildMode: (mode) => {
      audio.play('click');
      set({ buildMode: mode, panel: null, selectedId: null, resourceDetail: null });
    },

    setPanel: (panel) => {
      audio.play('click');
      set((s) => ({ panel: s.panel === panel ? null : panel, buildMode: null }));
    },

    setResourceDetail: (resource) => {
      audio.play('click');
      set({ resourceDetail: resource });
    },

    toggleQuests: () => set((s) => ({ questsOpen: !s.questsOpen })),
    setMobileSheet: (sheet) => set({ mobileSheet: sheet }),

    placeAt: (x, y) => {
      const { game, buildMode } = get();
      if (!game) return;
      if (buildMode === 'demolish') {
        return;
      }
      if (buildMode === 'road') {
        const result = placeRoad(game, x, y);
        handleError(result.error);
        if (!result.error) {
          audio.play('place');
          commit(result.state, result.notes);
        }
        return;
      }
      if (!buildMode) return;
      const result = placeBuilding(game, buildMode, x, y);
      handleError(result.error);
      if (result.error) return;
      audio.play('place');
      const placed = result.state.buildings.find((b) => b.status === 'building');
      commit(result.state, result.notes, { selectedId: placed ? placed.id : null });
      if (placed) emitFx({ kind: 'build', buildingId: placed.id });
    },

    requestDemolish: (id) => {
      set({
        confirm: {
          kind: 'demolish',
          buildingId: id,
          titleKey: 'confirm.demolishTitle',
          bodyKey: 'confirm.demolishBody',
        },
      });
    },

    upgrade: (id) => {
      const game = get().game;
      if (!game) return;
      const result = upgradeBuilding(game, id);
      handleError(result.error);
      if (result.error) return;
      audio.play('upgrade');
      commit(result.state, result.notes);
    },

    confirmAction: () => {
      const { confirm, game } = get();
      if (!confirm) return;
      if (confirm.kind === 'demolish' && confirm.buildingId && game) {
        const result = demolishBuilding(game, confirm.buildingId);
        handleError(result.error);
        if (!result.error) {
          audio.play('place');
          commit(result.state, result.notes, { selectedId: null });
        }
      }
      if (confirm.kind === 'reset') {
        void get().resetGame();
      }
      set({ confirm: null });
    },

    cancelConfirm: () => {
      audio.play('click');
      set({ confirm: null });
    },

    requestReset: () => {
      set({
        confirm: {
          kind: 'reset',
          titleKey: 'confirm.resetTitle',
          bodyKey: 'confirm.resetBody',
        },
      });
    },

    chooseEvent: (index) => {
      const game = get().game;
      if (!game) return;
      const result = chooseEventChoice(game, index);
      handleError(result.error);
      if (result.error) return;
      set({ eventOpen: false });
      commit(result.state, result.notes, { buildMode: null });
    },

    claim: (questId) => {
      const game = get().game;
      if (!game) return;
      const result = claimQuest(game, questId);
      handleError(result.error);
      if (result.error) return;
      commit(result.state, result.notes);
    },

    advanceCityAction: () => {
      const game = get().game;
      if (!game) return;
      const result = advanceCity(game);
      handleError(result.error);
      if (result.error) return;
      commit(result.state, result.notes, { panel: 'city' });
    },

    trade: (resource, units, mode) => {
      const game = get().game;
      if (!game) return;
      const result = tradeResource(game, resource, units, mode);
      handleError(result.error);
      if (result.error) return;
      commit(result.state, result.notes);
    },

    askAid: () => {
      const game = get().game;
      if (!game) return;
      const result = requestAid(game);
      handleError(result.error);
      if (result.error) return;
      commit(result.state, result.notes);
    },

    changeSettings: (patch) => {
      persistSettings({ ...(get().game?.settings ?? loadSettings()), ...patch });
      const game = get().game;
      if (game) {
        const next = updateSettings(game, patch);
        set({ game: next, lang: next.settings.lang });
      } else if (patch.lang) {
        set({ lang: patch.lang });
      }
      const settings = get().game?.settings;
      const merged = settings ?? { ...DEFAULT_SETTINGS, ...loadSettings(), ...patch };
      audio.setVolumes({
        music: merged.musicVolume,
        sfx: merged.sfxVolume,
        ambience: merged.ambienceVolume,
      });
      if (patch.highContrast !== undefined) {
        document.documentElement.dataset.contrast = patch.highContrast ? 'high' : 'normal';
      }
      if (patch.textScale !== undefined) {
        document.documentElement.style.setProperty('--text-scale', String(patch.textScale));
      }
      if (patch.reduceMotion !== undefined) {
        document.documentElement.dataset.motion = patch.reduceMotion ? 'reduced' : 'normal';
        document.documentElement.classList.toggle('no-motion', patch.reduceMotion);
      }
      if (patch.tutorialDone !== undefined) {
        // handled by the tutorial actions
      }
    },

    setDifficulty: (difficulty) => {
      const game = get().game;
      if (!game) return;
      const next = structuredClone(game);
      next.difficulty = difficulty;
      pushToastInternal({ key: 'settings.difficultyChanged', tone: 'info' });
      commit(next, []);
    },

    nextTutorialStep: () => {
      const game = get().game;
      if (!game) return;
      const result = advanceTutorial(game);
      audio.play('click');
      commit(result.state, result.notes);
    },

    skipTutorialStep: () => {
      const game = get().game;
      if (!game) return;
      const result = skipTutorial(game);
      persistSettings(result.state.settings);
      audio.play('click');
      commit(result.state, result.notes);
    },

    replayTutorial: () => {
      const game = get().game;
      if (!game) return;
      const next = structuredClone(game);
      next.tutorial = { step: 0, done: false };
      next.settings = { ...next.settings, tutorialDone: false };
      persistSettings(next.settings);
      commit(next, [], { panel: null });
    },

    dismissOffline: () => set({ offline: null }),

    togglePause: () => {
      audio.play('click');
      set((s) => ({ paused: !s.paused }));
    },

    setSpeed: (speed) => {
      audio.play('click');
      set({ speed });
    },

    pushToast: (toast) => pushToastInternal(toast),
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    toggleNoticeLog: (open) => set((s) => ({ noticeLogOpen: open ?? !s.noticeLogOpen })),
    clearNotices: () => set({ notices: [] }),

    exportSave: () => {
      const game = get().game;
      if (!game) return;
      const text = exportSaveText(game);
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `jade-dynasties-save-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      pushToastInternal({ key: 'settings.exported', tone: 'good' });
    },

    importSave: (text) => {
      const state = importSaveText(text);
      if (!state) {
        pushToastInternal({ key: 'error.saveCorrupt', tone: 'bad' });
        return false;
      }
      const report = computeEconomy(state);
      persistSettings(state.settings);
      set({
        game: state,
        report,
        tips: advisorTips(state, report),
        screen: 'game',
        hasSave: true,
        selectedId: null,
        buildMode: null,
        panel: null,
        lang: state.settings.lang,
      });
      void get().saveNow();
      pushToastInternal({ key: 'settings.imported', tone: 'good' });
      return true;
    },

    resetGame: async () => {
      await clearSaves();
      set({
        game: null,
        report: null,
        tips: [],
        screen: 'menu',
        hasSave: false,
        selectedId: null,
        buildMode: null,
        panel: null,
        eventOpen: false,
        confirm: null,
        offline: null,
      });
    },
  };
});

export function selectBuildingById(id: string | null) {
  const state = useGameStore.getState();
  if (!state.game || !id) return undefined;
  return state.game.buildings.find((b) => b.id === id);
}
