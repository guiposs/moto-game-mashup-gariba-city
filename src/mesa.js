import * as THREE from 'three';
import { clone } from '../vendor/SkeletonUtils.js';
import { finish } from './finish.js';
import { lit } from './walker.js';
import { uniforme } from './frentistas.js';
import { createBoneco } from './boneco.js';

// A mesa da calçada do Bar do Chuvisco: porta que abre, garçom, garrafa, copo e a câmera da cena. A regra está em bar.js. A fachada é a do lugar; o garçom é um personagem inventado.
// Tudo se mede no espaço da fachada (lojas.js): x para a direita de quem olha da rua, y para cima, z para fora da parede.
const V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, lerp, smoothstep: ease } = THREE.MathUtils;
const MESA = [2.95, .85], TAMPO = .76, CADEIRA = [3.53, .85], OUTRA = [2.35, .85], PORTA = [1.5, 1.05, 2.43], CHEGA = [3.7, 1.75]; // mesa e cadeiras: rel.mesas, em fachadas.js; porta: centro, largura e altura; CHEGA: onde o jogador fica ao levantar
const CAMINHO = [[1.5, -.45], [1.5, .55], [1.72, 1.45], [2.72, 1.44]], ANDA = 1.35, COPO = [3.2, .7], GARRAFA = [2.9, .66], OLHO = [[4.5, 1.62, 3.5], [3.02, 1.02, .95]]; // do salão até o lado da mesa; m/s; câmera e o que ela olha

export function createMesa({ scene, corpos, maps, mx, chao }) {
  const at = (x, y, z) => V(x, y, z).applyMatrix4(mx), solo = (x, z) => { const p = at(x, 0, z); p.y = chao(p.x, p.z); return p; }, e = mx.elements, rumo = (dx, dz) => Math.atan2(e[0] * dx + e[8] * dz, e[2] * dx + e[10] * dz), inv = mx.clone().invert(), piso = solo(...MESA).y, centro = solo(...CHEGA);
  const add = (g, m, pai = scene) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; pai.add(o); return o; }, caixa = (a, b, c, m, x, y, z, pai) => { const o = add(new THREE.BoxGeometry(a, b, c), m, pai); o.position.set(x, y, z); return o; };

  // ---------- garçom: moreno, camisa branca, calça preta e avental ----------
  const corpo = clone(corpos.garcom); let quadril, peito; uniforme(corpo, { camisa: '#f2f0ea', calca: '#1b1c20', pele: '#94623f', bota: '#141518' }, maps); corpo.traverse(o => { if (o.isBone) { if (o.name === 'hips') quadril = o; if (o.name === 'chest') peito = o; } else if (o.isMesh && o.material.name === 'pele' && o.material.map) o.material.color.setRGB(1.85, 1.42, 1.12); }); // a textura do rosto é escura: clareia para moreno
  const pano = lit(finish('jeans', { color: '#6d2029', side: THREE.DoubleSide }));
  add(new THREE.CylinderGeometry(.165, .275, .46, 18, 1, true, -1.25, 2.5).scale(1, 1, .9), pano, quadril).position.set(0, -.17, .015); add(new THREE.CylinderGeometry(.175, .185, .3, 16, 1, true, -.8, 1.6), pano, peito).position.set(0, .05, .05); // avental: saia e peitilho
  scene.add(corpo); corpo.visible = false;
  const b = createBoneco(corpo, { seed: 11 }), g = { x: 0, y: 0, z: 0, h: 0, yaw: 0, v: 0, vx: 0, vz: 0, dor: 0, k: 0 }, trecho = CAMINHO.slice(1).map((p, i) => Math.hypot(p[0] - CAMINHO[i][0], p[1] - CAMINHO[i][1])), total = trecho.reduce((a, c) => a + c, 0);
  const caminho = k => { let d = clamp(k, 0, 1) * total; for (let i = 0; i < trecho.length; i++) { if (d <= trecho[i] || i === trecho.length - 1) { const f = Math.min(1, d / trecho[i]), [a, c] = [CAMINHO[i], CAMINHO[i + 1]]; return [lerp(a[0], c[0], f), lerp(a[1], c[1], f), c[0] - a[0], c[1] - a[1]]; } d -= trecho[i]; } };

  // ---------- porta de duas folhas ----------
  const [px, pw, ph] = PORTA, tinta = lit(new THREE.MeshStandardMaterial({ color: '#d79a1c', roughness: .42 })), vidroP = new THREE.MeshStandardMaterial({ color: '#cfe0e2', roughness: .08, transparent: true, opacity: .16, depthWrite: false }), latao = new THREE.MeshStandardMaterial({ color: '#d9ab35', roughness: .35, metalness: .7 }), base = new THREE.Group(); base.matrixAutoUpdate = false; base.matrix.copy(mx); scene.add(base);
  const folhas = [-1, 1].map(s => { const f = new THREE.Group(), w = pw / 2 - .01, l = .085; f.position.set(px + s * pw / 2, .06, .06); base.add(f); const X = x => -s * x; for (const x of [l / 2, w - l / 2]) caixa(l, ph, .06, tinta, X(x), ph / 2, 0, f); for (const y of [l / 2, ph * .62, ph - l / 2]) caixa(w, l, .06, tinta, X(w / 2), y, 0, f); caixa(w - .1, .72, .05, tinta, X(w / 2), .43, 0, f); caixa(w - .26, .46, .075, tinta, X(w / 2), .45, 0, f); const v = add(new THREE.PlaneGeometry(w - .1, ph - 1), vidroP, f); v.position.set(X(w / 2), ph / 2 + .44, 0); v.castShadow = false; const m = add(new THREE.CylinderGeometry(.012, .012, .32, 8), latao, f); m.position.set(X(w - .04), 1.1, .07); return { f, s }; }); let abre = 0;

  // ---------- garrafa, copo e bandeja ----------
  const some = m => { m.visible = false; return m; }, ambar = new THREE.MeshStandardMaterial({ color: '#c8760a', roughness: .25, emissive: '#b25e00', emissiveIntensity: .55 }), espuma = lit(new THREE.MeshStandardMaterial({ color: '#fff6e2', roughness: .9 })), cristal = new THREE.MeshStandardMaterial({ color: '#e9f4f5', roughness: .05, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false }), marrom = new THREE.MeshStandardMaterial({ color: '#4b230d', roughness: .12 }), rotulo = lit(new THREE.MeshStandardMaterial({ color: '#efe2bd', roughness: .7 })), aco = new THREE.MeshStandardMaterial({ color: '#c3c8cb', roughness: .28, metalness: .85 });
  const copo = some(new THREE.Group()), garrafa = some(new THREE.Group()), bandeja = some(new THREE.Group()), ALTO = .155; scene.add(copo, garrafa, bandeja); // copo: origem no meio
  add(new THREE.CylinderGeometry(.041, .033, ALTO, 20, 1, true), cristal, copo).castShadow = false; add(new THREE.CylinderGeometry(.033, .033, .012, 20), cristal, copo).position.y = -ALTO / 2 + .006; const cerveja = add(new THREE.CylinderGeometry(.038, .031, 1, 20).translate(0, .5, 0), ambar, copo), creme = add(new THREE.CylinderGeometry(.0385, .0375, .022, 20), espuma, copo); cerveja.position.y = -ALTO / 2 + .012;
  add(new THREE.LatheGeometry([[0, 0], [.036, 0], [.037, .01], [.037, .17], [.03, .2], [.015, .225], [.0135, .285], [.016, .29], [.016, .3], [0, .3]].map(q => new THREE.Vector2(...q)), 18), marrom, garrafa); add(new THREE.CylinderGeometry(.0376, .0376, .075, 18, 1, true).translate(0, .1, 0), rotulo, garrafa);
  add(new THREE.CylinderGeometry(.17, .16, .014, 28), aco, bandeja); const fio = some(add(new THREE.CylinderGeometry(.004, .005, 1, 6).translate(0, -.5, 0), ambar)), capacete = some((h => (h.traverse(o => { o.castShadow = true; }), h))(clone(corpos.piloto.getObjectByName('head').children.find(o => !o.isBone)))); scene.add(capacete); { const p = at(OUTRA[0], .475, OUTRA[1]); capacete.position.set(p.x, p.y + .07, p.z); capacete.rotation.set(0, rumo(.6, 1), 0); }

  // ---------- jogador ----------
  const lugar = { x: centro.x, z: centro.z, y: centro.y }, assento = solo(...CADEIRA), hS = rumo(-1, 0), sair = { x: centro.x, z: centro.z, h: rumo(-.2, 1) }; let de = null, tem = false, seg = 0, sv = null, desvio = [0, 0], perto = 0; assento.y = piso;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), casco = boneco => boneco.corpo.getObjectByName('head').children.find(o => !o.isBone);
  return {
    lugar, sair, garcom: g, copo,
    perto: p => Math.hypot(p.x - lugar.x, p.z - lugar.z) < 2.4,
    comeca(eu) { de = { x: eu.x, z: eu.z, y: eu.y, h: eu.h }; desvio = [0, 0]; tem = false; seg = 0; },
    acaba(boneco) { casco(boneco).visible = true; capacete.visible = false; de = null; for (const o of [copo, garrafa, bandeja, fio]) o.visible = false; tem = false; },
    /** Um quadro. bar: bar.js; boneco: o do jogador; eu recebe o lugar em que ele está. */
    passo(bar, dt, eu, boneco) {
      const f = bar.fase, fora = f === 'livre' || f === 'levanta';
      // garçom e porta
      const vem = /vem|pede|poe|serve|acabou/.test(f), antes = g.k; g.k = clamp(g.k + (vem ? 1 : -1) * ANDA / total * dt, 0, 1); const [x, z, dx, dz] = caminho(g.k), p = solo(x, z), andou = g.k - antes, d = 1.0; g.x = p.x; g.z = p.z; g.y = Math.max(p.y, z < .4 ? piso + .03 : 0); g.v = dt > 0 ? Math.abs(andou) * total / dt : 0;
      const quer = g.k >= 1 ? rumo(.45, -.8) : rumo(dx * (vem ? 1 : -1), dz * (vem ? 1 : -1)); g.h += wrap(quer - g.h) * Math.min(1, 7 * dt); g.yaw = g.h; corpo.visible = g.k > .02; abre += (clamp(1 - Math.abs(g.k * total - .4) / d, 0, 1) - abre) * Math.min(1, 6 * dt); for (const q of folhas) q.f.rotation.y = q.s * ease(abre, 0, .8) * -1.75;
      const levando = bar.pediu && f === 'vem' || f === 'poe' || f === 'volta' && tem, poe = f === 'poe' ? ease(bar.t, .15, .8) : f === 'serve' ? 1 : 0; if (f === 'poe') tem = true; if (f === 'dentro') tem = false;
      const mesaG = at(GARRAFA[0], 0, GARRAFA[1]).setY(piso + TAMPO), mesaC = at(COPO[0], 0, COPO[1]).setY(piso + TAMPO + ALTO / 2), ks = f === 'serve' ? clamp(bar.t / 2.2, 0, 1) : 0, ergue = ease(ks, .02, .2) * (1 - ease(ks, .82, 1)), maoG = V(0, .11, 0).applyQuaternion(garrafa.quaternion).add(garrafa.position); // a mão direita fica no corpo da garrafa
      if (corpo.visible) { const t = b.serve(g, dt, { bandeja: levando || f === 'serve' ? 1 : 0, pega: maoG, k: f === 'poe' ? Math.sin(Math.min(1, bar.t / .9) * Math.PI) : f === 'serve' ? Math.min(1, ease(ks, 0, .1), 1 - ease(ks, .9, 1)) : 0, olha: 0 }); bandeja.position.copy(t); bandeja.position.y += .03; bandeja.visible = levando; } else bandeja.visible = false;
      // garrafa e copo: na bandeja, na mesa ou na mão
      const naB = bandeja.visible, mostra = naB && (tem || bar.pediu) || !fora && tem; garrafa.visible = copo.visible = mostra; const u = V(e[0], 0, e[2]); garrafa.quaternion.identity(); copo.quaternion.identity();
      if (mostra) { const bg = bandeja.position.clone().addScaledVector(u, -.06).add(V(0, .008, 0)), bc = bandeja.position.clone().addScaledVector(u, .07).add(V(0, .008 + ALTO / 2, 0)), k = f === 'volta' ? 1 - ease(bar.t, 0, .5) : f === 'vem' ? 0 : f === 'poe' ? poe : 1; garrafa.position.copy(bg).lerp(mesaG, k); copo.position.copy(bc).lerp(mesaC, k); if (k > 0 && k < 1) { garrafa.position.y += Math.sin(k * Math.PI) * .06; copo.position.y += Math.sin(k * Math.PI) * .06; }
        if (ergue > 0) { const eixo = V(e[8], 0, e[10]), alvo = mesaC.clone().add(V(0, .2, 0)).addScaledVector(u, -.27); garrafa.position.lerp(alvo, ergue); garrafa.quaternion.setFromAxisAngle(eixo, -ergue * 1.95); } }
      const cai = f === 'serve' && bar.nivel > 0 && bar.nivel < 1; fio.visible = cai; if (cai) { const boca = V(0, .3, 0).applyQuaternion(garrafa.quaternion).add(garrafa.position); fio.position.copy(boca); fio.scale.y = Math.max(.02, boca.y - (mesaC.y - ALTO / 2 + bar.nivel * .13)); }
      // jogador
      if (bar.sentado && de) {
        const k = f === 'senta' ? ease(bar.t / 1.25, 0, 1) : f === 'levanta' ? 1 - ease(bar.t / 1.1, 0, 1) : 1; if (f === 'levanta' && sv !== 'levanta') de = { ...solo(...CHEGA), ...sair, y: centro.y }; sv = f; const lado = Math.sin(k * Math.PI) * .25, q = { x: lerp(de.x, assento.x, k) + e[8] * lado, z: lerp(de.z, assento.z, k) + e[10] * lado, y: lerp(de.y, assento.y, k), h: de.h + wrap(hS - de.h) * k };
        seg += ((/bebe|gole/.test(f) ? 1 : 0) - seg) * (1 - Math.exp(-7 * dt)); if (k > .35) { const c = mesaC.clone().sub(V(q.x, q.y, q.z)).applyAxisAngle(V(0, 1, 0), -q.h), m = boneco.naMesa(q, dt, { segura: seg, gole: bar.gole, copo: c, cheio: bar.nivel, olha: f === 'gole' ? 0 : lerp(0, .45, ease(g.k, .5, 1)) }); if (tem && seg > .55) { const j = ease(seg, .55, .95); copo.position.lerp(m.p, j); copo.quaternion.slerp(m.q, j); } } else boneco.anda({ ...eu, ...q, yaw: q.h, v: f === 'senta' ? 1.1 : .6, vx: 0, vz: 0, dor: 0 }, dt);
        Object.assign(eu, { x: q.x, z: q.z, y: q.y, h: q.h, yaw: q.h, v: 0, vx: 0, vz: 0 }); casco(boneco).visible = k < .5; capacete.visible = k >= .5;
      }
      const nivel = bar.nivel; cerveja.visible = nivel > .01; cerveja.scale.y = Math.max(.001, nivel * .125); creme.visible = nivel > .01; creme.position.y = cerveja.position.y + nivel * .125 + .011; creme.scale.setScalar(.86 + .14 * nivel);
    },
    /** Câmera da cena; o mouse olha um pouco em volta. */
    olha(camera, dt, mouse, bar) { desvio[0] = clamp(desvio[0] + mouse.giro * .5, -.35, .35); desvio[1] = clamp(desvio[1] + mouse.sobe * .5, -.12, .2); perto += ((/bebe|gole/.test(bar.fase) ? 1 : 0) - perto) * (1 - Math.exp(-1.6 * dt)); const [o, a] = OLHO, p = at(lerp(o[0], 4.15, perto), 0, lerp(o[2], 2.75, perto)), c = at(a[0] + perto * .15, 0, a[2]); camera.position.set(p.x, piso + lerp(o[1], 1.42, perto), p.z); camera.lookAt(c.x, piso + a[1], c.z); camera.rotateY(desvio[0]); camera.rotateX(desvio[1]); },
    /** Lugar no espaço da fachada, para manter os pedestres longe da cena. */
    local: p => V(p.x, 0, p.z).applyMatrix4(inv),
  };
}
