// Quem anda a pé fora das faixas da avenida: o jogador, os pedestres da Buarque, quem foge de um tiro e a vítima da missão. Sem Three.js; a polícia está em policia.js e o desenho em boneco.js.
import { clamp } from './geo.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const PASSO = 1.2, CORRE = 4.4, CALCADA_T = 6.6; // andar e correr (m/s); meio da calçada da Buarque, a partir do eixo (m)
export const JOGADOR = { anda: 2.1, corre: 5.2, mira: 3.1, raio: .3 };

export const pessoa = o => ({ tipo: 'civil', x: 0, y: 0, z: 0, h: 0, v: 0, vx: 0, vz: 0, vida: 60, max: 60, foge: 0, cai: null, dor: 0, idade: 0, ...o });

/** O jogador a pé. ordem: { frente, lado, corre, mirando }; frente e lado de -1 a 1, em relação à câmera (lado: + esquerda). env: { bate(p, r), chao(x, z) }. */
export function andaPe(eu, { frente = 0, lado = 0, corre = false, mirando = false }, env, dt) {
  const l = Math.max(1, Math.hypot(frente, lado)), sx = Math.sin(eu.yaw), cx = Math.cos(eu.yaw), max = mirando ? JOGADOR.mira : corre ? JOGADOR.corre : JOGADOR.anda, k = Math.min(1, 10 * dt), x0 = eu.x, z0 = eu.z;
  eu.vx += ((sx * frente + cx * lado) / l * max - eu.vx) * k; eu.vz += ((cx * frente - sx * lado) / l * max - eu.vz) * k; eu.x += eu.vx * dt; eu.z += eu.vz * dt; env.bate(eu, JOGADOR.raio);
  if (dt) eu.v += (Math.min(JOGADOR.corre, Math.hypot(eu.x - x0, eu.z - z0) / dt) - eu.v) * Math.min(1, 18 * dt); eu.y = env.chao(eu.x, eu.z);
}

/** Vaivém (e fuga) pela calçada da Buarque. p.s não é guardado: vem de onde a pessoa está. p.lado: 1 leste, -1 oeste; p.rumo: ±1 ao longo da rua; p.de e p.ate: até onde vai passeando. */
export function andaEixo(p, C, env, dt) {
  if (!dt) return; const x0 = p.x, z0 = p.z, s = C.at([x0, z0]), foge = p.foge > 0; p.b ??= CALCADA_T; p.preso ??= 0;
  if (!foge) { if (s > p.ate) p.rumo = -1; if (s < p.de) p.rumo = 1; if (p.para > 0) p.para -= dt; }
  const q = C.P(s + p.rumo * 1.6, p.b * p.lado), dir = Math.atan2(q[0] - x0, q[1] - z0), quer = (foge ? (p.corre ?? CORRE) * (1 - .4 * (1 - p.vida / p.max)) : p.para > 0 ? 0 : p.passo ?? PASSO) * (p.dor > .3 ? .25 : 1); // ferido corre menos
  p.v += clamp(quer - p.v, -9 * dt, 7 * dt); if (p.para > 0 && !foge) { p.y = env.chao(p.x, p.z); return; } p.h += wrap(dir - p.h) * Math.min(1, 9 * dt);
  const k = p.v * Math.max(.15, Math.cos(wrap(dir - p.h))) * dt; p.x += Math.sin(dir) * k; p.z += Math.cos(dir) * k; env.bate(p, .28); // devagar enquanto se vira
  p.preso = Math.hypot(p.x - x0, p.z - z0) < k * .5 ? p.preso + dt : 0; if (p.preso > .3) { p.b = p.b > 6 ? 5.6 : 7.2; p.preso = 0; if ((p.volta = (p.volta ?? 0) + 1) > 4 && !foge) { p.rumo *= -1; p.volta = 0; } } else if (Math.abs(p.b - CALCADA_T) > .01 && !p.preso) p.b += clamp(CALCADA_T - p.b, -.4 * dt, .4 * dt); // contorna o que estiver no caminho
  p.y = env.chao(p.x, p.z);
}

/** Direção livre mais perto da desejada (rad), olhando `l` metros à frente. */
export function rumoLivre(p, quer, env, l = 1.7) { for (const d of [0, .45, -.45, .95, -.95, 1.5, -1.5, 2.2, -2.2]) { const a = quer + d * (p.mao ?? 1); let ok = true; for (const k of [.55, 1]) { const q = { x: p.x + Math.sin(a) * l * k, z: p.z + Math.cos(a) * l * k }; if (env.bate(q, .26)) { ok = false; break; } } if (ok) { if (d) p.mao = Math.sign(d * (p.mao ?? 1)) || 1; return a; } } return quer + Math.PI; }
/** Vai para um lado a tal velocidade, desviando do que é sólido. */
export function vaiPara(p, quer, vel, env, dt) {
  if ((p.pensa = (p.pensa ?? 0) - dt) <= 0) { p.pensa = .18; p.rumoA = rumoLivre(p, quer, env); } const x0 = p.x, z0 = p.z, a = p.rumoA ?? quer; p.v += clamp((p.dor > .3 ? vel * .3 : vel) - p.v, -10 * dt, 7 * dt); p.h += wrap(a - p.h) * Math.min(1, 9 * dt); const k = p.v * Math.max(.1, Math.cos(wrap(a - p.h))) * dt;
  p.x += Math.sin(a) * k; p.z += Math.cos(a) * k; env.bate(p, .28); p.y = env.chao(p.x, p.z); return Math.hypot(p.x - x0, p.z - z0) > k * .4;
}
/** Quem não está na calçada da Buarque: foge do perigo e, passado o susto, fica parado ou anda sem rumo. */
export function andaSolto(p, env, dt) { if (p.foge > 0 && p.medo) { const a = Math.atan2(p.x - p.medo.x, p.z - p.medo.z); vaiPara(p, a + Math.sin(p.idade * .7 + (p.x % 3)) * .5, (p.corre ?? CORRE) * (1 - .4 * (1 - p.vida / p.max)), env, dt); } else { p.anda ??= p.h; if ((p.muda = (p.muda ?? 3) - dt) < 0) { p.muda = 3 + Math.random() * 6; p.anda += (Math.random() - .5) * 2; } vaiPara(p, p.anda, PASSO, env, dt); p.anda = p.rumoA ?? p.anda; } }

/** Para onde o corpo cai: longe do golpe ou, sem espaço, para um lado livre. A cabeça fica no rumo (ux, uz). voa: m/s, se foi arremessado. */
export function tomba(p, dx, dz, env, voa = 0) {
  const l = Math.hypot(dx, dz) || 1, base = Math.atan2(dx / l, dz / l), y = env.chao(p.x, p.z), livre = a => [.9, 1.75].every(k => { const q = { x: p.x + Math.sin(a) * k, z: p.z + Math.cos(a) * k }; return !env.bate(q, .2) && Math.abs(env.chao(q.x, q.z) - y) < .35; });
  const a = [0, .8, -.8, 1.57, -1.57, 2.4, -2.4, 3.1].map(d => base + d).find(livre) ?? base, ux = Math.sin(a), uz = Math.cos(a), costas = Math.sin(p.h) * ux + Math.cos(p.h) * uz < 0;
  p.cai = { ux, uz, costas, h: Math.atan2(costas ? -ux : ux, costas ? -uz : uz), ladeira: Math.atan((env.chao(p.x + ux * 1.6, p.z + uz * 1.6) - y) / 1.6), t: 0, voa }; p.v = p.vx = p.vz = 0;
}
/** Tira vida. Devolve 'matou' ou 'feriu'. */
export function fere(p, dano, dx, dz, env, voa = 0) { if (p.cai) return null; p.vida -= dano; p.dor = 1; p.golpe = { dx, dz }; if (p.vida > 0) return 'feriu'; p.vida = 0; tomba(p, dx, dz, env, voa); return 'matou'; }
/** Relógio de cada um: dor passa, corpo arremessado escorrega. */
export function vive(p, env, dt) { p.idade += dt; p.dor = Math.max(0, p.dor - 2.6 * dt); if (p.foge > 0) p.foge -= dt; const c = p.cai; if (c) { c.t += dt; if (c.voa > .2) { p.x += c.ux * c.voa * dt; p.z += c.uz * c.voa * dt; env.bate(p, .3); c.voa *= Math.exp(-2.4 * dt); p.y = env.chao(p.x, p.z); } } }
export { hyp, wrap };
