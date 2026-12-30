// Polícia: quanto o jogador é procurado, quem é mandado atrás dele e como cada policial age a pé. Sem Three.js.
import { clamp } from './geo.js';
import { ve } from './armas.js';
import { hyp, vaiPara, wrap } from './gente.js';

/** Quanto cada crime esquenta. Sem ninguém por perto, vale só uma parte. */
export const CRIMES = { tiro: 5, soco: 6, ferir: 8, matar: 32, atropelar: 26, roubar: 22, batida: 10, ferirPolicial: 36, matarPolicial: 75, explosao: 45 };
export const ESTRELAS = [22, 70, 150, 270, 430], TETO = 560; // calor de cada estrela
export const TROPA = [0, 1, 2, 3, 4, 5]; // viaturas ao mesmo tempo, por estrela
const SOZINHO = .3, SOME = 9, SOME_MAIS = 4; // peso sem testemunha; s fora de vista até desistirem, mais isto por estrela

export function procurado() {
  const m = { calor: 0, estrelas: 0, some: 0, visto: false, onde: null,
    get prazo() { return SOME + SOME_MAIS * m.estrelas; },
    crime(tipo, { visto = true, em } = {}) { m.calor = Math.min(TETO, m.calor + CRIMES[tipo] * (visto ? 1 : SOZINHO)); const n = ESTRELAS.filter(v => m.calor >= v).length; if (n >= m.estrelas) { const subiu = n > m.estrelas; m.estrelas = n; if (n && em) m.onde = { x: em.x, z: em.z }; if (visto) m.some = 0; return subiu; } return false; },
    limpa() { m.calor = m.estrelas = m.some = 0; m.onde = null; },
    /** visto: algum policial enxerga o jogador agora. Devolve 'escapou' quando desistem. */
    passo(dt, visto, em) { if (!m.estrelas) { m.calor = Math.max(0, m.calor - 1.2 * dt); return null; } m.visto = visto; if (visto) { m.some = 0; m.onde = { x: em.x, z: em.z }; return null; } if ((m.some += dt) > m.prazo) { m.limpa(); return 'escapou'; } return null; } };
  return m;
}

/**
 * Um policial a pé. alvo: { x, y, z, v, dentro } (dentro: em veículo); nivel: estrelas; onde: último lugar em que o viram.
 * Devolve avisos: { n: 'tiro', acertou, dano }, { n: 'preso' }, { n: 'parado' }.
 */
export function passoPolicial(p, { alvo, nivel, onde, env, random = Math.random }, dt) {
  const av = []; if (p.cai) return av; if ((p.olho = (p.olho ?? random() * .3) - dt) <= 0) { p.olho = .28; const d = hyp(p, alvo); p.ve = d < 75 && (d < 6 || ve(p, alvo, env.parede)); } p.espera = (p.espera ?? .8 + random() * .6) - dt;
  const d = hyp(p, alvo), quer = Math.atan2(alvo.x - p.x, alvo.z - p.z); p.yaw = quer; p.pitch = Math.atan2(alvo.y + 1.15 - p.y - 1.4, Math.max(1, d)); p.arma = nivel > 1 && p.ve && d < 45; let anda = 0, para = quer;
  if (!p.ve) { const o = onde ?? alvo, e = hyp(p, o); para = Math.atan2(o.x - p.x, o.z - p.z); anda = e > 2.5 ? 4 : 0; if (!anda) { para = p.ronda ??= random() * 6; if ((p.gira = (p.gira ?? 0) - dt) < 0) { p.gira = 2 + random() * 2; p.ronda = random() * 6.28; } anda = 1.3; } }
  else if (nivel <= 1) anda = d > 1.15 ? (d > 5 ? 4.9 : 3.4) : 0; else anda = d > (p.gosta ??= 7 + random() * 9) ? 3.6 : 0;
  if (anda) vaiPara(p, para, anda, env, dt); else { p.v += (0 - p.v) * Math.min(1, 10 * dt); p.h += wrap(quer - p.h) * Math.min(1, 9 * dt); } p.vx = Math.sin(p.rumoA ?? p.h) * p.v; p.vz = Math.cos(p.rumoA ?? p.h) * p.v;
  if (nivel <= 1 && p.ve && d < 1.6 && !alvo.dentro) { p.prende = (p.prende ?? 0) + dt * (alvo.v < 1 ? 1 : .35); if (p.prende > 1.5) { p.prende = 0; av.push({ n: 'preso' }); } } else p.prende = Math.max(0, (p.prende ?? 0) - dt);
  if (p.arma && p.espera <= 0 && p.dor < .3) { p.espera = .55 + random() * .8 - Math.min(.3, nivel * .05); const chance = clamp(.62 - d * .013 - Math.min(.3, alvo.v * .02) - (alvo.dentro ? .12 : 0), .06, .6); av.push({ n: 'tiro', acertou: random() < chance, dano: 5 + random() * 5 }); }
  return av;
}
