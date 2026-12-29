import * as THREE from 'three';
import { NO_MIRROR } from './water.js';
import { detach } from './dash.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), WIDTH = 640, HEIGHT = 320;
const VIEW = 38, ZOOM = .23, ASIDE = .17; // abertura vertical da câmera de trás (graus); quanto dela cabe do centro à borda de um espelho; quanto cada espelho olha para o próprio lado

/**
 * Retrovisores: uma câmera só, virada para trás, serve aos dois; cada vidro mostra o seu pedaço, invertido como num espelho.
 * ponytail: a imagem não muda com a posição da cabeça nem com o giro do guidão, e o braço do piloto não aparece nela.
 */
export function createMirrors(body, steer, glass) {
  const target = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples: 4 });
  const camera = new THREE.PerspectiveCamera(VIEW, WIDTH / HEIGHT, .3, 1200); camera.position.set(0, 1.3, -1.05); camera.rotation.x = -.05; camera.layers.enable(NO_MIRROR); camera.userData.plain = true; body.add(camera); // sem giro a câmera já olha para -z, a traseira da moto
  const image = new THREE.MeshBasicMaterial({ map: target.texture, color: '#d9dee2', fog: false }), dark = glass.material;
  const panes = [1, -1].map(s => { // s = 1: lado esquerdo do piloto (+x)
    const g = detach(glass, V(s > 0 ? .2 : -.37, .37, .05), V(s > 0 ? .37 : -.2, .51, .19)), p = g.attributes.position, uv = new Float32Array(p.count * 2), used = [...new Set(g.index.array)], box = new THREE.Box3(), q = V(0, 0, 0);
    for (const i of used) box.expandByPoint(q.fromBufferAttribute(p, i)); const c = box.getCenter(V(0, 0, 0)), size = box.getSize(V(0, 0, 0));
    let tilt = 0; for (const i of used) tilt += (p.getY(i) - c.y) * (p.getZ(i) - c.z); const up = V(0, size.y, Math.sign(tilt) * size.z).normalize(), r = Math.max(size.x, Math.hypot(size.y, size.z)) / 2;
    for (const i of used) { q.fromBufferAttribute(p, i).sub(c); uv[i * 2] = .5 + s * ASIDE + q.x / r * ZOOM * HEIGHT / WIDTH; uv[i * 2 + 1] = .5 + q.dot(up) / r * ZOOM; } // a esquerda do piloto fica à direita da câmera de trás: +x cresce com u
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, dark); m.castShadow = true; steer.add(m); return m;
  });
  let turn = 0;
  return {
    camera, target, panes,
    /** Depois do quadro principal, com a sombra já pronta. on: só vale a pena na câmera do piloto; fora dela o vidro volta a ser escuro. */
    render(renderer, scene, on) {
      for (const m of panes) m.material = on ? image : dark;
      if (!on) { turn = 0; return; } if (turn++ % 2) return; // quadro sim, quadro não
      const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; for (const m of panes) m.visible = false;
      renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null);
      for (const m of panes) m.visible = true; renderer.shadowMap.autoUpdate = auto;
    },
  };
}
