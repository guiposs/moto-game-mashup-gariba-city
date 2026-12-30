import * as THREE from 'three';
import { finish } from './finish.js';
import { limbs, helmet } from './rider.js';
import { walker, pose, lit } from './walker.js';

// Corpos a pé: o jogador, o garupa, a polícia e, com menos coisa, os pedestres. Poses de andar, correr, mirar, socar, levar tiro, cair, sentar na garupa e subir ou descer da moto. A regra de cada um está em gente.js e policia.js.
// Nenhuma luz nova na cena: mudar a quantidade de luzes recompila todos os materiais.
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), { clamp, smoothstep: ease } = THREE.MathUtils, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const BANCO = V(0, .955, -.64), PEDAL = [.285, .43, -.5], ANKLE = .107, PEGA = V(0, -.092, -.042); // quadril do garupa e pedaleira de trás (x para fora, y, z), no espaço da moto; PEGA: centro da mão visto do punho
/** Onde cada arma fica: frente (m, das costas da arma ao peito), quanto a mão esquerda avança e a boca do cano. */
const PEGADA = { pistola: [.5, -.01, -.17], smg: [.4, .15, -.3], escopeta: [.33, .27, -.62] };

// ---------- pedestres: em cima do andar de walker.js ----------
/** Correndo: tronco à frente, cotovelos dobrados e braços largos. k de 0 a 1. */
export function corre(w, k) {
  if (k <= 0) return; const b = w.bones; b.spine.quaternion.multiply(Q(.2 * k)); b.neck.quaternion.multiply(Q(-.12 * k)); b.hips.position.y -= .03 * k;
  for (const [S, o] of [['L', .5], ['R', 0]]) { const g = Math.sin((w.phase + o) * 2 * Math.PI - Math.PI / 2); b['arm' + S].quaternion.multiply(Q(g * .4 * k)); b['fore' + S].quaternion.multiply(Q(-1.05 * k)); }
}
/** Levou um golpe: o tronco vai com ele e volta. */
export function sente(w, e) { if (e.dor <= 0 || !e.golpe) return; const k = e.dor ** 1.5, { dx, dz } = e.golpe, l = Math.hypot(dx, dz) || 1, f = (dx * Math.sin(e.h) + dz * Math.cos(e.h)) / l, s = (dx * Math.cos(e.h) - dz * Math.sin(e.h)) / l, b = w.bones; b.spine.quaternion.multiply(Q(f * .45 * k, s * .3 * k, -s * .3 * k)); b.chest.quaternion.multiply(Q(f * .3 * k, s * .35 * k)); b.head.quaternion.multiply(Q(-f * .3 * k)); b.armL.quaternion.multiply(Q(-.7 * k, 0, .35 * k)); b.armR.quaternion.multiply(Q(-.7 * k, 0, -.35 * k)); b.foreL.quaternion.multiply(Q(-.8 * k)); b.foreR.quaternion.multiply(Q(-.8 * k)); b.hips.position.y -= .05 * k; }
/** Queda: os joelhos cedem, o corpo vai ao chão e assenta. e.cai vem de tomba (gente.js). */
export function deita(w, e) {
  const c = e.cai, t = c.t, q = t < .16 ? 0 : clamp((t - .16) / .62, 0, 1), bate = t > .78 ? Math.sin(clamp((t - .78) / .22, 0, 1) * Math.PI) * .05 : 0, giro = q * q * (1.4 - .4 * q) - bate, sinal = c.costas ? -1 : 1, cede = Math.sin(clamp(t / .85, 0, 1) * Math.PI) * .75, fim = ease(t, .5, 1);
  w.v = 0; w.near = 99; w.look = 0; w.t = 0; w.effort = 0; pose(w, 0, e); e.h += wrap(c.h - e.h) * ease(t, 0, .35); const [la, lb] = w.rest.leg, b = w.bones;
  for (const [S, a] of [['L', cede + fim * (c.costas ? .16 : .04)], ['R', cede * .85 + fim * (c.costas ? .5 : .06)]]) { const m = S === 'L' ? 1 : -1, voa = Math.sin(clamp(t / .8, 0, 1) * Math.PI); b['thigh' + S].quaternion.copy(Q(-a, 0, m * fim * .12)); b['shin' + S].quaternion.copy(Q(a * 1.9)); b['foot' + S].quaternion.copy(Q(-a * .9 + fim * .4)).multiply(w.rest.foot[S]); b['arm' + S].quaternion.copy(w.rest.clav[S]).multiply(Q(voa * 1.1 * sinal - fim * .1, 0, m * (.13 + fim * (S === 'L' ? 1.05 : .6)))); b['fore' + S].quaternion.copy(Q(-.35 - .5 * fim * (S === 'L' ? 1 : .4))); }
  b.hips.position.y -= (la + lb) * (1 - Math.cos(cede)) * (1 - giro * .6); b.spine.quaternion.copy(Q(sinal * .3 * (1 - fim) * Math.min(1, t * 6))); b.chest.quaternion.copy(Q(sinal * .2 * (1 - fim) * Math.min(1, t * 6))); b.neck.quaternion.copy(Q(sinal * -.15 * fim, .3 * fim)); b.head.quaternion.copy(Q(0, .35 * fim));
  w.root.rotation.set(sinal * giro * (Math.PI / 2 - c.ladeira), e.h, 0, 'YXZ'); w.root.position.set(e.x, e.y + Math.sin(giro * Math.PI / 2) * .115, e.z);
}
/** Um pedestre inteiro: w de walker.js e e de gente.js podem ser o mesmo objeto. */
export function animaCivil(w, e, dt, olha) { if (e.cai) return deita(w, e); Object.assign(w, { x: e.x, z: e.z, h: e.h, v: e.v, near: 99 }); w.root.rotation.set(0, e.h, 0, 'YXZ'); w.root.position.set(e.x, e.y, e.z); pose(w, dt, olha); corre(w, ease(e.v, 1.8, 4)); sente(w, e); }

// ---------- armas ----------
/** Formas simples: cano para -y, cabo para -x (o polegar aponta para +x). Na mão direita. */
function modelos() {
  const aco = lit(finish('PretoFosco', { color: '#1b1d20' })), cinza = lit(finish('PretoFosco', { color: '#3b3f44' })), cabo = lit(finish('Borracha', { color: '#26211d' })), pau = lit(finish('Couro', { color: '#5a3420' }));
  const faz = f => { const g = new THREE.Group(), por = (m, sx, sy, sz, x, y, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; }, tubo = (m, r, l, x, y) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 10), m); b.position.set(x, y, 0); b.castShadow = true; g.add(b); return b; }; f(por, tubo); g.position.copy(PEGA); g.visible = false; return g; };
  return {
    pistola: () => faz(por => { por(aco, .032, .19, .026, .062, -.055); por(aco, .02, .15, .022, .038, -.04); por(cabo, .1, .042, .028, -.012, .012).rotation.z = -.2; por(aco, .008, .012, .006, .082, -.14); por(aco, .008, .012, .016, .082, .03); }),
    smg: () => faz((por, tubo) => { por(aco, .06, .27, .036, .058, -.06); tubo(cinza, .011, .12, .062, -.25); por(cabo, .1, .04, .028, -.012, .012).rotation.z = -.15; por(aco, .2, .03, .022, -.05, -.12).rotation.z = .12; por(cinza, .012, .16, .02, .06, .14); por(cinza, .08, .014, .024, .03, .225); por(aco, .014, .012, .01, .096, -.16); }),
    escopeta: () => faz((por, tubo) => { por(aco, .05, .2, .034, .055, -.05); tubo(aco, .0125, .52, .07, -.39); tubo(cinza, .012, .4, .044, -.33); por(pau, .036, .17, .042, .044, -.3); por(pau, .05, .25, .032, .022, .17).rotation.z = .16; por(cabo, .07, .04, .028, 0, .02).rotation.z = -.5; }),
  };
}
let fabrica; const claro = (c, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), transparent: true, depthWrite: false, ...o });
function clarao() { const g = new THREE.Group(), m = claro([7, 4.6, 1.6]); for (const [r, l, x] of [[.035, .26, 0], [.028, .15, .7], [.028, .15, -.7]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(r, l, 6).translate(0, l / 2, 0).rotateX(Math.PI), m); c.rotation.z = x; g.add(c); } g.add(new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), m)); g.visible = false; return g; }

/** Roupa de quem usa o corpo do piloto (assets/piloto.glb), antes de createRider vestir o original. */
export function veste(corpo, maps, { roupa = '#ffffff', luva = '#2b2420', bota = '#4a2f20', casco, listra } = {}) {
  const faz = { roupa: () => finish('jeans', { map: maps.corpo, normalMap: maps.normal, color: roupa }), pele: () => finish('pele', { map: maps.cabeca }), luva: () => finish('luva', { color: luva }), bota: () => finish('bota', { color: bota, normalMap: maps.normal }) }; let cabeca;
  corpo.traverse(o => { if (o.isMesh) { o.material = lit(faz[o.material.name]()); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } if (o.isBone && o.name === 'head') cabeca = o; });
  const h = helmet(casco, listra); h.position.set(0, .115, .012); h.rotation.x = -.06; cabeca.add(h); return corpo;
}
/** Pedaleiras de trás, na moto. */
export function pedaleiras() { const g = new THREE.Group(); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .15, 8).rotateZ(Math.PI / 2), finish('PretoFosco')), h = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .3, 8).rotateX(-.5), finish('Quadro')); p.position.set(s * .235, PEDAL[1] - .02, PEDAL[2]); h.position.set(s * .165, PEDAL[1] + .1, PEDAL[2] - .06); p.castShadow = true; g.add(p, h); } return g; }

/** Corpo com o esqueleto do piloto: mira, soca e sobe na moto. */
export function createBoneco(corpo, { seed = 3 } = {}) { // corpo: assets/piloto.glb, já vestido
  const w = walker(corpo, seed), { bones } = w, L = limbs(bones), nomes = Object.keys(bones), descanso = Object.fromEntries(nomes.map(n => [n, bones[n].quaternion.clone()])), st = { t: 0, v: 0, acc: 0, mira: 0, coice: 0, soco: 0, mao: 1, clarao: 0, arma: null };
  fabrica ??= modelos(); const armas = {}, luz = clarao(), boca = new THREE.Object3D(); boca.add(luz); let naMao = null;
  const pega = n => { if (st.arma === n) return; if (naMao) naMao.visible = false; st.arma = n; naMao = n && fabrica[n] ? armas[n] ??= (g => (bones.handR.add(g), g))(fabrica[n]()) : null; if (naMao) { naMao.visible = true; naMao.add(boca); boca.position.set(.064, PEGADA[n][2], 0); } };
  const grava = () => ({ p: bones.hips.position.clone(), q: nomes.map(n => bones[n].quaternion.clone()) }), solta = () => { for (const n of nomes) bones[n].quaternion.copy(descanso[n]); };
  const olhar = need => { const t = L.pose(bones.chest).q.invert().multiply(need); bones.neck.quaternion.identity().slerp(t, .45); bones.head.quaternion.copy(bones.neck.quaternion).invert().multiply(t); };
  const base = new THREE.Matrix4(), palma = (U, F, E, e) => new THREE.Quaternion().setFromRotationMatrix(base.makeBasis(U.clone().multiplyScalar(-e), F.clone().negate(), E.clone().multiplyScalar(e))), BR = ['armR', 'foreR', 'handR', 'armL', 'foreL', 'handL'];

  /** Sentado atrás do piloto, no espaço da moto: joelhos por fora dele e mãos na cintura. Devolve o maior erro de alcance (m). */
  function senta(s, bike) {
    solta(); const q = Math.min(Math.abs(s.v) / 30, 1), fwd = .2 + q * .16 - st.acc * .012 + Math.sin(st.t * 1.7) * .012, lean = s.lean; let falta = 0;
    bones.hips.position.copy(BANCO).add(V(lean * .05, 0, clamp(-st.acc * .002, -.02, .02))); bones.hips.quaternion.copy(Q(fwd * .3 - .1, 0, -lean * .08)); for (const [n, k] of [['spine', .35], ['waist', .35], ['chest', .3]]) bones[n].quaternion.copy(Q((fwd + .1) * k, 0, -lean * .06));
    olhar(Q(.02, lean * .3 + Math.sin(st.t * .37) ** 3 * .5 * (1 - q), lean * .4)); const cintura = bike.pilot.bones.hips.position;
    for (const [n, e] of [['L', 1], ['R', -1]]) {
      const mao = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, -e, 0), V(0, 0, -1), V(e, 0, 0))).premultiply(Q(.25, -e * .3, 0)), pega = V(e * .175, .13, .0).add(cintura);
      falta = Math.max(falta, L.reach(['arm' + n, 'fore' + n, 'hand' + n], pega.sub(PEGA.clone().applyQuaternion(mao)), L.ARM, V(e * .9, -.55, -.25), -1, mao), L.reach(['thigh' + n, 'shin' + n, 'foot' + n], V(e * PEDAL[0], PEDAL[1] + ANKLE, PEDAL[2]), L.LEG, V(e * .72, .55, 1), 1, Q(.08, e * .22, 0)));
    }
    return falta;
  }
  /** Copia a pose do piloto na moto (é o mesmo esqueleto). */
  const pilota = (s, bike) => { for (const n of nomes) bones[n].quaternion.copy(bike.pilot.bones[n].quaternion); bones.hips.position.copy(bike.pilot.bones.hips.position); };

  /** A pé, no espaço do próprio corpo. e: x, y, z, h, yaw, pitch, v, vx, vz, dor. arma: nome ou null; mira: apontando. e.h passa a ser o rumo do quadril. */
  function dePe(e, dt, { arma = null, mira = false } = {}) {
    const v = e.v > .15 ? e.v : 0; st.t += dt; pega(arma); st.mira += ((mira && arma ? 1 : 0) - st.mira) * (1 - Math.exp(-10 * dt)); st.coice *= Math.exp(-13 * dt); const k = ease(st.mira, 0, 1); let re = false;
    if (mira) { const rumo = v ? wrap(Math.atan2(e.vx, e.vz) - e.yaw) : 0; re = Math.abs(rumo) > 1.85; e.h += wrap(e.yaw + clamp(re ? wrap(rumo + Math.PI) : rumo, -1.2, 1.2) * .8 - e.h) * Math.min(1, 10 * dt); }
    solta(); Object.assign(w, { v, h: e.h, near: 99, x: e.x, z: e.z }); if (re) { const len = .62 * Math.min(1.7, .55 + .45 * v / 1.15); w.phase = (w.phase - v * dt / len + 2) % 1; } pose(w, dt, e); corre(w, ease(v, 2.6, 4.4) * (1 - k)); // de costas o passo corre ao contrário
    const dif = wrap((e.yaw ?? e.h) - e.h), pit = e.pitch ?? 0;
    if (k > .01) for (const [n, q] of [['spine', .3], ['waist', .3], ['chest', .3]]) bones[n].quaternion.multiply(Q((-pit * .3 + .05) * k, dif * q * k, 0)); if (e.dor > 0) sente(w, e); if (k > .01) olhar(Q(-pit * .8 * k, dif * k, 0));
    if (st.soco > 0) { // soco: um braço vai, o outro protege o rosto
      st.soco -= dt / .36; const s = clamp(1 - st.soco, 0, 1), vai = Math.sin(Math.min(1, s * 1.25) * Math.PI), S = st.mao > 0 ? 'R' : 'L', e1 = st.mao > 0 ? -1 : 1; bones.spine.quaternion.multiply(Q(.12 * vai, e1 * -.35 * vai)); bones.chest.quaternion.multiply(Q(0, e1 * -.35 * vai)); const n0 = L.pose(bones.neck).p, F = V(0, 0, 1), U = V(0, 1, 0), E = V(1, 0, 0);
      for (const [n, m, alvo] of [[S, e1, V(e1 * lerp(.16, .02, vai), -.06, lerp(.2, .62, vai))], [S === 'R' ? 'L' : 'R', -e1, V(-e1 * .13, -.04, .24)]]) L.reach(['arm' + n, 'fore' + n, 'hand' + n], n0.clone().add(alvo), L.ARM, V(m * .7, -1, -.1), -1, palma(U, F, E, m)); }
    if (k < .01 || !arma) return;
    const antes = BR.map(n => bones[n].quaternion.clone()), [longe, esq] = PEGADA[arma], A = Q(-pit - st.coice * .16, dif), F = V(0, 0, 1).applyQuaternion(A), U = V(0, 1, 0).applyQuaternion(A), E = V(1, 0, 0).applyQuaternion(A), g = L.pose(bones.neck).p.addScaledVector(U, arma === 'pistola' ? -.03 : -.1).addScaledVector(F, longe - st.coice * .06).addScaledVector(E, arma === 'pistola' ? -.05 : -.1);
    for (const [n, m] of [['R', -1], ['L', 1]]) { const mao = palma(U, F, E, m), p = g.clone(); if (m > 0) p.addScaledVector(E, .03).addScaledVector(U, arma === 'pistola' ? -.03 : .0).addScaledVector(F, esq); L.reach(['arm' + n, 'fore' + n, 'hand' + n], p.sub(PEGA.clone().applyQuaternion(mao)), L.ARM, V(0, 0, 0).addScaledVector(E, m * .7).addScaledVector(U, -1), -1, mao); } // as duas mãos na arma
    BR.forEach((n, i) => bones[n].quaternion.copy(antes[i].slerp(bones[n].quaternion, k)));
  }
  const misturar = (a, k) => { nomes.forEach((n, i) => bones[n].quaternion.copy(a.q[i].slerp(bones[n].quaternion, k))); bones.hips.position.copy(a.p.lerp(bones.hips.position, k)); }; // da pose guardada em a para a atual
  const punho = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(base.makeBasis(x, y, z)), PALMA = { cima: punho(V(-1, 0, 0), V(0, 0, -1), V(0, -1, 0)), baixo: punho(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)), copo: punho(V(0, 1, 0), V(0, 0, -1), V(-1, 0, 0)).premultiply(Q(0, .5)) }, mao = (S, p, q, m = S === 'L' ? 1 : -1) => L.reach(['arm' + S, 'fore' + S, 'hand' + S], p.clone().sub(PEGA.clone().applyQuaternion(q)), L.ARM, V(m * .8, -1, -.35), -1, q);
  const lerp = THREE.MathUtils.lerp, pa = V(0, 0, 0), qa = Q(), um = V(1, 1, 1), pb = V(0, 0, 0), qb = Q();
  return {
    corpo, w, bones, st, boca, senta,
    prende(bike) { const b = bike.root.children[0]; if (corpo.parent !== b) { b.add(corpo); corpo.position.set(0, 0, 0); corpo.quaternion.identity(); } pega(null); }, livra(scene) { if (corpo.parent !== scene) scene.add(corpo); },
    /** Na garupa, a cada quadro. */
    carona(s, bike, dt) { st.t += dt; if (dt > 0) st.acc += (clamp((s.v - st.v) / dt, -12, 9) - st.acc) * (1 - Math.exp(-6 * dt)); st.v = s.v; return senta(s, bike); },
    /** A pé, a cada quadro: pose e lugar no mundo. */
    anda(e, dt, o) { if (e.cai) { pega(null); solta(); deita(w, e); return; } dePe(e, dt, o); corpo.position.set(e.x, e.y, e.z); corpo.quaternion.copy(Q(0, e.h)); if ((st.clarao -= dt) <= 0) luz.visible = false; },
    /** Entre a moto (k = 0) e o chão (k = 1): o quadril faz um arco e a perna de fora passa por cima da traseira. lado: 1 desce à esquerda da moto. */
    passa(k, e, lado, s, bike, dt, piloto) {
      (piloto ? pilota : senta)(s, bike); const a = grava(); bike.root.updateMatrixWorld(); bike.root.children[0].matrixWorld.decompose(pa, qa, um); dePe(e, dt); const b = grava(); pb.set(e.x, e.y, e.z); qb.copy(Q(0, e.h));
      const ha = a.p.applyQuaternion(qa).add(pa), hb = b.p.applyQuaternion(qb).add(pb), alto = Math.sin(k * Math.PI), h = ha.lerp(hb, k); h.y += alto * .13; corpo.position.copy(pa).lerp(pb, k); corpo.quaternion.copy(qa).slerp(qb, k); bones.hips.position.copy(h.sub(corpo.position).applyQuaternion(qa.copy(corpo.quaternion).invert()));
      nomes.forEach((n, i) => bones[n].quaternion.copy(a.q[i]).slerp(b.q[i], k)); const longe = lado > 0 ? 'R' : 'L', m = lado > 0 ? -1 : 1; bones['thigh' + longe].quaternion.multiply(Q(alto * .5, 0, m * alto * .55)); bones['shin' + longe].quaternion.multiply(Q(alto * .5));
    },
    /** Começa o tombo na pose em que estava na moto. */
    larga(s, bike, piloto) { pega(null); luz.visible = false; (piloto ? pilota : senta)(s, bike); },
    /** Voando, no chão e levantando: e.queda vem de queda.js; o corpo gira em volta do quadril. */
    cai(e, dt) {
      const q = e.queda, antes = grava(); st.t += dt; let k = 14; if (q.fase === 'levanta') { // agacha no meio do caminho e fica em pé
        dePe({ ...e, v: 0, h: q.h, yaw: q.h, pitch: 0, dor: 0 }, 0); const a = Math.sin((q.k ?? 0) * Math.PI); for (const [S, m] of [['L', 1], ['R', .82]]) { bones['thigh' + S].quaternion.multiply(Q(-1.35 * a * m)); bones['shin' + S].quaternion.multiply(Q(2.1 * a * m)); bones['foot' + S].quaternion.multiply(Q(-.75 * a * m)); bones['arm' + S].quaternion.multiply(Q(-.8 * a)); bones['fore' + S].quaternion.multiply(Q(-.5 * a)); } bones.spine.quaternion.multiply(Q(.35 * a)); k = 10;
      } else {
        deita(w, { cai: { t: 9, costas: q.costas, h: q.h, ladeira: 0 }, h: q.h, x: 0, y: 0, z: 0 }); if (q.fase === 'voa') { const g = st.t * 8; for (const [S, m, o] of [['L', 1, 0], ['R', -1, 1.7]]) { bones['arm' + S].quaternion.copy(w.rest.clav[S]).multiply(Q(-1.1 + Math.sin(g + o) * .8, 0, m * (.85 + .3 * Math.cos(g * .8 + o)))); bones['fore' + S].quaternion.copy(Q(-.7 - .4 * Math.sin(g * 1.1 + o))); bones['thigh' + S].quaternion.copy(Q(-.55 + Math.sin(g * .7 + o) * .5, 0, m * .22)); bones['shin' + S].quaternion.copy(Q(.9 + Math.cos(g * .7 + o) * .5)); } bones.head.quaternion.copy(Q(-.25)); k = 9; }
      }
      misturar(antes, dt ? 1 - Math.exp(-k * dt) : 0); corpo.quaternion.copy(Q(0, q.h)).multiply(qa.copy(Q(q.a))); pa.set(0, .95, 0).applyQuaternion(corpo.quaternion); corpo.position.set(q.x - pa.x, q.y - pa.y, q.z - pa.z);
    },
    /** Sentado numa cadeira de h: rumo e lugar em e. segura: 0 a 1, a mão direita no copo; gole: 0 a 1 ao longo de um gole; copo: onde o meio dele fica na mesa, no espaço do corpo; cheio: 0 a 1. Devolve { p, q } do copo na mão, no mundo. */
    naMesa(e, dt, { segura = 0, gole = 0, copo, cheio = 1, olha = 0 }) {
      const antes = grava(); st.t += dt; pega(null); solta(); const sobe = ease(gole, 0, .32) * (1 - ease(gole, .7, 1)), vira = sobe * (.35 + .75 * (1 - cheio)), ar = Math.sin(st.t * 1.8) * .012;
      bones.hips.position.set(0, .575, -.04); bones.hips.quaternion.copy(Q(-.06)); for (const [n, a] of [['spine', .07], ['waist', .06], ['chest', .05]]) bones[n].quaternion.copy(Q(a + ar + (segura * .05 - sobe * .07), olha * .12)); olhar(Q(.1 * segura * (1 - sobe) - .1 * vira, olha * (1 - sobe), 0));
      for (const [n, m] of [['L', 1], ['R', -1]]) L.reach(['thigh' + n, 'shin' + n, 'foot' + n], V(m * (m > 0 ? .19 : .14), ANKLE, m > 0 ? .42 : .3), L.LEG, V(m * .25, .6, 1), 1, Q(0, m * .2));
      mao('L', V(.17, .645, .27), PALMA.baixo); const cab = L.pose(bones.head), boca = V(0, .035, .135).applyQuaternion(cab.q).add(cab.p), c = copo.clone().lerp(V(-.005, -.07 * Math.cos(vira), .012 + .07 * Math.sin(vira)).add(boca), sobe), q = Q(-vira).multiply(PALMA.copo); mao('R', V(-.17, .8, .3).lerp(c, segura), PALMA.baixo.clone().slerp(q, segura));
      misturar(antes, dt ? 1 - Math.exp(-9 * dt) : 1); corpo.position.set(e.x, e.y, e.z); corpo.quaternion.copy(Q(0, e.h)); const h = L.pose(bones.handR); corpo.updateMatrixWorld(); return { p: PEGA.clone().applyQuaternion(h.q).add(h.p).applyMatrix4(corpo.matrixWorld), q: corpo.quaternion.clone().multiply(Q(-vira)) };
    },
    /** Garçom: andar com a bandeja na mão esquerda e alcançar a mesa com a direita (pega: ponto no mundo, k: quanto). Devolve o lugar da bandeja no mundo. */
    serve(e, dt, { bandeja = 0, pega: alvo, k = 0, olha = 0 } = {}) {
      dePe(e, dt); corpo.position.set(e.x, e.y, e.z); corpo.quaternion.copy(Q(0, e.h)); corpo.updateMatrixWorld(); const p = V(.27, 1.12 + Math.sin(w.phase * 4 * Math.PI) * .008 * Math.min(1, e.v), .3); if (k > .01) bones.spine.quaternion.multiply(Q(.44 * k, .15 * k)); bones.head.quaternion.multiply(Q(.12 * k, olha));
      for (const [S, m, onde, q] of [['L', bandeja, p, PALMA.cima], ['R', k, alvo && corpo.worldToLocal(alvo.clone()), PALMA.copo]]) { if (m < .01 || !onde) continue; const N3 = ['arm' + S, 'fore' + S, 'hand' + S], a = N3.map(n => bones[n].quaternion.clone()); mao(S, onde, q); N3.forEach((n, i) => bones[n].quaternion.copy(a[i].slerp(bones[n].quaternion, m))); } return p.applyMatrix4(corpo.matrixWorld);
    },
    /** Disparo: coice e clarão. Devolve a boca do cano no mundo. */
    atira(forca = 1) { st.coice = Math.min(1.4, st.coice * .5 + forca); st.clarao = .05; luz.visible = true; luz.rotation.y = Math.random() * 3; luz.scale.setScalar(.8 + forca * .4); corpo.updateMatrixWorld(true); return boca.getWorldPosition(V(0, 0, 0)); },
    soca() { st.soco = 1; st.mao *= -1; },
  };
}
