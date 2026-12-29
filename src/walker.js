import * as THREE from 'three';
import { LAMPS } from './night.js';

// O andar de quem está a pé, para o esqueleto de 20 ossos do piloto (assets/piloto.glb) e dos pedestres (assets/pessoa_*.glb).
const ANKLE = .107, STEP = .62, PACE = 1.15; // tornozelo e passo (m) na velocidade PACE (m/s)
const Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), clamp = THREE.MathUtils.clamp, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** À noite recebem a luz dos postes e coberturas, que não é uma luz da cena. */
export const lit = m => { m.onBeforeCompile = sh => { sh.uniforms.uLampOn = LAMPS; sh.fragmentShader = 'uniform float uLampOn;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .86, .66) * uLampOn * .6;'); }; m.customProgramCacheKey = () => 'frentista'; return m; };

/** Medidas do esqueleto parado e estado da animação. */
export function walker(root, seed = 0) {
  const bones = {}; root.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const up = n => { let q = bones[n].quaternion.clone(); for (let b = bones[n].parent; b?.isBone; b = b.parent) q.premultiply(b.quaternion); return q; };
  const rest = { foot: { L: up('footL'), R: up('footR') }, clav: { L: up('clavL').invert(), R: up('clavR').invert() }, hips: bones.hips.position.clone(), drop: -bones.thighL.position.y, leg: [bones.shinL.position.length(), bones.footL.position.length()] };
  return { root, bones, rest, phase: seed * .3 % 1, t: seed * 7, effort: 0, look: 0 };
}
/** p: walker() + { x, z, h, v, near, work }. bike: para onde olha quando ela está perto. */
export function pose(p, dt, bike) {
  const { bones: b, rest } = p, [la, lb] = rest.leg, go = Math.min(1, p.v / .5), len = STEP * Math.min(1.7, .55 + .45 * p.v / PACE); p.t += dt; p.phase = (p.phase + p.v * dt / (2 * len)) % 1; p.effort += ((p.work ? 1 : 0) - p.effort) * Math.min(1, 4 * dt);
  const H = la + lb - .012 - go * (.035 + .012 * Math.cos(p.phase * 4 * Math.PI)); b.hips.position.set(Math.sin(p.phase * 2 * Math.PI) * .012 * go + Math.sin(p.t * .5) * .012 * (1 - go), H + ANKLE + rest.drop, rest.hips.z);
  for (const [S, o] of [['L', 0], ['R', .5]]) { // pé: meia volta no chão, andando para trás em relação ao corpo; meia volta no ar
    const f = (p.phase + o) % 1, z = (f < .5 ? 1 - 4 * f : 4 * f - 3) * len / 2 * go, lift = f < .5 ? 0 : Math.sin((f - .5) * 2 * Math.PI) * .09 * go, y = H - lift, d = Math.min(Math.hypot(z, y), la + lb - .002);
    const knee = Math.PI - Math.acos(clamp((la * la + lb * lb - d * d) / (2 * la * lb), -1, 1)), a = Math.atan2(z, y) + Math.acos(clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1));
    b['thigh' + S].quaternion.copy(Q(-a)); b['shin' + S].quaternion.copy(Q(knee)); b['foot' + S].quaternion.copy(Q(a - knee - (f > .5 ? Math.sin((f - .5) * 2 * Math.PI) * .25 * go : 0))).multiply(rest.foot[S]);
    const side = S === 'L' ? 1 : -1, w = S === 'R' ? p.effort : p.effort * .35, swing = Math.sin(p.phase * 2 * Math.PI + (S === 'L' ? Math.PI / 2 : -Math.PI / 2)) * .42 * go; // o braço vai contra a perna do mesmo lado
    b['arm' + S].quaternion.copy(rest.clav[S]).multiply(Q(swing * (1 - w) - w * (.75 + .06 * Math.sin(p.t * 2.3)), 0, side * (.13 - .05 * w))); b['fore' + S].quaternion.copy(Q(-.22 - .25 * go - w * (.75 + .1 * Math.sin(p.t * 2.3 + 1))));
  }
  const breath = Math.sin(p.t * 1.7) * .012, sway = Math.sin(p.phase * 2 * Math.PI) * .05 * go; b.spine.quaternion.copy(Q(.03 + breath + .06 * p.effort, sway)); b.chest.quaternion.copy(Q(breath, -sway * 1.8));
  const want = p.near < 9 ? clamp(wrap(Math.atan2(bike.x - p.x, bike.z - p.z) - p.h), -1.1, 1.1) : Math.sin(p.t * .4) ** 3 * .5; p.look += (want * (1 - .4 * go) - p.look) * Math.min(1, 4 * dt); b.neck.quaternion.copy(Q(0, p.look * .4)); b.head.quaternion.copy(Q(.04 + .12 * p.effort, p.look * .6)); // acompanha a moto com os olhos
}
