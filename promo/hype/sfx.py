import os, wave
import numpy as np
from scipy import signal

SR = 48000
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sfx')
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(7)


def t_(dur):
    return np.arange(int(dur * SR)) / SR


def save(name, left, right=None):
    right = left if right is None else right
    st = np.stack([left, right], 1)
    st = st / (np.max(np.abs(st)) + 1e-9) * 0.89
    with wave.open(os.path.join(D, name + '.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x)


def verb(x, wet=0.25, length=1.2):
    n = int(length * SR)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (SR * length / 6))
    ir = lp(ir, 6000)
    y = np.zeros(len(x) + n)
    c = signal.fftconvolve(x, ir)[:len(x) + n]
    y[:len(c)] = c
    y = y / (np.max(np.abs(y)) + 1e-9) * np.max(np.abs(x))
    out = np.zeros(len(x) + n); out[:len(x)] += x
    return out * (1 - wet) + y * wet


def sweep_noise(dur, f0, f1, q=1.2):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    f, tt, Z = signal.stft(x, SR, nperseg=1024, noverlap=768)
    fc = np.geomspace(f0, f1, Z.shape[1]) if f1 > 0 else np.full(Z.shape[1], f0)
    mask = np.exp(-0.5 * (np.log(np.maximum(f[:, None], 1) / fc[None, :]) / (0.5 / q)) ** 2)
    _, y = signal.istft(Z * mask, SR, nperseg=1024, noverlap=768)
    return y[:n]


# низкий удар
t = t_(1.8)
f = 95 * np.exp(-t * 3.2) + 32
sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.4)
crack = lp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 22)
click = hp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 90)
boom = sub * 1.0 + crack * 0.35 + click * 0.25
save('boom', verb(boom, 0.18, 1.4))

# короткий хлёсткий удар
t = t_(0.7)
body = bp(rng.standard_normal(len(t)), 180, 3200) * np.exp(-t * 14)
thump = np.sin(2 * np.pi * (140 * np.exp(-t * 18) + 55) * t) * np.exp(-t * 10)
save('hit', verb(body * 0.7 + thump, 0.3, 0.9))

# свист перехода, панорама слева направо
dur = 0.5
t = t_(dur)
w = sweep_noise(dur, 350, 4200, 1.0)
env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2.2
w = w * env
pan = np.clip(t / dur, 0, 1)
save('whoosh', w * np.cos(pan * np.pi / 2) * 1.2, w * np.sin(pan * np.pi / 2) * 1.2)

# короткий тёмный свист
dur = 0.32
t = t_(dur)
w = sweep_noise(dur, 1800, 300, 1.4) * np.sin(np.pi * t / dur) ** 1.5
save('swish', w)

# нарастание
dur = 2.0
t = t_(dur)
nz = sweep_noise(dur, 400, 9000, 0.8) * (t / dur) ** 2.2
tone = np.sin(2 * np.pi * np.cumsum(220 * 2 ** (2.6 * t / dur)) / SR) * (t / dur) ** 2.5
trem = 0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(4 + 22 * (t / dur) ** 2) / SR)
r = (nz * 0.9 + tone * 0.35) * trem
r[-int(0.01 * SR):] *= np.linspace(1, 0, int(0.01 * SR))
save('riser', r)

# осколки
dur = 1.4
t = t_(dur)
sh = np.zeros(len(t))
for _ in range(70):
    at = int(abs(rng.normal(0.08, 0.18)) * SR) % (len(t) - 4000)
    fr = rng.uniform(2200, 7500)
    d = int(rng.uniform(0.03, 0.18) * SR)
    tt = np.arange(d) / SR
    sh[at:at + d] += np.sin(2 * np.pi * fr * tt) * np.exp(-tt * rng.uniform(25, 60)) * rng.uniform(0.2, 1)
burst = hp(rng.standard_normal(len(t)), 1800) * np.exp(-t * 9)
save('shatter', verb(sh * 0.6 + burst * 0.8, 0.25, 1.0))

# цифровой сбой
dur = 0.36
t = t_(dur)
sq = signal.square(2 * np.pi * 180 * t) * 0.4 + rng.standard_normal(len(t)) * 0.5
gate = (np.sin(2 * np.pi * 38 * t) > 0).astype(float)
crush = np.round(sq * 6) / 6
save('glitch', bp(crush * gate, 300, 6000) * np.exp(-t * 3))

# всплывающая плашка
t = t_(0.14)
pop = np.sin(2 * np.pi * np.cumsum(700 + 900 * t / 0.14) / SR) * np.exp(-t * 30)
save('pop', pop)

# тик счётчика
t = t_(0.05)
save('tick', hp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 160))
print('ok', sorted(os.listdir(D)))
