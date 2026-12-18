# Playtest log

## 2026-12-12 (later) · branch rush-0.7 · the improvements from the morning's session · commits fdc5420 78a8814 0846687 2f514b9 a796076 99349c8 b9c78f1
**Tests:** `npm test` (tools/sim.ts): 0 problems, with new checks for every feature below; type-check clean (only the stale `.expo/types` route errors). New `tools/balance.ts` (results in `docs/balance-log.md`). Reviewed by fix-reviewer before pushing.
**Played (web build, 360×640):** First Month day 1 and day 12; the run report's mistake replay (WANTED, clean, microprint); a Practice run with a regular; Second Month days 31, 38 and 60 (the Ferryman); the home Rush card with the weekly directive.

| # | Kind | What the player saw | Status |
|---|---|---|---|
| 7 | rough | Day 1 memo header and swipe hint wrapped at 360 px | fixed (shorter memo header "MINISTRY MEMO · MONTH · DAY n" and swipe hint) |
| 8 | rough | Rush report didn't say Rush Hour counts double | fixed ("RUSH HOUR BONUS (×2)" receipt line) |
| 9 | idea → built | Day 1 showed all five tools and every rule | built: tools appear on the day they're taught with a NEW tag; rules cover only what's taught |
| 10 | idea → built | HUD "MODE ∞" | built: HUD says CLOCK / OFF |
| 12 | built | Mistake replay: tap a missed call on the report to see the papers, the faulty field, the right call | built |
| 13 | built | Commendations list collapses after three; EQUIP a new reward from the report | built |
| 14 | built | Eight regulars at the window with a weekly story beat (not in Ranked, First Month or the Last Job) | built |
| 15 | built | The Second Month: days 31–60, permits, medical certificates, pouches, the Ferryman's ring | built |
| 16 | built | Weekly Ministry directive on Rush (same for everyone in a week; Daily and Ranked unchanged) | built |
| 17 | balance | Expert Rush/Daily scores reach ~630, over Play's 300 limit; Obsidian reached in 60% of strong players' Ranked runs | fixed 04d39b2 + 43af9c7 (Ivor's OK): 60 s bonus-time cap, Obsidian 48 → 70, players with a 48+ Ranked season before 2027-01 keep it (see balance-log) |
| 18 | wrong | (found by the review) Mila Sokol was 16–17 in some Practice/Shift runs with the age rule, but her papers were judged CLEAR | fixed (born 1962; a regular never comes to the window under the day's minimum age), check in sim.ts |
| 19 | wrong | (review) On a grace day a regular's note said her passport ran out, but her passport was valid | fixed (passport stays lapsed, right call CLEAR with a grace reason), check in sim.ts |
| 20 | wrong | (review) A pouch of exactly 30 KG was CLEAR; the memo says "under 30 KG" | fixed (clean pouches weigh 3–29 KG), check in sim.ts |
| 21 | rough | (review) Day 55 said "THE LAST LEDGER PAGE" but gave page 7; page 8 came on day 57 | fixed (memos for days 55 and 57 swapped round), check in sim.ts |
| 22 | rough | (review) Day 34 "More permits", day 39 four denied nations as news; an empty ledger card on replays | fixed (wording; card hidden when no new page) |
| 23 | rough | (review) Replaying a ring day counts its manifests again, so replays can unlock the whole ledger | fixed in 1.0 (`ringDays` in progress: each Second Month day counts once, at its best; older saves keep their pages), check in sim.ts |
| 11 | idea | Snow during March First Month shifts | fixed in 1.0 (career shifts take the weather of their own date), check in sim.ts |

**Not testable on web:** ads, purchases, Play Games screens, haptics, the back button.
**Still open:** none (11 and 23 fixed on `rush-1.0`).

**Added later the same day (Ivor's OK):** daily Daily Rush reminders (Settings, or a one-time offer after a Daily Rush) and a SHARE YOUR RUN card on the report (11eee5e, 43af9c7). New packages expo-notifications, expo-sharing, react-native-view-shot: needs a native rebuild. Review found 7 issues, all fixed: an older app version rewriting the cloud save could grant Obsidian (now worked out from Ranked seasons), reminders used the phone's day instead of the Pacific Daily day, a repeat promotion banner, a theme refresh, help text, a duplicate expo-constants. Still to check on a real phone: the Android 13+ notification permission prompt and the shared picture.
**Next session:** First Month days 7–10 on the branch, a full Second Month week, a Daily reload (same papers), a Rush run in each directive week.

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
