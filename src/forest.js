import * as THREE from 'three';

// Árvores em três níveis: modelo completo, modelo simples e, ao longe, só uma imagem virada para a câmera (billboard).
export const NEAR = 45, FAR = 130; // m: até onde vai o completo e o simples. FAR cobre a área com sombra de main.js: a imagem não faz sombra
const VIEWS = 8, CELL = 128, FIT = .94, BLOCK = 160, STEP = 3, SLACK = 5; // ângulos fotografados, pixels por foto, margem entre fotos; bloco (m); a cada quantos metros refaz a escolha, e folga para não ficar trocando

/** Nível de uma árvore a `d` metros, dado o nível em que ela está. Só troca depois de passar SLACK do limite. */
export const pickLevel = (d, now = -1) => {
  const n = d < NEAR ? 0 : d < FAR ? 1 : 2; if (now < 0 || n === now) return n;
  const edge = Math.max(n, now) === 2 ? FAR : NEAR; return Math.abs(d - edge) < SLACK ? now : n;
};

// ponytail: fotos só na altura do horizonte; vista bem do alto, a copa da araucária fica mais escura que a do modelo
/** Fotografa cada modelo em VIEWS ângulos: uma textura com cor e contorno, outra com as normais (a luz é a do jogo, não a da foto). */
function photograph(renderer, models, boxes) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, VIEWS, models.length, 0, -10, 10), made = [], paint = { value: 0 };
  for (let v = 0; v < VIEWS; v++) {
    const turn = new THREE.Matrix4().makeRotationY(-v / VIEWS * 2 * Math.PI);
    const mat = new THREE.ShaderMaterial({ uniforms: { uTurn: { value: new THREE.Matrix3().setFromMatrix4(turn) }, uNormal: paint }, vertexShader: 'attribute vec3 color; uniform mat3 uTurn; varying vec3 vC, vN; void main() { vC = color; vN = uTurn * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uNormal; varying vec3 vC, vN; void main() { gl_FragColor = vec4(uNormal > .5 ? normalize(vN) * .5 + .5 : vC, 1.); }' }); made.push(mat);
    models.forEach((geo, k) => {
      const b = boxes[k], m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.frustumCulled = false;
      m.matrix.makeTranslation(v + .5, k + .5, 0).multiply(new THREE.Matrix4().makeScale(FIT / (2 * b.x), FIT / b.z, .1)).multiply(new THREE.Matrix4().makeTranslation(0, -b.y - b.z / 2, 0)).multiply(turn); scene.add(m);
    });
  }
  const back = renderer.getRenderTarget(), color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(); renderer.setClearColor(0, 0);
  const shots = [0, 1].map(k => { // fundo zerado: a cor já sai multiplicada pelo contorno, e o shader desfaz; assim não sobra borda escura
    const t = new THREE.WebGLRenderTarget(VIEWS * CELL, models.length * CELL, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    paint.value = k; renderer.setRenderTarget(t); renderer.clear(); renderer.render(scene, cam); return t.texture;
  });
  renderer.setRenderTarget(back); renderer.setClearColor(color, alpha); for (const m of made) m.dispose();
  return shots;
}

/** Transforma o material de folha das árvores no das imagens; ruído, oclusão, névoa e luz continuam os mesmos. */
function billboard(mat, [tColor, tNormal], boxes) {
  const base = mat.onBeforeCompile; mat.alphaTest = .35; mat.alphaToCoverage = true; mat.customProgramCacheKey = () => 'billboard';
  mat.onBeforeCompile = sh => {
    base(sh); Object.assign(sh.uniforms, { tColor: { value: tColor }, tNormal: { value: tNormal }, uBox: { value: boxes } });
    const n = boxes.length;
    sh.vertexShader = sh.vertexShader.replace('void main() {', `attribute float kind; uniform vec3 uBox[${n}]; varying vec2 vCell; varying vec3 vFace;\nvoid main() {`)
      .replace('#include <begin_vertex>', `vec3 box = uBox[int(kind + .5)], to = cameraPosition - instanceMatrix[3].xyz;
        vec3 face = normalize(vec3(dot(to, instanceMatrix[0].xyz), 0., dot(to, instanceMatrix[2].xyz)) + vec3(1e-5)); // rumo da câmera, no espaço da árvore
        vec3 transformed = vec3(face.z, 0., -face.x) * position.x * 2. * box.x / ${FIT} + vec3(0., box.y + box.z * ((position.y - .5) / ${FIT} + .5), 0.);
        float view = mod(floor(atan(face.x, face.z) / 6.2831853 * ${VIEWS}. + .5), ${VIEWS}.);
        vCell = (vec2(view, kind) + position.xy + vec2(.5, 0.)) / vec2(${VIEWS}., ${n}.); vFace = mat3(instanceMatrix) * face;`);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform sampler2D tColor, tNormal; varying vec2 vCell; varying vec3 vFace; vec3 photoN;\n#define vWN photoN\n#define uPower 0. // relevo de folha num plano viraria listras\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec4 c = texture2D(tColor, vCell); vec3 f = normalize(vFace), q = texture2D(tNormal, vCell).rgb / max(c.a, .02) * 2. - 1.;
          diffuseColor = vec4(c.rgb / max(c.a, .02) * .89, c.a); /* .89: média das frestas que o relevo escureceria */ photoN = normalize(vec3(f.z, 0., -f.x) * q.x + vec3(0., q.y, 0.) + f * q.z + vec3(1e-5)); }`);
  };
  return mat;
}

/**
 * kinds: [{ full, simple }] por tipo de árvore; trees: [{ x, z, t, s, y? }], y = altura extra sobre o relevo; leaf(o): material das folhas.
 * Devolve update(olho), a chamar antes de desenhar.
 */
export function createForest({ scene, renderer, kinds, trees, H, leaf, random }) {
  const boxes = kinds.map(({ full }) => { full.computeBoundingBox(); const b = full.boundingBox, p = full.attributes.position; let w = 0; for (let i = 0; i < p.count; i++) w = Math.max(w, Math.hypot(p.getX(i), p.getZ(i))); return new THREE.Vector3(w, b.min.y, b.max.y - b.min.y); }); // meia largura, base, altura
  const solid = leaf(), flat = billboard(leaf({ vertexColors: false }), photograph(renderer, kinds.map(k => k.full), boxes), boxes);
  const card = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), o = new THREE.Object3D(), blocks = new Map();
  for (const q of trees) {
    o.position.set(q.x, H(q.x, q.z) + (q.y ?? 0) - .1, q.z); o.rotation.y = random() * 6.3; o.scale.setScalar(q.s); o.updateMatrix();
    const k = Math.floor(q.x / BLOCK) + ',' + Math.floor(q.z / BLOCK); if (!blocks.has(k)) blocks.set(k, []); blocks.get(k).push({ x: q.x, y: o.position.y, z: q.z, t: q.t, level: -1, m: o.matrix.clone() });
  }
  const list = [...blocks.values()].map(all => {
    const box = new THREE.Box3(), v = new THREE.Vector3(); for (const q of all) { const b = boxes[q.t], s = q.m.getMaxScaleOnAxis(); box.expandByPoint(v.set(q.x - b.x * s, q.y, q.z - b.x * s)); box.expandByPoint(v.set(q.x + b.x * s, q.y + (b.y + b.z) * s, q.z + b.x * s)); }
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const add = (geo, mat, n, shade) => { const m = new THREE.InstancedMesh(geo, mat, n); m.boundingSphere = sphere; m.boundingBox = box; m.castShadow = m.receiveShadow = shade; m.count = 0; m.visible = false; scene.add(m); return m; };
    const models = kinds.map((k, t) => { const n = all.filter(q => q.t === t).length; if (!n) return []; const full = add(k.full, solid, n, true); return [full, k.simple === k.full ? full : add(k.simple, solid, n, true)]; });
    const g = card.clone(); g.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(all.length), 1));
    return { all, models, cards: add(g, flat, all.length, false) };
  });
  const last = new THREE.Vector3(Infinity, 0, 0);
  return {
    list,
    update(eye) {
      if (last.distanceTo(eye) < STEP) return; last.copy(eye);
      for (const b of list) {
        let changed = false; for (const q of b.all) { const n = pickLevel(Math.hypot(q.x - eye.x, q.y - eye.y, q.z - eye.z), q.level); if (n !== q.level) { q.level = n; changed = true; } }
        if (!changed) continue;
        const used = new Set([...b.models.flat(), b.cards]); for (const m of used) m.count = 0;
        for (const q of b.all) { const m = q.level === 2 ? b.cards : b.models[q.t][q.level]; if (m === b.cards) m.geometry.attributes.kind.array[m.count] = q.t; m.setMatrixAt(m.count++, q.m); }
        for (const m of used) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } b.cards.geometry.attributes.kind.needsUpdate = true;
      }
    },
  };
}
