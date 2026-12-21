"""Rush 1.0 Play promotional-content card (1920x1080, 16:9): the booth
window at night with a short Ministry notice. Play asks for little text on
these, so it carries the headline only.
Usage: python3 tools/make_promo_1_0.py <booth.png> <out.png> [headline]"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1920, 1080
WALL = (36, 50, 45); RED = (181, 48, 42); CREAM = (239, 227, 196); INK = (30, 26, 22); BRASS = (184, 145, 58)
F = lambda n, s: ImageFont.truetype(f"assets/fonts/{n}", s)
src, out = sys.argv[1], sys.argv[2]
headline = sys.argv[3] if len(sys.argv) > 3 else "GREYGATE REOPENS"

img = Image.new("RGB", (W, H), WALL)
shot = Image.open(src).convert("RGB")
s = shot.width / 780  # crop is in 2x-capture units; scale for 4x captures
win = shot.crop(tuple(int(v * s) for v in (40, 255, 740, 530)))
ww = 1500; wh = int(win.height * ww / win.width)
win = win.resize((ww, wh), Image.LANCZOS)
wx, wy = (W - ww) // 2, 300
sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).rounded_rectangle([wx - 10, wy, wx + ww + 30, wy + wh + 40], 30, fill=170)
img.paste((12, 16, 14), mask=sh.filter(ImageFilter.GaussianBlur(20)))
d = ImageDraw.Draw(img)
d.rounded_rectangle([wx - 26, wy - 26, wx + ww + 26, wy + wh + 26], 26, fill=(78, 47, 25), outline=BRASS, width=6)
img.paste(win, (wx, wy))
# the notice pinned above the window
nw, nh = 1000, 190
nx, ny = (W - nw) // 2, 70
d.rectangle([nx + 10, ny + 12, nx + nw + 10, ny + nh + 12], fill=(16, 20, 18))
d.rectangle([nx, ny, nx + nw, ny + nh], fill=CREAM)
d.rectangle([nx, ny, nx + nw, ny + 46], fill=RED)
d.text((W / 2, ny + 23), "MINISTRY OF ADMISSION · NOTICE", font=F("Oswald-SemiBold.ttf", 26), fill=CREAM, anchor="mm")
fs = 104
while d.textlength(headline, font=F("Oswald-Bold.ttf", fs)) > nw - 80: fs -= 4
d.text((W / 2, ny + 46 + (nh - 46) / 2), headline, font=F("Oswald-Bold.ttf", fs), fill=INK, anchor="mm")
for cx in (nx + 22, nx + nw - 22):
    d.ellipse([cx - 10, ny + 12 - 10, cx + 10, ny + 12 + 10], fill=BRASS, outline=(126, 98, 35))
img.save(out)
print("made", out)
