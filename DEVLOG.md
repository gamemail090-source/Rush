# Checkpoint: Rush · Devlog

Short, competitive border inspection at the Kestrian border. Development notes, newest first.
Coordination with the other chats lives in the project's `claude/team-log.md`; this file is the app's own history.

---

## To do
- ~~**Ads/Supporter/cloud save setup outside the code**~~ *(done by 2026-11-21: real AdMob IDs, the `supporter` product, Saved Games, app-ads.txt hosted. Left: link the AdMob app to the live Play listing.)*
- Tune from playtests: swipe distances, the 5 s penalty, rush hour, Ranked tier thresholds.
- Weekly Ministry directive (a rule twist of the week, named after Megacity arcs).
- More Ranked unlocks (stamp designs, badge frames) on top of desks and CRT colours.
- ~~First-minute onboarding~~ done 2026-11-09 (guided first shift).
- ~~Play Console + Play Games setup~~ *(done 2026-11-21: IDs in `src/leaderboard/ids.ts`.)*
- Later, with advertising: shareable results and challenge links (owner said not for now).

---

## 2026-12-18: 1.0 polish (branch `rush-1.0`)
- **Slips:** pause, abandon and the ruling after a call are typed Ministry slips (`src/components/Slip.tsx`: `Slip`, `SlipText`, `SlipButton`), in fixed poster colours so they read on every desk and with High Contrast. Test IDs unchanged.
- **Share card:** a Form 7-R run report with a red poster band and a round rubber-stamped medal or tier.
- **Boot screen:** a Ministry poster pinned to the guardroom wall over the brass-edged terminal.
- **The held-up photo:** every crosser whose papers carry a photo holds it up to the glass beside their face (`photo` prop on `BoothWindow`). It appears for every photo document, so it never gives an impostor away.
- **Regulars wave** on arrival (FULL graphics, off with reduce motion). **Holiday Rush:** an evergreen garland on the lantern line and a wreath on each gate pillar (`Ambience.holiday`). No holiday hats: hats are part of the impostor face check.
- **Menu paperwork on the desk:** First Month, nation book, commendations, shift rules, settings, customise and Supporter sit on a sheet clipped to a board (`src/components/Clipboard.tsx`). The locker and ranks screens keep their own layout.
- **Store art for 1.0:** 7 captioned screenshots in `docs/store/screenshots-1.0/` and `docs/store/feature-graphic-1.0-1024x500.png` (tools: `tools/make_store_shots.py`, `tools/make_feature_1_0.py`). For the 1.0 release, not before.

## 2026-12-17: 1.0 foundation (branch `rush-1.0`)
- Plan: "Checkpoint: Rush 1.0 plan" doc; target release Mon 1 Feb 2027.
- React Native Skia 2.6.2 (the version Expo 57 lists) for painted graphics. Loaded safely (`src/fx/skia.ts`): a build without it draws the LOW look instead of crashing. **Needs `npm ci` and `prebuild --clean`.**
- Fonts: Oswald (posters, headlines) and Courier Prime (typewritten papers), both SIL OFL (`assets/fonts/OFL-*.txt`). `Txt` variants `poster` and `type`.
- 1.0 colours in `src/theme.ts`: desk wood, brass, poster red/cream/ink/teal.
- Settings › GRAPHICS: AUTO / FULL / LOW (`src/game/graphicsLevel.ts`, `src/graphics.ts`, `src/fx/useGraphics.ts`). AUTO is LOW on Android 9 and older or with the phone's reduce-motion on. Never changes rules, seeds or scores. Device-only setting, filled on load for older saves.
- First painted surface: `src/fx/DeskSurface.tsx` (the booth's wooden desk), previewed in Settings.
- Web build: copy `node_modules/canvaskit-wasm/bin/full/canvaskit.wasm` next to `index.html` after `npx expo export --platform web` so the web build can draw FULL; without it, the web build draws LOW.
- `.gitignore`: `desktop.ini`, `Thumbs.db` (the stray `desktop.ini` from commit `95a271f` is out of the repo).

## 2026-12-12: Ranks screen: FULL BOARD and ACHIEVEMENTS buttons
- Owner: both buttons did nothing. Both open Google's own Play Games screens; when Play couldn't give the screen, the game failed silently.
- Now: if the first try fails, the game signs in to Play Games again and retries once; if it still fails, a line under the buttons says so. Native side (`PlayGamesModule.kt`): a failure is logged under the `RushPlayGames` tag (`adb logcat -s RushPlayGames`) and can never crash the app. **Native rebuild needed.**
- Owner: the in-game board kept showing an old run. `loadTopScores` didn't force a reload, so Play served its cached copy of the board; it now always asks Play's servers (the screen only loads on open, tab change and pull-to-refresh). Same native rebuild. Note: Play keeps only each player's **best** score per span, so on ALL TIME a new run only shows when it beats the old one; TODAY and WEEK show newer runs.

## 2026-12-03: 0.5.1: playtest fixes (fit, partial calls, clearer booth, ad timing)
- Owner (11:57): "there are some videos of playtesting, please watch them and look for bugs and improvements"; then (12:03) "please fix all of the above". Reviewed `rush1.webm` (a Rush run) and `rush2.webm` (First Month days 1-3) from `C:\dev\assets\Incoming`.
- **Papers didn't fit in timed runs.** The clock, rule strip and booth took ~40% of the screen, so a visa's EXPIRES sat below the fold and players scrolled (5-13 s per crosser, 14 processed). Timed runs (Rush, Daily, Ranked, timed Shift) now use a tighter desk: a one-row HUD, the TODAY date beside the booth window instead of above it, and compact papers (`PaperDoc compact`). A passport now shows down to the passport number on a 360x740 phone, and whole on taller ones. First Month and Practice keep the full-size desk.
- **A HOLD on a criminal counted as flawless.** On Day 3 (the watch-list) a HOLD on Petrov scored PARTIAL but the shift still showed 3 stars, "NOT A SINGLE MISTAKE", 100% and the +500 perfect bonus. New `cleanCases` on the run summary: partial calls still count toward accuracy, but not toward the perfect bonus, the third star, perfect runs (commendations) or By the Book. Results list them as "HELD, NOT DETAINED".
- **Clearer booth:**
  - The rule strip labels each rule with its stamp: `HOLD` before the banned nation, `DETAIN` before the watch-list name (a playtester DETAINED a banned Korvenian). The bulletin line reads "DENIED ENTRY TODAY · X: HOLD (paperwork, not a crime)".
  - The booth window is bigger (88×72, face 64, was 70×56 / 46) and so is the WANTED poster (face 44, was 30): both impostor and WANTED misses in the playtest came from comparing tiny faces.
  - The verdict banner now sits over the booth panel instead of pushing the next papers down, and reads "RIGHT CALL: HOLD · reason" (was "reason · BEST: HOLD").
  - Rule bulletin before a run: the BEGIN button stays on screen, and the eight ALWAYS rules fold away once a player has finished 3 runs (one tap shows them; the First Month always shows them).
  - Ranked season label "SEASON DEC 2026" (was "DEC 26", read as the 26th).
- **Ads:** interstitials now wait until a player's 8th run (was the 3rd) and never follow First Month days 1-7 (one appeared after Day 3 in the playtest). Rewarded bonus ads unchanged. The ad setup was checked end to end (see the team log, 2026-12-03).
- `src/config.ts`: `PRIVACY_URL` typed as a string (a check against "" no longer fails the type-check).
- Checks: sim 0 problems (new: partial calls, By the Book, perfect runs, season label, bulletin wording, ad timing). Real type-check on the PC: only the 7 stale route-type errors. The run screen, a wrong call and a First Month shift were rendered in a web build at 427×952 and 360×740. JS only, plus `app.json` 0.5.1 / versionCode 5.

---

## 2026-11-20: 0.5 "Launch Ready": bug fixes, daily contracts, near misses
- Owner (10:40): "rush is about to be pushed to production next update, lets do a bugfix and polish pass to get it ready!", plus the engagement ideas from 2026-11-16 (contracts, near misses; reminder notifications held for after launch: they need a new package and a native rebuild).
- **Bugs fixed:**
  - **Leaving the app mid-run lost the run.** The clock counts real time, so a phone call or the home button drained it (Ranked strikes out on the per-crosser timer the same way). Runs now **pause** when the app leaves the foreground and while the quit dialog is open; the papers are covered while paused (so a pause can't be used to study them), and the clock never counts paused time.
  - **Android's back button** left a run without asking. It now opens the quit dialog (and on the briefing, leaves as the back arrow does).
  - **New players couldn't leave the guided first shift.** Home opens it until it's finished, so quitting it sent them straight back in. Leaving it now counts as declining it (it's still under TUTORIAL).
  - **Cloud save could drop a run.** Sync read the cloud, then wrote its merged copy over the device; a run that finished during the read was lost. It now merges again with the device's current save at the moment of writing.
  - The results receipt now lists microprint forgeries and print mismatches; it showed "UNSEEDED" on every non-daily run (now the date).
  - The Ranks screen said the boards switch on "once Checkpoint: Rush is on Google Play", which won't be true at launch without the Play Games setup. Now "GLOBAL BOARDS OPENING SOON".
- **Daily contracts** (`src/game/contracts.ts`, `src/components/Contracts.tsx`): three goals a day on the home screen, the same for everyone (picked from the Pacific day key) from 10 kinds: detain, snap calls, process, special crossers, a streak, a clean run, runs finished, rush hours, a Daily medal, a Ranked total. 150 XP each, 250 more for all three. Any mode but Practice counts. Saved in progress and merged in the cloud save (same day: furthest progress; a later day replaces an earlier one). Results show which contracts the run completed and their XP.
- **Near misses** (`src/game/nearMiss.ts`): results say "NEW PERSONAL BEST · N UP", "N CROSSERS OFF YOUR BEST OF X" (within 2 or 15%), or "N SHORT OF SILVER" (Ranked, within 5). The HUD shows "/ BEST n" beside the score in Rush, Daily, Ranked and Shift, turning to NEW BEST when passed.
- Tests: contracts (three distinct a day, deterministic, every kind comes up, pay once, practice excluded, new day resets, merge rules, XP lands in progress), near-miss lines. Sim: 0 problems.
- app.json: **0.5.0**, versionCode **4** (4 was never uploaded: the newest release bundle on the PC predates it).

---

## 2026-11-16: Play's edge-to-edge and large-screen warnings
- Play flagged release 3 (0.3.0) for deprecated edge-to-edge parameters and for orientation restrictions. New `plugins/withLargeScreens.js` drops the deprecated status/navigation bar colours from the theme and every orientation or resize restriction from the manifest, and holds only phones (smallest width under 600dp) in portrait at launch. app.json: orientation "default", `edgeToEdgeEnabled` removed, 0.4.0 / versionCode 4. On wide screens the app sits in a centred 600dp column (`app/_layout.tsx`). Needs a native rebuild.

---

## 2026-11-12 (later): cosmetics pass
- Owner (09:58): "lets go through the cosmetics and look for errors, some of them could be arranged a bit better, and or are a bit low detail." Every locker item was rendered with the real components and fonts and checked by eye, plus a data check for duplicates and contrast.
- **Banner patterns no longer run under the name:** hazard is now a strip of tape at the right end; chevrons point on at the right end; rays are a sunburst rising from the right; checker, diamond, pinstripe and dots sit in a zone on the right that fades in. Dots were only filling one row; they now fill the zone.
- **Nation banners:** the name sits on a dark plate and the nation's real flag (with its emblem, canton or cross) fills the right end behind a slanted edge. Before, a dark wash turned white stripes grey and Treskav's white banner had white text (contrast 1.1).
- **Contrast fixes:** Terracotta and Silver banners darkened; the Amber emblem uses a dark icon; light icons (Bolt, Pencil, Sun, Candle) draw a dark glyph on their own colour. New tests fail if a banner, paint or emblem falls below readable contrast.
- **More detail:** stamp handles have a finish (wood grain, gloss highlight, metal shine, stone veins) and a collar; the block keeps its exact size so the ink still lands where the stamp does. Ranked and Supporter emblems get an inner ring. Hazard Tape is real yellow-and-black tape, Wax Red has a pressed seal on the corner, Ceremonial has a double rule with stars.
- **Arranged:** every locker tab shows what you own first, then a "STILL TO EARN" divider with the rest, soonest first (levels, then Ranked tiers, nations, commendations, Supporter).
- The spy icon was named FEDORA next to a real fedora icon; it's INCOGNITO now. Ids and leaderboard tag codes are unchanged, so saved cards and tags read as before.

---

## 2026-11-12 (later): questioning taken out
- Owner (09:57): "lets remove the asking feature, i want to keep the gameplay fast paced and tools that take time are not ideal."
- Removed: the ASK chip under the booth window, liar crossers, their bulletin line, bonus and First Month memo line, the Interrogator commendation and its title (nobody could have earned them: 0.4 hadn't been built). The other 0.4 tools stay: LENS at level 3, PRINTS at level 5, full kit in shared modes. 80 commendations, 221 locker items. Sim: 0 problems.

---

## 2026-11-12: 0.4 "Tools of the Trade"
- Owner (07:21): "lets keep moving." Built the next roadmap step: three new tools, the crossers who need them, a passport design for each state, fuller faces and a large-print option for the papers.
- *(Taken out later the same day, see above.)* **ASK (questioning):** a chip under the booth window puts one question to the crosser ("WHERE ARE YOU FROM?", "WHAT BRINGS YOU HERE?", "WHAT ARE YOU CARRYING?", "WHERE'S THE ANIMAL GOING?"); the answer appears in a speech bubble. **Liars** have perfect papers but an answer that contradicts them (nation, visa type, cargo contents or destination): **HOLD**, flag the contradicted field.
- **LENS (magnifier):** passport-type papers now carry a hairline of microprint along the bottom ("<STATE> · AUTHENTIC DOCUMENT"). The lens shows it large. **Microprint forgeries** pass the UV lamp but have a slip (a misspelling or another state's name): **DETAIN**, flag the microprint. Ordinary forgeries carry a bad microprint too, so it's another way to catch them.
- **PRINTS (ink pad):** passport-type papers now show a PRINT CLASS ("LOOP-4"). The pad takes the crosser's print once and sets it beside that field. **Print mismatches** look like their photo but the pattern differs: **DETAIN**, flag PRINT CLASS. Impostors fail the pad as well.
- **Fairness:** Daily, Ranked, the First Month and the Forger's Last Job issue the full kit to everyone. Rush, Shift and Practice issue tools by service level (ASK at 1, LENS at 3, PRINTS at 5; locked buttons show the level). Tool crossers come from their own random stream and only replace crossers, so every other crosser and every older special lands exactly where it did before. The First Month brings them in on day 6 (liars), 12 (lens) and 18 (prints), with a memo line each day.
- **Booth row:** SCALE and SCANNER are one SCAN button now (it becomes SCALE on a manifest), so the row is RULES · SCAN · UV · LENS · PRINTS · ink tray. Using a tool on a crosser who needs it counts toward the tool bonus. New special bonuses: STORY DOESN'T ADD UP, MICROPRINT FORGERY, PRINTS DON'T MATCH.
- **Passport designs:** each of the ten states prints its own: a cover pattern (waves, rings, rays, lines, diagonals, grid, chevrons, dots, checks, weave), a crest on the cover and watermarked into the page (bird, crown, star, anchor, fleur-de-lis, factory, pine, sun, rook, barley), and a guard line round the page (solid, double, dashed or dotted).
- **Fuller faces:** ears, a nose, everyday brows, five haircuts (short, side parting, long, bun, curls), beards, age lines and grey temples, freckles, scars, earrings, and a collar (open shirt, tie, scarf, roll neck). The details come from other bits of the face seed and stay out of the look-alike check, so WANTED and impostor generation are unchanged.
- **Large Print Papers** (Settings, Accessibility): bigger, bolder writing on the documents themselves, separate from Larger Text.
- **Commendations:** Interrogator, The Fine Print, Ridge Reader (25 each), with three new titles; progress counters merge in the cloud save like the others. 81 commendations, 222 locker items.
- Tests: kits by level, shared runs unchanged by kit, tool crossers only replace crossers, no lens/print crossers below their level, every passport carries microprint and a print class, liars contradict exactly one field and honest crossers never do, forged microprint never reads genuine, every state has its own design, face details stable. Sim: 0 problems. Layout checked by rendering the real components in a browser mock.
- **Version:** not bumped here. Build & Release: this wants 0.4.0 at the next versionCode.

---

## 2026-11-11: Rush is its own world; the date on the booth; a much bigger locker
- Owner (21:34): "I love the cosmetics let's add a bunch more. More detailed options too. The game plays great. Could be a bit more intuitive with the date at the top of the booth." Then: "can we remove all mention of megacity? Kinda feels like this should be its own thing."
- **Its own world:** the border is now **Kestria's**, at the town of **Greygate** ("MINISTRY OF ADMISSION · KESTRIAN BORDER" on the title and home screens). Destinations are Kestrian towns (Kestgrad, Tollbridge, Lowmarsh, Old Market, Greygate, Lantern Quay, Saint Orin, Salt Docks, North Yard, Canal 9); shippers Kestrian Rail and Greygate Haul replace OmniCorp and Rustborn; the entry stamp, the Iron Gate banner and the "Iron Gate Veteran" commendation are Greygate now (ids unchanged, so saved choices keep working). The lists keep their length, so Daily and Ranked still match across devices. README, the Play Games guide and comments updated; a test now fails if any Megacity name appears in a generated crosser. (Older entries below keep their history as written.)
- **The date on the booth:** a TODAY plate across the top of the booth window in every mode: the date in the papers' own format (14.06.1984) plus the weekday and month. It follows Ranked's rule changes, which bring a new date, and fades in when the date changes. Before, Shift, Practice and Ranked only showed the date inside the rule book.
- **Locker, now 219 items** (was 85), with four new detail options:
  - **Paint** (18 colourways): recolours whichever banner you pick.
  - **Emblem** (17): the colour behind your icon; Ranked tiers add bronze, silver, gold and obsidian rings.
  - **Frame** (14): thin line, double rule, stitched, perforated, ticket edge, hazard tape, iron/silver/gold/obsidian, brass corners, riveted, ceremonial, wax red.
  - **Stamp** (11): the handle of your rubber stamp in runs (wood, lacquer, enamel, brass, jade, Bakelite, ivory, chrome, Ministry blue, obsidian, gold). Only you see it.
  - **More of the rest:** 30 icons, 24 banners with 7 new patterns (checker, pinstripe, wax seal, barcode, diamond plate, ledger lines, dog-ear) and 25 titles.
  - **Service levels now unlock things** (about 70 items from level 2 to 25), so there's always something close. 28 new commendations (76 in all) reward the rest.
  - The locker has seven tabs, a pinned preview and a SHUFFLE button.
- **Leaderboard tag v2:** `r2b##i##t##p##e##f##` carries paint, emblem and frame (20 characters). Tags from the 2026-11-09 build (`r1…`) still read, with the new parts at their defaults.
- **Fix:** band banners (MINISTRY, CUSTOMS HOUSE, PAPER TRAIL…) ran the title across a light band in white, so it couldn't be read. The extra colours are now stripes along the bottom edge.
- Checked with an HTML layout mock of every new pattern, paint, frame, emblem and the date plate (same sizes as the app). `npm test`: 0 problems (unique ids and codes across all seven lists, every reward exists and points back, v2 round trips, v1 still decodes, paint keeps the pattern, level unlocks, weekday maths, no Megacity names). JS only: reload, no rebuild.

## 2026-11-10: the stamp: a swipe that lands
- The owner asked for a more satisfying swipe, then for every visual idea at once ("whole thing at once i love it").
- **Grab, arm, slam** (`src/components/SwipeDoc.tsx`, new `StampedDoc.tsx`, `RubberStamp.tsx`):
  - grab: the papers lift (bigger, deeper shadow), tilt with the drag, and their edge glows green, amber or red for the verdict you're heading to
  - arm: that verdict's rubber stamp hovers over the papers and comes down as you pull; crossing the line it drops into place with a firm tick (medium haptic, was a light one)
  - slam: on release the stamp lands in 70 ms, squashes, and leaves its ink a little crooked, sometimes with dry patches or a smudge; the paper jumps; then the papers leave the way the verdict sends them: **CLEAR** out right through the gate, **HOLD** pushed back up to the crosser, **DETAIN** down into the slot
  - button stamps get the same slam; in Shift the stamped papers stay on the desk under the report card and leave on NEXT
- **Feedback:** a wrong call jolts the papers sideways with a red flash and a dull buzz. The ink gets darker, the stamp louder and the jump deeper as the streak builds (full at 10 in a row). In rush hour the stamp is gold, rings, and throws sparks. The crosser reacts the moment the stamp lands (the booth window holds them until then, so the next face arrives with the reaction).
- **Desk:** an out-tray of stamped sheets with a running count (end of the tools row); a desk-lamp pool of warm light (strong at night, faint by day, same hour as the booth window); dog-eared corners on the papers; new papers slide down from under the booth window.
- **Sounds** (new `tools/sfx/make_stamp_sfx.py`, original synthesis): `slam`, `slam_gold`, `slide`, `shove`, `clank`, `buzz`. They replace the old stamp click and wrong-call sound in runs.
- **Speed:** the next papers take touches 60 ms after a release; a good call's stamped papers are gone by 330 ms, a wrong one's by 430 ms. Scores, clocks and the seeded runs are unchanged (all of this is drawn over the desk and ignores touches).
- Timings and the ink and exit rules are in `src/game/stampFx.ts`. Tests: the speed budget, imprint limits and variety, combo scaling, exits, sparks and the tray cap. `npm test`: 0 problems. JS and sounds only: reload, no rebuild.

## 2026-11-09: cards on the leaderboard, commendations, guided first shift, rate & share
- The owner asked for many more player cosmetics and achievements, with banners and icons visible on the leaderboard; then a dynamic tutorial for new players, a rate-this-app button that shows up after a while, and a share link in the button menu ("we need to do well on Google Play").
- **Player card** (`src/game/locker.ts`, `src/components/PlayerBanner.tsx`, new screen `app/locker.tsx`): a banner (18 patterns + 10 nation flags), an icon (25) and a title (24). Free starters, Ranked tiers, nation VISITOR stamps, Supporter items and commendation rewards. Chosen in the LOCKER (home footer, or tap your card on the home screen / ranks screen). Saved with the other cosmetics (cloud save included).
- **On the leaderboard:** the card rides in the Play Games score tag (`r1b##i##t##`, 11 characters). `PlayGamesModule.kt` gets `submitScoreTagged` and returns each score's tag; rows on the ranks screen draw the banner, icon, name and title. Codes in `locker.ts` are permanent: never change or reuse one. Play keeps the tag of the best score only, so a changed card reaches a board with the next new best. Old builds fall back to untagged scores.
- **48 commendations** (`src/game/commendations.ts`, screen `app/commendations.tsx`) in Service, Skill, Crime, Daily, Ranked, Career and World groups, each unlocking one card item. Worked out from progress, so nothing new to save except three counters (`runs`, `perfectRuns`, `rushHours`, merged by max). Newly earned ones show on the results.
- **Guided first shift** (`src/game/coach.ts`, `src/components/Coach.tsx`): new players start day 1 of the First Month with coach cards that wait for them to flag a field and stamp, then explain the report and tools. SKIP any time; replay from the home footer (TUTORIAL) or Settings. `/training` still exists but is no longer the default.
- **Rate & share** (`src/review.ts`, `src/game/reviewPolicy.ts`): a RATE CHECKPOINT: RUSH button on home after 5 runs over 2+ days (hide with X; back after 14 days; gone once tapped). Google's in-app review card shows by itself only after a good run, 8+ runs and 3+ days in, at most 3 times, 45 days apart; no "do you like it?" question first (Play policy). SHARE in the home footer and Settings sends the Play Store link.
- **Fix:** `effectiveCosmetics` rebuilt the cosmetics object with desk and CRT only; it now keeps the card fields.
- **Native change:** `com.google.android.play:review:2.0.2` added in `modules/play-games/android/build.gradle` (inside the module; no package.json change) plus the Kotlin above. Needs a new build and versionCode.
- Tests: locker ids/codes unique, every commendation's reward exists and points back, tag round trips and is URI-safe, garbage tags rejected, unknown codes fall back, unlocks for new/maxed/Supporter players, new counters and their merge, rate-button and review-card timing, coach step numbers. `npm test`: 0 problems.

## 2026-11-07: 0.3 "Faces and Lies"
- The owner asked for the expansion ideas to be split into versions (roadmap in the project doc `claude/quick-checkpoint.md`: 0.3 Faces and Lies, 0.4 Tools of the Trade, 0.5 Launch Ready) and for work to start on the first.
- **Impostors** (`src/game/generator.ts`, `makeImpostor`): a genuine passport whose photo is someone else. The face at the booth window (`GameCase.faceSeed`) differs from the photo in at least two things a quick look catches, one of them the hair or hat, glasses or a moustache (`impostorFaceOk`, `visibleDiff` in `src/game/faces.ts`). DETAIN, +3 s / +150. Two per Rush, Daily Rush and Ranked run; now and then in Shift and Practice; from day 12 in the First Month (day 12 is now "FACES": the WANTED poster and photo checks).
- **A booth that lives** (`src/game/ambience.ts`, `BoothWindow.tsx`): the window shows the sky for the real hour (dawn, day, dusk, night with a moon and lit windows), rooftops, the day's weather (rain, fog, snow only in winter; the same for everyone that day) and swaying lanterns on Festival Weekend. Cosmetic only.
- **The Forger's story** (`src/game/forger.ts`): five calling cards, one each time he's caught, shown on the results and in his file on the nation book's Most Wanted page. At five, **The Forger's Last Job** opens (new mode `showdown`: 15 crossers, 18 s each, 3 strikes, the same for everyone): he comes three times with impostors and bribes. Catch all three and the file closes with his face unmasked.
- Progress: `impostorsCaught` and `forgerFinale`, merged in the cloud save.
- **Build fix (2026-11-07):** `playerStanding` used `numRawScores`; Play's `LeaderboardVariant` calls it `numScores`. Fixed. (The first delivery of the fix landed a stale copy on the PC; re-sent and checked by size.)
- Tests: impostor faces (every accepted pair is clearly different), two per shared run, none of them look like the WANTED poster, career counts, the Last Job (fixed, Forgers at 5/10/15), calling cards, the finale and its merge, sky and weather (no snow outside winter). `npm test`: 0 problems. No native change.

## 2026-11-05 (later): the rest of the gameplay plan
- The owner: "keep moving forwards until they're complete." Everything left in the plan is in.
- **Special crossers** (`src/game/generator.ts`, `planSpecials`): they come from their own random stream and are placed over ordinary crossers, so every other crosser in a shared run stays the same. Each one is a DETAIN with a bonus (Rush clocks: +3 s / +2 s / +5 s; points modes: +150 / +100 / +250).
  - **WANTED:** a poster in the booth window shows a face. One crosser has that face, travelling under a false name with good papers. Nobody else in the run looks like the poster.
  - **Bribes:** papers with a fault and an envelope of money tucked in (a TUCKED INSIDE field and an envelope on the paper). Bribery is a crime: DETAIN.
  - **The Forger:** fedora, dark glasses, thin moustache. Near-perfect papers, no UV seal, and one impossible date (issued after today, or a date like 31.04 that doesn't exist).
  - Rush and Daily Rush: one poster (crossers 6–14), two bribes, The Forger at 16–26. Ranked: the same, with The Forger at 20–34. Shift and Practice: now and then; Shift has a toggle.
- **Faces everywhere** (`src/components/Face.tsx`, `src/game/faces.ts`): the booth face is also the ID photo and the poster. Some wear glasses or a moustache.
- **Snap Call:** a correct call within 2 s of the papers landing. Rush clocks +0.5 s, points modes +25, Ranked shows the flash only.
- **The First Month** (`src/game/career.ts`, `app/career.tsx`): 30 fixed shifts, the same for everyone, each with a Ministry memo that teaches one thing (expiry → denied nations → watch-list → cargo → … → UV → flags → mid-shift orders → curveballs → final inspection). The Forger on days 10, 20 and 30. Stars: 70% / 85% / no mistakes; one star opens the next day. A calendar screen and NEXT DAY on the results.
- **Weekend events** (Daily Rush on Saturdays and Sundays, the same for everyone, rotating weekly): Festival Weekend (100 s, travellers, a fast queue), Smugglers' Moon (more crime, five bribes), Diplomatic Summit (diplomats, immunity suspended), The Forger's Weekend (three Forgers).
- **Nation book** (`app/book.tsx`): a page per nation with VISITOR / RESIDENT / CITIZEN stamps at 10 / 50 / 150 correct calls on its papers, plus a MOST WANTED page (wanted caught, bribes refused, Forgers caught, Snap Calls).
- **Ranked seasons:** the best Ranked run each calendar month (Pacific), shown on the Ranked card and the Ranks screen with past seasons' tiers. Unlocks still come from the all-time best.
- **Crosser sounds** (`tools/sfx/make_crowd_sfx.py`, synthesised, no samples): papers on the desk, a relieved "mm-hm", a grumble, a gasp, and a klaxon when a special crosser is caught.
- Progress (`src/state/progress.ts`) is now a pure `applyRun`, so it's tested. New fields merge in the cloud save: per-nation and per-month maxima, best stars per career day.
- Tests: special crossers (poster face unique, bribes, The Forger's impossible dates, same for everyone in Daily), weekend events, all 30 career days (taught rules only, counts, determinism), stars, progress, seasons, the merge. `npm test`: 0 problems.
- No native changes in this batch. **Note:** Daily Rush and Ranked runs now include the special crossers, so today's runs differ from before the update (still identical across devices).

## 2026-11-05: more captivating runs (queue, crossers, UV lamp, daily medals)
- The owner approved the gameplay plan: first the visible queue and crosser reactions, the UV lamp, and daily goals. Rules, scoring and boards are unchanged except for the new UV forgeries in Ranked Silver+.
- **Booth window** (`src/components/BoothWindow.tsx`), above the papers:
  - **The crosser:** a small drawn face (from the case's photo seed). Some fidget, with darting eyes and a sweat drop. Most criminals do (~65%), but so do some honest travellers (~15%), so it's a hint, not an answer. The same for everyone in Daily and Ranked.
  - **Reactions:** after your stamp the crosser leaves relieved (CLEAR), scowling (HOLD) or is led away in shock (DETAIN).
  - **The queue:** starts at 6. One new arrival every 2.4 s in Rush and Daily Rush, every 3 s in timed Ranked/Shift; each decision moves it up by one. It goes amber and restless at 12. At 20 a supervisor line appears with a warning buzz, at most every 15 s. **Cosmetic pressure only: never scored.** Untimed modes show the crosser without a queue.
- **UV lamp** (new booth tool, also `PaperDoc` → `UvLayer`):
  - A violet light sweeps the document. Genuine passports, visas and diplomatic passports show a glowing Ministry seal; **every forgery has no seal**.
  - It's free to use, any number of times, and doesn't use up the SCALE/SCANNER. Using it on a forgery counts as a tool hit for the tool bonus in points modes.
  - **New forgery tell "UV-only":** papers that look perfect but have no seal. Only where UV checks are on: **Ranked from Silver** (the stage-2 rule change, announced in the rule book), **Practice**, and a new **UV SEAL CHECKS** toggle in Shift (on in the Ranked-like preset). Rush and Daily Rush never get them.
- **Daily goals** (`src/game/daily.ts`):
  - **Medals** for Daily Rush: Bronze 15, Silver 24, Gold 32 crossers. The run report shows the medal, how many more for the next, and today's best.
  - **Streak** of days in a row with a Daily Rush, plus a best streak (saved, and cloud-merged from the save with the latest Daily).
  - Home shows today's medal and the streak on the Daily Rush card.
  - **"Better than X% of inspectors today"** after a posted run, from Play Games' daily board (needs 10+ scores; otherwise "#rank of total"). New native call `playerStanding` in `modules/play-games`, so this one needs a native rebuild; everything else is JS.
- Tests: UV seals on every genuine passport-type document and none on forgeries, UV-only forgeries never in Rush and never before Silver, nervous rates, medal thresholds, streak dates (months, leap years), percentile maths, streak merge. `npm test`: 0 problems. Daily and Ranked runs for a given day are unchanged where UV checks are off.
- **Next from the plan:** special crossers (WANTED, bribes, The Forger), "Snap Call" bonus, the 30-shift "First Month" career, weekend event shifts. *(Done, see above.)*

## 2026-10-29: new look for the boot screen and logos
- **Boot / loading screen** (`app/index.tsx`), in the style of the new icon and feature graphic:
  - Title art: the Terminal with two passports, a CLEARED stamp and the Ministry stripes (`assets/images/title-art.png`).
  - The CHECKPOINT / RUSH lockup.
  - A CRT panel that types a short boot log (stamp ink, today's rules, crosser queue, inspector file) with a progress bar.
  - The last line waits for the save to load, so it's a real loading screen. Tap skips the typing; then "TAP TO BEGIN DUTY".
- **Home header:** the small Terminal logo (`assets/images/logo-terminal.png`) replaces the passport icon.
- Earlier the same week: new app icon, splash image and feature graphic (`docs/store/`). Sources for all of them are in `tools/icon/`.
- The release `.aab` must be rebuilt to include these.

## 2026-10-27 (night): soundtrack
- Owner's Pixabay tracks (originals in `C:\dev\assets\music`). The Pixabay licence allows use inside a game; no credit is required, but they're credited in Settings anyway.
  - **Menu:** "Long Day" by purrplecat (2:12 loop).
  - **Rush, Daily, Shift and Practice runs:** "Epic Emotional Adventure" by kornevmusic (1:48 loop from the track's loud middle, so a 90 s Rush stays energetic).
  - **Ranked:** "Cinematic Music" by NastelBom (1:54 loop).
- Each is trimmed, loudness-matched to −16 LUFS and loops on a 3 s equal-power crossfade. 128 kbps MP3, 5.7 MB in total, in `assets/music/`.
- The Artlist tracks in `music/` are not used (owner, 21:10); Artlist's standard plans don't cover games.
- **Owner to check:** none of the three should show Pixabay's Content ID shield, or players streaming the game could get YouTube claims.

## 2026-10-27 (evening): ads, Supporter pack, cloud save, music player
- The owner's plan:
  - Free to download, with an interstitial every 2–5 runs.
  - Three daily ads for bonuses, unlocked by playing.
  - A $2.99 one-time pack that removes the ads and adds perks.
  - Purchases, unlocks and XP follow the Google Play account to new devices.
- **Interstitials** only show between runs, as the player leaves the run report. Every 2–5 finished runs (random); none before a new player's 3rd run, none right after a Ranked promotion, none for Supporters.
- **Daily bonuses** (Pacific day, like Daily Rush), shown in a new panel on the desk. They unlock after 1, 3 and 6 runs that day:
  - **Shift Stipend:** +100 XP.
  - **Overtime Pay:** double XP for 3 runs. The report shows "OVERTIME ×2".
  - **Loaner Desk:** every Ranked desk and CRT colour for 24 h. Anything borrowed falls back to the default when it ends.
  - Watching one resets the interstitial count.
  - Nothing changes scores, rules or rank.
- **Supporter pack** (`supporter`, $2.99, non-consumable):
  - No interstitials, and bonuses are claimed without ads.
  - Terracotta desk, Alarm Red CRT, and a Supporter seal on the Inspector File.
  - New `app/supporter.tsx` with buy and restore; the price comes from Play in local currency.
  - Play is asked on every launch, so the pack restores on any device with the same Google account, and a refund removes it.
- **Cloud save** through Play Games Saved Games:
  - Covers XP, bests (so Ranked rank and unlocks), lifetime totals, cosmetics and the Shift rule book.
  - Merge takes the highest value of every number, and the newest preferences. A fresh install can't lower the cloud, and Play's conflict copies are merged too.
  - Syncs on launch, on return to the app, after sign-in, and a few seconds after each run. Settings has a Cloud Save panel with SYNC NOW.
- **Consent:** Google's UMP form at launch where required. Settings shows "Ad privacy choices" when needed.
- **Native:**
  - New local module `modules/monetize`: Play Billing 9.1.0, AdMob 24.6.0, UMP 4.0.0. It uses Google's test AdMob app ID until the real one exists, and development builds always use test ad units.
  - `modules/play-games` gains `loadSave` / `writeSave`.
  - No npm packages and no app.json changes.
- **Music player:** menu loop and run loop with crossfade; pauses in the background. Music on/off and volume in Settings, and a credits block. No tracks bundled yet (see To do).
- Privacy policy `rush.html` rewritten for ads, purchases and cloud save (draft, effective with the release). Setup steps in `docs/monetization-setup.md`; `docs/store/app-ads.txt` template.
- Tests added: ad pacing over 300 runs, bonus unlocks and the daily reset, Overtime counting, cosmetic access (supporter/loaner/tier), and cloud merges (max values, order-independence, fresh installs, junk and partial saves). `npm test`: 0 problems.

## 2026-10-27: Daily Rush curveballs
- The owner confirmed Daily Rush keeps one rule list for everyone, and asked for interesting combinations that throw curveballs.
- **Two curveballs a day**, the same on every device, from a pool of eight. Each bends a usual rule:
  - **Only these may enter:** 3 nations are allowed and everyone else is denied (the strip shows "ONLY").
  - **Grace day:** expired passports from one nation are accepted.
  - **Immunity suspended:** genuine diplomats from denied nations are held.
  - **First-name watch:** detain anyone with today's first name.
  - **Livestock ban:** every animal transit is held, even with perfect papers.
  - **All visas need a sponsor,** not just work visas.
  - **Valid-until date:** passports valid today but expiring within the month are held.
  - **Inspection district:** all cargo from one district is held.
- Two clashing pairs are excluded. All 26 remaining pairings appear across a year, and the nations, names and districts in each change daily.
- When a curveball could apply, it shows up on about 40% of those crossers, so they actually bite.
- The curveballs appear as amber tags on the rule strip and as full lines in the rule book.
- Fixed on the way: a "sponsor" fault could land on a non-WORK visa.
- Tests: 120 days of Daily Rush; every case checked against that day's curveballs; same on every device; all 8 types appear; Ranked and Rush have none.

## 2026-10-26 (late): rule sources per mode, custom Shift, Ranked rank and unlocks
- **Rules now depend on the mode** (owner's call):
  - **Ranked:** one dossier per day, the same on every device, full rules, and more rules at each tier. The only mode that counts toward rank.
  - **Daily Rush:** the shared daily challenge: same light rules and crossers for everyone.
  - **Rush:** light rules, new every day, unique to this device (date + a random per-install salt).
  - **Shift:** the player writes the rule book: cases, timer, denied nations, watch-list names, embargoes, and toggles for passport-number format, minimum age, per-crate weight, flag checks and oldest issue date. Presets: Easy / Standard / Ranked-like. New screen `app/shift-setup.tsx`.
  - **Practice:** random full rules each run.
- **Rank comes only from Ranked.** The home screen's Inspector File shows a colour-coded tier badge (Unranked → Bronze → Iron → Silver → Gold → Obsidian); XP is now just "service level".
- **Ranked board is the headline:** first tab, a rank card with the colour ladder and what the next tier needs, and rows tinted and edged in each player's tier colour. Rush and Daily boards are labelled casual.
- **Unlocks:** new `app/customize.tsx`. Each tier unlocks a desk finish (Ministry Grey, Steel Blue, Brass, Obsidian) and a CRT phosphor colour (Green, Paper White, Ice, Gold, Violet). Applied app-wide through a theme provider (`src/cosmetics.ts`, `buildColors` in `src/theme.ts`).
- Results show **PROMOTED TO …** when a Ranked run reaches a new tier.
- Tier colours darkened so they read on beige.

### Music: where to get it legally
- **NCS** (NoCopyrightSounds): its free licence covers videos and streams, not music shipped inside a game. A game needs a separate licence from NCS, so it's not the easy route.
- **Pixabay Music:** free, including commercial use inside a larger work like a game, but not as standalone files. Some tracks are registered with Content ID (shield icon), so avoid those.
- **FreePD / Freesound (CC0):** public domain, no attribution needed. Search terms: "accordion", "balalaika", "soviet", "polka", "cimbalom", "march".
- **Musopen:** public-domain recordings of classical pieces, including Eastern European composers (Dvořák, Smetana, Mussorgsky). Check each recording's licence.
- **Incompetech (Kevin MacLeod):** CC-BY. Fine if we credit him in Settings.
- **Original:** the Megacity chat composed an original synth loop for that game. We can do the same here (a minor-key, Eastern-bloc style loop, about 40 s), owned outright with no licence risk.

## 2026-10-26: universal rules, nations, forgeries, beige-PC look
- Daily rule seeding separated from the crossers' seed. Rule levels (light / full), with Ranked adding rules per tier.
- 10 nations with flags (drawn in code), passport cover colours and state names; diplomatic passports are black and gold. NATIONS sheet in the rule book.
- Forgeries always carry a visible tell (wrong state on the cover, misspelled nation, SPECIMEN/COPY/VOID); full rules add a wrong flag or a bad number format.
- Always-visible rule strip in quick runs.
- New look: beige case, off-white bevelled panels, white paper, Ministry blue and amber, a dark CRT-style HUD.

## 2026-10-26: feel and Play Games
- Swipe to stamp (right CLEAR, left HOLD, far left DETAIN) with a haptic detent; quick flicks count.
- Combos (+2 s every 5 in a row) and rush hour (×2 for 8 s every 10 in a row; a mistake ends it).
- A 3-2-1 countdown, a last-10-seconds tick and a real-time clock that can't drift.
- 13 achievements; local Kotlin module `modules/play-games` (sign-in, leaderboards, achievements); `docs/play-games-setup.md`.
- **First native build succeeded** on the p9pro emulator (after build fixed a package mix-up). Signing: `C:\dev\keys\rush-upload.jks`.

## 2026-10-24: project set up
- Moved from the Emergent export (`C:\dev\quick checkpoint`) into `C:\dev\rush`. Renamed to **Checkpoint: Rush**, package `app.checkpoint.rush`.
- Removed the Emergent backend, ads, player handles and tooling. Leaderboards moved to Google Play Games (no server).
- Modes: Rush (90 s, scored on crossers processed), Daily Rush, Ranked, Shift, Practice.
- Invented nations; destinations are Megacity districts. Privacy policies in `C:\dev\privacy-policy`.
