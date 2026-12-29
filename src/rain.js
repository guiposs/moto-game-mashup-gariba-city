import * as THREE from 'three';
import { DAY } from './night.js';

const MAX = 5000, BOX = [26, 15, 26], FALL = 11; // gotas, caixa em volta da câmera (m) e queda (m/s)

/** Riscos de chuva em volta da câmera, num só desenho: caem, seguem o vento e se inclinam com a velocidade da moto. */
export function createRain(scene, shelter) { // shelter: { uLamps, uGround, uRect, uGrid } de world.js, para não chover embaixo de cobertura
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: MAX * 4 }, Math.random), 4)); g.instanceCount = 0;
  const u = { uFell: { value: new THREE.Vector3() }, uRush: { value: new THREE.Vector3(0, -FALL, 0) }, uDay: DAY, ...shelter };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 seed; uniform vec3 uFell, uRush; uniform sampler2D uLamps, uGround; uniform vec4 uRect; uniform vec2 uGrid; varying float vA; varying float vT;
      void main() { const vec3 B = vec3(${BOX.map(v => v.toFixed(1)).join()}); vec3 p = mod(seed.xyz * B + uFell * (.85 + .3 * seed.w) - cameraPosition, B) - B * .5 + cameraPosition, to = p - cameraPosition; float d = length(to);
        vec3 along = uRush * (.022 + .016 * seed.w), side = normalize(cross(along, to)); vA = smoothstep(.7, 2.2, d) * (1. - smoothstep(9., 13., d)); vT = position.y;
        vec2 m = (p.xz - uRect.xy) * uRect.zw; float roof = texture2D(uLamps, m).b * 16.; if (roof > .3 && p.y - texture2D(uGround, (m * (uGrid - 1.) + .5) / uGrid).r < roof) vA = 0.;
        gl_Position = projectionMatrix * viewMatrix * vec4(p + along * position.y + side * position.x * (.0022 + .0009 * d), 1.); }`,
    fragmentShader: `uniform float uDay; varying float vA, vT; void main() { gl_FragColor = vec4(vec3(.78, .84, .92) * mix(.3, 1., uDay), vA * .34 * smoothstep(0., .4, vT) * smoothstep(1., .7, vT)); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; mesh.name = 'chuva'; scene.add(mesh); const at = new THREE.Vector3(Infinity, 0, 0), move = new THREE.Vector3();
  return { mesh, update(dt, rain, wind, camera) {
    g.instanceCount = Math.round(MAX * Math.min(1, rain)); mesh.visible = g.instanceCount > 20; if (dt <= 0) return;
    move.subVectors(camera, at).divideScalar(dt); if (!(move.length() < 60)) move.set(0, 0, 0); at.copy(camera);
    const w = u.uFell.value; for (const [k, v, b] of [['x', wind[0], BOX[0]], ['y', -FALL, BOX[1]], ['z', wind[1], BOX[2]]]) w[k] += v * dt; // cresce sem parar; mod() no shader
    if (w.y < -3e4) w.set(0, 0, 0); // antes de faltar precisão
    u.uRush.value.lerp(move.set(wind[0] - move.x, -FALL - move.y, wind[1] - move.z), Math.min(1, 8 * dt));
  } };
}

/** Som de chuva e de trovão, feito de ruído filtrado; `out` é a saída que a tecla M silencia. */
export function createRainSound(ctx, out) {
  const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), hi = ctx.createBiquadFilter(), lo = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = b; src.loop = true; hi.type = 'highpass'; hi.frequency.value = 700; lo.type = 'lowpass'; lo.frequency.value = 5200; g.gain.value = 0; src.connect(hi).connect(lo).connect(g).connect(out); src.start();
  return { set(rain) { g.gain.setTargetAtTime(.11 * rain ** .8, ctx.currentTime, .6); },
    thunder(wait, power) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), k = ctx.createGain(), t = ctx.currentTime + wait; s.buffer = b; s.playbackRate.value = .35; f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(70, t + 3); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(power, t + .06); k.gain.setTargetAtTime(power * .45, t + .15, .25); k.gain.setTargetAtTime(0, t + 1, .8); s.connect(f).connect(k).connect(out); s.start(t); s.stop(t + 5); } };
}
