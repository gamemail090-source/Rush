"""Synthesises the stamp sounds for Checkpoint: Rush (original, no samples).

  slam.wav       a rubber stamp hitting paper on a wooden desk (every verdict)
  slam_gold.wav  the same with a bright ring on top (rush hour)
  slide.wav      papers swept off to the right, through the gate (CLEAR)
  shove.wav      papers pushed back across the counter (HOLD)
  clank.wav      papers dropped into the steel detention slot (DETAIN)
  buzz.wav       a dull reject buzz (wrong call)

Run: python3 tools/sfx/make_stamp_sfx.py  (needs numpy). Writes assets/sfx/.
"""
import os
import wave

import numpy as np

SR = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "sfx")
rng = np.random.default_rng(11)


def t_of(n):
    return np.arange(n) / SR


def biquad(x, kind, fc, q=0.707):
    """RBJ biquad filter (low-pass, high-pass or band-pass), applied once."""
    w0 = 2 * np.pi * fc / SR
    alpha = np.sin(w0) / (2 * q)
    c = np.cos(w0)
    if kind == "lp":
        b = [(1 - c) / 2, 1 - c, (1 - c) / 2]
    elif kind == "hp":
        b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]
    else:  # band-pass, 0 dB peak
        b = [alpha, 0.0, -alpha]
    a = [1 + alpha, -2 * c, 1 - alpha]
    b = [v / a[0] for v in b]
    a1, a2 = a[1] / a[0], a[2] / a[0]
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i, v in enumerate(x):
        yi = b[0] * v + b[1] * x1 + b[2] * x2 - a1 * y1 - a2 * y2
        y[i] = yi
        x2, x1 = x1, v
        y2, y1 = y1, yi
    return y


def lowpass(x, fc):
    return biquad(biquad(x, "lp", fc), "lp", fc)


def bandpass(x, lo, hi):
    return biquad(biquad(biquad(x, "hp", lo), "hp", lo), "lp", hi)


def decay(n, tau):
    return np.exp(-t_of(n) / tau)


def fade(x, ms_in=1.0, ms_out=12.0):
    a = max(1, int(ms_in / 1000 * SR))
    r = max(1, int(ms_out / 1000 * SR))
    x = x.copy()
    x[:a] *= np.linspace(0, 1, a)
    x[-r:] *= np.linspace(1, 0, r)
    return x


def norm(x, peak):
    x = x - np.mean(x)
    m = np.max(np.abs(x)) or 1.0
    return x / m * peak


def write(name, x):
    x = fade(x)
    data = (np.clip(x, -1, 1) * 32767).astype("<i2").tobytes()
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data)
    print(name, f"{len(x) / SR:.2f}s")


def thunk(n):
    """The body of the stamp: a low knock that drops in pitch, a wood click and a puff of paper."""
    t = t_of(n)
    f = 52 + 90 * np.exp(-t / 0.014)  # fast pitch drop: weight landing
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(n, 0.06)
    knock = np.sin(2 * np.pi * 170 * t) * decay(n, 0.02) * 0.5  # the desk
    click = bandpass(rng.standard_normal(n), 1500, 4500) * decay(n, 0.0025) * 0.9  # rubber on paper
    puff = bandpass(rng.standard_normal(n), 200, 900) * decay(n, 0.02) * 0.35
    return body * 1.2 + knock + click + puff


def slam():
    n = int(0.24 * SR)
    return norm(thunk(n), 0.95)


def slam_gold():
    n = int(0.42 * SR)
    t = t_of(n)
    ring = sum(np.sin(2 * np.pi * f * t) * g * decay(n, tau) for f, g, tau in [(1568, 0.22, 0.16), (2349, 0.14, 0.11), (3136, 0.08, 0.07)])
    return norm(thunk(n) + ring, 0.95)


def slide():
    n = int(0.22 * SR)
    t = t_of(n)
    shape = np.sin(np.pi * np.clip(t / 0.2, 0, 1)) ** 1.5
    swish = bandpass(rng.standard_normal(n), 1200, 4800) * shape
    return norm(swish, 0.5)


def shove():
    n = int(0.2 * SR)
    t = t_of(n)
    shape = np.sin(np.pi * np.clip(t / 0.18, 0, 1)) ** 0.8
    grain = bandpass(rng.standard_normal(n), 220, 1400) * shape
    # a slightly rough scrape: amplitude flutter
    grain *= 0.75 + 0.25 * np.sin(2 * np.pi * 38 * t)
    return norm(grain, 0.5)


def clank():
    n = int(0.42 * SR)
    t = t_of(n)
    partials = [(412, 0.5, 0.16), (1093, 0.32, 0.12), (1771, 0.22, 0.09), (2914, 0.12, 0.05), (4210, 0.06, 0.03)]
    metal = sum(np.sin(2 * np.pi * f * t + i) * g * decay(n, tau) for i, (f, g, tau) in enumerate(partials))
    hit = bandpass(rng.standard_normal(n), 2000, 6500) * decay(n, 0.003) * 0.8
    thud = np.sin(2 * np.pi * 80 * t) * decay(n, 0.05) * 0.6
    # a second, smaller bounce of the slot flap
    d = int(0.085 * SR)
    bounce = np.zeros(n)
    bounce[d:] = metal[: n - d] * 0.35
    return norm(metal + hit + thud + bounce, 0.85)


def buzz():
    n = int(0.3 * SR)
    t = t_of(n)
    saw = 2 * ((t * 98) % 1.0) - 1
    tone = lowpass(saw, 700) * (0.8 + 0.2 * np.sin(2 * np.pi * 24 * t))
    shape = np.minimum(1, t / 0.01) * decay(n, 0.16)
    return norm(tone * shape, 0.7)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    write("slam.wav", slam())
    write("slam_gold.wav", slam_gold())
    write("slide.wav", slide())
    write("shove.wav", shove())
    write("clank.wav", clank())
    write("buzz.wav", buzz())
