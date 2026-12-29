import * as THREE from 'three';
import { wallKit, glowing } from './parts.js';

// Café Luna Park (R. Buarque de Macedo, 3113, aberto em 1936). Modelo próprio, olhando fotos públicas da fachada (nenhuma entra no jogo).
// Das fotos: três vãos entre quatro pilares com frisos verticais que passam da platibanda, arco sobre o vão do meio, frisa em relevo, janela à esquerda, porta no meio,
// toldos em gomos, placa de xícara e as cores, conferidas numa foto de dia da rua (2025). Do mapa: contorno e largura. Deduzido: alturas (pela proporção), laterais, fundos e telhado.
export const LUNA = { wall: '#e9dfcd', pier: '#a88b78', trim: '#957765', base: '#6f5144', wood: '#4a3026', awning: '#eee6d3', awning2: '#dccfb4', roof: '#6b4a40', pot: '#33262a', side: '#d8cab4' };
const C = LUNA, W = 10.9; // medidas pensadas para 10,9 m de frente; k ajusta à largura do mapa

/** Altura do topo da platibanda, s de 0 a W: reta nas pontas, arco no meio. */
export const crest = s => 5.65 + (Math.abs(s - W / 2) < 1.35 ? .3 + .5 * Math.cos((s - W / 2) / 1.35 * Math.PI / 2) : 0);

/** Salão visto pelo vidro, com o caixilho por cima: tijolo, arandelas, mesas e cadeiras. h: altura do vão; sill: soleira (m). */
function salon(c, w, t, h, sill) {
  const m = w / 1.9, Y = y => t - (y - sill) * m; // m: pixels por metro; Y: altura sobre o piso
  c.fillStyle = '#7d4a34'; c.fillRect(0, 0, w, t);
  for (let r = 0; r * .09 < h; r++) for (let i = -1; i < 9; i++) { c.fillStyle = ['#a5644a', '#96583f', '#b27255', '#8c5039'][(r * 7 + i * 3 + r * i) & 3]; c.fillRect((i + (r % 2) / 2) * .24 * m, r * .09 * m, .225 * m, .078 * m); }
  c.fillStyle = '#5a3a2a'; c.fillRect(0, Y(.28), w, t); c.fillStyle = '#3b241b'; c.fillRect(0, Y(1.05), w, .07 * m);
  for (const x of [.45, 1.45]) { const g = c.createRadialGradient(x * m, Y(2), 0, x * m, Y(2), .75 * m); g.addColorStop(0, '#fff0b8'); g.addColorStop(.12, '#ffce6ecc'); g.addColorStop(1, '#ffb04000'); c.fillStyle = g; c.fillRect(0, 0, w, t); }
  c.strokeStyle = '#1d1310'; c.fillStyle = '#2a1a14'; c.lineWidth = .035 * m;
  for (const x of [.35, 1.55]) { c.beginPath(); c.moveTo((x - .15) * m, Y(.05)); c.lineTo((x - .15) * m, Y(.75)); c.ellipse(x * m, Y(.75), .15 * m, .22 * m, 0, Math.PI, 0); c.lineTo((x + .15) * m, Y(.05)); c.moveTo(x * m, Y(.45)); c.lineTo(x * m, Y(.95)); c.moveTo((x - .15) * m, Y(.45)); c.lineTo((x + .15) * m, Y(.45)); c.stroke(); }
  c.fillStyle = '#e9e0cf'; c.fillRect(.6 * m, Y(.78), .7 * m, .16 * m); c.fillStyle = '#2a1a14'; c.fillRect(.92 * m, Y(.62), .06 * m, t);
  c.fillStyle = C.wood; for (const x of [0, .905, 1.82]) c.fillRect(x * m, 0, .09 * m, t); for (const [y, d] of [[3.2, .09], [2.6, .16], [sill + .09, .09]]) c.fillRect(0, Y(y), w, d * m); for (const x of [.47, 1.38]) c.fillRect(x * m, 0, .05 * m, .6 * m); // caixilho com bandeira
}

/** k: ferramentas de world.js { B, D, H, scene, flat, roof, solids } */
export function buildLuna(k, b) {
  const { B, D, H, scene, flat, roof, solids } = k, { at, sheet, bar, text } = wallKit(k);
  const g = b.edges.reduce((x, e) => e.n[0] - e.n[1] > x.n[0] - x.n[1] ? e : x), f = g.u[0] * g.n[1] - g.u[1] * g.n[0] > 0 ? g : { ...g, a: g.c, c: g.a, u: g.u.map(v => -v) }; // s cresce para a direita de quem olha da rua; g: parede nordeste, a da Buarque de Macedo (b.front cai na rua de trás)
  const y0 = Math.max(H(...f.a), H(...f.c)) + .16, low = Math.min(...b.p.map(q => H(...q))) - .6, K = f.l / W, S = s => s * K;
  const face = (s0, s1, a, c, off, color, batch = B) => sheet(f, S(s0), S(s1), y0 + a, y0 + c, off, color, batch), block = (s, y, w, h, d, color, off = 0, batch = B) => bar(f, S(s), y0 + y, w * K, h, d, color, off, batch);

  // ---------- corpo e telhado, escondido atrás da platibanda ----------
  for (const e of b.edges) sheet(e, 0, e.l, low, y0 + 5.05, 0, e === g ? C.wall : C.side);
  flat(B, b.p, y0 + 5.05, C.trim); roof(b.o, y0 + 5.15, -.3, 2.3, true, C.roof, C.side);

  // ---------- fachada ----------
  sheet(f, 0, f.l, low, y0 + .02, .1, C.base);
  const N = 40; // platibanda em fatias, para seguir o arco
  for (let i = 0; i < N; i++) {
    const s0 = W * i / N, s1 = W * (i + 1) / N, a = y0 + crest(s0), c = y0 + crest(s1), strip = (h0, h1, off, color) => B.quad(at(f, S(s0), a - h0, off), at(f, S(s1), c - h0, off), at(f, S(s1), c - h1, off), at(f, S(s0), a - h1, off), color, [f.n[0], 0, f.n[1]]);
    B.quad(at(f, S(s0), y0 + 3.9, .06), at(f, S(s1), y0 + 3.9, .06), at(f, S(s1), c, .06), at(f, S(s0), a, .06), C.wall, [f.n[0], 0, f.n[1]]);
    B.quad(at(f, S(s0), y0 + 5, -.2), at(f, S(s1), y0 + 5, -.2), at(f, S(s1), c, -.2), at(f, S(s0), a, -.2), C.side, [-f.n[0], 0, -f.n[1]]);
    B.quad(at(f, S(s0), a, -.2), at(f, S(s1), c, -.2), at(f, S(s1), c, .22), at(f, S(s0), a, .22), C.trim, [0, 1, 0]);
    strip(.5, .1, .14, C.pier); strip(.12, 0, .22, C.trim); strip(.56, .48, .17, C.trim); // frisa entre duas molduras
    const m = (s0 + s1) / 2, y = (a + c) / 2 - .44; B.tri(at(f, S(s0 + .02), y, .155), at(f, S(s1 - .02), y, .155), at(f, S(m), y + .27, .155), '#c2a894', [f.n[0], 0, f.n[1]]); // relevo geométrico
  }
  for (const s of [.45, 3.75, 7.15, 10.45]) { // pilar liso embaixo, três frisos verticais em cima
    face(s - .4, s + .4, 0, 3.9, .1, C.pier); for (const q of [-1, 1]) B.quad(at(f, S(s + .4 * q), y0, 0), at(f, S(s + .4 * q), y0, .1), at(f, S(s + .4 * q), y0 + 3.9, .1), at(f, S(s + .4 * q), y0 + 3.9, 0), C.pier, [f.u[0] * q, 0, f.u[1] * q]);
    for (const [q, h] of [[-.27, 5.95], [0, 6.1], [.27, 5.95]]) block(s + q, 3.45, .2, h - 3.45, .26, C.pier, .06);
    block(s, 0, .9, .75, .16, C.base);
  }
  // vãos: s, largura, soleira
  for (const [s, sill] of [[2.1, .85], [5.45, 0], [8.8, .3]]) {
    block(s, 3.75, 2.5, .42, .1, C.pier, .06);
    if (sill) { block(s, 0, 2.5, Math.min(sill, .75), .12, C.base); block(s, sill - .06, 2.05, .08, .2, C.trim); }
    const h = 3.2 - sill, m = new THREE.Mesh(new THREE.PlaneGeometry(1.9 * K, h), glowing(text(1.9, h, 380, (c, w, t) => salon(c, w, t, h, sill)), {}, .55)); m.position.set(...at(f, S(s), y0 + sill + h / 2, .04)); m.rotation.y = Math.atan2(f.n[0], f.n[1]); scene.add(m);
    for (const q of [-1, 1]) { const x = s + q * .45; if (!sill) { block(x, .16, .6, .46, .03, '#5d3e31', .04, D); block(s + q * .1, 1.05, .05, .3, .07, '#c9a45a', .05, D); } }
  }
  for (const [i, ch] of [...'3113'].entries()) { const t = text(.16, .24, 48, (c, w, h) => { c.fillStyle = '#e8d9c4'; c.font = `italic 700 ${h * .95}px Georgia,serif`; c.textAlign = 'center'; c.fillText(ch, w / 2, h * .82); }), m = new THREE.Mesh(new THREE.PlaneGeometry(.16, .24), new THREE.MeshLambertMaterial({ map: t, alphaTest: .5 })); m.position.set(...at(f, S(6.93 + i * .15), y0 + 2.2 + i * .035, .12)); m.rotation.y = Math.atan2(f.n[0], f.n[1]); scene.add(m); }

  // ---------- toldos: um quarto de cúpula em gomos, com a barra ondulada ----------
  const GOMOS = 8, FILAS = 4;
  for (const [s, w] of [[2.1, 2.35], [5.45, 2.6], [8.8, 2.35]]) {
    const P = (i, j) => { const t = Math.PI * i / (GOMOS * 2), h = Math.PI / 2 * j / FILAS; return at(f, S(s) - Math.cos(t) * Math.cos(h) * w / 2 * K, y0 + 2.75 + Math.sin(h) * 1.1, .06 + Math.sin(t) * Math.cos(h) * 1.15); };
    for (let i = 0; i < GOMOS * 2; i++) {
      const t = Math.PI * (i + .5) / (GOMOS * 2), n = [-f.u[0] * Math.cos(t) + f.n[0] * Math.sin(t), .6, -f.u[1] * Math.cos(t) + f.n[1] * Math.sin(t)], color = (i >> 1) % 2 ? C.awning2 : C.awning;
      for (let j = 0; j < FILAS; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; for (const v of [n, n.map(c => -c)]) j === FILAS - 1 ? B.tri(q[0], q[1], q[2], color, v) : B.quad(...q, color, v); }
      const a = P(i, 0), c = P(i + 1, 0), d = i % 2 ? [.2, .13] : [.13, .2]; for (const v of [[n[0], 0, n[2]], [-n[0], 0, -n[2]]]) B.quad(a, c, [c[0], c[1] - d[1], c[2]], [a[0], a[1] - d[0], a[2]], color, v);
    }
  }

  // ---------- placa de xícara, em pé para a calçada: lida pelos dois lados, com a asa sempre para a parede ----------
  const cup = flip => text(1.5, 1.35, 512, (c, w, h) => {
    c.save(); if (flip) { c.translate(w, 0); c.scale(-1, 1); } c.lineJoin = 'round'; c.strokeStyle = '#3a3230'; c.fillStyle = '#efe9dd';
    const oval = (x, y, a, d, line) => { c.lineWidth = line; c.beginPath(); c.ellipse(x, y, a, d, 0, 0, 7); c.fill(); c.stroke(); };
    c.lineWidth = 40; c.beginPath(); c.ellipse(w * .2, h * .33, w * .1, h * .15, 0, 0, 7); c.stroke(); // asa
    oval(w * .54, h * .82, w * .4, h * .13, 14); oval(w * .54, h * .79, w * .24, h * .06, 8);
    c.lineWidth = 16; c.beginPath(); c.moveTo(w * .22, h * .14); c.bezierCurveTo(w * .24, h * .5, w * .36, h * .62, w * .42, h * .78); c.lineTo(w * .66, h * .78); c.bezierCurveTo(w * .72, h * .62, w * .84, h * .5, w * .88, h * .14); c.closePath(); c.fill(); c.stroke();
    oval(w * .55, h * .14, w * .33, h * .1, 14); c.fillStyle = '#5a3a2a'; c.beginPath(); c.ellipse(w * .55, h * .155, w * .26, h * .06, 0, 0, 7); c.fill(); c.restore();
    c.fillStyle = '#3a3230'; c.textAlign = 'center'; c.font = `italic 700 ${h * .25}px "Brush Script MT","Snell Roundhand",Georgia,serif`; c.fillText('Café', w * (flip ? .45 : .55), h * .5);
  });
  const mid = S(5.45), sign = at(f, mid, y0 + 4.85, 1.2);
  for (const q of [-1, 1]) { // q = 1: face vista por quem vem da direita, com a parede à direita
    const n = f.u.map(v => v * q), m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.35), glowing(cup(q > 0), { alphaTest: .5 }, .35));
    m.position.set(sign[0] + n[0] * .01, sign[1], sign[2] + n[1] * .01); m.rotation.y = Math.atan2(n[0], n[1]); scene.add(m);
  }
  for (const y of [4.4, 5.2]) bar(f, mid, y0 + y, .05, .05, .62, C.pot, .06);

  // ---------- vaso com flores, junto à Casa Comunello ----------
  const pot = at(f, S(.5), 0, .75), py = H(pot[0], pot[2]) + .14, O = (i, r, y) => [pot[0] + Math.cos(i * Math.PI / 4) * r, py + y, pot[2] + Math.sin(i * Math.PI / 4) * r];
  for (let i = 0; i < 8; i++) { const n = [Math.cos((i + .5) * Math.PI / 4), 0, Math.sin((i + .5) * Math.PI / 4)]; B.quad(O(i, .2, 0), O(i + 1, .2, 0), O(i + 1, .36, .85), O(i, .36, .85), C.pot, n); B.tri(O(i, .36, .85), O(i + 1, .36, .85), [pot[0], py + 1.05, pot[2]], '#5f8f45', [0, 1, 0]); const p = O(i + .5, .2, .92); D.box(...p, [1, 0], .09, .1, .09, i % 2 ? '#ffd23f' : '#f0a32b'); }
  solids.push([[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]].map(q => [pot[0] + q[0], pot[2] + q[1]]));
}
