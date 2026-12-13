import { describe, expect, it } from 'vitest';
import { en as enDict, it as itDict } from '@celestyria/i18n';

function keyPaths(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object') return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    keyPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe('dictionaries', () => {
  it('have exactly the same keys in Italian and English', () => {
    const italian = keyPaths(itDict).sort();
    const english = keyPaths(enDict).sort();
    expect(english).toEqual(italian);
  });

  it('have no empty strings', () => {
    const empty = keyPaths(itDict).filter((path) => {
      const value = path.split('.').reduce<unknown>((acc, key) => (acc as Record<string, unknown>)?.[key], itDict);
      return typeof value === 'string' && value.trim().length === 0;
    });
    expect(empty).toEqual([]);
  });
});
