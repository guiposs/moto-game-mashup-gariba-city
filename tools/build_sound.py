"""Monta assets/moto.wav + assets/moto.json: laços do motor em várias rotações, a partir de gravações reais em data/raw/som
(motor, partida e estalo: dklon, CC BY-SA 3.0; pneu: Joseph Sardin, BigSoundBank, CC0).
Precisa de ffmpeg, numpy e scipy. 1) mede o giro ao longo da gravação; 2) separa subida (motor puxando) e descida (freio-motor);
3) nivela o giro de cada trecho; 4) emenda os trechos em laços de ciclos inteiros, todos com a mesma fase."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, sosfiltfilt

ROOT = Path(__file__).resolve().parent.parent; RAW = ROOT / 'data/raw/som'; SR = 32000
load = lambda f, sr: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAW / f), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float)

def track(f, lo=5, hi=20):
    """Ciclos do motor por segundo a cada 25 ms: pente de harmônicos em janelas já compensadas pela aceleração, e o caminho mais suave entre elas."""
    fs = 1600; x = load(f, fs); W = .5; n = int(W * fs); t = (np.arange(n) - n / 2) / fs; win = np.hanning(n); N = 8192; F = np.fft.rfftfreq(N, 1 / fs)
    A = np.linspace(-1.2, 3, 22); c = np.geomspace(lo, hi, 220); ks = np.outer(c, np.arange(1, 25)); ok = ks < 350; xs = np.arange(len(x)) / fs
    warp = [t if abs(a) < 1e-9 else (np.sqrt(np.maximum(1 + 2 * a * t, .05)) - 1) / a for a in A]; T = np.arange(W / 2, len(x) / fs - W / 2, .025); P = []
    for tt in T:
        best = np.full(len(c), -1e9)
        for w in warp:
            S = np.sqrt(np.abs(np.fft.rfft(np.interp(tt + w, xs, x) * win, N))); S /= np.linalg.norm(S[:1800]) + 1e-9
            best = np.maximum(best, ((np.interp(ks, F, S) - np.interp(ks - c[:, None] / 2, F, S)) * ok).sum(1) / np.sqrt(ok.sum(1)))
        P.append(best)
    P = np.array(P); P /= P.std(); B = np.zeros(P.shape, int)
    for i in range(1, len(P)):
        b = np.full(len(c), -1e9)
        for d in range(-9, 10):
            v = np.roll(P[i - 1], d) - .07 * d * d; v[:d] = -1e9 if d > 0 else v[:d]; v[d:] = -1e9 if d < 0 else v[d:]
            m = v > b; b[m] = v[m]; B[i][m] = (np.arange(len(c)) - d)[m]
        P[i] += b
    p = [P[-1].argmax()]
    for i in range(len(P) - 1, 0, -1): p.append(B[i][p[-1]])
    return T, gaussian_filter1d(c[p[::-1]], 1.5)

def segments(T, f, hz, kind, width):
    """Trechos contínuos em que o giro passa por hz, subindo ('on'), descendo ('off') ou parado ('idle')."""
    d = np.gradient(f, T); near = (f > hz / width) & (f < hz * width); ok = near & {'on': d > 4, 'off': d < -1.5, 'idle': np.abs(gaussian_filter1d(d, 6)) < 1.5}[kind]
    out, i = [], 0
    while i < len(T):
        if ok[i]:
            j = i
            while j + 1 < len(T) and ok[j + 1]: j += 1
            out.append((T[i], T[j])); i = j
        i += 1
    return out

def flatten(x, T, f, a, b, L):
    """Reamostra x[a..b] para L amostras por ciclo: o giro fica constante."""
    fine = np.arange(a, b, 1 / SR); phase = np.cumsum(np.interp(fine, T, f)) / SR; n = int(phase[-1] * L); t = np.interp(np.arange(n) / L, phase, fine)
    return np.interp(t * SR, np.arange(len(x)), x)

def level(y, L):
    """Tira a rampa de volume, sem mexer nas batidas dentro do ciclo."""
    r = np.sqrt(gaussian_filter1d(y ** 2, L * .8, mode='nearest')); return y / (r + 1e-6)

low = butter(3, 700, fs=SR, output='sos')
def shift(ref, y, L):
    """Quantas amostras cortar do início de y para bater com o ciclo médio ref."""
    m = len(y) // L; c = sosfiltfilt(low, y)[:m * L].reshape(m, L).mean(0) if m else sosfiltfilt(low, np.pad(y, (0, L)))[:L]
    return int(np.fft.irfft(np.fft.rfft(c) * np.conj(np.fft.rfft(ref)), L).argmax())

def loop(x, T, f, hz, kind, width, cycles, ref):
    L = int(round(SR / hz)); fade = L // 2; parts = []
    for a, b in segments(T, f, hz, kind, width):
        if (b - a) * hz < 1.6: continue
        y = level(flatten(x, T, f, a, b, L), L)
        if ref is not None: y = y[shift(np.interp(np.arange(L) / L, np.arange(len(ref)) / len(ref), ref), y, L):]
        n = (len(y) - fade) // L
        if n > 0: parts.append(y[:n * L + fade])
        if ref is None: ref = sosfiltfilt(low, y)[:n * L].reshape(n, L).mean(0)
    assert parts, (hz, kind)
    got = sum((len(p) - fade) // L for p in parts); out = np.zeros(cycles * L + fade); pos = 0; k = 0; w = np.sin(np.linspace(0, np.pi / 2, fade)) ** 2
    parts.sort(key=len, reverse=True)
    while pos < cycles * L: # emenda com fusão de meio ciclo
        p = parts[k % len(parts)].copy(); k += 1; p = p[:cycles * L + fade - pos]; p[:fade] *= w; p[-fade:] *= w[::-1]; out[pos:pos + len(p)] += p; pos += len(p) - fade
    out[:fade] += out[cycles * L:]; y = out[:cycles * L] # o fim funde com o começo
    y = y / np.sqrt((y ** 2).mean()); print(f'{kind:5}{hz:5} Hz  {len(parts)} trechos, {got} ciclos reais, laço de {len(y) / SR:.2f} s, pico {np.abs(y).max():.1f}')
    return y, L, ref

def main():
    src = '090912-017.mp3'; cache = RAW / 'giro.json'
    if cache.exists(): T, f = map(np.array, json.loads(cache.read_text()))
    else: T, f = track(src); cache.write_text(json.dumps([np.round(T, 3).tolist(), np.round(f, 3).tolist()]))
    x = load(src, SR); clips = []; ref = None
    for kind, hz, width, cycles in [('idle', 6.1, 1.12, 22), ('off', 8.6, 1.14, 12), ('off', 11, 1.14, 14), ('off', 14, 1.14, 14), ('on', 8.8, 1.3, 9), ('on', 11.5, 1.3, 10), ('on', 14.8, 1.25, 12)]:
        y, L, r = loop(x, T, f, hz, kind, width, cycles, ref); ref = r if ref is None else ref
        clips.append((kind, SR / L, y * .16))
    # estalo do câmbio: batida metálica do descanso lateral, curta e abafada
    k = load('kickstand_on_concrete_01.mp3', SR); i = int(np.abs(k).argmax()); k = k[max(0, i - 160):i + int(.13 * SR)]; k = sosfiltfilt(butter(2, [120, 2600], 'band', fs=SR, output='sos'), k) * np.exp(-np.arange(len(k)) / SR / .035)
    clips.append(('gear', 0, k / np.abs(k).max() * .8))
    # partida: arranque girando (gravado bem mais baixo que o motor, então sobe) e o motor pegando; termina sumindo por cima da marcha lenta
    s = load('090912-003.mp3', SR)[int(.04 * SR):int(1.95 * SR)]; t = np.arange(len(s)) / SR; catch = 1.0; rms = lambda y: np.sqrt((y ** 2).mean())
    boost = min(12, .22 * rms(s[t > catch + .1]) / rms(s[(t > .15) & (t < catch - .05)])); s = s * np.interp(t, [catch - .04, catch], [boost, 1]) * np.interp(t, [0, .01, 1.4, t[-1]], [0, 1, 1, 0])
    clips.append(('start', 0, np.tanh(s / rms(s[t > catch]) * .2))); print(f'partida: arranque x{boost:.1f}')
    # pneu: trecho estável, com o fim fundido no começo
    s = load('screeching-tires-3.ogg', SR); a, n, fade = int(.25 * SR), int(1.05 * SR), int(.3 * SR); y = s[a:a + n + fade].copy(); y /= np.sqrt(gaussian_filter1d(y ** 2, SR * .12)); w = np.linspace(0, np.pi / 2, fade)
    y[:fade] = y[:fade] * np.sin(w) + y[n:] * np.cos(w); clips.append(('skid', 0, y[:n] * .16))
    out, meta, pos = [], [], 0
    for kind, hz, y in clips: y = np.clip(y, -1, 1); out.append(y); meta.append({'kind': kind, 'hz': round(hz, 4), 'start': pos, 'length': len(y)}); pos += len(y)
    wavfile.write(ROOT / 'assets/moto.wav', SR, (np.concatenate(out) * 32767).astype(np.int16))
    (ROOT / 'assets/moto.json').write_text(json.dumps({'rate': SR, 'source': 'motor: dklon, "Engines - Startup, Idle & Rev", opengameart.org, CC BY-SA 3.0; pneu: Joseph Sardin, bigsoundbank.com, CC0', 'clips': meta})); print(pos / SR, 's')

if __name__ == '__main__': main()
