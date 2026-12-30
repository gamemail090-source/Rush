# Rush 1.0 store screenshots, v3 (Google Play, phone, 1080×1920)

Made 2026-12-29 from real 1.0 gameplay (web build of `main` at 1.0.0, FULL graphics, evening clock in early February so no holiday snow). Compared with the Dec 18 set in `../screenshots-1.0/`, the caption is bigger and the game screen is a close crop that runs off the bottom edge, so the papers stay readable in Play's small thumbnails. Two shots add magnifier circles on the detail that matters. Made by `tools/make_store_shots_v3.py`.

Upload in this order (Play shows the first three in search results), replacing the current phone screenshots:

| # | File | Caption | Line under it |
|---|---|---|---|
| 1 | rush-1.0-store-v3-01-forgers.png | CATCH THE FORGERS | Check the papers. Stamp or stop. Ninety seconds. |
| 2 | rush-1.0-store-v3-02-impostor.png | SPOT THE IMPOSTOR | Does the face at the window match the photo? |
| 3 | rush-1.0-store-v3-03-stamp.png | SWIPE TO STAMP | Clear. Hold. Detain. Every verdict lands with a thud. |
| 4 | rush-1.0-store-v3-04-rushhour.png | RUSH HOUR | Ten right calls in a row and every crosser counts double. |
| 5 | rush-1.0-store-v3-05-regular.png | THE REGULARS KNOW YOU | Treat them fairly and they wave. Some send postcards. |
| 6 | rush-1.0-store-v3-06-daily.png | A NEW DAILY RUSH EVERY DAY | The same papers for every player. Keep the streak. |
| 7 | rush-1.0-store-v3-07-report.png | GRADED BY THE MINISTRY | Beat your best. Then beat your friends. |
| 8 | rush-1.0-store-v3-08-career.png | 60 SHIFTS AT GREYGATE | A career that teaches the job one rule at a time. |

Play rules checked: no rankings, "free" or "best" claims, no other games named, no player quotes. Tablet screenshots can reuse the same files.

Feature graphic: keep `../feature-graphic-1.0-1024x500.png`. Promo video: `rush-1.0-promo-16x9.mp4` (on the PC in `C:\dev\assets\_fetch\claude\videos\rush-1.0\`), uploaded to YouTube first.

To remake: put the raw 1080-wide captures in a folder under the file names in `SHOTS` at the top of the script (forgers.jpg, impostor.jpg, stamp.jpg, rushhour.jpg, regular.jpg, daily.jpg, report.jpg, career.png), then run `python3 tools/make_store_shots_v3.py <raw folder> docs/store/screenshots-1.0-v3` from the repo root.
