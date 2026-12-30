"""Rush 1.0 store screenshots, v3 (2026-12-29): a bigger caption and a close
crop of the real game screen that runs off the bottom edge, with optional
magnifier circles on the detail that matters. Sources are 1080-wide raw
captures of the web build (frames from the footage recorder, or screenshots
at device scale 2.77).
Usage: python3 tools/make_store_shots_v3.py <raw_dir> <out_dir>"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1920
WALL = (30, 42, 38)
RED = (181, 48, 42)
CREAM = (239, 227, 196)
BRASS = (184, 145, 58)
INK = (30, 26, 22)
BAND = 430
SCR_W = 960

# key: (source file, crop top in source px, title, line, loupes)
# loupe = (source x, source y, source radius, out x, out y, out radius, label)
SHOTS = [
    ("01-forgers", "forgers.jpg", 0, "CATCH THE FORGERS", "Check the papers. Stamp or stop. Ninety seconds.", []),
    ("02-impostor", "impostor.jpg", 0, "SPOT THE IMPOSTOR", "Does the face at the window match the photo?",
        [(540, 520, 110, 830, 1110, 180, "AT THE WINDOW"), (165, 1085, 85, 250, 1540, 190, "ON THE PASSPORT")]),
    ("03-stamp", "stamp.jpg", 673, "SWIPE TO STAMP", "Clear. Hold. Detain. Every verdict lands with a thud.", []),
    ("04-rushhour", "rushhour.jpg", 0, "RUSH HOUR", "Ten right calls in a row and every crosser counts double.", []),
    ("05-regular", "regular.jpg", 0, "THE REGULARS KNOW YOU", "Treat them fairly and they wave. Some send postcards.",
        [(560, 500, 130, 800, 1420, 200, "")]),
    ("06-daily", "daily.jpg", 0, "A NEW DAILY RUSH EVERY DAY", "The same papers for every player. Keep the streak.", []),
    ("07-report", "report.jpg", 0, "GRADED BY THE MINISTRY", "Beat your best. Then beat your friends.", []),
    ("08-career", "career.png", 0, "60 SHIFTS AT GREYGATE", "A career that teaches the job one rule at a time.", []),
]

def font(name, size):
    return ImageFont.truetype(f"assets/fonts/{name}", size)

def wrap(d, text, f, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur)
    return lines

def loupe(img, src, sx, sy, sr, ox, oy, orad, label, scale, x0, y0, top):
    crop = src.crop((sx - sr, sy - sr, sx + sr, sy + sr)).resize((orad * 2, orad * 2), Image.LANCZOS)
    m = Image.new("L", crop.size, 0); ImageDraw.Draw(m).ellipse([0, 0, orad * 2 - 1, orad * 2 - 1], fill=255)
    d = ImageDraw.Draw(img)
    # where the detail sits on the screen crop
    tx, ty = x0 + sx * scale, y0 + (sy - top) * scale
    d.ellipse([tx - sr * scale, ty - sr * scale, tx + sr * scale, ty + sr * scale], outline=CREAM, width=5)
    sh = Image.new("L", (W, H), 0)
    ImageDraw.Draw(sh).ellipse([ox - orad + 8, oy - orad + 14, ox + orad + 8, oy + orad + 14], fill=180)
    img.paste((8, 10, 9), mask=sh.filter(ImageFilter.GaussianBlur(14)))
    d = ImageDraw.Draw(img)
    img.paste(crop, (ox - orad, oy - orad), m)
    d.ellipse([ox - orad, oy - orad, ox + orad, oy + orad], outline=CREAM, width=10)
    d.ellipse([ox - orad - 5, oy - orad - 5, ox + orad + 5, oy + orad + 5], outline=INK, width=4)
    if label:
        f = font("CourierPrime-Bold.ttf", 34)
        tw = d.textlength(label, font=f)
        ly = oy + orad + 18
        d.rectangle([ox - tw / 2 - 14, ly, ox + tw / 2 + 14, ly + 50], fill=RED)
        d.text((ox, ly + 25), label, font=f, fill=CREAM, anchor="mm")

def make(raw, out, key, file, top, title, line, loupes):
    img = Image.new("RGB", (W, H), WALL)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, BAND], fill=RED)
    d.rectangle([0, BAND, W, BAND + 10], fill=BRASS)
    tag = "MINISTRY OF ADMISSION \u00b7 GREYGATE"
    ft = font("CourierPrime-Bold.ttf", 30)
    d.text((W / 2, 62), tag, font=ft, fill=(240, 200, 170), anchor="mm")
    size = 128
    fT = font("Oswald-Bold.ttf", size)
    while d.textlength(title, font=fT) > W - 90:
        size -= 4; fT = font("Oswald-Bold.ttf", size)
    d.text((W / 2, 185), title, font=fT, fill=CREAM, anchor="mm")
    fl = font("CourierPrime-Bold.ttf", 42)
    for i, l in enumerate(wrap(d, line, fl, W - 120)):
        d.text((W / 2, 318 + i * 52), l, font=fl, fill=CREAM, anchor="mm")
    src = Image.open(f"{raw}/{file}").convert("RGB")
    if src.width != 1080:
        src = src.resize((1080, int(src.height * 1080 / src.width)), Image.LANCZOS)
    scale = SCR_W / src.width
    y0 = BAND + 70
    avail = H - y0
    crop = src.crop((0, top, src.width, min(src.height, top + int(avail / scale) + 2)))
    shot = crop.resize((SCR_W, int(crop.height * scale)), Image.LANCZOS)
    x0 = (W - SCR_W) // 2
    sh = Image.new("L", (W, H), 0)
    ImageDraw.Draw(sh).rounded_rectangle([x0 - 4, y0 + 10, x0 + SCR_W + 16, H + 40], 30, fill=170)
    img.paste((8, 10, 9), mask=sh.filter(ImageFilter.GaussianBlur(18)))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([x0 - 16, y0 - 16, x0 + SCR_W + 16, H + 60], 30, fill=INK, outline=BRASS, width=5)
    img.paste(shot, (x0, y0))
    for lp in loupes:
        loupe(img, src, *lp, scale, x0, y0, top)
    img.save(f"{out}/rush-1.0-store-v3-{key}.png")

if __name__ == "__main__":
    import os
    raw, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    for s in SHOTS:
        make(raw, out, *s)
        print("made", s[0])
