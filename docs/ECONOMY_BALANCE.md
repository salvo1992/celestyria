# Economy Balance — Phase 1

All values are data-driven in `src/game/config/balance.ts` and
`src/game/config/buildings.ts`. They are checked by `tests/balance.test.ts` and
`tests/economy.test.ts`.

## Curves

- **Upgrade cost**: `base × 1.40^(level − 1)`, rounded, minimum 1.
- **Production**: `base × (1 + 0.28 × (level − 1))`.
- **Housing**: `base × (1 + 0.25 × (level − 1))`, rounded.
- **Storage**: `base × (1 + 0.30 × (level − 1))`.
- **Building bonus gauges**: `base × (1 + 0.15 × (level − 1))`.
- **Road multiplier**: connected `1.10`, missing `0.75` (explicit warning).
- **Staffing**: `min(1, floor(population × 0.55) / jobs)`.
- **Seasons**: rice ×1.05/1.15/1.30/0.55, wood ×1.00/1.00/1.05/0.85,
  stone ×1.00/1.00/1.00/0.90, coins ×1.00/1.05/1.10/0.95
  (spring/summer/autumn/winter). A day lasts 240 s, a season 3 days.
- **Civilisation (Dragon)**: rice ×1.10, coins ×1.05.

## Starting state

| | Value |
| --- | --- |
| Rice | 600 |
| Wood | 450 |
| Stone | 250 |
| Coins | 400 |
| Population | 8 (palace housing) |
| Build queues | 2 free |
| Palace | 1, pre-placed in the valley |

Capacities: base 500 rice/wood/stone and 2500 coins, plus palace 250/250/250/700
per level, plus warehouse 350/350/350/400 per level.

## Building costs and times (level 1)

| Building | Cost | Time | Notes |
| --- | --- | --- | --- |
| Palace (upgrade) | 150 wood, 100 stone, 120 coins | 30 s (×2.2 factor) | pre-placed |
| House | 50 wood, 10 stone, 20 coins | 8 s | housing 6 |
| Rice paddy | 40 wood, 15 coins | 7 s | 35 rice/min, 3 workers |
| Lumber camp | 60 wood, 20 stone, 30 coins | 9 s | 26 wood/min, 2 workers |
| Quarry | 45 wood, 35 coins | 10 s | 20 stone/min, 3 workers |
| Warehouse | 70 wood, 30 stone, 40 coins | 12 s | +350 per resource |
| Market | 80 wood, 40 stone, 60 coins | 15 s | 22 coins/min, 2 workers |
| Temple | 60 wood, 50 stone, 80 coins | 18 s | 2 coins/min upkeep |
| Decoration | 4–20 wood / 6–30 coins | 2–4 s | harmony |
| Road | 2 wood per cell | instant | +10% output |

Upgrade time table (seconds, before per-building factor):
`[—, 8, 16, 35, 55, 75, 110, 150, 200, 280, 360]`.
Phase 1 caps functional buildings at level 5; the table already supports 10.

## Food and population

- Consumption: `1.2 rice/min per citizen`.
- Growth: `0.5/min × (0.5 + happiness/100 + prosperity/200)`, limited by housing.
- Starvation: population −0.35/min while rice is empty and the balance is
  negative. Population never drops below 1 and never dies while offline.
- Overcrowding slowly reduces population to the housing limit.

A mid-game reference city (24 citizens, 1 paddy, 1 lumber camp, 1 market, roads
connected, Dynasty difficulty) produces ≈42 rice/min and consumes ≈29 rice/min,
with net coins around +25/min. With 60 citizens staffing is 100% and output rises
to ≈46 rice/min (level 1, summer), still above consumption — tested.

## Gauges

Targets are computed and eased at 12%/s:

- **Prosperity** base 20 + buildings + city tier ×6 + treasury (max 15) +
  housing ×0.2 − 20 if food is short.
- **Happiness** base 42 + buildings + housing surplus ±10 + roads + food surplus
  − 22 if short, plus 15% of the harmony surplus.
- **Harmony** base 38 + nature/culture buildings + road coverage + city tier
  − density penalty (max 14).
- **Culture** base 12 + temple/library-type buildings + city tier ×4.

Every entry is exposed to the UI so a gauge never moves for an unexplained
reason.

## Event economy

Event costs and gains stay within 20–160 units of a resource and 2–12 points of a
gauge. Options that cost resources are disabled when unaffordable. A festival
costs 40–120 coins but produces happiness/culture rather than resources, so it
cannot be farmed as an infinite money loop.

## Trade and anti-stall

- Sell rate: 1 unit → 0.55 coins. Buy rate: 1 unit → 1.4 coins.
- Advisor aid: 3 uses per game, 5 minute cooldown, 120 rice + 90 wood + 45 stone
  + 60 coins (capacity-clamped).
- Quest rewards: 30–400 units depending on the step, claimed once.
- Demolition refunds 35% of the invested cost (or 90% of an unfinished job).
- A failed action never consumes resources and returns the unchanged state.

These four paths were simulated in `tests/progression.test.ts` to prove that a
player with zero wood/coins can recover.

## Difficulty

| Difficulty | Production | Costs | Build time | Negative events |
| --- | --- | --- | --- | --- |
| Harmony | ×1.20 | ×0.90 | ×1.00 | weight ×0.45 |
| Dynasty | ×1.00 | ×1.00 | ×1.00 | weight ×1.00 |
| Emperor | ×0.92 | ×1.12 | ×1.10–1.12 | weight ×1.35 |

## Tested limits

- Two-hour simulated run: resources stay below capacity, no NaN, no negative
  values, population respects housing.
- Two-hour offline run with all resources at zero recovers positive production
  and finishes queued work.
- Long-run checks confirm no negative rounding on costs, and no circular
  dependency between palace level and city tier.
