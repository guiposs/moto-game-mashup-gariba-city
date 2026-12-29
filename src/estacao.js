import * as THREE from 'three';
import { wallKit, FONT } from './parts.js';
import { buildTrain } from './trem.js';

// Estação Férrea de Garibaldi (1917/18). Modelo próprio; fotos de turismo, da prefeitura e do Wikimedia serviram só de referência.
// Das fotos: paredes ocre com pilastras e faixa brancas, "Garibaldi" nas duas empenas, respiro redondo, telhado de duas águas que se estende sobre a plataforma
// com mãos-francesas marrons, plataforma alta com rampas, anexo e pórtico no lado sudeste, casinha separada, hortênsias, palmeiras, postes altos e a máquina verde no gramado.
// Deduzido: ordem das portas e janelas, medidas finas, posição exata de árvores, bancos e postes.
export const ESTACAO = { wall: '#f3c878', white: '#f4ecda', brown: '#54302a', door: '#63382f', tile: '#6e4238', tile2: '#9c4a38', glass: '#7fa9b4', green: '#2f6a55', steel: '#59666b', pave: '#cdbf9f', curb: '#8b857c' };
const C = ESTACAO;

/** k: ferramentas de world.js. corners: contorno do prédio no mapa. Devolve o ponto da estação e a boca da chaminé. */
export function buildEstacao(k, corners, rail) {
  const { B, D, H, scene, ribbon, solids, covers, roofs, trees, heads, yard, nearRoad } = k, { sheet, bar, edge, text, plate } = wallKit(k);
  // s = ao longo do prédio, para sudeste; t = para os trilhos (negativo: rua). O canto 3 é o do noroeste, lado dos trilhos
  const o = corners[3], far = corners[2], L = Math.hypot(far[0] - o[0], far[1] - o[1]), u = [(far[0] - o[0]) / L, (far[1] - o[1]) / L], v = [-u[1], u[0]], W = 8.14;
  const P = (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t], neg = q => q.map(c => -c), P3 = (s, t, y) => { const q = P(s, t); return [q[0], y, q[1]]; };
  const rect = (s0, s1, t0, t1) => [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)], g = (s, t) => H(...P(s, t)), F = g(L / 2, 0) + .8; // F: piso da plataforma
  const quad = (pts, color, n, batch = B) => batch.quad(...pts, color, n), box = (s, t, y, ds, dy, dt, color, batch = B) => { const q = P(s, t); batch.box(q[0], y, q[1], u, ds, dy, dt, color); };
  /** Viga entre dois pontos [s, t, y] no plano da empena (s constante). */
  const beam = (s, a, b, w = .14, d = .14, batch = D) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2];
    const c = [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], q = (i, e) => P3(s + e * d / 2, c[i][0], c[i][1]);
    for (const e of [-1, 1]) quad([0, 1, 2, 3].map(i => q(i, e)), C.brown, [u[0] * e, 0, u[1] * e], batch);
    for (const [i, j, m] of [[0, 1, 1], [3, 2, -1]]) quad([q(i, -1), q(j, -1), q(j, 1), q(i, 1)], C.brown, [v[0] * n[0] * m, n[1] * m, v[1] * n[0] * m], batch);
  };
  /** Água de telhado ao longo de s, do ponto [t, y] alto ao baixo: telha em cima, forro embaixo, tábua nas empenas. */
  const slope = (s0, s1, a, b, tile, under = C.white) => {
    const n = [-(b[1] - a[1]), b[0] - a[0]], m = Math.sign(n[1]), N = [v[0] * n[0] * m, n[1] * m, v[1] * n[0] * m], th = .16, put = d => [P3(s0, a[0], a[1] + d), P3(s1, a[0], a[1] + d), P3(s1, b[0], b[1] + d), P3(s0, b[0], b[1] + d)];
    quad(put(th), tile, N); quad(put(0), under, neg(N));
    const w = Math.sign(b[0] - a[0]); quad([P3(s0, b[0], b[1] - .06), P3(s1, b[0], b[1] - .06), P3(s1, b[0], b[1] + th), P3(s0, b[0], b[1] + th)], C.brown, [v[0] * w, 0, v[1] * w]);
    for (const [s, e] of [[s0, -1], [s1, 1]]) for (const f of [0, .1]) quad([P3(s + e * .05 - e * f, a[0], a[1] - .2), P3(s + e * .05 - e * f, b[0], b[1] - .2), P3(s + e * .05 - e * f, b[0], b[1] + th + .03), P3(s + e * .05 - e * f, a[0], a[1] + th + .03)], C.brown, [u[0] * e * (f ? -1 : 1), 0, u[1] * e * (f ? -1 : 1)]);
  };
  /** Casa de duas águas com a cumeeira ao longo de s. */
  const house = (s0, s1, t0, t1, floor, eave, rise, ov, tile) => {
    const low = Math.min(...rect(s0, s1, t0, t1).map(q => H(...q))) - .5, tm = (t0 + t1) / 2, pitch = rise / ((t1 - t0) / 2), y = floor + eave;
    const W1 = edge(P(s0, t1), P(s1, t1), v), W2 = edge(P(s0, t0), P(s1, t0), neg(v)), G1 = edge(P(s0, t0), P(s0, t1), neg(u)), G2 = edge(P(s1, t0), P(s1, t1), u);
    for (const e of [W1, W2, G1, G2]) { sheet(e, 0, e.l, low, y, 0, C.wall); sheet(e, 0, e.l, low, floor + .18, .03, C.curb, D); }
    for (const [s, e] of [[s0, -1], [s1, 1]]) B.tri(P3(s, t0, y), P3(s, t1, y), P3(s, tm, y + rise), C.wall, [u[0] * e, 0, u[1] * e]);
    for (const m of [-1, 1]) slope(s0 - ov, s1 + ov, [tm, y + rise + .02], [tm + m * ((t1 - t0) / 2 + ov), y - pitch * ov + .02], tile);
    box((s0 + s1) / 2, tm, y + rise + .1, s1 - s0 + ov * 2, .16, .3, tile);
    return { W1, W2, G1, G2 };
  };
  const door = (e, s, y, w = 1.15, h = 2.5) => { sheet(e, s - w / 2 - .14, s + w / 2 + .14, y, y + h + .14, .04, C.white, D); sheet(e, s - w / 2, s + w / 2, y, y + h, .07, C.door, D); for (const q of [-1, 1]) for (const [a, b] of [[.18, 1.05], [1.2, h - .5]]) sheet(e, s + q * w / 4 - w / 6, s + q * w / 4 + w / 6, y + a, y + b, .085, C.brown, D); sheet(e, s - w / 2 + .1, s + w / 2 - .1, y + h - .38, y + h - .1, .09, C.glass, D); };
  const window = (e, s, y, w = 1.1, h = 1.5) => { sheet(e, s - w / 2 - .12, s + w / 2 + .12, y - .12, y + h + .12, .04, C.white, D); sheet(e, s - w / 2, s + w / 2, y, y + h, .06, C.brown, D); for (const q of [-1, 1]) for (const r of [0, 1]) sheet(e, s + q * w / 4 - w / 4 + .07, s + q * w / 4 + w / 4 - .05, y + .06 + r * h * .62, y + (r ? h - .06 : h * .6), .075, C.glass, D); bar(e, s, y - .2, w + .4, .1, .16, C.white, 0, D); };

  // ---------- corpo principal ----------
  const eave = F + 4.35, ridge = F + 8.1, mid = -W / 2, low = Math.min(...rect(0, L, -W, 0).map(q => H(...q))) - .6;
  const track = edge(P(0, 0), P(L, 0), v), road = edge(P(0, -W), P(L, -W), neg(v)), nw = edge(P(0, -W), P(0, 0), neg(u)), se = edge(P(L, 0), P(L, -W), u);
  for (const e of [track, road, nw, se]) { sheet(e, 0, e.l, low, eave, 0, C.wall); sheet(e, 0, e.l, low, F + .25, .05, C.curb); }
  for (const [s, e] of [[0, nw], [L, se]]) {
    B.tri(P3(s, -W, eave), P3(s, 0, eave), P3(s, mid, ridge), C.wall, [e.n[0], 0, e.n[1]]);
    for (const q of [.3, W / 2, W - .3]) sheet(e, q - .3, q + .3, F + .25, eave - .55, .06, C.white);
    sheet(e, 0, W, eave - .6, eave + .5, .07, C.white);
    plate(e, W / 2, eave - .05, .1, 5.6, 1.12, text(5.6, 1.12, 1024, (c, x, h) => { c.fillStyle = C.brown; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${h * .86}px "DIN Condensed","Barlow Condensed","Arial Narrow",${FONT}`; c.letterSpacing = `${h * .1}px`; c.fillText('Garibaldi', x / 2, h * .54, x * .96); }), 1);
    // respiro redondo com venezianas
    const disc = (r, off, color) => { for (let i = 0; i < 20; i++) { const f = a => { const t = W / 2 + Math.cos(a) * r, q = [e.a[0] + e.u[0] * t + e.n[0] * off, e.a[1] + e.u[1] * t + e.n[1] * off]; return [q[0], F + 6.05 + Math.sin(a) * r, q[1]]; }, z = [e.a[0] + e.u[0] * W / 2 + e.n[0] * off, F + 6.05, e.a[1] + e.u[1] * W / 2 + e.n[1] * off]; D.tri(z, f(i * Math.PI / 10), f((i + 1) * Math.PI / 10), color, [e.n[0], 0, e.n[1]]); } };
    disc(.62, .05, C.brown); disc(.46, .09, C.white); for (let y = -.28; y <= .3; y += .14) bar(e, W / 2, F + 6.03 + y, .74, .04, .05, C.brown, .09, D);
    for (const t of [-.9, mid - 2.2, mid, mid + 2.2, -W + .9]) box(s + (s ? .45 : -.45), t, (t === mid ? ridge : ridge - Math.abs(t - mid) * .92) - .34, .9, .2, .2, C.brown); // pontas das terças
  }
  slope(-1, L + 1, [mid, ridge], [-W - 2.2, ridge - (W / 2 + 2.2) * .92], C.tile);
  slope(-1, L + 1, [mid, ridge], [.25, ridge - (W / 2 + .25) * .92], C.tile); const kink = ridge - (W / 2 + .25) * .92; slope(-1, L + 1, [.25, kink], [4.3, kink - 1.05], C.tile); // sobre a plataforma, a água fica mais deitada
  box(L / 2, mid, ridge + .1, L + 2, .18, .34, C.tile);
  const bays = 9, step = L / bays;
  for (let i = 0; i <= bays; i++) { // mãos-francesas dos dois lados
    const s = clampS(i * step), top = kink - .12;
    beam(s, [.1, F + 2.2], [.1, top], .18, .18); beam(s, [0, top - .55], [4.1, top - 1.1 + .12], .16); beam(s, [.1, F + 2.3], [3, top - .95], .16); beam(s, [.1, top - .15], [1.9, top - 1.25], .12);
    beam(s, [-W - .08, F + 1.6], [-W - .08, F + 3.4], .16, .16); beam(s, [-W - .08, F + 1.75], [-W - 1.9, ridge - (W / 2 + 1.9) * .92 - .1], .14); beam(s, [-W, ridge - (W / 2 + 1.9) * .92 - .1], [-W - 2.1, ridge - (W / 2 + 1.9) * .92 - .1], .14);
    for (const e of [track, road]) sheet(e, Math.max(0, s - .24), Math.min(L, s + .24), F + .25, eave, .055, C.white);
  }
  function clampS(s) { return Math.min(L - .1, Math.max(.1, s)); }
  for (let i = 0; i < bays; i++) { const s = (i + .5) * step; i % 2 ? window(track, s, F + 1) : door(track, s, F); i % 3 === 1 ? door(road, s, F, 1.15, 2.4) : window(road, s, F + 1); }
  for (let i = 1; i < bays; i += 2) { box(i * step, .5, F + 3.35, .1, .5, .1, C.brown, D); box(i * step, .62, F + 3, .26, .34, .26, '#fff2b8', D); } // lanternas

  // ---------- plataforma, rampas e guarda-corpos ----------
  const T = 4.6, base = Math.min(...rect(-5, L + 6, 0, T).map(q => H(...q))) - .4;
  const deck = (s0, s1, t0, t1, a = F, b = F) => { quad([P3(s0, t0, a), P3(s1, t0, b), P3(s1, t1, b), P3(s0, t1, a)], '#d9d0bd', [0, 1, 0]); for (const [t, m] of [[t0, -1], [t1, 1]]) quad([P3(s0, t, base), P3(s1, t, base), P3(s1, t, b), P3(s0, t, a)], C.curb, [v[0] * m, 0, v[1] * m]); for (const [s, y, m] of [[s0, a, -1], [s1, b, 1]]) quad([P3(s, t0, base), P3(s, t1, base), P3(s, t1, y), P3(s, t0, y)], C.curb, [u[0] * m, 0, u[1] * m]); };
  const rail2 = (s0, s1, t, a, b, dir) => { const n = 7; for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, y = a + (b - a) * i / n; box(s, t, y, .05, 1, .05, C.brown, D); } for (const q of [.12, .98]) quad([P3(s0, t, a + q - .04), P3(s1, t, b + q - .04), P3(s1, t, b + q + .04), P3(s0, t, a + q + .04)], C.brown, [v[0], 0, v[1]], D), quad([P3(s0, t, a + q - .04), P3(s1, t, b + q - .04), P3(s1, t, b + q + .04), P3(s0, t, a + q + .04)], C.brown, neg(v), D), quad([P3(s0, t - .04, a + q + .04), P3(s1, t - .04, b + q + .04), P3(s1, t + .04, b + q + .04), P3(s0, t + .04, a + q + .04)], C.brown, [0, 1, 0], D); };
  deck(0, L, 0, T); deck(-5.5, 0, 1.2, T, g(-5.5, 3) + .02, F); deck(L, L + 3.6, 0, T); deck(L + 3.6, L + 8.6, 1.2, T, F, g(L + 8.6, 3) + .02);
  for (const t of [1.3, T - .1]) { rail2(-5.4, -.1, t, g(-5.5, 3), F); rail2(L + 3.7, L + 8.5, t, F, g(L + 8.6, 3)); }
  deck(.4, L - .4, -W - .6, -W, F - .32, F - .32); // degrau comprido do lado da rua
  box(L / 2, T - .12, F + .005, L, .02, .22, '#f4c430', D);
  for (const i of [1, 3, 5, 7]) { const s = i * step + .1; box(s, .75, F + .42, 1.8, .08, .45, C.door); box(s, .5, F + .55, 1.8, .4, .07, C.door); for (const q of [-.7, .7]) box(s + q, .75, F, .08, .42, .4, C.brown); }
  // cobertura baixa sobre a chegada sudeste
  slope(L + .2, L + 3.8, [0, kink - .55], [4.2, kink - 1.35], C.tile); for (const t of [.2, 4]) box(L + 3.5, t, F, .16, kink - F - (t > 1 ? 1.3 : .6), .16, C.brown); beam(L + 3.5, [.2, F + 1.7], [2.6, kink - 1.15], .14);

  // ---------- anexo, pórtico e casinha ----------
  const a1 = house(L + .05, L + 6, -W, -3.9, F - .3, 2.7, 1.75, .5, C.tile); door(a1.G2, 2.1, F - .3, 1, 2.1); window(a1.W2, 3, F + .7);
  const a2 = house(L + .05, L + 1.9, -3.2, -.6, F, 2.55, .95, .45, C.tile); door(a2.G2, 1.3, F, 1.1, 2.15); deck(L + 1.9, L + 3.6, -3.4, 0); rail2(L + 1.95, L + 3.55, -3.35, F, F);
  const h0 = L + 11, h1 = h0 + 12.4, hf = g(h0 + 6, -3) + .12, c1 = house(h0, h1, -6.7, -.5, hf, 3, 2.5, .6, C.tile2);
  door(c1.W1, 3.2, hf, 1.1, 2.2); window(c1.W1, 6, hf + .95, .9, 1.35); window(c1.W1, 9.6, hf + .95, .9, 1.35); window(c1.W2, 3.5, hf + 1); window(c1.W2, 8.5, hf + 1); window(c1.G2, 4.8, hf + .95, .9, 1.35); window(c1.G1, 3.1, hf + 1);
  sheet(c1.G2, .7, 3.6, hf, hf + 2.6, .05, C.door, D); for (let q = 1; q < 6; q++) sheet(c1.G2, .7 + q * .483 - .02, .7 + q * .483 + .02, hf, hf + 2.6, .065, C.brown, D);
  solids.push(rect(-5.5, L + 8.6, 0, T + .1), rect(0, L, -W - .4, 0), rect(L, L + 6, -W, 0), rect(h0, h1, -6.7, -.5)); covers.push(rect(-1, L + 1, -W - 2.2, 4.3)); roofs.push({ p: rect(-1, L + 1, 0, 4.3), y: kink - 1.05 });

  // ---------- calçamento, canteiros e gramado ----------
  const strip = (s0, s1, t, w, layer, color) => ribbon([P(s0, t), P(s1, t)], w, layer, color, false);
  strip(L + 6, L + 44, -1.7, 9.6, 1, C.pave); strip(-17, 0, -2.2, 9, 1, C.pave);
  const hedge = (s0, s1, t, w, color, h = .7) => { for (let s = s0; s < s1; s += .9) { const y = g(s, t); box(s + .45, t, y - .1, .98, h + .1 + Math.sin(s * 7) * .08, w, '#4f8a3c'); for (let q = 0; q < 5; q++) box(s + ((q * .37) % .9), t + ((q * .53 + s * .3 + 9) % 1 - .5) * w * .9, y + h + Math.sin(s * 7) * .08, .13, .12, .13, color, D); } };
  hedge(-2.4, -.4, -4.1, 7.2, '#ffd23f'); hedge(L + 6.4, L + 10.6, -5.4, 1.2, '#e0527a', .6);
  // frades com corrente na ponta noroeste
  for (let t = -6; t <= 2; t += 2) { box(-17, t, g(-17, t), .14, .85, .14, C.brown); if (t < 2) box(-17, t + 1, g(-17, t + 1) + .55, .03, .04, 2, C.steel, D); }
  const clear = (x, z) => !solids.some(p => Math.hypot(p[0][0] - x, p[0][1] - z) < 1.5);
  const plant = (s, t, kind, size) => { const [x, z] = P(s, t); if (clear(x, z)) trees.push({ x, z, t: kind, s: size }); };
  // hortênsias junto aos trilhos e no barranco; coníferas e palmeiras como na vista aérea
  for (const [a, b, t] of [[-62, -50, 16.5], [-28, -18, 16], [34, 40, 16], [58, 70, 15.5], [L + 46, L + 60, 0]]) for (let s = a; s <= b; s += 1.7) plant(s, t + Math.sin(s * 3) * .5, 3, .8 + (Math.sin(s * 5) + 1) * .2);
  yard.loop.forEach((q, i, p) => { // barranco florido do lado de fora da pista
    if (i % 1 || !p[i + 1]) return; const d = [p[i + 1][0] - q[0], p[i + 1][1] - q[1]], l = Math.hypot(...d) || 1, t = (q[0] - o[0]) * v[0] + (q[1] - o[1]) * v[1]; if (t < 20) return;
    for (let r = 3.4; r < 16; r += 2.3) { const e = Math.sin(i * 12.9 + r * 7.7) * 1.3, sgn = [1, -1].find(m => !yard.has(q[0] - d[1] / l * r * m, q[1] + d[0] / l * r * m, r * .8)); if (sgn && Math.sin(i * .9 + r) > -.75) trees.push({ x: q[0] - d[1] / l * r * sgn + e, z: q[1] + d[0] / l * r * sgn - e, t: 3, s: .85 + Math.abs(e) * .25 }); }
  });
  // mato fechado na encosta atrás da rua
  for (let s = -95; s < 95; s += 5.2) for (let t = -20; t > -46; t -= 5.4) { const [x, z] = P(s + Math.sin(t * 9 + s) * 1.8, t + Math.sin(s * 5) * 1.6); if (!yard.has(x, z, 5) && nearRoad(x, z, 30)?.d > 2.8) trees.push({ x, z, t: Math.sin(s * 3.1 + t) > .8 ? 1 : 0, s: 1.15 + Math.sin(s * 7 + t * 3) * .3 }); }
  for (const [s, t] of [[-36, -2.6], [-24, -2.8], [L + 34, -4.6], [-46, 24]]) plant(s, t, 2, 1);
  for (const [s, t, q] of [[24, 17.5, .75], [30, 19, .8], [52, 18, .85], [60, 20, .7], [-70, 30, .9], [-18, 47, 1]]) plant(s, t, 0, q);
  // postes altos com refletores e bancos ao longo do gramado
  for (const [s, t] of [[-70, 18], [-30, 19.5], [12, 18.5], [46, 21.5]]) { const [x, z] = P(s, t), y = H(x, z); B.box(x, y, z, u, .2, 10, .2, C.steel); B.box(x, y + 9.9, z, u, 1.5, .1, 1.2, C.steel); for (const a of [-.55, .55]) for (const b of [-.45, .45]) { const q = P(s + a, t + b); B.box(q[0], y + 9.68, q[1], u, .4, .2, .3, '#fff2b8'); } heads.push([x, z]); solids.push(rect(s - .2, s + .2, t - .2, t + .2)); }
  for (const [s, t] of [[-40, 27], [-6, 33], [20, 36]]) { const y = g(s, t); box(s, t, y + .42, 1.8, .08, .5, C.door); box(s, t + .24, y + .5, 1.8, .42, .07, C.door); for (const q of [-.7, .7]) box(s + q, t, y, .1, .42, .45, C.curb); solids.push(rect(s - .9, s + .9, t - .3, t + .3)); }
  { // máquina verde antiga (martelo de forja das oficinas) exposta no gramado
    const s = -12, t = 15.5, y = g(s, t); box(s, t, y, 2.4, .5, 1.8, C.curb); box(s, t, y + .5, 1.7, .8, 1.3, C.green); box(s + .45, t, y + 1.3, .7, 1.7, 1, C.green); box(s - .1, t, y + 2.7, 1.5, .75, .95, C.green); box(s - .5, t, y + 1.75, .34, 1, .4, C.steel); box(s - .5, t, y + 3.4, .55, .7, .55, C.green); box(s + .5, t, y + 3.4, .3, .4, 1.3, C.green); solids.push(rect(s - 1.2, s + 1.2, t - .9, t + .9));
  }
  { // parquinho na ponta noroeste do gramado: balanço e escorregador
    const s = -74, t = 24, y = g(s, t); for (const q of [-2, 2]) for (const r of [-.8, .8]) box(s + q, t + r, y, .12, 2.4, .12, '#c8402f'); box(s, t, y + 2.35, 4.3, .12, .12, '#c8402f'); for (const q of [-2, 2]) box(s + q, t, y + 2.3, .12, .12, 1.7, '#c8402f'); for (const q of [-.9, .9]) { for (const r of [-.25, .25]) box(s + q + r, t, y + .55, .03, 1.8, .03, C.steel, D); box(s + q, t, y + .5, .6, .06, .28, '#f4c430'); }
    const e = s + 7; box(e, t, y, 1.3, 1.5, 1.3, '#2c5c94'); box(e, t, y + 2.7, 1.6, .12, 1.6, '#f4c430'); for (const a of [-.6, .6]) for (const b of [-.6, .6]) box(e + a, t + b, y, .1, 2.7, .1, '#c8402f'); quad([P3(e + .6, t - .4, y + 1.5), P3(e + .6, t + .4, y + 1.5), P3(e + 3.3, t + .4, y + .25), P3(e + 3.3, t - .4, y + .25)], '#f4c430', [0, 1, 0]);
    solids.push(rect(s - 2.2, s + 2.2, t - .9, t + .9), rect(e - .7, e + 3.3, t - .7, t + .7));
  }

  // O trem chega de Bento Gonçalves: locomotiva na ponta da plataforma, para a estação continuar à vista do gramado
  const stack = buildTrain({ scene, H, solids, text, ribbon }, rail, P(-3, 6.6));
  const c = P(L / 2, 4); return { x: c[0], z: c[1], stack };
}
