import * as THREE from 'three';
import { DAY } from './night.js';

const MAX = 700, PUFF = 0, LEAF = 1, DROP = 2; // formatos
const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

/** Todas as partículas do jogo num só desenho. Reaproveita as mais antigas quando enche. */
export function createParticles(scene, H) {
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), data = new Float32Array(MAX * 4); // data: tamanho, opacidade, formato, giro
  const P = Array.from({ length: MAX }, () => ({ life: 0 })), color = new THREE.Color(); let next = 0;
  const geo = new THREE.BufferGeometry(), attr = (n, a, s) => { const b = new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); return b; };
  const A = [attr('position', pos, 3), attr('tint', col, 3), attr('data', data, 4)];
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { uHeight: { value: 800 }, uFogC: { value: scene.fog.color }, uDay: DAY, uFog: { value: new THREE.Vector2(scene.fog.near, scene.fog.far) } },
    vertexShader: `attribute vec3 tint; attribute vec4 data; uniform float uHeight; varying vec3 vC; varying vec4 vD; varying float vZ;
      void main() { vec4 m = modelViewMatrix * vec4(position, 1.); vC = tint; vD = data; vZ = -m.z; gl_Position = projectionMatrix * m;
        gl_PointSize = data.y <= 0. ? 0. : min(400., data.x * projectionMatrix[1][1] * uHeight * .5 / max(.2, vZ)); }`,
    fragmentShader: `uniform float uDay; uniform vec3 uFogC; uniform vec2 uFog; varying vec3 vC; varying vec4 vD; varying float vZ;
      void main() {
        vec2 p = gl_PointCoord * 2. - 1.; float c = cos(vD.w), s = sin(vD.w); p = mat2(c, -s, s, c) * p; float a, shade = 1.;
        if (vD.z < .5) { a = 1. - smoothstep(.35, 1., length(p) + .13 * sin(atan(p.y, p.x) * 5.)); shade = .86 + .2 * smoothstep(.6, -.6, p.y * c - p.x * s); } // nuvenzinha
        else if (vD.z < 1.5) { a = 1. - smoothstep(.85, 1., length(p * vec2(1., 1.) + vec2(0., p.x * p.x * .4)) + abs(p.y) * .9); shade = abs(p.y) < .07 ? .75 : 1.; } // folha com nervura
        else a = 1. - smoothstep(.7, 1., length(p));
        a *= vD.y * smoothstep(.3, 1.2, vZ); if (a < .01) discard; // some rente à câmera
        gl_FragColor = vec4(mix(vC * shade * uDay, uFogC, smoothstep(uFog.x, uFog.y, vZ)), a);
        #include <colorspace_fragment>
      }` });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; points.renderOrder = 2; scene.add(points);

  function emit(x, y, z, o) {
    const i = next; next = (next + 1) % MAX;
    Object.assign(P[i], { vx: 0, vy: 0, vz: 0, drag: 1.5, g: 0, grow: 0, spin: 0, sway: 0, alpha: 1, shape: PUFF, size: .3, floor: false }, o, { x, y, z, age: 0, rot: R(0, 6.3) });
    color.set(o.color); col.set([color.r, color.g, color.b], i * 3);
  }
  const around = (n, x, y, z, spread, f) => { for (let k = 0; k < n; k++) emit(x + R(-spread, spread), y + R(0, spread), z + R(-spread, spread), f()); };
  const often = (rate, dt) => { const n = rate * dt; return (n | 0) + (Math.random() < n % 1); }; // quantas nascem neste quadro

  return {
    points,
    alive: () => P.reduce((n, p) => n + (p.life > 0), 0),
    exhaust(at, vx, vz, power, dt) { around(often(power, dt), at.x, at.y, at.z, .03, () => ({ color: pick(['#d5d8dc', '#bfc4ca']), life: R(.5, .9), size: .1, grow: .5, alpha: .4, vx: vx + R(-.2, .2), vy: R(.2, .6), vz: vz + R(-.2, .2) })); },
    dust(at, vx, vz, speed, dt) {
      around(often(10 + speed * 3, dt), at.x, at.y, at.z, .15, () => ({ color: pick(['#c9b48a', '#b89f72', '#d8c7a0']), life: R(.7, 1.4), size: .28, grow: 1.1, alpha: .5, vx: vx + R(-.7, .7), vy: R(.4, 1.3), vz: vz + R(-.7, .7) }));
      around(often(speed * 1.6, dt), at.x, at.y, at.z, .1, () => ({ shape: LEAF, color: pick(['#6fae3f', '#8cc152', '#7a5a34']), life: R(.5, .9), size: R(.08, .15), g: 9, drag: .4, spin: R(-9, 9), floor: true, vx: vx * 2 + R(-1.2, 1.2), vy: R(1.5, 3.4), vz: vz * 2 + R(-1.2, 1.2) }));
    },
    steam(at, dt) { around(often(7, dt), at.x, at.y, at.z, .1, () => ({ color: pick(['#8e9194', '#b4b7ba', '#6f7275']), life: R(3.5, 5.5), size: .7, grow: 1, alpha: .42, drag: .25, vx: R(.3, .9), vy: R(1.3, 2), vz: R(-.2, .3) })); }, // chaminé da Maria Fumaça
    skid(at, dt) { around(often(55, dt), at.x, at.y, at.z, .1, () => ({ color: pick(['#f1f1ee', '#dcdfe2']), life: R(.6, 1.2), size: .25, grow: 1.4, alpha: .5, vx: R(-.6, .6), vy: R(.3, .9), vz: R(-.6, .6) })); },
    crash(x, y, z, nx, nz, force) {
      around(6 + force, x, y, z, .25, () => ({ color: '#ddd0b4', life: R(.4, .9), size: .3, grow: 1.6, alpha: .6, vx: nx * R(.5, 3) + R(-1, 1), vy: R(.3, 2), vz: nz * R(.5, 3) + R(-1, 1) }));
      around(6 + force, x, y, z, .1, () => ({ shape: DROP, color: pick(['#ffd23f', '#ff9d2e', '#fff3b0']), life: R(.25, .6), size: R(.05, .1), g: 9, drag: .3, vx: nx * R(1, 6) + R(-2, 2), vy: R(1, 5), vz: nz * R(1, 6) + R(-2, 2) }));
    },
    tiro(x, y, z, nx = 0, nz = 0, roupa = false) { // onde a bala pega: pó de reboco ou de pedra; na roupa, só um pouco de poeira
      around(roupa ? 4 : 9, x, y, z, .04, () => ({ color: roupa ? '#cfc6b8' : pick(['#d9cfb8', '#c2b9a6']), life: R(.3, .7), size: .1, grow: roupa ? .5 : 1, alpha: .5, vx: nx * R(.4, 1.8) + R(-.4, .4), vy: R(.1, .9), vz: nz * R(.4, 1.8) + R(-.4, .4) })); if (roupa) return;
      around(5, x, y, z, .02, () => ({ shape: DROP, color: pick(['#fff3b0', '#ffc24a']), life: R(.1, .3), size: R(.025, .05), g: 9, drag: .3, vx: nx * R(1, 5) + R(-1.5, 1.5), vy: R(1, 4), vz: nz * R(1, 5) + R(-1.5, 1.5) }));
    },
    fumaca(at, dt, preta = false) { around(often(preta ? 16 : 8, dt), at.x, at.y, at.z, .2, () => ({ color: pick(preta ? ['#1c1c1e', '#2b2b2d', '#3a3a3c'] : ['#8e9194', '#b4b7ba']), life: R(1, 2.2), size: .35, grow: 1.1, alpha: .5, drag: .5, vx: R(-.3, .5), vy: R(1.1, 2.2), vz: R(-.4, .4) })); if (preta) around(often(22, dt), at.x, at.y, at.z, .3, () => ({ color: pick(['#ff9d2e', '#ff6a1a', '#ffd23f']), life: R(.2, .5), size: R(.2, .4), grow: -.3, alpha: .85, vx: R(-.4, .4), vy: R(1.2, 2.6), vz: R(-.4, .4) })); },
    explode(x, y, z) { around(46, x, y, z, .8, () => ({ color: pick(['#ffd23f', '#ff9d2e', '#ff5a1a', '#fff3b0']), life: R(.25, .7), size: R(.6, 1.4), grow: 2.4, alpha: .9, drag: 3, vx: R(-9, 9), vy: R(1, 9), vz: R(-9, 9) })); around(46, x, y, z, 1, () => ({ color: pick(['#242426', '#3a3a3c', '#555557']), life: R(1.2, 3), size: R(.7, 1.4), grow: 1.6, alpha: .6, drag: 1.6, vx: R(-5, 5), vy: R(1.5, 6), vz: R(-5, 5) })); around(30, x, y, z, .4, () => ({ shape: DROP, color: pick(['#ffd23f', '#ff9d2e']), life: R(.5, 1.3), size: R(.06, .14), g: 9, drag: .2, vx: R(-12, 12), vy: R(3, 13), vz: R(-12, 12) })); },
    splash(x, y, z, force) { around(10 + force * 2, x, y, z, .3, () => ({ shape: DROP, color: pick(['#d9f3ff', '#9fd8ee', '#ffffff']), life: R(.5, 1), size: R(.07, .18), g: 9, drag: .3, alpha: .85, vx: R(-2, 2), vy: R(2, 3 + force * .25), vz: R(-2, 2) })); },
    leaf(t) { emit(t.x + R(-1.3, 1.3) * t.s, H(t.x, t.z) + R(2.4, 3.8) * t.s, t.z + R(-1.3, 1.3) * t.s, { shape: LEAF, color: pick(['#7cc04f', '#a9c94a', '#e2b93b', '#5dab48']), life: 9, size: R(.14, .22), vx: .5, vy: -.65, vz: .25, drag: 0, sway: R(.6, 1.3), spin: R(-2, 2), floor: true }); },
    update(dt, height) {
      mat.uniforms.uHeight.value = height;
      for (let i = 0; i < MAX; i++) {
        const p = P[i], d = i * 4; if (p.life <= 0) { data[d + 1] = 0; continue; }
        if ((p.age += dt) >= p.life) { p.life = 0; data[d + 1] = 0; continue; }
        const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt;
        const w = p.sway && Math.sin(p.age * 2.6 + p.rot) * p.sway;
        p.x += (p.vx + w) * dt; p.z += (p.vz + w * .6) * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
        if (p.floor) { const h = H(p.x, p.z) + .2; if (p.y < h) { p.y = h; p.vx = p.vy = p.vz = p.spin = p.sway = 0; p.life = Math.min(p.life, p.age + 1); p.floor = false; p.g = 0; } } // pousou: some em 1 s
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        const left = p.life - p.age;
        data[d] = p.size + p.grow * p.age; data[d + 1] = p.alpha * Math.min(1, p.age * 12) * Math.min(1, p.shape === PUFF ? left / p.life * 1.5 : left * 3); data[d + 2] = p.shape; data[d + 3] = p.rot;
      }
      for (const a of A) a.needsUpdate = true;
    },
  };
}
