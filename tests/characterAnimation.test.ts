import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  ANIMATION_STATES,
  ANIMATION_STATE_LABELS,
  CHARACTER_FRAME,
  DIRECTIONS,
  MILITARY_ANIMATIONS,
  MIRRORED_DIRECTIONS,
  PROFESSION_ANIMATIONS,
  REAL_DIRECTIONS,
  animationBinding,
  animationFile,
  animationMemoryReport,
  charactersFullMemory,
  charactersResidentMemory,
  directionFromDelta,
  isMirrored,
  militaryResidentMemory,
  professionState,
  rolesCovered,
  walkFps,
  walkFrame,
} from '../src/game/rendering/animation';
import { CHARACTER_ROLES, CHARACTER_STATES, characterLook, sharedFrame } from '../src/game/rendering/characters';
import { nearestWalkableTile } from '../src/game/world/grid';
import { BUILDINGS } from '../src/game/config/buildings';
import { cityFixture } from './helpers';

/**
 * Phase 1.3.9 character movement and the animation contract.
 *
 * The city used a vertical sine on every walking frame and alternated two
 * versions of the same pose. These tests fix the new rules: the frame comes
 * from the distance walked, the feet do not move, the pivot is stable, no state
 * pretends to be articulated, and the military cycles stay in Phase 2.
 */

describe('walk cycle', () => {
  it('advances with the distance walked, not with time', () => {
    expect(walkFrame(0)).toBe(0);
    expect(walkFrame(1)).toBe(0);
    expect(walkFrame(2)).toBe(1);
    expect(walkFrame(ANIMATION_STATES.walk.stridePx)).toBe(0);
    expect(walkFrame(ANIMATION_STATES.walk.stridePx * 2 + 2)).toBe(1);
    const frames = new Set<number>();
    for (let distance = 0; distance < ANIMATION_STATES.walk.stridePx; distance += 0.5) frames.add(walkFrame(distance));
    expect(frames.size).toBe(ANIMATION_STATES.walk.frames);
  });

  it('does not depend on the clock, so two equal distances give one frame', () => {
    const first = walkFrame(7.5);
    const second = walkFrame(7.5);
    expect(second).toBe(first);
    // Time only selects idle and work frames; a walking citizen ignores it.
    expect(sharedFrame(100, 10, 8)).toBe(sharedFrame(100, 10, 8));
  });

  it('matches fps to the real speed inside the declared band', () => {
    expect(walkFps(16)).toBeCloseTo(8, 5);
    expect(walkFps(24)).toBeCloseTo(12, 5);
    expect(walkFps(14)).toBe(ANIMATION_STATES.walk.fps[0]);
    expect(walkFps(60)).toBe(ANIMATION_STATES.walk.fps[1]);
    expect(walkFps(0)).toBe(ANIMATION_STATES.walk.fps[0]);
  });

  it('declares 8 walk frames, 4 idle, 8 work, 8 run', () => {
    expect(ANIMATION_STATES.walk.frames).toBe(8);
    expect(ANIMATION_STATES.idle.frames).toBe(4);
    expect(ANIMATION_STATES.work.frames).toBe(8);
    expect(ANIMATION_STATES.run.frames).toBe(8);
    expect(ANIMATION_STATES.carry.frames).toBe(6);
    expect(ANIMATION_STATES.walk.fps[0]).toBe(8);
    expect(ANIMATION_STATES.walk.fps[1]).toBe(12);
  });
});

describe('directions', () => {
  it('has eight slots and five painted directions with a mirror', () => {
    expect(DIRECTIONS.length).toBe(8);
    // Four sides plus north-east, which the north-west slot mirrors.
    expect(REAL_DIRECTIONS.length).toBe(5);
    expect(Object.keys(MIRRORED_DIRECTIONS).length).toBe(3);
    for (const [mirror, source] of Object.entries(MIRRORED_DIRECTIONS)) {
      expect(DIRECTIONS).toContain(mirror);
      expect(REAL_DIRECTIONS).toContain(source);
      expect(isMirrored(mirror as (typeof DIRECTIONS)[number])).toBe(true);
    }
    expect(directionFromDelta(0, 1)).toBe('s');
    expect(directionFromDelta(1, 0)).toBe('e');
    expect(directionFromDelta(-1, 0)).toBe('w');
    expect(directionFromDelta(0, -1)).toBe('n');
  });

  it('names one strip per cycle and one file per frame', () => {
    expect(animationFile('farmerWoman', 'walk', 'se')).toBe('characters/farmer_woman_walk_se_sheet.png');
    expect(animationFile('farmer', 'walk', 'se', 3)).toBe('characters/farmer_walk_se_03.png');
  });
});

describe('no fake articulation', () => {
  it('keeps the PACK 06 walk as a still image, not a cycle', () => {
    const binding = { textureKey: 'pack', sourceDensity: 2, frames: ['a', 'b', 'c', 'd', 'e', 'f'] };
    const look = characterLook('farmer', 'walk', binding, 4);
    expect(look.articulated).toBe(false);
    expect(look.frame).toBeUndefined();
    expect(look.external).toBe(true);
    expect(look.scale).toBe(0.5);
    for (const state of CHARACTER_STATES) {
      expect(ANIMATION_STATES[state as keyof typeof ANIMATION_STATES]?.delivered ?? false).toBe(false);
    }
  });

  it('plays a real state sheet when a pack delivers one', () => {
    const binding = {
      textureKey: 'char_farmer_walk_se',
      sourceDensity: 2,
      stateFrames: ['f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7'],
      stateFps: 11,
    };
    const look = characterLook('farmer', 'walk', binding, 3);
    expect(look.articulated).toBe(true);
    expect(look.frame).toBe('f3');
    expect(look.fps).toBe(11);
    // A frame index past the end clamps instead of going blank.
    expect(characterLook('farmer', 'walk', binding, 99).frame).toBe('f7');
    // A single frame is not a cycle.
    expect(characterLook('farmer', 'walk', { ...binding, stateFrames: ['only'] }, 2).articulated).toBe(false);
  });

  it('uses the procedural fallback with the same foot pivot', () => {
    const look = characterLook('farmer', 'walk', null);
    expect(look.external).toBe(false);
    expect(look.articulated).toBe(false);
    expect(look.scale).toBe(0.3);
    expect(CHARACTER_FRAME.pivot).toEqual({ x: 0.5, y: 1 });
    expect(CHARACTER_FRAME.density).toBe(2);
    expect(CHARACTER_FRAME.width).toBe(96);
    expect(CHARACTER_FRAME.height).toBe(96);
  });

  it('ships a binding JSON for every cycle', () => {
    const binding = animationBinding('farmer', 'walk', 'se');
    expect(binding.frames).toBe(8);
    expect(binding.fps).toBe(12);
    expect(binding.origin).toEqual({ x: 0.5, y: 1 });
    expect(binding.sourceDensity).toBe(2);
    expect(binding.loop).toBe(true);
    expect(binding.textureKey).toBe('char_farmer_walk_se');
  });
});

describe('professions', () => {
  it('covers every role the simulation uses', () => {
    expect(rolesCovered().sort()).toEqual([...CHARACTER_ROLES].sort());
    for (const entry of PROFESSION_ANIMATIONS) {
      expect(entry.states.length).toBeGreaterThan(0);
      for (const state of entry.states) {
        expect(ANIMATION_STATES[state.state]).toBeDefined();
        expect(ANIMATION_STATE_LABELS[state.state]).toBeTruthy();
      }
    }
  });

  it('maps an activity to a state without touching production', () => {
    expect(professionState('farmer', 'work')).toBe('work');
    expect(professionState('farmerWoman', 'carry')).toBe('carry');
    expect(professionState('child', 'run')).toBe('run');
    expect(professionState('guard', 'patrol')).toBe('walk');
    expect(professionState('monk', 'meditate')).toBe('idle');
    expect(BUILDINGS.paddy.produces?.rice).toBe(35);
    expect(BUILDINGS.lumber.produces?.wood).toBe(26);
    expect(BUILDINGS.paddy.maxLevel).toBe(5);
  });
});

describe('military animations', () => {
  it('is declared and disabled for Phase 2', () => {
    expect(MILITARY_ANIMATIONS.length).toBe(12);
    for (const item of MILITARY_ANIMATIONS) {
      expect(item.enabled).toBe(false);
      expect(item.phase).toBe(2);
      expect(item.frames).toBeGreaterThanOrEqual(4);
    }
    const gallop = MILITARY_ANIMATIONS.find((item) => item.id === 'horse_gallop')!;
    expect(gallop.frames).toBe(8);
    expect(gallop.note).toContain('sospensione');
    expect(MILITARY_ANIMATIONS.some((item) => item.id === 'rider_sync')).toBe(true);
    expect(MILITARY_ANIMATIONS.some((item) => item.id === 'retreat')).toBe(true);
  });
});

describe('memory', () => {
  it('keeps resident characters inside the 64 MB budget', () => {
    const report = animationMemoryReport();
    expect(report.frameBytes).toBe(96 * 96 * 4);
    expect(report.residentMb).toBeLessThan(32);
    expect(report.militaryResidentMb).toBeLessThan(16);
    expect(report.residentMb + report.militaryResidentMb).toBeLessThan(report.budgetMb);
    expect(charactersResidentMemory()).toBeLessThan(charactersFullMemory());
    expect(militaryResidentMemory()).toBeLessThan(report.budgetMb * 1024 * 1024);
  });
});

describe('anchors', () => {
  it('keeps a citizen on a stable walkable tile', () => {
    const state = cityFixture();
    const start = { x: 14, y: 14 };
    const tile = nearestWalkableTile(state, start, 4);
    expect(tile).not.toBeNull();
    expect(nearestWalkableTile(state, tile!, 4)).toEqual(tile);
    // A tile inside a footprint moves the walker out, never onto the roof.
    const insideHouse = { x: 15, y: 12 };
    const moved = nearestWalkableTile(state, insideHouse, 4);
    expect(moved).not.toBeNull();
    expect(moved).not.toEqual(insideHouse);
  });
});

describe('dev pages stay out of the commercial build', () => {
  const app = readFileSync('src/App.tsx', 'utf8');
  const main = readFileSync('src/main.tsx', 'utf8');

  it('routes the animation and boat sandboxes inside the DEV guard', () => {
    const guard = app.indexOf('import.meta.env.DEV');
    expect(guard).toBeGreaterThan(-1);
    for (const route of ["dev === 'animations'", "dev === 'boats'", "dev === 'lumber'", "dev === 'city'"]) {
      const index = app.indexOf(route);
      expect(index).toBeGreaterThan(guard);
    }
  });

  it('keeps the browser harness inside the DEV guard', () => {
    const guard = main.indexOf('if (import.meta.env.DEV)');
    expect(guard).toBeGreaterThan(-1);
    expect(main.indexOf('boatDebug')).toBeGreaterThan(guard);
    expect(main.indexOf('__JADE__')).toBeGreaterThan(guard);
  });
});
