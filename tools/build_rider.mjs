// node tools/build_rider.mjs <pasta>  ->  assets/piloto.glb
// Converte o Male_Adult_12.fbx do Microsoft Rocketbox (MIT, github.com/microsoft/Microsoft-Rocketbox) no esqueleto que src/rider.js espera.
// A pasta precisa de fbx/12.fbx e, em ex/, dos exemplos r188 do Three.js: loaders/{FBX,TGA}Loader.js, curves/NURBS{Curve,Utils}.js, libs/fflate.module.js, exporters/GLTFExporter.js.
// Texturas: ffmpeg -i m007_body_color.tga -vf scale=1024:-1 -q:v 3 assets/piloto_corpo.jpg (idem body_normal -> piloto_normal, head_color a 512 -> piloto_cabeca)
import { register } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const three = new URL('../vendor/three.module.js', import.meta.url).href, dir = resolve(process.argv[2]), at = f => pathToFileURL(`${dir}/${f}`).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, next) => s === 'three' ? { url: '${three}', shortCircuit: true } : next(s, c);`));
globalThis.window = globalThis; globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) }; // o FBX aponta texturas que não usamos aqui
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } };
const T = await import('three'), { FBXLoader } = await import(at('ex/loaders/FBXLoader.js')), { GLTFExporter } = await import(at('ex/exporters/GLTFExporter.js')), { mergeVertices } = await import('../vendor/BufferGeometryUtils.js');
const SCALE = .0105; // cm -> m, 5% maior: 1,89 m, para os pés alcançarem o chão montado
const CURL = [55, 75, 45], V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

const file = readFileSync(`${dir}/fbx/12.fbx`), fbx = new FBXLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '');
fbx.updateMatrixWorld(true); let src; fbx.traverse(o => { if (o.isSkinnedMesh) src = o; });
const B = n => fbx.getObjectByName('Bip01_' + n), P = n => B(n).getWorldPosition(V());

// fecha os dedos em volta da manopla, já na malha: a mão nunca solta o guidão
const palm = {};
for (const S of ['L', 'R']) {
  const d = P(S + '_Finger2').sub(P(S + '_Hand')).normalize(), row = P(S + '_Finger4').sub(P(S + '_Finger1')).normalize();
  let p = d.clone().cross(row).normalize(); if (p.x * (S === 'L' ? 1 : -1) > 0) p.negate(); palm[S] = { d, row, p }; // a palma olha para o corpo
  const axis = d.clone().cross(p).normalize(), turn = (n, k, a) => { const b = B(n), q = new T.Quaternion().setFromAxisAngle(k, a * Math.PI / 180), w = b.getWorldQuaternion(new T.Quaternion()); b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q.multiply(w))); b.updateMatrixWorld(true); };
  for (const f of [1, 2, 3, 4]) CURL.forEach((a, j) => turn(`${S}_Finger${f}${j || ''}`, axis, a));
  [5, 15, 20].forEach((a, j) => turn(`${S}_Finger0${j || ''}`, axis, a)); // polegar por baixo
}
fbx.updateMatrixWorld(true); src.skeleton.update();

// esqueleto novo. Convenção: membro aponta para -y do osso, +x é o eixo da dobra; tronco, cabeça e pés sem rotação
const rest = {}, parent = {}, frame = (x, y) => { y = y.clone().normalize(); x = x.clone().addScaledVector(y, -x.dot(y)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y))); };
const bone = (n, up, from, q = new T.Quaternion()) => { rest[n] = { p: P(from).multiplyScalar(SCALE), q }; parent[n] = up; };
bone('hips', null, 'Pelvis'); bone('spine', 'hips', 'Spine'); bone('waist', 'spine', 'Spine1'); bone('chest', 'waist', 'Spine2'); bone('neck', 'chest', 'Neck'); bone('head', 'neck', 'Head');
for (const [S, s] of [['L', 1], ['R', -1]]) {
  const up = (a, b) => P(`${S}_${a}`).sub(P(`${S}_${b}`)).normalize(), a = up('UpperArm', 'Forearm'), f = up('Forearm', 'Hand'), bend = f.clone().cross(a); // = -(d1 x d2)
  if (bend.x < 0) bend.negate();
  bone('clav' + S, 'chest', S + '_Clavicle'); bone('arm' + S, 'clav' + S, S + '_UpperArm', frame(bend, a)); bone('fore' + S, 'arm' + S, S + '_Forearm', frame(bend, f));
  bone('hand' + S, 'fore' + S, S + '_Hand', frame(palm[S].row.clone().multiplyScalar(s), palm[S].d.clone().negate()));
  bone('thigh' + S, 'hips', S + '_Thigh', frame(V(1), up('Thigh', 'Calf'))); bone('shin' + S, 'thigh' + S, S + '_Calf', frame(V(1), up('Calf', 'Foot')));
  const toe = up('Toe0', 'Foot').setY(0).normalize(); bone('foot' + S, 'shin' + S, S + '_Foot', new T.Quaternion().setFromUnitVectors(V(0, 0, 1), toe));
}
const names = Object.keys(rest), bones = Object.fromEntries(names.map(n => [n, Object.assign(new T.Bone(), { name: n })]));
for (const n of names) { const b = bones[n], r = rest[n], u = rest[parent[n]]; b.position.copy(r.p); b.quaternion.copy(r.q); if (u) { const i = u.q.clone().invert(); b.position.sub(u.p).applyQuaternion(i); b.quaternion.premultiply(i); bones[parent[n]].add(b); } }

// cada osso original cai no mais próximo da lista nova
const MAP = { Pelvis: 'hips', Spine: 'spine', Spine1: 'waist', Spine2: 'chest', Neck: 'neck', Head: 'head', Clavicle: 'clav', UpperArm: 'arm', Forearm: 'fore', Hand: 'hand', Thigh: 'thigh', Calf: 'shin', Foot: 'foot' };
const target = b => { for (let q = b; q; q = q.parent) { const [, S, n] = q.name.match(/^Bip01_(?:([LR])_)?(\w+)$/) ?? []; if (MAP[n]) return names.indexOf(MAP[n] + (S ?? '')); } return 0; }, to = src.skeleton.bones.map(target);

const g = src.geometry, n = g.attributes.position.count, A = g.attributes, pos = [], idx = [], wts = [], p = V(), main = [];
for (let i = 0; i < n; i++) {
  src.getVertexPosition(i, p).applyMatrix4(src.matrixWorld).multiplyScalar(SCALE); pos.push(p.x, p.y, p.z);
  const w = {}; for (let k = 0; k < 4; k++) { const v = A.skinWeight.getComponent(i, k); if (v) { const t = to[A.skinIndex.getComponent(i, k)]; w[t] = (w[t] ?? 0) + v; } }
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, q) => a + q[1], 0); main.push(names[top[0][0]]);
  for (let k = 0; k < 4; k++) { idx.push(+(top[k]?.[0] ?? 0)); wts.push((top[k]?.[1] ?? 0) / sum); }
}
// normais: suaves por posição, senão as costuras da textura viram vincos
const nor = new Float32Array(n * 3), sum = new Map(), key = i => pos.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 2e4)).join();
for (let i = 0; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map(k => V(...pos.slice((i + k) * 3, (i + k) * 3 + 3))), f = b.sub(a).cross(c.sub(a)); for (let k = 0; k < 3; k++) { const q = key(i + k); sum.set(q, (sum.get(q) ?? V()).add(f)); } }
for (let i = 0; i < n; i++) sum.get(key(i)).clone().normalize().toArray(nor, i * 3);

// materiais: roupa e cabeça com textura; luvas e botas escolhidas pela região da textura
const cut = { roupa: [], pele: [], luva: [], bota: [] };
for (const { start, count, materialIndex } of g.groups) for (let i = start; i < start + count; i += 3) {
  const u = (A.uv.getX(i) + A.uv.getX(i + 1) + A.uv.getX(i + 2)) / 3, v = 1 - (A.uv.getY(i) + A.uv.getY(i + 1) + A.uv.getY(i + 2)) / 3, side = Math.min(u, 1 - u), foot = [0, 1, 2].every(k => /foot/.test(main[i + k]));
  cut[materialIndex ? 'pele' : side < .24 && v > .825 ? 'luva' : foot && !(side < .3 && v < .42) ? 'bota' : 'roupa'].push(i, i + 1, i + 2);
}
const scene = new T.Scene(), root = new T.Group(); root.name = 'Piloto'; scene.add(root); root.add(bones.hips); scene.updateMatrixWorld(true);
const skeleton = new T.Skeleton(names.map(q => bones[q])), pick = (a, size, list, C = Float32Array) => { const o = new C(list.length * size); list.forEach((i, j) => { for (let k = 0; k < size; k++) o[j * size + k] = a[i * size + k]; }); return new T.BufferAttribute(o, size); };
for (const [name, list] of Object.entries(cut)) {
  let q = new T.BufferGeometry(); q.setAttribute('position', pick(pos, 3, list)); q.setAttribute('normal', pick(nor, 3, list)); if (name !== 'luva') q.setAttribute('uv', pick(A.uv.array, 2, list)); q.setAttribute('skinIndex', pick(idx, 4, list, Uint16Array)); q.setAttribute('skinWeight', pick(wts, 4, list)); q = mergeVertices(q, 1e-5);
  const m = new T.SkinnedMesh(q, new T.MeshStandardMaterial({ name })); m.name = name; root.add(m); m.bind(skeleton, new T.Matrix4()); console.log(name, list.length / 3, 'triângulos');
}
const out = await new GLTFExporter().parseAsync(scene, { binary: true }); writeFileSync(new URL('../assets/piloto.glb', import.meta.url), Buffer.from(out)); console.log('piloto.glb', (out.byteLength / 1024).toFixed(0), 'kB');
for (const q of names) console.log(q, rest[q].p.toArray().map(v => v.toFixed(3)).join(' '), 'comprimento', bones[q].position.length().toFixed(3));
