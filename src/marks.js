import * as THREE from 'three';

const MAX = 900, HALF = .055; // trechos de borracha na rua (os mais antigos somem) e meia largura do pneu (m)

/** Marcas de pneu: uma faixa no chão por derrapagem. at(ponto) a cada quadro derrapando, stop() ao terminar. */
export function createMarks(scene) {
  const pos = new Float32Array(MAX * 12), idx = []; for (let i = 0; i < MAX; i++) { const k = i * 4; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', a); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#08080a', transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 })); mesh.frustumCulled = false; scene.add(mesh);
  let next = 0, last = null, edge = null;
  return {
    mesh, count: () => next,
    at(p) {
      if (last && last.distanceToSquared(p) < .01) return;
      if (last) { const dx = p.x - last.x, dz = p.z - last.z, l = Math.hypot(dx, dz) || 1, now = [p.x - dz / l * HALF, p.y, p.z + dx / l * HALF, p.x + dz / l * HALF, p.y, p.z - dx / l * HALF]; if (edge && l < 2) { pos.set([...edge, ...now], next % MAX * 12); next++; a.needsUpdate = true; } edge = now; }
      last = p.clone();
    },
    stop() { last = edge = null; },
  };
}
