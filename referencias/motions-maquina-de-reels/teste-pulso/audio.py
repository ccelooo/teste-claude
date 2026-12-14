import numpy as np, wave
from scipy.signal import butter, sosfilt, lfilter

SR = 44100
DUR = 28.5
N = int(SR * DUR)
BPM = 112
BEAT = 60 / BPM
rng = np.random.default_rng(7)

music = np.zeros(N)
sfx = np.zeros(N)


def add(buf, sig, t, g=1.0):
    i = int(t * SR)
    if i >= N or i < 0:
        return
    j = min(N, i + len(sig))
    buf[i:j] += sig[: j - i] * g


def env(n, a=0.005, d=0.2, curve=3.0):
    t = np.arange(n) / SR
    e = np.minimum(t / max(a, 1e-4), 1) * np.exp(-t / max(d, 1e-4) * curve / 3)
    return e


def lp(x, f, o=2):
    return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)


def hp(x, f, o=2):
    return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)


def bp(x, f1, f2, o=2):
    return sosfilt(butter(o, [f1, f2], 'band', fs=SR, output='sos'), x)


def noise(n):
    return rng.standard_normal(n)


# ---------------- instrumentos ----------------
def kick():
    n = int(0.32 * SR)
    t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9) * 1.0 + np.sin(ph * 2) * np.exp(-t * 40) * .15


def hat(open_=False):
    n = int((0.22 if open_ else 0.06) * SR)
    x = hp(noise(n), 7000)
    return x * np.exp(-np.arange(n) / SR * (18 if open_ else 70)) * 0.5


def clap():
    n = int(0.2 * SR)
    x = bp(noise(n), 900, 4500)
    t = np.arange(n) / SR
    e = np.exp(-t * 28) + 0.6 * np.exp(-((t - 0.012) ** 2) / 0.00002)
    return x * e * 0.7


def saw(f, n):
    t = np.arange(n) / SR
    return 2 * ((t * f) % 1) - 1


def bass(f, dur):
    n = int(dur * SR)
    x = saw(f, n) * 0.6 + np.sin(2 * np.pi * f * np.arange(n) / SR) * 0.7
    x = lp(x, 420)
    t = np.arange(n) / SR
    return x * np.minimum(t / .008, 1) * np.exp(-t * 4) * (1 - np.exp(-(dur - t) * 60))


def pad(freqs, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f in freqs:
        for dt in (-.4, 0, .4):
            x += saw(f * (1 + dt * .004), n)
    x = lp(x, 1400) / (len(freqs) * 3)
    return x * np.minimum(t / .5, 1) * np.minimum((dur - t) / .4, 1).clip(0, 1)


def pluck(f, dur=.35):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = (saw(f, n) + 0.5 * saw(f * 2.01, n))
    x = lp(x, 3200)
    return x * np.exp(-t * 11) * np.minimum(t / .003, 1)


def mid(m):
    return 440 * 2 ** ((m - 69) / 12)


# progressão Am F C G (1 compasso cada)
prog = [([57, 60, 64], 45), ([53, 57, 60], 41), ([48, 52, 55], 36), ([55, 59, 62], 43)]
bar = 4 * BEAT
nbars = int(DUR / bar) + 2

# seções de intensidade: (inicio, fim, kick, hat, bass, pluck, pad)
sections = [
    (0.0, 6.4, 0, 0, 0, 0, 1),     # clima: pad + tick suave
    (6.4, 15.0, 1, 1, 1, 0, 1),    # beat entra no wipe
    (15.0, 21.8, 1, 1, 1, 1, 1),   # cheio
    (21.8, 24.9, 0, 0, 1, 0, 1),   # respiro (celular/confirmado)
    (24.9, DUR, 1, 1, 1, 1, 1),    # final
]


def sec(t):
    for s in sections:
        if s[0] <= t < s[1]:
            return s
    return sections[-1]


# pad
for b in range(nbars):
    t0 = b * bar
    ch, bn = prog[b % 4]
    if t0 < DUR:
        add(music, pad([mid(m) for m in ch], bar + .3), t0, 0.55)

# pulso suave na intro (kick bem baixo em 1 e 3 beats)
for k in range(int(DUR / BEAT) + 1):
    t = k * BEAT
    s = sec(t)
    b = int(t / bar)
    ch, bn = prog[b % 4]
    if s[2]:
        add(music, kick(), t, 0.95)
    elif t < 6.4 and k % 2 == 0:
        add(music, kick(), t, 0.22)
    if s[3]:
        add(music, hat(), t + BEAT / 2, 0.45)
        if k % 2 == 1:
            add(music, clap(), t, 0.5)
        add(music, hat(), t + BEAT / 4, 0.2)
        add(music, hat(), t + 3 * BEAT / 4, 0.22)
    if s[4]:
        for e in range(2):
            tt = t + e * BEAT / 2
            f = mid(bn + (12 if (e == 1 and k % 4 == 3) else 0))
            add(music, bass(f, BEAT * 0.45), tt, 0.5)
    if s[5]:
        arp = [prog[b % 4][0][i % 3] + 12 * (i // 3) for i in range(8)]
        for e in range(2):
            m = arp[(k * 2 + e) % 8] + 12
            add(music, pluck(mid(m)), t + e * BEAT / 2, 0.22)

# sidechain simples (ducking nos kicks)
duck = np.ones(N)
for k in range(int(DUR / BEAT) + 1):
    t = k * BEAT
    if sec(t)[2]:
        i = int(t * SR)
        L = int(0.22 * SR)
        d = 1 - 0.55 * np.exp(-np.arange(min(L, N - i)) / SR * 14)
        duck[i:i + len(d)] *= d
music *= duck

# ---------------- SFX ----------------
def tick(f=2400):
    n = int(0.035 * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 130) + hp(noise(n), 4000) * np.exp(-t * 160) * .4) * 0.5


def pop(f0=520, f1=180):
    n = int(0.14 * SR)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 35)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 28) * 0.8


def click():
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    return (hp(noise(n), 1800) * np.exp(-t * 110) * .7 + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 150) * .4)


def whoosh(dur=.45, up=True):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = noise(n)
    out = np.zeros(n)
    # varredura de filtro em blocos
    blocks = 24
    bl = n // blocks
    for i in range(blocks):
        p = i / (blocks - 1)
        fc = 300 + 5200 * (p if up else 1 - p) ** 1.6
        seg = x[i * bl:(i + 1) * bl if i < blocks - 1 else n]
        out[i * bl:i * bl + len(seg)] = bp(seg, max(120, fc * .6), min(fc * 1.4 + 200, 18000), 2)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    return out * e * 1.6


def boom(dur=.8):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 38 + 90 * np.exp(-t * 18)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5)
    x += lp(noise(n), 900) * np.exp(-t * 12) * .35
    return x * 1.1


def hit():
    n = int(1.2 * SR)
    t = np.arange(n) / SR
    x = boom(1.2)[:n] * 1.0
    x += hp(noise(n), 2500) * np.exp(-t * 18) * .35
    x += (np.sin(2 * np.pi * 261.6 * t) + np.sin(2 * np.pi * 329.6 * t) + np.sin(2 * np.pi * 392 * t)) * np.exp(-t * 3.5) * .12
    return x


def shimmer(dur=1.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f in (2093, 2637, 3136, 3951, 4699):
        x += np.sin(2 * np.pi * f * t + rng.random() * 6) * (0.5 + .5 * np.sin(2 * np.pi * (5 + f / 900) * t))
    return x * np.exp(-t * 2.6) * 0.07


def riser(dur=2.6):
    n = int(dur * SR)
    t = np.arange(n) / SR
    p = t / dur
    x = hp(noise(n), 1500) * p ** 2.2
    f = 220 * 2 ** (p * 2.2)
    x += np.sin(2 * np.pi * np.cumsum(f) / SR) * p ** 2 * .35
    return x * 0.5


def buzz():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    return np.sign(np.sin(2 * np.pi * 95 * t)) * lp(np.ones(n), 500) * 0.25 * (np.sin(2 * np.pi * 22 * t) > 0) * np.exp(-t * 4)


def conf_pop():
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    return (hp(noise(n), 1200) * np.exp(-t * 28) * .6 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 40) * .5)


S = lambda sig, t, g=1.0: add(sfx, sig, t, g)

# CENA 1: letras (stagger .06 a partir de 0.3) + morph em 1.3
for i in range(9):
    S(tick(2000 + 90 * i), 0.3 + 0.06 * i + 0.05, 0.6)
S(pop(), 1.30, 0.9)
S(whoosh(.5, True), 1.15, .35)
S(whoosh(.4, False), 2.15, .3)
# CENA 2
S(whoosh(.7, True), 2.7, .55)
for i, t in enumerate([3.0, 3.12, 3.24]):
    S(tick(2200 + 150 * i), t + .08, .7)
for i in range(8):
    S(tick(2300 + 60 * i), 3.55 + .05 * i + .08, .6)
S(pop(700, 220), 3.98, .9)
S(buzz(), 4.0, .8)
S(pop(560, 200), 4.58, .6)
S(buzz(), 4.6, .6)
S(whoosh(.45, False), 5.55, .4)
# TRANSIÇÃO 3 (wipe)
S(whoosh(.55, True), 5.9, .9)
S(boom(.7), 6.4, .95)
S(whoosh(.4, True), 6.45, .5)
# CENA 4
S(whoosh(.5, True), 6.5, .4)
for i in range(4):
    S(tick(2000 + 200 * i), 7.1 + i * .45 + .05, .6)
for i, t in enumerate([7.3, 8.9, 10.5, 12.1]):
    S(pop(620 + 60 * i, 200), t, .85)
    S(whoosh(.3, True), t - .05, .25)
S(tick(1700), 9.0, .4)
S(click(), 14.15, 1.0)
S(pop(900, 400), 14.2, .5)
S(whoosh(.35, False), 14.55, .5)
# FLASH 5
S(boom(.9), 14.9, 1.0)
S(whoosh(.35, True), 14.55, .7)
# CENA 6
for i in range(7):
    S(pop(500 + 40 * (i % 3), 190), 15.3 + i * .12 + .15, .6)
for k, base in enumerate([15.45, 15.73, 16.01, 16.29]):
    for j in range(2):
        S(tick(2300 + 100 * k + 70 * j), base + j * .1 + .08, .55)
S(click(), 16.5, .6)
S(riser(2.8), 18.9, .8)
# match-cut
S(whoosh(.7, False), 21.75, .8)
S(hit(), 22.55, .95)
S(shimmer(), 22.55, 1.0)
# CENA 7
for i, t in enumerate([22.3, 22.42, 22.54]):
    S(tick(2300 + 100 * i), t + .08, .6)
for i in range(5):
    S(tick(2500 + 60 * i), 22.75 + .07 * i + .08, .6)
S(pop(760, 260), 22.7, .9)
for i in range(6):
    S(conf_pop(), 22.78 + i * .045, .35)
S(whoosh(.5, False), 24.7, .6)
# CENA 8
S(whoosh(.7, True), 24.85, .8)
S(boom(.8), 24.95, .7)
for i in range(4):
    S(tick(2200 + 130 * i), 25.25 + i * .12 + .08, .65)
for i in range(7):
    S(tick(2400 + 50 * i), 25.65 + i * .05 + .08, .5)
S(whoosh(.6, True), 26.2, .7)
S(hit(), 26.5, 1.1)
S(shimmer(1.8), 26.5, 1.1)

# ---------------- mix ----------------
# música: leve fade-in e fade-out
music = music / (np.abs(music).max() + 1e-9)
fade_in = np.minimum(np.arange(N) / (0.25 * SR), 1)
fade_out = np.clip((DUR - np.arange(N) / SR) / 0.9, 0, 1) ** 1.5
music *= fade_in * fade_out
sfx = sfx / (np.abs(sfx).max() + 1e-9)
mix = music * 0.62 + sfx * 0.85
# fade-out final geral (cauda curta do hit permanece)
mix *= np.clip((DUR - np.arange(N) / SR) / 0.35, 0, 1)
# alvo RMS ~ -14 dB com limitador suave
rms = np.sqrt(np.mean(mix ** 2))
mix *= 10 ** (-16.5 / 20) / rms
mix = np.tanh(mix * 1.35) / np.tanh(1.35)
pk = np.abs(mix).max()
mix *= 10 ** (-1 / 20) / pk
st = np.stack([mix, mix], 1)
# leve estéreo: pad/sfx já mono; mantém mono duplicado
pcm = (st * 32767).astype(np.int16)
with wave.open('audio.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('ok rms=%.1f dB peak=%.1f dB' % (20 * np.log10(np.sqrt(np.mean(mix ** 2))), 20 * np.log10(np.abs(mix).max())))
