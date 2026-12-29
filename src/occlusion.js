import * as THREE from 'three';

// Occlusion culling: pergunta à placa de vídeo se a caixa de cada pedaço da cidade aparece atrás do que já foi desenhado.
const CELL = 160, MARGIN = 6, JUMP = 5, RECHECK = 8; // m por bloco; folga da caixa, porque a resposta chega um ou dois quadros depois; salto de câmera que zera tudo (m); quadros entre testes do que está visível

/** Junta as malhas fixas de `scene` em grupos por bloco. begin() antes de desenhar; end() depois, já com a profundidade pronta em `depth`. */
export function createOcclusion(renderer, scene, sun, pavement) {
  const gl = renderer.getContext(), roads = new Set(pavement), byKey = new Map(), probes = new THREE.Scene(), size = new THREE.Vector2(), c = new THREE.Vector3(), box = new THREE.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || o.far) return; // o lago cuida de si
    const local = o.isInstancedMesh ? (o.boundingBox ?? (o.computeBoundingBox(), o.boundingBox)) : (o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox));
    box.copy(local).applyMatrix4(o.matrixWorld); if (box.isEmpty() || box.getSize(c).length() > 420) return; // relevo e morros: são eles que escondem
    box.getCenter(c); const k = [Math.floor(c.x / CELL), Math.floor(c.z / CELL), roads.has(o) ? 'rua' : o.isInstancedMesh ? 'planta' : 'predio'].join();
    if (!byKey.has(k)) byKey.set(k, { box: new THREE.Box3(), meshes: [], hidden: false, stale: false, query: null, waiting: false, turn: byKey.size });
    const g = byKey.get(k); g.box.union(box); g.meshes.push(o);
  });
  const groups = [...byKey.values()], cube = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  for (const g of groups) {
    g.box.expandByScalar(MARGIN); const m = g.probe = new THREE.Mesh(cube, mat); g.box.getCenter(m.position); g.box.getSize(m.scale); m.visible = false; probes.add(m);
    m.onBeforeRender = () => { g.query ??= gl.createQuery(); g.waiting = true; gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, g.query); };
    m.onAfterRender = () => gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
  }
  const view = new THREE.Frustum(), m4 = new THREE.Matrix4(), last = new THREE.Vector3(Infinity, 0, 0), off = []; let frame = 0, target;
  return {
    on: true, groups,
    begin(camera) {
      frame++; camera.updateMatrixWorld(); view.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const jumped = !(last.distanceTo(camera.position) < JUMP), shade = sun.shadow.getFrustum(); last.copy(camera.position);
      for (const g of groups) {
        if (g.waiting && gl.getQueryParameter(g.query, gl.QUERY_RESULT_AVAILABLE)) { g.hidden = !gl.getQueryParameter(g.query, gl.QUERY_RESULT) && !g.stale; g.stale = g.waiting = false; }
        // fora do quadro, com a câmera dentro ou depois de um salto: vale como visível até um teste novo dizer o contrário
        if (jumped || !this.on || !view.intersectsBox(g.box) || g.box.distanceToPoint(camera.position) < 1) { g.hidden = false; g.stale = g.waiting; g.probe.visible = false; continue; }
        g.probe.visible = !g.waiting && (g.hidden || (frame + g.turn) % RECHECK === 0);
        if (g.hidden && !shade.intersectsBox(g.box)) for (const m of g.meshes) if (m.visible) { m.visible = false; off.push(m); } // quem ainda faz sombra na área visível continua
      }
    },
    end(camera, depth) {
      for (const m of off) m.visible = true; off.length = 0; if (!groups.some(g => g.probe.visible)) return;
      // alvo à parte, só com a mesma profundidade: desenhar as caixas no alvo da cena estraga o anti-aliasing dela
      renderer.getDrawingBufferSize(size); target ??= new THREE.WebGLRenderTarget(size.x, size.y, { format: THREE.RedFormat, depthTexture: depth });
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      const auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(target); renderer.render(probes, camera); renderer.setRenderTarget(null); renderer.autoClear = auto;
    },
  };
}
