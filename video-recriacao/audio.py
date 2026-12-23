"""Trilha e efeitos sintetizados do zero, sincronizados com as cenas.
uso: python3 -I audio.py <pasta_saida> [voz.wav inicio_na_voz fim_na_voz momento_no_video]..."""
import sys, wave, numpy as np
SR, DUR = 44100, 64.375
N = int(SR*DUR)
R = np.random.default_rng(3)
mix = np.zeros((N, 2))

def put(sig, at, gain=1.0, pan=0.0):
    i = int(at*SR)
    if i < 0: sig, i = sig[-i:], 0
    if i >= N: return
    sig = sig[:N-i]
    mix[i:i+len(sig), 0] += sig*gain*min(1, 1-pan)
    mix[i:i+len(sig), 1] += sig*gain*min(1, 1+pan)

T = lambda d: np.arange(int(d*SR))/SR

def band(noise, lo, hi):
    f = np.fft.rfftfreq(len(noise), 1/SR); X = np.fft.rfft(noise)
    X *= 1/(1+(lo/np.maximum(f, 1))**4) * 1/(1+(f/hi)**4)
    y = np.fft.irfft(X, len(noise)); return y/(np.abs(y).max()+1e-9)

def whoosh(d=.7, lo=300, hi=5000):
    t = T(d); n = R.standard_normal(len(t))
    k = t/d; a = band(n, lo, lo*3); b = band(n, hi/3, hi)
    env = np.sin(np.pi*np.clip(k, 0, 1))**2
    return (a*(1-k) + b*k)*env

def boom(d=1.4, f0=90, f1=34):
    t = T(d); f = f1 + (f0-f1)*np.exp(-t*9)
    s = np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*3.2)
    s += band(R.standard_normal(len(t)), 80, 1800)*np.exp(-t*22)*.45
    return s*np.minimum(1, t*400)

def pop(f=520):
    t = T(.18); return (np.sin(2*np.pi*f*t*(1+np.exp(-t*60)))*np.exp(-t*34) + .2*R.standard_normal(len(t))*np.exp(-t*300))

def clap():
    t = T(.35); n = band(R.standard_normal(len(t)), 900, 7000)
    return n*np.exp(-t*45) + np.sin(2*np.pi*190*t)*np.exp(-t*40)*.6

# ---- base harmônica: Lá menor, Fá, Dó, Sol ----
chords = [[110, 164.81, 220, 261.63, 329.63], [87.31, 174.61, 220, 261.63, 349.23], [130.81, 196, 261.63, 329.63, 392], [98, 196, 246.94, 293.66, 392]]
BPM = 100; beat = 60/BPM; bar = beat*4
at, i = 0.0, 0
while at < 60:
    d = bar*2 + .6; t = T(d); env = np.minimum(1, t/1.2)*np.minimum(1, (d-t)/1.0)
    for k, f in enumerate(chords[i % 4]):
        for det, pan in ((-.35, -.5), (.35, .5)):
            s = sum(np.sin(2*np.pi*(f+det)*h*t + k)/h**1.9 for h in (1, 2, 3, 4))
            put(s*env, at, .018, pan)
    at += bar*2; i += 1

# ---- pulso, chimbal e arpejo ----
def section(t): return (4 <= t < 27.3) or (33.6 <= t < 52.0) or (54.4 <= t < 59.3)
at, n = 4.0, 0
while at < 59.3:
    if section(at):
        put(boom(.45, 120, 45), at, .22 if n % 2 == 0 else .13)
        tt = T(.06); hat = band(R.standard_normal(len(tt)), 7000, 15000)*np.exp(-tt*90)
        put(hat, at + beat/2, .07, .3)
        if at >= 19.6: put(hat, at + beat/4, .03, -.3); put(hat, at + 3*beat/4, .03, -.3)
        ch = chords[int(at // (bar*2)) % 4]
        for j in range(2):
            tt = T(.3); f = ch[2 + (n*2+j) % 3]*2
            put(np.sin(2*np.pi*f*tt)*np.exp(-tt*14), at + j*beat/2, .045, .4 if j else -.4)
    at += beat; n += 1

# ---- efeitos nos cortes ----
for c in [.4, 1.0, 1.9, 2.42, 3.1, 4.0, 6.0, 7.55, 8.4, 9.0, 11.5, 12.5, 13.4, 14.4, 15.5, 16.4, 17.9, 18.6, 19.6, 21.0, 22.2, 22.9, 23.5, 25.0, 26.0, 27.3, 33.0, 33.6, 34.6, 35.5, 36.3, 36.72, 39.6, 40.8, 42.4, 44.2, 45.8, 47.2, 48.4, 50.0, 51.0, 52.2, 54.4, 57.4]:
    put(whoosh(), c - .42, .17, float(R.uniform(-.5, .5)))
for c, g in [(0.02, .3), (4.0, .3), (9.0, .28), (10.0, .34), (10.42, .3), (10.95, .34), (13.95, .34), (18.62, .36), (21.0, .55), (22.2, .4), (22.9, .5), (40.0, .34), (48.6, .34), (59.3, .5), (59.4, .5), (59.85, .6)]:
    put(boom(), c, g)
for k, c in enumerate([4.55, 4.72, 4.9, 5.15, 6.28, 6.55, 6.85, 7.1, 34.65, 35.6, 36.55]):
    put(pop(440 + 60*(k % 4)), c, .2, -.3 if k % 2 == 0 else .3)
put(clap(), 4.0, .55)
for k in range(46):                                            # peças voando e zíper
    put(pop(900 + float(R.uniform(0, 1800))), 4.55 + float(R.uniform(0, 1.2)), .035, float(R.uniform(-.9, .9)))
for k in np.arange(14.55, 15.75, .035):
    tt = T(.02); put(band(R.standard_normal(len(tt)), 2500, 9000)*np.exp(-tt*200), float(k), .16)

# ---- chuva: cai, para de repente e fica suspensa ----
d = 29.2 - 26.6; t = T(d)
rain = band(R.standard_normal(len(t)), 900, 9000)*np.minimum(1, t/.9)*np.minimum(1, (d-t)/.03)
put(rain, 26.6, .2, -.2); put(np.roll(rain, 9000), 26.6, .2, .2)
put(boom(1.6, 70, 28), 29.2, .5)
for k in range(38):
    tt = T(.9); f = float(R.choice([880, 1046.5, 1318.5, 1568, 1760, 2093]))
    put(np.sin(2*np.pi*f*tt)*np.exp(-tt*7)*np.minimum(1, tt*60), 29.3 + float(R.uniform(0, 3.6)), .03, float(R.uniform(-.8, .8)))

# ---- digitação ----
for k, c in enumerate(np.linspace(52.35, 53.55, 62)):
    tt = T(.025); put(band(R.standard_normal(len(tt)), 1500, 6000)*np.exp(-tt*260), float(c + R.uniform(-.008, .008)), .2 + .08*(k % 3 == 0))

# ---- acorde final ----
t = T(5.0)
for k, f in enumerate([55, 110, 164.81, 220, 261.63, 329.63, 440]):
    put(sum(np.sin(2*np.pi*f*h*t + k)/h**2 for h in (1, 2, 3))*np.minimum(1, t/.08)*np.exp(-t*.55), 59.35, .045, (-1)**k*.3)

mix[:] *= np.clip((DUR - np.arange(N)/SR)/.6, 0, 1)[:, None]
music = np.tanh(mix*1.25)*.8

def save(path, data):
    with wave.open(path, 'w') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(data, -1, 1)*32767).astype(np.int16).tobytes())

out = sys.argv[1]
save(out + '/musica.wav', music*.9)

final = music.copy()
args = sys.argv[2:]
for k in range(0, len(args), 4):
    path, a, b, at = args[k], float(args[k+1]), float(args[k+2]), float(args[k+3])
    with wave.open(path) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float)/32768
    v = x[int(a*SR):int(b*SR)].copy()
    f = int(.025*SR); v[:f] *= np.linspace(0, 1, f); v[-f:] *= np.linspace(1, 0, f)
    v *= .85/(np.abs(v).max() + 1e-9)
    t = np.arange(N)/SR; end = at + len(v)/SR
    duck = 1 - .65*np.clip((t - at + .2)/.2, 0, 1)*np.clip((end + .3 - t)/.3, 0, 1)
    final *= duck[:, None]
    i = int(at*SR); final[i:i+len(v)] += v[:, None]
save(out + '/final.wav', np.clip(final, -1, 1))
print('ok')
