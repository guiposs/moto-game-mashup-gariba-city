"""Monta assets/sons.wav + sons.json (tiros, recarga, passos, batidas...) e assets/sons_lacos.wav + sons_lacos.json (sirene, motor de carro, rua ao fundo), a partir de gravações em domínio público (CC0).
Uso: python3 tools/build_sons.py PASTA, com PASTA = public/sounds do pacote npm game-sound-effects 0.2.6. Precisa de ffmpeg, numpy e scipy.
Os tiros são gravações de rajadas: aqui cada disparo é recortado, ganha corpo no grave e um pouco de saturação, para soar forte também em caixa pequena. O eco da rua é feito no jogo (src/sons.js)."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt, resample_poly

SRC = Path(sys.argv[1]); OUT = Path(__file__).resolve().parent.parent / 'assets'; SR = 44100
load = lambda f, sr=SR: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(SRC / f) + '.mp3', '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float)
filt = lambda y, k, f, sr=SR: sosfiltfilt(butter(2, f, k, fs=sr, output='sos'), y)
fade = lambda y, a=.001, b=.03, sr=SR: y * np.minimum(1, np.arange(len(y)) / max(1, a * sr)) * np.minimum(1, np.arange(len(y))[::-1] / (b * sr))
norm = lambda y, p=.95: y / np.abs(y).max() * p
rate = lambda y, r: np.interp(np.arange(0, len(y) - 1, r), np.arange(len(y)), y)

def shots(f):
    """Começo de cada disparo de uma gravação com vários."""
    x = load(f); d = np.maximum.reduceat(np.abs(x), np.arange(0, len(x), 220)); on = []
    for i, v in enumerate(d):
        if v > .25 and (not on or i * 220 - on[-1] > SR * .18): on.append(i * 220)
    out = []
    for a, b in zip(on, on[1:] + [len(x)]):
        a = max(0, a - 230); k = a + int(np.argmax(np.abs(x[a:a + 700]) > .12)) # encosta no estampido
        out.append(x[max(0, k - 60):b - 260])
    return out

def tiro(y, dur, graves=.2, f0=150, f1=46, cai=.07, aperta=3.2, r=1., estalo=1.6):
    y = rate(y, r)[:int(dur * SR)]; y = norm(filt(y, 'high', 70) + estalo * filt(y, 'band', [650, 6500]), 1); t = np.arange(len(y)) / SR
    boom = np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / .03)) / SR) * np.exp(-t / cai) * np.minimum(1, t / .0015)
    y = np.tanh((y + graves * boom) * aperta) / np.tanh(aperta); return fade(norm(filt(y, 'high', 30)), .0005, min(.25, dur * .4))

g1, g2, g3, g4 = (shots(f'opengameart/gunshot-{i}') for i in (1, 2, 3, 4)); C = []; add = lambda nome, y: C.append((nome, y))
for y in g2[:5]: add('pistola', tiro(y, .66))
for y in g3[:2]: add('policia', tiro(y, .68, graves=.16))
for y in g4[1:]: add('smg', tiro(y, .3, graves=.1, cai=.04, aperta=3.4, r=1.06))
for y in g1[:3]: add('escopeta', tiro(y, 1.15, graves=.36, f0=120, f1=40, cai=.12, aperta=4, r=.84))
for y in g4[:2]: add('estouro', norm(filt(y[:int(.3 * SR)], 'low', 1500), .9)) # escapamento
corta = lambda f, a=0, b=None: load(f)[int(a * SR):None if b is None else int(b * SR)]
add('recarga', fade(norm(np.concatenate([corta('opengameart/reload-4'), np.zeros(int(.28 * SR)), corta('opengameart/reload-1')])))); add('bomba', fade(norm(corta('opengameart/reload-2', .84, 1.34)))); add('vazio', fade(norm(corta('opengameart/reload-3'), .6)))
for i in (1, 2): # uma cápsula por vez: o primeiro toque no chão e os quiques
    y = load(f'freesound/casing-{i}'); add('capsula', fade(norm(y[:int(.42 * SR)], .7), .001, .15))
for i in range(5): add('passo', norm(load(f'impact-sounds/footstep_concrete_00{i}'), .8))
for i in range(3): add('soco', fade(norm(np.tanh(2.5 * norm(load(f'impact-sounds/impactPunch_heavy_00{i}'), 1))[:int(.4 * SR)], .9)))
for i in range(3): add('carne', fade(norm(load(f'impact-sounds/impactSoft_medium_00{i}')[:int(.3 * SR)], .8)))
for i in range(3): add('parede', fade(norm(load(f'impact-sounds/impactMining_00{i}')[:int(.35 * SR)], .8)))
for i in range(3): add('lata', fade(norm(load(f'impact-sounds/impactPlate_medium_00{i}')[:int(.4 * SR)], .8)))
add('corpo', fade(norm(load('impact-sounds/impactSoft_heavy_000')[:int(.5 * SR)], .9)))
for i in (1, 3): add('vulto', fade(norm(load(f'opengameart/whoosh-{i}')[:int(.4 * SR)], .7)))
for i in (1, 2): add('batida', norm(load(f'opengameart/car_crash-{i}')))
b = load('sci-fi-sounds/lowFrequency_explosion_000')[:int(1.9 * SR)]; a = load('sci-fi-sounds/explosionCrunch_000')[:int(1.9 * SR)]; n = max(len(a), len(b)); add('explosao', fade(norm(np.tanh(2.4 * (np.pad(norm(a, 1), (0, n - len(a))) * .7 + np.pad(norm(b, 1), (0, n - len(b)))))), .001, .5))
add('porta', norm(np.concatenate([load('rpg-audio/doorClose_4')[:int(.3 * SR)]]), .9)); add('partida', fade(norm(load('opengameart/car_start-1')[:int(1.6 * SR)], .8), .01, .5)); add('buzina', fade(norm(load('opengameart/car_horn-1'), .8), .005, .05))
add('grito', fade(norm(load('opengameart/scream-1'), .7), .01, .3))
for i in (1, 2, 3): add('susto', fade(norm(load(f'freesound/gasp-{i}')[:int(1. * SR)], .7), .01, .2))
add('dinheiro', fade(norm(load('rpg-audio/handleCoins')[:int(.7 * SR)], .7))); add('compra', fade(norm(load('opengameart/cash-1')[:int(1.2 * SR)], .7)))

def grava(nome, clips, sr):
    meta, out, pos = [], [], 0
    for n, y in clips: y = np.concatenate([y, np.zeros(32)]); out.append(y); meta.append({'nome': n, 'em': round(pos / sr, 6), 'dura': round((len(y) - 32) / sr, 6)}); pos += len(y)
    wavfile.write(OUT / f'{nome}.wav', sr, (np.clip(np.concatenate(out), -1, 1) * 32767).astype(np.int16)); (OUT / f'{nome}.json').write_text(json.dumps({'fonte': 'CC0, pacote game-sound-effects 0.2.6 (OpenGameArt, Freesound e Kenney); ver sons_LICENSE.md', 'clips': meta})); print(nome, f'{pos / sr:.1f} s', f'{pos * 2 / 1e6:.2f} MB')

def laco(y, junta, sr):
    n = int(junta * sr); w = np.linspace(0, np.pi / 2, n); z = y[:-n].copy(); z[:n] = z[:n] * np.sin(w) + y[-n:] * np.cos(w); return z

R = 22050; s = load('opengameart/siren-1', R)
def tom(y, sr): # nota da sirene a cada 10 ms
    k = int(.04 * sr); return np.array([np.fft.rfftfreq(8192, 1 / sr)[200:700][np.abs(np.fft.rfft(y[i:i + k] * np.hanning(k), 8192))[200:700].argmax()] for i in range(0, len(y) - k, sr // 100)])
f = tom(s, R); lento = f[340:680]; melhor = min(((np.abs(lento[a:a + 20] - lento[a + p:a + p + 20]).mean(), a, p) for a in range(5, 100, 3) for p in range(120, 200, 2)), key=lambda q: q[0]); a, p = 340 + melhor[1], melhor[2]; print('sirene: ciclo de', p / 100, 's, diferença', round(melhor[0]), 'Hz')
sir = norm(laco(s[int(a / 100 * R):int((a + p) / 100 * R) + int(.05 * R)], .05, R), .8)
g = load('freesound/generator-1', R); car = laco(norm(g[int(.3 * R):int(4.6 * R)], .9), .3, R)
t = load('freesound/traffic-1', R); rua = laco(norm(t[int(.5 * R):int(10.5 * R)], .8), 1.5, R)
pn = load('freesound/tire_skid-2', R); pneu = laco(norm(pn[int(.12 * R):int(.95 * R)], .8), .2, R)
grava('sons', C, SR); grava('sons_lacos', [('sirene', sir), ('carro', car), ('rua', rua), ('pneu', pneu)], R)
