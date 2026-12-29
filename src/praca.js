import * as THREE from 'three';
import { wallKit } from './parts.js';
import { inside, signedArea } from './geo.js';
import { clip } from './lots.js';
import { torno, moveis } from './casario.js';

// Praça das Rosas (Praça Loureiro da Silva). Modelo próprio, olhando fotos públicas de 2018 a 2025 (nenhuma entra no jogo).
// Das fotos: anel central de vigas furadas sobre quatro pilares dourados, costelas em arco subindo para fora, telhas translúcidas, paredão com plantas, Piccola Garibaldi envidraçada, laje irregular com faixa de pedrinhas, quiosque.
// Do mapa: contorno. Deduzido: medidas e posição exata de tudo, altura do paredão (o relevo SRTM é plano ali).
export const PRACA_COR = { rejunte: '#bdb6a8', viga: '#e4e3dd', furo: '#565c60', ouro: '#a5843c', aco: '#4b5155', grade: '#8b9094', rocha: ['#76604d', '#69553f', '#87715b', '#5c4a3c'], mato: ['#4f8a3c', '#3f7634', '#6b9f48', '#578f45'], topo: '#7aa850', mureta: '#b4b6b2', vidro: '#a5dcee', telha: '#b9583e' };
const C = PRACA_COR, LAJES = ['#9c9389', '#8d8780', '#a89d90', '#857f7a', '#988b7e'], SEIXOS = ['#e9e5da', '#54565a', '#d8d3c6', '#66686b'];
const MID = [-866, -274.5], IN = [9, 6], OUT = [14, 12]; // centro; meia largura do anel e da borda da cobertura (m)
export const PAREDAO = [[-900.4, -269.4], [-884, -284.6], [-873, -290.4], [-857, -291.6], [-841, -290.8], [-841, -296.8], [-857.6, -298.4], [-866.4, -302]]; // frente (5 pontos) e fundos
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const curva = z => -876 + 9 * Math.sin((z + 256) / 9); // centro da faixa de pedrinhas

/** Pedras irregulares que enchem o polígono p: células de uma grade embaralhada, separadas por `gap` (m). */
export function pedras(p, cell, gap, seed) {
  const r = rng(seed), xs = p.map(q => q[0]), zs = p.map(q => q[1]), x0 = Math.min(...xs) - cell, z0 = Math.min(...zs) - cell, nx = Math.ceil((Math.max(...xs) - x0) / cell) + 1, nz = Math.ceil((Math.max(...zs) - z0) / cell) + 1;
  const pt = Array.from({ length: nx * nz }, (_, k) => [x0 + (k % nx + .1 + r() * .8) * cell, z0 + ((k / nx | 0) + .1 + r() * .8) * cell]), out = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const c = pt[j * nx + i]; if (!inside(...c, p)) continue; let q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c[0] + a * cell * 1.3, c[1] + b * cell * 1.3]);
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const o = (a || b) && i + a >= 0 && i + a < nx && j + b >= 0 && j + b < nz && pt[(j + b) * nx + i + a]; if (!o) continue; const l = Math.hypot(o[0] - c[0], o[1] - c[1]), n = [(c[0] - o[0]) / l, (c[1] - o[1]) / l]; q = clip(q, [(c[0] + o[0]) / 2 + n[0] * gap / 2, (c[1] + o[1]) / 2 + n[1] * gap / 2], n); if (q.length < 3) break; }
    if (q.length > 2 && q.every(v => inside(...v, p))) out.push(q);
  }
  return out;
}

/** k: ferramentas de world.js { B, D, H, scene, solids, roofs, heads, trees, flat, piso(poligono, cor) }; p: contorno já sem rua e calçada */
export function buildPraca(k, p) {
  const { B, D, H, scene, solids, roofs, heads, trees, flat, piso } = k, { edge, plate, text } = wallKit(k), { banco, vaso, hit, block, poste } = moveis(k), r = rng(7), at = (x, z, u = [1, 0]) => ({ x, z, y: H(x, z) + .32, u, t: 1 });
  const Y = H(...MID) + .32, box = (x, z, y, sx, h, sz, color, b = B) => b.box(x, y, z, [1, 0], sx, h, sz, color);

  // ---------- piso ----------
  const livre = q => !inside(...q, PAREDAO), meio = q => [0, 1].map(i => q.reduce((s, v) => s + v[i], 0) / q.length), faixa = q => Math.abs(q[0] - curva(q[1]));
  for (const q of pedras(p, .85, .05, 11)) { const m = meio(q); if (livre(m) && faixa(m) > 2) piso(q, LAJES[r() * LAJES.length | 0]); }
  for (const q of pedras(p, .4, .05, 23)) { const m = meio(q); if (livre(m) && faixa(m) < 1.55) piso(q, SEIXOS[r() * SEIXOS.length | 0]); }

  // ---------- paredão ----------
  { const alto = [2.4, 6.4, 7.6, 7.8, 6.2, 5.8, 7, 6.6], n = PAREDAO.length, sg = Math.sign(signedArea(PAREDAO)), ring = [];
    PAREDAO.forEach((a, i) => { const b = PAREDAO[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 1.7)); for (let j = 0; j < m; j++) { const q = lerp(a, b, j / m), nn = [(b[1] - a[1]) / l * sg, -(b[0] - a[0]) / l * sg]; ring.push({ q, n: nn, h: alto[i] + (alto[(i + 1) % n] - alto[i]) * j / m, corner: !j, front: i < 4 }); } });
    const R = 6, col = ring.map(({ q, n, h, corner }) => Array.from({ length: R + 1 }, (_, j) => { const o = corner ? 0 : j === R ? -.35 : (r() - .5) * .9; return [q[0] + n[0] * o, H(...q) - .4 + (h + .4) * (j + (j && j < R ? (r() - .5) * .5 : 0)) / R, q[1] + n[1] * o]; }));
    ring.forEach((a, i) => { const e = (i + 1) % ring.length, N = [a.n[0], 0, a.n[1]]; for (let j = 0; j < R; j++) { const c = C.rocha[r() * 4 | 0], v = [col[i][j], col[e][j], col[e][j + 1], col[i][j + 1]]; B.tri(v[0], v[1], v[2], c, N); B.tri(v[0], v[2], v[3], c, N);
      if (a.front) for (let t = 0; t < 3; t++) if (r() < .34 + j * .11) { const w = lerp(v[0], v[2], r()), s = .3 + r() * .45; torno(D, w[0] + N[0] * .1, w[1] - s * .5, w[2] + N[2] * .1, [[.08, -s * .5], [s, s * .15], [s * .75, s * .6], [.05, s * .95]], C.mato[r() * 4 | 0], 5); } } });
    const top = col.map(c => c[R]); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(top.map(q => new THREE.Vector2(q[0], q[2])), [])) B.tri(top[a], top[b], top[c], C.topo, [0, 1, 0]);
    solids.push(PAREDAO); for (const [x, z, s] of [[-881, -288, .8], [-873, -295, 1.1], [-866, -296.5, .95], [-859, -295, 1.15], [-851, -294.5, .9], [-844, -294, 1]]) trees.push({ x, z, t: 0, s, y: 6.4 }); }
  // mureta com canteiro no pé da pedra
  for (const [a, b] of [[[-882.4, -284.4], [-873, -289.4]], [[-856, -290.6], [-842, -289.9]]]) { const e = edge(a, b), n = [-e.u[1], e.u[0]], P = (s, o) => [a[0] + e.u[0] * s + n[0] * o, a[1] + e.u[1] * s + n[1] * o], m = P(e.l / 2, .5), y = H(...m) + .25; B.box(m[0], y, m[1], e.u, e.l, .6, .25, C.mureta); const f = P(e.l / 2, -.1); B.box(f[0], y, f[1], e.u, e.l, .5, 1, '#5a4636');
    for (let s = .5; s < e.l; s += .75) { const q = P(s, -.05), h = .5 + r() * .5; torno(D, q[0], y + .45, q[1], [[.2, 0], [.42, h * .5], [.05, h]], C.mato[r() * 4 | 0], 5); } solids.push([P(0, -.8), P(e.l, -.8), P(e.l, .65), P(0, .65)]); }

  // ---------- cobertura ----------
  { const V0 = Y + 4.3, V1 = Y + 5.8, vidro = [], P = ([x, z], y) => [MID[0] + x, y, MID[1] + z], sides = [[[-1, 1], [1, 1], [0, 1]], [[1, 1], [1, -1], [1, 0]], [[1, -1], [-1, -1], [0, -1]], [[-1, -1], [-1, 1], [-1, 0]]]; // sul (rua), leste, norte, oeste
    const furos = (a, b, y0, h, n, off) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let s = .5, i = 0; s < l - .4; s += .62, i++) { const R = [.2, .09, .15, .07][i % 4], y = y0 + h * (.5 + .12 * (i % 2 ? 1 : -1)), c = [a[0] + u[0] * s + n[0] * off, a[1] + u[1] * s + n[1] * off], O = t => P([c[0] + u[0] * Math.cos(t) * R, c[1] + u[1] * Math.cos(t) * R], y + Math.sin(t) * R); for (let t = 0; t < 8; t++) D.tri(P(c, y), O(t * Math.PI / 4), O((t + 1) * Math.PI / 4), C.furo, [n[0], 0, n[1]]); } };
    const J = 6, alt = t => V0 + 1.15 + 1.5 * Math.sin(t * Math.PI / 2 * .92), fundo = t => alt(t) - .95 + .55 * t; // costela: borda de cima e de baixo, do anel (0) à beira (1)
    for (const [a, b, n] of sides) {
      const I = [a, b].map(q => [q[0] * IN[0], q[1] * IN[1]]), O = [a, b].map(q => [q[0] * OUT[0], q[1] * OUT[1]]), N = [n[0], 0, n[1]], neg = N.map(v => -v), l = Math.hypot(I[1][0] - I[0][0], I[1][1] - I[0][1]), m = Math.round(l / 2.6), q = (s, t) => lerp(lerp(I[0], I[1], s), lerp(O[0], O[1], s), t);
      B.quad(P(I[0], V0), P(I[1], V0), P(I[1], V1), P(I[0], V1), C.viga, N); furos(I[0], I[1], V0 + .75, .75, n, .02); // anel: viga-caixão
      const g = I.map((v, i) => [v[0] - (n[0] || [a, b][i][0]) * .35, v[1] - (n[1] || [a, b][i][1]) * .35]); B.quad(P(g[0], V0), P(g[1], V0), P(g[1], V1), P(g[0], V1), C.viga, neg); B.quad(P(I[0], V0), P(I[1], V0), P(g[1], V0), P(g[0], V0), C.viga, [0, -1, 0]); B.quad(P(I[0], V1), P(I[1], V1), P(g[1], V1), P(g[0], V1), C.viga, [0, 1, 0]);
      for (let i = 0; i <= m; i++) for (let j = 0; j < J; j++) { const s = i / m, t0 = j / J, t1 = (j + 1) / J, a0 = q(s, t0), a1 = q(s, t1), w = [n[1], -n[0]].map(v => v * .07);
        for (const d of [1, -1]) { const S = v => [v[0] + w[0] * d, v[1] + w[1] * d]; B.quad(P(S(a0), fundo(t0)), P(S(a1), fundo(t1)), P(S(a1), alt(t1)), P(S(a0), alt(t0)), C.ouro, [w[0] * d, 0, w[1] * d]); if (j % 2) { const c = S(lerp(a0, a1, .5)), y = (fundo(t0) + alt(t1)) / 2, u = [n[0], n[1]], O8 = (h, R) => P([c[0] + w[0] * d * .2 + u[0] * Math.cos(h) * R, c[1] + w[1] * d * .2 + u[1] * Math.cos(h) * R], y + Math.sin(h) * R); for (let h = 0; h < 6; h++) D.tri(P([c[0] + w[0] * d * .2, c[1] + w[1] * d * .2], y), O8(h * Math.PI / 3, .13), O8((h + 1) * Math.PI / 3, .13), '#dfe6e8', [w[0] * d, 0, w[1] * d]); } }
        B.quad(P([a0[0] - w[0], a0[1] - w[1]], fundo(t0)), P([a1[0] - w[0], a1[1] - w[1]], fundo(t1)), P([a1[0] + w[0], a1[1] + w[1]], fundo(t1)), P([a0[0] + w[0], a0[1] + w[1]], fundo(t0)), C.ouro, [0, -1, 0]);
        if (i < m) { const b0 = q((i + 1) / m, t0), b1 = q((i + 1) / m, t1); vidro.push([P(a0, alt(t0) + .03), P(b0, alt(t0) + .03), P(b1, alt(t1) + .03), P(a1, alt(t1) + .03)]); for (const v of [1, -1]) B.quad(P(a1, alt(t1)), P(b1, alt(t1)), P(lerp(b1, b0, .06), alt(t1) - .02 * v), P(lerp(a1, a0, .06), alt(t1) - .02 * v), C.grade, [0, v, 0]); } }
      const top = alt(1) + .12, low = alt(1) - (n[1] > 0 ? .12 : .75); for (const [v, o] of [[N, .04], [neg, -.04]]) { const f = O.map(c => [c[0] + n[0] * o, c[1] + n[1] * o]); B.quad(P(f[0], low), P(f[1], low), P(f[1], top), P(f[0], top), C.viga, v); if (n[1] <= 0) furos(f[0], f[1], low, .87, [v[0], v[2]], .02); } // testeira furada; na face da rua as costelas ficam à mostra
    }
    const c4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]], inner = c4.map(q => [q[0] * (IN[0] - .3), q[1] * (IN[1] - .3)]); B.quad(...inner.map(q => P(q, V1 - .25)), '#efeee8', [0, -1, 0]); B.quad(...inner.map(q => P(q, V1 - .1)), C.viga, [0, 1, 0]); // forro branco em grelha
    for (let x = -IN[0] + 1.5; x < IN[0]; x += 1.5) box(MID[0] + x, MID[1], V1 - .42, .1, .17, IN[1] * 2 - .7, C.grade, D); for (let z = -IN[1] + 1.5; z < IN[1]; z += 1.5) box(MID[0], MID[1] + z, V1 - .42, IN[0] * 2 - .7, .17, .1, C.grade, D);
    for (const q of c4) { const x = MID[0] + q[0] * (IN[0] - .35), z = MID[1] + q[1] * (IN[1] - .35), y = H(x, z) + .3; torno(B, x, y, z, [[.22, 0], [.22, V0 - y]], C.aco, 10); torno(B, x, y, z, [[.42, 0], [.42, .1], [.3, .16], [.44, 2.9]], C.ouro, 14); solids.push(c4.map(v => [x + v[0] * .38, z + v[1] * .38])); }
    for (const [x, z] of [[-5, -3], [5, -3], [-5, 3], [5, 3]]) { box(MID[0] + x, MID[1] + z, V1 - .5, 1.3, .1, .3, '#fff2b8'); B.quad(P([x - .65, z - .15], V1 - .51), P([x + .65, z - .15], V1 - .51), P([x + .65, z + .15], V1 - .51), P([x - .65, z + .15], V1 - .51), '#fff2b8', [0, -1, 0]); heads.push([MID[0] + x, MID[1] + z]); }
    const g = new THREE.BufferGeometry(), v = []; for (const [a, b, c, d] of vidro) v.push(...a, ...b, ...c, ...a, ...c, ...d); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#eef4f4', transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false })));
    roofs.push({ p: c4.map(q => [MID[0] + q[0] * OUT[0], MID[1] + q[1] * OUT[1]]), y: V0 }); }

  // ---------- Piccola Garibaldi: a cidade em miniatura atrás do vidro ----------
  { const q = [[-869, -286.8], [-869, -283.4], [-861.5, -281.9], [-857.6, -283.6], [-857.6, -286.8]], y = Y - .25, N = q.length, m = meio(q), es = q.map((a, i) => { const b = q[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], s = n[0] * (a[0] - m[0]) + n[1] * (a[1] - m[1]) > 0 ? 1 : -1; return edge(a, b, n.map(v => v * s)); }), T = y + 3.4, pane = [];
    for (const e of es) { const S = (y0, y1, o, c) => B.quad([e.a[0] + e.n[0] * o, y0, e.a[1] + e.n[1] * o], [e.c[0] + e.n[0] * o, y0, e.c[1] + e.n[1] * o], [e.c[0] + e.n[0] * o, y1, e.c[1] + e.n[1] * o], [e.a[0] + e.n[0] * o, y1, e.a[1] + e.n[1] * o], c, [e.n[0], 0, e.n[1]]);
      S(y - .3, y + .85, .06, '#70767a'); for (const v of [.55, .68, .8]) S(y + v, y + v + .05, .09, '#9aa0a3'); S(y + .85, y + 1.1, 0, '#8a5a38'); S(T - .1, T + .45, .12, C.viga); B.quad(...[[e.a, T + .45, 0], [e.c, T + .45, 0], [e.c, T + .45, .12], [e.a, T + .45, .12]].map(([c, h, o]) => [c[0] + e.n[0] * o, h, c[1] + e.n[1] * o]), C.viga, [0, 1, 0]); B.box(e.a[0], y + .8, e.a[1], e.u, .1, T - y - .8, .1, C.aco); pane.push([[e.a[0], y + 1.1, e.a[1]], [e.c[0], y + 1.1, e.c[1]], [e.c[0], T, e.c[1]], [e.a[0], T, e.a[1]]]);
      if (e.n[1] > .5) { const f = e.u[0] > 0 ? e : { ...e, a: e.c, c: e.a, u: e.u.map(v => -v) }; plate(f, f.l / 2, T + .17, .14, 3, .36, text(3, .36, 512, (g, w, h) => { g.fillStyle = '#26282b'; g.font = `500 ${h * .8}px Helvetica,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PICCOLA GARIBALDI', w / 2, h / 2, w * .98); }), 1); } }
    flat(B, q, T + .46, C.aco); B.quad(...[q[0], q[1], q[3], q[4]].map(v => [v[0], T - .05, v[1]]), '#4b5155', [0, -1, 0]); flat(B, q, y + 1.1, '#6f8f4a'); solids.push(q);
    const casa = (x, z, w, d, h, wall, tile, up = 0) => { const Y0 = y + 1.1 + up; box(x, z, Y0, w, h, d, wall, D); for (const s of [-1, 1]) { D.quad([x - w * .56, Y0 + h, z + d * .58 * s], [x + w * .56, Y0 + h, z + d * .58 * s], [x + w * .56, Y0 + h * 1.5, z], [x - w * .56, Y0 + h * 1.5, z], tile, [0, 1, s]); D.tri([x + w / 2 * s, Y0 + h, z - d / 2], [x + w / 2 * s, Y0 + h, z + d / 2], [x + w / 2 * s, Y0 + h * 1.5, z], wall, [s, 0, 0]); } for (let i = -1; i <= 1; i++) box(x + i * w * .3, z + d / 2, Y0 + h * .35, w * .12, h * .35, .02, '#3c4a55', D); };
    box(-863, -286.1, y + 1.1, 10.6, .45, 1.2, '#7a7d78', D); // morro ao fundo
    for (const [i, x] of [-868, -866.6, -865.2, -861.4, -860, -858.6].entries()) casa(x, -286, .8, .55, .4, ['#f4f1e8', '#e8a48c', '#f0dfa6', '#f4f1e8', '#d8c7a0', '#e9e2d2'][i], i % 2 ? '#8d8f90' : C.telha, .45);
    casa(-866.6, -284.3, 1, .6, .5, '#f0dfa6', '#8d8f90'); casa(-859.4, -284.3, 1.1, .6, .45, '#eccb62', '#9aa0a3'); casa(-868, -284.6, .8, .6, .4, '#f4f1e8', C.telha);
    casa(-863.3, -284.4, 1.5, .6, .6, '#efe6d2', C.telha); box(-862.3, -284.4, y + 1.1, .36, 1, .36, '#efe6d2', D); torno(D, -862.3, y + 2.1, -284.4, [[.24, 0], [.02, .65]], '#a03a2c', 6); // igreja matriz
    torno(D, -861, y + 1.1, -285, [[.22, 0], [.22, .75], [.3, .78], [.02, 1]], '#e6e4dc', 9); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; D.box(-863 + Math.cos(a) * 4.6, y + 1.12, -284.6 + Math.sin(a) * .95, [Math.sin(a) * 4.6 / Math.hypot(Math.sin(a) * 4.6, Math.cos(a) * .95), -Math.cos(a) * .95 / Math.hypot(Math.sin(a) * 4.6, Math.cos(a) * .95)], Math.hypot(Math.sin(a) * 1.2, Math.cos(a) * .25) + .03, .03, .09, '#4b4a48'); } // ferrovia
    for (const [x, c] of [[-864.4, '#26282b'], [-863.9, '#f0b429'], [-863.4, '#8d2a24']]) box(x, -283.68, y + 1.15, .42, .17, .15, c, D); for (let i = 0; i < 14; i++) torno(D, -868.3 + i * .78, y + 1.1, -285.2 + (i % 3) * .25, [[.02, 0], [.12, .1], [.02, .34]], C.mato[i % 4], 5);
    box(-863, -285, T - .14, 6, .05, .12, '#fff2b8'); const g = new THREE.BufferGeometry(), v = []; for (const [a, b, c, d] of pane) v.push(...a, ...b, ...c, ...a, ...c, ...d); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#bfe0e8', transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }))); }

  // ---------- quiosque, bancos, árvores do lado da rua e roseiras ----------
  { const o = at(-889.5, -262.4), c4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; block(o, 0, 0, -.3, 3.6, 2.9, 2.8, '#b7ab9b'); for (const [a, b, sx, sz] of [[0, 1.42, 2, .06], [1.82, 0, .06, 1.6]]) { block(o, a, b, 1, sx + .16, 1.36, sz * (sx > sz ? 1 : 1.1), C.viga); block(o, a * 1.01, b * 1.02, 1.08, sx, 1.2, sz, C.vidro); }
    const e = c4.map(q => [o.x + q[0] * 2.3, o.y + 2.55, o.z + q[1] * 1.9]), t = [o.x, o.y + 3.5, o.z]; for (let i = 0; i < 4; i++) { const a = e[i], b = e[(i + 1) % 4]; B.tri(a, b, t, C.telha, [(a[0] + b[0]) / 2 - o.x, 1.5, (a[2] + b[2]) / 2 - o.z]); } B.quad(...e, '#d8cdb8', [0, -1, 0]); hit(o, 1.8, 1.4); }
  for (const [x, z, u] of [[-879, -281.6, [.86, -.5]], [-871.5, -286.6, [.88, -.47]], [-853, -287.9, [1, 0]], [-847, -287.6, [1, 0]], [-874, -266.2, [1, 0]], [-866, -266.2, [1, 0]], [-858, -266.2, [1, 0]]]) banco(at(x, z, u));
  for (const x of [-883, -875.5, -868, -860.5, -853, -845.5]) { const z = -260.6, y = H(x, z) + .3; trees.push({ x, z, t: 0, s: .58 }); torno(D, x, y, z, [[.35, 0], [.55, .25], [.1, .5]], C.mato[2], 7); for (let i = 0; i < 9; i++) D.box(x + Math.cos(i * 2.4) * .8, y + 1.4 + (i % 4) * .27, z + Math.sin(i * 2.4) * .8, [1, 0], .12, .2, .12, '#d92f3c'); }
  for (const [x, z] of [[-894.6, -266.4], [-848, -268], [-848, -276]]) { const o = at(x, z); torno(B, x, o.y - .1, z, [[1.25, 0], [1.25, .35], [1.05, .36]], C.mureta, 16); for (let i = 0; i < 16; i++) { const a = i * 2.4, R = .95 * Math.sqrt((i + .5) / 16), X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R; torno(D, X, o.y + .2, Z, [[.08, 0], [.24, .25], [.05, .55]], C.mato[i % 4], 5); for (let j = 0; j < 2; j++) D.box(X + (j - .5) * .2, o.y + .5 + j * .14, Z + (i % 3 - 1) * .1, [Math.cos(i), Math.sin(i)], .14, .13, .14, ['#d92f4b', '#f07aa8', '#fff2ea', '#c8203a'][(i + j) % 4]); } hit(o, 1.1, 1.1); }
  [[-896.5, -262], [-887, -272], [-879.2, -260.2], [-864.2, -260.2], [-849.2, -260.2], [-842.6, -271.5], [-842.6, -284]].forEach(([x, z], i) => poste(at(x, z), i)); // a obra previa a iluminação da Buarque de Macedo
  for (const [x, z] of [[-850, -262.4], [-880, -264]]) vaso(at(x, z), 0);
}
