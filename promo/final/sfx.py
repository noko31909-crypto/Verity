# Звуки тренажёра для ролика (те же мелодии, что в js/fx.js, мягче и с лёгким эхом). Запуск из папки sfx: python3 sfx.py
import numpy as np, wave
SR = 48000
TUNES = {
    'ok':  [(784, 0, 0.16), (1175, 0.09, 0.32)],
    'bad': [(330, 0, 0.18), (247, 0.11, 0.34)],
    'win': [(523, 0, 0.18), (659, 0.1, 0.18), (784, 0.2, 0.2), (1047, 0.3, 0.7)],
}
def voice(f, dur, kind):
    t = np.arange(int(dur * SR)) / SR
    if kind == 'bad':   # приглушённый «квадрат»: нечётные гармоники 1/n, до 7-й
        harm = [(n, 1 / n) for n in (1, 3, 5, 7)]
    else:               # «треугольник» с чуть более звонкой атакой
        harm = [(1, 1), (2, 0.18), (3, 1 / 9), (5, 1 / 25)]
    s = sum(a * np.sin(2 * np.pi * f * n * t) for n, a in harm)
    att = np.minimum(1, t / 0.008)
    dec = np.exp(-t / (dur * 0.38))
    return s * att * dec
def reverb(x, wet=0.22):
    y = x.copy()
    for d, g in ((0.031, 0.5), (0.047, 0.4), (0.071, 0.3), (0.113, 0.22), (0.167, 0.15)):
        k = int(d * SR)
        z = np.zeros_like(x); z[k:] = x[:-k] * g
        y += z * wet / 0.5
    return y
for name, notes in TUNES.items():
    total = max(a + d for _, a, d in notes) + 0.45
    out = np.zeros(int(total * SR))
    for f, at, d in notes:
        v = voice(f, d + 0.12, name)
        i = int(at * SR); out[i:i + len(v)] += v
    out = reverb(out)
    out /= np.max(np.abs(out)) + 1e-9
    out *= 0.5 if name == 'bad' else 0.7
    fade = np.minimum(1, (len(out) - np.arange(len(out))) / (0.05 * SR))
    out *= fade
    st = np.stack([out, out], 1)
    with wave.open(f'{name}.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())
    print(name, round(total, 2), 's')
