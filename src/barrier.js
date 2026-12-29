import { FONT, wallKit } from './parts.js';

const ORANGE = '#f26a1b', WHITE = '#fbf6ea', DARK = '#3a3d42', LAMP = '#ffb52e', STEP = 3;

/** Fim do mapa: barreira de obra nas ruas e tela laranja no resto. k: ferramentas de world.js { B, D, H, bounds, roads, nearRoad, solids, free, floor } */
export function buildBarriers(k) {
  const { B, D, H, bounds: b, roads, nearRoad, solids, free, floor } = k, { plate, text, edge } = wallKit(k), done = [];
  const sides = [[[b.x0, b.z0], [b.x1, b.z0], [0, 1]], [[b.x1, b.z0], [b.x1, b.z1], [-1, 0]], [[b.x1, b.z1], [b.x0, b.z1], [0, -1]], [[b.x0, b.z1], [b.x0, b.z0], [1, 0]]]; // n: para dentro do mapa
  for (const [a, c, n] of sides) {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]), u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], at = (s, t) => [a[0] + u[0] * s + n[0] * t, a[1] + u[1] * s + n[1] * t], gaps = [];
    for (const r of roads) if (r.w >= 4) for (let i = 1; i < r.p.length; i++) {
      const p = r.p[i - 1], q = r.p[i], d0 = (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1] - 1, d1 = (q[0] - a[0]) * n[0] + (q[1] - a[1]) * n[1] - 1; if (d0 > 0 === d1 > 0) continue;
      const t = d0 / (d0 - d1), s = (p[0] + (q[0] - p[0]) * t - a[0]) * u[0] + (p[1] + (q[1] - p[1]) * t - a[1]) * u[1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), slant = Math.max(.35, Math.abs((q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1]) / l);
      if (s > 0 && s < L) gaps.push([s, Math.min(22, r.w / slant + 5)]);
    }
    for (const [s, w] of gaps) works(s, w);
    // tela: poste a cada 3 m e malha laranja entre eles
    let last = null; for (let s = 0; s <= L; s += STEP) { const q = at(s, -.2), ok = free(...q) && gaps.every(g => Math.abs(g[0] - s) > g[1] / 2); if (ok) { D.box(q[0], H(...q) - .1, q[1], u, .07, 1.35, .07, DARK); if (last) net(last, q); } last = ok ? q : null; }
    function net(p, q) { for (const [y, h] of [[.18, .1], [.42, .1], [.66, .1], [.9, .1], [1.08, .12]]) for (const m of [1, -1]) D.quad([p[0], H(...p) + y, p[1]], [q[0], H(...q) + y, q[1]], [q[0], H(...q) + y + h, q[1]], [p[0], H(...p) + y + h, p[1]], ORANGE, [n[0] * m, 0, n[1] * m]); }
    function works(s0, w) {
      if (done.some(q => Math.hypot(q[0] - at(s0, 0)[0], q[1] - at(s0, 0)[1]) < 4)) return; done.push(at(s0, 0));
      const y = (s, t) => { const q = at(s, t); return H(...q) + floor(...q); }, count = Math.max(2, Math.round(w / 2.1)), size = w / count;
      for (let i = 0; i < count; i++) { // blocos de concreto pintados em faixas, encostados
        const s = s0 - w / 2 + (i + .5) * size, q = at(s, .5), g = y(s, .5) - .08; B.box(...[q[0], g, q[1]], u, size - .06, .32, .62, WHITE);
        for (let j = 0; j < 4; j++) { const e = at(s + (j - 1.5) * (size - .06) / 4, .5); B.box(e[0], g + .32, e[1], u, (size - .06) / 4, .6, .3, (i * 4 + j) % 2 ? WHITE : ORANGE); }
        if (i % 2 === 0) { B.box(q[0], g + .92, q[1], u, .1, .1, .1, DARK); B.box(q[0], g + 1.02, q[1], u, .2, .22, .14, LAMP); }
      }
      solids.push([at(s0 - w / 2, .2), at(s0 + w / 2, .2), at(s0 + w / 2, .82), at(s0 - w / 2, .82)]);
      // cavalete com a placa, atrás dos blocos, virado para quem chega
      const p = at(s0, -.5), g = y(s0, .3), e = edge(at(s0 - 1.7, -.45), at(s0 + 1.7, -.45), n);
      for (const m of [-1.45, 1.45]) { const q = at(s0 + m, -.5); B.box(q[0], g - .3, q[1], u, .1, 2.9, .1, DARK); } B.box(p[0], g + 1.35, p[1], u, 3.4, 1.2, .08, ORANGE);
      plate(e, 1.7, g + 1.38, .02, 3.3, 1.14, text(3.3, 1.14, 512, (c, x, h) => { c.fillStyle = '#f7a823'; c.fillRect(0, 0, x, h); c.strokeStyle = '#1d1d1d'; c.lineWidth = 9; c.strokeRect(9, 9, x - 18, h - 18); c.fillStyle = '#1d1d1d'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${h * .34}px ${FONT}`; c.fillText('RUA EM OBRAS', x / 2, h * .36, x * .88); c.font = `800 ${h * .2}px ${FONT}`; c.fillText('TRECHO INTERDITADO', x / 2, h * .7, x * .86); }), 1);
      for (const [m, t] of [[-.42, 2.3], [-.15, 2.9], [.15, 2.9], [.42, 2.3]]) { const s = s0 + m * w, q = at(s, t), h = y(s, t) - .02; D.box(q[0], h, q[1], u, .42, .05, .42, DARK); for (const [k0, d, v, col] of [[.05, .28, .2, ORANGE], [.25, .2, .16, WHITE], [.41, .13, .2, ORANGE]]) D.box(q[0], h + k0, q[1], u, d, v, d, col); }
    }
  }
  return done;
}
