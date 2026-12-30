import * as THREE from 'three';
import { finish } from './finish.js';

// Piloto humano: malha e 20 ossos de assets/piloto.glb, feito por tools/build_rider.mjs a partir do Microsoft Rocketbox. Frente em +z; +x é a esquerda dele.
// O tronco é animado direto; braços e pernas são resolvidos por cinemática inversa até a manopla, a pedaleira ou o chão. Membros apontam para -y do osso e dobram em torno de +x.
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), Y = V(0, 1, 0);
const ANKLE = .107, WHEEL = .345, STRIDE = .44, HIPS = V(0, .935, -.3), GRIP = V(0, -.092, -.042); // GRIP: centro da manopla visto do punho
const C = { boot: '#4a2f20', glove: '#2b2420', helmet: '#ffc52e', stripe: '#e8452c', lining: '#1d2126' };
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ease = THREE.MathUtils.smoothstep;

/** Dois ossos (a, b) de A até T, com a junta para o lado de `pole`. Fora de alcance, estica e para. */
export function twoBone(A, T, a, b, pole) {
  const d = T.clone().sub(A), L = clamp(d.length(), Math.abs(a - b) + .01, a + b - .004); d.normalize();
  const x = (a * a - b * b + L * L) / (2 * L), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return { joint: A.clone().addScaledVector(d, x).addScaledVector(p, Math.sqrt(Math.max(0, a * a - x * x))), end: A.clone().addScaledVector(d, L), d, p };
}

/** Braços e pernas de um esqueleto: reach leva a ponta do membro até o alvo e devolve quanto faltou (m). Posições e giros no espaço de quem carrega o primeiro osso. */
export function limbs(bones) {
  const size = n => bones[n].position.length(), ARM = [size('foreL'), size('handL')], LEG = [size('shinL'), size('footL')];
  const twist = q => 2 * Math.atan2(q.y, q.w), REST = { L: twist(bones.handL.quaternion), R: twist(bones.handR.quaternion) }; // giro natural do punho
  const pose = b => { if (!b.isBone) return { p: V(0, 0, 0), q: Q() }; const P = pose(b.parent); return { p: b.position.clone().applyQuaternion(P.q).add(P.p), q: P.q.multiply(b.quaternion) }; }; // no espaço da moto
  const basis = new THREE.Matrix4(), aim = (b, d, x, parent) => { const y = d.clone().negate(), q = new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(x, y, x.clone().cross(y))); b.quaternion.copy(parent).invert().multiply(q); return q; };
  function reach(names, target, len, pole, flex, endQ) { // flex: 1 joelho (junta à frente), -1 cotovelo (junta atrás)
    const [a, b, c] = names.map(n => bones[n]), A = pose(a), k = twoBone(A.p, target, ...len, pole), x = k.d.clone().cross(k.p).multiplyScalar(-flex).normalize(), P = pose(a.parent).q;
    const qa = aim(a, k.joint.clone().sub(A.p).normalize(), x, P), qb = aim(b, k.end.clone().sub(k.joint).normalize(), x, qa);
    if (flex < 0) { const w = twist(qb.clone().invert().multiply(endQ)) - REST[c.name.at(-1)], half = new THREE.Quaternion().setFromAxisAngle(Y, Math.atan2(Math.sin(w), Math.cos(w)) / 2); qb.multiply(half); b.quaternion.multiply(half); } // o antebraço divide o giro com o punho, senão a manga torce
    c.quaternion.copy(qb).invert().multiply(endQ);
    return k.end.distanceTo(target);
  }
  return { pose, reach, ARM, LEG };
}

/** Capacete aberto: casca cortada acima do rosto e abaixo da nuca, com forro fosco por dentro e cinta no queixo. */
export function helmet(casca = C.helmet, listra = C.stripe) {
  const N = 64, M = 14, ease = THREE.MathUtils.smoothstep, group = new THREE.Group();
  const paint = new Uint8Array(256 * 4), c = new THREE.Color(); for (let i = 0; i < 256; i++) { const x = Math.abs(i / 127.5 - 1); c.set(x > .05 && x < .15 ? listra : casca).convertLinearToSRGB(); paint.set([c.r * 255, c.g * 255, c.b * 255, 255], i * 4); } // listras pela largura
  const map = new THREE.DataTexture(paint, 256, 1); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  for (const [t0, t1, k0, k1, material] of [[0, 1, 1, 1, finish('capacete', { map })], [1, 2, 1, .9, finish('PretoFosco', { color: C.lining })]]) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const a = i / N * Math.PI * 2, front = Math.min(a, 2 * Math.PI - a), edge = THREE.MathUtils.lerp(.3, -.78, ease(front, 1.02, 1.36)); // a = 0 é a frente
      const t = t0 + (t1 - t0) * j / M, e = Math.PI / 2 + (edge - Math.PI / 2) * (t > 1 ? 2 - t : t), k = Math.max(k1, k0 - (t - t0) * 1.4), x = Math.sin(a) * Math.cos(e);
      pos.push(x * .134 * k, Math.sin(e) * .15 * k, Math.cos(a) * Math.cos(e) * .16 * k); uv.push(x * .5 + .5, .5);
      if (i < N && j < M) { const p = i * (M + 1) + j, q = p + M + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); group.add(new THREE.Mesh(g, material));
  }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(.098, .007, 6, 24, Math.PI).rotateZ(Math.PI).scale(1, 1.12, 1.6), finish('luva', { color: C.lining })); strap.position.set(0, -.03, .012); group.add(strap);
  group.traverse(o => { o.castShadow = o.receiveShadow = true; }); return group;
}

/** scene: cena de piloto.glb; maps: { corpo, normal, cabeca }, texturas (os testes não passam). */
export function createRider(scene, maps = { corpo: null, normal: null, cabeca: null }) {
  const mesh = scene.getObjectByName('Piloto'), bones = {}; mesh.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const looks = { roupa: () => finish('jeans', { map: maps.corpo, normalMap: maps.normal }), pele: () => finish('pele', { map: maps.cabeca }), luva: () => finish('luva', { color: C.glove }), bota: () => finish('bota', { color: C.boot, normalMap: maps.normal }) };
  mesh.traverse(o => { if (o.isMesh) { o.material = looks[o.material.name](); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  const hat = helmet(), eye = new THREE.Object3D(); eye.position.set(0, .075, -.04); eye.rotation.y = Math.PI; bones.head.add(eye); // eye: câmera em primeira pessoa (câmeras olham para -z); um palmo atrás dos olhos, para punhos e manetes caberem na tela
  hat.position.set(0, .115, .012); hat.rotation.x = -.06; bones.head.add(hat);
  const headMats = new Set(); hat.traverse(o => { if (o.isMesh) headMats.add(o.material); }); mesh.traverse(o => { if (o.isMesh && o.material.name === 'pele') headMats.add(o.material); });
  const { pose, reach, ARM, LEG } = limbs(bones);

  const st = { stand: 1, walk: 0, throttle: 0, acc: 0, v: 0, off: 0, t: 0 };
  return {
    mesh, bones, st, eye,
    /** Em primeira pessoa a cabeça some da imagem, mas continua fazendo sombra. */
    hideHead(on) { for (const m of headMats) m.colorWrite = m.depthWrite = !on; },
    get tilt() { return .09 * st.stand * (1 - st.walk); }, // parado, a moto pende para o pé de apoio
    /** v: m/s com sinal; grips(lado) → { p, q } da manopla no espaço da moto; roll: inclinação total da moto; first: câmera nos olhos (postura mais ereta, sem olhar em volta). Devolve o maior erro de alcance (m). */
    update({ steerAngle, lean, spin, v, gas, offroad, roll, grips, dt, first = false, slide = 0, slip = 0, h = 0, dive = 0, emp = 0 }) { // emp: quanto a moto está empinada (rad)
      const go = (k, to, rate) => { st[k] += (to - st[k]) * (1 - Math.exp(-rate * dt)); }, av = Math.abs(v), fast = Math.min(av / 30, 1);
      if (dt > 0) go('acc', clamp((v - st.v) / dt, -12, 9), 6); st.v = v; st.t += dt;
      go('stand', av < 1.3 || v < 0 ? 1 : 0, 7); go('walk', v < -.15 ? 1 : 0, 6); go('throttle', gas ? 1 : 0, 10); go('off', offroad && av > 1 ? Math.min(av / 6, 1) : 0, 5);
      const idle = st.stand * (1 - st.walk), glance = idle * Math.sin(st.t * .45) ** 3 * .55, breath = Math.sin(st.t * 1.9) * .012, turnBack = st.walk * .5;
      // tronco: deita com a velocidade, vai para a frente na freada e para trás na arrancada, acompanha a curva
      const fwd = .44 + fast * .24 - st.acc * .011 + Math.abs(steerAngle) * .45 + Math.abs(lean) * .1 - idle * .06 + breath - (first ? .1 : 0) - emp * .24; // empinando, o corpo vai para trás
      bones.hips.position.copy(HIPS).add(V(lean * .07, st.off * (1 - st.stand) * (.035 + .016 * Math.sin(spin * 1.7)), -fast * .03 - emp * .05));
      bones.hips.quaternion.copy(Q(fwd * .35, 0, -lean * .1)); bones.spine.quaternion.copy(Q(fwd * .25, steerAngle * .3 + turnBack * .08, -lean * .08)); bones.waist.quaternion.copy(Q(fwd * .3, steerAngle * .3 + turnBack * .08, -lean * .08)); bones.chest.quaternion.copy(Q(fwd * .25, steerAngle * .3 + turnBack * .08, -lean * .06));
      // a cabeça mira o horizonte, seja qual for a postura; o pescoço faz 45% do caminho
      const yaw = lean * .35 + (first ? 0 : glance + turnBack * 1.9) + steerAngle * (first ? .5 : .9) - clamp(Math.sin(slip), -1, 1) * .7, trunk = pose(bones.chest).q, need = trunk.invert().multiply(Q(.05 + emp * .8 - dive * (first ? .4 : 1) + st.off * .03 * Math.sin(spin * 1.7 + 1), yaw, lean * .45));
      bones.neck.quaternion.identity().slerp(need, .45); bones.head.quaternion.copy(bones.neck.quaternion).invert().multiply(need);
      const floor = p => { p.applyAxisAngle(V(0, 0, 1), -roll); p.y -= h; return p.applyAxisAngle(V(1, 0, 0), -dive); }; // do chão para o espaço da moto, que inclina, desce e mergulha
      let miss = 0;
      for (const [n, s] of [['L', 1], ['R', -1]]) {
        const g = grips(s), hq = g.q.clone().multiply(Q(-1.12 + (s < 0 ? st.throttle * .32 : 0), 0, 0)); // a direita torce o acelerador
        miss = Math.max(miss, reach(['arm' + n, 'fore' + n, 'hand' + n], g.p.clone().sub(GRIP.clone().applyQuaternion(hq)), ARM, V(s * .85, -.55, -.3), -1, hq));
        // pé: pedaleira, apoio no chão (só o esquerdo) ou passos para trás (os dois)
        const down = s > 0 ? st.stand : st.stand * st.walk, step = ((spin * WHEEL / STRIDE + (s > 0 ? 0 : .5)) % 1 + 1) % 1, planted = step > .5; // de ré o giro diminui: o pé no chão avança em relação à moto
        const wz = (planted ? .75 - step : step - .25) * STRIDE, lift = planted ? 0 : Math.sin(step * 2 * Math.PI) * .07;
        const ground = floor(V(s * lerp(.36, .24, st.walk), ANKLE + lift * st.walk, lerp(-.16, wz - .3, st.walk))), peg = V(s * .235, .341 + ANKLE, -.25);
        const out = ease(slide * s, .15, .7) * (1 - down), foot = peg.lerp(ground, down).lerp(floor(V(s * .4, ANKLE + .03, .02)), out); // derrapando, o pé de dentro sai para o chão
        foot.x += s * Math.sin(Math.max(down, out) * Math.PI) * .08; // contorna a pedaleira
        const fq = Q(s > 0 ? 0 : clamp(-st.acc / 12, 0, 1) * .22, s * .14, 0).slerp(Q(0, s * .2, -roll), Math.max(down, out)); // o direito aperta o freio
        const open = Math.max(0, s * lean) * .9; // joelho de dentro abre na curva
        miss = Math.max(miss, reach(['thigh' + n, 'shin' + n, 'foot' + n], foot, LEG, V(s * (.3 + open), .3, 1), 1, fq));
      }
      return miss;
    },
  };
}
