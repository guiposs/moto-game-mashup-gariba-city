// node tests/slide.test.mjs: drift correndo, cavalo de pau devagar, zerinho parado, e volta ao normal ao soltar
import assert from 'node:assert/strict';
import { slide, DRIFT } from '../src/slide.js';
const make = v => ({ x: 0, z: 0, h: 0, v, slip: 0, steer: 0, sliding: false }), run = (s, t, o) => { let top = 0; for (let i = 0; i < t * 120; i++) { s.steer = o.steer; const yaw = o.steer * Math.min(1.9, 8.5 / (Math.abs(s.v) + .01)) * Math.min(1, Math.abs(s.v) / 3) * Math.sign(s.v); slide(s, { yaw, dt: 1 / 120, ...o }); top = Math.max(top, Math.abs(s.slip)); } return top; };
for (const side of [1, -1]) {
  let s = make(25); assert.ok(Math.abs(run(s, 1, { brake: true, steer: side }) - DRIFT.hold) < .1 && s.v > 13 && s.slip * side > 0, 'drift correndo');
  run(s, 2.5, { brake: false, steer: 0 }); assert.ok(s.slip === 0 && s.v > 3, 'volta a agarrar');
  s = make(9); run(s, 1.4, { brake: true, steer: side }); run(s, 1, { brake: false, steer: 0 }); assert.ok(Math.abs(Math.abs(s.h) - Math.PI) < .7 && s.v <= 0 && Math.abs(s.slip) < .05, `cavalo de pau ${s.h} ${s.v} ${s.slip}`);
  s = make(0); run(s, 2, { brake: true, gas: true, steer: side }); assert.ok(s.h * side > 2 * Math.PI && Math.hypot(s.x + Math.sin(s.h) * .72, s.z + Math.cos(s.h) * .72 - .72) < .01, 'zerinho em volta da roda da frente');
}
const s = make(12); run(s, .5, { brake: true, steer: 0 }); assert.ok(!s.sliding && s.slip === 0, 'reto, só freia');
console.log('ok');
