# Checkpoint: Rush · production launch checklist (0.5.0, versionCode 4)

Code is ready (see DEVLOG 2026-11-20). These steps happen in Google's consoles
or on the PC. Each says who does it and what it blocks.

## Must do before production

1. *(Done by 2026-11-21: the real app ID and both ad units are in the code.)* **Real AdMob IDs** (owner, AdMob console). The build still uses Google's
   *test* IDs, which show test ads and earn nothing.
   - App ID (`ca-app-pub-…~…`) → `modules/monetize/android/src/main/AndroidManifest.xml`
     (`com.google.android.gms.ads.APPLICATION_ID`).
   - Interstitial and rewarded unit IDs (`ca-app-pub-…/…`) → `src/monetize/ids.ts` (`AD_UNITS`).
   - Publish the GDPR and US-states consent messages in AdMob → Privacy & messaging.
   - Host `docs/store/app-ads.txt` (with your publisher ID) at the root of the developer website on the Play listing.
   - Send the IDs to quick; it fills them in. Debug builds keep using test ads automatically.
2. **Supporter product** (owner, Play Console → Monetize → In-app products): Icon: `docs/store/supporter.png`.
   product ID `supporter`, one-time, **USD 2.99**, active. Needs the payments profile.
   Test it with a license tester before release.
3. **Release build** (owner / Build & Release), after step 1:
   `npx expo prebuild --platform android --clean`, `cd android`,
   `.\gradlew bundleRelease assembleRelease`. Check the signer is `5B:3F…`,
   file it as `C:\dev\releases\Rush\Rush-0.5.0-vc4.aab`.
4. **Smoke test the release APK on a phone:** a Rush run; press Home mid-run
   (should show PAUSED, clock stopped); press Back mid-run (quit dialog);
   the locker; the Ranks screen; an interstitial after a few runs; buy and
   restore Supporter as a license tester.
5. **Store listing** (owner): text ready in `docs/store/listing.md`; no Megacity names or old place names in the text
   or screenshots; screenshots show 0.4/0.5 (tools, contracts); feature graphic
   `docs/store/feature-graphic-1024x500.png`; privacy policy URL = hosted `rush.html`.
6. **Data safety / content rating / ads declaration**: unchanged since the
   2026-10-28 answers (no new data, no new permissions in 0.5).

## Should do (the game works without them)

7. *(Done by 2026-11-21: project ID, 3 leaderboards and 13 achievements are in the code; icons in `docs/store/achievements/`.)* **Play Games leaderboards and achievements** (owner, Play Console → Play Games
   Services; steps in `docs/play-games-setup.md`): 3 leaderboards, 13 achievements,
   project ID into `app.json` → `expo.extra.playGamesProjectId`, IDs to quick for
   `src/leaderboard/ids.ts`. Until then the Ranks screen shows device bests and
   "GLOBAL BOARDS OPENING SOON". Note the achievement "Greygate Veteran" (id `iron_gate_veteran`).
8. *(Done: the owner confirmed cloud saves are on, 2026-11-21.)* **Turn on Saved Games** in Play Games Services (cloud save needs it).

## After launch (first update)

- Daily reminder notifications (opt-in): needs `expo-notifications` and a native rebuild.
- Friends / rival board, streak freeze, rare crossers, escalation mode (ideas list, 2026-11-16).

## Play "What's new" for 0.5

```
Ready for duty:
• Daily contracts: three new goals every day for bonus XP
• See how close you came: personal bests, near misses, next tier
• Leave mid-run and your shift pauses
• A magnifying LENS, an INK PAD, and a passport for every state
• Fixes and polish
```
