import * as THREE from 'three';
import { wallKit, vehicles, car, FONT as font } from './parts.js';

// Cooperativa Cairú. Modelo próprio, olhando a foto da fachada no site da cooperativa (publicada em 03/2023, depois da reforma de 2022):
// tijolo à vista, janelões com persianas, abas chanfradas, testeira metálica escura, logo oval e letras claras.
// Na esquina com a Rua Cairu, o antigo moinho e o silo (1956), onde fica o mercado agropecuário. Vêm de outra foto do site (página "Sobre")
// e de uma de 1977 para os volumes de trás. Deduzidos: térreo, painel do oitão, galpão baixo e as medidas.
export const CAIRU = { brick: '#94604d', fascia: '#59636b', tray: '#5c666c', glass: '#4f8aa3', post: '#d3d3cb', plaster: '#efe9da', roof: '#8fa3ad', green: '#2f9a4b', lime: '#f3f5ef', ledge: '#3f9a72', pane: '#6d8c8a', zinc: '#b4bfc3' };
const C = CAIRU, DARK = '#3b4348', SPLIT = [548, 3.3], BAYS = 7;

/** k: ferramentas de world.js { B, D, H, scene, prepare, flat, roof, ribbon, solids } */
export function buildCairu(k) {
  const { B, D, H, scene, prepare, flat, roof, ribbon, solids } = k;
  const { at, sheet, bar, edge, text, plate } = wallKit(k);
  const block = (p, top, color, cap) => { const b = prepare({ p, k: 'yes', n: '' }, 0), low = Math.min(...p.map(q => H(...q))) - .6; for (const e of b.edges) { sheet(e, 0, e.l, low, top, 0, color); bar(e, e.l / 2, top - .2, e.l + .3, .45, .25, C.post); } flat(B, b.p, top, cap); return b; };
  const facing = (b, x, z) => b.edges.reduce((a, e) => Math.hypot(e.m[0] - x, e.m[1] - z) < Math.hypot(a.m[0] - x, a.m[1] - z) ? e : a);
  const gridWindow = (e, s, y, w, h) => { sheet(e, s - w / 2 - .12, s + w / 2 + .12, y - .12, y + h + .12, .04, '#fffaf0', D); sheet(e, s - w / 2, s + w / 2, y, y + h, .07, C.glass, D); for (const q of [-.17, .17]) bar(e, s + q * w, y, .06, h, .05, '#fffaf0', .07, D); for (const q of [.25, .5, .75]) bar(e, s, y + q * h, w, .05, .05, '#fffaf0', .07, D); };
  const glassDoor = (e, s, y, w, h) => { sheet(e, s - w / 2 - .15, s + w / 2 + .15, y, y + h + .15, .05, C.post); sheet(e, s - w / 2, s + w / 2, y, y + h, .08, C.glass); bar(e, s, y, .08, h, .06, C.post, .08); sheet(e, s - w / 2, s + w / 2, y + 1, y + 1.3, .1, C.green); };

  // ---------- loja ----------
  const floor = H(586, 4) + .1, second = floor + 4.7, eave = second + 2.55, top = eave + 2.7;
  const shop = prepare({ p: [SPLIT, [548, -65.1], [596.94, -68.36], [598.51, -45.27], [599.55, 2.72]], k: 'yes', n: '' }, 0), front = facing(shop, 574, 3), west = facing(shop, 548, -30);
  const low = Math.min(...shop.p.map(q => H(...q))) - .6, flip = front.u[0] < 0; // s cresce para leste em todos os detalhes
  const f = flip ? { ...front, a: front.c, c: front.a, u: front.u.map(v => -v) } : front;
  for (const e of shop.edges) sheet(e, 0, e.l, low, top - .3, 0, e === front || e === west ? C.brick : C.plaster);
  flat(B, shop.p, top - .3, '#b9c2c4');
  sheet(f, 0, f.l, low, floor - .15, .06, '#9a938a');
  const bay = f.l / BAYS;
  for (let i = 0; i <= BAYS; i++) bar(f, Math.min(f.l - .25, Math.max(.25, i * bay)), low, .5, eave - low + .2, .5, C.post);
  for (let i = 0; i < BAYS; i++) {
    const s0 = i * bay + .25, s1 = (i + 1) * bay - .25, w = s1 - s0, door = i === 5;
    // térreo: janelas junto aos pilares, tijolo no meio
    const panes = (a, b, n) => { sheet(f, a, b, floor + .5, floor + 3.42, .05, C.post); for (let q = 0; q < n; q++) for (const [y, h] of [[.6, 1.85], [2.55, .8]]) sheet(f, a + (b - a) * q / n + .06, a + (b - a) * (q + 1) / n - .06, floor + y, floor + y + h, .08, C.glass, D); };
    if (door) glassDoor(f, (s0 + s1) / 2, floor, w * .72, 3); else { if (i) panes(s0, s0 + w * .24, 1); panes(s1 - w * (i ? .24 : .52), s1, i ? 1 : 3); }
    // aba chanfrada entre os andares
    const Q = [[second, .05], [floor + 3.75, 1.35], [floor + 3.45, 1.35], [floor + 3.45, .05]];
    for (let q = 0; q < 3; q++) B.quad(at(f, s0, ...Q[q]), at(f, s1, ...Q[q]), at(f, s1, ...Q[q + 1]), at(f, s0, ...Q[q + 1]), q === 1 ? DARK : C.tray, q === 2 ? [0, -1, 0] : [f.n[0], .6, f.n[1]]);
    for (const s of [s0, s1]) B.quad(at(f, s, ...Q[0]), at(f, s, ...Q[1]), at(f, s, ...Q[2]), at(f, s, ...Q[3]), C.tray, [f.u[0] * (s === s0 ? -1 : 1), 0, f.u[1]]);
    // andar de cima: janelão com persianas; em alguns vãos, manequins da loja de confecções
    sheet(f, s0, s1, second, eave, .05, '#e6dfc8');
    for (let q = 0; q < 2; q++) {
      const a = s0 + w * q / 2 + .08, b = s0 + w * (q + 1) / 2 - .08, open = i === 1 || i === 3;
      sheet(f, a, b, second + .1, eave - .75, .08, open ? C.glass : '#efead6'); sheet(f, a, b, eave - .65, eave - .08, .08, C.glass);
      if (!open) for (let t = a + .16; t < b - (q === (i & 1) ? 1.1 : .1); t += .3) sheet(f, t, t + .13, second + .1, eave - .75, .1, '#cfc7a8', D);
      else for (const [t, c] of [[.3, '#e0527a'], [.62, '#3f6fd0']]) { const s = a + (b - a) * t; sheet(f, s - .17, s + .17, second + .75, second + 1.25, .1, c, D); sheet(f, s - .13, s + .13, second + .15, second + .75, .1, '#39414a', D); sheet(f, s - .09, s + .09, second + 1.28, second + 1.5, .1, '#f0d9c0', D); }
    }
    bar(f, (s0 + s1) / 2, second + .95, w, .07, .06, C.tray, .12);
  }
  // testeira metálica saliente, dobrando na esquina oeste
  const out = 1.7, band = (e, a, b) => {
    sheet(e, a, b, eave, top, out, C.fascia); B.quad(at(e, a, eave, out), at(e, b, eave, out), at(e, b, eave + .25, 0), at(e, a, eave + .25, 0), DARK, [0, -1, 0]);
    B.quad(at(e, a, top, out), at(e, b, top, out), at(e, b, top, -.3), at(e, a, top, -.3), C.tray, [0, 1, 0]); bar(e, (a + b) / 2, top - .12, b - a, .16, .1, DARK, out);
  };
  band(f, -out, f.l + .2); { const s = Math.abs(west.a[1] - 3.3) < 1; band(west, s ? -out : 0, west.l + (s ? 0 : out)); }
  sheet({ ...f, a: [at(f, f.l + .2, 0)[0], at(f, 0, 0, 0)[2]], u: f.n, n: f.u }, 0, out, eave, top, 0, C.fascia);
  // logo e letras
  const oval = text(6, 2.5, 768, (g, w, h) => {
    const el = (r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 * r - 2, h / 2 * (1 - (1 - r) * 2.2) - 2, 0, 0, 7); g.fill(); }; el(1, '#6e2f3a'); el(.965, '#f7f7f2');
    const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#1f8a49'); k.addColorStop(1, '#8cc63f'); el(.925, k);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${h * .56}px ${font}`; g.fillText('Cairú', w / 2, h * .53);
  });
  const letters = text(26, 2.2, 2048, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.textBaseline = 'alphabetic'; g.font = `900 ${h * .74}px ${font}`; g.fillText('Supermercado', 4, h * .72); const x = g.measureText('Supermercado').width + 90; g.font = `900 ${h * .54}px ${font}`; g.fillText('e  Farmácia', x, h * .72); });
  const mid = (eave + top) / 2; plate(f, bay * 1.25, mid, out + .06, 6, 2.5, oval); plate(f, bay * 4.45, mid, out + .06, 26, 2.2, letters);
  for (let i = 0; i < 6; i++) { const s = bay * 2.75 + i * 4.3; bar(f, s, top, .07, .5, .07, DARK, out - .2); bar(f, s, top + .45, .06, .06, 1.7, DARK, out - .2); bar(f, s, top + .3, .32, .2, .2, '#fff2b8', out + 1.4); }

  // ---------- anexo claro, a oeste ----------
  const side = block([[508.12, 3.75], [511.5, -45.02], [532.34, -43.45], [533.9, -64.22], [548, -65.1], SPLIT], floor + 1.5, C.plaster, '#b9c2c4');
  for (const e of side.edges) if (e.l > 12 && e.m[0] < 545) for (let s = 3; s < e.l - 2; s += 4.4) gridWindow(e, s, floor - 1.2, 1.9, 1.5);

  // ---------- antigo moinho e silo, na esquina com a Rua Cairu ----------
  // De sul (avenida) para norte: corpo baixo com oitão, moinho de três andares, silo. s = metros a partir da esquina, t = para dentro do terreno.
  const u = [-.2447, -.9696], n = [.9696, -.2447], O = [644, 9], P = (s, t) => [O[0] + u[0] * s - n[0] * t, O[1] + u[1] * s - n[1] * t], base = H(...P(6, -1)) + .1;
  const LOW = 12.5, MILL = 30, END = 41, F1 = base + 3.5, F2 = base + 7;
  const wall = (a, b, s, t) => prepare({ p: [P(a, 0), P(b, 0), P(b, t), P(a, t)], k: 'yes', n: '' }, 0).edges.forEach(e => sheet(e, 0, e.l, base - 2.5, s, 0, C.lime));
  const east = edge(P(0, 0), P(END, 0), n), south = edge(P(0, 11), P(0, 0), u.map(v => -v)), back = edge(P(MILL, 14), P(LOW, 14), n.map(v => -v));
  const barred = (e, s, y, w = 1.05, h = 2) => { sheet(e, s - w / 2 - .07, s + w / 2 + .07, y - .07, y + h + .07, .03, '#aeb5ac', D); sheet(e, s - w / 2, s + w / 2, y, y + h, .05, C.pane, D); for (const q of [-.17, .17]) bar(e, s + q * w, y, .04, h, .03, C.lime, .05, D); for (let q = 1; q < 6; q++) bar(e, s, y + h * q / 6, w, .04, .03, C.lime, .05, D); };
  const ledge = (e, a, b, y, d = .22) => bar(e, (a + b) / 2, y, b - a, .26, d, C.ledge);

  wall(0, LOW, F2 + .1, 11); wall(LOW, MILL, base + 10.2, 14); wall(MILL, END, base + 16.6, 11);
  const gabled = (a, b, w, y, rise) => { const c = P((a + b) / 2, w / 2 + .2); roof({ x: c[0], z: c[1], u, hl: (b - a) / 2, hw: w / 2 - .25 }, y, .35, rise, false, C.zinc, C.lime); };
  gabled(0, LOW - .3, 11, F2 + .1, 4.2); gabled(LOW, MILL - .3, 14, base + 10.2, 4.6);
  // platibandas e frisos verdes da fachada
  for (const [a, b, y0, y1] of [[0, LOW, F2 - .1, base + 8.1], [LOW, MILL, base + 10, base + 11.9]]) { const m = P((a + b) / 2, .12); B.box(m[0], y0, m[1], u, b - a, y1 - y0, .3, C.lime); ledge(east, a, b, y1 - .12, .12); }
  ledge(east, 0, MILL, F2); ledge(east, 0, 22.2, F1); ledge(east, 24, MILL, F1); ledge(south, 0, south.l, F1);
  for (const s of [3.4, 9.2]) { barred(east, s, F1 + .95, 1.25, 2.1); }
  barred(east, 9.2, base + .9);
  [14.6, 18.1, 21.6, 25, 28.2].forEach((s, i) => { barred(east, s, F2 + .75); if (i !== 2) { barred(east, s, F1 + .75); barred(east, s, base + .9); } barred(back, i * 3.5 + 1.8, F2 + .75); });
  sheet(east, 22.4, 23.7, F1 + .1, F1 + 2.8, .05, C.ledge); sheet(east, 22.52, 23.58, F1 + .1, F1 + 2.15, .08, DARK); glassDoor(east, 22.9, base, 2.2, 2.6);
  glassDoor(east, 4.4, base, 3.6, 2.5);
  // lucarna, casa de máquinas e coroamento do silo
  { const m = P(24.5, 3.4); B.box(m[0], base + 11.4, m[1], u, 2.6, 2.3, 3.2, C.lime); B.box(m[0], base + 13.7, m[1], u, 3, .18, 3.7, C.zinc); for (let q = 0; q < 6; q++) bar(east, 23.5 + q * .4, base + 12.2, .16, 1.2, .05, DARK, -1.78); }
  { const m = P(28.4, 4); B.box(m[0], base + 11, m[1], u, 3.2, 3.9, 5.5, C.lime); B.box(m[0], base + 14.9, m[1], u, 3.5, .18, 5.9, C.zinc); }
  { const m = P(35.5, 5.5); flat(B, [P(MILL, 0), P(END, 0), P(END, 11), P(MILL, 11)], base + 16.6, C.zinc); B.box(m[0], base + 16.55, m[1], u, END - MILL + .3, .2, 11.4, DARK); roof({ x: m[0], z: m[1], u, hl: 3, hw: 2.6 }, base + 17.6, .4, 1.3, false, C.zinc, C.lime); B.box(m[0], base + 16.6, m[1], u, 5.6, 1.1, 4.8, C.lime); }
  const cell = (END - MILL) / 4; for (let i = 0; i <= 4; i++) bar(east, Math.min(END - .06, Math.max(MILL + .06, MILL + i * cell)), base - 2, .1, 18.4, .05, '#8d958c');
  // letreiros pintados
  const green = '#2c8a5e', paint = (e, str, s, y, w, h, narrow = .74) => plate(e, s, y, .06, w, h, text(w, h, Math.min(2048, Math.round(w * 110)), (g, W, K) => { g.fillStyle = green; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(W / 2, K * .54); g.font = `700 ${K * .86}px "Avenir Next","Trebuchet MS",sans-serif`; const f = Math.min(narrow, W * .97 / g.measureText(str).width); g.scale(f, 1); g.fillText(str, 0, 0); }), 1);
  paint({ ...east, n }, 'COOPERATIVA AGRÍCOLA CAIRÚ LTDA.', (LOW + MILL) / 2, base + 10.85, 16.6, 1.15, 1);
  [...'SILO'].forEach((ch, i) => { const s = MILL + (i + .5) * cell; paint(east, ch, s, base + 15.55, 1.3, 1.3); sheet(east, s - .55, s + .55, base + 13.5, base + 14.5, .05, C.pane, D); bar(east, s, base + 13.98, 1.1, .05, .04, C.lime, .05, D); });
  paint(east, 'BALANÇA', MILL + cell / 2 + .1, F1 - .2, 2.3, .6);
  const badge = text(6.4, 2.3, 1024, (g, w, h) => {
    g.beginPath(); g.moveTo(w * .06, 6); g.lineTo(w * .94, 6); g.lineTo(w * .94, h * .16); g.quadraticCurveTo(w * 1.02, h * .33, w * .94, h * .52); g.lineTo(w * .94, h * .66); g.lineTo(w * .76, h * .66); g.quadraticCurveTo(w * .72, h - 6, w * .62, h - 6); g.lineTo(w * .38, h - 6); g.quadraticCurveTo(w * .28, h - 6, w * .24, h * .66); g.lineTo(w * .06, h * .66); g.lineTo(w * .06, h * .52); g.quadraticCurveTo(-w * .02, h * .33, w * .06, h * .16); g.closePath();
    g.fillStyle = '#2fa84f'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#1d6b3a'; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${h * .23}px ${font}`; g.fillText('MERCADO AGROPECUÁRIO', w / 2, h * .37, w * .84);
    g.fillStyle = '#8cc63f'; g.beginPath(); g.ellipse(w / 2, h * .74, w * .115, h * .17, 0, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#fff'; g.font = `900 ${h * .19}px ${font}`; g.fillText('Cairú', w / 2, h * .75);
  });
  plate(east, 5.4, F1 - .1, .4, 6.4, 2.3, badge);
  // oitão da avenida: painel verde e logo oval (o desenho do painel não aparece na foto)
  bar(south, 5.5, base + 3.9, 8.6, 3.5, .3, '#1d5f4c', .05); plate(south, 5.5, base + 8.55, .4, 4.4, 1.85, oval);

  // galpão baixo atrás, com portão para a avenida
  const shed = block([[598.51, -45.27], [615.43, -49.43], [621.43, -28.93], P(39, 10.5), P(.8, 10.5), [622.21, 12.83], [619.6, 7.13], [601.89, 12.32], [599.55, 2.72]], base + 4.6, C.lime, C.zinc);
  const gate = facing(shed, 610.7, 9.7); sheet(gate, gate.l / 2 - 2.7, gate.l / 2 + 2.7, base - .8, base + 3.2, .05, '#a9b0b2'); for (let q = 0; q < 8; q++) bar(gate, gate.l / 2, base - .4 + q * .45, 5.4, .05, .04, '#7f888b', .05);
  for (const s of [2.4, gate.l - 2.4]) barred(gate, s, base + 1.4, 1.6, 1.4); { const e = facing(shed, 628, 12); if (e.l > 6) for (const q of [.3, .7]) barred(e, e.l * q, base + 1.4, 1.6, 1.4); }

  // ---------- pátio e carros ----------
  ribbon([[551, 6.9], [575, 6.7], [598, 6.5]], 6.6, 0, '#777a7c', false);
  const cars = vehicles(scene);
  [[553.5, '#f2f2ee'], [557, '#c23a2b'], [564.5, '#2c5c94'], [568, '#e8e9ea'], [578.5, '#3b4045'], [596, '#e0a02b']].forEach(([x, color], i) => {
    const z = 7.1, dx = (H(x + .8, z) - H(x - .8, z)) / 1.6, o = new THREE.Object3D(); o.position.set(x, H(x, z) + .06, z); o.rotation.set(0, i % 2 ? 0 : Math.PI, Math.atan(dx) * (i % 2 ? 1 : -1)); o.updateMatrix();
    car(cars, color, o.matrix);
    solids.push([[-.9, -2], [.9, -2], [.9, 2], [-.9, 2]].map(q => [x + q[0], z + q[1]]));
  });
  cars.done();
}
