import * as THREE from 'three';
import { Reflector } from '../vendor/Reflector.js';
import { DAY } from './night.js';
import { closestOnSeg, inside } from './geo.js';

const REACH = 420; // m: além disso a água usa só a cor do céu, sem redesenhar a cena

/** Camada do que não precisa aparecer no reflexo (janelas, flores): a câmera do jogo a enxerga, a do espelho não. */
export const NO_MIRROR = 1;

/** Lâmina d'água com refração (o fundo, visto torto pelas ondas) e reflexo planar: a cena é desenhada de novo, espelhada, só quando o lago está à vista. */
export function createWater(polygon, y, sky, ground) {
  const shape = new THREE.Shape(polygon.map(([x, z]) => new THREE.Vector2(x, -z)));
  const water = new Reflector(new THREE.ShapeGeometry(shape), {
    textureWidth: 768, textureHeight: 432, clipBias: .002, multisample: 0, // as ondas escondem a resolução baixa
    shader: {
      name: 'Agua',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uMirror: { value: 0 },
        uSun: { value: sky.sun }, uSky: { value: new THREE.Color() }, uFog: { value: new THREE.Vector2() }, uDay: { value: 1 }, uGround: { value: null }, uRect: { value: null }, uGrid: { value: null } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vUvP; varying vec3 vW;
        void main() { vUvP = textureMatrix * vec4(position, 1.); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 color, uSun, uSky; uniform sampler2D tDiffuse; uniform float uTime, uMirror, uDay; uniform vec2 uFog; varying vec4 vUvP; varying vec3 vW;
        // soma de ondas em direções diferentes; devolve a inclinação da superfície
        vec2 waves(vec2 p) {
          vec2 g = vec2(0.); float a = .5, f = .55;
          for (int i = 0; i < 6; i++) { float t = float(i) * 2.4 + .7; vec2 d = vec2(cos(t), sin(t)); g += d * cos(dot(d, p) * f + uTime * (.7 + f * .35) + float(i) * 1.7) * a; f *= 1.75; a *= .72; }
          return g;
        }
        uniform sampler2D uGround; uniform vec4 uRect; uniform vec2 uGrid;
        float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
        float bed(vec2 p) { return texture2D(uGround, ((p - uRect.xy) * uRect.zw * (uGrid - 1.) + .5) / uGrid).r; } // mesmo relevo do terreno
        // fundo: areia, pedras e limo, com a luz que as ondas concentram; a água absorve primeiro o vermelho
        // ponytail: o fundo é desenhado aqui, a partir do relevo; um objeto posto dentro do lago não apareceria
        vec3 below(vec3 N, vec3 V, float dist) {
          vec3 r = refract(-V, N, .75); float t = 0.; for (int i = 0; i < 5; i++) t = clamp((vW.y - bed(vW.xz + r.xz * t)) / max(-r.y, .2), 0., 7.);
          vec2 p = vW.xz + r.xz * t; float near = 1. - smoothstep(25., 90., dist), stones = n2(p * 2.6) * .6 + n2(p * 6.1 + 3.) * .4;
          vec3 c = mix(vec3(.50, .40, .24), vec3(.17, .25, .10), smoothstep(.45, .7, n2(p * .22) * .7 + n2(p * .9) * .3));
          c = mix(c, vec3(.34, .33, .30) * (.55 + .9 * n2(p * 3.7 + 11.)), smoothstep(.56, .7, stones) * near); c *= .85 + .3 * mix(.5, n2(p * 17.), near);
          vec2 k = p + .22 * vec2(n2(p * 3. + uTime * .5), n2(p * 3. - uTime * .4 + 5.)); float a = n2(k * 3.4 + vec2(uTime * .6, uTime * .3)), b = n2(k * 4.3 - vec2(uTime * .4, uTime * .5) + 7.); c *= .9 + .6 * pow(1. - abs(a - b), 6.) * near;
          vec3 pass = exp(-(t + max(0., vW.y - bed(p)) * .5) * vec3(.62, .24, .2)); return c * pass + color * .8 * (1. - pass);
        }
        void main() {
          vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
          float calm = 1. / (1. + dist * .02);                       // ondas somem ao longe, senão cintilam
          vec2 g = waves(vW.xz) * calm; vec3 N = normalize(vec3(-g.x * .06, 1., -g.y * .06));
          vec2 uv = vUvP.xy / vUvP.w + N.xz * vec2(.22, .4);
          vec3 mirror = mix(uSky, texture2D(tDiffuse, clamp(uv, .002, .998)).rgb, uMirror);
          float fresnel = .03 + .97 * pow(1. - max(dot(N, V), 0.), 4.);  // de cima vê-se o fundo; rasante, o reflexo
          vec3 c = mix(below(N, V, dist) * uDay * uDay, mirror, fresnel);
          c += vec3(1., .93, .78) * pow(max(dot(reflect(-V, N), uSun), 0.), 420.) * 1.6 * mix(.35, 1., uDay);
          gl_FragColor = vec4(mix(c, uSky, smoothstep(uFog.x, uFog.y, dist)), 1.);
          #include <colorspace_fragment>
        }`,
    },
    color: '#2f93b5',
  });
  water.rotation.x = -Math.PI / 2; water.position.y = y;
  Object.assign(water.material.uniforms, { uDay: DAY, uSun: { value: sky.sun }, uGround: ground.uGround, uRect: ground.uRect, uGrid: ground.uGrid }); // o Reflector copia os valores; estes mudam depois e precisam ser os mesmos objetos
  const u = water.material.uniforms, mirror = water.onBeforeRender;
  const distance = p => inside(p.x, p.z, polygon) ? 0 : Math.min(...polygon.map((a, i) => closestOnSeg(p.x, p.z, a, polygon[(i + 1) % polygon.length]).d));
  // recorta o contorno do lago pelos lados do quadro: se não sobra nada, a água não aparece e o espelho é dispensado
  const m = new THREE.Matrix4(), ring = polygon.map(() => new THREE.Vector4()), sides = [p => p.w + p.x, p => p.w - p.x, p => p.w + p.y, p => p.w - p.y, p => p.w - .1];
  const onScreen = camera => {
    m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); let poly = polygon.map(([x, z], i) => ring[i].set(x, y, z, 1).applyMatrix4(m));
    for (const f of sides) { const out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], da = f(a), db = f(b); if (da >= 0) out.push(a); if (da * db < 0) out.push(a.clone().lerp(b, da / (da - db))); }); if (!(poly = out).length) return false; }
    return true;
  };
  water.far = p => distance(p); // distância até a margem, em metros
  water.onBeforeRender = function (renderer, scene, camera) {
    u.uTime.value = performance.now() / 1000;
    u.uSky.value.copy(scene.fog.color); u.uFog.value.set(scene.fog.near, scene.fog.far);
    u.uMirror.value = camera.userData.plain ? 0 : 1 - THREE.MathUtils.smoothstep(distance(camera.position), REACH * .6, REACH);
    if (u.uMirror.value > 0 && onScreen(camera)) { water.getReflectionCamera(camera).layers.disable(NO_MIRROR); mirror.call(this, renderer, scene, camera); }
  };
  return water;
}
