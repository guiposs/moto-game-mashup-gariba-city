// Som da moto. Partida, motor e pneu são gravações; o vento é ruído filtrado. Motor: laços gravados de uma moto de verdade (tools/build_sound.py), misturados conforme o giro e o acelerador, com câmbio de 5 marchas.
import { clamp } from './geo.js';

const TOP = [8, 13, 18.5, 24, 31]; // m/s em que cada marcha chega ao giro de troca
const IDLE = 930, UP = 3700, DOWN = 1750, SHIFT = .24; // rpm de marcha lenta, de subir e de reduzir; duração da troca (s)
const VOLUME = .44, WIND = .35, SKID = .7; // motor, vento e pneu
export const CATCH = .92; // s do toque na tecla até o motor pegar

/** Câmbio automático: step({ v, gas, brake, dt }) → { rpm, gear, load 0..1, shifted }. */
export function gearbox() {
  const g = { gear: 1, rpm: IDLE, load: 0, hold: 0, shifted: 0 };
  g.step = ({ v, gas, brake, dt }) => {
    const av = Math.abs(v), at = n => UP * av / TOP[n - 1]; g.shifted = 0; g.hold -= dt;
    if (g.hold <= 0) {
      if (gas && g.gear < 5 && at(g.gear) > UP) g.shifted = 1;
      else if (g.gear > 1 && at(g.gear) < DOWN + (brake ? 450 : 0) && at(g.gear - 1) < UP * .85) g.shifted = -1; // freando, reduz mais cedo
      if (g.shifted) { g.gear += g.shifted; g.hold = SHIFT; }
    }
    const shifting = g.hold > 0, slip = g.gear === 1 && gas ? IDLE + 1150 * clamp(1 - av / 9, 0, 1) : IDLE; // embreagem patinando na arrancada
    const blip = shifting && g.hold > SHIFT * .4 && g.lastDown ? 350 : 0; if (g.shifted) g.lastDown = g.shifted < 0;
    g.rpm += (clamp(Math.max(slip, at(g.gear)) + blip, IDLE, UP * 1.12) - g.rpm) * (1 - Math.exp(-dt / (shifting ? .075 : .05)));
    g.load += ((gas && !shifting ? 1 : 0) - g.load) * (1 - Math.exp(-dt / (gas ? .05 : .09))); // corta na troca de marcha
    return g;
  };
  return g;
}

/** ctx: AudioContext (ou Offline, nos testes); wav: ArrayBuffer; meta: moto.json. */
export async function createEngine(ctx, wav, meta) {
  const audio = await ctx.decodeAudioData(wav), data = audio.getChannelData(0), k = audio.sampleRate / meta.rate, box = gearbox();
  const clip = c => { const a = Math.round(c.start * k), n = Math.round(c.length * k), b = ctx.createBuffer(1, n, audio.sampleRate); b.copyToChannel(data.subarray(a, a + n), 0); return b; };
  const master = ctx.createGain(), bus = ctx.createGain(), out = ctx.createDynamicsCompressor(), drive = ctx.createWaveShaper(), tone = ctx.createBiquadFilter(), body = ctx.createBiquadFilter(), sub = ctx.createBiquadFilter();
  // A gravação tem 90% da energia abaixo de 250 Hz, que caixa pequena não toca: antes da saturação saem uns graves e sobem o ronco do escape (médios) e a batida das peças (agudos)
  const eq = (type, f, g, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = g; b.Q.value = q; return b; }, entrada = eq('highpass', 48, 0), ronco = eq('peaking', 520, 13, .55), pecas = eq('highshelf', 1700, 11);
  entrada.connect(eq('lowshelf', 170, -8)).connect(ronco).connect(pecas).connect(drive);
  drive.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 3.4) / Math.tanh(3.4)); tone.type = 'lowpass'; tone.Q.value = .4; body.type = 'lowshelf'; body.frequency.value = 130; body.gain.value = 3; sub.type = 'highpass'; sub.frequency.value = 34;
  drive.connect(tone).connect(body).connect(sub).connect(master).connect(bus).connect(out).connect(ctx.destination); master.gain.value = 0;
  const start = ctx.currentTime + .02, one = kind => clip(meta.clips.find(c => c.kind === kind)), voices = meta.clips.filter(c => c.hz).map(c => {
    const src = ctx.createBufferSource(), gain = ctx.createGain(); src.buffer = clip(c); src.loop = true; gain.gain.value = 0; src.playbackRate.value = IDLE / 120 / c.hz; src.connect(gain).connect(entrada); src.start(start); return { ...c, src, gain };
  }), clunk = one('gear');
  { const s = ctx.createBufferSource(); s.buffer = one('start'); s.playbackRate.value = 1 / CATCH; s.connect(bus); s.start(start); } // o motor pega 1,0 s depois do início da gravação
  const looped = (buffer, ...chain) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; s.loop = true; g.gain.value = 0; [s, ...chain, g, bus].reduce((a, b) => a.connect(b)); s.start(start); return { s, g: g.gain }; };
  const noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate), nd = noise.getChannelData(0); { let l = 0; for (let i = 0; i < nd.length; i++) nd[i] = (l = l * .97 + (Math.random() * 2 - 1) * .24); } // ruído grave; ponytail: emenda sem fusão, inaudível em ruído
  const whoosh = ctx.createBiquadFilter(), cut = ctx.createBiquadFilter(); whoosh.type = 'lowpass'; cut.type = 'highpass'; cut.frequency.value = 90; whoosh.Q.value = .6;
  const wind = looped(noise, cut, whoosh), skid = looped(one('skid')); let gust = 0;
  // peso de cada laço numa família ordenada por giro: potência constante entre os dois vizinhos
  const blend = (list, hz) => { const w = new Map(); let i = 0; while (i < list.length - 2 && hz > list[i + 1].hz) i++; const [a, b] = [list[i], list[i + 1]], t = clamp(Math.log(hz / a.hz) / Math.log(b.hz / a.hz), 0, 1); w.set(a, Math.cos(t * Math.PI / 2)); w.set(b, Math.sin(t * Math.PI / 2)); return w; };
  const family = kind => voices.filter(q => q.kind === 'idle' || q.kind === kind), on = family('on'), off = family('off'); let rough = 0, muted = false, geral = 1, antes = 0, pipoca = 0;
  return {
    box, master, bus, saida: out, loops: voices.map(q => ({ kind: q.kind, hz: q.hz, buffer: q.src.buffer })), // os laços gravados, para as outras motos
    /** Pancada seca (pouso ou batida): grave que cai de tom + estalo abafado + chacoalho das peças. power 0..1 */
    thump(power) {
      const p = Math.min(1, power), t = ctx.currentTime, env = (peak, at, decay) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(peak, t + at + .004); g.gain.exponentialRampToValueAtTime(1e-4, t + at + decay); g.connect(bus); return g; };
      const o = ctx.createOscillator(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .13); o.connect(env(.2 + .45 * p, 0, .35 + .25 * p)); o.start(t); o.stop(t + .7);
      const play = (b, rate, f, peak, at, decay) => { const s = ctx.createBufferSource(), k = ctx.createBiquadFilter(); s.buffer = b; s.playbackRate.value = rate; k.type = 'lowpass'; k.frequency.value = f; s.connect(k).connect(env(peak, at, decay)); s.start(t + at); s.stop(t + at + .4); };
      play(noise, 1.6, 900, .4 + .8 * p, 0, .2); play(clunk, .8, 2600, .3 + .5 * p, .02, .4); if (p > .4) play(clunk, 1.15, 4000, .35 * p, .11, .35); // pneu; suspensão; peças
    },
    toggle() { muted = !muted; return muted; }, volume(v) { geral = v; },
    /** Tocado de vez em quando ao cortar o acelerador em giro alto: o escape estoura. Quem dá o som é sons.js. */
    estouro: null,
    update(state, t = ctx.currentTime) {
      const lit = t >= start + CATCH && !state.off, g = box.step(lit ? state : { ...state, gas: false }), fast = Math.min(Math.abs(state.v) / 30, 1.1); if (g.shifted) { const s = ctx.createBufferSource(), q = ctx.createGain(); s.buffer = clunk; s.playbackRate.value = g.shifted > 0 ? 1 : .88; q.gain.value = .22; s.connect(q).connect(master); s.start(t); }
      rough += (Math.random() - .5) * .012 - rough * .15; // motor nenhum gira perfeitamente igual
      const hz = g.rpm / 120 * (1 + rough), rev = clamp((g.rpm - IDLE) / (UP - IDLE), 0, 1), sound = 6.1 + (hz - IDLE / 120) * .42, a = blend(on, sound), b = blend(off, sound), set = (p, v, tau) => p.setTargetAtTime(v, t, tau);
      for (const q of voices) { set(q.src.playbackRate, hz / q.hz, .012); set(q.gain.gain, (a.get(q) ?? 0) * Math.sqrt(g.load) + (b.get(q) ?? 0) * Math.sqrt(1 - g.load) * .8, .02); } // mesma constante em todos: seguem em fase
      set(tone.frequency, 3400 + 2600 * rev + 6500 * g.load, .03); set(ronco.gain, 9 + 6 * g.load, .05); set(pecas.gain, 11 - 5 * rev + 2 * g.load, .08); set(master.gain, lit ? VOLUME * (.62 + .2 * rev + .18 * g.load) : 0, t < start + CATCH + 1 || state.off ? .25 : .04); set(bus.gain, muted ? 0 : geral, .03);
      gust += (Math.random() - .5) * .06 - gust * .02; set(wind.g, WIND * fast ** 2 * clamp(1 + gust, .6, 1.4), .12); set(whoosh.frequency, 250 + 1500 * fast * (1 + gust * .5), .12); // rajadas
      set(skid.g, state.skid ? SKID * clamp(Math.abs(state.v) / 14, .45, 1) : 0, state.skid ? .025 : .05); set(skid.s.playbackRate, .88 + .3 * fast, .06); // o canto desce conforme a moto para
      if (lit && antes > .7 && g.load < .5 && rev > .5) pipoca = .5 + rev * .5; antes = g.load; if (pipoca > 0 && lit) { pipoca -= state.dt; if (Math.random() < 9 * state.dt) this.estouro?.(.25 + Math.random() * .5 * rev); }
      return g;
    },
  };
}
