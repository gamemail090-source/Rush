# Draws the 23 Play Games achievement icons (13 from 0.5, 10 for 1.0) (512×512 PNG), plus the
# Supporter pack's product icon (docs/store/supporter.png, 1024×1024 RGBA), as Ministry seals:
# a serrated seal in the achievement's colour, a paper centre with an icon,
# and a ribbon with the goal. Play shows them in a circle and greys out
# locked ones itself, so everything stays inside the circle and each colour
# is distinct in brightness as well as hue.
#   python tools/make_achievements.py <out dir>
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "store", "achievements")
MDI_TTF = os.path.join(ROOT, "node_modules", "@react-native-vector-icons", "material-design-icons", "fonts", "MaterialDesignIcons.ttf")
MDI_MAP = os.environ.get("MDI_JSON") or os.path.join(ROOT, "node_modules", "@react-native-vector-icons", "material-design-icons", "glyphmaps", "MaterialDesignIcons.json")
MDI_TTF = os.environ.get("MDI_TTF") or MDI_TTF
BARLOW = os.path.join(ROOT, "assets", "fonts", "BarlowCondensed-Bold.ttf")
PLEX = os.path.join(ROOT, "assets", "fonts", "IBMPlexMono-Bold.ttf")

CASE = (230, 222, 202)
PAPER = (255, 253, 247)
INK = (36, 33, 27)

# key, icon, ribbon text, seal colour
ACH = [
    ("on_duty", "stamper", "ON DUTY", "#2C5F7C"),
    ("rush_25", "timer-outline", "25", "#2A8A86"),
    ("rush_40", "fire", "40", "#D18A14"),
    ("rush_60", "crown", "60", "#8E2A4A"),
    ("by_the_book", "book-check", "NO MISTAKES", "#3B4F8C"),
    ("rush_hour", "lightning-bolt", "10 IN A ROW", "#C2477A"),
    ("paper_pusher", "file-document-multiple", "250", "#8F7A52"),
    ("iron_gate_veteran", "boom-gate", "2,500", "#3D4A52"),
    ("watchlist", "handcuffs", "50", "#B33A2E"),
    ("ranked_silver", "shield-half-full", "SILVER", "#6E7C8A"),
    ("ranked_gold", "shield-star-outline", "GOLD", "#B8860B"),
    ("ranked_obsidian", "shield-crown-outline", "OBSIDIAN", "#5B3F8C"),
    ("regular", "calendar-check", "7 DAYS", "#2E7D4A"),
    # 1.0
    ("week_of_duty", "calendar-star", "7 IN A ROW", "#A8322A"),
    ("caught_wanted", "account-search", "WANTED", "#7A1E14"),
    ("incorruptible", "cash-remove", "25 BRIBES", "#3F7A4A"),
    ("forger_finale", "incognito", "LAST JOB", "#26262B"),
    ("river_ledger", "book-open-page-variant", "8 PAGES", "#2F5D5A"),
    ("ferryman", "ferry", "FERRYMAN", "#1F3B5A"),
    ("senior_inspector", "star-four-points", "60 DAYS", "#C08A2B"),
    ("pen_pal", "email-newsletter", "POSTCARD", "#B07A6A"),
    ("everyones_inspector", "account-group", "8 REGULARS", "#6B4A8C"),
    ("full_book", "book-account", "10 NATIONS", "#4E2F19"),
]

SS = 4
S = 512 * SS


def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def shade(c, f):
    return tuple(max(0, min(255, round(v * f))) for v in c)


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def u(v):
    return v * SS


def circle(d, cx, cy, r, **kw):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], **kw)


def arc_text(img, text, font, cx, cy, r, centre_deg, fill, spacing=1.0):
    """Writes text along a circle, centred at centre_deg (0 = top, clockwise)."""
    widths = [font.getlength(ch) * spacing for ch in text]
    total = sum(widths)
    ang = centre_deg - math.degrees(total / 2 / r)
    for ch, w in zip(text, widths):
        mid = ang + math.degrees(w / 2 / r)
        box = font.getbbox(ch)
        cw, chh = box[2] + 4, box[3] + 4
        tile = Image.new("RGBA", (int(cw * 2), int(chh * 2)), (0, 0, 0, 0))
        ImageDraw.Draw(tile).text((tile.width / 2, tile.height / 2), ch, font=font, fill=fill, anchor="mm")
        tile = tile.rotate(-mid, resample=Image.BICUBIC, expand=True)
        a = math.radians(mid)
        x, y = cx + r * math.sin(a), cy - r * math.cos(a)
        img.alpha_composite(tile, (int(x - tile.width / 2), int(y - tile.height / 2)))
        ang += math.degrees(w / r)


def draw(key, icon, label, colour, glyphs, out, accent=None, size=512, mode="RGB"):
    col = hexc(colour)
    rib = hexc(accent) if accent else col  # ribbon and icon colour
    dark = shade(rib, 0.72)
    img = Image.new("RGBA", (S, S), CASE + (255,))
    d = ImageDraw.Draw(img)
    cx = cy = S / 2

    # soft shadow under the seal
    sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    circle(ImageDraw.Draw(sh), cx, cy + u(6), u(238), fill=(80, 70, 50, 70))
    img.alpha_composite(sh)

    # serrated seal edge
    n, ro, ri = 40, u(238), u(224)
    pts = []
    for i in range(n * 2):
        a = math.pi * i / n
        r = ro if i % 2 == 0 else ri
        pts.append((cx + r * math.sin(a), cy - r * math.cos(a)))
    d.polygon(pts, fill=col)
    circle(d, cx, cy, u(214), outline=shade(col, 1.25), width=u(2))

    # lettering around the ring
    ring_font = ImageFont.truetype(PLEX, u(17))
    arc_text(img, "CHECKPOINT · RUSH", ring_font, cx, cy, u(202), 0, PAPER + (235,), 1.18)
    for side in (-1, 1):
        a = math.radians(side * 62)
        x, y = cx + u(202) * math.sin(a), cy - u(202) * math.cos(a)
        circle(d, x, y, u(4), fill=PAPER)

    # paper centre with a dashed inner ring
    circle(d, cx, cy, u(186), fill=mix(col, PAPER, 0.88))
    circle(d, cx, cy, u(178), fill=PAPER)
    for i in range(72):
        a0 = 2 * math.pi * i / 72
        a1 = a0 + 2 * math.pi / 72 * 0.55
        r = u(166)
        d.line([(cx + r * math.sin(a0), cy - r * math.cos(a0)), (cx + r * math.sin(a1), cy - r * math.cos(a1))], fill=mix(col, PAPER, 0.45), width=u(3))

    # icon
    gfont = ImageFont.truetype(MDI_TTF, u(178))
    d.text((cx, cy - u(28)), chr(glyphs[icon]), font=gfont, fill=rib, anchor="mm")

    # ribbon with folded tails
    ry, rh = cy + u(104), u(66)
    half = u(170)
    tail, fold = u(24), u(12)
    for s in (-1, 1):
        x0 = cx + s * (half - u(10))
        x1 = cx + s * (half + tail)
        d.polygon([(x0, ry - rh / 2 + fold), (x1, ry - rh / 2 + fold), (x1 - s * u(16), ry + fold), (x1, ry + rh / 2 + fold), (x0, ry + rh / 2 + fold)], fill=dark)
        d.polygon([(cx + s * half, ry + rh / 2), (cx + s * (half - u(10)), ry + rh / 2 + fold), (cx + s * (half - u(10)), ry + rh / 2)], fill=shade(rib, 0.5))
    d.rectangle([cx - half, ry - rh / 2, cx + half, ry + rh / 2], fill=rib)
    d.line([(cx - half + u(8), ry - rh / 2 + u(6)), (cx + half - u(8), ry - rh / 2 + u(6))], fill=shade(rib, 1.3), width=u(2))
    d.line([(cx - half + u(8), ry + rh / 2 - u(6)), (cx + half - u(8), ry + rh / 2 - u(6))], fill=shade(rib, 0.8), width=u(2))

    fs = 50
    while True:
        f = ImageFont.truetype(BARLOW, u(fs))
        if f.getlength(label) <= half * 2 - u(40) or fs <= 30:
            break
        fs -= 2
    d.text((cx + u(2), ry + u(3)), label, font=f, fill=shade(rib, 0.55), anchor="mm")
    d.text((cx, ry), label, font=f, fill=PAPER, anchor="mm")

    img.convert(mode).resize((size, size), Image.LANCZOS).save(os.path.join(out, f"{key}.png"), optimize=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    glyphs = json.load(open(MDI_MAP))
    for key, icon, label, colour in ACH:
        draw(key, icon, label, colour, glyphs, OUT)
    # Play Console in-app product icon for the Supporter pack (32-bit PNG, 512-1080 px).
    draw("supporter", "hand-heart", "SUPPORTER", "#2C5F7C", glyphs, os.path.dirname(OUT), accent="#D18A14", size=1024, mode="RGBA")
    print(f"wrote {len(ACH)} icons to {OUT}")


if __name__ == "__main__":
    main()
