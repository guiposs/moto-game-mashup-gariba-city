// node tests/engine.test.mjs: o câmbio passa as marchas em ordem, sem caçar marcha, e o giro fica na faixa
import assert from 'node:assert/strict';
import { gearbox } from '../src/engine.js';
const g = gearbox(), dt = 1 / 60, log = []; let v = 0, max = 0, min = 1e9;
const run = (s, gas, brake, f) => { for (let i = 0; i < s * 60; i++) { v = Math.max(0, f(v)); const r = g.step({ v, gas, brake, dt }); if (r.shifted) log.push(r.gear); max = Math.max(max, r.rpm); min = Math.min(min, r.rpm); } };
run(14, true, false, v => v + 9 * (1 - v / 30) * dt); const up = log.splice(0); console.log('subindo', up, 'giro', Math.round(min), Math.round(max));
assert.deepEqual(up, [2, 3, 4, 5]); assert.ok(max < 4200 && min > 900);
run(8, true, false, v => v + Math.sin(v * 7) * .02); assert.equal(log.length, 0, 'caçando marcha em velocidade constante');
run(4, false, true, v => v - 20 * dt); console.log('freando', log); assert.deepEqual(log.splice(0), [4, 3, 2, 1]); assert.ok(Math.abs(g.rpm - 930) < 5);
for (const hold of [8, 13, 18.5, 24, 6.5]) { run(1, true, false, u => u + (hold - u) * .2); log.length = 0; run(5, true, false, () => hold + (Math.random() - .5) * .3); assert.ok(log.length <= 1, `caçando marcha a ${hold} m/s: ${log}`); }
console.log('ok');
