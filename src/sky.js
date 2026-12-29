import * as THREE from 'three';
import { HDRLoader } from '../vendor/HDRLoader.js';
import { stars } from './night.js';

// Céu vivo: as nuvens são as da foto HDRI; o azul, o crepúsculo, a noite, o sol e a lua são calculados.
// Cores (lineares) por elevação do sol, em graus: alto do céu, horizonte, nuvem no claro, nuvem na sombra
const KEYS = [
  [-18, [.004, .007, .02], [.02, .026, .045], [.03, .032, .045], [.012, .014, .024]], [-11, [.01, .018, .055], [.06, .06, .10], [.05, .05, .08], [.02, .025, .045]], [-5, [.035, .06, .17], [.42, .20, .18], [.36, .18, .2], [.07, .07, .13]],
  [1, [.09, .15, .36], [.98, .46, .20], [1.3, .62, .34], [.24, .21, .3]], [8, [.15, .25, .54], [.80, .62, .48], [1.6, 1.25, .95], [.44, .43, .52]], [25, [.17, .30, .66], [.50, .58, .74], [1.7, 1.7, 1.75], [.55, .60, .70]],
];
export function palette(e) { // e = elevação do sol (graus)
  let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++; const [a, b] = [KEYS[i], KEYS[i + 1]], t = Math.min(1, Math.max(0, (e - a[0]) / (b[0] - a[0]))); return [1, 2, 3, 4].map(k => a[k].map((v, j) => v + (b[k][j] - v) * t));
}

/** Carrega a foto e acha o sol dela, para o shader apagar o clarão: o sol do jogo é outro. */
async function loadClouds(url) {
  const tex = await new HDRLoader().loadAsync(url), { data, width: w, height: h } = tex.image; // meio-float: para valores positivos, a ordem dos inteiros é a dos números
  let top = -1, at = 0; for (let i = 0; i < data.length; i += 4) { const l = data[i] + data[i + 1] + data[i + 2]; if (l > top) { top = l; at = i / 4; } }
  const up = (.5 - (Math.floor(at / w) + .5) / h) * Math.PI, a = ((at % w + .5) / w - .5) * 2 * Math.PI, limit = THREE.DataUtils.toHalfFloat(3);
  for (let i = 0; i < data.length; i++) if (data[i] > limit) data[i] = limit;
  tex.wrapS = THREE.RepeatWrapping; tex.generateMipmaps = false; tex.needsUpdate = true;
  return { tex, glare: new THREE.Vector3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)) };
}

const GLSL = `uniform sampler2D tClouds, tStars; uniform vec3 uGlare, uSun, uMoon, uZenith, uHorizon, uLit, uShade, uFogC; uniform float uCover, uDeck, uHigh, uNight, uHaze, uDrift, uFlash;
  vec2 sphere(vec3 d) { return vec2(atan(d.z, d.x) / 6.2831853 + .5, asin(clamp(d.y, -1., 1.)) / 3.14159265 + .5); }
  float sh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sh(i), sh(i + vec2(1., 0.)), f.x), mix(sh(i + vec2(0., 1.)), sh(i + 1.), f.x), f.y); }
  vec3 sky(vec3 d, float discs) {
    float up = max(d.y, 0.), s = dot(d, uSun), low = 1. - smoothstep(.1, .45, uSun.y), side = .5 + .5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz + 1e-5));
    vec3 horizon = mix(uHorizon, mix(uZenith, vec3(dot(uHorizon, vec3(.33))), .55), low * (1. - side) * .75); // no crepúsculo, a cor fica do lado do sol
    vec3 c = mix(horizon, uZenith, pow(up, .5)); vec3 warm = uLit * smoothstep(-.12, .02, uSun.y);
    c += warm * (.35 * pow(max(s, 0.), 24.) + .10 * pow(max(s, 0.), 5.));
    if (uNight > 0.) c += texture2D(tStars, sphere(d)).rgb * uNight * smoothstep(0., .12, d.y);
    // nuvens da foto, girando devagar com o vento
    float a = uDrift, ca = cos(a), sa = sin(a); vec3 q = vec3(d.x * ca - d.z * sa, d.y, d.x * sa + d.z * ca); vec3 h = textureLod(tClouds, sphere(q), 0.).rgb;
    float glare = 1. - smoothstep(.90, .985, dot(q, uGlare)), m = (1. - smoothstep(1.3, 2.3, h.b / max(h.r, 1e-3))) * glare * smoothstep(.0, .12, d.y), l = clamp(dot(h, vec3(.33)) / 1.1, 0., 1.);
    vec3 cloud = mix(uShade, uLit, l) + warm * .5 * pow(max(s, 0.), 8.) * (1. - l); float some = smoothstep(.03, .35, uCover);
    c = mix(c, cloud, m * some * .92); c = mix(c, h * 1.6, uHigh * some * glare * smoothstep(.0, .1, d.y) * .75); // sol alto: a foto como ela é
    if (discs > 0.) {
      c += uLit * 9. * smoothstep(.99988, .99996, s) * smoothstep(-.02, .01, d.y) * (1. - m * some);
      float r = acos(clamp(dot(d, uMoon), -1., 1.)) / .0125; // lua com a fase de verdade: lado voltado para o sol
      if (r < 6. && uMoon.y > -.02) { float k = max(uNight, .12); c += vec3(.25, .32, .5) * .16 * k * exp(-r * .9);
        if (r < 1.) { vec3 X = normalize(cross(vec3(0., 1., 0.), uMoon)), Y = cross(uMoon, X), n = normalize((X * dot(d, X) + Y * dot(d, Y)) / .0125 - uMoon * sqrt(1. - r * r)); c = mix(c, vec3(.95, .93, .85) * (.78 + .22 * sn(d.xy * 260.)), smoothstep(-.05, .12, dot(n, uSun)) * smoothstep(1., .88, r) * mix(.35, 1., uNight)); } }
    }
    if (uDeck > 0.) { // céu fechado: camada contínua
      vec2 p = d.xz / (up + .22) * 1.3 + uDrift * 14.; float n = sn(p) * .5 + sn(p * 2.3 + 5.) * .28 + sn(p * 5.1 + 9.) * .22, g = dot(mix(uShade, uLit, .32 + .36 * n), vec3(.3, .4, .3));
      c = mix(c, g * mix(vec3(.93, .99, 1.08), uHorizon / max(dot(uHorizon, vec3(.33)), 1e-3), low * .25) * mix(1., .82, up), uDeck);
    }
    c += uFlash * vec3(.7, .8, 1.) * (.4 + .6 * sn(d.xz * 3.));
    return mix(c, uFogC, max(uHaze * (1. - smoothstep(.1, .9, up * (2. - uHaze) * 1.4) * (1. - uHaze * .8)), 1. - smoothstep(-.02, .035, d.y))); // perto do horizonte, a cor da névoa
  }`;

/** update(estado) muda o céu; environment é sempre a mesma textura, refeita quando a luz muda. */
export async function createSky(url, renderer) {
  const { tex, glare } = await loadClouds(url), V = () => new THREE.Vector3(), C = () => new THREE.Color();
  const uniforms = { tClouds: { value: tex }, tStars: { value: stars() }, uGlare: { value: glare }, uSun: { value: V() }, uMoon: { value: V() }, uZenith: { value: C() }, uHorizon: { value: C() }, uLit: { value: C() }, uShade: { value: C() }, uFogC: { value: C() }, uCover: { value: 0 }, uDeck: { value: 0 }, uHigh: { value: 0 }, uNight: { value: 0 }, uHaze: { value: 0 }, uDrift: { value: 0 }, uFlash: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ uniforms, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww; }', fragmentShader: `varying vec3 vD; ${GLSL} void main() { gl_FragColor = vec4(sky(normalize(vD), 1.), 1.); }` }));
  dome.frustumCulled = false; dome.renderOrder = 10; dome.name = 'ceu'; // depois dos opacos: só pinta o que sobrou da tela
  const flat = new THREE.Scene(), cam = new THREE.Camera(), map = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.HalfFloatType, depthBuffer: false }), pm = new THREE.PMREMGenerator(renderer); map.texture.mapping = THREE.EquirectangularReflectionMapping;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vU; ${GLSL} void main() { float a = (vU.x - .5) * 6.2831853, b = (vU.y - .5) * 3.14159265; gl_FragColor = vec4(min(sky(vec3(cos(a) * cos(b), sin(b), sin(a) * cos(b)), 0.), vec3(4.)), 1.); }` })); quad.frustumCulled = false; flat.add(quad);
  let env = null;
  return { dome, uniforms, sun: new THREE.Vector3(0, 1, 0), // sun: de onde vem a luz (sol ou lua)
    bake() { const back = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(map); renderer.render(flat, cam); env = pm.fromEquirectangular(map.texture, env); renderer.setRenderTarget(back); renderer.shadowMap.autoUpdate = auto; return env.texture; } };
}
