# Саундтрек к promo/explainer.html: бит 128 BPM, бас, пэд, свуши на склейках и удары на акцентах.
# Всё синтезируется кодом, без чужих сэмплов. Запуск: python3 promo/music.py <выход.wav>
import sys
import wave

import numpy as np

SR = 44100
BEAT = 60 / 128
DUR = 71.25
N = int(SR * (DUR + 0.5))
rng = np.random.default_rng(7)
L = np.zeros(N)
R = np.zeros(N)
t_all = np.arange(N) / SR


def add(t0, sig, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N:
        return
    j = min(N, i + len(sig))
    s = sig[: j - i] * gain
    L[i:j] += s * (1 - max(0, pan))
    R[i:j] += s * (1 + min(0, pan))


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t * d)


def kick():
    n = int(SR * 0.42)
    t = np.arange(n) / SR
    f = 48 + 110 * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7.5) + 0.35 * np.sin(ph * 2) * np.exp(-t * 30)


def hp(x):
    return np.concatenate([[0], np.diff(x)])


def clap():
    n = int(SR * 0.3)
    x = hp(rng.standard_normal(n))
    e = np.zeros(n)
    for k, o in enumerate([0, 0.011, 0.022]):
        i = int(o * SR)
        e[i:] += env(n - i, 0.001, 38 if k < 2 else 16)
    return x * e * 0.5


def hat():
    n = int(SR * 0.07)
    return hp(hp(rng.standard_normal(n))) * env(n, 0.0005, 70) * 0.25


def tone(freq, dur, harm=(1, 0.5, 0.25), a=0.005, d=4.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    s = sum(w * np.sin(2 * np.pi * freq * (k + 1) * t) for k, w in enumerate(harm))
    return s * env(n, a, d)


def boom():
    n = int(SR * 1.6)
    t = np.arange(n) / SR
    f = 38 + 70 * np.exp(-t * 6)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.4)
    noise = rng.standard_normal(n) * np.exp(-t * 14) * 0.5
    return s + noise


def whoosh(dur=0.55):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    k = np.linspace(40, 4, n).astype(int)
    c = np.cumsum(np.insert(x, 0, 0))
    idx = np.arange(n)
    lo = np.maximum(0, idx - k)
    y = (c[idx + 1] - c[lo]) / np.maximum(1, idx + 1 - lo)
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return y * shape * 3.2


def riser(dur):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 180 + 1400 * (t / dur) ** 2
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 + hp(rng.standard_normal(n)) * 0.18
    return s * (t / dur) ** 2


def bell(freq):
    return tone(freq, 1.2, harm=(1, 0.0, 0.0, 0.35, 0.0, 0.18), a=0.002, d=3.2)


# --- ритм-секция ---
start, stop = 2, int(70.3 / BEAT)
kick_s, clap_s, hat_s = kick(), clap(), hat()
kicks = []
for b in range(start, stop):
    tb = b * BEAT
    if 52.03 <= tb < 52.97:
        continue
    add(tb, kick_s, 0.95)
    kicks.append(tb)
    if b % 2 == 1:
        add(tb, clap_s, 0.55)
    add(tb + BEAT / 2, hat_s, 0.6, pan=0.35 if b % 2 else -0.35)

# --- бас и пэд: Am F C G по такту ---
bass_roots = [55.0, 43.65, 65.41, 49.0]
chords = [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [261.63, 329.63, 392.0], [196.0, 246.94, 293.66]]
music = np.zeros(N)
pad_l = np.zeros(N)
pad_r = np.zeros(N)
bar = 4 * BEAT
nbars = int(70.3 / bar) + 1
for k in range(nbars):
    t0 = k * bar
    if t0 < 0.9:
        continue
    root = bass_roots[k % 4]
    for e8 in range(8):
        te = t0 + e8 * BEAT / 2
        if te >= 70.3:
            break
        s = tone(root, BEAT / 2 * 0.95, harm=(1, 0.6, 0.35, 0.2), a=0.004, d=7)
        i = int(te * SR)
        j = min(N, i + len(s))
        music[i:j] += s[: j - i] * (0.55 if e8 % 2 else 0.35)
    n = int(bar * SR)
    tt = np.arange(n) / SR
    shape = np.minimum(1, tt / 0.25) * np.minimum(1, (bar - tt) / 0.3)
    i = int(t0 * SR)
    j = min(N, i + n)
    for f in chords[k % 4]:
        pad_l[i:j] += (np.sin(2 * np.pi * f * tt) * shape)[: j - i] * 0.07
        pad_r[i:j] += (np.sin(2 * np.pi * f * 1.004 * tt) * shape)[: j - i] * 0.07

duck = np.ones(N)
for tk in kicks:
    i = int(tk * SR)
    j = min(N, i + int(0.3 * SR))
    tt = np.arange(j - i) / SR
    duck[i:j] = np.minimum(duck[i:j], 1 - 0.55 * np.exp(-tt * 12))
L += (music + pad_l) * duck
R += (music + pad_r) * duck

# --- звуковые эффекты под картинку ---
add(0, riser(0.94), 0.9)
for tb in [2 * BEAT, 21 * BEAT + 0.03, 113 * BEAT + 0.16, 116 * BEAT + 0.16, 119 * BEAT + 0.16, 122 * BEAT + 0.16, 64.5]:
    add(tb, boom(), 0.85)
add(52.0, riser(0.97), 0.7)
for cut in [7.5, 15, 22.5, 30, 37.5, 45, 52.5, 60, 63.75]:
    add(cut - 0.42, whoosh(0.58), 0.55, pan=-0.2)
for i, f in enumerate([1046.5, 1318.5, 1568.0, 2093.0]):
    add((42 + i) * BEAT, bell(f), 0.22)
add(9.33, tone(1800, 0.05, harm=(1,), a=0.0005, d=90), 0.25)
add(73 * BEAT, tone(1318.5, 0.6, harm=(1, 0, 0.3), a=0.002, d=5), 0.25)
add(73 * BEAT + 0.12, tone(1975.5, 0.8, harm=(1, 0, 0.3), a=0.002, d=4), 0.22)
for i, tb in enumerate([15.8, 16.5, 17.2, 17.9, 68 * BEAT, 69 * BEAT, 70 * BEAT]):
    add(tb, tone(880 * (1.12 ** (i % 4)), 0.12, harm=(1, 0.3), a=0.001, d=30), 0.22)
for i in range(7):
    add(58.35 + i * 0.15, tone(1200 + i * 90, 0.08, harm=(1,), a=0.0005, d=50), 0.2)

# --- мастер ---
fade = np.ones(N)
fs, fe = int(69.6 * SR), int(71.2 * SR)
fade[fs:fe] = np.linspace(1, 0, fe - fs)
fade[fe:] = 0
L *= fade
R *= fade
peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L / peak * 0.89, R / peak * 0.89
L = np.tanh(L * 1.2) / np.tanh(1.2)
R = np.tanh(R * 1.2) / np.tanh(1.2)
out = sys.argv[1] if len(sys.argv) > 1 else 'soundtrack.wav'
data = (np.stack([L, R], axis=1) * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(data.tobytes())
print('ok', out, round(N / SR, 2), 's')
