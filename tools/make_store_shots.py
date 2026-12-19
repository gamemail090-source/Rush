"""Rush 1.0 store screenshots: a poster caption band over a real game screen
on the guardroom wall. Raw screens come from the web build (390x844 @2x).
Usage: python3 tools/make_store_shots.py <raw_dir> <out_dir>"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1920
WALL = (36, 50, 45)
RED = (181, 48, 42)
CREAM = (239, 227, 196)
BRASS = (184, 145, 58)
SHOTS = [
    ("booth", "THE BOOTH COMES ALIVE", "Every crosser breathes, fidgets and holds up their papers."),
    ("forgery", "SPOT THE FORGERY", "Wrong flag on the cover? Detain."),
    ("home", "A NEW DAILY RUSH EVERY DAY", "The same papers for everyone. Keep your streak."),
    ("career", "TWO MONTHS AT GREYGATE", "60 shifts that teach the job, one rule at a time."),
    ("share", "SHARE YOUR RUN", "Send the report. Ask if they can beat it."),
    ("locker", "MAKE THE BOOTH YOURS", "Banners, stamps, frames and titles to unlock."),
    ("comm", "EARN YOUR COMMENDATIONS", "Every one unlocks something new."),
]

def font(name, size):
    return ImageFont.truetype(f"assets/fonts/{name}", size)

def wrap(draw, text, f, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=f) <= width: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur)
    return lines

def make(raw, out, key, title, line):
    img = Image.new("RGB", (W, H), WALL)
    d = ImageDraw.Draw(img)
    band_h = 330
    d.rectangle([0, 0, W, band_h], fill=RED)
    d.rectangle([0, band_h, W, band_h + 8], fill=BRASS)
    ft, fl = font("Oswald-Bold.ttf", 96), font("CourierPrime-Bold.ttf", 38)
    size = 96
    while d.textlength(title, font=ft) > W - 100:
        size -= 4; ft = font("Oswald-Bold.ttf", size)
    d.text((W / 2, 120), title, font=ft, fill=CREAM, anchor="mm")
    for i, l in enumerate(wrap(d, line, fl, W - 140)):
        d.text((W / 2, 225 + i * 48), l, font=fl, fill=CREAM, anchor="mm")
    shot = Image.open(f"{raw}/{key}.png").convert("RGB")
    top = band_h + 60
    avail = H - top - 50
    sc = avail / shot.height
    sw, sh = int(shot.width * sc), int(shot.height * sc)
    shot = shot.resize((sw, sh), Image.LANCZOS)
    x = (W - sw) // 2
    shadow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle([x - 6, top + 6, x + sw + 18, top + sh + 22], 24, fill=170)
    shadow = shadow.filter(ImageFilter.GaussianBlur(16))
    img.paste((10, 14, 12), mask=shadow)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([x - 12, top - 12, x + sw + 12, top + sh + 12], 22, fill=(30, 26, 22), outline=BRASS, width=4)
    img.paste(shot, (x, top))
    img.save(out)

if __name__ == "__main__":
    raw, outdir = sys.argv[1], sys.argv[2]
    for i, (key, title, line) in enumerate(SHOTS, 1):
        make(raw, f"{outdir}/rush-1.0-store-{i:02d}-{key}.png", key, title, line)
        print("made", i, key)
