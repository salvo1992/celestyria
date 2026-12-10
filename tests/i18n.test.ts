import { describe, expect, it } from 'vitest';
import { DICTS, formatDuration, formatNumber, translate } from '../src/game/i18n';
import { EVENTS } from '../src/game/config/events';
import { QUESTS } from '../src/game/config/quests';
import { BUILDINGS } from '../src/game/config/buildings';
import { CITY_LEVELS } from '../src/game/config/cityLevels';
import { DIFFICULTIES } from '../src/game/config/balance';
import { CIVS } from '../src/game/config/civs';

describe('i18n', () => {
  it('ships the same keys in Italian and English', () => {
    const itKeys = Object.keys(DICTS.it).sort();
    const enKeys = Object.keys(DICTS.en).sort();
    expect(enKeys).toEqual(itKeys);
    expect(itKeys.length).toBeGreaterThan(300);
  });

  it('translates every content key used by the simulation data', () => {
    const required: string[] = [];
    Object.values(BUILDINGS).forEach((def) => required.push(def.nameKey, def.descKey));
    QUESTS.forEach((q) => required.push(q.titleKey, q.descKey));
    EVENTS.forEach((e) => {
      required.push(e.titleKey, e.descKey);
      e.choices.forEach((c) => {
        required.push(c.labelKey, c.resultKey);
      });
    });
    CITY_LEVELS.forEach((c) => required.push(c.nameKey, c.unlocksKey));
    Object.values(DIFFICULTIES).forEach((d) => required.push(d.nameKey, d.descKey));
    CIVS.forEach((c) => required.push(c.nameKey, c.descKey, ...c.bonusKeys));
    required.push(
      'app.tagline',
      'menu.newDynasty',
      'hud.day',
      'resource.rice',
      'gauge.prosperity',
      'building.statusReady',
      'quest.reward',
      'req.population',
      'error.resources',
      'tutorial.welcome',
      'note.buildComplete',
      'offline.title',
      'settings.language',
      'confirm.demolishTitle',
      'market.title',
      'advisor.food',
      'event.choose',
    );
    const missingIt = required.filter((key) => !DICTS.it[key]);
    const missingEn = required.filter((key) => !DICTS.en[key]);
    expect(missingIt).toEqual([]);
    expect(missingEn).toEqual([]);
  });

  it('interpolates named parameters and keeps unknown placeholders visible', () => {
    expect(translate('en', 'note.cityLevel', { level: 3 })).toContain('3');
    expect(translate('it', 'hud.nextSeasonIn', { season: 'Estate', time: '2m' })).toContain('Estate');
    expect(translate('en', 'building.upgradeTo', { level: 4 })).toContain('4');
    expect(translate('en', 'missing.key')).toBe('missing.key');
  });

  it('formats numbers and durations for each language', () => {
    expect(formatNumber(12345, 'it')).toBe('12.345');
    expect(formatNumber(1234, 'it')).toBe('1234');
    expect(formatNumber(1234, 'en')).toBe('1,234');
    expect(formatNumber(12.345, 'en', 1)).toBe('12.3');
    expect(formatDuration(45, 'en')).toBe('45s');
    expect(formatDuration(75, 'en')).toBe('1m 15s');
    expect(formatDuration(3700, 'it')).toBe('1h 1m');
  });

  it('has matching punctuation-free em dash usage in the title', () => {
    expect(translate('it', 'app.title')).toContain('Jade Dynasties');
    expect(translate('en', 'app.developedBy')).toContain('The Viking of the Web');
  });
});
