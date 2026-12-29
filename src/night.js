import * as THREE from 'three';

// Quanto a noite escurece o que não recebe luz da cena (água, fumaça, poeira): 1 = dia
export const DAY = { value: 1 };
// Poça de luz dos postes no chão e nas paredes: 0 = apagada (dia)
export const LAMPS = { value: 0 };

/** Estrelas num mapa equiretangular, sobre preto; a lua e o céu ficam em sky.js. */
export function stars() {
  const w = 4096, h = 2048; let seed = 5; const r = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { // seno inverso: mesma quantidade de estrelas em qualquer pedaço do céu
    const y = h * (.5 - Math.asin(r()) / Math.PI), s = r() ** 6; g.globalAlpha = (.25 + .75 * s) * Math.min(1, (h * .49 - y) / 180); if (g.globalAlpha <= 0 || y > h * .49) continue;
    g.fillStyle = r() < .2 ? '#ffe3c0' : '#dfe9ff'; g.beginPath(); g.ellipse(r() * w, y, (.45 + .75 * s) / Math.max(.2, Math.sin(y / h * Math.PI)), .45 + .75 * s, 0, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}

/**
 * Farol baixo: corte na horizontal, miolo forte e laterais abertas, desenhados num mapa que o SpotLight projeta.
 * ponytail: sem sombra (o filtro de src/shadows.js é feito para o sol), então o facho atravessa carros e muros até o alcance dele.
 */
export function headlight() {
  const N = 128, d = new Uint16Array(N * N * 4), S = THREE.MathUtils.smoothstep;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + .5) / N * 2 - 1, y = (j + .5) / N * 2 - 1; // y > 0: acima do farol
    const low = S(-y, -.01 - .02 * S(x, -.1, .4), .03), spot = Math.exp(-(x * x * 7 + (y + .03) ** 2 * 160)), wide = Math.exp(-(x * x * 3.2 + y * y * 5)), v = low * (.3 * wide + .9 * spot) + .012 * wide;
    d.set([v, v * .93, v * .78, 1].map(q => THREE.DataUtils.toHalfFloat(q)), (j * N + i) * 4);
  }
  const map = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  const light = new THREE.SpotLight('#ffffff', 0, 95, .72, .35, .5); light.map = map;
  return light;
}

// O farol é a única SpotLight do jogo. De 0,9 m de altura ele rasparia o asfalto e só as paredes clareariam: aqui o chão recebe quase tanto quanto elas.
const at = 'directLight.color = inSpotLightMap ?', src = THREE.ShaderChunk.lights_fragment_begin;
if (!src.includes(at)) throw new Error('shader de SpotLight do Three.js mudou; revise src/night.js');
THREE.ShaderChunk.lights_fragment_begin = src.replace(at, 'directLight.color /= .1 + max( 0., dot( geometryNormal, directLight.direction ) );\n\t\t\t' + at);
