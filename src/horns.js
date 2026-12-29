// Som do trânsito, feito na hora (sem gravação): rolagem dos pneus, motor e buzina de cada carro. As outras motos usam os laços gravados da nossa (engine.js).
import { clamp } from './geo.js';

const ROLL = .5, MOTOR = .3, MOTO = .26, HORN = .5, REACH = 6, SOUND = 343; // volumes a REACH metros ou menos; dali em diante caem com a distância. SOUND: m/s
const AIR = /fusca|kombi/; // motor a ar: mais alto e mais áspero

/** loops: engine.loops. */
export function createStreetSound(ctx, out, loops) {
  const n = ctx.sampleRate * 4, noise = ctx.createBuffer(1, n, ctx.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const on = loops.filter(q => q.kind === 'on').sort((a, b) => a.hz - b.hz), loop = on[on.length >> 1], voices = new Map(), curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.5));
  const filter = (type, f, q = .5) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, chain = (...a) => a.reduce((p, q) => p.connect(q)), play = buffer => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.start(0, Math.random() * buffer.duration); return s; };
  function voice(c, i) {
    const pan = ctx.createStereoPanner(), far = filter('lowpass', 9000), all = gain(0), roll = play(noise), band = filter('bandpass', 600, .45), rg = gain(0), mg = gain(0), trim = .92 + (i * .37 % 1) * .16; chain(all, far, pan, out); chain(roll, band, rg, all);
    let motor; if (c.moto) { motor = play(loop.buffer); chain(motor, mg, all); } else { motor = ctx.createOscillator(); motor.type = 'sawtooth'; motor.start(); chain(motor, filter('lowpass', AIR.test(c.model) ? 700 : 300), mg, all); }
    return { pan, far, all, band, rg, mg, motor, trim, gear: 1, at: [0, 0] };
  }
  /** Buzina. Carro: duas notas em terça; moto: uma só, mais fina. kind: ver traffic.js. */
  function horn(c, v, kind) {
    const t = ctx.currentTime + .01, base = c.moto ? 465 : AIR.test(c.model) ? 345 : 400 + (v.trim - .92) * 350, notes = c.moto || AIR.test(c.model) ? [base] : [base, base * 1.25], env = gain(0), beeps = kind === 'fechada' ? [[0, .95]] : kind === 'toque' ? [[0, .16]] : [[0, .2], [.32, .55]]; let end = 0;
    for (const [a, l] of beeps) { env.gain.setValueAtTime(0, t + a); env.gain.linearRampToValueAtTime(HORN, t + a + .012); env.gain.setValueAtTime(HORN, t + a + l); env.gain.linearRampToValueAtTime(0, t + a + l + .045); end = a + l + .1; }
    const drive = ctx.createWaveShaper(), peak = filter('peaking', 2300, 1.1); drive.curve = curve; peak.gain.value = 9; chain(drive, filter('highpass', 300), peak, filter('lowpass', c.moto ? 5200 : 4200), env, v.all);
    for (const f of notes) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .03); o.connect(gain(.5)).connect(drive); o.start(t); o.stop(t + end); }
  }
  return { horn, voices, update(cars, bike, camera, rain = 0) {
    const e = camera.matrixWorld.elements, t = ctx.currentTime, set = (p, v, k = .06) => p.setTargetAtTime(v, t, k), bvx = Math.sin(bike.h) * bike.v, bvz = Math.cos(bike.h) * bike.v;
    cars.forEach((c, i) => {
      const v = voices.get(c) ?? (voices.set(c, voice(c, i)), voices.get(c)), dx = c.x - camera.position.x, dz = c.z - camera.position.z, l = Math.max(1, Math.hypot(dx, dz)); if (c.held || l > 170) { set(v.all.gain, 0, .2); return; }
      const near = clamp((Math.sin(c.h) * c.v - bvx) * -dx / l + (Math.cos(c.h) * c.v - bvz) * -dz / l, -60, 60), shift = SOUND / (SOUND - near), fast = Math.min(1.2, c.v / 12); // near: quanto se aproxima (m/s); shift: efeito Doppler
      set(v.all.gain, Math.min(1, REACH / l) * clamp((170 - l) / 60, 0, 1)); set(v.pan.pan, clamp((dx * e[0] + dz * e[2]) / l * .85, -1, 1)); set(v.far.frequency, 1200 + 9000 * Math.exp(-l / 45)); // de longe chega abafado
      set(v.rg.gain, ROLL * fast ** 1.5 * (1 + .8 * rain)); set(v.band.frequency, (420 + 420 * fast + 1300 * rain) * shift); // no molhado, o pneu chia
      const tops = [0, 4.5, 8.5, 99]; if (c.v > tops[v.gear] + .4 && v.gear < 3) v.gear++; else if (v.gear > 1 && c.v < tops[v.gear - 1] - .8) v.gear--; const rpm = clamp(850 + c.v * [0, 480, 270, 185][v.gear], 850, 3300), work = clamp((c.a ?? 0) / 1.9, 0, 1);
      if (c.moto) { set(v.motor.playbackRate, rpm * 1.05 / 120 / loop.hz * v.trim * shift); set(v.mg.gain, MOTO * (.55 + .45 * work)); }
      else { set(v.motor.frequency, rpm / 30 * v.trim * shift); set(v.mg.gain, MOTOR * (AIR.test(c.model) ? 1.5 : 1) * (.45 + .55 * work)); } // 4 cilindros: duas explosões por volta
      if (c.honk) horn(c, v, c.honk);
    });
  } };
}
