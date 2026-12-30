// Armas e pontaria. Só regra, sem Three.js: quem desenha é boneco.js, quem toca o som é sons.js.
import { clamp } from './geo.js';

/** dano por projétil; cada: s entre tiros; pente: tiros até recarregar; abre: abertura (rad); balas: projéteis por tiro; longe: alcance (m); cai: a partir de quantos metros perde força. */
export const ARMAS = {
  maos: { nome: 'Mãos', dano: 16, cada: .42, longe: 1.5, corpo: true, som: 'soco' },
  pistola: { nome: 'Pistola', dano: 22, cada: .24, pente: 12, recarga: 1.3, abre: .008, longe: 90, cai: 35, som: 'pistola', coice: .018, preco: 250, caixa: 36, bala: 60 },
  smg: { nome: 'Submetralhadora', dano: 12, cada: .085, pente: 30, recarga: 1.7, abre: .028, longe: 80, cai: 22, auto: true, som: 'smg', coice: .009, preco: 900, caixa: 90, bala: 120 },
  escopeta: { nome: 'Escopeta', dano: 11, cada: .85, pente: 6, recarga: 2.2, abre: .065, balas: 8, longe: 45, cai: 9, som: 'escopeta', coice: .05, preco: 700, caixa: 18, bala: 90 },
};
export const ORDEM = Object.keys(ARMAS);
export const CORPO = { raio: .27, pe: .1, topo: 1.62, cabeca: 1.42 }; // cápsula de quem está em pé (m); acima de `cabeca` o tiro vale mais
export const CABECA = 1.6;

/** Distância, ao longo do raio o + d·k (d unitário), até o corpo em pé sobre p { x, y, z }; null se passa ao lado. */
export function acerta(o, d, p) {
  const { raio, pe, topo } = CORPO, wx = o[0] - p.x, wz = o[2] - p.z, wy = o[1] - (p.y + pe), h = d[0] * d[0] + d[2] * d[2]; let y = h > 1e-9 ? wy - d[1] * (wx * d[0] + wz * d[2]) / h : 0;
  y = clamp(y, 0, topo - pe); const k = -(wx * d[0] + (wy - y) * d[1] + wz * d[2]); if (k <= 0) return null; // ponto do eixo do corpo mais perto do raio
  const e = Math.hypot(wx + d[0] * k, wy - y + d[1] * k, wz + d[2] * k); return e < raio ? k - Math.sqrt(raio * raio - e * e) : null;
}

/** Até onde vai o raio: parede ou chão. parede(p, r): colisão só com o que segura um tiro. */
export function alcance({ o, d, de = 0 }, { chao, parede }, longe = 90) {
  for (let k = de; k < longe; k += .2) { const p = { x: o[0] + d[0] * k, z: o[2] + d[2] * k }, y = o[1] + d[1] * k, hit = parede(p, .01); if (hit) return { k, ...hit }; if (y < chao(p.x, p.z)) return { k, nx: 0, nz: 0, piso: true }; }
  return { k: longe, nada: true };
}
/** Caixa do veículo c contra o raio: distância ou null. */
export function acertaCarro(o, d, c) {
  const fx = Math.sin(c.h), fz = Math.cos(c.h), px = o[0] - c.x, pz = o[2] - c.z, O = [px * fz - pz * fx, o[1] - (c.y ?? 0), px * fx + pz * fz], D = [d[0] * fz - d[2] * fx, d[1], d[0] * fx + d[2] * fz], lo = [-c.wide / 2, .15, -c.l / 2], hi = [c.wide / 2, c.alto ?? 1.45, c.l / 2]; let a = 0, b = Infinity;
  for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (O[i] < lo[i] || O[i] > hi[i]) return null; continue; } let t0 = (lo[i] - O[i]) / D[i], t1 = (hi[i] - O[i]) / D[i]; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) return null; }
  return a;
}
/** Dá para ver b de a? Dois metros de altura bastam: prédios tapam, postes não. */
export function ve(a, b, parede, passo = .9) { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), n = Math.ceil(l / passo); for (let i = 1; i < n; i++) if (parede({ x: a.x + dx * i / n, z: a.z + dz * i / n }, .01)) return false; return true; }

/**
 * Um disparo: devolve os projéteis [{ d, k, p, quem?, carro?, nx, nz, piso, nada, dano, cabeca }].
 * raio: { o, d, de }; gente: corpos em pé; carros: veículos no caminho.
 */
export function dispara(nome, raio, { gente = [], carros = [], mundo, random = Math.random }) {
  const a = ARMAS[nome], out = []; for (let i = 0; i < (a.balas ?? 1); i++) {
    const g = random() * Math.PI * 2, r = Math.sqrt(random()) * a.abre, [x, y, z] = raio.d, h = Math.hypot(x, z) || 1e-6, e = Math.cos(g) * r, u = Math.sin(g) * r; let d = [x + z / h * e - x * y / h * u, y + h * u, z - x / h * e - z * y / h * u]; const l = Math.hypot(...d); d = d.map(v => v / l);
    const tiro = { o: raio.o, d, de: raio.de ?? 0 }, fim = alcance(tiro, mundo, a.longe); let k = fim.k, quem = null, carro = null;
    for (const p of gente) { if (p.cai) continue; const q = acerta(tiro.o, d, p); if (q !== null && q > tiro.de && q < k) { k = q; quem = p; carro = null; } }
    for (const c of carros) { const q = acertaCarro(tiro.o, d, c); if (q !== null && q > tiro.de && q < k) { k = q; carro = c; quem = null; } }
    const p = tiro.o.map((v, j) => v + d[j] * k), cabeca = quem && p[1] - quem.y > CORPO.cabeca; let dano = a.dano * (k > a.cai ? Math.max(.35, 1 - (k - a.cai) / a.longe) : 1); if (cabeca) dano *= CABECA;
    out.push({ d, k, p, quem, carro, cabeca, dano, nx: quem || carro ? -d[0] : fim.nx, nz: quem || carro ? -d[2] : fim.nz, piso: !quem && !carro && fim.piso, nada: !quem && !carro && fim.nada });
  } return out;
}

/** O que alguém carrega. balas: no pente e na bolsa. */
export function arsenal(de = { pistola: { pente: 12, bolsa: 48 } }) {
  const m = { tem: { maos: {}, ...structuredClone(de) }, na: 'maos', espera: 0, recarrega: 0,
    get arma() { return ARMAS[m.na]; }, get balas() { return m.tem[m.na]; },
    troca(n) { if (!m.tem[n] || m.na === n) return false; m.na = n; m.recarrega = 0; m.espera = Math.max(m.espera, .25); return true; },
    gira(k) { const l = ORDEM.filter(n => m.tem[n]); return m.troca(l[(l.indexOf(m.na) + k + l.length) % l.length]); },
    ganha(n, balas) { const a = ARMAS[n], nova = !m.tem[n]; m.tem[n] ??= { pente: a.pente, bolsa: 0 }; m.tem[n].bolsa = Math.min(a.caixa * 8, m.tem[n].bolsa + (balas ?? a.caixa)); return nova; },
    recarregar() { const a = m.arma, b = m.balas; if (a.corpo || m.recarrega > 0 || b.pente >= a.pente || !b.bolsa) return false; m.recarrega = a.recarga; return true; },
    /** 'tiro', 'vazio', 'recarga' ou null (ainda não dá). */
    puxa() { const a = m.arma, b = m.balas; if (m.espera > 0 || m.recarrega > 0) return null; if (a.corpo) { m.espera = a.cada; return 'tiro'; } if (!b.pente) { m.espera = .3; return m.recarregar() ? 'recarga' : 'vazio'; } b.pente--; m.espera = a.cada; return 'tiro'; },
    passo(dt) { m.espera -= dt; if (m.recarrega > 0 && (m.recarrega -= dt) <= 0) { const a = m.arma, b = m.balas, n = Math.min(a.pente - b.pente, b.bolsa); b.pente += n; b.bolsa -= n; m.recarrega = 0; return 'pronta'; } return null; } };
  return m;
}
