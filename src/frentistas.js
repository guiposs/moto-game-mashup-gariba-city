import * as THREE from 'three';
import { clone } from '../vendor/SkeletonUtils.js';
import { finish } from './finish.js';
import { walker, pose, lit } from './walker.js';

// Frentistas do Posto SIM: a mesma pessoa do piloto (assets/piloto.glb), de uniforme. Cada um segue uma ronda e sai da frente da moto, sem nunca deixar o terreno do posto.
// Uniforme visto na foto da unidade: polo cinza de manga curta com ombros verdes, calça escura e boné. As rondas são invenção.
const PACE = 1.15, DODGE = 3.6, RADIUS = .32, EDGE = 1; // passo e desvio (m/s); raio do corpo e distância mínima até a divisa do terreno (m)
const SEE = 130; // m: até onde são animados
const clamp = THREE.MathUtils.clamp, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** Rondas em coordenadas do posto: s = para oeste, t = para dentro; wait = parada (s); look = ponto para onde olha parado; work: mexe na bomba. */
export const ROUNDS = [
  [{ s: 11.4, t: 7.5, wait: 9, look: [11.4, 8.6], work: true }, { s: 5.9, t: 7.6 }, { s: 5.9, t: 12.8, wait: 5, look: [5.9, 0] }, { s: 12, t: 15.6, wait: 8, look: [12, 17.2], work: true }, { s: 15.6, t: 13, wait: 3, look: [20, 0] }, { s: 15.6, t: 7.4 }],
  [{ s: 22.5, t: 7.3, wait: 10, look: [22.5, 8.9], work: true }, { s: 17.4, t: 7.3 }, { s: 17.4, t: 13.6, wait: 4, look: [17.4, 0] }, { s: 26.7, t: 14.8, wait: 9, look: [26.7, 13.1], work: true }, { s: 21, t: 14.8 }, { s: 17.4, t: 13.2 }, { s: 17.4, t: 7.3 }],
  [{ s: 13.9, t: 25, wait: 7, look: [16, 0] }, { s: 6, t: 24.6, wait: 4, look: [6, 0] }, { s: 6, t: 19 }, { s: 12, t: 18.8, wait: 8, look: [12, 17.2], work: true }, { s: 21, t: 21, wait: 6, look: [30, 0] }, { s: 18.6, t: 25 }],
];

/** Parte sem desenho: quem anda, para, desvia. site: { P, local, L, T } de posto.js; solid: collider de geo.js. */
export function createRounds(site, solid) {
  const free = (x, z) => !solid({ x, z }, RADIUS - .02), to = ([x, z], [a, b]) => Math.hypot(a - x, b - z);
  const clear = (a, b) => { const n = Math.ceil(to(a, b) / .25) || 1; for (let i = 0; i <= n; i++) if (!free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
  const people = ROUNDS.map((round, k) => { const at = round.map(q => site.P(q.s, q.t)); return { round, at, i: 0, wait: round[0].wait * (.3 + .3 * k), x: at[0][0], z: at[0][1], h: 0, v: 0, lost: false, stuck: 0, work: false, near: 99 }; });
  return { people, clear, step(dt, bike) {
    const bx = Math.sin(bike.h - (bike.slip ?? 0)) * bike.v, bz = Math.cos(bike.h - (bike.slip ?? 0)) * bike.v;
    for (const p of people) {
      const x0 = p.x, z0 = p.z, go = i => { p.i = i; p.wait = p.round[i].wait ?? 0; }; let vx = 0, vz = 0, face = null; p.work = false;
      // a moto: ponto mais próximo do caminho dela no próximo segundo
      const rx = p.x - bike.x, rz = p.z - bike.z, vv = bx * bx + bz * bz, t = vv > .04 ? clamp((rx * bx + rz * bz) / vv, 0, 1.2) : 0, ex = rx - bx * t, ez = rz - bz * t, e = Math.hypot(ex, ez), room = vv > .04 ? 1.3 + Math.min(1, Math.sqrt(vv) * .1) : .8; p.near = Math.hypot(rx, rz);
      if (e < room) { // sai de lado; se está bem na linha da moto, escolhe um lado
        let nx = ex / (e || 1), nz = ez / (e || 1); if (e < .05) { const l = Math.sqrt(vv) || 1; nx = vv > .04 ? -bz / l : 1; nz = vv > .04 ? bx / l : 0; }
        const k = DODGE * clamp((room - e) / .5, .25, 1); vx = nx * k; vz = nz * k; p.lost = true; face = Math.atan2(-rx, -rz);
      } else if (p.lost && p.near < 3 && Math.abs(bike.v) > .5) face = Math.atan2(-rx, -rz); // espera ela passar
      else {
        if (p.lost) { p.lost = false; if (!clear([p.x, p.z], p.at[p.i])) { const seen = p.at.map((q, i) => [i, to([p.x, p.z], q)]).filter(([i]) => clear([p.x, p.z], p.at[i])).sort((a, b) => a[1] - b[1])[0]; if (seen) go(seen[0]); else p.lost = true; } } // volta à ronda pelo ponto livre mais perto
        const [gx, gz] = p.at[p.i], dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz);
        if (d > .08) { const k = Math.min(PACE, d * 3) / d; vx = dx * k; vz = dz * k; if (vv < .3 && p.near < 1.9) { const s = Math.sign(dx * rz - dz * rx) || 1; vx += -rz / p.near * s * -.9; vz += rx / p.near * s * -.9; const inn = (vx * rx + vz * rz) / p.near; if (inn < 0 && p.near < 1.3) { vx -= rx / p.near * inn; vz -= rz / p.near * inn; } } } // contorna a moto parada
        else if ((p.wait -= dt) <= 0) go((p.i + 1) % p.at.length);
        else { const stop = p.round[p.i], [lx, lz] = site.P(...stop.look); face = Math.atan2(lx - p.x, lz - p.z); p.work = !!stop.work; }
      }
      p.x += vx * dt; p.z += vz * dt;
      const qx = p.x - bike.x, qz = p.z - bike.z, q = Math.hypot(qx, qz) || 1e-6; if (q < .75) { p.x = bike.x + qx / q * .75; p.z = bike.z + qz / q * .75; }
      solid(p, RADIUS); const [s, tt] = site.local(p.x, p.z), cs = clamp(s, EDGE, site.L - EDGE), ct = clamp(tt, EDGE, site.T - EDGE); if (cs !== s || ct !== tt) [p.x, p.z] = site.P(cs, ct); // a rua é proibida
      const mx = p.x - x0, mz = p.z - z0, moved = Math.hypot(mx, mz) / (dt || 1); p.v += (Math.min(moved, DODGE) - p.v) * Math.min(1, 10 * dt);
      p.stuck = !p.work && face === null && moved < .1 ? p.stuck + dt : 0; if (p.stuck > 1.5) { go((p.i + 1) % p.at.length); p.lost = true; p.stuck = 0; }
      if (moved > .25) face = Math.atan2(mx, mz); if (face !== null) p.h += wrap(face - p.h) * Math.min(1, 7 * dt);
    }
  } };
}

/** Uniforme sobre uma cópia de piloto.glb: a cor de cada ponto vem do osso que mais o move. */
export function uniforme(root, { camisa, ombro = camisa, calca, pele, luva = pele, bota = '#1d1f22' }, maps) {
  root.traverse(o => {
    if (!o.isMesh) return; const kind = o.material.name; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    if (kind === 'roupa') {
      const g = o.geometry = o.geometry.clone(), { skinIndex: I, skinWeight: W } = g.attributes, col = new Float32Array(I.count * 3), c = new THREE.Color();
      for (let i = 0; i < I.count; i++) { let b = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, b)) b = j; const n = o.skeleton.bones[I.getComponent(i, b)].name; c.set(/thigh|shin|foot|hips/.test(n) ? calca : /clav/.test(n) ? ombro : /fore|hand/.test(n) ? pele : camisa).toArray(col, i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.material = finish('jeans', { vertexColors: true, normalMap: maps.normal });
    } else o.material = kind === 'pele' ? finish('pele', { map: maps.cabeca }) : kind === 'luva' ? finish('pele', { color: new THREE.Color(luva) }) : finish('bota', { color: bota, normalMap: maps.normal }); lit(o.material);
  });
}
/** Boné, para pendurar no osso da cabeça. */
export function bone(cor) { const cap = new THREE.Group(), pano = lit(finish('jeans', { color: cor })), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5).scale(.103, .1, .128), pano), peak = new THREE.Mesh(new THREE.CylinderGeometry(.088, .088, .012, 24, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.15), pano); peak.position.set(0, .004, .085); peak.rotation.x = .16; cap.add(dome, peak); cap.position.set(0, .125, .02); return cap; }

/** person: cena de piloto.glb ainda sem roupa; maps: { normal, cabeca }. */
export function createAttendants({ scene, person, maps, world }) {
  if (!world.posto) return { people: [], update() {} };
  const rounds = createRounds(world.posto, world.solid), shirt = '#c4c9c8', green = '#4a9a3c', navy = '#232a3b', skins = ['#a8795c', '#c1917a', '#8f6047'];
  const cap = bone(navy);
  const people = rounds.people.map((p, k) => {
    const root = clone(person), bones = {}; root.traverse(o => { if (o.isBone) bones[o.name] = o; }); uniforme(root, { camisa: shirt, ombro: green, calca: navy, pele: skins[k] }, maps);
    bones.head.add(cap.clone()); scene.add(root);
    return Object.assign(p, walker(root, k));
  });
  return { people, update(dt, bike, eye) {
    if (dt > 0) rounds.step(Math.min(dt, .05), bike);
    for (const p of people) { p.root.visible = Math.hypot(p.x - eye.x, p.z - eye.z) < SEE; if (!p.root.visible) continue; p.root.position.set(p.x, world.H(p.x, p.z) + world.floor(p.x, p.z), p.z); p.root.rotation.y = p.h; pose(p, dt, bike); }
  } };
}
