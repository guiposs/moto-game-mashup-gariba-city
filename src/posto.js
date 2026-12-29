import * as THREE from 'three';
import { wallKit, vehicles, car, glowing, FONT } from './parts.js';

// Posto SIM, unidade Garibaldi Centro (Av. Independência, 1312). Modelo próprio, olhando a foto da unidade no site da rede (nenhuma foto entra no jogo).
// Da foto: cobertura de cinco lados (a lateral oeste abre em diagonal), faixas azul, branca e verde, logo na ponta leste, cinco colunas, ilhas e bombas, filtro de diesel,
// cavalete de preços sobre o bloco cinza e amarelo, loja de painéis cinza com o canto chanfrado, muro do fundo, respiros dos tanques e gradil verde.
// Do mapa: o terreno. Deduzido: medidas (estimadas pela perspectiva), bombas da segunda fileira, costas da loja e onde o meio-fio é rebaixado.
export const POSTO = { floor: '#b5a791', blue: '#0a4f9e', green: '#5cb531', white: '#f4f4ef', soffit: '#d9d4c8', panel: '#cdd0d0', joint: '#8e9496', light: '#d9dcdb', dark: '#2c3034', steel: '#7d868b', glass: '#4b8494', wall: '#7f888e', post: '#e6e2d6', yellow: '#e5b52c', kerb: '#55585a' };
const C = POSTO, CLEAR = 5.2, FASCIA = 1.05; // vão livre e altura da testeira (m)

/** Marca desenhada em 660 x 300: S e M azuis, i verde em forma de gente. */
function logo(g, w, h, rim) {
  g.save(); g.scale(w / 660, h / 300); g.lineJoin = 'round'; g.textBaseline = 'alphabetic'; g.font = `italic 900 292px "Arial Rounded MT Bold","Arial Black",${FONT}`;
  const man = new Path2D('M180 118 Q258 146 366 50 Q372 176 278 280 Q262 176 180 118 Z'), dot = new Path2D(); dot.arc(272, 56, 39, 0, 7);
  const letters = f => { g[f]('S', 26, 256, 176); g[f]('M', 352, 256, 268); };
  if (rim) { g.strokeStyle = g.fillStyle = rim; g.lineWidth = 46; letters('strokeText'); g.stroke(man); g.stroke(dot); }
  g.fillStyle = C.blue; letters('fillText'); g.fill(dot); g.fillStyle = C.green; g.fill(man); g.restore();
}

/** k: ferramentas de world.js { B, D, H, scene, ribbon, solids, roofs, heads } */
export function buildPosto(k, lot) {
  const { B, D, H, scene, ribbon, solids, roofs, heads } = k, { sheet, bar, edge, text, plate } = wallKit(k);
  // s = para oeste, a partir da esquina nordeste do terreno; t = para dentro (negativo: calçada)
  const north = [...lot].sort((a, b) => a[1] - b[1]).slice(0, 4).sort((a, b) => a[0] - b[0]), nw = north[0], ne = north[3];
  const L = Math.hypot(nw[0] - ne[0], nw[1] - ne[1]), u = [(nw[0] - ne[0]) / L, (nw[1] - ne[1]) / L], v = [u[1], -u[0]], neg = q => q.map(c => -c), T1 = 36;
  const P = (s, t) => [ne[0] + u[0] * s + v[0] * t, ne[1] + u[1] * s + v[1] * t], g = (s, t) => H(...P(s, t)) + .16, rect = (s0, s1, t0, t1) => [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)];
  const box = (s, t, y, a, h, b, color, batch = B) => { const c = P(s, t); batch.box(c[0], y, c[1], u, a, h, b, color); };
  const fan = (p, y, color, up) => { for (let i = 2; i < p.length; i++) B.tri([p[0][0], y, p[0][1]], [p[i - 1][0], y, p[i - 1][1]], [p[i][0], y, p[i][1]], color, [0, up, 0]); };

  // ---------- pátio de concreto, com o meio-fio rebaixado nas duas pontas ----------
  for (let i = 0; i < 6; i++) ribbon([P(-.1, i * 6 + 2.8), P(L, i * 6 + 2.8)], 6.5, 3, C.floor, false); // faixas que se sobrepõem: sem fresta de grama nas emendas
  ribbon([P(0, T1 / 2), P(L, T1 / 2)], T1, 2, C.floor, false, true);
  for (const [a, b] of [[.6, 12], [26.5, L - 4.6]]) ribbon([P((a + b) / 2, .1), P((a + b) / 2, -3.5)], b - a, 3, C.floor, false);
  for (const t of [5.5, 11, 22]) ribbon([P(0, t), P(L, t)], .05, 4, '#8f836f', false);
  for (let s = 6; s < L; s += 6) ribbon([P(s, 0), P(s, 25.5)], .05, 4, '#8f836f', false);

  // ---------- cobertura ----------
  const roof = [P(5, 2), P(21.5, 2), P(34, 14.5), P(25, 31), P(5.5, 27.5)], under = g(12, 10) + CLEAR, mid = P(17, 14);
  roofs.push({ p: roof, y: under }); fan(roof, under, C.soffit, -1); fan(roof, under + FASCIA - .12, C.light, 1); // sem covers: o vão é alto e aberto, e a oclusão somada à sombra deixaria o chão preto
  const rim = roof.map((a, i) => { const b = roof[(i + 1) % 5], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; if (n[0] * (mid[0] - a[0]) + n[1] * (mid[1] - a[1]) > 0) n = neg(n); return edge(a, b, n); });
  for (const e of rim) { let y = under; for (const [h, c] of [[.06, C.white], [.5, C.green], [.08, C.white], [.33, C.blue], [.08, C.white]]) { sheet(e, 0, e.l, y, y + h, 0, c); y += h; } sheet({ ...e, n: neg(e.n) }, 0, e.l, under + FASCIA - .12, y, 0, C.light); }
  // réguas do forro e luminárias embutidas
  const within = (s, t, m) => t > 2 + m && t < 27 - m && s > 5.3 + m && s - t < 19.5 - m * 1.42 && s < 33 - (t - 16) * .5 - m;
  for (let t = 2.6; t < 27; t += .6) { let a = 5.3, b = a; while (within(b + .1, t, 0)) b += .1; if (b > a) { const p = [P(a, t), P(b, t), P(b, t + .05), P(a, t + .05)]; D.quad(...p.map(q => [q[0], under - .012, q[1]]), '#aaa598', [0, -1, 0]); } }
  for (let t = 5; t < 27; t += 4.4) for (let s = 8; s < 34; s += 4.2) if (within(s, t, .8)) { const p = rect(s - .42, s + .42, t - .2, t + .2); B.quad(...p.map(q => [q[0], under - .02, q[1]]), '#fffbe6', [0, -1, 0]); }
  for (const q of [[11, 8], [22, 11], [14, 21]]) heads.push(P(...q));
  const mark = text(2.5, 1.14, 660, (q, w, h) => logo(q, w, h, '#ffffff')), front = rim[0], west = rim[1];
  plate(front, 1.9, under + .58, .08, 2.7, 1.23, mark, 4); plate(west, west.l - 2.2, under + .58, .08, 2.7, 1.23, mark, 4);

  // ---------- colunas, ilhas e bombas ----------
  const kit = vehicles(scene), M = new THREE.Matrix4(), face = Math.atan2(-v[0], -v[1]); // frente da peça: norte (avenida)
  const put = (geo, color, s, t, y, on) => { const p = P(s, t); kit.add(geo, color, M.makeRotationY(face).setPosition(p[0], y, p[1]), on); };
  const cyl = (r, h, n = 20) => new THREE.CylinderGeometry(r, r, h, n).translate(0, h / 2, 0);
  const pump = text(1, 1.62, 320, (q, w, h) => {
    q.fillStyle = '#e9ebea'; q.fillRect(0, 0, w, h * .36); q.fillStyle = C.blue; q.fillRect(0, h * .36, w, h * .47); q.fillStyle = '#fff'; q.fillRect(0, h * .81, w, h * .05); q.fillStyle = C.green; q.fillRect(0, h * .86, w, h * .14);
    q.fillStyle = '#c6cbcb'; q.fillRect(w * .06, h * .04, w * .5, h * .28); q.fillStyle = '#1b2420'; for (const y of [.07, .15, .23]) q.fillRect(w * .1, h * y, w * .34, h * .055);
    q.fillStyle = '#b9e6a0'; q.font = `700 ${h * .045}px ui-monospace,monospace`; q.textBaseline = 'middle'; ['50,00', '7,184', '6,969'].forEach((c, i) => q.fillText(c, w * .15, h * (.1 + i * .08)));
    q.fillStyle = '#2f8fd6'; q.fillRect(w * .62, h * .04, w * .32, h * .28); q.fillStyle = '#fff'; q.fillRect(w * .67, h * .09, w * .22, h * .05); q.fillRect(w * .67, h * .18, w * .15, h * .04);
    for (const x of [.16, .43, .7]) { q.fillStyle = '#dfe3e3'; q.fillRect(w * x, h * .47, w * .14, h * .2); q.fillStyle = '#23272a'; q.fillRect(w * (x + .04), h * .5, w * .06, h * .13); }
  });
  const skin = glowing(pump, {}, .35), hose = (x, y, r) => new THREE.TorusGeometry(r, .022, 6, 22, Math.PI * 1.25).rotateZ(Math.PI * .9).scale(.75, 1.25, 1).translate(x, y, 0);
  const hoop = (s, t, y) => { put(new THREE.TorusGeometry(.17, .065, 8, 14, Math.PI).translate(0, .95, 0).rotateY(Math.PI / 2), C.white, s, t, y); for (const q of [-.17, .17]) put(cyl(.065, .95, 10), C.white, s, t + q, y); };
  const island = (s0, s1, t, col, pumps) => {
    const y = Math.max(g(s0, t), g(s1, t)) + .15, c = P((s0 + s1) / 2, t); B.box(c[0], y - .7, c[1], u, s1 - s0, .7, 1.05, C.kerb); solids.push(rect(s0 - .05, s1 + .05, t - .55, t + .55));
    put(cyl(.2, under - y + .05, 24), C.post, col, t, y); hoop(s0 + .25, t, y); hoop(s1 - .25, t, y); put(kit.box(.16, .5, .16, .06), '#d0392b', col, t - .27, y + .95);
    for (const s of pumps) {
      put(kit.box(1.02, 1.66, .56, .05), C.light, s, t, y); for (const q of [-.6, .6]) put(kit.box(.13, 2.3, .4, .03), C.steel, s + q, t, y + 1.15); put(kit.box(1.62, .24, .8, .05), C.dark, s, t, y + 2.38); // o kit centra as caixas
      put(kit.box(1.02, .9, .56, .04), C.blue, s, t, y + .6);
      for (const n of [-1, 1]) {
        const p = P(s, t + n * .295), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.62), skin); m.position.set(p[0], y + .84, p[1]); m.rotation.y = Math.atan2(v[0] * n, v[1] * n); scene.add(m);
        for (const [x, r] of [[-.27, .26], [0, .3], [.27, .26]]) put(hose(x, .62, r), '#17191b', s, t + n * .33, y);
      }
    }
    return y;
  };
  const y0 = island(7.2, 14, 8.6, 9.6, [11.4]); island(7.2, 14, 17.2, 10.1, [12]); island(18.8, 24.8, 8.9, 20.8, [22.5]); island(23, 29, 13.1, 25, [26.7]); island(28.2, 31, 17.3, 29.4, []);
  put(cyl(.42, .95), '#8b9193', 13.05, 8.6, y0 + .3); put(cyl(.44, .06), C.dark, 13.05, 8.6, y0 + 1.25); for (const [a, b] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) put(kit.box(.06, .4, .06, .01), C.dark, 13.05 + a, 8.6 + b, y0 + .2); // filtro de diesel
  put(kit.box(.46, .85, .46, .06), '#1f8a4c', 10.4, 8.6, y0 + .43); put(kit.box(.52, .1, .52, .04), '#166b3a', 10.4, 8.6, y0 + .9); // lixeira

  // ---------- cavalete de preços ----------
  const board = text(1.25, 1.9, 512, (q, w, h) => {
    q.fillStyle = '#15181a'; q.fillRect(0, 0, w, h); q.textAlign = 'center'; q.textBaseline = 'middle'; const m = 12;
    [['GASOLINA COMUM', '#d9622b', '6,96', 0], ['GNV', '#6f8f4a', '5,54', .5]].forEach(([n, c, price, y]) => { q.fillStyle = c; q.fillRect(m, h * y + m, w - m * 2, h * .16); q.fillStyle = '#fff'; q.font = `800 ${h * .1}px ${FONT}`; q.fillText(n, w / 2, h * (y + .1), w * .88); q.font = `700 ${h * .25}px ui-monospace,Menlo,monospace`; q.fillText(price, w * .46, h * (y + .34), w * .74); q.font = `700 ${h * .09}px ui-monospace,Menlo,monospace`; q.fillText('9', w * .91, h * (y + .26)); });
  });
  { const s = 15.6, t = 1.1, y = g(s, t), c = P(s, t), a = [-u[0] * .87 - v[0] * .5, -u[1] * .87 - v[1] * .5], w = [-a[1], a[0]], m = glowing(board, {}, .45); // a: para quem vem de leste e da avenida
    const at = (d, h) => [c[0] + a[0] * d, h, c[1] + a[1] * d]; let q = at(.28, y - .4); B.box(q[0], q[1], q[2], w, 1.3, 1.35, .56, C.wall); q = at(-.28, y - .4); B.box(q[0], q[1], q[2], w, 1.3, 1.35, .56, C.yellow);
    for (const n of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.9), m); p.position.set(...at(n * .3, y + 1.88)); p.rotation.set(-.13, Math.atan2(a[0] * n, a[1] * n), 0, 'YXZ'); scene.add(p); const back = p.clone(); back.material = new THREE.MeshLambertMaterial({ color: C.dark, side: THREE.BackSide }); scene.add(back); }
    solids.push([[-.7, -.6], [.7, -.6], [.7, .6], [-.7, .6]].map(([i, j]) => [c[0] + w[0] * i + a[0] * j, c[1] + w[1] * i + a[1] * j])); }

  // ---------- loja ----------
  const F = 26, plan = [P(.3, F), P(17.5, F), P(23.5, F + 6), P(23.5, T1), P(.3, T1)], top = under - .55, low = Math.min(...plan.map(q => H(...q))) - .6, inner = P(10, 31); solids.push(plan);
  const walls = plan.map((a, i) => { const b = plan[(i + 1) % 5], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; if (n[0] * (inner[0] - a[0]) + n[1] * (inner[1] - a[1]) > 0) n = neg(n); return edge(a, b, n); }), [shop, cut] = walls;
  for (const e of walls) { sheet(e, 0, e.l, low, top, 0, C.panel); bar(e, e.l / 2, top - .1, e.l, .14, .08, C.light); for (let s = 1.45; s < e.l - .3; s += 1.45) sheet(e, s - .015, s + .015, low, top - .1, .02, C.joint, D); for (const h of [.95, 2.1]) sheet(e, 0, e.l, top - h, top - h + .03, .02, C.joint, D); }
  fan(plan, top - .25, '#a9afb1', 1);
  const y = s => g(s + .3, F - .3), frame = (e, a, b, y, h, c, off = .05) => { sheet(e, a - .07, b + .07, y, y + h + .07, off - .015, C.light); sheet(e, a, b, y, y + h, off, c); };
  const promo = text(1.8, 2.5, 384, (q, w, h) => { q.fillStyle = '#27306f'; q.fillRect(0, 0, w, h); q.textAlign = 'center'; q.textBaseline = 'middle'; for (const [c, str, yy, f] of [['#e4582c', 'PROMOÇÃO', .12, .13], ['#fff', 'TROCA DE ÓLEO', .27, .1], ['#e4582c', '6X', .5, .3], ['#fff', 'SEM JUROS', .75, .12]]) { q.fillStyle = c; q.font = `900 ${h * f}px ${FONT}`; q.fillText(str, w / 2, h * yy, w * .92); } });
  plate(shop, 1.25, y(1.2) + 1.35, .06, 1.8, 2.5, promo, 1);
  frame(shop, 2.75, 3.6, y(3.2), 2.1, '#a9b0b2'); sheet(shop, 2.75, 3.6, y(3.2) + 2.2, y(3.2) + 2.65, .05, C.joint);
  frame(shop, 4.6, 7.2, y(6), 2.75, C.steel); for (let h = .16; h < 2.7; h += .16) bar(shop, 5.9, y(6) + h, 2.6, .03, .025, '#5d666b', .05, D); // porta de enrolar
  frame(shop, 7.6, 9.8, y(8.7), 2.75, '#15181a'); for (const [q, h, c] of [[8.2, .9, '#8d5b34'], [8.9, 1.3, '#3e6f8f'], [9.4, .7, '#b23a2c']]) bar(shop, q, y(8.7), .5, h, .02, c, .055, D); // box de troca de óleo
  const yg = y(13.5); sheet(shop, 10.7, 17, yg + 2.55, yg + 3.3, .05, C.light); sheet(shop, 10.7, 17, yg - .3, yg + 2.55, .04, C.light);
  for (let i = 0; i < 4; i++) { const a = 10.8 + i * 1.55, door = i === 2; sheet(shop, a, a + 1.45, yg + (door ? -.25 : .25), yg + 2.45, .07, C.glass); if (door) { bar(shop, a + .72, yg - .25, .07, 2.7, .05, C.light, .07); for (const q of [.6, .85]) bar(shop, a + q, yg + .85, .03, .5, .06, C.steel, .1, D); } }
  const oval = text(1.9, 1, 512, (q, w, h) => { q.fillStyle = C.blue; q.beginPath(); q.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.ellipse(w / 2, h / 2, w / 2 - 12, h / 2 - 12, 0, 0, 7); q.fill(); q.translate(w * .16, h * .2); logo(q, w * .68, h * .6); });
  plate(shop, 13.9, yg + 2.93, .08, 1.5, .79, oval);
  const yc = g(21, F + 2.5); frame(cut, .9, 3.3, yc + .5, 2, C.glass, .06); frame(cut, 6.2, 7.1, yc - .1, 2.2, C.dark); for (const s of [4.3, 4.85]) { frame(cut, s - .2, s + .2, yc + .9, .75, '#c9402f'); } // hidrante e extintor
  for (const s of [2, 9, 16.4]) bar(shop, s, top - .7, .2, .16, .5, C.dark, 0, D);

  // ---------- fundo: muro, respiros dos tanques e gradil do GNV ----------
  const fence = (a, b, h0, h1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 3), q = i => P(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), d = [(b[1] - a[1]) / l * .1, -(b[0] - a[0]) / l * .1], off = (s, i) => P(a[0] + (b[0] - a[0]) * i / n + d[0] * s, a[1] + (b[1] - a[1]) * i / n + d[1] * s);
    for (let i = 0; i < n; i++) { const y = j => H(...q(j)), h = j => y(j) + .16 + h0 + (h1 - h0) * j / n, out = s => { const o = off(s, i), c = q(i); return [o[0] - c[0], 0, o[1] - c[1]]; };
      for (const s of [-1, 1]) B.quad([off(s, i)[0], y(i) - .5, off(s, i)[1]], [off(s, i + 1)[0], y(i + 1) - .5, off(s, i + 1)[1]], [off(s, i + 1)[0], h(i + 1), off(s, i + 1)[1]], [off(s, i)[0], h(i), off(s, i)[1]], C.wall, out(s));
      B.quad([off(-1, i)[0], h(i), off(-1, i)[1]], [off(-1, i + 1)[0], h(i + 1), off(-1, i + 1)[1]], [off(1, i + 1)[0], h(i + 1), off(1, i + 1)[1]], [off(1, i)[0], h(i), off(1, i)[1]], C.light, [0, 1, 0]); }
    solids.push([off(-1.5, 0), off(-1.5, n), off(1.5, n), off(1.5, 0)]); };
  fence([23.5, T1 - .1], [L - .2, T1 - .1], 1.5, 1.6); fence([L - .2, T1 - .1], [L - .2, 14], 1.6, 1.5); fence([L - .2, 14], [L - .2, 1], 1.5, .55);
  for (let i = 0; i < 4; i++) put(cyl(.04, 6.4, 8), '#c9ced2', L - .55, 25 + i * .28, g(L - .6, 25)); put(kit.box(.08, .06, 1.1, .01), C.dark, L - .55, 25.42, g(L - .6, 25) + 4);
  { const s0 = 25.6, s1 = 29.4, t0 = 33, y = g(27.5, 34), G = '#1f8a5a'; for (let s = s0; s <= s1 + .01; s += .38) put(kit.box(.04, 2.3, .04, .01), G, s, t0, y + 1.15); for (const h of [.1, 1.2, 2.3]) put(kit.box(s1 - s0, .06, .06, .01), G, (s0 + s1) / 2, t0, y + h); for (const s of [s0, s1]) for (const h of [.1, 1.2, 2.3]) put(kit.box(.06, .06, 2.7, .01), G, s, t0 + 1.35, y + h);
    for (let i = 0; i < 6; i++) put(cyl(.2, 1.6), '#d9c23a', s0 + .5 + i * .56, 34.6, y); put(kit.box(.5, .7, .3, .04), '#c9402f', s0 - .6, t0 + .2, y + 1.1); solids.push(rect(s0 - .9, s1 + .1, t0 - .1, T1)); }
  // cones junto ao canto da loja
  for (const [s, t] of [[21.6, 28.4], [22.5, 29], [23.3, 29.9]]) { put(new THREE.ConeGeometry(.15, .62, 14).translate(0, .33, 0), '#e2622a', s, t, g(s, t)); put(kit.box(.36, .05, .36, .02), '#e2622a', s, t, g(s, t) + .03); put(new THREE.CylinderGeometry(.075, .1, .12, 14).translate(0, .36, 0), C.white, s, t, g(s, t)); }

  // ---------- carros ----------
  for (const [s, t, color, turn] of [[21.6, 11.05, '#d8d2c4', 1], [27.6, 29.6, '#1d2023', 1], [38.6, 24, '#8f1f24', 0]]) {
    const z = turn ? u : v, a = P(s, t), f = d => new THREE.Vector3(a[0] + z[0] * d, H(a[0] + z[0] * d, a[1] + z[1] * d) + .16, a[1] + z[1] * d), F = f(1.2).sub(f(-1.2)).normalize(), X = new THREE.Vector3(z[1], 0, -z[0]), x = H(a[0] + X.x, a[1] + X.z) - H(a[0] - X.x, a[1] - X.z); X.set(X.x, x / 2, X.z).normalize();
    const Y = F.clone().cross(X).normalize(); X.crossVectors(Y, F); car(kit, color, M.makeBasis(X, Y, F).setPosition(a[0], H(...a) + .16, a[1]));
    solids.push(turn ? rect(s - 2, s + 2, t - .9, t + .9) : rect(s - .9, s + .9, t - 2, t + 2));
  }
  kit.done();

  return { P, local: (x, z) => [(x - ne[0]) * u[0] + (z - ne[1]) * u[1], (x - ne[0]) * v[0] + (z - ne[1]) * v[1]], L, T: T1 };
}
