// Rede de ruas em nós e trechos, para a rota da polícia, dos carros que passeiam pela cidade e do GPS. Sem Three.js.
const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const PASSO = 20, COLA = 1.2, EMENDA = 10; // m: distância entre nós, nós que viram um só e ponta solta que se liga ao nó mais perto

/** roads: as do mapa, já ajustadas. min: largura mínima (sem trilhas); b: limites do mundo { x0, x1, z0, z1 }. */
export function criaMalha(roads, { min = 5, b } = {}) {
  const fora = (x, z) => b && (x < b.x0 + 14 || x > b.x1 - 14 || z < b.z0 + 14 || z > b.z1 - 14);
  const nos = [], caixa = new Map(), K = 12, chave = (x, z) => Math.floor(x / K) + ',' + Math.floor(z / K), perto = (x, z, r) => { const out = [], n = Math.ceil(r / K), i = Math.floor(x / K), j = Math.floor(z / K); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const q of caixa.get((i + a) + ',' + (j + b)) ?? []) if (Math.hypot(q.x - x, q.z - z) <= r) out.push(q); return out; };
  const no = (x, z) => { const v = perto(x, z, COLA)[0]; if (v) return v; const q = { i: nos.length, x, z, viz: [] }, k = chave(x, z); nos.push(q); caixa.has(k) ? caixa.get(k).push(q) : caixa.set(k, [q]); return q; };
  const liga = (a, b, w, mao) => { if (a === b || a.viz.some(v => v.n === b)) return; const l = Math.hypot(a.x - b.x, a.z - b.z); a.viz.push({ n: b, l, w, mao: true, unica: mao }); b.viz.push({ n: a, l, w, mao: !mao, unica: mao }); }; // mao: dá para ir neste sentido
  for (const r of roads) if (r.w >= min) { let a = fora(...r.p[0]) ? null : no(...r.p[0]); for (let i = 1; i < r.p.length; i++) { const p = r.p[i - 1], q = r.p[i], n = Math.max(1, Math.round(hyp(p, q) / PASSO)); for (let j = 1; j <= n; j++) { const x = p[0] + (q[0] - p[0]) * j / n, z = p[1] + (q[1] - p[1]) * j / n; if (fora(x, z)) { if (a) a.corte = true; a = null; continue; } const c = no(x, z); if (a) liga(a, c, r.w, !!r.one); else c.corte = true; a = c; } } }
  for (const a of nos) if (a.viz.length < 2 && !a.corte) { const b = perto(a.x, a.z, EMENDA).filter(q => q !== a && !q.corte && !a.viz.some(v => v.n === q || v.n.viz.some(u => u.n === q))).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0]; if (b) liga(a, b, 7, false); }
  { // só a parte ligada ao centro
    const cor = new Int32Array(nos.length).fill(-1), tam = []; for (const q of nos) if (cor[q.i] < 0) { const c = tam.length, f = [q]; cor[q.i] = c; tam.push(0); while (f.length) { const a = f.pop(); tam[c]++; for (const v of a.viz) if (cor[v.n.i] < 0) { cor[v.n.i] = c; f.push(v.n); } } } const m = tam.indexOf(Math.max(...tam)); for (const q of nos) q.fora = cor[q.i] !== m;
  }
  // trecho morto: quem entra acaba sem saída (rua cortada no fim do mapa, contramão), sem contar meia-volta. beco: nó de onde só saem trechos mortos
  const curva = (a, b, c) => { const ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z; return (ux * vx + uz * vz) / (Math.hypot(ux, uz) * Math.hypot(vx, vz) || 1) > -.3; };
  for (let mudou = true; mudou;) { mudou = false; for (const a of nos) for (const v of a.viz) if (v.mao && !v.morto && (a.fora || !v.n.viz.some(u => u.mao && !u.morto && u.n !== a && curva(a, v.n, u.n)))) v.morto = mudou = true; } for (const q of nos) q.beco = !q.viz.some(v => v.mao && !v.morto);
  const mais = (x, z, h, livre) => { for (let r = 14; r < 700; r *= 1.8) { let m = null, d = Infinity; for (const q of perto(x, z, r)) { if (q.fora || livre && q.beco) continue; const e = Math.hypot(q.x - x, q.z - z), c = e + (h !== undefined && e > 2 ? (1 - Math.cos(Math.atan2(q.x - x, q.z - z) - h)) * 7 : 0); if (c < d) { d = c; m = q; } } if (m) return m; } return null; };
  return { nos, perto: mais, em: perto,
    /** Caminho mais curto de a até b ([x, z]); contra: quanto pesa andar na contramão; h: rumo de quem sai. Devolve pontos { x, z, w, unica }. */
    rota(a, b, { contra = 1.3, h } = {}) {
      const A = mais(...a, h), B = mais(...b); if (!A || !B) return []; const g = new Map([[A, 0]]), de = new Map(), feito = new Set(), fila = [[0, A]], est = q => Math.hypot(q.x - B.x, q.z - B.z);
      const poe = e => { fila.push(e); let i = fila.length - 1; while (i) { const j = (i - 1) >> 1; if (fila[j][0] <= fila[i][0]) break; [fila[i], fila[j]] = [fila[j], fila[i]]; i = j; } }, tira = () => { const t = fila[0], u = fila.pop(); if (fila.length) { fila[0] = u; let i = 0; for (;;) { let m = i; for (const j of [2 * i + 1, 2 * i + 2]) if (j < fila.length && fila[j][0] < fila[m][0]) m = j; if (m === i) break; [fila[i], fila[m]] = [fila[m], fila[i]]; i = m; } } return t; };
      while (fila.length) { const [, q] = tira(); if (feito.has(q)) continue; feito.add(q); if (q === B) break; for (const v of q.viz) { const c = g.get(q) + v.l * (v.mao ? 1 : contra); if (c < (g.get(v.n) ?? Infinity)) { g.set(v.n, c); de.set(v.n, [q, v]); poe([c + est(v.n), v.n]); } } }
      if (A !== B && !de.has(B)) return []; const out = []; for (let q = B; q;) { const d = de.get(q); out.unshift({ x: q.x, z: q.z, w: d?.[1].w ?? 7, unica: d?.[1].unica ?? false }); q = d?.[0]; } return out;
    },
    /** Passeio sem destino a partir de um nó: segue em frente e vira ao acaso, sempre na mão. */
    passeio(no, h, n, random) { const out = [{ x: no.x, z: no.z, w: 7, unica: false }]; let a = no, r = h; for (let i = 0; i < n; i++) { const op = a.viz.filter(v => v.mao && Math.cos(Math.atan2(v.n.x - a.x, v.n.z - a.z) - r) > -.3 && !v.morto); if (!op.length) break; const reto = op.map(v => [Math.cos(Math.atan2(v.n.x - a.x, v.n.z - a.z) - r) + random() * 1.1, v]).sort((p, q) => q[0] - p[0])[0][1]; r = Math.atan2(reto.n.x - a.x, reto.n.z - a.z); a = reto.n; out.push({ x: a.x, z: a.z, w: reto.w, unica: reto.unica }); } return out; } };
}
