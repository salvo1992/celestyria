# Roadmap

The full specification is the final product. Work proceeds in verifiable phases;
a phase is only declared complete when its acceptance criteria pass.

## Phase 1 — Vertical slice (current, delivered)

**Implemented**

- Main menu with animated original landscape, new game, continue, settings.
- Dragon Dynasty, three difficulties, Italian and English.
- 40×40 isometric map, 16×16 buildable valley, pan/zoom/pinch, roads, placement
  preview, demolition, camera focus.
- 11 buildings with real per-level architecture (1–5 playable), construction
  scaffolding, upgrade particle/FX/sound.
- Economy with four resources, capacities, staff, roads, seasons, gauges.
- Population simulation with visual citizens, jobs, housing, growth, starvation.
- 11 quests, 8 events, deterministic advisor, interactive tutorial, market,
  emergency aid.
- Autosave with backup, export/import, offline progression (4 h), return summary.
- Original procedural audio with three buses.
- Accessibility: text scale, contrast, reduced motion, hints, replayable tutorial.

**Verified**: `npm test` (58 tests), `npm run build`, browser playtest on the dev
server with real map clicks (see `TEST_REPORT.md`).

**Deliberately out of Phase 1**: Phoenix Clan, levels 6–10 gameplay, districts,
army, battles, heroes, research, world map, diplomacy, secondary cities, seasons
content, monuments, Chronicles screen, endgame, monetisation, store packaging.

## Phase 2 — Strategic expansion

- Phoenix Clan with distinct art, units, missions, bonuses (balance tests).
- Building levels 6–10 for all functional buildings, prestige upgrades.
- Districts: adjacency rules, bonuses, coverage overlay, capped stacking.
- Army recruitment, unit roster, auto and tactical battles, generals, defence.
- Heroes: 24 originals, portraits, passive/active skills, assignments.
- Research tree with five branches and functional unlocks (no +1% filler).
- Regional world map with fog, expeditions, caravans, non-military influence.
- City tiers 4–10 with mixed requirements and new mechanics per tier.

## Phase 3 — Dynasty development

- Diplomacy with real offers, reputation, alliances, non-repressive AI.
- Secondary cities, governors, delegation without repetitive micromanagement.
- Full seasonal effects, weather, day/night ambience options.
- Monuments, great works, prestige progression after tier 10.
- **Chronicles of the Dynasty** screen using the already recorded chronicle log.
- Advanced narrative missions, tournaments, trade and culture challenges.

## Phase 4 — Polish and hardening

- Final art pass and animation set; audio mix; performance profile on low-end
  devices; balancing with long simulations; accessibility audit; translations
  (JA, ZH-CN, FR, DE, ES, PT); full regression and E2E suite.

## Phase 5 — Commercial readiness

- GitHub export and static web build (Vercel/Netlify/GitHub Pages).
- Capacitor packaging for Android and preparation for iOS.
- Optional reward ads, cosmetic packs, themes, expansions — all non-pay-to-win,
  with modular interfaces and no keys in the client.
- Store listings, privacy policy, age ratings, press kit, documentation.

## Definition of done for Phase 1 (acceptance)

1. New game starts. ✅
2. Isometric map is interactive. ✅
3. Buildings are placeable with validation. ✅
4. Resources are produced and consumed. ✅
5. Buildings visibly change when upgraded. ✅ (procedural architecture per level)
6. Tutorial is completable. ✅ (8 steps, skipless dead ends)
7. Quests award real rewards, once. ✅
8. Citizens are visible and animated. ✅
9. Events change the game. ✅
10. Save/load restores correctly. ✅
11. City reaches tier 3. ✅
12. No permanent economic stall. ✅ (market + quests + aid)
13. UI works on desktop and mobile layouts. ✅ (layout tested; device QA pending)
14. Build completes without blocking errors. ✅
15. No dependency on Freebuff-proprietary services. ✅
