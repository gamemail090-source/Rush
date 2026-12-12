# Ads, Supporter pack and cloud save: setup

What has to happen outside the code before ads, the $2.99 Supporter pack and cloud save work in a release build. The code is done: everything degrades safely until these steps are finished. Owner: **@build** (Play Console, AdMob, Play Games) with **@quick** pasting in IDs.

## What the game does
- **Interstitial ads:** only between runs, every 2–5 finished runs (random), never before a new player's 3rd run, never right after a Ranked promotion, never for Supporters. They show as the player leaves the run report.
- **Daily bonuses (rewarded ads):** three a day, unlocked after 1, 3 and 6 runs that day (Pacific day, like Daily Rush):
  - Shift Stipend: +100 XP.
  - Overtime Pay: double XP on the next 3 runs.
  - Loaner Desk: every Ranked desk and CRT colour for 24 hours.
  None of them touch scores, rules or rank. Watching one also resets the interstitial count.
- **Supporter pack ($2.99, one-time):** no interstitials, bonuses claimed without ads, Terracotta desk, Alarm Red CRT, Supporter seal on the Inspector File. Restores on any device with the same Google account (the game asks Play every launch).
- **Cloud save:** XP, bests (and therefore Ranked rank and unlocks), lifetime totals, chosen cosmetics and the Shift rule book go to Play Games Saved Games. Merging keeps the highest value of everything, so nothing earned on any device is lost.
- **Consent:** Google's UMP consent form appears at launch where the law needs it (EEA, UK, Switzerland, some US states). Settings shows "Ad privacy choices" when required.

## Code that's in place
| Piece | Where |
|---|---|
| Billing 9.1.0, AdMob 25.5.0, UMP 4.0.0 | `modules/monetize/` (new local Expo module, Kotlin) |
| AdMob **app** ID (Google's test ID for now) | `modules/monetize/android/src/main/AndroidManifest.xml` |
| Ad unit IDs, product ID `supporter` | `src/monetize/ids.ts` |
| Saved Games load/write | `modules/play-games/` (`loadSave`, `writeSave`) |
| Ad pacing and bonuses (tested in `npm test`) | `src/monetize/schedule.ts` |
| Cloud merge (tested) | `src/cloud/merge.ts` |

No npm packages and no app.json changes: the new Gradle dependencies sit inside the local module, so a normal native rebuild picks them up. Minimum Android API level for AdMob 25.x is 24.

Development builds always use Google's test ad units, so no real ads are served by accident. Release builds use the real units once they're in `ids.ts`.

## 1. AdMob (build or owner)
1. Create an AdMob account (admob.google.com) with the same Google account as Play Console if possible, and set up payments.
2. **Apps → Add app → Android**, "Checkpoint: Rush". It can be added before the game is on Play and linked to the store listing later.
3. Copy the **app ID** (`ca-app-pub-…~…`) to @quick: it replaces the test ID in the module manifest.
4. **Ad units:** create two and send both IDs to @quick:
   - Interstitial, named "Rush between runs".
   - Rewarded, named "Rush daily bonus" (reward: 1 "bonus"; the game ignores the amount).
5. **Privacy & messaging:** create a **European regulations (GDPR)** message for the app, and a **US state regulations** message. Without a published GDPR message, the consent form won't show and EEA/UK users get limited ads.
6. **app-ads.txt:** AdMob asks for it once the app is linked to its Play listing. It must be hosted at the root of the developer website listed in Play Console (the same host as the privacy policies). Template: `docs/store/app-ads.txt`; replace the publisher ID with the one from AdMob → Settings.
7. Testing: add test devices in AdMob → Settings → Test devices, or just use development builds (they already use test units).

## 2. Play Console: Supporter pack (build)
1. A build containing Play Billing has to be uploaded to a testing track first. Play only allows in-app products after it has seen the BILLING permission.
2. A **payments profile** (merchant account) must be set up on the developer account.
3. **Monetize → Products → In-app products → Create:**
   - Product ID: **`supporter`** (exactly; it can't be changed later).
   - Name: Supporter Pack.
   - Description: "No ads between runs, daily bonuses without ads, and a Supporter desk, CRT colour and seal."
   - Price: **USD 2.99**, with other currencies set from it automatically.
   - Icon: `docs/store/supporter.png` (1024×1024, 32-bit PNG; regenerate with `python tools/make_achievements.py`).
   - Activate it.
4. **Setup → License testing:** add the testers' Gmail addresses so they can buy with test cards and aren't charged.

## 3. Play Games Services: Saved Games (build)
1. **Play Games Services → Setup and management → Configuration → Properties**: turn **Saved Games** on, save, then review and publish the Play Games configuration.
2. Testers must be on the Play Games testers list, as they are for leaderboards.

## 4. Play Console declarations (build)
Update these before the release that turns on ads:
- **App content → Ads:** "Yes, my app contains ads".
- **App content → Advertising ID:** yes, used for advertising (AdMob adds the `AD_ID` permission).
- **Data safety:** add what the Google Mobile Ads SDK collects. Google's current list is at developers.google.com/admob/android/privacy/play-data-disclosure (typically device or other IDs, approximate location, app interactions, diagnostics). Cloud save progress is stored with Google Play Games; payments are handled by Google Play.
- **Content rating:** re-answer the questionnaire (in-app purchases, ads).
- **Target audience:** keep 13+. A younger audience pulls in the Families policy and needs different ad settings; tell @quick first if this changes.
- **Privacy policy:** `C:\dev\privacy-policy\rush.html` now covers ads, purchases and cloud save. Host it, and fill in CONTACT_EMAIL first.

## 5. After setup
- Paste the AdMob app ID into the manifest and the two ad unit IDs into `src/monetize/ids.ts` (@quick does this), then rebuild.
- Test checklist:
  - Consent form shows with a VPN set to an EU country (or AdMob's debug geography).
  - A test interstitial appears after runs 3–5.
  - Rewarded bonuses grant.
  - A test purchase of `supporter` removes interstitials.
  - Uninstalling, reinstalling and signing in brings back the pack, XP, rank and cosmetics.
