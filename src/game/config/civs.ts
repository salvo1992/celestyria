import type { CivId } from '../core/types';

export interface CivInfo {
  id: CivId | 'phoenix';
  nameKey: string;
  descKey: string;
  bonusKeys: string[];
  accent: string;
  available: boolean;
}

export const CIVS: CivInfo[] = [
  {
    id: 'dragon',
    nameKey: 'civ.dragon',
    descKey: 'civ.dragonDesc',
    bonusKeys: ['civ.dragonBonus1', 'civ.dragonBonus2'],
    accent: '#E53935',
    available: true,
  },
  {
    id: 'phoenix',
    nameKey: 'civ.phoenix',
    descKey: 'civ.phoenixDesc',
    bonusKeys: ['civ.phoenixBonus1', 'civ.phoenixBonus2'],
    accent: '#FF92BA',
    available: false,
  },
];

export function civInfo(id: CivId): CivInfo {
  return CIVS.find((c) => c.id === id) ?? CIVS[0];
}
