// Centro histórico: Rua Buarque de Macedo, da altura da Casa Ambrósio Toniazzi até a Rua Dr. Carlos Barbosa (sem Three.js). O desenho das casas fica em casario.js.
// Ordem e lado das casas: coordenadas da rota "Passadas" (turismo.garibaldi.rs.gov.br) e fotos públicas da rua. Nenhuma foto entra no jogo.
// O OpenStreetMap quase não tem prédios ao norte do café: larguras, fundos e as casas sem nome entre as históricas são dedução.
import { clamp, closestOnSeg, heightFn, inside, signedArea } from './geo.js';
import { clip, intrusion } from './lots.js';

export const RUA = 'Rua Buarque Macedo', HALF = 3.75; // nome no mapa; meia largura da pista (m)
const EPS = .02, W = -1, E = 1; // lados: oeste (números ímpares) e leste

// g, u: vãos do térreo e do andar, da esquerda para a direita de quem olha. w janela, d porta, a porta em arco, s vitrine, b porta-balcão, x parede lisa. Demais campos: ver casario.js
export const CASAS = {
  // ---------- rota Passadas ----------
  ambrosio: { n: 'Casa Ambrósio Toniazzi', wall: '#e59a78', trim: '#f3d9b8', base: '#c97f60', wood: '#5d6b6a', f: [4.6], g: 'wdw', top: 1.1, urns: 1, crest: [[.5, 3.4, 1.7, 'arch']], pil: 1, orn: 1, roof: '#b9583e' },
  branchi: { n: 'Casa Vicente Branchi', wall: '#eee3bd', trim: '#c79f86', base: '#b98d78', wood: '#6a4a3a', f: [4.5], g: 'wdaw', top: .9, crest: [[.5, 2.2, 1.1, 'arch']], orn: 1, roof: '#b0533c' },
  ponzoni: { n: 'Casa Ponzoni', wall: '#b3a299', trim: '#e2ddd6', base: '#8d837d', wood: '#5f4335', f: [4.4, 3.9], g: 'dswsd', u: 'wbwwb', top: 1.1, rail: 'pedra', crest: [[.12, 3.4, 1, 'arch'], [.62, 5, 1.1, 'step']], pil: 1, orn: 1, roof: '#9aa3a6' },
  carlotto: { n: 'Família Carlotto', wall: '#e9ebea', trim: '#d5d8d8', base: '#c4c8c8', wood: '#8f979a', f: [4.4, 4.1], g: 'wwwww', u: 'wwwww', cut: 4, cg: 's', cu: 'b', rail: '#d9dcdc', top: .8, pil: 1, roof: '#b8bfc1' },
  comunello: { n: 'Casa Comunello', wall: '#e6e9e6', trim: '#a9b0b1', base: '#b5bcbd', wood: '#7a6a5c', f: [4.1, 3.9], g: 'sds', u: 'wbw', rail: '#8f9697', top: 1, urns: 1, crest: [[.5, 2.6, 1, 'gable']], roof: '#8d8f90' },
  luna: { n: 'Café Luna Park', luna: 1 },
  deco: { n: 'Casa Déco', deco: 1, wall: '#e8a79f', trim: '#c98a86', base: '#b97c79', wood: '#f3efe8', f: [4.3], g: 'zzzd', top: .9, crest: [[.5, 4, .5, 'step']], roof: '#a9b0b3' },
  pharmacia: { n: 'Pharmacia Providência', wall: '#f0dfa6', trim: '#b98f63', base: '#a98058', wood: '#6b3324', f: [3.9, 3.7], g: 'wwdww', u: 'zzbzz', rail: '#5b2c20', attic: 1.5, eave: .7, quoin: 1, roof: '#a7a9a6', orn: 1, arc: 1 },
  deconto: { n: 'Prédio Deconto', wall: '#f1ecda', trim: '#a9a8a0', base: '#b9b6aa', wood: '#c9c4b4', f: [4.5, 4], g: 'aaa', u: 'www', cut: 4, cg: 'a', cu: 'b', rail: '#dcdcd6', top: 1, crest: [['c', 3.4, 1.5, 'arch']], pil: 1, orn: 1, text: 'PRÉDIO DECONTO', roof: '#a8553f' },
  nehme: { n: 'Casa Koff Nehme', wall: '#f0e6c8', trim: '#cdb98d', base: '#bba67b', wood: '#e9e4d4', f: [4.6, 4], g: 'wwwswwwsw', u: 'wwwbwwwbw', cut: 4, cg: 's', cu: 'b', rail: 'pedra', top: 1.1, vaz: 1, urns: 1, crest: [['c', 3, 1.6, 'arch'], [.35, 2.6, 1, 'arch'], [.85, 5.2, 1.1, 'arch']], pil: 1, orn: 1, text: '1923', roof: '#a8553f' },
  toniazzi: { n: 'Casa Luigi Toniazzi', wall: '#efe8d8', trim: '#b89f78', base: '#a08a68', wood: '#6b4030', f: [4, 3.5, 3], g: 'sdsds', u: 'wwbww', eave: .6, roof: '#a8553f', awn: '#5b3b34' },
  sfoggia: { n: 'Casa Sfoggia', wall: '#e8e0cc', trim: '#cfc3a6', base: '#b3a78c', wood: '#5d6466', f: [4.4], g: 'sdss', top: 1.2, orelha: 1, roof: '#9aa3a6' },
  bellini: { n: 'Casa Bellini', wall: '#f1f0ea', trim: '#4f6b4c', base: '#e1dfd6', wood: '#3f4a48', f: [3.4, 3.7], g: 'xsssx', u: 'xxvvx', top: .3, text: 'Bellini', caixa: 1, roof: '#c3c7c6' },
  zamboni: { n: 'Casa Zamboni', wall: '#e4d38f', trim: '#c5b26c', base: '#a99a63', wood: '#7d8f8d', f: [4.2, 3.8], g: 'ddwdwd', u: 'wwbwww', rail: '#3f4443', eave: .5, pil: 1, orn: 1, roof: '#a8553f' },
  chesini: { n: 'Casa Paulo Chesini', wall: '#e8e7e1', trim: '#c7c8c4', base: '#a9aca9', wood: '#6f7f8c', f: [4.5, 3.9], g: 'wdw', u: 'wbw', rail: '#55585a', top: 1, urns: 1, crest: [[.5, 4, 1.7, 'arch']], pil: 1, orn: 1, text: '1927', roof: '#a8553f' },
  antonio: { n: 'Casa Antonio Koff', wall: '#eccfca', trim: '#e0cc8f', base: '#cfae9f', wood: '#e6d69a', f: [4.8, 4.1], g: 'wwww', u: 'wwbw', cut: 4, cg: 'a', cu: 'b', rail: 'pedra', top: 1, crest: [['c', 3.2, 1.9, 'arch']], orn: 1, text: 'ANTONIO KOFF', painel: 1, roof: '#a8553f' },
  pasto: { n: 'Casa de Pasto', wall: '#8f2140', trim: '#efeae0', base: '#74203a', wood: '#efeae0', f: [4, 3.7], g: 'wddw', u: 'wbww', rail: '#efeae0', eave: .6, orn: 1, roof: '#8a8c8a' },
  sciessere: { n: 'Casa Giuseppe Sciessere', wall: '#e0963f', trim: '#f2efe8', base: '#b97a38', wood: '#5a3b2c', f: [4.4, 4], g: 'dsd', u: 'wbw', rail: 'pedra', top: 1.1, urns: 1, crest: [[.5, 4, 1.8, 'arch']], orn: 1, text: '1922', roof: '#a8553f' },
  mottin: { n: 'Casa Mottin', wall: '#e8c07c', trim: '#f3efe6', base: '#c49a5e', wood: '#6a5a50', f: [4.3, 3.9], g: 'wwdw', u: 'wwww', cut: 3.4, cg: 'g', cu: 'b', rail: '#4a4d50', top: .8, crest: [['c', 2.4, 1, 'arch']], pil: 1, orn: 1, roof: '#a8553f' },
  // ---------- vistas nas fotos, sem nome na rota ----------
  lilas: { wall: '#c9bfd0', trim: '#e7e4e6', base: '#9d93a5', wood: '#5b5560', f: [3.8, 3.1, 3.1, 3.1], g: 'sdss', u: 'wbbw', rail: '#8d8696', top: .7 },
  chale: { wall: '#f2f0ea', trim: '#5a3528', base: '#3a3536', wood: '#6b3a2a', f: [3.7, 3.4], g: 'ssds', u: 'wbbw', rail: '#5a3528', eave: .9, frontao: 1, marq: '#3b3d3f', roof: '#8a4634' },
  forh: { wall: '#f2e7bb', trim: '#d9cfa8', base: '#4a433d', wood: '#8b8564', f: [3.9, 3.8], g: 'sssd', u: 'zbzz', rail: '#8b8564', eave: .6, roof: '#8d8f8a' },
  preto: { wall: '#2f3032', trim: '#454749', base: '#262729', wood: '#1f2022', f: [4.2], g: 's', top: .4 },
  esquina: { wall: '#cfc6cf', trim: '#e6e1e4', base: '#6d666c', wood: '#77717a', f: [4, 3.6], g: 'sdss', u: 'wwbw', cut: 3, cg: 's', cu: 'w', rail: '#bdb4bd', eave: .6, awn: '#4d4a52', roof: '#8e8a88' },
  rosado: { wall: '#efd9c6', trim: '#f6ede0', base: '#c7a791', wood: '#7c7468', f: [3.9, 3.6], g: 'sdsd', u: 'wwww', eave: .5, roof: '#a8553f' },
  amarelo: { wall: '#eeda97', trim: '#f7efd2', base: '#bfa566', wood: '#6b5a45', f: [3.9, 3.6], g: 'ssd', u: 'wbw', rail: '#5b5146', top: .7, awn: '#f3efe6', roof: '#9c8c74' },
  azulado: { wall: '#c4cdd6', trim: '#e9ecee', base: '#8c98a5', wood: '#4f5b66', f: [4, 3.1, 3.1, 3.1], g: 'ssdss', u: 'wwwww', top: .8, marq: '#eceeee' },
  galeria: { wall: '#d6d8d4', trim: '#f1f1ec', base: '#8d918e', wood: '#59605f', f: [4.2, 3.2, 3.2], g: 'ssdss', u: 'vvvvv', top: .5, marq: '#e6e7e2' },
  ocre: { wall: '#dcb765', trim: '#8f8672', base: '#8c7a55', wood: '#5b4a3a', f: [4, 3.3, 3.3], g: 'sds', u: 'bbb', rail: '#8f8672', top: .5 },
  baixa: { wall: '#ead08a', trim: '#f2e6c0', base: '#4f8f8d', wood: '#6b4a34', f: [4.2], g: 'sds', eave: .5, roof: '#a8553f' },
  rosa: { wall: '#eeb3a5', trim: '#f5e2d3', base: '#cf8f82', wood: '#6f6259', f: [4.2, 3.8], g: 'sdssds', u: 'wwwwww', top: .9, crest: [[.25, 3, 1.2, 'arch'], [.75, 3, 1.2, 'arch']], pil: 1, orn: 1, awn: '#7b5a50', roof: '#a8553f' },
  parda: { wall: '#c9b79a', trim: '#e6dcc6', base: '#7d6d58', wood: '#4a3a30', f: [3.8, 3.4], g: 'sds', u: 'www', top: .6, marq: '#5a4a40' },
  creme: { wall: '#ece0c0', trim: '#cbb78c', base: '#a8946c', wood: '#6a4f3c', f: [4, 3.7], g: 'dwd', u: 'wbw', rail: '#5a5a55', top: .8, crest: [[.5, 2, .8, 'gable']], orn: 1, roof: '#a8553f' },
};
const FUNDO = { luna: 19, deco: 15, galeria: 16, azulado: 16, lilas: 11, nehme: 15, preto: 9 }; // m para dentro do lote; os demais, 13
// Trechos entre ruas: lado, onde começam e acabam (ponto do mapa mais perto, recuo em m; sem recuo, a rua lateral corta a casa da esquina) e as casas, de sul para norte. Número solto = vão em metros.
const TRECHOS = [
  [W, [[-805.5, -99], 0], [[-827.7, -149], 1], [['lilas', 14], 3, ['amarelo', 9], 3, ['chale', 13], 5]],
  [W, [[-827.7, -149], 0], [[-857.32, -191.44], 7.1], [['comunello', 9.4], ['luna', 10.9], ['deco', 12.4], 3.2, ['pharmacia', 9.8]]],
  [W, [[-857.32, -191.44]], [[-871.44, -209.44]], [['deconto', 23]]],
  [W, [[-876.82, -216.3]], [[-946.03, -309.86]], [['nehme', 32], ['ocre', 10], ['baixa', 9], ['rosa', 16], ['parda', 11], ['creme', 11], ['amarelo', 11], ['esquina', 17]]],
  [W, [[-950.79, -316.16]], [[-952.28, -420.99]], [['antonio', 22], ['parda', 11], ['pasto', 12], ['creme', 12], ['rosado', 13], ['creme', 11], ['sciessere', 10], ['mottin', 18]]],
  [E, [[-805.7, -79.5], 0], [[-813.22, -135.92], 5], [['ambrosio', 10.4], ['branchi', 13.6], 3, ['ponzoni', 14.5], 2]],
  [E, [[-813.22, -135.92], -5], [[-843.85, -177.12]], [['rosado', 12], ['forh', 13], ['preto', 4.2], ['carlotto', 21]]],
  [E, [[-843.85, -177.12]], [[-902.33, -253.57]], [['esquina', 19], ['rosado', 11], ['amarelo', 10], ['galeria', 18], ['parda', 9], ['azulado', 20]]],
  [E, [[-902.81, -268.26], 1.6], [[-949.48, -428.01], 8], [['toniazzi', 15], ['sfoggia', 12], ['rosado', 13], ['creme', 11], ['bellini', 15], ['zamboni', 17], ['chesini', 11], ['parda', 12], ['amarelo', 11], ['baixa', 10], ['rosado', 13], ['creme', 11], ['azulado', 15]]],
];

/** Eixo da rua no trecho histórico, de sul para norte: { p, l, P(s, t), dir(s), at([x, z]) → s, off([x, z]) → distância }. t > 0: leste. */
export function axis(map) {
  const parts = map.roads.filter(r => r.n === RUA).map(r => r.p), p = [[-817.38, -52.99]], same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .1;
  for (let next; next = parts.find(q => same(q[0], p.at(-1)));) { parts.splice(parts.indexOf(next), 1); p.push(...next.slice(1)); }
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const seg = v => { let i = 1; while (i < p.length - 1 && s[i] < v) i++; const a = p[i - 1], b = p[i], l = s[i] - s[i - 1]; return { a, l, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t: v - s[i - 1] }; };
  const dir = v => { const a = seg(v - 3).d, b = seg(v + 3).d, l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  const foot = q => { let best; for (let i = 1; i < p.length; i++) { const c = closestOnSeg(...q, p[i - 1], p[i]); if (!best || c.d < best.d) best = { d: c.d, s: s[i - 1] + Math.hypot(c.x - p[i - 1][0], c.z - p[i - 1][1]) }; } return best; };
  return { p, l: s.at(-1), dir, at: q => foot(q).s, off: q => foot(q).d, P(v, t = 0) { const { a, d, t: k } = seg(v), n = dir(v); return [a[0] + d[0] * k - n[1] * t, a[1] + d[1] * k + n[0] * t]; }, };
}

export const CLUBE = 1.2, SUBIDA = .8; // m acima da praça: Clube 31 de Outubro e o alto da travessa ao lado dela. O desnível foi contado por quem mora lá; o tamanho dele é dedução
export const MESA = { x0: -890, x1: -842.5, z: -253.3, w: 7, ramp: 1.6 }; // trecho da Av. Presidente Vargas elevado ao nível da praça
/** Nível da Praça das Rosas: praça e Presidente Vargas planas, travessa subindo até o Clube 31, que fica mais alto. O SRTM (30 m) diz o contrário. Chamar depois de gradeRoads. */
export function gradePraca(map) {
  if (!map.roads.some(r => r.n === RUA)) return; const L = heightFn(map)(-889, -253.6), soft = t => { t = clamp(t, 0, 1); return 1 - t * t * (3 - 2 * t); }, out = (v, a, b) => Math.max(a - v, v - b, 0);
  map.h = map.h.map((h, k) => { // cada passo: altura desejada e quanto ela manda neste ponto; os últimos valem mais
    const x = map.x0 + k % map.nx * map.cell, z = map.z0 + (k / map.nx | 0) * map.cell, mix = (y, w) => h += (y - h) * w;
    mix(L, soft(Math.hypot(out(x, -893, -838), out(z, -292, -250)) / 20)); // praça
    mix(L + CLUBE, soft(Math.hypot(out(x, -826, -795), out(z, -297, -266)) / 9)); // lote do clube
    mix(L + SUBIDA * soft((z + 280) / 20), soft(Math.hypot(out(x, -842, -826.5) / 7, z < -296 ? (-296 - z) / 42 : out(z, -296, -250) / 12))); // travessa
    mix(L, soft(Math.hypot(x > -800 ? (x + 800) / 45 : out(x, -889, 0) / 12, out(z, -261, -245.5) / 9))); // Presidente Vargas
    return h;
  });
}

const center = p => [0, 1].map(k => p.reduce((s, q) => s + q[k], 0) / p.length);

/** Põe as casas no mapa (chamar antes de alignLots): cada uma vira um prédio com `casa`. As do mapa que ocupavam o lugar saem. */
export function planCentro(map) {
  if (!map.roads.some(r => r.n === RUA)) return null;
  map.buildings.forEach((b, i) => b.i = i); // a aparência dos outros prédios depende do índice, que não pode mudar
  const C = axis(map);
  for (const r of map.roads) if (r.n === RUA && r.p.every(q => C.off(q) < .1) || r.n === 'Rua Borges de Medeiros') r.s = 'cobblestone'; // paralelepípedo nas fotos até a Borges; ao norte da Av. Presidente Vargas o mapa diz asfalto, mas o calçamento da rua histórica foi mantido
  const over = intrusion(map), houses = [], gates = [], park = map.areas.find(a => a.n === 'Praça das Rosas' || a.p.some(q => q[0] === -892.85 && q[1] === -256.96));
  const trim = p => { for (let i = 0, w; i < 24 && (w = over(p)) && w.v > EPS; i++) p = clip(p, [w.c[0] + w.n[0] * (w.r + EPS / 2), w.c[1] + w.n[1] * (w.r + EPS / 2)], w.n); return p; }; // tira o que cai na rua ou na calçada
  if (park) park.k = 'square'; // praça calçada: sem gramado nem árvores ao acaso (ver praca.js)
  for (const [side, [from, a], [to, b], list] of TRECHOS) {
    const s0 = C.at(from) + (a ?? 0), s1 = C.at(to) - (b ?? 0), size = q => typeof q === 'number' ? q : q[1], k = (s1 - s0) / list.reduce((t, q) => t + size(q), 0); let s = s0;
    for (const q of list) {
      const e = s + size(q) * k; if (typeof q === 'number') { if (Math.abs(q - 3.2) < .01) gates.push({ s: s, e, side }); s = e; continue; }
      const deep = FUNDO[q[0]] ?? 13, front = HALF + 3 + EPS, at = t => [C.P(s, side * t), C.P(e, side * t)], raw = [...at(front), ...at(front + deep).reverse()]; let p = [...raw]; // raw: lote sem os recortes, vira piso nas esquinas
      if (signedArea(p) < 0) p.reverse();
      p = trim(p); // esquina e curva: a frente acompanha a calçada
      p = p.filter((v, i) => Math.hypot(v[0] - p[(i + 1) % p.length][0], v[1] - p[(i + 1) % p.length][1]) > .15);
      const casa = CASAS[q[0]]; const pads = casa.cut ? [raw] : []; if (casa.cut) p = bevel(p, casa.cut, over, pads);
      houses.push({ n: casa.n ?? '', k: 'yes', p, casa: { ...casa, id: q[0], s: (s + e) / 2, side, mid: C.P((s + e) / 2), pads }, i: map.buildings.length + houses.length }); s = e;
    }
  }
  map.buildings = [...map.buildings.filter(b => { const c = center(b.p); return !houses.some(h => inside(...c, h.p) || inside(...center(h.p), b.p) || b.p.some(q => inside(...q, h.p)) || h.p.some(q => inside(...q, b.p))); }), ...houses];
  const cafe = map.pois.find(q => /^Café Luna Park/.test(q.n)), casa = houses.find(h => h.casa.luna); if (cafe) [cafe.x, cafe.z] = center(casa.p);
  const side = map.roads.filter(r => r.n !== RUA && r.w >= 5).flatMap(r => [[r.p[0], r.p[1]], [r.p.at(-1), r.p.at(-2)]].filter(([a]) => C.off(a) < .2).map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); r.low = true; return { s: C.at(a), a, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w: r.w }; })).map(j => { const d = C.dir(j.s), cos = Math.abs(j.u[0] * d[0] + j.u[1] * d[1]), sin = Math.sqrt(1 - cos * cos); return { ...j, far: (HALF + 1.3 + cos * j.w / 2) / sin + 1.4, along: (j.w / 2 + cos * HALF) / sin + 2.7 }; }).filter(j => j.s > 30 && j.s < C.l - 6);
  const cross = side.flatMap(j => [{ q: [j.a[0] + j.u[0] * j.far, j.a[1] + j.u[1] * j.far], u: j.u, w: j.w }, ...[-1, 1].map(k => j.s + k * j.along).filter(s => side.every(o => o === j || Math.abs(o.s - s) > o.w / 2 + 1)).map(s => ({ q: C.P(s), u: C.dir(s), w: HALF * 2 }))]); // faixas de segurança nas esquinas
  return { C, houses, gates, cross, praca: park && trim([[-894, -249], [-905.7, -265.5], ...park.p.slice(2, 5), [-831, -291.9], [-831, -249]]) }; // contorno do mapa esticado até as três ruas e aparado rente à calçada
}

/** Corta em diagonal as quinas entre duas ruas; pads recebe o piso que sobra na frente de cada uma. */
function bevel(p, cut, over, pads) {
  const n = p.length, street = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], v = over([[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]], w); return l > 3 && v && v.v > -1.5; });
  return p.flatMap((q, i) => {
    const h = (i + n - 1) % n, a = p[h], b = p[(i + 1) % n], la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]), turn = ((q[0] - a[0]) * (b[0] - q[0]) + (q[1] - a[1]) * (b[1] - q[1])) / la / lb;
    if (!street[h] || !street[i] || turn > .75) return [q]; const c = Math.min(cut / Math.sqrt(2 + 2 * turn), la * .45, lb * .45), out = [[a, la], [b, lb]].map(([o, l]) => [q[0] + (o[0] - q[0]) * c / l, q[1] + (o[1] - q[1]) * c / l]); pads.push([out[0], q, out[1]]); return out;
  });
}
