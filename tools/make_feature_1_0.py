"""Rush 1.0 Play feature graphic (1024x500): a Ministry poster with the booth
window beside it. Uses a raw 390x844 @2x booth capture from the web build.
Usage: python3 tools/make_feature_1_0.py <booth.png> <out.png>"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1024, 500
WALL = (36, 50, 45); RED = (181, 48, 42); CREAM = (239, 227, 196); INK = (30, 26, 22); BRASS = (184, 145, 58)
F = lambda n, s: ImageFont.truetype(f"assets/fonts/{n}", s)

src, out = sys.argv[1], sys.argv[2]
img = Image.new("RGB", (W, H), WALL)
d = ImageDraw.Draw(img)
# the poster (left)
px0, py0, px1, py1 = 40, 40, 500, 460
sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).rectangle([px0 + 8, py0 + 10, px1 + 8, py1 + 12], fill=160)
img.paste((12, 16, 14), mask=sh.filter(ImageFilter.GaussianBlur(12)))
d = ImageDraw.Draw(img)
d.rectangle([px0, py0, px1, py1], fill=CREAM)
d.rectangle([px0, py0, px1, py0 + 44], fill=RED)
d.text(((px0 + px1) / 2, py0 + 22), "MINISTRY OF ADMISSION · KESTRIAN BORDER", font=F("Oswald-SemiBold.ttf", 20), fill=CREAM, anchor="mm")
for cx in (px0 + 16, px1 - 16):
    d.ellipse([cx - 7, py0 + 8 - 7, cx + 7, py0 + 8 + 7], fill=BRASS, outline=(126, 98, 35))
ts = 92
while d.textlength("CHECKPOINT", font=F("Oswald-Bold.ttf", ts)) > (px1 - px0) - 50:
    ts -= 2
d.text(((px0 + px1) / 2, py0 + 150), "CHECKPOINT", font=F("Oswald-Bold.ttf", ts), fill=INK, anchor="mm")
bw = 230; bx = (px0 + px1) / 2 - bw / 2
d.rectangle([bx, py0 + 212, bx + bw, py0 + 282], fill=RED)
d.text(((px0 + px1) / 2, py0 + 246), "R U S H", font=F("Oswald-Bold.ttf", 52), fill=CREAM, anchor="mm")
d.text(((px0 + px1) / 2, py0 + 330), "EVERY PAPER CHECKED.", font=F("CourierPrime-Bold.ttf", 26), fill=INK, anchor="mm")
d.text(((px0 + px1) / 2, py0 + 364), "EVERY GATE KEPT.", font=F("CourierPrime-Bold.ttf", 26), fill=INK, anchor="mm")
# the booth window (right): crop the window band from the capture
shot = Image.open(src).convert("RGB")
win = shot.crop((40, 255, 740, 530))  # the booth window in a 780-wide @2x Rush capture
ww = 440; wh = int(win.height * ww / win.width)
win = win.resize((ww, wh), Image.LANCZOS)
wx, wy = 548, (H - wh) // 2
d.rounded_rectangle([wx - 14, wy - 14, wx + ww + 14, wy + wh + 14], 14, fill=(78, 47, 25), outline=BRASS, width=4)
img.paste(win, (wx, wy))
img.save(out)
print("made", out, img.size)
