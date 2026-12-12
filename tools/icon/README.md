# Rush icon ("The Terminal", 2026-10-28)
Beige old-PC with an amber "R" and cursor, speed lines, Ministry stripes badge.
`art.py` holds the SVG; `render.js` renders it with the preinstalled Playwright
(IBM Plex Mono Bold from assets/fonts). Outputs:
- assets/images/icon.png (1024), favicon.png (512)
- assets/images/adaptive-icon.png (1024, opaque beige, art at 62% for the mask)
- assets/images/splash-image.png (600, transparent)
- docs/store/play-icon-512.png (Play Console, full square)
Run from this folder, e.g.:
node render.js '[{"out":"icon.png","size":1024,"scale":0.96,"bg":true}]'

## Title art and small logo (2026-10-29)
- `desk.svg` → `assets/images/title-art.png` (900×450, transparent): the Terminal,
  two passports, a CLEARED stamp and the Ministry stripes. Used on the boot screen.
- `logo.svg` → `assets/images/logo-terminal.png` (256, transparent). Used in the
  home screen header.
- Rendered with `shot.js` (needs `art.py`'s output; see the file).

## Feature graphic (2026-11-21)
- `tools/icon/feature.html`, rendered with `node tools/icon/feature.js`. Two passports (a Grelnik one CLEARED, a Korvenian forgery DETAINED), the Rush Hour clock and the title.
