import { wallKit } from './parts.js';
import { HALF } from './centro.js';

// Casas e mobiliário do centro histórico. Modelo próprio, olhando fotos públicas da rua (nenhuma entra no jogo). O plano (quem fica onde) está em centro.js.
// Campos da casa: f altura dos andares; g, u, cg, cu vãos (principal e esquina chanfrada); top platibanda ou eave beiral; crest [posição, largura, altura, forma]; pil pilastras; orn ornatos; awn toldo; marq marquise.
export const RUA_COR = { iron: '#26282b', bench: '#8a5a38', pot: '#3a3a3d', leaf: '#4f8a3c', table: '#7a4b2c', sun: '#efe3c8', piso: '#c3c0b8', guia: '#dcb43a' };
const C = RUA_COR, GLASS = '#a5dcee', GLASS2 = '#8ccbe2', SHOP = '#8ccbe3', FLOR = ['#e8447a', '#f07aa8', '#d92f4b', '#ff9cc0'];

/** k: ferramentas de world.js { B, D, H, scene, flat, solids, street(aresta) } */
export function buildCasa(k, b) {
  const { B, D, H, flat, street } = k, { at, sheet, bar, text, plate } = wallKit(k), c = b.casa;
  const mid = [0, 1].map(i => b.p.reduce((s, q) => s + q[i], 0) / b.p.length), edges = b.edges.map(e => ({ ...e, a: e.c, c: e.a, u: e.u.map(v => -v) })), out = edges.filter(e => e.l > .9 && street(e)); // s cresce para a direita de quem olha da rua
  const face = e => (e.n[0] * (c.mid[0] - mid[0]) + e.n[1] * (c.mid[1] - mid[1])) * e.l, main = (out.length ? out : edges).reduce((x, e) => face(e) > face(x) ? e : x);
  const cut = c.cut && out.filter(e => e !== main && Math.abs(e.n[0] * main.n[0] + e.n[1] * main.n[1]) < .97 && e.l < c.cut + 2).sort((x, y) => Math.abs(x.l - c.cut) - Math.abs(y.l - c.cut))[0];
  const y0 = (H(...main.a) + H(...main.c)) / 2 + .34, low = Math.min(...b.p.map(q => H(...q))) - .6, T = y0 + c.f.reduce((s, h) => s + h, 0), N = e => [e.n[0], 0, e.n[1]];

  for (const e of edges) sheet(e, 0, e.l, low, T, 0, c.wall);
  flat(B, b.p, T, c.trim); if (c.frontao) chalet(); else if (c.roof) hip(c.eave ?? -.35, c.eave ? 2.4 : 1.9);

  if (c.f.length > 2) for (const e of edges) if (!out.includes(e) && e.l > 4) for (let i = 0, y = y0, n = e.l / 3.4 | 0; i < c.f.length; y += c.f[i++]) if (i) for (let j = 0; j < n; j++) vao(e, (j + .5) * e.l / n, 'w', e.l / n, y, c.f[i], i); // laterais dos prédios altos, à vista por cima dos vizinhos
  for (const e of out) {
    const pat = e === main ? [c.g, c.u] : e === cut ? [c.cg, c.cu] : [c.g[0] === 'a' ? 'aaaaaa' : 'wwswwwsw', 'wwwwwwww'], ends = [0, e.l];
    sheet(e, 0, e.l, low, y0 + .5, .04, c.base);
    let y = y0; c.f.forEach((h, i) => {
      const p = pat[Math.min(i, 1)] ?? 'w', want = e === main || e === cut ? p.length : Math.round(e.l / 3), n = Math.min(want, Math.max(1, e.l / 1.65 | 0)), w = e.l / n; if (e.l < 1.7) return;
      for (let j = 0; j < n; j++) vao(e, (j + .5) * w, p[j % p.length], w, y, h, i); y += h;
      if (i < c.f.length - 1) { bar(e, e.l / 2, y - .12, e.l, .2, .12, c.trim); if (c.orn) bar(e, e.l / 2, y + .08, e.l, .07, .2, c.trim); }
      if (!i && c.pil) for (let j = 0; j <= n; j += e === main && n > 3 ? 2 : 1) ends.splice(-1, 0, j * w);
    });
    if (c.pil) for (const s of new Set(ends.map(s => Math.min(e.l - .2, Math.max(.2, s))))) { bar(e, s, low, .36, T - low, .11, c.trim); bar(e, s, T - .55, .46, .2, .17, c.trim); bar(e, s, low, .44, y0 + .7 - low, .15, c.base); }
    if (c.quoin) for (const s of [.24, e.l - .24]) for (let i = 0, v = y0; v < T - .5; v += .42) bar(e, s, v, i++ % 2 ? .3 : .5, .36, .08, c.trim);
    if (c.awn) toldo(e, y0 + 3.15); if (c.marq) { bar(e, e.l / 2, y0 + 3.3, e.l - .3, .24, 1.35, c.marq); B.quad(at(e, .15, y0 + 3.3), at(e, e.l - .15, y0 + 3.3), at(e, e.l - .15, y0 + 3.3, 1.35), at(e, .15, y0 + 3.3, 1.35), c.marq, [0, -1, 0]); }
    if (c.eave) { B.quad(at(e, 0, T - .06), at(e, e.l, T - .06), at(e, e.l, T - .06, c.eave), at(e, 0, T - .06, c.eave), c.trim, [0, -1, 0]); if (c.orn) dentes(e, T - .3); } else parapeito(e);
  }
  if (c.caixa) for (const e of out) { for (const s of [.12, e.l - .12]) bar(e, s, y0 + c.f[0], .24, T - y0 - c.f[0], .45, c.trim); for (const v of [y0 + c.f[0] - .15, T - .1]) bar(e, e.l / 2, v, e.l, .24, .45, c.trim); }

  // ---------- vãos ----------
  function vao(e, s, kind, bay, y, h, floor) {
    if (kind === 'x') return; const ground = H(at(e, s, 0)[0], at(e, s, 0)[2]) + .32, D0 = (s0, s1, a, z, off, color) => sheet(e, s0, s1, a, z, off, color, D);
    const door = /[dabg]/.test(kind) && !(kind === 'a' && floor), wide = kind === 's' ? Math.min(3.2, bay - .55) : kind === 'v' ? bay - .3 : kind === 'a' ? Math.min(1.7, bay - .6) : kind === 'g' ? Math.min(2.2, bay - .6) : Math.min(door ? 1.25 : 1.1, bay - .5), w = wide / 2, arch = kind === 'a' || c.arc && floor && kind !== 'x';
    const top = y + (kind === 's' ? Math.min(2.95, h - .8) : Math.min(floor ? 2.65 : 3.05, h - .65)) - (arch ? .25 : 0), sill = door ? floor ? y + .05 : Math.min(ground, y + .7) : kind === 's' ? Math.max(y + .45, ground + .3) : kind === 'v' ? y + .95 : Math.max(y + .9, ground + .7);
    const glass = kind === 's' && !c.n ? SHOP : GLASS; // nas casas históricas, cortina em vez de prateleira
    // vidro ou folha, caixilho e moldura
    if (kind === 'd') { D0(s - w, s + w, sill, top - .55, .05, c.wood); D0(s - w, s + w, top - .55, top, .05, GLASS2); for (const q of [-1, 1]) for (const [a, z] of [[.15, .8], [.95, top - .7 - sill]]) bar(e, s + q * w / 2, sill + a, w * .68, z - a, .03, c.trim, .05, D); }
    else D0(s - w, s + w, sill, top, .05, glass);
    if (arch) for (let i = 0; i < 8; i++) { const P = (t, r, off) => at(e, s - Math.cos(t * Math.PI / 8) * r, top + Math.sin(t * Math.PI / 8) * r * .8, off); D.tri(at(e, s, top, .05), P(i, w, .05), P(i + 1, w, .05), glass, N(e)); D.quad(P(i, w, .1), P(i + 1, w, .1), P(i + 1, w + .14, .1), P(i, w + .14, .1), c.trim, N(e)); }
    if (kind !== 'd') { const m = kind === 's' || kind === 'v' ? Math.max(2, Math.round(wide / 1.1)) : 2; for (let i = 1; i < m; i++) bar(e, s - w + wide * i / m, sill, .06, top - sill, .04, c.wood, .05, D); if (kind !== 'v') bar(e, s, top - .5, wide, .06, .04, c.wood, .05, D); if (door) D0(s - w, s + w, sill, sill + .55, .07, c.wood); }
    for (const q of [-1, 1]) bar(e, s + q * (w + .07), sill, .14, top - sill, .1, c.trim, 0, D); if (!arch) bar(e, s, top, wide + .28, .15, .1, c.trim, 0, D); if (!door) bar(e, s, sill - .12, wide + .36, .12, .18, c.trim, 0, D);
    if (kind === 'z') for (const q of [-1, 1]) { bar(e, s + q * (w + .42), sill, .54, top - sill, .06, c.wood, .02, D); for (let v = sill + .12; v < top - .1; v += .16) bar(e, s + q * (w + .42), v, .42, .05, .02, c.trim, .08, D); }
    if (c.orn && kind !== 's' && kind !== 'v') { const v = top + (arch ? w * .8 + .2 : .28); bar(e, s, v, wide + .5, .1, .24, c.trim, 0, D); if (floor || c.f.length === 1) { D.tri(at(e, s - w - .2, v + .1, .12), at(e, s + w + .2, v + .1, .12), at(e, s, v + .45, .12), c.trim, N(e)); } }
    if (kind === 'b') sacada(e, s, wide + .9, y);
  }
  function sacada(e, s, w, y) {
    const stone = c.rail === 'pedra', color = stone ? c.trim : c.rail ?? C.iron, d = .85, g = stone ? .24 : .13, t = stone ? .11 : .03, P = (q, o) => at(e, s + q, y - .1, o);
    bar(e, s, y - .1, w, .14, d, c.trim); D.quad(P(-w / 2, 0), P(w / 2, 0), P(w / 2, d), P(-w / 2, d), c.trim, [0, -1, 0]); for (const q of [-1, 1]) bar(e, s + q * (w / 2 - .25), y - .45, .16, .35, .4, c.trim, 0, D);
    for (let x = -w / 2 + .05; x < w / 2; x += g) bar(e, s + x, y + .04, t, .86, t, color, d - .1, D); for (const q of [-1, 1]) for (let o = .1; o < d - .1; o += g) bar(e, s + q * (w / 2 - .05), y + .04, t, .86, t, color, o, D);
    const r = stone ? .16 : .06; bar(e, s, y + .9, w, .08, r, color, d - .1 - r / 4, D); for (const q of [-1, 1]) bar(e, s + q * (w / 2 - .05), y + .9, r, .08, d - .05, color, 0, D);
  }

  // ---------- coroamento ----------
  function dentes(e, y) { for (let s = .2; s < e.l; s += .38) bar(e, s, y, .18, .16, .16, c.trim, 0, D); }
  function parapeito(e) {
    const h = c.top, Y = T + h; bar(e, e.l / 2, T - .16, e.l + .1, .2, .3, c.trim); bar(e, e.l / 2, T + .04, e.l + .16, .1, .42, c.trim); if (c.orn) dentes(e, T - .34);
    if (c.vaz) { for (let s = .3; s < e.l; s += .3) bar(e, s, T + .14, .13, h - .3, .13, c.trim, -.18); } else { sheet(e, 0, e.l, T, Y, .02, c.wall); B.quad(at(e, 0, T, -.22), at(e, e.l, T, -.22), at(e, e.l, Y, -.22), at(e, 0, Y, -.22), c.wall, N(e).map(v => -v)); for (const s of [0, e.l]) B.quad(at(e, s, T, -.22), at(e, s, T, .02), at(e, s, Y, .02), at(e, s, Y, -.22), c.wall, [e.u[0] * (s ? 1 : -1), 0, e.u[1] * (s ? 1 : -1)]); }
    bar(e, e.l / 2, Y - .08, e.l + .06, .14, .34, c.trim, -.25);
    if (c.deco) for (const s of [.12, .3, .7, .88]) for (const q of [-.3, 0, .3]) bar(e, e.l * s + q, T - .5, .14, h + .75, .1, c.wood);
    const crests = c.crest?.filter(q => q[0] === 'c' ? e === (cut || main) : e === main) ?? [];
    if (c.orelha) crests.push([.06, 1.1, .7, 'arch'], [.94, 1.1, .7, 'arch'], [.5, 1.1, .7, 'arch']);
    for (const [pos, w0, hc, form] of crests) {
      const w = Math.min(w0, e.l - .3), s = Math.min(e.l - w / 2, Math.max(w / 2, pos === 'c' ? e.l / 2 : e.l * pos)), n = form === 'arch' ? 10 : 2, rise = t => form === 'arch' ? hc * (.25 + .75 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))) : hc * (1 - Math.abs(2 * t - 1));
      if (form === 'step') { bar(e, s, Y, w, hc * .55, .26, c.wall, -.22); bar(e, s, Y + hc * .55, w * .55, hc * .45, .26, c.wall, -.22); bar(e, s, Y + hc * .5, w + .1, .1, .34, c.trim, -.25); bar(e, s, Y + hc, w * .6, .1, .34, c.trim, -.25); continue; }
      for (let i = 0; i < n; i++) { const a = i / n, z = (i + 1) / n, P = (t, y, off) => at(e, s + (t - .5) * w, y, off), ya = Y + rise(a), yz = Y + rise(z);
        for (const [off, q] of [[.05, 1], [-.22, -1]]) B.quad(P(a, Y - .1, off), P(z, Y - .1, off), P(z, yz, off), P(a, ya, off), c.wall, N(e).map(v => v * q)); B.quad(P(a, ya, -.25), P(z, yz, -.25), P(z, yz, .14), P(a, ya, .14), c.trim, [0, 1, 0]); B.quad(P(a, ya, .14), P(z, yz, .14), P(z, yz - .16, .14), P(a, ya - .16, .14), c.trim, N(e)); }
      if (c.text && /^\d+$/.test(c.text) && crests[0][0] === pos) letras(e, s, Y + .1, w * .5, hc * .5); else if (hc > .9 && c.orn) { bar(e, s, Y + hc * .2, .5, .5, .06, c.trim, .05); bar(e, s, Y + hc * .2 + .08, .34, .34, .08, c.wall, .05); }
    }
    if (c.urns) for (const s of [.25, e.l - .25]) vaso(...at(e, s, Y + .06, -.08), [[.16, 0], [.08, .18], [.24, .42], [.2, .56], [.05, .8]], c.trim, B);
    if (c.text && !/^\d+$/.test(c.text) && (e === (cut || main) || c.painel && e === main)) c.caixa ? letras(e, e.l * .2, T - c.f[1] * .72, Math.min(e.l * .32, 3.6), 1.5) : letras(e, e.l / 2, T + .2, Math.min(e.l * .8, 4.6), Math.min(.62, h * .6));
  }
  function letras(e, s, y, w, h) { h = Math.max(h, .5); const script = c.caixa; plate(e, s, y + h / 2, script ? .12 : .07, w, h, text(w, h, 384, (g, W, Q) => { g.fillStyle = script ? '#c79a35' : '#6a5a48'; g.textAlign = 'center'; g.textBaseline = 'middle'; let q = Q * .95; do g.font = `${script ? 'italic 700' : 700} ${q--}px ${script ? '"Snell Roundhand","Brush Script MT",' : ''}Georgia,serif`; while (g.measureText(c.text).width > W * .94); g.fillText(c.text, W / 2, Q / 2); }), 1); }
  function vaso(x, y, z, prof, color, batch) { torno(batch, x, y, z, prof, color, 6); }

  // ---------- telhados e toldo ----------
  function hip(ov, rise) { // cada canto do contorno sobe até a cumeeira: vale para lote torto e esquina chanfrada
    const { o } = b, L = Math.max(0, o.hl - o.hw), P = q => { const d = Math.hypot(q[0] - mid[0], q[1] - mid[1]), v = [mid[0] + (q[0] - mid[0]) * (1 + ov * 1.3 / d), mid[1] + (q[1] - mid[1]) * (1 + ov * 1.3 / d)], s = Math.max(-L, Math.min(L, (v[0] - o.x) * o.u[0] + (v[1] - o.z) * o.u[1])); return [[v[0], T + .06, v[1]], [o.x + o.u[0] * s, T + rise, o.z + o.u[1] * s]]; };
    for (const e of edges) { const [a, ra] = P(e.a), [z, rz] = P(e.c), n = [e.n[0], 1, e.n[1]]; Math.hypot(ra[0] - rz[0], ra[2] - rz[2]) < .01 ? B.tri(a, z, ra, c.roof, n) : B.quad(a, z, rz, ra, c.roof, n); }
    if (c.attic) for (let s = 1; s < main.l; s += main.l / 5) D.quad(...[[-.3, 0], [.3, 0], [.3, .35], [-.3, .35]].map(([q, h]) => at(main, s + q, T - .62 + h, .05)), '#4b3a30', N(main));
  }
  function chalet() { // telhado de duas águas com a empena para a rua
    const e = main, l = e.l, R = T + l * .36, o = .9, P = (s, off, y) => at(e, s, y, off), back = -13, drop = o * .72;
    for (const off of [0, back]) B.tri(P(0, off, T), P(l, off, T), P(l / 2, off, R), c.wall, N(e).map(v => off ? -v : v));
    for (const [s0, q] of [[-o, -1], [l + o, 1]]) for (const v of [1, -1]) B.quad(P(s0, o, T - drop + .1), P(l / 2, o, R + .1), P(l / 2, back, R + .1), P(s0, back, T - drop + .1), v > 0 ? c.roof : c.trim, [e.u[0] * q * .5 * v, v, e.u[1] * q * .5 * v]);
    for (const [s0] of [[-o], [l + o]]) B.quad(P(s0, o + .02, T - drop - .15), P(l / 2, o + .02, R - .15), P(l / 2, o + .02, R + .14), P(s0, o + .02, T - drop + .14), c.trim, N(e));
    bar(e, l / 2, T + .1, 2.2, 1.5, .08, c.trim); sheet(e, l / 2 - .95, l / 2 + .95, T + .2, T + 1.5, .1, GLASS2, D); for (const q of [-1, 1]) bar(e, l / 2 + q * l * .26, T - .05, .18, l * .17, .1, c.trim); bar(e, l / 2, T - .08, l, .2, .12, c.trim);
  }
  function toldo(e, y) { const [a, z] = [.25, e.l - .25]; for (const q of [1, -1]) { B.quad(at(e, a, y, .05), at(e, z, y, .05), at(e, z, y - .5, 1.15), at(e, a, y - .5, 1.15), c.awn, [e.n[0] * .4 * q, q, e.n[1] * .4 * q]); B.quad(at(e, a, y - .5, 1.15), at(e, z, y - .5, 1.15), at(e, z, y - .75, 1.15), at(e, a, y - .75, 1.15), c.awn, N(e).map(v => v * q)); } }
}

/** Peça torneada: prof = [[raio, altura], ...], de baixo para cima. */
export function torno(batch, x, y, z, prof, color, n = 8) {
  const P = (i, [r, h]) => [x + Math.cos(i * 2 * Math.PI / n) * r, y + h, z + Math.sin(i * 2 * Math.PI / n) * r];
  for (let i = 0; i < n; i++) { const a = (i + .5) * 2 * Math.PI / n, v = [Math.cos(a), 0, Math.sin(a)]; for (let j = 1; j < prof.length; j++) batch.quad(P(i, prof[j - 1]), P(i + 1, prof[j - 1]), P(i + 1, prof[j]), P(i, prof[j]), color, [v[0], (prof[j - 1][0] - prof[j][0]) / Math.max(.01, prof[j][1] - prof[j - 1][1]), v[2]]); batch.tri(P(i, prof.at(-1)), P(i + 1, prof.at(-1)), [x, y + prof.at(-1)[1], z], color, [0, 1, 0]); }
}

/** Peças de mobiliário; o = { x, y, z, u, t }: lugar, direção e lado da rua. */
export function moveis({ B, D, solids, heads }) {
  const block = (o, a, b, y, sx, h, sz, color, batch = B) => batch.box(o.x + o.u[0] * a - o.u[1] * b, o.y + y, o.z + o.u[1] * a + o.u[0] * b, o.u, sx, h, sz, color), hit = (o, a, b) => solids.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [o.x + o.u[0] * a * i - o.u[1] * b * j, o.z + o.u[1] * a * i + o.u[0] * b * j]));
  const flores = (x, y, z, r, i) => { torno(D, x, y, z, [[r * .5, -.18], [r, .02], [r * .9, .16], [r * .3, .3]], C.leaf, 6); for (let j = 0; j < 7; j++) { const a = j * 2.4 + i; D.box(x + Math.cos(a) * r * .8, y + .02 + (j % 3) * .09, z + Math.sin(a) * r * .8, [Math.cos(a), Math.sin(a)], .13, .12, .13, FLOR[(i + j) % 4]); } };
  const banco = o => { const v = Math.sign(o.t); for (const a of [-.65, .65]) { block(o, a, 0, 0, .07, .42, .42, C.iron); block(o, a, -.2 * v, .42, .06, .45, .05, C.iron); } for (const b of [-.17, -.02, .13]) block(o, 0, b * v, .42, 1.7, .05, .12, C.bench); for (const y of [.58, .74]) block(o, 0, -.17 * v, y, 1.7, .11, .04, C.bench); hit(o, .85, .25); }; // encosto para a pista
  const vaso = (o, i) => { torno(B, o.x, o.y, o.z, [[.26, 0], [.46, .3], [.5, .62], [.44, .66]], C.pot, 10); torno(B, o.x, o.y, o.z, [[.4, .62], [.5, .9], [.3, 1.25], [.05, 1.4]], C.leaf, 7); for (let j = 0; j < 14; j++) { const a = j * 2.4, r = .5 - (j % 5) * .06; D.box(o.x + Math.cos(a) * r, o.y + .78 + (j % 5) * .11, o.z + Math.sin(a) * r, [Math.cos(a), Math.sin(a)], .17, .13, .17, FLOR[(i + (j & 1)) % 4]); } hit(o, .42, .42); };
  const poste = (o, n) => { // ferro, lanterna e dois cestos de flores
    const { x, y, z, u } = o;
    torno(B, x, y, z, [[.2, 0], [.2, .12], [.13, .22], [.13, .7], [.09, .8], [.055, .95], [.045, 3.35], [.09, 3.42], [.13, 3.55]], C.iron);
    torno(B, x, y, z, [[.11, 3.55], [.2, 4.02]], '#fff2b8', 6); torno(B, x, y, z, [[.27, 4.02], [.17, 4.2], [.05, 4.3], [.03, 4.48]], C.iron, 6); heads.push([x, z]);
    block(o, 0, 0, 2.75, 1.1, .05, .05, C.iron); for (const q of [-1, 1]) { block(o, q * .5, 0, 2.5, .02, .27, .02, C.iron, D); flores(x + u[0] * .5 * q, y + 2.35, z + u[1] * .5 * q, .27, n + q); }
    hit(o, .16, .16);
  };
  return { block, hit, flores, banco, vaso, poste };
}

/** Postes, bancos, mesas, floreiras, lixeiras e o portão ao lado da Casa Déco. k: { B, D, H, solids, heads, floor(x, z): altura do piso, free(x, z): é calçada? } */
export function buildMobilia(k, { C: axis, houses, gates }) {
  const { B, D, H, solids, free } = k, { block, hit, banco, vaso, poste } = moveis(k), TOPO = .3, put = [];
  const spot = (s, t, r) => { const [x, z] = axis.P(s, t); return [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => free(x + a, z + b)) && put.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + r) ? (put.push([x, z, r]), { x, z, y: H(x, z) + TOPO, u: axis.dir(s), t }) : null; };
  let n = 0;

  for (const w of [-1, 1]) for (let s = w > 0 ? 31 : 39; s < axis.l - 4; s += 16) { // poste de ferro com lanterna e dois cestos de flores
    const o = [0, 2, -2, 4].map(d => spot(s + d, w * (HALF + .5), .25)).find(Boolean); if (!o) continue; poste(o, n++);
  }
  const mesa = (o, sun) => { // mesa de piquenique com os dois bancos presos
    block(o, 0, 0, .72, 1.6, .06, .7, C.table); for (const b of [-.62, .62]) block(o, 0, b, .42, 1.6, .05, .26, C.table); for (const a of [-.55, .55]) { block(o, a, 0, 0, .08, .72, .1, C.table); block(o, a, 0, .34, .07, .08, 1.4, C.table); for (const b of [-.62, .62]) block(o, a, b, 0, .08, .42, .08, C.table); } hit(o, .8, .75);
    if (sun) { torno(B, o.x, o.y, o.z, [[.03, .7], [.03, 2.6]], C.bench, 6); torno(B, o.x, o.y, o.z, [[1.35, 2.15], [.05, 2.75]], C.sun, 8); for (let i = 0; i < 8; i++) { const P = a => [o.x + Math.cos(a * Math.PI / 4) * 1.35, o.y + 2.15, o.z + Math.sin(a * Math.PI / 4) * 1.35]; B.tri(P(i), P(i + 1), [o.x, o.y + 2.72, o.z], C.sun, [0, -1, 0]); } }
  };
  const cafe = o => { torno(B, o.x, o.y, o.z, [[.2, 0], [.03, .05], [.03, .7], [.34, .71], [.34, .75]], C.iron); for (const q of [-1, 1]) { block(o, q * .62, 0, .43, .4, .05, .4, C.bench); block(o, q * .8, 0, .48, .04, .42, .38, C.bench); for (const a of [.46, .78]) for (const b of [-.16, .16]) block(o, q * a, b, 0, .035, .43, .035, C.iron, D); } hit(o, .8, .3); };
  const lixo = o => { torno(B, o.x, o.y, o.z, [[.04, 0], [.04, .35], [.2, .36], [.24, .9]], C.iron); hit(o, .2, .2); };

  const perto = id => houses.filter(h => h.casa.id === id).map(h => h.casa), deco = perto('deco')[0]; mesaEm(deco.s - 2.6, true); mesaEm(deco.s + 1.8, false);
  function mesaEm(s, sun) { const o = spot(s, deco.side * (HALF + 1.25), .7); if (o) mesa(o, sun); }
  for (const id of ['luna', 'forh', 'galeria', 'nehme', 'rosa', 'amarelo', 'antonio', 'bellini']) for (const h of perto(id)) for (const d of [-2.6, 2.2]) { const o = spot(h.s + d, h.side * (HALF + 1.3), .5); if (o) cafe(o); } // cadeiras: o lugar exato é dedução
  for (const w of [-1, 1]) for (let s = w > 0 ? 35 : 43, i = 0; s < axis.l - 4; s += 5.3, i++) { const [f, r, t] = [[banco, .5, .95], [vaso, .5, .8], null, [banco, .5, .95], [lixo, .3, .5], null][i % 6] ?? []; const o = f && spot(s, w * (HALF + t), r); if (o) f(o, i); }

  for (const g of gates) { // portão de ferro no vão
    const [a, b] = [g.s, g.e].map(s => axis.P(s, g.side * (HALF + 3.3))), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = t => [a[0] + u[0] * t, a[1] + u[1] * t];
    for (let t = .1; t < l; t += .15) { const [x, z] = at(t); D.box(x, H(x, z) + .3, z, u, .035, 2.1 + .35 * Math.sin(Math.PI * t / l), .035, C.iron); } for (const y of [.5, 2.1]) { const [x, z] = at(l / 2); D.box(x, H(x, z) + y, z, u, l, .06, .05, C.iron); }
    solids.push([a, b, [b[0] - u[1] * .2, b[1] + u[0] * .2], [a[0] - u[1] * .2, a[1] + u[0] * .2]]);
  }
}
