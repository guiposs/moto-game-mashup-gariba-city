// node tests/rider.test.mjs: mãos na manopla e pés no lugar em todas as poses, sem esticar osso
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, next) => s === 'three' ? { url: '${three}', shortCircuit: true } : next(s, c);`));
const { twoBone } = await import('../src/rider.js'), { createBike } = await import('../src/bike.js'), { Vector3: V } = await import('three');

const k = twoBone(new V(0, 1, 0), new V(.2, .4, .1), .45, .44, new V(0, 0, 1));
assert.ok(Math.abs(k.joint.distanceTo(new V(0, 1, 0)) - .45) < 1e-6 && Math.abs(k.joint.distanceTo(k.end) - .44) < 1e-6 && k.end.distanceTo(new V(.2, .4, .1)) < 1e-6 && k.joint.z > 0);

const { GLTFLoader } = await import('../vendor/GLTFLoader.js'), open = async f => { const b = readFileSync(new URL(f, import.meta.url)); return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '')).scene; };
const bike = createBike(await open('../moto_scrambler_leve.glb'), await open('../assets/piloto.glb'), { contact: false }); let worst = [0], low = 9;
for (const v of [-3, 0, 1, 4, 12, 30]) for (const steer of [-1, 0, 1]) for (const lean of [-.75, 0, .75]) for (const gas of [false, true]) for (const offroad of [false, true]) for (const spin of [0, .5, 1, 1.5]) for (const first of [false, true]) {
  if (lean && v < 4) continue; // só inclina andando
  const steerAngle = steer * Math.min(.42, Math.max(.06, .42 - Math.abs(v) * .018)); let miss;
  for (let i = 0; i < 40; i++) miss = bike.update({ steerAngle, lean, spin, v, gas, offroad, first, dt: .05 });
  if (miss > worst[0]) worst = [miss, { v, steer, lean, gas, offroad, spin, first }];
  bike.root.updateMatrixWorld(true); for (const n of ['footL', 'footR']) { const y = bike.pilot.bones[n].getWorldPosition(new V()).y; assert.ok(Number.isFinite(y)); if (v <= 1) low = Math.min(low, y); }
}
for (const side of [-1, 1]) for (const v of [2, 8, 20]) for (const slip of [0, 1, 2.5]) { let miss; for (let i = 0; i < 40; i++) miss = bike.update({ steerAngle: -Math.sin(side * slip) * .42, lean: side * .42, slide: side, slip: side * slip, spin: 0, v, gas: true, brake: true, offroad: false, dt: .05 }); if (miss > worst[0]) worst = [miss, { slide: side, v, slip }]; }
console.log('maior erro de alcance (m):', worst, 'tornozelo mais baixo:', low.toFixed(3));
assert.ok(worst[0] < .02, 'mão ou pé fora do lugar'); assert.ok(low > .1, 'pé afundou no chão');
// painel: ponteiros chegam ao valor, manete só mexe quando usado
const { angle } = await import('../src/dash.js'), go = o => { for (let i = 0; i < 40; i++) bike.update({ steerAngle: 0, lean: 0, spin: 0, v: 20, gas: true, brake: false, offroad: false, dt: .05, rpm: 3000, gear: 3, ...o }); };
go({}); assert.ok(Math.abs(bike.dash.speed.needle.rotation.z - angle(72, 140)) < 1e-3 && Math.abs(bike.dash.rpm.needle.rotation.z) < 1e-3 && bike.dash.levers.every(l => Math.abs(l.pivot.rotation.y) < 1e-3));
go({ brake: true }); assert.ok(Math.abs(bike.dash.levers[0].pivot.rotation.y) < 1e-3 && bike.dash.levers[1].pivot.rotation.y < -.19);
console.log('ok');
