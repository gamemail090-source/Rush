# Balance log

Run the simulator with `npx tsx tools/balance.ts` (seeded: the same output every time). Players are modelled by accuracy and seconds per decision; real players vary more, so read the shapes, not the exact numbers.

## 2026-12-12 (later) · branch rush-0.7 · bonus cap and Obsidian shipped (Ivor's OK)

Changes: bonus time capped at 60 s per run (`BONUS_TIME_CAP`); Obsidian moved from 48 to 70 (`OBSIDIAN_AT`). Players whose best Ranked run was already 48+ keep Obsidian (`Progress.obsidianKept`, filled on load). Ranked rule stages are unchanged, so Ranked runs are identical.

| Player | Rush median / max | Daily median / max | Daily medal: bronze · silver · gold | Ranked median / max | Ranked tier reached: bronze · iron · silver · gold · obsidian |
|---|---|---|---|---|---|
| beginner 60%, 4 s | 9 / 23 | 9 / 18 | 6% · 0% · 0% | 4 / 17 | 96% · 8% · 0% · 0% · 0% |
| new 75%, 3 s | 18 / 41 | 19 / 40 | 78% · 21% · 6% | 7 / 32 | 99% · 35% · 7% · 1% · 0% |
| good 90%, 2 s | 57 / 102 | 59 / 107 | 100% · 99% · 98% | 24 / 43 | 100% · 93% · 68% · 29% · 0% |
| strong 95%, 1.5 s | 115 / 165 | 115 / 159 | 100% · 100% · 100% | 52 / 78 | 100% · 97% · 93% · 81% · 9% |
| expert 98%, 1.2 s | 180 / 218 | 182 / 224 | 100% · 100% · 100% | 107 / 140 | 100% · 100% · 99% · 98% · 85% |

Result: every simulated best is under the 300 Play Games limit; Obsidian is about 1 run in 11 for a strong player. Rush and Daily scores from fast players will be lower than before the cap, so the boards are not directly comparable with earlier weeks for the top end. Still open: First Month day 1 (70% fail for the model's new player).

## 2026-12-12 · branch rush-0.7 · commit after 99349c8 (first measurement)

| Player | Rush median / max | Daily median / max | Daily medal: bronze · silver · gold | Ranked median / max | Ranked tier reached: bronze · iron · silver · gold · obsidian |
|---|---|---|---|---|---|
| beginner 60%, 4 s | 10 / 23 | 9 / 18 | 6% · 0% · 0% | 4 / 17 | 96% · 8% · 0% · 0% · 0% |
| new 75%, 3 s | 18 / 39 | 19 / 40 | 78% · 21% · 6% | 7 / 32 | 99% · 35% · 7% · 1% · 0% |
| good 90%, 2 s | 59 / 104 | 59 / 114 | 100% · 99% · 98% | 24 / 43 | 100% · 93% · 68% · 29% · 0% |
| strong 95%, 1.5 s | 152 / 268 | 155 / 240 | 100% · 100% · 100% | 52 / 78 | 100% · 97% · 93% · 81% · 60% |
| expert 98%, 1.2 s | 439 / 614 | 443 / 630 | 100% · 100% · 100% | 107 / 140 | 100% · 100% · 99% · 98% · 96% |

**Outside the targets, worst first:**
1. **Rush and Daily scores run away for fast players.** Bonus time (combos +2 s every 5, Snap Calls +0.5 s, specials) outpaces a quick player's clock, and Rush Hour doubles the count, so a run can go on for minutes. Expert runs reach 630; Play Games rejects scores over its 300 limit, so those runs would never post. Target: best scores under 300.
2. **Obsidian is common for strong players** (60% of strong runs, target: rare).
3. **First Month day 1** fails 70% of the time for a 75%-accurate new player: 6 crossers and a 70% bar means 5 of 6 right. (A real day-1 player is slower and more careful than this model, so the true rate is lower.)

**Tried (not shipped):**
- A cap on total bonus time per run (Daily, 100 days): cap 60 s → new players unchanged (18), good 57 (94 max), strong 116 (154 max), expert 187 (219 max): everyone under 300. Cap 45 s → strong 102, expert 164.
- Ranked: the strong player's best runs (p50 51, p75 62, p90 69); Obsidian at 70 instead of 48 would make it about 1 run in 10 for a strong player and keep it for experts.

**Waiting for Ivor:** both change scores or ranks, so neither ships without his OK. *(superseded by the entry below: Ivor said yes on 2026-12-12)*
