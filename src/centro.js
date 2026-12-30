// Centro histórico: Rua Buarque de Macedo, da altura da VIPO até a Rua Dr. Carlos Barbosa (sem Three.js).
// Até a Rua Júlio de Castilhos a rua é a do Gariba City: fachadas em fachadas.js, desenho em buarque.js. Dali para o norte o Gariba City não vai, e seguem as casas desta lista, desenhadas por casario.js.
// Ordem e lado das casas da lista: coordenadas da rota "Passadas" (turismo.garibaldi.rs.gov.br) e fotos públicas da rua. Larguras, fundos e as casas sem nome são dedução.
import { clamp, heightFn, inside, signedArea } from './geo.js';
import { clip, intrusion } from './lots.js';
import { FACHADAS } from './fachadas.js';
import { CALCADA, FIM, HALF, PEDRA, RECUO, RUA, SUL, axis, tracaRua } from './rua.js';

const EPS = .02, W = -1, E = 1; // lados: oeste (números ímpares) e leste

// g, u: vãos do térreo e do andar, da esquerda para a direita de quem olha. w janela, d porta, a porta em arco, s vitrine, b porta-balcão, x parede lisa. Demais campos: ver casario.js
export const CASAS = {
  // ---------- rota Passadas ----------
  bellini: { n: 'Casa Bellini', wall: '#f1f0ea', trim: '#4f6b4c', base: '#e1dfd6', wood: '#3f4a48', f: [3.4, 3.7], g: 'xsssx', u: 'xxvvx', top: .3, text: 'Bellini', caixa: 1, roof: '#c3c7c6' },
  zamboni: { n: 'Casa Zamboni', wall: '#e4d38f', trim: '#c5b26c', base: '#a99a63', wood: '#7d8f8d', f: [4.2, 3.8], g: 'ddwdwd', u: 'wwbwww', rail: '#3f4443', eave: .5, pil: 1, orn: 1, roof: '#a8553f' },
  chesini: { n: 'Casa Paulo Chesini', wall: '#e8e7e1', trim: '#c7c8c4', base: '#a9aca9', wood: '#6f7f8c', f: [4.5, 3.9], g: 'wdw', u: 'wbw', rail: '#55585a', top: 1, urns: 1, crest: [[.5, 4, 1.7, 'arch']], pil: 1, orn: 1, text: '1927', roof: '#a8553f' },
  antonio: { n: 'Casa Antonio Koff', wall: '#eccfca', trim: '#e0cc8f', base: '#cfae9f', wood: '#e6d69a', f: [4.8, 4.1], g: 'wwww', u: 'wwbw', cut: 4, cg: 'a', cu: 'b', rail: 'pedra', top: 1, crest: [['c', 3.2, 1.9, 'arch']], orn: 1, text: 'ANTONIO KOFF', painel: 1, roof: '#a8553f' },
  pasto: { n: 'Casa de Pasto', wall: '#8f2140', trim: '#efeae0', base: '#74203a', wood: '#efeae0', f: [4, 3.7], g: 'wddw', u: 'wbww', rail: '#efeae0', eave: .6, orn: 1, roof: '#8a8c8a' },
  sciessere: { n: 'Casa Giuseppe Sciessere', wall: '#e0963f', trim: '#f2efe8', base: '#b97a38', wood: '#5a3b2c', f: [4.4, 4], g: 'dsd', u: 'wbw', rail: 'pedra', top: 1.1, urns: 1, crest: [[.5, 4, 1.8, 'arch']], orn: 1, text: '1922', roof: '#a8553f' },
  mottin: { n: 'Casa Mottin', wall: '#e8c07c', trim: '#f3efe6', base: '#c49a5e', wood: '#6a5a50', f: [4.3, 3.9], g: 'wwdw', u: 'wwww', cut: 3.4, cg: 'g', cu: 'b', rail: '#4a4d50', top: .8, crest: [['c', 2.4, 1, 'arch']], pil: 1, orn: 1, roof: '#a8553f' },
  // ---------- sem nome na rota ----------
  rosado: { wall: '#efd9c6', trim: '#f6ede0', base: '#c7a791', wood: '#7c7468', f: [3.9, 3.6], g: 'sdsd', u: 'wwww', eave: .5, roof: '#a8553f' },
  amarelo: { wall: '#eeda97', trim: '#f7efd2', base: '#bfa566', wood: '#6b5a45', f: [3.9, 3.6], g: 'ssd', u: 'wbw', rail: '#5b5146', top: .7, awn: '#f3efe6', roof: '#9c8c74' },
  azulado: { wall: '#c4cdd6', trim: '#e9ecee', base: '#8c98a5', wood: '#4f5b66', f: [4, 3.1, 3.1, 3.1], g: 'ssdss', u: 'wwwww', top: .8, marq: '#eceeee' },
  baixa: { wall: '#ead08a', trim: '#f2e6c0', base: '#4f8f8d', wood: '#6b4a34', f: [4.2], g: 'sds', eave: .5, roof: '#a8553f' },
  parda: { wall: '#c9b79a', trim: '#e6dcc6', base: '#7d6d58', wood: '#4a3a30', f: [3.8, 3.4], g: 'sds', u: 'www', top: .6, marq: '#5a4a40' },
  creme: { wall: '#ece0c0', trim: '#cbb78c', base: '#a8946c', wood: '#6a4f3c', f: [4, 3.7], g: 'dwd', u: 'wbw', rail: '#5a5a55', top: .8, crest: [[.5, 2, .8, 'gable']], orn: 1, roof: '#a8553f' },
};
// Do fim das fachadas do Gariba City até a Dr. Carlos Barbosa: lado, onde começam e acabam (s; s ou ponto do mapa mais perto e recuo em m) e as casas, de sul para norte
const TRECHOS = [
  [W, FIM, [[-952.28, -420.99]], [['antonio', 22], ['parda', 11], ['pasto', 12], ['creme', 12], ['rosado', 13], ['creme', 11], ['sciessere', 10], ['mottin', 18]]],
  [E, 390.5, [421.5], [['bellini', 11], ['zamboni', 12], ['chesini', 8.5]]], // depois delas vêm o sobrado da Lotérica Debiasi e o beco (fachadas.js)
  [E, 449.5, [[-949.48, -428.01], 8], [['rosado', 13], ['amarelo', 11], ['baixa', 10], ['creme', 11], ['parda', 12], ['azulado', 15]]],
];
const FUNDO = 13; // m para dentro do lote
const ESQUINAS = [101, 212.6, 235, 283.4, 259.6, 302.8, 402, 446]; // pontas de trecho em que uma casa de fachadas.js dá para uma rua lateral
/** Praça do Pacômio, entre a lateral da Casa Deconto e a Arduino D'Arrigo: contorno em (x, z), x = m da fachada para a Buarque, z = m a partir da parede lateral. Os três últimos pontos ficam no fundo, sem meio-fio. */
export const PACOMIO = [[4.3, 0], ...Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return [4.3 - 2.6 * (1 - Math.cos(a)), 7.45 - 2.6 * (1 - Math.sin(a))]; }), [-4, 7.45], [-9.6, 7.5], [-12.6, 8.2], [-15.6, 9.3], [-15.6, 0]];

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

/** Lugar de uma fachada do Gariba City: { A, u, n, w, d, pt(x, z), p }. A = canto esquerdo de quem olha; pt: x ao longo da fachada, z para a rua (metros). Se a curva da rua põe a calçada dentro da casa, a casa recua. */
export function lote(C, f) {
  const o = f.lado * (f.off ?? RECUO), [a, b] = f.lado > 0 ? [f.s[1], f.s[0]] : f.s; let A = C.P(a, o), B = C.P(b, o); const w = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / w, (B[1] - A[1]) / w], n = [-u[1], u[0]], d = f.prof ?? 13;
  const pt = (x, z = 0) => [A[0] + u[0] * x + n[0] * z, A[1] + u[1] * x + n[1] * z];
  for (let i = 0; i < 4; i++) { let gap = 9; for (let x = 0; x <= w; x += w / 12) gap = Math.min(gap, C.off(pt(x)) - HALF - CALCADA); if (gap >= EPS) break; A = pt(0, gap - EPS * 1.5); }
  return { A, u, n, w, d, pt, p: [pt(0), pt(w), pt(w, -d), pt(0, -d)] };
}

/** Põe as casas no mapa (chamar antes de alignLots): cada uma vira um prédio com `casa`. As do mapa que ocupavam o lugar saem. */
export function planCentro(map) {
  if (!map.roads.some(r => r.n === RUA)) return null; tracaRua(map);
  map.buildings.forEach((b, i) => b.i = i); // a aparência dos outros prédios depende do índice, que não pode mudar
  const C = axis(map);
  for (const r of map.roads) if (r.rua && r.n === RUA || r.n === 'Rua Borges de Medeiros' || r.n === 'Avenida Presidente Vargas' || r.n === 'Rua Arduino Darrigo' && r.w === 6) r.s = 'cobblestone'; // as laterais, como no Gariba City. Paralelepípedo nas fotos até a Borges; ao norte da Av. Presidente Vargas o mapa diz asfalto, mas o calçamento da rua histórica foi mantido
  const over = intrusion(map), houses = [], park = map.areas.find(a => a.n === 'Praça das Rosas' || a.p.some(q => q[0] === -892.85 && q[1] === -256.96));
  const trim = p => { for (let i = 0, w; i < 24 && (w = over(p)) && w.v > EPS; i++) p = clip(p, [w.c[0] + w.n[0] * (w.r + EPS / 2), w.c[1] + w.n[1] * (w.r + EPS / 2)], w.n); return p; }; // tira o que cai na rua ou na calçada
  if (park) park.k = 'square'; // praça calçada: sem gramado nem árvores ao acaso (ver praca.js)
  const put = (h, casa) => houses.push({ n: casa.n ?? '', k: 'yes', ...h, casa: { ...casa, pads: casa.pads ?? [] }, i: map.buildings.length + houses.length });
  for (const f of FACHADAS) { const l = lote(C, f), m = l.pt(l.w / 2); put({ p: l.p }, { n: f.nome, id: f.id ?? `${f.lado < 0 ? 'o' : 'l'}${f.s[0]}`, s: (f.s[0] + f.s[1]) / 2, side: f.lado, mid: m, fachada: f, lote: l }); }
  for (const [side, s0, [to, b], list] of TRECHOS) {
    const s1 = typeof to === 'number' ? to : C.at(to) - (b ?? 0), k = (s1 - s0) / list.reduce((t, q) => t + q[1], 0); let s = s0;
    for (const q of list) {
      const e = s + q[1] * k, front = HALF + CALCADA + EPS, at = t => [C.P(s, side * t), C.P(e, side * t)], raw = [...at(front), ...at(front + FUNDO).reverse()]; let p = [...raw]; // raw: lote sem os recortes, vira piso nas esquinas
      if (signedArea(p) < 0) p.reverse();
      p = trim(p); // esquina e curva: a frente acompanha a calçada
      p = p.filter((v, i) => Math.hypot(v[0] - p[(i + 1) % p.length][0], v[1] - p[(i + 1) % p.length][1]) > .15);
      const casa = CASAS[q[0]]; const pads = casa.cut ? [raw] : []; if (casa.cut) p = bevel(p, casa.cut, over, pads);
      put({ p }, { ...casa, id: q[0], s: (s + e) / 2, side, mid: C.P((s + e) / 2), pads }); s = e;
    }
  }
  // piso da calçada até as paredes recuadas e nos becos entre duas casas
  const pads = [], beira = HALF + CALCADA - .1; for (const side of [W, E]) {
    const row = houses.filter(h => h.casa.lote && h.casa.side === side).map(h => ({ l: h.casa.lote, s: h.casa.fachada.s, a: side < 0 ? 0 : h.casa.lote.w, b: side < 0 ? h.casa.lote.w : 0 })).sort((p, q) => p.s[0] - q.s[0]); // a, b: cantos da parede no começo e no fim do trecho
    row.forEach(({ l, s: [s0, s1], a, b }, i) => { const n = Math.max(1, Math.round(l.w / 4)); for (let j = 0; j < n; j++) { const at = t => [C.P(s0 + (s1 - s0) * t, side * beira), l.pt(a + (b - a) * t, -.1)], [p, q] = at(j / n), [v, u] = at((j + 1) / n); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .3) pads.push([p, v, u, q]); }
      const o = row[i + 1], quina = (s, e, x) => { const w = l.pt(x, -9), k = Math.sign(x - l.w / 2) * Math.abs(e); pads.push([C.P(s, side * beira), C.P(s + e, side * beira), l.pt(x + k, -9), w]); }; // esquina: piso ao longo da parede lateral; a rua se recorta sozinha
      if (o && o.s[0] - s1 > .05 && o.s[0] - s1 < 8) pads.push([C.P(s1, side * beira), C.P(o.s[0], side * beira), o.l.pt(o.a, -9), l.pt(b, -9)]);
      if (ESQUINAS.includes(s1)) quina(s1, 7, b); if (ESQUINAS.includes(s0)) quina(s0, -7, a); });
  }
  const deconto = houses.find(h => h.casa.id === 'deconto').casa.lote, pacomio = PACOMIO.map(([x, z]) => deconto.pt(-z, x)), escola = [C.P(20.5, -9), C.P(53, -9), C.P(53, -38), C.P(20.5, -38)], vazios = [pacomio, escola]; // lugares sem casa: o que o mapa punha ali também sai
  map.buildings = [...map.buildings.filter(b => { const c = center(b.p); return !vazios.some(p => inside(...c, p) || b.p.some(q => inside(...q, p))) && !houses.some(h => inside(...c, h.p) || inside(...center(h.p), b.p) || b.p.some(q => inside(...q, h.p)) || h.p.some(q => inside(...q, b.p))); }), ...houses];
  const cafe = map.pois.find(q => /^Café Luna Park/.test(q.n)), casa = houses.find(h => h.casa.id === 'luna'); if (cafe) [cafe.x, cafe.z] = center(casa.p);
  const side = map.roads.filter(r => r.n !== RUA && r.n !== SUL && r.w >= 5).flatMap(r => [[r.p[0], r.p[1]], [r.p.at(-1), r.p.at(-2)]].filter(([a]) => C.off(a) < .2).map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); r.low = true; return { s: C.at(a), a, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w: r.w }; })).map(j => { const d = C.dir(j.s), cos = Math.abs(j.u[0] * d[0] + j.u[1] * d[1]), sin = Math.sqrt(1 - cos * cos); return { ...j, far: (HALF + 1.3 + cos * j.w / 2) / sin + 1.4, along: (j.w / 2 + cos * HALF) / sin + 2.7 }; }).filter((j, i, a) => j.s > PEDRA && j.s < C.s1 - 6 && !a.slice(0, i).some(o => Math.hypot(o.a[0] - j.a[0], o.a[1] - j.a[1]) < 1)); // rua de mão dupla com um traçado para cada lado chega numa boca só
  const cross = side.flatMap(j => [{ q: [j.a[0] + j.u[0] * j.far, j.a[1] + j.u[1] * j.far], u: j.u, w: j.w }, ...[-1, 1].map(k => j.s + k * j.along).filter(s => side.every(o => o === j || Math.abs(o.s - s) > o.w / 2 + 1)).map(s => ({ q: C.P(s), u: C.dir(s), w: HALF * 2 }))]); for (const s of [69, 99]) cross.push({ q: C.P(s), u: C.dir(s), w: HALF * 2 }); // faixas de segurança nas esquinas, e as duas da Independência
  return { C, houses, cross, pads, pacomio, escola, praca: park && trim([[-894, -249], [-905.7, -265.5], ...park.p.slice(2, 5), [-831, -291.9], [-831, -249]]) }; // contorno do mapa esticado até as três ruas e aparado rente à calçada
}

export { axis, RUA, SUL, HALF, CALCADA };

/** Corta em diagonal as quinas entre duas ruas; pads recebe o piso que sobra na frente de cada uma. */
function bevel(p, cut, over, pads) {
  const n = p.length, street = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], v = over([[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]], w); return l > 3 && v && v.v > -1.5; });
  return p.flatMap((q, i) => {
    const h = (i + n - 1) % n, a = p[h], b = p[(i + 1) % n], la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]), turn = ((q[0] - a[0]) * (b[0] - q[0]) + (q[1] - a[1]) * (b[1] - q[1])) / la / lb;
    if (!street[h] || !street[i] || turn > .75) return [q]; const c = Math.min(cut / Math.sqrt(2 + 2 * turn), la * .45, lb * .45), out = [[a, la], [b, lb]].map(([o, l]) => [q[0] + (o[0] - q[0]) * c / l, q[1] + (o[1] - q[1]) * c / l]); pads.push([out[0], q, out[1]]); return out;
  });
}
