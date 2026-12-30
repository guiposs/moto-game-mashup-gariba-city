import * as T from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { criarLojas } from './lojas.js';
import { LUGARES } from './lugares.js';
import { criarPisos, mat } from './texturas.js';
import { CALCADA, FIM, HALF, PEDRA } from './rua.js';
import { ROAD, TOP } from './sidewalk.js';

// Rua Buarque de Macedo do Gariba City, montada no mapa daqui (vem de js/cidade.js). O plano (quem fica onde) está em centro.js, a lista de fachadas em fachadas.js,
// as peças em lojas.js, os prédios modelados a partir de foto em lugares.js e os materiais em texturas.js. Aqui: paredes, telhados, sacadas, piso com buracos, praça do Pacômio, escola e mobiliário.
const PX = 44, VIDRO = '#445662'; // pixels por metro da parede pintada; vidro das janelas laterais
const PERTO = .9, LONGE = 130, BLOCO = 90; // m: peça menor que isto some a partir desta distância; lado do bloco em que as malhas são unidas
const FUROS = { // buracos: [s, t] ao longo da rua
  pedra: [[108, 1.6], [124, -.8], [139, 2], [157, 1.2], [172, -1], [189, 2.2], [206, .4], [226, 1.4], [252, -1.6], [274, -.6], [293, -2], [325, 1.4], [351, -1.2], [372, .8], [392, -1.8]],
  calcada: [[30, -6.2], [58, 6.4], [126, 6.8], [160, -6.6], [203, 6.4], [222, -6.4], [270, 6.6], [297, -6.4], [352, 6.6]],
};
const CAL = { '-1': [[-54, 238.6], [252.5, 261], [280.5, FIM - 6]], 1: [[-54, 67], [95.5, 215], [232.5, 312.5], [327, FIM]] }; // trechos de calçada, entre esquinas: só ali vai mobiliário
const canto = (s, l) => CAL[l].some(([a, b]) => s > a + 1.5 && s < b - 1.5);

/** Cor do meio-fio em q = [x, z], conforme o trecho. */
export function guia({ C, pacomio }, q) {
  if (pacomio.slice(0, -2).some(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 2.2)) return '#d9a92e'; const s = C.at(q), t = C.side(q);
  if (t > 0 && s > FIM + 6 && s < 446) return '#2f5f9e'; return s > FIM ? '#dcb43a' : t < 0 && s > 112 && s < 240 || t > 0 && s > 235 && s < 308 ? '#2f5f9e' : '#a8a49b';
}

/** k: ferramentas de world.js { B, scene, H, solids, heads, trees, pavement, details, espelho }. heads recebe [x, z, y, tipo]. */
export function buildBuarque(k, centro) {
  const { B, scene, H, solids, heads, trees, pavement, details, espelho } = k, { C } = centro, V = T.Vector3;
  let sem = 7; const R = () => (sem = sem * 16807 % 2147483647) / 2147483647;

  // ---------- peças unidas por material ----------
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  const tom = (h, f) => { const c = new T.Color(h).multiplyScalar(f); c.r = Math.min(1, c.r); c.g = Math.min(1, c.g); c.b = Math.min(1, c.b); return '#' + c.getHexString(); };
  // cor lisa: nada de um material para cada uma. Cor, aspereza e metal vão no vértice, e a rua toda usa dois materiais
  const liso = mat({ vertexColors: true, shadowSide: T.DoubleSide }, { liso: true, parede: .7 }), dupla = mat({ vertexColors: true, side: T.DoubleSide }, { liso: true, parede: .7 }), cores = new Map();
  const cor = (c, o = {}) => { const id = c + JSON.stringify(o); if (!cores.has(id)) cores.set(id, { liso: o.side ? dupla : liso, c: new T.Color(c), a: o.roughness ?? .85, m: o.metalness ?? 0 }); return cores.get(id); };
  // desenhos planos (paredes, letreiros, placas): muitos numa folha só de textura, para a rua não pedir um material por placa
  const FOLHA = 2048, folhas = new Map();
  /** Plano de w x h m com o desenho des(g, W, H, noite), a `res` pixels por metro: [geometria, material], com refaz() para desenhar de novo. luz: brilho à noite; rug: aspereza; parede: recebe reboco; põe(plano): vira e leva ao lugar. */
  function pintura(w, h, res, des, { luz = 0, rug = .6, parede = 0 }, poe) {
    const id = [luz && 1, rug, parede].join(), W = Math.min(FOLHA - 8, Math.ceil(w * res)), Q = Math.min(FOLHA - 8, Math.ceil(h * res)), G = 4; let f = folhas.get(id);
    if (f && f.x + W + G > FOLHA) { f.x = G; f.y += f.alto + G * 2; f.alto = 0; } if (!f || f.y + Q + G > FOLHA) { const map = tex(cv(FOLHA, FOLHA)), on = luz && tex(cv(FOLHA, FOLHA)); f = { x: G, y: G, alto: 0, map, on, m: mat({ map, roughness: rug, alphaTest: parede ? 0 : .35, ...(luz && { emissive: 0xffffff, emissiveMap: on }) }, { semSombra: true, ...(parede && { parede }), ...(luz && { k: 4.6 }) }) }; folhas.set(id, f); }
    const { x, y, map, on, m } = f, risca = () => [[map, false], [on, true]].forEach(([t, n]) => { if (!t) return; const g = t.image.getContext('2d'); g.save(); g.beginPath(); g.rect(x - G, y - G, W + G * 2, Q + G * 2); g.clip(); if (n) { g.fillStyle = '#000'; g.fillRect(x - G, y - G, W + G * 2, Q + G * 2); g.filter = luz < 4.6 ? `brightness(${luz / 4.6})` : 'none'; } g.translate(x, y); des(g, W, Q, n); g.restore(); t.needsUpdate = true; });
    risca(); f.x += W + G * 2; f.alto = Math.max(f.alto, Q); const p = new T.PlaneGeometry(w, h), u = p.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (x + u.getX(i) * W) / FOLHA, 1 - (y + (1 - u.getY(i)) * Q) / FOLHA); poe(p); return Object.assign([p, m], { refaz: risca });
  }
  const lotes = new Map();
  function por(g, m, mx) {
    if (g.index) g = g.toNonIndexed(); if (mx) g.applyMatrix4(mx);
    if (m.liso) { const n = g.attributes.position.count, q = new Float32Array(n * 3), rm = new Float32Array(n * 2); for (let i = 0; i < n; i++) { m.c.toArray(q, i * 3); rm[i * 2] = m.a; rm[i * 2 + 1] = m.m; } g.setAttribute('color', new T.BufferAttribute(q, 3)); g.setAttribute('aRM', new T.BufferAttribute(rm, 2)); g.deleteAttribute('uv'); m = m.liso; }
    g.computeBoundingBox(); const b = g.boundingBox, d = m.vertexColors ? b.min.distanceTo(b.max) : 9, lado = d < PERTO ? BLOCO / 2 : m.userData.semSombra ? BLOCO * 6 : BLOCO, id = [Math.floor((b.min.x + b.max.x) / 2 / lado), Math.floor((b.min.z + b.max.z) / 2 / lado), d < PERTO].join();
    if (!lotes.has(m)) lotes.set(m, new Map()); const l = lotes.get(m); l.has(id) ? l.get(id).push(g) : l.set(id, [g]);
  }
  const caixa = (m, mx, x, y, z, w, h, d, ry) => { const g = new T.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); por(g, m, mx); };
  const circ = (x, z, r) => solids.push(Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * Math.PI / 3) * r, z + Math.sin(i * Math.PI / 3) * r]));

  // ---------- telha ----------
  const mT = (() => {
    const c = cv(256, 256), g = c.getContext('2d'); g.fillStyle = '#6d3520'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = .72 + R() * .42, q = g.createLinearGradient(x * 32, 0, x * 32 + 32, 0); q.addColorStop(0, tom('#7a3d26', v)); q.addColorStop(.5, tom('#b56a48', v)); q.addColorStop(1, tom('#70361f', v)); g.fillStyle = q; g.fillRect(x * 32 + 1, y * 32, 30, 29); g.fillStyle = 'rgba(20,8,4,.4)'; g.fillRect(x * 32, y * 32 + 27, 32, 5); }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .14})`; g.fillRect(R() * 256, R() * 256, 1 + R() * 3, 1 + R() * 3); }
    const px = g.getImageData(0, 0, 256, 256).data, n = cv(256, 256), h = n.getContext('2d'), o = h.createImageData(256, 256), L = (x, y) => { const i = ((y & 255) * 256 + (x & 255)) * 4; return (px[i] + px[i + 1] + px[i + 2]) / 765; };
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const a = (L(x - 1, y) - L(x + 1, y)) * 2.2, b = (L(x, y + 1) - L(x, y - 1)) * 2.2, l = Math.hypot(a, b, 1); o.data.set([(a / l * .5 + .5) * 255, (b / l * .5 + .5) * 255, (.5 / l + .5) * 255, 255], (y * 256 + x) * 4); }
    h.putImageData(o, 0, 0); const t = new T.CanvasTexture(n); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return mat({ map: tex(c, 1), normalMap: t, side: T.DoubleSide });
  })();
  /** Telhado de quatro águas, de frontão ou de duas águas sobre W x D metros; devolve a altura da cumeeira. */
  function telhado(tipo, mx, W, y, D, m = mT, o = .55) {
    const h = Math.min(3.2, Math.min(W, D) * .24), a = -o, b = W + o, f = o, t = -D - o, tr = [], quad = (p, q, r, s) => tr.push(p, q, r, p, r, s);
    if (tipo === 'quatro') {
      const c = Math.min(W, D) / 2, l = W > D ? [[c, y + h, -D / 2], [W - c, y + h, -D / 2]] : [[W / 2, y + h, -c], [W / 2, y + h, -D + c]];
      if (W > D) { quad([a, y, f], [b, y, f], l[1], l[0]); quad([b, y, t], [a, y, t], l[0], l[1]); tr.push([b, y, f], [b, y, t], l[1], [a, y, t], [a, y, f], l[0]); } else { tr.push([a, y, f], [b, y, f], l[0]); quad([b, y, f], [b, y, t], l[1], l[0]); tr.push([b, y, t], [a, y, t], l[1]); quad([a, y, t], [a, y, f], l[0], l[1]); }
    } else if (tipo === 'frontao') { quad([a, y, t], [a, y, f], [W / 2, y + h + .3, f], [W / 2, y + h + .3, t]); quad([b, y, f], [b, y, t], [W / 2, y + h + .3, t], [W / 2, y + h + .3, f]); } else { quad([a, y, f], [b, y, f], [b, y + h, -D / 2], [a, y + h, -D / 2]); quad([b, y, t], [a, y, t], [a, y + h, -D / 2], [b, y + h, -D / 2]); }
    const g = new T.BufferGeometry(), s = tipo === 'frontao'; g.setAttribute('position', new T.Float32BufferAttribute(tr.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(tr.flatMap(v => s ? [v[2] / 3, v[0] / 3] : [v[0] / 3, v[2] / 3]), 2)); g.computeVertexNormals(); por(g, m, mx); return h;
  }
  const { detalhar, relevo, sacadaPedra, letreiro, KIT } = criarLojas({ por, caixa, cor, mat, tex, cv, tom, circ, telhado, pintura });

  // ---------- parede pintada: cor, tijolo, azulejo, sujeira e os ornatos em volta dos vãos; o relevo vem por cima (lojas.js) ----------
  function parede(b, W, H, pd, fh) {
    const vaos = [], ups = [], [p, m] = pintura(W, H, PX, (g, LX, LY) => { g.scale(LX / W, LY / H); g.fillStyle = b.cor; g.fillRect(-1, -1, W + 2, H + 2); pinta(g); }, { parede: 1, rug: .9 }, p => p.translate(W / 2, H / 2, .02)); return { p, m, ups, vaos };
    function pinta(g) {
    const Y = v => H - v, cj = b.cj || '#f4f2ea', fr = b.friso || tom(b.cor, .88), ret = (x, v, w, h, f) => { g.fillStyle = f; g.fillRect(x, Y(v + h), w, h); }, linhas = (f, p) => { g.strokeStyle = p[0]; g.lineWidth = p[1]; g.beginPath(); f((x0, v0, x1, v1) => { g.moveTo(x0, Y(v0)); g.lineTo(x1, Y(v1)); }); g.stroke(); };
    ret(0, 0, W, H, b.cor);
    if (b.tijolo) { ret(0, pd, W, H - pd, '#a9684c'); linhas(l => { for (let v = pd, i = 0; v < H; v += .12, i++) { l(0, v, W, v); for (let x = i % 2 * .14; x < W; x += .28) l(x, v, x, v + .12); } }, ['rgba(235,220,200,.45)', .018]); }
    if (b.azulejo) { ret(0, 0, W, pd - .35, b.azulejo); linhas(l => { for (let x = 0; x < W; x += .25) l(x, 0, x, pd - .35); for (let v = 0; v < pd - .35; v += .25) l(0, v, W, v); }, ['rgba(255,255,255,.3)', .015]); }
    for (let i = 0; i < W * H * 7; i++) { g.fillStyle = `rgba(${R() < .6 ? '60,50,40' : '255,255,255'},${R() * .05})`; g.fillRect(R() * W, R() * H, R() * .5, R() * .35); }
    { const q = g.createLinearGradient(0, Y(0), 0, Y(1.1)); q.addColorStop(0, 'rgba(70,60,48,.34)'); q.addColorStop(1, 'rgba(70,60,48,0)'); g.fillStyle = q; g.fillRect(0, Y(1.1), W, 1.1); }
    if (!b.azulejo && !b.painel) ret(0, 0, W, .35, tom(b.cor, .72)); for (const p of b.painel ?? []) ret(...p);
    if (b.quoin) for (let v = .4; v < H - .5; v += .62) for (const x of [0, W - .55]) ret(x + ((v / .62 | 0) % 2 && x ? .15 : 0), v, (v / .62 | 0) % 2 ? .4 : .55, .5, fr);
    const elipse = (x, v, a, d, f, meia) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, Y(v), a, d, 0, meia ? Math.PI : 0, meia ? 0 : 7); g.fill(); };
    function moldura(x, v, w, h, orn = b.orn ?? 0) {
      if (orn >= 1) { ret(x - .16, v - .12, w + .32, h + .28, fr); ret(x - .26, v - .2, w + .52, .13, tom(fr, 1.08)); }
      if (orn >= 2) { ret(x - .3, v + h + .2, w + .6, .14, tom(fr, 1.1)); ret(x - .3, v + h + .15, w + .6, .05, 'rgba(0,0,0,.25)'); }
      if (orn >= 3) { elipse(x + w / 2, v + h + .36, w * .32, .24, tom(fr, .95), true); elipse(x + w / 2, v + h + .44, .12, .12, tom(fr, 1.12)); for (const q of [x - .2, x + w + .08]) ret(q, v + h - .35, .13, .5, tom(fr, .9)); }
    }
    let andar = 1;
    const janela = (cx, v, w, h, est, cc, sac = 0) => { const x = cx - w / 2, a = { k: 'jan', x, y: v, w, h, est, cc, a: andar, sac, ac: R() < .45 }; if (est === 'persiana') a.p = .35 + R() * .6; vaos.push(a); moldura(x, v, w, h); if (!b.orn) ret(x - .07, v - .07, w + .14, h + .14, tom(b.cor, .8)); ret(x, v, w, h, '#2b353c'); };
    if (b.jan !== 'nenhuma') for (let f = 2; f <= b.h; f++) {
      const y = pd + (f - 2) * fh; andar = f; ret(0, y - .12, W, .13, fr); ret(0, y - .15, W, .04, 'rgba(0,0,0,.22)');
      if (b.faixas && b.n) { const l = W / b.n; for (let i = 0; i < b.n; i += 2) ret(i * l + .1, y + .1, l - .2, .75, b.faixas); }
      for (const [x, p] of b.xj ?? []) { p ? janela(x, y + .12, .95, 2.15, 'caixilho', cj) : janela(x, y + .8, .75, 1.35, 'caixilho', cj); if (p) ups.push([x, y]); }
      for (let i = 0; i < b.n; i++) { const x = (i + .5) * W / b.n, s = b.sac?.some(q => q[0] === i && q[1] === f), w = Math.min(1.35, W / b.n * (b.jan === 'veneziana' ? .45 : .6)); if (s) { janela(x, y + .1, Math.min(1.15, w), 2.2, b.jan === 'grade' ? 'caixilho' : b.jan, cj, 1); ups.push([x, y]); } else janela(x, y + .85, w, 1.45, b.jan, cj); }
    }
    const terreo = b.tp ? b.tp.map(q => [q[1], q[2], q[3], q[0]]) : (() => { const l = b.t ?? [], s = l.reduce((a, q) => a + q[1], 0), e = Math.min(1, (W - .6) / s), gap = Math.max(.05, (W - s * e) / (l.length + 1)); let x = gap; return l.map(q => { const w = q[1] * e, r = [q[0], w, q[2], x + w / 2]; x += w + gap; return r; }); })();
    andar = 1; const alt = { vitrine: [.38, pd - 1.4], porta: [.08, 2.45], garagem: [.04, 2.6], arco: [0, 2.2], galeria: [.02, 2.98] };
    for (const [tp, w, cc, cx] of terreo) {
      const x = cx - w / 2; if (alt[tp]) vaos.push({ k: tp, x, y: alt[tp][0], w, h: alt[tp][1], cc, a: 1 });
      if (tp === 'vitrine' && cc) ret(x - .14, 0, w + .28, pd - .6, cc); else if (tp === 'porta') { moldura(x, .05, w, 2.8, Math.min(b.orn ?? 0, 2)); if (!b.orn) ret(x - .1, .05, w + .2, 2.9, tom(b.cor, .75)); } else if (tp === 'janela') janela(cx, 1, w, 1.6, cc ? 'veneziana' : 'caixilho', cc || cj); else if (tp === 'janelao') janela(cx, .95, w, 2.25, b.jan === 'grade' ? 'grade' : 'caixilho', cj);
      else if (tp === 'garagem') ret(x - .08, .04, w + .16, 2.72, tom(b.cor, .7)); else if (tp === 'galeria') ret(x - .15, 0, w + .3, 3.15, '#55524c');
      else if (tp === 'grade') { ret(x, .04, w, 2.55, '#2a2724'); linhas(l => { for (let q = 0; q <= w; q += .17) l(x + q, .05, x + q, 2.55); l(x, 1.2, x + w, 1.2); }, [cc || '#ddd8cc', .05]); }
      else if (tp === 'arco') { const h = 2.2, r = (e, f) => { g.fillStyle = f; g.beginPath(); g.rect(x - e, Y(h), w + e * 2, h); g.arc(cx, Y(h), w / 2 + e, Math.PI, 0); g.fill(); }; r(.17, fr); r(0, '#33434e'); linhas(l => { l(x, h, x + w, h); l(cx, 0, cx, h); for (let a = 1; a < 6; a++) l(cx, h, cx - Math.cos(a * Math.PI / 6) * w / 2, h + Math.sin(a * Math.PI / 6) * w / 2); }, ['#4a3a2a', .06]); }
    }
    }
  }

  // ---------- prédios ----------
  const ferro = cor('#1f2022'), concreto = cor('#c9c5bb'), vid = cor(VIDRO, { roughness: .2 }); let praca, bar; // matrizes da Praça do Pacômio e da fachada do Bar do Chuvisco
  for (const { casa: { fachada: b, lote: l } } of centro.houses) if (b) {
    const { A, u, n, w: W, d: D } = l, end = l.pt(W), y0 = (H(...A) + H(...end)) / 2 + TOP - .02, pd = b.pd || 3.6, fh = 3.1, mod = !!b.rel?.modelo, plat = b.telha || b.terraco || mod ? 0 : b.plat ? 1.1 : .75, Hh = pd + (b.h - 1) * fh + plat;
    const mx = new T.Matrix4().makeBasis(new V(u[0], 0, u[1]), new V(0, 1, 0), new V(n[0], 0, n[1])).setPosition(A[0], y0, A[1]), par = cor(tom(b.cor, .94)), fri = cor(b.friso || tom(b.cor, .88)), { p, m, ups, vaos } = parede(b, W, Hh, pd, fh); por(p, m, mx); caixa(par, mx, W / 2, Hh / 2 - 1.5, -D / 2, W, Hh + 3, D); if (b.id === 'chuvisco') bar = mx;
    // cornijas, platibanda e pilastras
    if (!mod && (b.h > 1 || b.orn)) caixa(fri, mx, W / 2, Hh - plat - .02, .14, W + .2, .24, .34); if (!b.telha && !b.terraco && !mod) caixa(fri, mx, W / 2, Hh + .05, -.02, W + .16, .16, .42);
    if (b.plat === 1 && b.orn) caixa(fri, mx, W / 2, Hh + .45, 0, W * .26, .75, .3); if (b.plat === 3) for (let i = 0; i <= 2; i++) caixa(fri, mx, .35 + i * (W - .7) / 2, Hh / 2 + .4, .12, .6, Hh + .8, .4);
    if (b.pil && b.plat !== 3) { const alto = b.h > 1 && b.id !== 'banco' && b.nome !== 'Bradesco'; for (let i = 0; i < b.pil; i++) caixa(fri, mx, .25 + i * (W - .5) / (b.pil - 1), alto ? (Hh + pd) / 2 : Hh / 2, .08, .42, alto ? Hh - pd : Hh, .26); }
    for (const [x, y] of ups) { // sacadas
      const w = b.bal === 'pedra' ? 2.3 : 1.9, d = .85; caixa(b.bal === 'ferro' ? fri : b.corB ? cor(b.corB) : concreto, mx, x, y + .02, d / 2, w, .16, d); if (b.bal !== 'ferro') { sacadaPedra(b.corB ? cor(b.corB) : concreto, mx, x, y + .1, w, d); continue; }
      for (let q = 0; q <= 12; q++) caixa(ferro, mx, x - w / 2 + .04 + q * (w - .08) / 12, y + .55, d - .04, .03, .95, .03); caixa(ferro, mx, x, y + 1.03, d - .04, w, .05, .06);
      for (const z of [-1, 1]) { for (let q = 0; q < 4; q++) caixa(ferro, mx, x + z * (w / 2 - .04), y + .55, d * q / 4 + .1, .03, .95, .03); caixa(ferro, mx, x + z * (w / 2 - .04), y + 1.03, d / 2, .05, .05, d); caixa(fri, mx, x + z * (w / 2 - .25), y - .2, .2, .14, .36, .4); }
    }
    if (b.marq) { // marquise, às vezes com letreiro na testeira
      const h = b.marqH || .32; caixa(cor(b.marq), mx, W / 2, pd - .55 + h / 2 - .1, .85, W - .1, h, 1.7);
      if (b.placaM) por(...pintura(6, 1.12, 86, (g, w, q) => { g.fillStyle = b.marq; g.fillRect(0, 0, w, q); g.fillStyle = b.placaM[1]; g.font = `bold ${q * .8}px Arial`; g.textAlign = 'center'; g.fillText(b.placaM[0], w / 2, q * .77); }, { luz: 2.6 }, p => p.translate(W / 2, pd - .6 + h / 2, 1.72)), mx);
    }
    if (b.rel) detalhar(b, { mx, W, H: Hh, pd, fh, plat, D });
    if (b.id === 'deconto') praca = mx.clone().multiply(new T.Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); else { relevo(b, vaos, { mx, W, H: Hh, pd, fh }); for (const t of b.placa ?? []) letreiro(mx, t); for (const t of b.toldinho ?? []) KIT.toldo(mx, t[0], t[1], pd - .3, t[2]); }
    if (b.marqT) { const g = new T.BoxGeometry(W - .1, .1, 1.7); g.rotateX(.3); g.translate(W / 2, pd - .3, .8); por(g, mT, mx); }
    if (b.telha) { // telhado e o triângulo de parede embaixo dele
      const h = telhado(b.telha, mx, W, Hh, D); if (b.telha !== 'quatro') { const fr = b.telha === 'frontao', s = new T.Shape(), q = cor(tom(b.cor, .94), { side: 2 }); s.moveTo(0, 0); s.lineTo(fr ? W : D, 0); s.lineTo((fr ? W : D) / 2, fr ? h + .25 : h - .05); for (const e of [0, 1]) { const g = new T.ShapeGeometry(s); if (fr) g.translate(0, Hh, e ? .05 - D : 0); else { g.rotateY(Math.PI / 2); g.translate(e ? W - .01 : .01, Hh, 0); } por(g, q, mx); } }
    } else caixa(cor('#8b8780'), mx, W / 2, Hh - plat + .05, -D / 2, W - .4, .1, D - .4);
    if (b.terraco) { for (let i = 0; i < 14; i++) caixa(ferro, mx, .3 + i * (W - .6) / 13, Hh + .5, -.3, .04, 1, .04); caixa(ferro, mx, W / 2, Hh + 1, -.3, W - .6, .05, .05); }
    if (b.recuo) { const r = b.recuo, rh = r.h * 3; caixa(cor(r.cor), mx, W * .62, Hh + rh / 2, -7, W * .7, rh, 8); for (let f = 0; f < r.h; f++) for (let i = 0; i < r.n; i++) { caixa(vid, mx, W * .32 + i * W * .2, Hh + 1.5 + f * 3, -2.98, 1.5, 1.3, .06); caixa(concreto, mx, W * .32 + i * W * .2, Hh + .5 + f * 3, -2.6, 2, .8, .8); } }
    if (b.lateral) for (const x of [-.01, W + .01]) for (let f = 0; f < b.h; f++) for (let i = 0; i < Math.floor((D - 1.5) / 2.6); i++) { const v = f ? pd + (f - 1) * fh + 1.57 : 1.7; caixa(fri, mx, x, v, -1.8 - i * 2.6, .1, 1.75, 1.25); caixa(b.jan === 'veneziana' ? cor(b.cj) : vid, mx, x, v, -1.8 - i * 2.6, .14, 1.45, .95); }
    const f = .05 + (b.rel?.frente || 0); solids.push([l.pt(0, f), l.pt(W, f), l.pt(W, -D), l.pt(0, -D)]);
  }

  // ---------- mobiliário ----------
  const lampiao = mat({ color: '#f3efe2', emissive: '#ffd9a0', vertexColors: false }, { k: 8, semSombra: true }), alta = mat({ color: '#fff1da', emissive: '#ffb566' }, { k: 9, semSombra: true }), madeira = cor('#7a4528'), chao = (x, z) => H(x, z) + TOP, giro = s => { const [x, z] = C.dir(s); return Math.atan2(x, z); };
  function poste(x, z) { // ferro, lanterna e dois cestos de flores
    const y = chao(x, z), m = new T.Matrix4().setPosition(x, y, z), c = (a, b, h, v, q = ferro) => { const g = new T.CylinderGeometry(a, b, h, 10); g.translate(0, v, 0); por(g, q, m); };
    c(.16, .24, .7, .35); c(.075, .12, 2.7, 2); c(.13, .08, .16, 3.38); c(.24, .13, .52, 3.72, lampiao); c(.03, .29, .24, 4.08); caixa(ferro, m, 0, 2.75, 0, 1.2, .04, .04);
    for (const s of [-.5, .5]) { const g = new T.CylinderGeometry(.17, .11, .16, 9); g.translate(s, 2.32, 0); por(g, madeira, m); KIT.folha(m, s, 2.36, 0, .17, .24, ['#d9443a', '#e88aa0']); } circ(x, z, .22); heads.push([x, z, y + 3.7, 0]);
  }
  function posteAlto(s, l) { // trecho de asfalto: poste de concreto com braço para a pista
    const [x, z] = C.P(s, l * (HALF + .65)), y = chao(x, z), [a, b] = C.dir(s), m = new T.Matrix4().makeRotationY(Math.atan2(a * l, b * l)).setPosition(x, y, z), g = new T.CylinderGeometry(.1, .17, 8.4, 8); g.translate(0, 4.2, 0); por(g, cor('#9b978e'), m);
    caixa(cor('#4b4a48'), m, .9, 6.6, 0, 1.7, .07, .07); caixa(cor('#4b4a48'), m, 1.75, 6.55, 0, .5, .1, .2); caixa(alta, m, 1.75, 6.48, 0, .4, .05, .16); const p = new V(1.75, 6.4, 0).applyMatrix4(m); heads.push([p.x, p.z, p.y, 1]); circ(x, z, .2);
  }
  function vaso(x, z) { const m = new T.Matrix4().setPosition(x, chao(x, z), z), g = new T.CylinderGeometry(.62, .4, .6, 12); g.translate(0, .3, 0); por(g, cor('#a89f92'), m); KIT.folha(m, 0, .58, 0, .55, 1.15, ['#d9443a', '#e8a13a', '#f1e6da']); circ(x, z, .6); }
  function banco(s, t) { const [x, z] = C.P(s, t), m = new T.Matrix4().makeRotationY(giro(s)).setPosition(x, chao(x, z), z); caixa(madeira, m, 0, .45, 0, .5, .07, 1.9); for (const q of [-.7, .7]) caixa(ferro, m, 0, .22, q, .45, .44, .08); circ(x, z, .55); }
  [-38, -24, -10, 5, 19, 33, 47, 61, 79, 101].forEach((s, i) => { const l = i % 2 ? 1 : -1; if (canto(s, l)) posteAlto(s, l); });
  for (let s = 108; s < 400; s += 17) for (const l of [-1, 1]) { const q = s + (l > 0 ? 8 : 0); if (canto(q, l)) poste(...C.P(q === 210 && l < 0 ? 218.2 : q, l * 4.9)); }
  for (let s = 115; s < 395; s += 13) for (const l of [-1, 1]) { const q = s + (l > 0 ? 4 : 0); if (canto(q, l) && !(l < 0 ? q === 219 : q === 119)) vaso(...C.P(q, l * 5)); }
  for (const [s, t] of [[50, 9.5], [55, 9.5], [60, 9.5], [300, 6.2], [260, 6], [296, -6], [104, 8.5]]) banco(s, t);
  { // na frente da lotérica: parquímetro com painel solar, lixeira de ripas, banco e vaso
    const at = (s, t) => { const [x, z] = C.P(s, t); return [new T.Matrix4().makeRotationY(giro(s)).setPosition(x, chao(x, z), z), x, z]; }, [p, px, pz] = at(434.6, 4.95), [l, lx, lz] = at(446.6, 4.95), aco = cor('#5d6b70', { roughness: .5, metalness: .3 });
    caixa(aco, p, 0, .75, 0, .2, 1.5, .34); caixa(cor('#e0b02a'), p, -.11, 1.05, 0, .03, .5, .2); { const g = new T.BoxGeometry(.7, .04, 1.1); g.rotateZ(.22); g.translate(0, 1.72, 0); por(g, cor('#23272b', { roughness: .3 }), p); } caixa(aco, p, 0, 1.58, 0, .08, .24, .08); circ(px, pz, .25);
    caixa(ferro, l, 0, .48, 0, .4, .96, .5); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) caixa(madeira, l, e * .205, .46, -.18 + i * .09, .02, .78, .075); circ(lx, lz, .32); banco(425.5, 5); vaso(...C.P(428.4, 5));
  }
  LUGARES.pacomio(KIT, { M: praca, chao, poste, solido: circ, folha: KIT.folha });
  const placaRua = (s, t, txt) => {
    const p = C.P(s, t), q = new T.Matrix4().makeRotationY(giro(s) + Math.PI).setPosition(p[0], chao(...p), p[1]); caixa(cor('#777777'), q, 0, 1.5, 0, .06, 3, .06); circ(...p, .15);
    for (const e of [0, Math.PI]) por(...pintura(1.7, .4, 300, (g, w, h) => { g.fillStyle = '#17479e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = h * .05; g.strokeRect(h * .07, h * .07, w - h * .14, h * .86); g.fillStyle = '#fff'; g.font = `bold ${h * .35}px Arial`; g.textAlign = 'center'; g.fillText(txt, w / 2, h * .62, w * .92); }, {}, f => { f.translate(0, 0, .04); f.rotateY(e); f.translate(0, 2.75, 0); }), q);
  };
  placaRua(68, 5, 'AV. INDEPENDÊNCIA'); placaRua(213.4, 5, 'AV. RIO BRANCO'); placaRua(237.2, -5, 'R. ARDUÍNO D’ARRIGO'); placaRua(281.8, -5, 'R. BORGES DE MEDEIROS'); placaRua(311.5, 5, 'AV. PRES. VARGAS'); placaRua(20, -5, 'R. BUARQUE DE MACEDO');

  // ---------- escola com muro de pedra e gramado, muro ao lado da foto (o portão do Jardim Gastronômico está em marcos.js) ----------
  { const PEDRAS = '#9a938a', muro = (s, e, t, h) => { const a = C.P(s, t), b = C.P(e, t), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = C.P((s + e) / 2, t), y = Math.min(H(...a), H(...b)); B.box(m[0], y - .3, m[1], u, l + .06, h + .6, .4, PEDRAS); solids.push([C.P(s, t + .25), C.P(e, t + .25), C.P(e, t - .25), C.P(s, t - .25)]); return { u, m, l, y: y + h + .3 }; };
    for (let s = 20.5; s < 70.5; s += 2) { if (s > 53 && s < 71) continue; const { u, m, l, y } = muro(s, s + 2, -8.8, 1.9), q = new T.Matrix4().makeRotationY(Math.atan2(u[0], u[1])).setPosition(m[0], y, m[1]); for (let z = -1; z < 1; z += .25) caixa(ferro, q, 0, .45, z, .03, .9, .03); caixa(ferro, q, 0, .9, 0, .04, .04, l); }
    const alto = (s, t) => { const p = C.P(s, t); return [p[0], H(...C.P(s, -9)) + 2, p[1]]; }; for (let s = 20.5; s < 53; s += 2.5) for (let t = -30; t < -9; t += 3) { const e = Math.min(53, s + 2.5); B.quad(alto(s, t), alto(e, t), alto(e, t + 3), alto(s, t + 3), '#8fc764', [0, 1, 0]); }
    const A = C.P(22, -27), E = C.P(52, -27), W = Math.hypot(E[0] - A[0], E[1] - A[1]), u = [(E[0] - A[0]) / W, (E[1] - A[1]) / W], mx = new T.Matrix4().makeBasis(new V(u[0], 0, u[1]), new V(0, 1, 0), new V(-u[1], 0, u[0])).setPosition(A[0], H(...C.P(38, -9)) + 1.95, A[1]);
    caixa(cor('#e6dcc0'), mx, W / 2, 3.1, -5, W, 8.2, 10); for (let f = 0; f < 2; f++) for (let i = 0; i < 10; i++) { const x = 1.6 + i * (W - 3.2) / 9; caixa(cor('#f6f2e4'), mx, x, 2 + f * 3.4, .02, 1.5, 1.9, .1); caixa(vid, mx, x, 2 + f * 3.4, .06, 1.2, 1.6, .1); } telhado('quatro', mx, W, 7.2, 10); solids.push(centro.escola);
    for (let s = 322.5; s < 332.5; s += 1.75) muro(s, s + 1.75, -8.7, 2); }
  for (const [s, t, e] of [[46, 10, 1.5], [63, 9.8, 1.7], [104, 9.6, 1.3], [24, -15, 1.4], [31, -20, 1.2], [40, -14, 1.5], [48, -19, 1.3], [57, -11.5, .9], [326, -13, 1.3], [331, -14, 1.1]]) { const [x, z] = C.P(s, t); trees.push({ x, z, t: 0, s: e * .8, y: t < 0 && s < 54 ? 2 : 0 }); }

  // ---------- piso: paralelepípedo com buracos e ladrilho da calçada ----------
  const pisos = criarPisos(), ladrilho = new Map(), malha = (p, uv, m, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); if (i) g.setIndex(i); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.receiveShadow = true; scene.add(o); pavement.push(o); };
  const grade = (f, na, nb, m) => { const p = [], uv = [], id = []; for (let j = 0; j <= na; j++) for (let i = 0; i <= nb; i++) { const [q, y, u, v] = f(j, i); p.push(q[0], H(...q) + y, q[1]); uv.push(u, v); } for (let j = 0; j < na; j++) for (let i = 0; i < nb; i++) { const a = j * (nb + 1) + i; id.push(a, a + 1, a + nb + 1, a + 1, a + nb + 2, a + nb + 1); } malha(p, uv, m, id); }; // índices no sentido em que a face olha para cima
  const buracos = new Map(); // um lote por desenho de buraco
  const LARGO = HALF + .12, MET = 3.2; for (let s = PEDRA; s < C.s1; s += 60) { const e = Math.min(C.s1, s + 60), na = Math.ceil((e - s) / 1.25); grade((j, i) => { const v = s + (e - s) * j / na, t = -LARGO + 2 * LARGO * i / 8; return [C.P(v, t), ROAD, t / MET, v / MET]; }, na, 8, pisos.pedra); }
  for (const [tipo, l] of Object.entries(FUROS)) l.forEach(([s, t], i) => { const q = pisos.furos[tipo][i % pisos.furos[tipo].length], cs = (Math.round(s / q.met - q.v0 - .25) + q.v0) * q.met, ct = (Math.round(t / q.met - q.u0 - .25) + q.u0) * q.met, y = (tipo === 'pedra' ? ROAD : TOP) + .004; const g = buracos.get(q.m) ?? { p: [], uv: [], id: [] }, o = g.p.length / 3; buracos.set(q.m, g); for (let j = 0; j <= 8; j++) for (let i = 0; i <= 8; i++) { const v = C.P(cs + j / 8 * q.tam, ct + i / 8 * q.tam); g.p.push(v[0], H(...v) + y, v[1]); g.uv.push(i / 8, j / 8); if (i < 8 && j < 8) { const a = o + j * 9 + i; g.id.push(a, a + 1, a + 9, a + 1, a + 10, a + 9); } } }); // cada um vai para o encaixe mais perto no desenho do piso
  for (const [m, g] of buracos) malha(g.p, g.uv, m, g.id);
  const uv = q => { const s = C.at(q); return [C.side(q) / MET, s / MET]; };

  return { bar,
    /** Um triângulo de calçada: pontos [x, y, z]. */
    ladrilho(...v) { const id = Math.floor(v[0][0] / BLOCO) + ',' + Math.floor(v[0][2] / BLOCO); if (!ladrilho.has(id)) ladrilho.set(id, { p: [], uv: [] }); const l = ladrilho.get(id), [a, b, c] = v; if ((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) > 0) v = [a, c, b]; for (const q of v) { l.p.push(...q); l.uv.push(...uv([q[0], q[2]])); } },
    /** Une tudo em malhas. Chamar depois da calçada. */
    fecha() {
      for (const { p, uv } of ladrilho.values()) malha(p, uv, pisos.calcada);
      for (const [m, blocos] of lotes) for (const [id, l] of blocos) { const o = new T.Mesh(mergeGeometries(l), m), miudo = id.endsWith('true'); o.castShadow = !m.userData.semSombra; o.receiveShadow = true; scene.add(o); if (miudo) { o.geometry.computeBoundingSphere(); o.layers.set(espelho); o.userData.longe = LONGE; details.push(o); } } lotes.clear();
    },
  };
}
