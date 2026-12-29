import * as THREE from 'three';
import { vehicles, FONT } from './parts.js';
import { closestOnSeg } from './geo.js';

// Maria Fumaça: locomotiva nº 156, ALCo 2-8-2 de 1941 (ex-E. F. Dona Teresa Cristina), e carros de aço da Viação Férrea do Rio Grande do Sul.
// Das fotos: frente prateada com a placa 156, limpa-trilhos listrado, rodas vermelhas de aro amarelo, corrimãos amarelos, carros vinho. Medidas aproximadas.
const K = '#25272b', RED = '#c22a20', YEL = '#f2b61f', SILVER = '#b9bfc2', GOLD = '#c99a3a', WINE = '#5b2022', ROOF = '#4a4c50', GREY = '#3b4146';
const CARS = 3, CAR = 17.4, LOCO = 6.2, TENDER = 6.6; // LOCO: do centro ao limpa-trilhos

/** nose: ponto [x, z] onde fica o limpa-trilhos; rail: linha do mapa no sentido em que a locomotiva olha. Devolve a boca da chaminé. */
export function buildTrain({ scene, H, solids, text, ribbon }, rail, nose) {
  const len = [0]; for (let i = 1; i < rail.length; i++) len.push(len[i - 1] + Math.hypot(rail[i][0] - rail[i - 1][0], rail[i][1] - rail[i - 1][1]));
  let at, best = 1e9; for (let i = 1; i < rail.length; i++) { const c = closestOnSeg(...nose, rail[i - 1], rail[i]); if (c.d < best) { best = c.d; at = len[i - 1] + Math.hypot(c.x - rail[i - 1][0], c.z - rail[i - 1][1]); } }
  const spot = d => { const i = Math.max(1, len.findIndex(l => l >= d)), t = (d - len[i - 1]) / (len[i] - len[i - 1]), q = [0, 1].map(k => rail[i - 1][k] + (rail[i][k] - rail[i - 1][k]) * t); return new THREE.Vector3(q[0], H(...q) + .21, q[1]); };
  const kit = vehicles(scene), M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(); let mat = M;
  /** Apoia o veículo nos truques, a ±b do centro. */
  const place = (d, b, half) => { const f = spot(d + b), r = spot(d - b); Z.copy(f).sub(r).normalize(); X.set(Z.z, 0, -Z.x).normalize(); Y.crossVectors(Z, X); const o = f.add(r).multiplyScalar(.5); mat = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(o); solids.push([[-1.4, -half], [1.4, -half], [1.4, half], [-1.4, half]].map(([a, c]) => [o.x + X.x * a + Z.x * c, o.z + X.z * a + Z.z * c])); };
  const put = (g, color, x = 0, y = 0, z = 0, on) => kit.add(g.translate(x, y, z), color, mat, on);
  const box = (w, h, l, color, x, y, z, r = 0) => put(r ? kit.box(w, h, l, r) : new THREE.BoxGeometry(w, h, l), color, x, y, z);
  const tube = (r, l, color, x, y, z, r2 = r, n = 28) => put(new THREE.CylinderGeometry(r, r2, l, n).rotateX(Math.PI / 2), color, x, y, z); // deitado, ao longo da máquina (r na frente)
  const post = (r, h, color, x, y, z, r2 = r, n = 24) => put(new THREE.CylinderGeometry(r, r2, h, n), color, x, y, z);
  const axle = (r, l, color, x, y, z, n = 28) => put(new THREE.CylinderGeometry(r, r, l, n).rotateZ(Math.PI / 2), color, x, y, z);
  const pipe = (pts, r, color) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .15), pts.length * 6, r, 7), color);
  const stick = (a, b, w, h, color) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); const g = new THREE.BoxGeometry(w, h, l); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize())); const c = A.addScaledVector(d, l / 2); put(g, color, c.x, c.y, c.z); };
  const decal = (w, h, px, draw, x, y, z, ry, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z), new THREE.MeshStandardMaterial({ map: text(w, h, px, draw), roughness: .45, ...o })); m.applyMatrix4(mat); m.receiveShadow = true; scene.add(m); };
  const wheel = (r, x, z, rim = YEL, hub = RED) => { // aro, raios e cubo dos dois lados
    axle(r, .12, K, x, r, z); put(new THREE.TorusGeometry(r - .035, .045, 8, 32).rotateY(Math.PI / 2), rim, x * 1.09, r, z); axle(r * .84, .13, hub, x, r, z);
    for (let i = 0; i < 5; i++) put(new THREE.BoxGeometry(.05, r * 1.6, .07).rotateX(i * Math.PI / 5), hub === RED ? '#8f1d17' : K, x + Math.sign(x) * .07, r, z); axle(r * .24, .3, hub, x, r, z, 16);
  };
  const bogie = z => { box(1.5, .22, 2.2, K, 0, .62, z); for (const s of [-1, 1]) { box(.12, .3, 2.5, GREY, s * .82, .5, z, .05); for (const q of [-.85, .85]) { axle(.4, .13, '#5a5f64', s * .62, .4, z + q); axle(.14, .1, K, s * .9, .42, z + q, 12); } } };

  // ---------- locomotiva ----------
  let d = at - LOCO; place(d, 3, LOCO); const S = [-1, 1];
  const [p, q] = [spot(d - 7), spot(d + LOCO + .5)]; ribbon([[p.x, p.z], [q.x, q.z]], 4.2, 2, '#a59f92', false); // laje onde ela para
  box(.95, .4, 10.6, K, 0, .95, -.2);
  tube(.84, 1.75, K, 0, 2.3, 3.75); tube(.8, 4.7, K, 0, 2.3, .55); tube(.8, 1.1, K, 0, 2.32, -2.3, .93); box(1.75, 1.3, 1.9, K, 0, 1.75, -3.1, .1); tube(.93, 1.2, K, 0, 2.32, -3.4);
  for (const z of [2.86, 1.5, .1, -1.3, -2.75]) tube(z < -2 ? .955 : .825, .07, GREY, 0, 2.31, z);
  // frente prateada
  tube(.9, .1, SILVER, 0, 2.3, 4.67, .9, 40); tube(.72, .1, '#c9ced0', 0, 2.3, 4.75, .78, 40); put(new THREE.SphereGeometry(.7, 32, 10, 0, 7, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .28), '#c9ced0', 0, 2.3, 4.79);
  for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; put(new THREE.SphereGeometry(.035, 8, 6), '#8f9598', Math.cos(a) * .83, 2.3 + Math.sin(a) * .83, 4.73); } put(new THREE.TorusGeometry(.76, .018, 6, 40), RED, 0, 2.3, 4.76);
  for (const y of [-.3, .3]) box(.5, .09, .06, '#8f9598', .55, 2.3 + y, 4.86);
  tube(.29, .05, GOLD, 0, 2.3, 4.99, .29, 32); decal(.5, .5, 256, (c, w) => { c.fillStyle = '#b5231b'; c.fillRect(0, 0, w, w); c.fillStyle = '#f3d27a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${w * .42}px ${FONT}`; c.fillText('156', w / 2, w * .54); c.lineWidth = w * .03; c.strokeStyle = '#f3d27a'; c.beginPath(); c.arc(w / 2, w / 2, w * .46, 0, 7); c.stroke(); c.globalCompositeOperation = 'destination-in'; c.beginPath(); c.arc(w / 2, w / 2, w * .49, 0, 7); c.fill(); }, 0, 2.3, 5.02, 0, { alphaTest: .5 });
  // farol no alto, chaminé, sino, domos e bomba de ar
  box(.62, .06, .8, K, 0, 3.2, 4.65); box(.46, .46, .5, K, 0, 3.46, 4.55, .06); tube(.27, .24, K, 0, 3.46, 4.88, .24); put(new THREE.CylinderGeometry(.21, .21, .03, 24).rotateX(Math.PI / 2), '#fff3cf', 0, 3.46, 5.01, true);
  post(.33, 1.45, K, 0, 3.75, 3.75, .27); post(.36, .09, GREY, 0, 4.45, 3.75); post(.4, .14, K, 0, 3.12, 3.75, .5); for (const y of [4.02, 4.16, 4.3]) put(new THREE.TorusGeometry(.4, .012, 5, 24).rotateX(Math.PI / 2), GREY, 0, y, 3.75);
  post(.13, .26, GOLD, 0, 3.42, 2.95, .2); box(.42, .05, .06, K, 0, 3.58, 2.95); for (const s of S) box(.04, .42, .06, K, s * .22, 3.36, 2.95);
  for (const [z, r] of [[2.1, .4], [.75, .44], [-.75, .36]]) { post(r, .55, K, 0, 3.28, z); put(new THREE.SphereGeometry(r, 24, 8, 0, 7, 0, Math.PI / 2).scale(1, .55, 1), K, 0, 3.55, z); post(r + .012, .05, z > 2 ? YEL : GREY, 0, 3.5, z); post(r + .02, .06, GREY, 0, 3.08, z); }
  for (const x of [-.15, .15]) post(.05, .3, GOLD, x, 3.4, -1.7); post(.06, .36, GOLD, .3, 3.35, -2.2);
  for (const [y, r] of [[2.95, .2], [2.4, .23]]) { post(r, .45, K, 1.02, y, 2.55); post(r + .02, .05, YEL, 1.02, y + .2, 2.55); } post(.08, .5, GREY, 1.02, 2.7, 2.55); tube(.24, 1.7, K, -1.08, 2.3, .4);
  for (const [x, y] of [[.86, 2.6], [.9, 2.25], [-.82, 2.75]]) pipe([[x, y, -2.6], [x, y, 0], [x * 1.03, y - .1, 1.6], [x * .98, y - .5, 3.1]], .03, GREY);
  for (const s of S) {
    // passadiço de borda amarela e corrimãos
    box(.55, .06, 7.4, K, s * 1.1, 1.72, .35); box(.04, .11, 7.4, YEL, s * 1.38, 1.72, .35); pipe([[s * .98, 2.98, -2.7], [s * .98, 2.98, 3.2], [s * 1.12, 2.8, 4.1], [s * 1.2, 1.8, 4.35]], .028, YEL); for (const z of [-1.4, .6, 2.6]) stick([s * .8, 2.78, z], [s * .98, 2.98, z], .03, .03, YEL);
    pipe([[s * 1.22, 1.15, 5.35], [s * 1.24, 1.9, 5.35], [s * 1.16, 2.55, 5.05], [s * .92, 2.75, 4.5]], .035, YEL);
    // escadinha da frente
    for (const z of [4.35, 4.75]) stick([s * 1.2, 1.78, z - .12], [s * 1.28, .62, z + .12], .05, .09, RED); for (let i = 0; i < 4; i++) box(.1, .05, .38, YEL, s * (1.2 + i * .02), 1.6 - i * .27, 4.46 + i * .055);
    // cilindros
    tube(.36, 1.05, K, s * 1.08, .98, 3.3); tube(.31, .07, RED, s * 1.08, .98, 3.86); tube(.22, 1.25, K, s * 1.06, 1.5, 3.3); tube(.19, .06, RED, s * 1.06, 1.5, 3.95); tube(.31, .06, RED, s * 1.08, .98, 2.75); box(.05, .34, .3, YEL, s * 1.43, 1.05, 3.3); box(.06, .27, .23, K, s * 1.435, 1.05, 3.3);
    // rodas 2-8-2, braçagens e distribuição
    wheel(.38, s * .62, 4.45); for (const z of [1.85, .58, -.69, -1.96]) wheel(.59, s * .64, z); wheel(.44, s * .64, -3.75);
    const crank = .36; box(.07, .13, 4, RED, s * .93, crank, -.05); for (const z of [1.85, .58, -.69, -1.96]) axle(.1, .16, SILVER, s * .95, crank, z, 14); stick([s * 1.06, .98, 2.05], [s * 1.02, crank, -.69], .06, .14, RED); tube(.035, 1, SILVER, s * 1.08, .98, 2.35); box(.12, .24, .3, RED, s * 1.08, .98, 2.02);
    box(.08, .5, .16, RED, s * 1.04, 1.38, 1.05); stick([s * 1.04, 1.5, 2.7], [s * 1.04, 1.42, 1.05], .05, .08, RED); stick([s * 1.04, 1.18, 1.05], [s * 1.02, crank + .2, -.6], .045, .07, RED); box(.1, .1, 2.2, RED, s * 1.0, 1.62, 1.3);
    // cabine: lateral com janela, número e corrimão
    box(.05, 1.05, 1.9, K, s * 1.3, 1.95, -4.35); for (const z of [-3.45, -4.35, -5.25]) box(.05, .85, .14, K, s * 1.3, 2.88, z); box(.05, .16, 1.9, K, s * 1.3, 3.34, -4.35); box(.02, .8, 1.7, '#39505a', s * 1.27, 2.86, -4.35); box(.07, .05, 1.9, YEL, s * 1.31, 2.45, -4.35); pipe([[s * 1.38, 1.5, -5.32], [s * 1.38, 3, -5.32]], .025, YEL);
    for (let i = 0; i < 3; i++) box(.4, .05, .4, K, s * 1.15, .5 + i * .36, -5);
    decal(.62, .3, 128, (c, w, h) => { c.fillStyle = '#b5231b'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3d27a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${h * .8}px ${FONT}`; c.fillText('156', w / 2, h * .55); }, s * 1.335, 1.98, -4.35, s * Math.PI / 2);
    box(.16, .16, .16, K, s * .95, 1.36, 5.42); tube(.15, .14, SILVER, s * .95, 1.36, 5.5); put(new THREE.CylinderGeometry(.115, .115, .02, 18).rotateX(Math.PI / 2), '#fff3cf', s * .95, 1.36, 5.58, true);
  }
  box(2.6, .1, 2, K, 0, 1.42, -4.35); box(2.6, 1.9, .06, K, 0, 2.45, -3.42); put(new THREE.CylinderGeometry(1.75, 1.75, 2.35, 24, 1, false, -.88, 1.76).rotateX(-Math.PI / 2), K, 0, 2.18, -4.4); put(new THREE.CylinderGeometry(1.74, 1.74, .06, 24, 1, false, -.88, 1.76).rotateX(-Math.PI / 2), K, 0, 2.18, -3.45); // teto curvo e testeira
  box(2.5, .1, .9, K, 0, 1.35, 4.85); box(2.55, .5, .16, RED, 0, 1.02, 5.32); box(.5, .32, .5, K, 0, .98, 5.62, .06); // para-choque e engate
  for (let i = -6; i <= 6; i++) { const x = i * .19; stick([x * .95, .84, 5.36], [x * 1.06, .14, 5.62 + (1 - Math.abs(i) / 6) * .6], .15, .05, i % 2 ? YEL : RED); } stick([-1.2, .13, 5.62], [0, .13, 6.24], .07, .07, RED); stick([1.2, .13, 5.62], [0, .13, 6.24], .07, .07, RED);
  const stack = new THREE.Vector3(0, 4.55, 3.75).applyMatrix4(mat);

  // ---------- tênder com lenha ----------
  d -= 5.5 + TENDER / 2 + .25; place(d, 2, TENDER / 2);
  box(2.4, .25, TENDER - .2, K, 0, 1.02, 0); box(2.5, 1.5, TENDER - .3, K, 0, 1.9, 0, .08); for (const s of S) { box(.04, .06, TENDER - .3, YEL, s * 1.26, 2.62, 0); box(.04, .06, TENDER - .3, YEL, s * 1.26, 1.2, 0); }
  for (let i = 0; i < 44; i++) tube(.13 + (i % 3) * .02, 1.1, ['#7a5233', '#8f6340', '#6a4429'][i % 3], -1 + (i % 11) * .2, 2.78 + ((i / 11 | 0) % 2) * .22, 1.35 - (i / 22 | 0) * 1.25, undefined, 9);
  for (const s of S) decal(4.8, 1.15, 1024, (c, w, h) => { c.fillStyle = '#17181a'; c.fillRect(0, 0, w, h); c.strokeStyle = GOLD; c.lineWidth = 6; c.strokeRect(9, 9, w - 18, h - 18); c.fillStyle = '#f4ecda'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${h * .42}px Georgia,serif`; c.fillText('MARIA FUMAÇA', w / 2, h * .38, w * .9); c.font = `600 ${h * .15}px Georgia,serif`; c.fillText('Bento Gonçalves · Garibaldi · Carlos Barbosa', w / 2, h * .76, w * .9); }, s * 1.275, 1.92, 0, s * Math.PI / 2);
  bogie(1.9); bogie(-1.9); d -= TENDER / 2;

  // ---------- carros de passageiros ----------
  const SIDE = 2.5, N = 11, side = (c, w, h) => { // lateral inteira desenhada: janelas, rebites e letreiro
    const m = w / CAR, y = v => h - v * m; c.fillStyle = WINE; c.fillRect(0, 0, w, h); c.fillStyle = '#4b1a1c'; c.fillRect(0, y(1.02), w, .06 * m); c.fillRect(0, y(2.02), w, .05 * m);
    c.fillStyle = '#3d1416'; for (let i = 0; i < CAR; i += 1.45) c.fillRect(i * m, y(1), 2, m); c.fillStyle = '#7d3a38'; for (let i = .1; i < CAR; i += .13) for (const v of [.1, 1.06, 2.06, 2.42]) c.fillRect(i * m, y(v), 2, 2);
    for (let i = 0; i < N; i++) { const x = 1.75 + i * 1.29; c.fillStyle = '#3a1213'; c.fillRect((x - .06) * m, y(2), 1.12 * m, .92 * m); const k = c.createLinearGradient(0, y(1.95), 0, y(1.1)); k.addColorStop(0, '#7e929a'); k.addColorStop(.35, '#2b3438'); k.addColorStop(1, '#171b1d'); c.fillStyle = k; c.fillRect(x * m, y(1.94), m, .8 * m); c.fillStyle = '#4b1a1c'; c.fillRect(x * m, y(1.72), m, .05 * m); }
    c.fillStyle = '#2b0f10'; for (const x of [.35, CAR - 1.25]) { c.fillRect(x * m, y(2), .9 * m, 1.95 * m); c.fillStyle = '#39454a'; c.fillRect((x + .15) * m, y(1.85), .6 * m, .75 * m); c.fillStyle = '#2b0f10'; }
    c.fillStyle = '#ecd9a4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${.27 * m}px Georgia,serif`; c.fillText('VIAÇÃO FÉRREA DO RIO GRANDE DO SUL', w / 2, y(2.24), w * .7); c.font = `700 ${.2 * m}px Georgia,serif`; c.fillText('1ª CLASSE', w / 2, y(.55));
  };
  const skin = text(CAR, SIDE, 2048, side), paint = new THREE.MeshStandardMaterial({ map: skin, roughness: .35, envMapIntensity: 1.2 });
  for (let i = 0; i < CARS; i++) {
    d -= CAR / 2 + .45; place(d, 5.8, CAR / 2);
    box(2.66, SIDE - .04, CAR - .04, WINE, 0, .95 + SIDE / 2, 0); box(2.3, .3, CAR - 3, K, 0, .85, 0); box(1.6, .45, 2.4, K, .2, .62, .6);
    for (const s of S) { const m = new THREE.Mesh(new THREE.PlaneGeometry(CAR, SIDE).rotateY(s * Math.PI / 2).translate(s * 1.35, .95 + SIDE / 2, 0), paint); m.applyMatrix4(mat); m.receiveShadow = true; scene.add(m); }
    put(new THREE.CylinderGeometry(1, 1, CAR, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1.38, .5, 1), ROOF, 0, 3.44, 0); for (let z = -6; z <= 6; z += 3) box(.34, .16, .5, ROOF, 0, 3.98, z, .05);
    for (const s of S) { box(.95, 2.1, .3, K, 0, 2.15, s * (CAR / 2 + .05)); for (const x of S) for (let k = 0; k < 3; k++) box(.5, .05, .7, K, x * 1.05, .35 + k * .25, s * (CAR / 2 - .8)); }
    bogie(5.8); bogie(-5.8); d -= CAR / 2;
  }
  kit.done(); return stack;
}
