import * as THREE from 'three';
import { Reflector } from '../vendor/Reflector.js';
import { NO_MIRROR } from './water.js';

// Rua molhada: umidade geral + poças, com reflexo planar da cidade. value: 0 seca, 1 depois da chuva
export const WET = { value: 1 };
export const RAIN = { value: 0 }; // pingos nas poças: 0..1
const clock = { value: 0 };
export const wetU = { uWet: WET, uRain: RAIN, uRainT: clock, tWet: { value: null }, uWetM: { value: new THREE.Matrix4() }, uWetCam: { value: new THREE.Vector3(Infinity, 0, 0) }, uWetO: { value: new THREE.Vector3() }, uWetN: { value: new THREE.Vector3(0, 1, 0) } };

/** Ruído de valor em 3D, de 0 a 1: usado pelos trechos abaixo e pelas manchas da cidade (world.js) e da Buarque (texturas.js). */
export const RUIDO = `float nHash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float nVal(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(mix(nHash(i), nHash(i + e.yxx), f.x), mix(nHash(i + e.xyx), nHash(i + e.yyx), f.x), f.y),
             mix(mix(nHash(i + e.xxy), nHash(i + e.yxy), f.x), mix(nHash(i + e.xyy), nHash(i + e.yyy), f.x), f.y), f.z);
}`;

/** Trechos do shader das ruas (ver `noisy`, em world.js). skip = id da superfície que não molha (grama do canteiro). */
export const wetGLSL = skip => ({
  head: `uniform float uWet, uRain, uRainT; uniform sampler2D tWet; uniform mat4 uWetM; uniform vec3 uWetCam, uWetO, uWetN; float wetPud = 0., wetDamp = 0.;
    vec2 ring(vec2 p, float k) { // um pingo por célula: anel que abre e some
      vec2 c = floor(p), f = fract(p) - .5; float t = uRainT * 1.3 + nHash(vec3(c, k)), n = floor(t); t -= n; if (nHash(vec3(c, n + k)) > uRain) return vec2(0.);
      f -= (vec2(nHash(vec3(c, n + 3.)), nHash(vec3(c, n + 7.))) - .5) * .5; float d = length(f), w = d - t * .42; return f / max(d, .01) * sin(w * 60.) * smoothstep(.07, 0., abs(w)) * (1. - t); }`,
  surface: `{
    vec3 N = normalize(vWN); vec2 g = vNoiseP.xz; wetDamp = vSurf == ${skip} ? 0. : uWet * (1. - .92 * smoothstep(.05, .22, texture2D(uLamps, (vNoiseP.xz - uRect.xy) * uRect.zw).b)); // embaixo de cobertura fica seco
    wetPud = wetDamp * smoothstep(.53, .63, nVal(vec3(g * .17, 3.)) * .68 + nVal(vec3(g * .6, 7.)) * .32) * smoothstep(.975, .996, N.y); // na ladeira a água escorre
    diffuseColor.rgb *= (1. - .32 * wetDamp) * (1. - .4 * wetPud);
    roughnessFactor = mix(mix(roughnessFactor, min(roughnessFactor, .5), wetDamp), .07, wetPud);
    normal = normalize(mix(normal, normalize((viewMatrix * vec4(N, 0.)).xyz), wetPud * .97));
    if (uRain > 0. && wetPud > .05) { float far_ = 1. - smoothstep(8., 26., distance(vNoiseP, cameraPosition)); if (far_ > 0.) { vec2 w = (ring(g * 3.1, 1.) + ring(g * 4.7 + 9., 5.)) * far_ * wetPud * .55; normal = normalize(normal + (viewMatrix * vec4(w.x, 0., w.y, 0.)).xyz); } }
  }`,
  mirror: `if (wetDamp > 0. && distance(cameraPosition, uWetCam) < .01) { // outras câmeras (lago, retrovisor) ficam só com o reflexo do céu
    vec3 V = normalize(cameraPosition - vNoiseP); vec4 q = uWetM * vec4(vNoiseP, 1.);
    vec3 bumps = normal - normalize((viewMatrix * vec4(normalize(vWN), 0.)).xyz);
    float f = .03 + .97 * pow(1. - max(dot(normalize(vWN), V), 0.), 4.), off = abs(dot(vNoiseP - uWetO, uWetN));
    vec3 seen = textureLod(tWet, clamp(q.xy / q.w + bumps.xy * .05, .002, .998), mix(3.5, .4, wetPud)).rgb;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, seen, f * mix(.4, .95, wetPud) * wetDamp * (1. - smoothstep(.3, 1.6, off)));
  }`,
});

/**
 * Espelho da rua: um plano que acompanha a inclinação do chão sob a moto.
 * ponytail: um plano só; onde a rua dobra mais de ~1 m em relação a ele o reflexo some e fica o do céu.
 */
export function createWet(roads, H) {
  const mirror = new Reflector(new THREE.PlaneGeometry(1, 1), { textureWidth: 640, textureHeight: 360, clipBias: .002, multisample: 0 });
  const map = mirror.getRenderTarget().texture; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; wetU.tWet.value = map;
  const n = wetU.uWetN.value, want = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), inv = new THREE.Matrix4(), E = 6;
  return {
    on: true, mirror,
    render(renderer, scene, camera, at, dt = 1) {
      clock.value = performance.now() / 1000 % 1000; wetU.uWetCam.value.set(Infinity, 0, 0); if (!this.on || WET.value <= 0) return;
      want.set(H(at.x - E, at.z) - H(at.x + E, at.z), 2 * E, H(at.x, at.z - E) - H(at.x, at.z + E)).normalize(); n.lerp(want, 1 - Math.exp(-8 * dt)).normalize();
      wetU.uWetO.value.copy(at); mirror.position.copy(at); mirror.quaternion.setFromUnitVectors(Z, n); mirror.updateMatrixWorld(); camera.updateMatrixWorld();
      if (want.copy(camera.position).sub(at).dot(n) < .1) return; // câmera abaixo do plano: não há o que refletir
      const eye = mirror.getReflectionCamera(camera); eye.userData.plain = true; eye.layers.enable(NO_MIRROR); // plain: o lago não redesenha o próprio espelho aqui
      const shown = roads.filter(r => r.visible); for (const r of shown) r.visible = false; // a rua lê esta textura: não pode ser desenhada nela
      mirror.onBeforeRender(renderer, scene, camera); for (const r of shown) r.visible = true;
      wetU.uWetM.value.copy(mirror.material.uniforms.textureMatrix.value).multiply(inv.copy(mirror.matrixWorld).invert()); wetU.uWetCam.value.copy(camera.position);
    },
  };
}
