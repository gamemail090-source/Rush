# Playtest log

## 2026-12-12 · playstyles: new player, sloppy player, ranked climber (plus a look at the collector screens) · commits 087f4a7 969b09d 7fe2cc4
**Tests:** `npm test` (tools/sim.ts): 0 problems, with 5 new checks; type-check clean (only the stale `.expo/types` route errors). Reviewed by fix-reviewer: Daily and showdown runs byte-identical before and after; Ranked/Rush bulletins identical.
**Played (web build, 360×640):** guided first shift and First Month days 1–3; a Rush run with a HOLD on a WANTED crosser; a Ranked run from Unranked to Obsidian with one wrong call and three strikes; the locker, nation book, career calendar, Ranks and Settings screens.

| # | Kind | What the player saw | Status |
|---|---|---|---|
| 1 | wrong | First Month days had random dates: day 1 was 22.03.1984, day 2 was 03.07.1982 (before day 1) | fixed (generator.ts, career.ts: days 1–30 are 1–30 March 1984), check in sim.ts |
| 2 | wrong | Decisions log: a missed row read "PASSPORT · HOLD — All credentials valid. Cleared for entry." without saying what the right call was | fixed (results.tsx: "RIGHT CALL: CLEAR · …" on every non-correct row) |
| 1b | wrong | (found by the review) Some genuine visas were issued after today, which the game teaches is a forger's tell, so a careful player could DETAIN an innocent visa; worse with March dates | fixed (generator.ts: a same-year issue date is moved back to today; same random draws), check in sim.ts |
| 1c | rough | (found by the review) "Traveller is 13" when the date of birth makes them 12 | fixed (generator.ts: the reason counts the birthday), check in sim.ts |
| 3 | rough | Ranks, unranked: "BRONZE AT 0 PROCESSED IN ONE RANKED RUN", ladder "0+" (Bronze needs 1) | fixed (leaderboard.tsx: "NO RANKED SCORE YET · PLAY A RANKED RUN TO EARN BRONZE", ladder "1+") |
| 4 | rough | Settings without Play Games: "Online rankings switch on once the game is live on Google Play" (it is live) | fixed (settings.tsx) |
| 5 | rough | Shift report "CASES CLEARED 5/6" means correct calls, but reads like CLEAR stamps | fixed (results.tsx: "CORRECT CALLS") |
| 6 | wrong | Owner: Ranks FULL BOARD and ACHIEVEMENTS did nothing; the board showed an old run | fixed earlier today (PlayGamesModule.kt, leaderboard index.ts; commits 7237b18, cde9b5b); **needs the native rebuild**, check on a phone |
| 7 | rough | Day 1 memo header wraps "DAY 1 OF / 30"; the swipe hint under the stamps wraps "PULL FAR FOR / DETAIN" at 360 px wide | open (small phones only) |
| 8 | rough | Rush report: "CROSSERS PROCESSED 105 · INSPECTED 69" with no hint that Rush Hour counts double | open |
| 9 | idea | Day 1 says "passports only" but shows all five tools, all ALWAYS rules and PRINT CLASS / microprint lines: a lot for a first shift | for Ivor |
| 10 | idea | The HUD says "MODE ∞" when there is no clock; "NO CLOCK" would read better | for Ivor |
| 11 | idea | The booth shows real-world snow during First Month shifts dated March | for Ivor |

**Not testable on web:** ads, purchases, Play Games screens, haptics, the back button.
**Still open:** 7, 8.
**Next session:** Daily player (play the Daily, reload, same papers), Settings (large-print papers, tutorial replay), First Month days 7–10 (first timed days, The Forger).
