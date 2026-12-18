# Google Play Games setup for Checkpoint: Rush

This is what turns on sign-in, the three leaderboards and achievements. The code is already in the game: until these IDs exist, Rush quietly keeps everything on the device.

Official guide: https://developer.android.com/games/pgs/console/setup

## 0. Before you start
- The app has to exist in Play Console first: **Create app** → name "Checkpoint: Rush", **Game**, Free. Package name `app.checkpoint.rush`, which is fixed forever after the first upload.
- To test on the emulator you need an image **with Google Play** (it has the Play Store icon) and a Google account signed in. Plain "Google APIs" images can't run Play Games.

## 1. Create the Play Games Services project
Play Console → Checkpoint: Rush → **Grow users → Play Games Services → Setup and management → Configuration**.
- Choose **"No, my game doesn't use Google APIs"**, enter "Checkpoint: Rush" and click **Create**.
- **Edit properties**: display name "Checkpoint: Rush". Fill the description to match the store listing before publishing.
- Note the **Project ID** shown under the game name, a long number. It goes into `app.json` → `expo.extra.playGamesProjectId`.

## 2. OAuth consent screen (Google Cloud)
- In **Credentials**, click **Configure** and follow the link to Google Cloud.
- App name "Checkpoint: Rush", with your support email.
- Scopes must include `games`, `games_lite` and `drive.appdata`. None of them need Google verification.
- Audience **External**. **Publish** it, or at least add your testers.

## 3. Android credentials (one per signing key, all with package `app.checkpoint.rush`)
Back in Play Console → Credentials → **Add credential → Android**. Make one for each:

| Credential | Where the SHA-1 comes from |
|---|---|
| **Debug** (emulator builds from `npx expo run:android`) | `keytool -list -v -keystore C:\dev\rush\android\app\debug.keystore -alias androiddebugkey -storepass android -keypass android` (run after the first `expo run:android` creates the android folder) |
| **Upload key** (release builds you sign) | `keytool -list -v -keystore C:\dev\keys\rush-upload.jks` |
| **Play app signing** (what players install from Play) | Play Console → Test and release → Setup → **App signing** → copy the SHA-1. Exists after the first upload. |

If the SHA-1 or package name doesn't match, sign-in fails silently. That's the most common Play Games bug.

## 4. Testers
**Setup and management → Testers → Add testers**, then enter your own Google account and every tester's. Without this, nobody can sign in until Play Games is published. Access can take a couple of hours.
Later you can add the closed-testing track under the **Release tracks** tab so all your testers are covered at once.

## 5. Leaderboards (Play Games Services → Leaderboards → Add leaderboard)
All three: **Numeric**, 0 decimal places, **Larger is better**.

| Name | Score limits | Goes in `src/leaderboard/ids.ts` |
|---|---|---|
| Rush | 0 – 300 | `rush` |
| Daily Rush | 0 – 300 | `daily` |
| Ranked | 0 – 400 | `ranked` |

The limits make Play reject obviously fake scores. Rush hour counts crossers double, so very good runs can pass 100.

## 6. Achievements (Play Games Services → Achievements → Add achievement)
Points must be multiples of 5. Type and initial state can't be changed after publishing.

| Key (`ids.ts`) | Name | Description | Type | Steps | Points |
|---|---|---|---|---|---|
| on_duty | On Duty | Finish your first Rush. | Standard | | 10 |
| rush_25 | Steady Hand | Process 25 crossers in one Rush. | Standard | | 25 |
| rush_40 | Rush Hour Hero | Process 40 crossers in one Rush. | Standard | | 50 |
| rush_60 | Ministry Legend | Process 60 crossers in one Rush. | Standard | | 100 |
| by_the_book | By the Book | Process 20+ crossers in a Rush without a single mistake. | Standard | | 50 |
| rush_hour | Rush Hour | Trigger rush hour with a 10-crosser streak. | Standard | | 15 |
| paper_pusher | Paper Pusher | Process 250 crossers. | Incremental | 250 | 25 |
| iron_gate_veteran | Greygate Veteran | Process 2,500 crossers. | Incremental | 2500 | 75 |
| watchlist | Watchlist | Correctly detain 50 criminals. | Incremental | 50 | 25 |
| ranked_silver | Silver Tier | Reach Silver in Ranked. | Standard | | 25 |
| ranked_gold | Gold Tier | Reach Gold in Ranked. | Standard | | 50 |
| ranked_obsidian | Obsidian Tier | Reach Obsidian in Ranked. | Standard | | 100 |
| regular | Regular Shift | Finish a Daily Rush on 7 different days. | Incremental | 7 | 30 |

Total: 580 points (Play allows up to 1,000).
Play Console also asks for a 512×512 icon per achievement: they are in `docs/store/achievements/`, one PNG per key in the table above (e.g. `rush_25.png` for Steady Hand). Upload the same file as the icon; Play greys it out while locked. Regenerate with `python tools/make_achievements.py`.

## 6b. The 1.0 achievements (10 more, for Rush 1.0)
Import `docs/rush-achievements-1.0-import.zip` (Achievements → Import), or add them by hand from this table. Icons: `docs/store/achievements/<key>.png`. Then send quick the 10 new IDs for `src/leaderboard/ids.ts`; until they're in, the game simply doesn't report them.

| Key (`ids.ts`) | Name | Description | Type | Steps | Points |
|---|---|---|---|---|---|
| week_of_duty | Seven Days Straight | Finish the Daily Rush seven days in a row. | Standard | | 40 |
| caught_wanted | Caught Red-Handed | Detain a face from the WANTED poster. | Standard | | 20 |
| incorruptible | Incorruptible | Refuse 25 bribes. | Incremental | 25 | 40 |
| forger_finale | The Forger's Last Job | Win the Forger's Last Job. | Standard | | 50 |
| river_ledger | The River Ledger | Find all eight pages of the Ferryman's ledger. | Standard | | 50 |
| ferryman | Last Crossing | Detain the Ferryman. | Standard | | 50 |
| senior_inspector | Senior Inspector | Finish all sixty days of the First and Second Month. | Standard | | 50 |
| pen_pal | Pen Pal | Get a postcard from a regular. | Standard | | 15 |
| everyones_inspector | Everyone's Inspector | Make three right calls on each of the eight regulars. | Standard | | 50 |
| full_book | Full Nation Book | Stamp every nation in the nation book. | Standard | | 30 |

1.0 adds 395 points: 975 in all (Play allows up to 1,000). Players who already did these things (caught the Ferryman, finished the months, etc.) get them after their next run.

## 7. Plug in the IDs and rebuild
- `app.json` → `expo.extra.playGamesProjectId`: the Project ID (build owns app.json).
- `src/leaderboard/ids.ts`: the 3 leaderboard IDs and 13 achievement IDs (quick will paste them in if you send them).
- Rebuild natively: `npx expo prebuild --platform android --clean`, then `npx expo run:android`.

## 8. Check it works
1. Launch the game. A small "Welcome back" Play Games banner should slide in at the top: that's the automatic sign-in.
2. Play a Rush. The results screen should say **POSTED TO THE GLOBAL BOARD**.
3. Open **Ranks**. You should be on the Rush board, and **ACHIEVEMENTS** should open Google's list with "On Duty" unlocked.
If the results screen asks you to sign in or nothing posts, recheck the SHA-1 credential for the build you're running (step 3) and that your account is a tester (step 4).

## 9. Before the public launch
- Publish the OAuth consent screen (step 2) if it's still in testing.
- **Publish the Play Games Services project** (Setup and management → Publishing) **before** publishing the game.
- Later, if Rush joins Google's Level Up program, cloud save will be required too (quick can add it).
