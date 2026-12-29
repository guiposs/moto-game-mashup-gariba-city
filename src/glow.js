import * as THREE from 'three';

// Mapas de emissão: o que se vê aceso atrás dos vidros. Desenhados por código e projetados na parede, em metros.
// Camada 0 = casas e apartamentos (4 x 4 cômodos de 2,8 x 3,1 m); camada 1 = lojas (8,4 m de vitrine, um andar).
export const GLOW = { value: 1 }; // brilho dos interiores e luminárias da cidade: 0 apaga, 1 é o fim de tarde, 2 ou mais para noite
const N = 512;

export function glowMaps(anisotropy) {
  let seed = 11; const r = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, pick = a => a[r() * a.length | 0];
  const data = new Uint8Array(N * N * 8);
  const layer = (l, draw) => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); draw(g); const p = g.getImageData(0, 0, N, N).data; for (let y = 0; y < N; y++) data.set(p.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), (l * N + y) * N * 4); }; // linha 0 = chão
  const lamp = (g, x, y, q, color) => { const k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, color); k.addColorStop(.25, color + 'aa'); k.addColorStop(1, color + '00'); g.fillStyle = k; g.fillRect(x - q, y - q, 2 * q, 2 * q); };
  layer(0, g => {
    const S = N / 4, m = S / 3.1; // pixels por metro na vertical
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      if (r() < .45) continue; // cômodo apagado
      const tv = r() < .2; g.save(); g.beginPath(); g.rect(i * S, j * S, S, S); g.clip(); g.translate(i * S, j * S + S); // origem no chão do cômodo
      const k = g.createLinearGradient(0, -S, 0, 0); k.addColorStop(0, tv ? '#2b4a73' : pick(['#a8692c', '#9c6a38', '#b07a3a'])); k.addColorStop(1, tv ? '#0c1524' : '#3a200f'); g.fillStyle = k; g.fillRect(0, -S, S, S);
      if (tv) lamp(g, S * .5, -1.3 * m, S * .5, '#8fc4ff'); else lamp(g, S * (.3 + r() * .4), -2.25 * m, S * .6, '#ffe0a0');
      g.fillStyle = tv ? '#0a1018' : '#4a2a14'; g.fillRect(S * r() * .6, -1.6 * m, S * .3, 1.6 * m); // móvel
      g.fillStyle = tv ? '#1c2f4a' : pick(['#c98a4a', '#b5653a', '#c9a262']); for (let x = 0; x < S; x += 5) if (x < S * .2 || x > S * .8) g.fillRect(x, -S, 3, S); // cortina
      g.restore();
    }
  });
  layer(1, g => {
    const m = N / 3.1, u = N / 8.4; const k = g.createLinearGradient(0, 0, 0, N); k.addColorStop(0, '#d8c79a'); k.addColorStop(.55, '#a88a58'); k.addColorStop(1, '#3d2c1a'); g.fillStyle = k; g.fillRect(0, 0, N, N);
    for (const h of [.55, 1, 1.45, 1.9]) { // prateleiras com produtos
      for (let x = 0; x < N;) { const w = 11 + r() * 20, t = (.14 + r() * .17) * m; g.fillStyle = pick(['#b0503a', '#c9963f', '#5f8a5c', '#5a7593', '#d9c9a0', '#d9c9a0', '#8a6040', '#6b4a2f']); if (r() < .88) g.fillRect(x, N - h * m - t, w - 1.5, t); x += w; }
      g.fillStyle = '#4a3420'; g.fillRect(0, N - h * m, N, 5);
    }
    for (const x of [0, 2.8, 5.6]) { g.fillStyle = '#2a1c10'; g.fillRect(x * u, N - 2.05 * m, 7, 2.05 * m); g.fillStyle = '#fff6dc'; g.fillRect((x + .4) * u, N - 2.36 * m, 2 * u, .07 * m); lamp(g, (x + 1.4) * u, N - 2.3 * m, 1.1 * u, '#fff0c8'); } // divisórias e lâmpadas
  });
  const t = new THREE.DataArrayTexture(data, N, N, 2); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true;
  return t;
}
