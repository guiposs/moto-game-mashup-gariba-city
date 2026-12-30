// Sons do jogo a pé e nos carros: tiros, impactos, passos, batidas, sirene, motor de carro e a rua ao fundo. Gravações CC0 montadas por tools/build_sons.py (assets/sons_LICENSE.md).
// Cada som tem lugar no mundo: some e abafa com a distância, chega atrasado e volta nas fachadas (o eco é uma resposta de rua feita aqui).
import { clamp } from './geo.js';

const SOM = 343, ECO = { pistola: .55, policia: .55, smg: .4, escopeta: .7, explosao: .8, batida: .3, buzina: .25, grito: .3, sirene: .2 }; // m/s; quanto de cada som volta das fachadas
const PERTO = { pistola: 16, policia: 16, smg: 14, escopeta: 20, explosao: 40, batida: 12, sirene: 14, buzina: 10, grito: 9 }; // m até onde soa em volume cheio (os outros: 4)
const VOLUME = { pistola: 1, policia: .9, smg: .85, escopeta: 1.15, explosao: 1.3, passo: .16, capsula: .13, recarga: .4, bomba: .45, vazio: .4, soco: .7, vulto: .3, carne: .6, corpo: .5, parede: .4, lata: .45, batida: .8, porta: .5, partida: .4, buzina: .45, grito: .35, susto: .35, dinheiro: .5, compra: .5, ponto: .5, estouro: .5, vitoria: .5, derrota: .45, tampa: .5, serve: .4, gole: .45, brinde: .4, rala: .6 };

/** Resposta de uma rua entre fachadas: poucos ecos fortes, um de cada lado, e uma cauda curta que perde os agudos. */
function rua(ctx) {
  const T = 1.7, n = ctx.sampleRate * T | 0, b = ctx.createBuffer(2, n, ctx.sampleRate); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const c of [0, 1]) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate, k = Math.exp(-t * 3.4) * Math.min(1, t / .03), a = Math.exp(-t * 2.2); lp += ((r() * 2 - 1) - lp) * (.12 + .5 * a); d[i] = lp * k * .055; }
    for (const [t, g] of c ? [[.031, .5], [.074, .34], [.118, .26], [.19, .17], [.31, .1]] : [[.022, .55], [.058, .36], [.097, .28], [.165, .19], [.27, .12]]) { const a = t * ctx.sampleRate | 0; let l = 0; for (let i = 0; i < 260; i++) { l += ((r() * 2 - 1) - l) * .55; d[a + i] += l * g * .42 * Math.exp(-i / 60); } } }
  return b;
}

/** Sons feitos por conta, sem gravação: fim de missão, garrafa, copo, gole e a moto raspando no chão. */
function feitos(ctx) {
  const sr = ctx.sampleRate, faz = (s, f) => { const b = ctx.createBuffer(1, sr * s | 0, sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / sr, i); return [b]; }, sen = (f, t) => Math.sin(2 * Math.PI * f * t), chi = () => Math.random() * 2 - 1, env = (t, a, c) => t < 0 ? 0 : Math.min(1, t / a) * Math.exp(-t * c);
  const nota = (t, t0, f, dura, v = 1) => { const u = t - t0; if (u < 0 || u > dura + .8) return 0; const e = Math.min(1, u / .012) * (u < dura ? 1 : Math.exp(-(u - dura) * 7)) * (.55 + .45 * Math.exp(-u * 5)), vib = 1 + .004 * sen(5.6, u) * Math.min(1, u * 3); let y = 0; for (let h = 1; h < 8; h++) y += sen(f * h * vib, u) / h ** 1.25 * (h % 2 ? 1 : .7) * Math.exp(-h * u * .5); return y * e * v; }; // metais simples
  const vit = [[0, 392, .1], [.13, 523.25, .1], [.26, 659.25, .1], [.39, 783.99, .34], [.8, 698.46, .13], [.97, 783.99, .13], [1.14, 1046.5, 1.1]], cama = [[.39, 261.63, .36], [.39, 329.63, .36], [.8, 349.23, .3], [.8, 440, .3], [1.14, 261.63, 1.1], [1.14, 392, 1.1], [1.14, 659.25, 1.1], [1.14, 130.81, 1.1]], der = [[0, 392, .2], [.24, 369.99, .2], [.48, 349.23, .2], [.72, 311.13, .9]], cd = [[.72, 155.56, .9], [.72, 233.08, .9]]; let lp = 0, lp2 = 0, fr = 0;
  return {
    vitoria: faz(3.1, t => Math.tanh((vit.reduce((a, [q, f, d]) => a + nota(t, q, f, d, .3), 0) + cama.reduce((a, [q, f, d]) => a + nota(t, q, f, d, .13), 0)) * 1.1) * .8), derrota: faz(2.6, t => Math.tanh(der.reduce((a, [q, f, d]) => a + nota(t, q, f, d, .3), 0) + cd.reduce((a, [q, f, d]) => a + nota(t, q, f, d, .16), 0)) * .7),
    tampa: faz(.6, t => { const c = chi(); lp += (c - lp) * .5; return (c - lp) * env(t - .015, .004, 13) * .7 + sen(1900 * Math.exp(-t * 20), t) * env(t, .001, 60) * .8 + sen(5200, t) * env(t - .28, .001, 30) * .12 + sen(7100, t) * env(t - .37, .001, 34) * .08; }), // chiado e a tampinha
    serve: faz(1.7, t => { const c = chi(); lp2 += (c - lp2) * .22; if (Math.random() < .004) fr = 420 + Math.random() * 500 + t * 260; return (lp2 * .5 + sen(fr, t) * .16 * Math.random()) * Math.min(1, t / .1) * Math.min(1, (1.7 - t) / .25); }), gole: faz(.75, t => [.05, .34].reduce((a, q) => a + sen(190 + 240 * Math.max(0, t - q) * 6 * Math.exp(-(t - q) * 9), t) * env(t - q, .012, 24), 0) * .8 + chi() * env(t, .05, 9) * .03),
    brinde: faz(1.3, t => (sen(2350, t) + .6 * sen(3820, t) + .35 * sen(5610, t)) * env(t, .001, 5.5) * .28), rala: faz(1.1, t => { const c = chi(); lp += (c - lp) * .35; return (c - lp) * (.5 + .5 * Math.abs(sen(23, t) * sen(61, t))) * Math.exp(-t * 2.6) * .55 + sen(740, t) * sen(97, t) * Math.exp(-t * 5) * .12; }),
  };
}

export async function createSons(ctx, saida, camera) {
  const pacote = async n => { const [w, m] = await Promise.all([fetch(`./assets/${n}.wav`).then(r => r.arrayBuffer()), fetch(`./assets/${n}.json`).then(r => r.json())]), a = await ctx.decodeAudioData(w), out = {}; for (const c of m.clips) { const i = Math.round(c.em * a.sampleRate), l = Math.round(c.dura * a.sampleRate), b = ctx.createBuffer(1, l, a.sampleRate); b.copyToChannel(a.getChannelData(0).subarray(i, i + l), 0); (out[c.nome] ??= []).push(b); } return out; };
  const [um, lacos] = await Promise.all([pacote('sons'), pacote('sons_lacos')]), ultimo = Object.assign(um, feitos(ctx)) && {}, fundo = ctx.createGain(), eco = ctx.createConvolver(), ecoG = ctx.createGain(), seco = ctx.createGain(); eco.normalize = false; eco.buffer = rua(ctx); ecoG.gain.value = .8; eco.connect(ecoG).connect(seco); seco.connect(saida); let vivos = 0;
  { const s = ctx.createBufferSource(); s.buffer = lacos.rua[0]; s.loop = true; fundo.gain.value = .05; s.connect(fundo).connect(seco); s.start(); } // a cidade, bem baixinho
  const onde = p => { const e = camera.matrixWorld.elements, dx = p.x - camera.position.x, dz = p.z - camera.position.z, d = Math.max(.5, Math.hypot(dx, dz)); return { d, pan: clamp((dx * e[0] + dz * e[2]) / d * .8, -1, 1) * Math.min(1, d / 3) }; };
  const cadeia = (nome, p) => { const pan = ctx.createStereoPanner(), far = ctx.createBiquadFilter(), g = ctx.createGain(), e = ctx.createGain(); far.type = 'lowpass'; far.connect(g).connect(pan).connect(seco); g.connect(e).connect(eco); const poe = (vol, tau) => { const { d, pan: q } = p ? onde(p) : { d: 1, pan: 0 }, c = PERTO[nome] ?? 4, v = vol * Math.min(1, c / d) * clamp((c * 14 - d) / (c * 4), 0, 1), f = 700 + 19000 * Math.exp(-d / 60), t = ctx.currentTime; if (tau) { g.gain.setTargetAtTime(v, t, tau); pan.pan.setTargetAtTime(q, t, tau); far.frequency.setTargetAtTime(f, t, tau); } else { g.gain.value = v; pan.pan.value = q; far.frequency.value = f; } e.gain.value = (ECO[nome] ?? .12) * (1 + Math.min(1, d / 60)); return { v, d }; }; return { far, g, pan, e, poe }; };
  return {
    lacos, ambiente(on) { fundo.gain.setTargetAtTime(on ? .05 : 0, ctx.currentTime, .2); }, volume(v) { seco.gain.setTargetAtTime(v, ctx.currentTime, .05); },
    /** p: { x, z } no mundo; sem p, soa junto do ouvido. */
    toca(nome, p = null, { vol = 1, tom = 1, atraso = 0 } = {}) {
      const l = um[nome === 'ponto' ? 'dinheiro' : nome]; if (!l || vivos > 40) return; let i = Math.random() * l.length | 0; if (l.length > 1 && i === ultimo[nome]) i = (i + 1) % l.length; ultimo[nome] = i; // nunca o mesmo duas vezes seguidas
      const c = cadeia(nome, p), { v, d } = c.poe((VOLUME[nome] ?? .5) * vol); if (v < .004) return; const s = ctx.createBufferSource(); s.buffer = l[i]; s.playbackRate.value = tom * (.96 + Math.random() * .08); s.connect(c.far); vivos++; s.onended = () => { vivos--; for (const q of [c.far, c.g, c.pan]) q.disconnect(); setTimeout(() => c.e.disconnect(), 2000); }; s.start(ctx.currentTime + atraso + (p ? Math.max(0, d - 4) / SOM : 0));
    },
    /** Som contínuo, preso a um lugar que se mexe: { poe(vol, tom), para() }. */
    laco(nome, p) { const c = cadeia(nome, p), s = ctx.createBufferSource(); s.buffer = lacos[nome][0]; s.loop = true; c.g.gain.value = 0; s.connect(c.far); s.start(0, Math.random() * s.buffer.duration); let morto = false; return { poe(vol, tom = 1, lugar) { if (lugar) Object.assign(p, lugar); c.poe(vol, .06); s.playbackRate.setTargetAtTime(tom, ctx.currentTime, .05); }, para() { if (morto) return; morto = true; c.g.gain.setTargetAtTime(0, ctx.currentTime, .08); setTimeout(() => { s.stop(); c.pan.disconnect(); c.e.disconnect(); }, 500); } }; },
    /** Motor do carro que o jogador dirige: gravação de um motor de 4 tempos, com câmbio. */
    motor() {
      const s = ctx.createBufferSource(), s2 = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain(), g2 = ctx.createGain(), e = ctx.createGain(); s.buffer = s2.buffer = lacos.carro[0]; s.loop = s2.loop = true; lp.type = 'lowpass'; hp.type = 'highpass'; hp.frequency.value = 55; g.gain.value = 0; g2.gain.value = .5; e.gain.value = .1; s.connect(lp); s2.connect(g2).connect(lp); lp.connect(hp).connect(g).connect(seco); g.connect(e).connect(eco); s.start(); s2.start(0, 1.3); let marcha = 1, giro = 850;
      return { passo(c, gas, dt) { const v = Math.abs(c.v), tops = [0, 9, 16, 25, 60]; if (v > tops[marcha] && marcha < 4) marcha++; else if (marcha > 1 && v < tops[marcha - 1] * .72) marcha--; const quer = clamp(850 + (gas ? 500 : 0) + v / [1, 9, 16, 25, 40][marcha] * 3900, 850, 5600); giro += (quer - giro) * Math.min(1, 9 * dt); const k = (giro - 850) / 4750, t = ctx.currentTime; for (const q of [s, s2]) q.playbackRate.setTargetAtTime((.62 + 1.75 * k) * (q === s2 ? 1.006 : 1), t, .03); lp.frequency.setTargetAtTime(600 + 2600 * k + (gas ? 2200 : 0), t, .05); g.gain.setTargetAtTime(c.vida <= 0 ? 0 : .13 + .12 * k + (gas ? .1 : 0), t, .05); },
        para() { g.gain.setTargetAtTime(0, ctx.currentTime, .15); setTimeout(() => { s.stop(); s2.stop(); g.disconnect(); e.disconnect(); }, 900); } };
    },
    eco,
  };
}
