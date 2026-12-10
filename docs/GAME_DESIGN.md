# Game Design — Jade Dynasties

## 1. Identity

- **Name**: Jade Dynasties — Rise of the Eastern Empires.
- **Tagline**: Build. Prosper. Conquer. Become a Legend.
- **Genre**: isometric city builder + light strategy + city management, with
  adventure, exploration and light RPG layers planned.
- **Setting**: original fantasy medieval East. Two civilizations inspired by
  imperial China and feudal Japan, without copying any existing franchise.
- **Audience**: players who like city builders and strategy but do not want a
  spreadsheet. Easy to learn, hard to master.
- **Tone**: luminous, slightly fairy-tale, lively. No childish chibi look, no
  pixel art, no placeholder squares.
- **Developer credit**: "Developed by The Viking of the Web", visible in the
  main menu, settings and credits. A reserved slot exists for the official logo,
  which was not supplied and must not be invented.

## 2. Design pillars

1. **The city is the protagonist.** The map fills the screen; every panel gives
   space back to the city.
2. **Visible growth.** An upgrade changes the building's silhouette: eaves,
   storeys, courtyards, gold trim, lights. Level 1, 3, 5 are the structural
   milestones in Phase 1.
3. **Always something to do.** While a building is under construction the player
   can draw roads, trade, upgrade the palace, answer events, follow quests,
   decorate or plan the city tier.
4. **No dead ends.** Market, quest rewards and limited advisor aid guarantee a
   recovery path. Nothing irreversible happens while offline.
5. **Explain everything.** Every gauge has a breakdown, every failed action
   states the exact missing resource or rule, the advisor is deterministic.

## 3. Civilizations

| | Dragon Dynasty (Phase 1) | Phoenix Clan (Phase 2) |
| --- | --- | --- |
| Inspiration | Imperial China | Feudal Japan |
| Architecture | Red/gold/green pagodas, terraced paddies, canals | Castles, torii, zen gardens, bamboo |
| Bonus | +10% farming, +5% trade income | +10% defence, +5% research speed |
| Units | Imperial spears, crossbows, dragon cavalry, guard | Ashigaru, archers, samurai, phoenix guard |

Both share one simulation. Civilisation data is centralised in
`src/game/config/civs.ts` and `BALANCE.civBonus`. Only the Dragon Dynasty is
selectable now; the Phoenix card is clearly marked "Phase 2" and disabled, never
a fake button.

## 4. Core loop (Phase 1)

1. Look at the city and the advisor.
2. Build or upgrade (two free queues).
3. Roads connect production; connected buildings produce +10%.
4. Rice feeds citizens; houses add workers and growth.
5. Complete quests → rewards and city requirements.
6. Answer events with real consequences.
7. Upgrade the palace → unlock higher building levels.
8. Reach the next city tier → unlock new buildings.
9. Spend coins at the market when something runs short.

Session pacing target (playtested, not enforced by timers):

- **0–3 min**: first paddy, house, tutorial steps, first quest.
- **10 min**: village working, market, first palace upgrade, city tier 2.
- **30 min**: roads network, temple, decorations, tier 3, events.

## 5. Resources and gauges

- **Rice** — food, consumed by population and some events.
- **Wood** — construction, roads, upgrades.
- **Stone** — advanced buildings, temples, decorations.
- **Coins** — upgrades, market, event choices, temple upkeep.

Each has amount, capacity, production/min, consumption/min, net and a source /
use breakdown. Rice is also consumed directly by the population.

Five dynasty gauges (0–100): **prosperity, happiness, harmony, culture** and
military power. Military is intentionally not simulated in Phase 1 and is shown
as a locked Phase 2 gauge. The other four are computed from real state:
buildings, roads, density, housing surplus, food balance, city tier, decorations
and temple. Every gauge exposes its entries in the UI instead of hidden
penalties.

City identity emerges from the player's choices (agricultural, commercial,
cultural, balanced). No irreversible specialisation lock exists.

## 6. Buildings (Phase 1 roster)

| Building | Size | Unlock | Role | L1 output |
| --- | --- | --- | --- | --- |
| Palace | 4×4 | start (pre-placed) | unique, housing 8, storage, prosperity | — |
| House | 2×2 | city 1 | housing 6, growth | — |
| Rice paddy | 2×2 | city 1 | 3 workers | 35 rice/min |
| Lumber camp | 2×2 | city 1 | 2 workers | 26 wood/min |
| Quarry | 2×2 | city 2 | 3 workers | 20 stone/min |
| Warehouse | 2×2 | city 2 | 1 worker, capacity | +350 per resource |
| Market | 3×2 | city 2 | 2 workers, trade | 22 coins/min |
| Temple | 3×3 | city 3 | 1 worker, upkeep 2 coins | culture/happiness/harmony |
| Lantern | 1×1 | city 2 | decoration | harmony |
| Cherry tree | 1×1 | city 3 | decoration | harmony |
| Pond | 2×2 | city 3 | decoration | harmony |

Functional buildings have levels 1–5 in Phase 1 (the art generator already
supports 10 for Phase 2). Decorations have one level and rely on variants.
Levels are capped by the palace level; the palace is capped by the city tier,
which removes any circular requirement.

Roads cost 2 wood per cell, are placed instantly and give +10% output; missing
roads reduce output to 75% with a visible warning and a solution.

## 7. City tiers (Phase 1)

1. **Settlement** — start. Palace, houses, paddies, lumber, roads.
2. **Farming village** — population 12, palace 2, 5 buildings, prosperity 20.
   Unlocks quarry, warehouse, market, lantern. Reward: 120 wood, 80 stone, 100 coins.
3. **Trading town** — population 20, palace 3, 10 buildings, prosperity 35,
   culture 20, 1 market. Unlocks temple, cherry tree, pond. Reward: 200 rice,
   150 wood, 150 stone, 200 coins.

Tier 4+ needs the Phase 2 systems (army, research, diplomacy, territories), so
the Phase 1 cap is explicit in the UI and in code.

## 8. Quests

Eleven chained quests teach the whole loop: first house, two paddies, lumber
camp, roads, palace level 2, market, city tier 2, paddy level 2, population 18,
temple, city tier 3. Each has a clear objective, a progress bar, a reachable
reward and a "claim" step that cannot be duplicated. Rewards are real resources.

## 9. Events

Eight events ship: foreign merchants, lantern festival, harvest feast, drought,
fire, lost caravan, village help, mysterious hero. Each offers 2–3 options with
explicit costs and benefits. Unaffordable options are disabled with the reason.
Negative events are rarer and never chain too closely. Choices modify resources
and gauges immediately, and festivals trigger fireworks. Results also depend on
the state of the city (resources, tier, temple).

## 10. Advisor and tutorial

The **imperial advisor** is a deterministic rule engine (no paid AI): food
deficit, warehouse fullness, missing roads, housing pressure, palace upgrade,
missing city requirement, worker shortage, low coins, emergency aid. Each tip
can be turned off in settings and includes an action button that goes to the
relevant tool.

The **tutorial** is eight short contextual steps: welcome, paddy, house, lumber,
road, first quest, palace upgrade (because it gates every other level), paddy
upgrade and city tier 2. It can be skipped and replayed.

## 11. Difficulty

- **Harmony**: +20% production, −10% costs, negative events at 45%.
- **Dynasty**: baseline.
- **Emperor**: −8% production, +12% costs, +12% times, negative events at 135%.

Changeable from settings in non-competitive games. No hidden difficulty changes
and no monetisation hooks.

## 12. Planned layers (not in Phase 1)

Phase 2: Phoenix Clan, building levels 6–10 for all content, districts,
army and tactical battles, heroes, research tree, regional world map.
Phase 3: diplomacy, secondary cities, governors, seasons content, monuments,
Chronicles of the Dynasty screen, endgame.
Phase 4: final art/audio polish, accessibility, translations, deep testing.
Phase 5: commercial packaging (PWA, Capacitor builds, store assets, legal).

Details and acceptance criteria live in `docs/ROADMAP.md`.
