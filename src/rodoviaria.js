import * as THREE from 'three';
import { wallKit, vehicles, glowing, FONT } from './parts.js';

// Estação Rodoviária de Garibaldi. PROVISÓRIA: não achei foto pública do prédio.
// Confirmado: contorno e posição (OpenStreetMap), inauguração em 1972, 5 plataformas, venda de passagens, sala de espera, encomendas, azul-arroxeado e branco do logo oficial.
// Deduzido, no estilo das rodoviárias da época: laje plana sobre pilares, cobogó, pátio na frente, vagas inclinadas, ordem das portas e todas as alturas.
export const RODO = { wall: '#f3efe4', blue: '#3a3580', soffit: '#e4e0d4', glass: '#5b93a8', frame: '#dfe3e4', dark: '#363a55' };
const C = RODO, FREE = [1, 4]; // vagas sem ônibus

/** k: ferramentas de world.js { B, D, H, scene, ribbon, solids, covers } */
export function buildRodoviaria(k, corners) {
  const { B, D, H, scene, ribbon, solids, covers, roofs } = k, { sheet, bar, edge, text, plate, at } = wallKit(k);
  // s = para leste ao longo da frente, t = para dentro do terreno (negativo: pátio)
  const byX = [...corners].sort((a, b) => a[0] - b[0]), nw = byX.slice(0, 2).sort((a, b) => a[1] - b[1])[0], ne = byX.slice(2).sort((a, b) => a[1] - b[1])[0];
  const L = Math.hypot(ne[0] - nw[0], ne[1] - nw[1]), u = [(ne[0] - nw[0]) / L, (ne[1] - nw[1]) / L], v = [-u[1], u[0]], W = 17.8, HALL = 7;
  const P = (s, t) => [nw[0] + u[0] * s + v[0] * t, nw[1] + u[1] * s + v[1] * t], neg = q => q.map(c => -c);
  const roofY = H(...P(L / 2, 4)) + 4.6, g = (s, t = HALL) => H(...P(s, t));
  const rect = (s0, s1, t0, t1) => [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)];

  // ---------- pátio, plataforma e vagas ----------
  ribbon([P(-3, -6.8), P(L + 3, -6.8)], 13.6, 0, '#777a7c', false);
  for (const s of [1, L - 3]) ribbon([P(s, -12), P(s, -17.6)], 7, 1, '#777a7c', false); // entrada e saída sobre a calçada
  ribbon([P(-.4, HALL / 2 - .4), P(L + .4, HALL / 2 - .4)], HALL + .8, 1, '#d9d0bd', false);
  ribbon([P(-.4, -.5), P(L + .4, -.5)], .22, 4, '#f4c430', false);
  const A = [.64, .768], nose = i => 9.2 + i * 7, slot = (s, d) => P(s - A[0] * d, -1 - A[1] * d); // ônibus entram de frente, inclinados
  for (let i = 0; i <= 5; i++) ribbon([slot(nose(i) - 3.5, 0), slot(nose(i) - 3.5, 11)], .14, 4, '#fffaf0', false);

  // ---------- prédio ----------
  const hall = rect(0, L, HALL, W), base = Math.min(...hall.map(q => H(...q))) - .6;
  const north = edge(P(0, HALL), P(L, HALL), neg(v)), south = edge(P(0, W), P(L, W), v), west = edge(P(0, HALL), P(0, W), neg(u)), east = edge(P(L, HALL), P(L, W), u);
  for (const e of [north, south, west, east]) { sheet(e, 0, e.l, base, roofY, 0, C.wall); for (let s = 0; s < e.l; s += 3) { const s1 = Math.min(e.l, s + 3), y = q => H(e.a[0] + e.u[0] * q, e.a[1] + e.u[1] * q); B.quad(at(e, s, y(s) - .3, .03), at(e, s1, y(s1) - .3, .03), at(e, s1, y(s1) + .55, .03), at(e, s, y(s) + .55, .03), C.blue, [e.n[0], 0, e.n[1]]); } }
  solids.push(hall);
  const label = (str, s, y, w) => plate(north, s, y, .08, w, .5, text(w, .5, 512, (c, x, h) => { c.fillStyle = C.blue; c.fillRect(0, 0, x, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${h * .62}px ${FONT}`; c.fillText(str, x / 2, h * .54, x * .92); }), 1);
  const glazed = (s0, s1, y, h, n, door) => { sheet(north, s0 - .1, s1 + .1, y, y + h + .1, .05, C.frame); const w = (s1 - s0) / n; for (let i = 0; i < n; i++) { sheet(north, s0 + i * w + .05, s0 + (i + 1) * w - .05, y + .05, y + h, .08, C.glass); if (i === door) bar(north, s0 + (i + .5) * w, y, .07, h, .05, C.frame, .08); else bar(north, s0 + (i + .5) * w, y + .8, w, .07, .05, C.frame, .08); } };
  // encomendas (porta de enrolar), passagens (guichês), sala de espera, saleta
  const y1 = g(8), y2 = g(16.2), y3 = g(29), y4 = g(39.6);
  sheet(north, 2, 6, y1, y1 + 2.7, .05, '#a9b0b2'); for (let q = 1; q < 10; q++) bar(north, 4, y1 + q * .27, 4, .04, .03, '#7f888b', .05, D); label('ENCOMENDAS', 4, y1 + 3.05, 3.6);
  sheet(north, 9.4, 18.6, y2 + 1, y2 + 2.45, .05, C.frame); for (let i = 0; i < 4; i++) { const s = 10.6 + i * 2.27; sheet(north, s - 1, s + 1, y2 + 1.1, y2 + 2.35, .08, C.glass); bar(north, s, y2 + 1.1, .7, .3, .04, C.dark, .09, D); } bar(north, 14, y2 + .88, 9.4, .1, .45, '#8a5a3b'); label('PASSAGENS', 14, y2 + 2.85, 3.6);
  glazed(21.4, 35.4, y3 - .3, 2.8, 7, 3); label('SALA DE ESPERA', 28.4, y3 + 2.95, 4.6);
  glazed(37.6, 41.6, y4 - .1, 2.5, 3, 1);
  // cobogó: faixa vazada entre as portas e a laje
  for (const [a, b] of [[7.2, 20], [36.4, L - .6]]) { sheet(north, a, b, roofY - 1.1, roofY - .25, .03, C.dark); for (let s = a; s <= b; s += .4) bar(north, s, roofY - 1.1, .07, .85, .1, C.wall, .03, D); for (const y of [1.1, .82, .54, .27]) bar(north, (a + b) / 2, roofY - y, b - a, .06, .1, C.wall, .03, D); }
  for (const e of [south, west, east]) for (let s = 2.6; s < e.l - 1.4; s += 3.8) { const y = Math.max(H(e.a[0] + e.u[0] * s, e.a[1] + e.u[1] * s) + 1.5, roofY - 2.2); sheet(e, s - 1.1, s + 1.1, y, y + 1.1, .04, C.frame, D); for (const q of [-.52, .52]) sheet(e, s + q - .46, s + q + .46, y + .1, y + 1, .07, C.glass, D); }

  // laje, testeira e pilares
  const c = P(L / 2, (W - 1.6) / 2); B.box(c[0], roofY, c[1], u, L + 2, .28, W + 2.6, C.soffit); B.box(c[0], roofY + .28, c[1], u, L + 2.2, 1.05, W + 2.8, C.blue); B.box(c[0], roofY + 1.33, c[1], u, L + 2.4, .14, W + 3, C.wall);
  const under = (s0, s1, t0, t1, y, color, batch) => batch.quad(...rect(s0, s1, t0, t1).map(q => [q[0], y, q[1]]), color, [0, -1, 0]);
  under(-1.1, L + 1.1, -2.2, HALL, roofY, C.soffit, B); for (let i = 0; i < 6; i++) under(3.4 + i * 7, 5.8 + i * 7, 3.6, 3.9, roofY - .02, '#fffbe6', D); // Batch.box não tem face de baixo
  covers.push(rect(-1, L + 1, -2.1, HALL)); roofs.push({ p: rect(-1, L + 1, -2.1, HALL), y: roofY });
  for (let i = 0; i < 6; i++) { const [x, z] = P(1 + i * (L - 2) / 5, .5), y = H(x, z); B.box(x, y - .3, z, u, .42, roofY - y + .3, .42, C.wall); B.box(x, y - .3, z, u, .5, 1.3, .5, C.blue); solids.push([[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]].map(q => [x + q[0], z + q[1]])); }
  const name = (e, s, off, w) => plate(e, s, roofY + .8, off, w, .95, text(w, .95, 2048, (q, x, h) => { q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `900 ${h * .86}px ${FONT}`; q.fillText('ESTAÇÃO RODOVIÁRIA GARIBALDI', x / 2, h * .54, x * .98); }));
  name(north, L / 2, HALL + 2.22, 21); name(east, 1.9, 1.12, 17);
  // bancos e números das plataformas
  for (const s of [23.5, 26, 31, 33.5]) { const [x, z] = P(s, HALL - 1), y = H(x, z); B.box(x, y + .42, z, u, 1.9, .08, .5, '#8a5a3b'); const q = P(s, HALL - .78); B.box(q[0], y + .5, q[1], u, 1.9, .45, .07, '#8a5a3b'); for (const d of [-.75, .75]) { const r = P(s + d, HALL - 1); B.box(r[0], y - .1, r[1], u, .08, .55, .4, C.dark); } }
  for (let i = 0; i < 5; i++) { const s = nose(i); plate(north, s, roofY - .55, HALL + 1.7, .9, .9, text(1, 1, 128, (q, w) => { q.fillStyle = '#f4c430'; q.beginPath(); q.arc(w / 2, w / 2, w * .48, 0, 7); q.fill(); q.fillStyle = C.dark; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `900 ${w * .66}px ${FONT}`; q.fillText(i + 1, w / 2, w * .54); }), 1); }

  // ---------- ônibus (cores inventadas, sem marca) ----------
  const fleet = vehicles(scene), { box } = fleet;
  const paint = ['#2c5c94', '#c23a2b', '#e0a02b', '#2f7d6b', '#2c5c94'];
  for (let i = 0; i < 5; i++) if (!FREE.includes(i)) {
    const [fx, fz] = slot(nose(i), 1.8), [bx, bz] = slot(nose(i), 8.4), F = new THREE.Vector3(fx, H(fx, fz), fz), R = new THREE.Vector3(bx, H(bx, bz), bz), mid = slot(nose(i), 5.4), z = F.clone().sub(R).normalize();
    const side = new THREE.Vector3(z.z, 0, -z.x).normalize(), xa = mid[0] + side.x, za = mid[1] + side.z; side.y = H(xa, za) - H(...mid); side.normalize(); const up = z.clone().cross(side).normalize(); side.crossVectors(up, z);
    const m = new THREE.Matrix4().makeBasis(side, up, z).setPosition(mid[0], (F.y + R.y) / 2 + .05, mid[1]), T = (q, color, x, y, zz, on) => fleet.add(q.translate(x, y, zz), color, m, on), color = paint[i];
    T(box(2.5, 2.75, 10.6, .28), '#f4f4f0', 0, 1.85, 0); T(box(2.54, .55, 10.64, .2), color, 0, .92, 0); T(box(2.53, .16, 10.63, .06), color, 0, 1.4, 0);
    T(box(2.56, .95, 9.3, .12), '#33454f', 0, 2.25, -.25); T(box(2.3, 1.45, .3, .12), '#33454f', 0, 2.2, 5.2); T(box(2.1, .8, .3, .12), '#33454f', 0, 2.45, -5.2); T(box(1.7, .25, 3, .1), '#d9dcdc', 0, 3.3, -1);
    for (const x of [-1, 1]) {
      for (const w of [-3.1, 3.2]) { T(new THREE.CylinderGeometry(.5, .5, .32, 20).rotateZ(Math.PI / 2), '#24272b', x * 1.13, .5, w); T(new THREE.CylinderGeometry(.27, .27, .34, 14).rotateZ(Math.PI / 2), '#c9ced2', x * 1.13, .5, w); }
      for (let q = -4; q < 4; q += 1.35) T(new THREE.BoxGeometry(.03, .95, .07), '#f4f4f0', x * 1.28, 2.25, q);
      T(box(.45, .2, .1, .05), '#fff6d0', x * .85, .95, 5.3, true); T(box(.2, .5, .1, .05), '#d8322a', x * 1.05, 1.2, -5.31, true); T(box(.12, .5, .22, .05), '#24272b', x * 1.42, 2.3, 5.25);
    }
    // destino em pontos de luz, acima do para-brisa
    const led = text(1.7, .3, 408, (q, w, h) => { q.fillStyle = '#0b0b0d'; q.fillRect(0, 0, w, h); q.fillStyle = '#ff9d1e'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `800 ${h * .72}px ${FONT}`; q.fillText(['PORTO ALEGRE', '', 'CAXIAS DO SUL', 'LAJEADO'][i], w / 2, h * .54, w * .92); q.fillStyle = '#0b0b0d'; for (let a = 0; a < w; a += 4) q.fillRect(a, 0, 1, h); for (let a = 0; a < h; a += 4) q.fillRect(0, a, w, 1); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .3).translate(0, 2.72, 5.365), glowing(led, {}, 2.6)); sign.applyMatrix4(m); scene.add(sign);
    solids.push([[-1.3, -5.3], [1.3, -5.3], [1.3, 5.3], [-1.3, 5.3]].map(([a, b]) => [mid[0] + z.x * b + z.z * a, mid[1] + z.z * b - z.x * a]));
  }
  fleet.done();
}
