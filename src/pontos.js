// Lugares conhecidos da cidade (sem Three.js): onde ficam, de que lado olham e que prédio do mapa cada um ocupa. O desenho está em marcos.js e bares.js.
// Fato: endereço e posição (Google Maps e OpenStreetMap, dez/2026) e a fachada vista da rua. Dedução: medidas, fundos, o que não se vê da rua e a cor exata.
// Todos são só cenário: nenhuma missão começa, passa ou termina dentro deles (tests/pontos.test.mjs confere).
import { closestOnSeg, inside, signedArea } from './geo.js';
import { walk } from './lots.js';

/** nome: como aparece no mapa e no aviso; rua: endereço real; em: posição real no mapa (x, z); raio: m até o aviso; aviso: de onde o raio conta, quando não é a frente do lote; nota: o que não é igual ao lugar de verdade. */
export const PONTOS = {
  coop: { nome: 'Cooperativa Vinícola Garibaldi', rua: 'Av. Independência, 845', em: [18, -4], raio: 75 },
  peterlongo: { nome: 'Vinícola Peterlongo', rua: 'R. Manoel Peterlongo Filho, 216', em: [-486, 268], raio: 80 },
  caita: { nome: 'Boulevard Garibaldi e Caitá', rua: 'Av. Rio Branco, 210', em: [-591, -138], raio: 60 },
  jardim: { nome: 'Jardim Gastronômico', rua: 'R. Buarque de Macedo, 3038', em: [-802, -105], raio: 26 },
  apolo: { nome: 'Super Apolo', rua: 'R. João Pessoa, 58', em: [-882, -400], raio: 40 },
  piccola: { nome: 'Piccola Garibaldi', rua: 'Av. Presidente Vargas, 67', em: [-880, -265], aviso: [-866, -274], raio: 20 },
  cairuCentro: { nome: 'Supermercado Cairú Centro', rua: 'Tv. Raul Cisiloto, 120', em: [-807, 86], raio: 40 },
  barragem: { nome: 'Passeio da Barragem', rua: 'R. Ercílio José Flores', em: [881, 275], aviso: [772, 296], raio: 60, nota: 'pórtico e bancos em posição deduzida' },
  rica: { nome: 'Bar do Rica', rua: 'R. General Osório, 78', em: [-549, 113], raio: 24 },
  bombeiros: { nome: 'Corpo de Bombeiros', rua: 'R. General Osório, 83', em: [-580, 105], raio: 28 },
  marubas: { nome: 'Marubas Café', rua: 'Av. Independência, 232', em: [-599, -18], raio: 32, nota: 'fechado; como era em 2019. No lugar há hoje um prédio de vidro' },
  contini: { nome: 'Bar do Contini', rua: 'R. João Pessoa, 255', em: [-731, -363], raio: 22 },
  fanti: { nome: 'Posto Fanti', rua: 'R. João Pessoa, 255', em: [-711, -357], raio: 34 },
  trinker: { nome: 'Trinker Cervejaria', rua: 'R. Heitor Mazzini, 55', em: [-1277, -116], raio: 26, fora: true, nota: 'fica 250 m além da borda oeste do mapa; aqui está na Rua Borges de Medeiros' },
};

/** Quadro de um lote visto da rua: s = para a direita de quem olha a fachada, t = para dentro (negativo: rua). O = canto esquerdo da frente. */
export function quadro(O, d, W = 0, F = 0) {
  const l = Math.hypot(...d), u = [d[0] / l, d[1] / l], v = [u[1], -u[0]];
  return { O, u, v, W, F, P: (s, t) => [O[0] + u[0] * s + v[0] * t, O[1] + u[1] * s + v[1] * t], em: ([x, z]) => [(x - O[0]) * u[0] + (z - O[1]) * u[1], (x - O[0]) * v[0] + (z - O[1]) * v[1]] };
}
const canto = (q, s0, s1, t0, t1) => [q.P(s0, t0), q.P(s1, t0), q.P(s1, t1), q.P(s0, t1)];

/** Encosta a frente (de 0 a W) no fim da calçada, com `folga` m. */
function rente(map, q, folga = .15) {
  for (let k = 0; k < 6; k++) {
    let pior = -99; for (let s = 0; s <= q.W; s += 1) { const p = q.P(s, 0); for (const r of map.roads) if (walk(r)) for (let i = 1; i < r.p.length; i++) pior = Math.max(pior, r.w / 2 + walk(r) - closestOnSeg(p[0], p[1], r.p[i - 1], r.p[i]).d); }
    q = quadro([q.O[0] + q.v[0] * (pior + folga), q.O[1] + q.v[1] * (pior + folga)], q.u, q.W, q.F);
  }
  return q;
}

/** Quadro do prédio b com a fachada virada para `rumo` (x, z); perto: escolhe a parede mais próxima deste ponto, em contornos recortados. */
export function fachada(b, rumo, perto) {
  const p = signedArea(b.p) < 0 ? [...b.p].reverse() : b.p; let best;
  p.forEach((a, i) => { const c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = [(c[1] - a[1]) / l, (a[0] - c[0]) / l], k = (n[0] * rumo[0] + n[1] * rumo[1]) / Math.hypot(...rumo), nota = perto ? 1e3 - Math.hypot((a[0] + c[0]) / 2 - perto[0], (a[1] + c[1]) / 2 - perto[1]) : l * k; if (k > .9 && (!best || nota > best.nota)) best = { nota, n, a: c, l }; });
  const { n } = best; if (perto) return quadro(best.a, [n[1], -n[0]], best.l); // só esta parede
  const u = [n[1], -n[0]], v = [-n[0], -n[1]], S = p.map(q => q[0] * u[0] + q[1] * u[1]), T = p.map(q => q[0] * v[0] + q[1] * v[1]), s = Math.min(...S), t = Math.min(...T);
  return quadro([u[0] * s + v[0] * t, u[1] * s + v[1] * t], u, Math.max(...S) - s, Math.max(...T) - t);
}

// prédios do mapa que viram modelo próprio: um ponto dentro do contorno original e para onde a frente olha
const PREDIOS = { coop: [0, -40, [0, 1]], peterlongo: [-465, 320, [0, -1]], adega: [-428, 285, [0, -1]], caita: [-590, -100, [0, 1]], armazem: [-628, -118, [-1, 0]], cairuCentro: [-812, 82, [1, 0]], rica: [-548, 109, [-1, 0]], bombeiros: [-600, 103, [1, 0]], marubas: [-606, -3, [0, -1]] };

/** Ponte de pedra da barragem: o SRTM põe o trilho 30 cm acima da água. Aqui o aterro sobe até `y`, com uma rampa em cada ponta. A altura é dedução. */
export const PONTE = { x0: 750, x1: 766, z0: 198, z1: 272, rampa: 15, y: 27.4 };
function ergue(map) {
  const { x0, x1, z0, z1, rampa, y } = PONTE; map.h = map.h.map((h, k) => { const x = map.x0 + (k % map.nx) * map.cell, z = map.z0 + (k / map.nx | 0) * map.cell; if (x < x0 || x > x1 || z < z0 || z > z1) return h; const f = Math.min(1, (z - z0) / rampa, (z1 - z) / rampa); return Math.max(h, h + (y - h) * f * f * (3 - 2 * f)); });
}

/** Marca os prédios que terão modelo próprio e acrescenta os que faltam no mapa. Chamar depois de planCentro, que grava o campo i de que saem as cores dos outros prédios, e antes de alignLots. */
export function plantaPontos(map) {
  for (const [id, [x, z]] of Object.entries(PREDIOS)) { const b = map.buildings.find(b => inside(x, z, b.p)); if (b) b.marco = id; }
  const q = {}, novo = (id, r) => map.buildings.push({ p: canto(q[id], ...r), k: 'yes', n: '', marco: id, fixo: true, i: 9000 + map.buildings.length });
  map.buildings = map.buildings.filter(b => !inside(-707, -360, b.p)); // a cobertura do posto, que no mapa é um prédio
  q.fanti = q.contini = rente(map, quadro([-744, -361], [46, 13], 46, 32)); novo('fanti', [26, 43, 2, 16]); novo('fanti', [26, 45, 21, 30]); novo('contini', [9.5, 16.5, 5.5, 13.5]);
  q.apolo = rente(map, quadro([-866, -402], [-.913, -.408], 48, 38)); novo('apolo', [0, 17, .4, 38]); novo('apolo', [17, 48, .4, 23]); novo('apolo', [17, 38, 23, 37]);
  q.trinker = rente(map, quadro([-944, -202], [-1, 0], 16, 14)); novo('trinker', [0, 16, 3.4, 14]);
  q.jardim = quadro([-796.9, -110.2], [0, 1], 7.4, 24);
  ergue(map); map.pontos = q; return q;
}

/** Depois de alignLots: o quadro de cada lugar, no lugar em que o prédio ficou. */
export function quadros(map) {
  for (const [id, [, , rumo]] of Object.entries(PREDIOS)) { const b = map.buildings.find(b => b.marco === id); if (b) { map.pontos[id] = id === 'coop' ? fachada(b, rumo, [-42, -4]) : fachada(b, rumo); map.pontos[id].p = b.p; } }
  return map.pontos;
}

/** Pontos da cidade a descobrir: { n, x, z, r, rua, nota }, na frente de cada lugar. */
export const avisos = q => Object.entries(PONTOS).filter(([id, p]) => q[id] || p.aviso).map(([id, p]) => { const [x, z] = p.aviso ?? q[id].P(q[id].W / 2, -4); return { n: p.nome, x, z, r: p.raio, rua: p.rua, nota: p.nota }; });
