"""Synthesises the 1.0 booth and menu sounds for Checkpoint: Rush (original, no samples).

  boots.wav    two guards' boots stepping in (DETAIN)
  sting.wav    a brass stab with a snare hit: the WANTED face, the Forger or the Ferryman caught
  foghorn.wav  a low horn across the river (the Ferryman's night, Second Month day 60)
  pin.wav      a drawing pin pushed into the noticeboard (home buttons)
  typekey.wav  one typewriter key (menus)
  siren.wav    a short rising siren (Rush Hour starts)

Run: python3 tools/sfx/make_booth_sfx.py  (needs numpy). Writes assets/sfx/.
"""
import os
import wave

import numpy as np

SR = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "sfx")
rng = np.random.default_rng(11)


def t_of(sec):
    return np.arange(int(sec * SR)) / SR


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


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


def thud(dur, f0, decay, noise=0.6):
    t = t_of(dur)
    body = np.sin(2 * np.pi * f0 * t * (1 - 0.3 * t)) * np.exp(-t / decay)
    grit = lowpass(rng.standard_normal(len(t)), 1800) * np.exp(-t / (decay * 0.4)) * noise
    return body + grit


def place(total, parts):
    out = np.zeros(int(total * SR))
    for start, x, gain in parts:
        i = int(start * SR)
        n = min(len(x), len(out) - i)
        out[i : i + n] += x[:n] * gain
    return out


# guards' boots: heel, then sole, twice, slightly out of step
step = lambda f: thud(0.18, f, 0.05, 0.9)
boots = place(0.75, [(0.0, step(95), 1.0), (0.05, step(140), 0.5), (0.2, step(88), 0.9), (0.25, step(130), 0.45),
                     (0.42, step(100), 0.8), (0.47, step(145), 0.4)])
write("boots.wav", norm(boots, 0.8))

# sting: brass-like stab (detuned saw stack through a lowpass) with a snare crack
t = t_of(0.9)
saw = lambda f: 2 * ((t * f) % 1.0) - 1
chord = sum(saw(f) + saw(f * 1.004) for f in (196.0, 246.9, 293.7, 392.0))
brass = lowpass(chord, 2200) * np.minimum(1, t / 0.015) * np.exp(-t / 0.35)
snare = lowpass(rng.standard_normal(len(t)), 5000) * np.exp(-t / 0.06)
write("sting.wav", norm(brass + 0.9 * snare, 0.85))

# fog horn: low, slightly beating tones with a slow swell, far away
t = t_of(2.2)
horn = (np.sin(2 * np.pi * 82 * t) + 0.7 * np.sin(2 * np.pi * 82.6 * 2 * t) + 0.4 * np.sin(2 * np.pi * 164.8 * t)) \
    * np.minimum(1, t / 0.35) * np.minimum(1, (2.2 - t) / 0.8)
horn = lowpass(horn, 600) + 0.02 * lowpass(rng.standard_normal(len(t)), 300)
write("foghorn.wav", norm(horn, 0.75))

# drawing pin: a small tick and a cork-soft thud
t = t_of(0.12)
tick = rng.standard_normal(len(t)) * np.exp(-t / 0.004)
cork = np.sin(2 * np.pi * 420 * t) * np.exp(-t / 0.02)
write("pin.wav", norm(lowpass(tick, 6000) * 0.6 + cork, 0.6))

# typewriter key: a sharp clack with a little metal ring
t = t_of(0.14)
clack = lowpass(rng.standard_normal(len(t)), 7000) * np.exp(-t / 0.008)
ring = np.sin(2 * np.pi * 2300 * t) * np.exp(-t / 0.03) * 0.25
write("typekey.wav", norm(clack + ring, 0.6))

# siren: one short rise and fall, like a booth alarm light starting up
t = t_of(0.8)
f = 600 + 500 * np.sin(np.pi * t / 0.8)
siren = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.05) * np.minimum(1, (0.8 - t) / 0.2)
write("siren.wav", norm(lowpass(siren, 3000), 0.55))
