"""Synthesises the crosser sounds for Checkpoint: Rush (original, no samples).

  paper.wav    papers slid across the desk (new crosser)
  murmur.wav   a relieved "mm-hm" (CLEAR)
  grumble.wav  an annoyed mutter (HOLD)
  gasp.wav     a sharp breath in (DETAIN)
  alarm.wav    a short two-tone klaxon (WANTED / bribe / The Forger caught)

Run: python3 tools/sfx/make_crowd_sfx.py  (needs numpy). Writes assets/sfx/.
"""
import os
import wave

import numpy as np

SR = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "sfx")
rng = np.random.default_rng(7)


def resonator(x, f, bw):
    """Two-pole resonant band-pass (a formant)."""
    r = np.exp(-np.pi * bw / SR)
    a1 = -2 * r * np.cos(2 * np.pi * f / SR)
    a2 = r * r
    g = 1 - r
    y = np.zeros_like(x)
    y1 = y2 = 0.0
    for i, v in enumerate(x):
        yi = g * v - a1 * y1 - a2 * y2
        y[i] = yi
        y2, y1 = y1, yi
    return y


def voice(pitch, formants, breath=0.05):
    """A voiced sound: glottal pulses at a (changing) pitch through formants."""
    n = len(pitch)
    phase = np.cumsum(pitch / SR)
    jitter = 1 + 0.01 * rng.standard_normal(n)
    src = (phase * jitter) % 1.0
    pulses = (src < 0.08).astype(float) - 0.08  # narrow pulses, roughly glottal
    src = pulses + breath * rng.standard_normal(n)
    out = sum(resonator(src, f, bw) * gain for f, bw, gain in formants)
    return out


def env(n, attack, release, shape=None):
    e = np.ones(n)
    a = max(1, int(attack * SR))
    r = max(1, int(release * SR))
    e[:a] = np.linspace(0, 1, a)
    e[-r:] *= np.linspace(1, 0, r)
    if shape is not None:
        e *= shape
    return e


def norm(x, peak):
    x = x - np.mean(x)
    m = np.max(np.abs(x)) or 1
    return x / m * peak


def write(name, x):
    x = np.clip(x, -1, 1)
    data = (x * 32767).astype("<i2").tobytes()
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data)
    print(name, f"{len(x) / SR:.2f}s")


def syllables(n, spans):
    """Amplitude shape made of syllables: (start, end) in seconds."""
    s = np.zeros(n)
    t = np.arange(n) / SR
    for a, b in spans:
        m = (t >= a) & (t <= b)
        u = (t[m] - a) / (b - a)
        s[m] = np.maximum(s[m], np.sin(np.pi * u) ** 0.7)
    return s


# --- paper: two soft noise sweeps, high-passed, like a sheet slid over a desk
def paper():
    n = int(0.28 * SR)
    noise = rng.standard_normal(n)
    hp = noise - np.convolve(noise, np.ones(6) / 6, mode="same")  # crude high-pass
    shape = syllables(n, [(0.0, 0.12), (0.1, 0.27)])
    x = resonator(hp, 3200, 2600) * 0.6 + resonator(hp, 6000, 3000) * 0.4
    return norm(x * shape, 0.32)


# --- murmur: "mm-HM", nasal, the second syllable higher
def murmur():
    n = int(0.46 * SR)
    t = np.arange(n) / SR
    pitch = np.where(t < 0.2, 130 + 10 * t / 0.2, 150 + 25 * np.sin(np.pi * np.clip((t - 0.22) / 0.24, 0, 1)))
    x = voice(pitch, [(250, 90, 1.0), (1000, 200, 0.12), (2300, 300, 0.05)], breath=0.02)
    shape = syllables(n, [(0.0, 0.18), (0.21, 0.45)])
    return norm(x * shape * env(n, 0.01, 0.05), 0.42)


# --- grumble: three low muttered syllables, pitch falling
def grumble():
    n = int(0.62 * SR)
    t = np.arange(n) / SR
    pitch = 118 - 35 * t / 0.62
    x = voice(pitch, [(560, 120, 1.0), (1150, 160, 0.5), (2450, 250, 0.15)], breath=0.06)
    shape = syllables(n, [(0.0, 0.17), (0.17, 0.36), (0.38, 0.6)])
    return norm(x * shape * env(n, 0.01, 0.08), 0.45)


# --- gasp: a breathy "hah" drawn in, rising, cut off
def gasp():
    n = int(0.34 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    x = resonator(noise, 800, 300) * 0.8 + resonator(noise, 1300, 350) * 0.6 + resonator(noise, 2600, 500) * 0.3
    rise = np.clip(t / 0.26, 0, 1) ** 1.6
    cut = np.where(t > 0.27, np.clip(1 - (t - 0.27) / 0.05, 0, 1), 1)
    return norm(x * rise * cut, 0.5)


# --- alarm: two short klaxon tones, twice
def alarm():
    n = int(0.62 * SR)
    t = np.arange(n) / SR
    f = np.where((t % 0.31) < 0.15, 740.0, 554.0)
    ph = np.cumsum(f / SR)
    sq = np.sign(np.sin(2 * np.pi * ph)) * 0.6 + np.sin(2 * np.pi * ph * 2) * 0.3
    soft = resonator(sq, 1400, 1800) + 0.3 * sq
    gate = (t % 0.31) < 0.28
    return norm(soft * gate * env(n, 0.005, 0.04), 0.28)


if __name__ == "__main__":
    write("paper.wav", paper())
    write("murmur.wav", murmur())
    write("grumble.wav", grumble())
    write("gasp.wav", gasp())
    write("alarm.wav", alarm())
