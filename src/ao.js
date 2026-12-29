import * as THREE from 'three';

const RES = .5; // metros por pixel

// Desfoque de caixa separável, 2 passadas (~ triangular), com soma corrente
function blur(src, w, h, r) {
  let a = src, b = new Float32Array(w * h);
  const line = (from, to, start, step, n) => {
    let sum = 0; const k = 1 / (2 * r + 1), at = i => i < 0 || i >= n ? 0 : from[start + i * step];
    for (let i = -r; i <= r; i++) sum += at(i);
    for (let i = 0; i < n; i++) { to[start + i * step] = sum * k; sum += at(i + r + 1) - at(i - r); }
  };
  for (let p = 0; p < 2; p++) {
    for (let y = 0; y < h; y++) line(a, b, y * w, 1, w);
    if (a === src) a = new Float32Array(w * h);
    for (let x = 0; x < w; x++) line(b, a, x, w, h);
  }
  return a;
}

/**
 * Vista de cima, 1 pixel por metro. Vermelho: luz dos postes, soma das poças de cada lâmpada [x, z].
 * Azul: abrigo da chuva, altura do teto sobre o chão ÷ 16 m; roofs = [{ p: contorno, h }].
 */
export function bakeLamps(map, heads, roofs) {
  const w = (map.nx - 1) * map.cell, h = (map.nz - 1) * map.cell, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
  for (const [X, Z] of heads) { const x = X - map.x0, z = Z - map.z0, k = g.createRadialGradient(x, z, 0, x, z, 19); for (const [t, a] of [[0, .85], [.2, .7], [.45, .32], [.7, .1], [1, 0]]) k.addColorStop(t, `rgba(255,0,0,${a})`); g.fillStyle = k; g.fillRect(x - 19, z - 19, 38, 38); }
  for (const { p, h } of roofs) { g.fillStyle = `rgb(0,0,${Math.round(Math.min(h, 15.9) * 16)})`; g.beginPath(); p.forEach(q => g.lineTo(q[0] - map.x0, q[1] - map.z0)); g.closePath(); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}

/**
 * Oclusão da cidade vista de cima: R = contato (perto), G = entorno (longe).
 * Prédios ocupam tudo; copas e coberturas, só uma parte. Também devolve a altura do chão.
 */
export function bakeOcclusion(map, solids, covers, trees) {
  const W = (map.nx - 1) * map.cell, D = (map.nz - 1) * map.cell, w = Math.ceil(W / RES), h = Math.ceil(D / RES);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillRect(0, 0, w, h); g.setTransform(1 / RES, 0, 0, 1 / RES, -map.x0 / RES, -map.z0 / RES);
  const poly = p => { g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); }, disc = (x, z, r) => { g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); };
  g.fillStyle = '#6e6e6e'; for (const t of trees) disc(t.x, t.z, (t.t ? 2.2 : 1.7) * t.s);
  g.fillStyle = '#a0a0a0'; covers.forEach(poly);
  g.fillStyle = '#fff'; for (const t of trees) disc(t.x, t.z, .5 * t.s); solids.forEach(poly);
  const px = g.getImageData(0, 0, w, h).data, occ = new Float32Array(w * h);
  for (let i = 0; i < occ.length; i++) occ[i] = px[i * 4];
  const near = blur(occ, w, h, 1), far = blur(occ, w, h, 9), out = new Uint8Array(w * h * 2);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; out[i * 2] = near[i]; out[i * 2 + 1] = far[i]; } // borda zerada: fora do mapa não há oclusão
  const tex = (d, x, y, f, t) => { const q = new THREE.DataTexture(d, x, y, f, t); q.minFilter = q.magFilter = THREE.LinearFilter; q.unpackAlignment = 1; q.needsUpdate = true; return q; };
  return {
    occ: tex(out, w, h, THREE.RGFormat, THREE.UnsignedByteType),
    ground: tex(Uint16Array.from(map.h, THREE.DataUtils.toHalfFloat), map.nx, map.nz, THREE.RedFormat, THREE.HalfFloatType),
    rect: new THREE.Vector4(map.x0, map.z0, 1 / W, 1 / D), grid: new THREE.Vector2(map.nx, map.nz),
  };
}
