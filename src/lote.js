import * as THREE from 'three';
import { FONT, glowing, wallKit } from './parts.js';

// Ferramentas para desenhar um lote no seu próprio quadro (ver quadro, em pontos.js): s = para a direita de quem olha a fachada, t = para dentro, y = altura.
// Quase tudo vai para os conjuntos B (estrutura) e D (detalhes, somem de longe) de world.js; os letreiros dividem uma imagem só.

/** Cor -> superfície: a cor do vértice escolhe o material (tabela em world.js). */
export const COR = {
  telha: '#b8533b', telhaVelha: '#8d4b36', zinco: '#9ba4a9', zincoEscuro: '#565d63', grafite: '#3c4045',
  pedra: '#7e7365', pedraClara: '#cdc5b3', pedraEscura: '#57534e', pedraPonte: '#a49b87',
  madeira: '#3d2b20', tabua: '#8e6c46', trelica: '#5a3a25',
  branco: '#f3f1ea', ferro: '#23272b', aco: '#dfe3e3', amarelo: '#edb525', azul: '#1f3f8c', vermelho: '#c5322b', laranja: '#df7327', prata: '#b9c0c3',
  ardosia: '#64625f', laje: '#b7aea0', cimento: '#b3ab9d', patio: '#80807e', sebe: '#4e8b3b', parreira: '#629a3a', relva: '#79bd54', vidro: '#a5dcee', vidro2: '#8ccbe2', vitrine: '#8ccbe3',
};
export const COR_SUPERFICIE = { tile: ['telha', 'telhaVelha'], metal: ['zinco', 'zincoEscuro', 'grafite'], stone: ['pedra', 'pedraClara', 'pedraEscura', 'pedraPonte'], wood: ['madeira', 'tabua', 'trelica'], smooth: ['ferro', 'aco', 'amarelo', 'azul', 'vermelho', 'laranja', 'prata'], slab: ['ardosia', 'laje'], asphalt: ['cimento', 'patio'], leaf: ['sebe', 'parreira'], grass: ['relva'] };

/** Letreiros: todos desenhados numa imagem só; cada lugar vira uma malha pequena, que some de longe. */
export class Letreiros {
  constructor(N = 2048) { this.N = N; this.c = document.createElement('canvas'); this.c.width = this.c.height = N; this.g = this.c.getContext('2d'); this.x = this.y = this.alto = 0; this.malhas = new Map(); }
  por(id, c, n, w, h, desenha, { neon = false, px = 105, cantos, normal } = {}) { // c: centro, n: para onde a placa olha; cantos: [baixo-esq, baixo-dir, cima-dir, cima-esq], para placa deitada, com a normal própria
    const W = Math.min(980, Math.round(w * px)), A = Math.round(W * h / w), { g, N } = this; if (this.x + W + 6 > N) { this.x = 0; this.y += this.alto + 6; this.alto = 0; } if (this.y + A > N) { console.warn('letreiros: sem espaço para', id); return; }
    const { x, y } = this; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, W, A); g.clip(); desenha(g, W, A); g.restore(); this.x += W + 6; this.alto = Math.max(this.alto, A);
    const k = id + (neon ? '*' : ''), m = this.malhas.get(k) ?? this.malhas.set(k, { p: [], n: [], uv: [], neon }).get(k), r = [n[1], -n[0]], q = (i, j) => [c[0] + r[0] * w / 2 * i, c[1] + h / 2 * j, c[2] + r[1] * w / 2 * i], uv = (i, j) => [(x + (i > 0 ? W - .5 : .5)) / N, 1 - (y + (j > 0 ? .5 : A - .5)) / N];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { m.p.push(...(cantos ? cantos[j < 0 ? (i < 0 ? 0 : 1) : i < 0 ? 3 : 2] : q(i, j))); m.n.push(...(normal ?? [n[0], 0, n[1]])); m.uv.push(...uv(i, j)); }
  }
  pronto(scene, details) {
    const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const tinta = glowing(t, { alphaTest: .5 }), neon = new THREE.MeshBasicMaterial({ map: t, alphaTest: .5 }); neon.color.setScalar(1.7); // acima de 1: ganha halo
    for (const m of this.malhas.values()) { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', m.p, 3], ['normal', m.n, 3], ['uv', m.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); const o = new THREE.Mesh(g, m.neon ? neon : tinta); o.userData.longe = 300; scene.add(o); details.push(o); }
  }
}
/** Texto simples para um letreiro. fundo: cor da placa (sem ele, só as letras); linhas: [texto, tamanho (0 a 1 da altura), cor?]. */
export const texto = (linhas, { cor = '#fff', fundo, borda, fonte = FONT, peso = 800, estilo = '', redondo = 0, sombra } = {}) => (g, w, h) => {
  if (fundo) { g.fillStyle = fundo; g.beginPath(); redondo === 1 ? g.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7) : g.roundRect(0, 0, w, h, redondo * h); g.fill(); if (borda) { g.strokeStyle = borda; g.lineWidth = h * .05; const m = h * .06; g.beginPath(); redondo === 1 ? g.ellipse(w / 2, h / 2, w / 2 - m, h / 2 - m, 0, 0, 7) : g.roundRect(m, m, w - 2 * m, h - 2 * m, redondo * h); g.stroke(); } }
  if (typeof linhas === 'string') linhas = [[linhas, .62]]; g.textAlign = 'center'; g.textBaseline = 'middle'; const total = linhas.reduce((s, l) => s + l[1], 0), vao = (1 - total) / (linhas.length + 1); let y = vao;
  for (const [t, k, c] of linhas) { g.font = `${estilo} ${peso} ${h * k}px ${fonte}`; if (sombra) { g.fillStyle = sombra; g.fillText(t, w / 2 + h * .03, h * (y + k / 2 + .03), w * .9); } g.fillStyle = c ?? cor; g.fillText(t, w / 2, h * (y + k / 2), w * .9); y += k + vao; }
};

/** k: ferramentas de world.js; q: quadro do lote; id: nome do lugar, para os letreiros. */
export function lote(k, q, id) {
  const { B, D, H, solids, trees, heads, roofs, letreiros } = k, { P, u, v } = q, nu = u.map(c => -c), nv = v.map(c => -c), { at, sheet, bar } = wallKit(k);
  const g = (s, t) => H(...P(s, t)), X = (s, t, y) => { const p = P(s, t); return [p[0], y, p[1]]; }, N = (a, b, c = 0) => [u[0] * a + v[0] * b, c, u[1] * a + v[1] * b]; // N: direção para a direita, para dentro, para cima
  const caixa = (s, t, y, a, h, b, cor, batch = B) => { const p = P(s, t); batch.box(p[0], y, p[1], u, a, h, b, cor); };
  const solido = (s0, s1, t0, t1) => solids.push([P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)]);
  const faces = (s0, s1, t0, t1) => ({ f: { a: P(s0, t0), u, n: nv, l: s1 - s0 }, r: { a: P(s1, t0), u: v, n: u, l: t1 - t0 }, b: { a: P(s1, t1), u: nu, n: v, l: s1 - s0 }, l: { a: P(s0, t1), u: nv, n: nu, l: t1 - t0 } }); // frente, direita, fundo, esquerda: cada face com s da esquerda para a direita de quem olha
  const bloco = (s0, s1, t0, t1, { h, cor, y, base = .45, corBase = cor, solid = true }) => {
    const low = Math.min(g(s0, t0), g(s1, t0), g(s1, t1), g(s0, t1), g((s0 + s1) / 2, (t0 + t1) / 2)) - .6, f = faces(s0, s1, t0, t1); y ??= g((s0 + s1) / 2, t0) + .32;
    for (const e of Object.values(f)) { sheet(e, 0, e.l, low, y + base, 0, corBase); sheet(e, 0, e.l, y + base, y + h, 0, cor); } if (solid) solido(s0, s1, t0, t1); return { ...f, y, topo: y + h, s0, s1, t0, t1 };
  };
  const laje = (b, { cor = '#b5b0a6', alto = .6, corP = COR.branco } = {}) => { B.quad(X(b.s0, b.t0, b.topo), X(b.s1, b.t0, b.topo), X(b.s1, b.t1, b.topo), X(b.s0, b.t1, b.topo), cor, [0, 1, 0]); if (alto) for (const e of [b.f, b.r, b.b, b.l]) bar(e, e.l / 2, b.topo - .1, e.l + .14, alto + .1, .24, corP, -.17); };
  const agua2 = (b, { alto, eixo = 's', beiral = .5, cor, empena = COR.branco, forro = '#d8cebc' }) => {
    const sx = eixo === 's', [A0, A1, C0, C1] = sx ? [b.s0, b.s1, b.t0, b.t1] : [b.t0, b.t1, b.s0, b.s1], m = (C0 + C1) / 2, hw = (C1 - C0) / 2, y = b.topo, V = (a, c, h) => sx ? X(a, c, h) : X(c, a, h);
    for (const d of [-1, 1]) { const c = m + d * (hw + beiral), e = y - beiral * alto / hw, n = sx ? N(0, d, 1) : N(d, 0, 1), face = o => [V(A0 - beiral, c, e + o), V(A1 + beiral, c, e + o), V(A1 + beiral, m, y + alto + o), V(A0 - beiral, m, y + alto + o)]; B.quad(...face(.14), cor, n); B.quad(...face(0), forro, n.map(q => -q)); B.quad(V(A0 - beiral, c, e), V(A1 + beiral, c, e), V(A1 + beiral, c, e + .14), V(A0 - beiral, c, e + .14), forro, sx ? N(0, d) : N(d, 0));
      for (const [a, o] of [[A0, -1], [A1, 1]]) B.quad(V(a + o * beiral, c, e), V(a + o * beiral, m, y + alto), V(a + o * beiral, m, y + alto + .14), V(a + o * beiral, c, e + .14), forro, sx ? N(o, 0) : N(0, o)); }
    for (const [a, o] of [[A0, -1], [A1, 1]]) B.tri(V(a, C0, y), V(a, C1, y), V(a, m, y + alto), empena, sx ? N(o, 0) : N(0, o));
  };
  const agua4 = (b, { alto, beiral = .5, cor, forro = '#d8cebc' }) => {
    const sx = b.s1 - b.s0 >= b.t1 - b.t0, [A0, A1, C0, C1] = sx ? [b.s0, b.s1, b.t0, b.t1] : [b.t0, b.t1, b.s0, b.s1], m = (C0 + C1) / 2, hw = (C1 - C0) / 2 + beiral, y = b.topo, V = (a, c, h) => sx ? X(a, c, h) : X(c, a, h), a0 = A0 - beiral, a1 = A1 + beiral, M = (i, j) => sx ? N(i, j, 1) : N(j, i, 1);
    B.quad(X(b.s0 - beiral, b.t0 - beiral, y), X(b.s1 + beiral, b.t0 - beiral, y), X(b.s1 + beiral, b.t1 + beiral, y), X(b.s0 - beiral, b.t1 + beiral, y), forro, [0, -1, 0]);
    for (const e of Object.values(faces(b.s0 - beiral, b.s1 + beiral, b.t0 - beiral, b.t1 + beiral))) sheet(e, 0, e.l, y, y + .16, 0, forro);
    for (const d of [-1, 1]) B.quad(V(a0, m + d * hw, y + .16), V(a1, m + d * hw, y + .16), V(a1 - hw, m, y + alto), V(a0 + hw, m, y + alto), cor, M(0, d));
    B.tri(V(a0, m - hw, y + .16), V(a0, m + hw, y + .16), V(a0 + hw, m, y + alto), cor, M(-1, 0)); B.tri(V(a1, m - hw, y + .16), V(a1, m + hw, y + .16), V(a1 - hw, m, y + alto), cor, M(1, 0));
  };
  const abobada = (b, { alto, eixo = 's', cor, empena = COR.branco, n = 14, beiral = .3 }) => {
    const sx = eixo === 's', [A0, A1, C0, C1] = sx ? [b.s0, b.s1, b.t0, b.t1] : [b.t0, b.t1, b.s0, b.s1], m = (C0 + C1) / 2, hw = (C1 - C0) / 2, y = b.topo, V = (a, c, h) => sx ? X(a, c, h) : X(c, a, h), arc = i => [m - Math.cos(Math.PI * i / n) * hw, y + Math.sin(Math.PI * i / n) * alto];
    for (let i = 0; i < n; i++) { const [c, h] = arc(i), [d, j] = arc(i + 1), a = Math.PI * (i + .5) / n; B.quad(V(A0 - beiral, c, h + .1), V(A1 + beiral, c, h + .1), V(A1 + beiral, d, j + .1), V(A0 - beiral, d, j + .1), cor, sx ? N(0, -Math.cos(a), Math.sin(a) + .01) : N(-Math.cos(a), 0, Math.sin(a) + .01)); for (const [w, o] of [[A0, -1], [A1, 1]]) B.tri(V(w, m, y), V(w, c, h), V(w, d, j), empena, sx ? N(o, 0) : N(0, o)); }
  };
  const jan = (e, s, y, w, h, { vidro = COR.vidro, marco = COR.branco, m = .1, n = 2, linhas = 0, off = 0, batch = D } = {}) => { if (marco) sheet(e, s - w / 2 - m, s + w / 2 + m, y - m, y + h + m, off + .04, marco, batch); sheet(e, s - w / 2, s + w / 2, y, y + h, off + .07, vidro, batch); for (let i = 1; i < n; i++) sheet(e, s - w / 2 + w * i / n - .03, s - w / 2 + w * i / n + .03, y, y + h, off + .09, marco || COR.branco, batch); for (let i = 1; i <= linhas; i++) sheet(e, s - w / 2, s + w / 2, y + h * i / (linhas + 1) - .02, y + h * i / (linhas + 1) + .02, off + .09, marco || COR.branco, batch); };
  const arco = (e, s, y, w, h, cor, off = .05, batch = D) => { const r = w / 2, c = at(e, s, y + h - r, off), f = i => { const a = Math.PI * i / 10; return at(e, s - Math.cos(a) * r, y + h - r + Math.sin(a) * r, off); }; sheet(e, s - r, s + r, y, y + h - r, off, cor, batch); for (let i = 0; i < 10; i++) batch.tri(c, f(i), f(i + 1), cor, [e.n[0], 0, e.n[1]]); };
  const oval = (e, s, y, rx, ry, cor, off = .05, batch = D) => { const c = at(e, s, y, off), f = i => { const a = Math.PI * i / 7; return at(e, s - Math.cos(a) * rx, y + Math.sin(a) * ry, off); }; for (let i = 0; i < 14; i++) batch.tri(c, f(i), f(i + 1), cor, [e.n[0], 0, e.n[1]]); };
  const porta = (e, s, y, w, h, cor, { marco = COR.branco, vidro, off = 0 } = {}) => { sheet(e, s - w / 2 - .1, s + w / 2 + .1, y, y + h + .1, off + .04, marco, D); sheet(e, s - w / 2, s + w / 2, y, y + h, off + .07, cor, D); if (vidro) sheet(e, s - w / 2 + .14, s + w / 2 - .14, y + h * .4, y + h - .16, off + .09, vidro, D); };
  const vitrine = (e, s0, s1, y0, y1, { n = Math.max(1, Math.round((s1 - s0) / 1.7)), marco = COR.ferro, vidro = COR.vitrine, off = 0, linhas = 0, batch = B } = {}) => { sheet(e, s0, s1, y0, y1, off + .05, vidro, batch); for (let i = 0; i <= n; i++) bar(e, s0 + (s1 - s0) * i / n, y0, .07, y1 - y0, .06, marco, off + .05, D); for (let i = 0; i <= linhas + 1; i++) bar(e, (s0 + s1) / 2, y0 + (y1 - y0 - .07) * i / (linhas + 1), s1 - s0, .07, .06, marco, off + .05, D); };
  const toldo = (e, s0, s1, y, fundo, queda, cor, aba = .22, batch = B) => { const a = at(e, s0, y, .02), b = at(e, s1, y, .02), c = at(e, s1, y - queda, fundo), d = at(e, s0, y - queda, fundo), low = q => [q[0], q[1] - .05, q[2]], n = [e.n[0], 2, e.n[1]]; batch.quad(a, b, c, d, cor, n); batch.quad(...[a, b, c, d].map(low), cor, n.map(k => -k)); if (aba) for (const o of [1, -1]) sheet({ ...e, n: e.n.map(k => k * o) }, s0, s1, y - queda - aba, y - queda, fundo + .001 * o, cor, batch); for (const [p, r, o] of [[a, d, -1], [b, c, 1]]) batch.tri(p, r, [p[0], r[1], p[2]], cor, [e.u[0] * o, 0, e.u[1] * o]); };
  const tubo = (s, t, y, r, h, cor, { n = 12, r2 = r, batch = B, topo = true } = {}) => { const f = (i, y, r) => { const a = i / n * Math.PI * 2; return X(s + Math.cos(a) * r, t + Math.sin(a) * r, y); }; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; batch.quad(f(i, y, r), f(i + 1, y, r), f(i + 1, y + h, r2), f(i, y + h, r2), cor, N(Math.cos(a), Math.sin(a), .01)); if (topo) batch.tri(X(s, t, y + h), f(i, y + h, r2), f(i + 1, y + h, r2), cor, [0, 1, 0]); } };
  const passos = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / d)); return { l, n, e: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q: i => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n] }; };
  const risco = (a, b, larg, y0, y1, cor, batch = B) => { // parede fina que acompanha o relevo: y0 e y1 = altura sobre o chão, de a até b
    const { n, e, q } = passos(a, b, 2.6), o = [-e[1] * larg / 2, e[0] * larg / 2], V = (i, d, y) => { const p = q(i); return X(p[0] + o[0] * d, p[1] + o[1] * d, g(...p) + y); };
    for (let i = 0; i < n; i++) { for (const d of [-1, 1]) batch.quad(V(i, d, y0), V(i + 1, d, y0), V(i + 1, d, y1), V(i, d, y1), cor, N(o[0] * d, o[1] * d)); batch.quad(V(i, -1, y1), V(i + 1, -1, y1), V(i + 1, 1, y1), V(i, 1, y1), cor, [0, 1, 0]); }
    for (const [i, d] of [[0, -1], [n, 1]]) batch.quad(V(i, -1, y0), V(i, 1, y0), V(i, 1, y1), V(i, -1, y1), cor, N(e[0] * d, e[1] * d));
  };
  const barra = (a, b, larg = .3) => { const { e } = passos(a, b, 1), o = [-e[1] * larg / 2, e[0] * larg / 2]; solids.push([P(a[0] - o[0], a[1] - o[1]), P(b[0] - o[0], b[1] - o[1]), P(b[0] + o[0], b[1] + o[1]), P(a[0] + o[0], a[1] + o[1])]); };
  const cerca = (a, b, { h = 1.2, cor = COR.ferro, passo = .3, mureta = 0, corM = COR.pedraClara, solid = true } = {}) => { if (mureta) risco(a, b, .24, -.3, mureta, corM); risco(a, b, .05, mureta + .08, mureta + .13, cor, D); risco(a, b, .05, h - .06, h, cor, D); const m = passos(a, b, passo), p = passos(a, b, 2.4); for (let i = 0; i <= m.n; i++) { const c = m.q(i); caixa(...c, g(...c) + mureta, .03, h - mureta, .03, cor, D); } for (let i = 0; i <= p.n; i++) { const c = p.q(i); caixa(...c, g(...c) - .1, .09, h + .2, .09, cor, D); } if (solid) barra(a, b); };
  const sebe = (a, b, larg, h, cor = COR.sebe) => { risco(a, b, larg, -.2, h, cor); barra(a, b, larg); };
  const piso = (s0, s1, t0, t1, cor, { layer = 3, corta = true } = {}) => { const n = Math.max(1, Math.ceil((t1 - t0) / 5)), w = (t1 - t0) / n; for (let i = 0; i < n; i++) k.ribbon([P(s0, t0 + (i + .5) * w), P(s1, t0 + (i + .5) * w)], w + (n > 1 ? .3 : 0), layer, cor, false, !corta); };
  const calcada = (s0, s1, t0, t1, cor) => k.calcada([P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)], cor);
  const passeio = (s0, s1, t0, t1) => k.passeio([P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)]); // completa a calçada da rua até o lote
  const cobre = (s0, s1, t0, t1, y) => roofs.push({ p: [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)], y }); // embaixo não chove
  const placa = (e, s, y, w, h, desenha, { off = .1, ...o } = {}) => letreiros.por(id, at(e, s, y, off), e.n, w, h, desenha, o);
  const mesa = (s, t, y, cor, { r = .72, cad = cor, lados = 4 } = {}) => { caixa(s, t, y + .7, r, .05, r, cor, D); caixa(s, t, y, .08, .7, .08, COR.ferro, D); for (let i = 0; i < lados; i++) { const a = i * Math.PI / 2, c = Math.round(Math.cos(a)), d = Math.round(Math.sin(a)), x = s + c * (r / 2 + .34), z = t + d * (r / 2 + .34); caixa(x, z, y + .05, .4, .42, .4, cad, D); caixa(x + c * .18, z + d * .18, y + .45, c ? .06 : .4, .45, d ? .06 : .4, cad, D); } };
  const guardaSol = (s, t, y, r, cor) => { caixa(s, t, y, .06, 2.4, .06, COR.aco, D); const f = i => X(s + Math.cos(i * Math.PI / 4) * r, t + Math.sin(i * Math.PI / 4) * r, y + 2.15), c = X(s, t, y + 2.75); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; D.tri(c, f(i), f(i + 1), cor, N(Math.cos(a), Math.sin(a), 2)); D.tri(c, f(i), f(i + 1), cor, N(-Math.cos(a), -Math.sin(a), -2)); } };
  const vaso = (s, t, { a = .7, h = .6, cor = '#d9cfb8', planta = 2, k: esc = .3, y = g(s, t) + .3 } = {}) => { caixa(s, t, y - .3, a, h + .3, a, cor); caixa(s, t, y + h - .02, a - .12, .04, a - .12, '#5b4634', D); if (planta >= 0) { const p = P(s, t); trees.push({ x: p[0], z: p[1], t: planta, s: esc, y: y - H(...p) + h - .15 }); } solido(s - a / 2, s + a / 2, t - a / 2, t + a / 2); };
  const arvore = (s, t, tipo = 0, esc = 1) => { const p = P(s, t); trees.push({ x: p[0], z: p[1], t: tipo, s: esc }); };
  const carro = (s, t, frente = 0) => { const p = P(s, t), a = [Math.sin(frente), Math.cos(frente)], d = N(a[0], a[1]); k.vagas.push({ x: p[0], z: p[1], h: Math.atan2(d[0], d[2]) }); }; // frente: 0 = bico para dentro do lote, em radianos para a direita
  const luz = (s, t) => heads.push(P(s, t));
  return { ...q, g, X, N, at, sheet, bar, caixa, solido, faces, bloco, laje, agua2, agua4, abobada, jan, arco, oval, porta, vitrine, toldo, tubo, risco, barra, cerca, sebe, piso, calcada, passeio, cobre, placa, mesa, guardaSol, vaso, arvore, carro, luz };
}
