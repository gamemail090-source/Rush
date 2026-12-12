# Draws the original Checkpoint: Rush icon set (since replaced by tools/icon/):
# beige passport card with a stopwatch, and the five Ministry stripes slanted for speed.
import sys
from PIL import Image, ImageDraw
OUT = sys.argv[1]
BEIGE = (214, 204, 160, 255)
STRIPES = [(255, 59, 47), (255, 122, 0), (232, 180, 0), (34, 176, 69), (33, 150, 224)]
SS = 4  # supersample

def art(size, scale, bg):
    S = size * SS
    im = Image.new("RGBA", (S, S), bg)
    d = ImageDraw.Draw(im)
    u = S / 512 * scale          # 512-unit design grid
    cx = S / 2
    oy = S / 2 - 256 * u          # top of the design box
    def X(v): return cx + (v - 256) * u
    def Y(v): return oy + v * u
    # passport card
    w = 13 * u
    d.rectangle([X(168), Y(82), X(344), Y(300)], outline=BEIGE, width=int(w))
    # stopwatch
    r = 52 * u; scx, scy = X(256), Y(178)
    d.ellipse([scx - r, scy - r, scx + r, scy + r], outline=BEIGE, width=int(10 * u))
    d.rectangle([X(246), Y(110), X(266), Y(122)], fill=BEIGE)          # crown
    d.rectangle([X(236), Y(102), X(276), Y(112)], fill=BEIGE)
    d.line([scx, scy, scx, scy - 38 * u], fill=BEIGE, width=int(9 * u))  # hand to 12
    d.line([scx, scy, scx + 26 * u, scy + 14 * u], fill=BEIGE, width=int(9 * u))
    d.ellipse([scx - 8 * u, scy - 8 * u, scx + 8 * u, scy + 8 * u], fill=BEIGE)
    # name lines
    d.rectangle([X(206), Y(250), X(306), Y(260)], fill=BEIGE)
    d.rectangle([X(224), Y(272), X(288), Y(281)], fill=BEIGE)
    # stripes, slanted
    for i, c in enumerate(STRIPES):
        y0 = 322 + i * 26
        sh = (i - 2) * 9
        d.polygon([(X(146 + sh + 6), Y(y0)), (X(366 + sh + 6), Y(y0)), (X(366 + sh - 6), Y(y0 + 17)), (X(146 + sh - 6), Y(y0 + 17))], fill=c + (255,))
    return im.resize((size, size), Image.LANCZOS)

art(1024, 1.0, (0, 0, 0, 255)).save(f"{OUT}/icon.png")
art(1024, 0.62, (0, 0, 0, 0)).save(f"{OUT}/adaptive-icon.png")   # inside the 66% safe circle
art(512, 1.0, (0, 0, 0, 255)).save(f"{OUT}/favicon.png")
art(512, 1.0, (0, 0, 0, 255)).save(f"{OUT}/play-icon-512.png")
art(600, 1.0, (0, 0, 0, 0)).save(f"{OUT}/splash-image.png")
