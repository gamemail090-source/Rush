# Checkpoint: Rush

Short, competitive border inspection at Greygate, on the Kestrian border. Its own world: every place and name is invented.
Package `app.checkpoint.rush`. Expo 57 / React Native 0.86, no server of our own.

## Modes
| Mode | Rules | Board |
|---|---|---|
| **RANKED** | One dossier per day, **the same on every device**; full rules, more at each tier; 3 strikes, shrinking clock. **The only mode that counts toward rank.** | Ranked (colour-coded by tier) |
| **RUSH** | 90 s; light rules, new every day, unique to this device; wrong call −5 s; combos and rush hour. | Rush (casual) |
| **DAILY RUSH** | Same light rules and crossers for everyone today. | Daily (casual) |
| **SHIFT** | Your own rule book (`app/shift-setup.tsx`): cases, timer, lists and checks. | On device only |
| **PRACTICE** | Random full rules, no timer, reveal answers. | None |

Ranked tiers unlock desk finishes and CRT colours (`app/customize.tsx`). History: `DEVLOG.md`.

## Run it (Windows)
```
cd C:\dev\rush
npm install
npx expo run:android      # first time, and after native/app.json changes
npx expo start            # day-to-day, then press a
npm test                  # game-logic checks (tools/sim.ts)
npm run typecheck
```

## Layout
- `app/`: screens (title, home, game, results, leaderboard, settings, training)
- `src/game/`: generator, rules, scoring, modes (pure TS, tested by `tools/sim.ts`)
- `src/leaderboard/`: Google Play Games leaderboards; IDs go in `ids.ts`
- `modules/play-games/`: small local Expo native module (Kotlin) for Play Games sign-in, leaderboards, achievements and Saved Games (cloud save)
- `modules/monetize/`: local Expo native module (Kotlin) for Play Billing (Supporter pack), AdMob ads and Google's consent form
- `src/monetize/`: ad pacing, daily bonuses (`schedule.ts`, tested), billing and ad wrappers, IDs in `ids.ts`
- `src/cloud/`: cloud save merge (`merge.ts`, tested) and sync
- `src/music.ts`, `src/musicTracks.ts`: soundtrack player; tracks are listed in `musicTracks.ts` once licensed
- `plugins/`: `withGameCategory` (Android game category) and `withPlayGames` (APP_ID meta-data from `app.json` → `extra.playGamesProjectId`)
- `tools/make_icons.py`: regenerates the icon, adaptive icon, splash, favicon and `docs/store/play-icon-512.png`

## Online leaderboards and achievements (Google Play Games Services)
Works with no server. Until the Play Console setup exists, the game runs fine with on-device bests.
Full step-by-step: **`docs/play-games-setup.md`** (credentials, testers, the 3 leaderboards, the 13 achievements, where the IDs go).

## Ads, Supporter pack, cloud save
Interstitials every 2–5 runs (between runs only), three daily bonuses unlocked by playing (watch an ad to claim), and a one-time $2.99 Supporter pack that removes interstitials and adds cosmetics. Progress follows the Google Play account through Saved Games; the pack restores through Play Billing.
Setup outside the code (AdMob, Play Console product `supporter`, Saved Games, declarations): **`docs/monetization-setup.md`**.

## Feel
- **Swipe to stamp:** drag the document right to CLEAR, left to HOLD, and further left to DETAIN. A detent haptic marks each verdict as it arms. The stamp buttons still work.
- **Combos:** every 5 correct calls in a row add +2 s. Every 10 starts **rush hour**: 8 s where each crosser counts double. A mistake ends it.
- 3-2-1 countdown before Rush, Daily and Ranked. The last 10 seconds tick, with a haptic tap each second.
- The clock runs on real elapsed time, so it can't drift between crossers.

## Privacy policy
Source in `C:\dev\privacy-policy\rush.html`. Once hosted, put the URL in `src/config.ts`.
