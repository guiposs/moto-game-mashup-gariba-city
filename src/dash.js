import * as THREE from 'three';
import { finish } from './finish.js';

// Painel da moto: dois relógios analógicos no lugar do mostrador único do modelo, e manetes que se movem.
const V = (x, y, z) => new THREE.Vector3(x, y, z), R = .061, SWEEP = 4.4; // raio do relógio (m); curso do ponteiro (rad)
const PLACE = V(0, .262, .155), TILT = .72; // posição na peça Direcao; quanto os mostradores deitam para o rosto do piloto (rad)
const SPEED = { max: 140, step: 20, minor: 5, unit: 'km/h' }, RPM = { max: 6000, step: 1000, minor: 250, red: 4500, unit: 'x1000 rpm' };
/** Ângulo do ponteiro (0 = para cima, positivo = anti-horário) para o valor `v`. */
export const angle = (v, max) => SWEEP / 2 - Math.min(Math.max(v / max, 0), 1.03) * SWEEP;

/** Separa de `mesh` os triângulos inteiros dentro da caixa (coordenadas da malha) e devolve a geometria deles. */
export function detach(mesh, min, max) {
  const g = mesh.geometry, p = g.attributes.position, box = new THREE.Box3(min, max), q = V(0, 0, 0), inn = [], out = [], ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; (t.every(k => box.containsPoint(q.fromBufferAttribute(p, k))) ? inn : out).push(...t); }
  if (!inn.length) throw new Error(`nada em ${mesh.name} dentro da caixa pedida`);
  const cut = g.clone(); cut.setIndex(inn); mesh.geometry = g.clone().setIndex(out); return cut;
}

function paint(g, d, extra) { // mostrador de 512 px
  const c = 256, at = (v, r) => { const a = angle(v, d.max); return [c - Math.sin(a) * r, c - Math.cos(a) * r]; };
  g.fillStyle = '#0d0f12'; g.fillRect(0, 0, 512, 512); g.lineCap = 'butt'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (d.red) { g.strokeStyle = '#e0301e'; g.lineWidth = 16; g.beginPath(); g.arc(c, c, 226, -Math.PI / 2 - angle(d.red, d.max), -Math.PI / 2 - angle(d.max, d.max)); g.stroke(); }
  for (let v = 0; v <= d.max; v += d.minor) { const big = v % d.step === 0; g.strokeStyle = '#f4f1e6'; g.lineWidth = big ? 9 : 4; g.beginPath(); g.moveTo(...at(v, 236)); g.lineTo(...at(v, big ? 198 : 214)); g.stroke(); if (big) { g.fillStyle = '#f4f1e6'; g.font = '700 50px Trebuchet MS, sans-serif'; g.fillText(d.red ? v / 1000 : v, ...at(v, 160)); } }
  g.fillStyle = '#b9b6aa'; g.font = '600 30px Trebuchet MS, sans-serif'; g.fillText(d.unit, c, 345);
  if (extra) { g.fillStyle = '#1c2a22'; g.fillRect(c - 46, 385, 92, 80); g.fillStyle = '#7dffb0'; g.font = '700 68px Trebuchet MS, sans-serif'; g.fillText(extra, c, 428); }
}

/** steer: peça Direcao; part(acabamento): malha dela. Sem canvas (testes), os mostradores ficam lisos. */
export function createDash(steer, part) {
  detach(part('PretoFosco'), V(-.06, .12, .05), V(.06, .19, .17)); detach(part('Vidro'), V(-.06, .16, .05), V(.06, .2, .17)); // sai o reloginho original
  const panel = new THREE.Group(), body = finish('PretoFosco', { color: '#15171a' }), ring = finish('Aluminio', { color: '#8f9499' }), hand = new THREE.MeshStandardMaterial({ color: '#ff5a1f', emissive: '#ff4a10', emissiveIntensity: .5 }), faces = [];
  panel.position.copy(PLACE); panel.quaternion.copy(steer.quaternion).invert().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -TILT)).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)))); // no painel: x = direita do piloto, y = cima, z = olho
  const add = (g, m, x = 0, y = 0, z = 0, to = panel) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const dial = (d, x) => {
    const c = globalThis.document?.createElement ? Object.assign(document.createElement('canvas'), { width: 512, height: 512 }) : null, map = c && new THREE.CanvasTexture(c); if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; }
    const face = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .25, roughness: .9 }); faces.push(face);
    add(new THREE.CylinderGeometry(R, R * .82, .046, 40).rotateX(Math.PI / 2), body, x, 0, -.024); add(new THREE.CircleGeometry(R * .96, 40), face, x, 0, .0004); add(new THREE.TorusGeometry(R, .0042, 10, 48), ring, x, 0, .002);
    const needle = new THREE.Group(); needle.position.set(x, 0, .004); panel.add(needle);
    add(new THREE.BoxGeometry(.0028, R * .92, .0016).translate(0, R * .32, 0), hand, 0, 0, 0, needle); add(new THREE.CylinderGeometry(.0075, .0075, .005, 20).rotateX(Math.PI / 2), body, 0, 0, .001, needle);
    let shown; return { needle, value: 0, draw(extra) { if (c && extra !== shown) { paint(c.getContext('2d'), d, shown = extra); map.needsUpdate = true; } } };
  };
  const speed = dial(SPEED, -.067), rpm = dial(RPM, .067); speed.draw(''); add(new THREE.BoxGeometry(.13, .1, .012), body, 0, -.006, -.03); add(new THREE.BoxGeometry(.05, .012, .1), body, 0, -.03, -.075); steer.add(panel);

  // manetes: esquerdo = embreagem (+x), direito = freio (-x); giram no suporte, em direção ao punho
  const levers = [1, -1].map(s => {
    const alu = part('Aluminio'), g = detach(alu, V(s > 0 ? .22 : -.385, .222, .05), V(s > 0 ? .385 : -.22, .266, .105)), pivot = new THREE.Group(); pivot.position.set(s * .234, .244, .07);
    const m = new THREE.Mesh(g.translate(-pivot.position.x, -pivot.position.y, -pivot.position.z), alu.material); m.castShadow = m.receiveShadow = true; pivot.add(m); steer.add(pivot); return { pivot, s, pull: 0 };
  });

  let gear = 0, clutch = 0;
  return {
    panel, speed, rpm, levers,
    /** Luz do painel: 0 apagada; à noite, perto de 1. */
    light(v) { for (const f of faces) f.emissiveIntensity = v; hand.emissiveIntensity = .4 + v; },
    /** kmh, rpm: valores reais; g: marcha (número, 'N' ou 'R'); brake: freio dianteiro acionado. */
    update({ kmh, rpm: turns, g, brake, dt }) {
      const ease = k => 1 - Math.exp(-k * dt);
      speed.value += (kmh - speed.value) * ease(14); rpm.value += (turns - rpm.value) * ease(18);
      speed.needle.rotation.z = angle(speed.value, SPEED.max); rpm.needle.rotation.z = angle(rpm.value, RPM.max);
      if (g !== gear) { if (g > 0 && gear > 0) clutch = .22; gear = g; } clutch = Math.max(0, clutch - dt); rpm.draw(String(g));
      for (const l of levers) { l.pull += ((l.s > 0 ? clutch > 0 : !!brake) - l.pull) * ease(16); l.pivot.rotation.y = l.s * l.pull * .2; }
    },
  };
}
