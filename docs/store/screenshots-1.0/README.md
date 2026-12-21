# Rush 1.0 store screenshots (Google Play, phone, 1080×1920)

Made on 2026-12-18 from the real 1.0 screens (web build of branch `rush-1.0`, FULL graphics, a seeded mid-level save, the clock set to an evening in early February so no Holiday Rush snow shows). Each has a poster caption band, made by `tools/make_store_shots.py`. They replace the 0.5.1 set in `../screenshots/` when 1.0 is released, not before (they show 1.0 screens).

Upload in this order: Play shows the first three in search results.

| # | File | Caption | Line under it |
|---|---|---|---|
| 1 | rush-1.0-store-01-booth.png | THE BOOTH COMES ALIVE | Every crosser breathes, fidgets and holds up their papers. |
| 2 | rush-1.0-store-02-forgery.png | SPOT THE FORGERY | Wrong flag on the cover? Detain. |
| 3 | rush-1.0-store-03-home.png | A NEW DAILY RUSH EVERY DAY | The same papers for everyone. Keep your streak. |
| 4 | rush-1.0-store-04-career.png | TWO MONTHS AT GREYGATE | 60 shifts that teach the job, one rule at a time. |
| 5 | rush-1.0-store-05-share.png | SHARE YOUR RUN | Send the report. Ask if they can beat it. |
| 6 | rush-1.0-store-06-locker.png | MAKE THE BOOTH YOURS | Banners, stamps, frames and titles to unlock. |
| 7 | rush-1.0-store-07-comm.png | EARN YOUR COMMENDATIONS | Every one unlocks something new. |

Play rules checked: no rankings or "free"/"best" claims, no other games named, no player quotes. Play Console → Grow → Store presence → Main store listing → Phone screenshots (replace the current set). Tablet screenshots can reuse the same files.

To remake: export the web build, capture the raw 390×844 @2x screens into a folder with the file names above (booth, forgery, home, career, share, locker, comm), then run `python3 tools/make_store_shots.py <raw folder> docs/store/screenshots-1.0` from the repo root.

## Feature graphic

`../feature-graphic-1.0-1024x500.png`: the Ministry poster beside the booth window at night (made by `tools/make_feature_1_0.py` from the booth capture). Upload at the 1.0 release in Main store listing → Feature graphic.

## Promotional content card (launch)

`../promo-1.0-launch-1920x1080.png`: "GREYGATE REOPENS" notice over the booth window at night, for a Play Console **Promotional content** (LiveOps) card announcing 1.0. Made by `tools/make_promo_1_0.py` from a 4× booth capture; pass a different headline as the third argument for later events (e.g. a season or weekend event).
