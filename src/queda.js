// O tombo: quem estava na moto sai voando, bate no chão, escorrega, fica um instante caído e levanta. Sem Three.js; a pose está em boneco.js.
// p.queda guarda o centro do corpo (x, y, z), a velocidade e a, a volta em torno do quadril: 0 em pé, π/2 de bruços, -π/2 ou 3π/2 de costas.
export const QUEDA = { bate: 10.5, empinado: 5.5, g: 9.8, meio: .95, chao: .15, atrito: 9, deitado: 1.1, levanta: 1.3 }; // m/s contra o obstáculo que derruba (e com a moto empinada); altura do quadril em pé e deitado (m); m/s²; s no chão e para levantar

/** forca: velocidade contra o obstáculo (m/s); vx, vz: velocidade da moto; nx, nz: para onde o obstáculo empurra; baixo: carro ou mureta, que o corpo passa por cima. */
export function lanca(p, { vx, vz, nx = 0, nz = 0, baixo = false, forca, tras = false }) {
  const n = vx * nx + vz * nz, q = { fase: 'voa', t: 0, x: p.x, z: p.z, y: p.y + QUEDA.meio, a: .3, quicou: false, h: p.h };
  if (tras) Object.assign(q, { vx: vx * .8, vz: vz * .8, vy: 1.2, alvo: -Math.PI / 2 });
  else if (baixo) Object.assign(q, { livra: true, vx: vx * .6, vz: vz * .6, vy: 2.3 + Math.min(2.6, forca * .12), alvo: forca > 15 ? Math.PI * 1.5 : Math.PI / 2 }); // voa por cima; com força, dá a cambalhota
  else Object.assign(q, { vx: (vx - n * nx) * .55 - n * .17 * nx, vz: (vz - n * nz) * .55 - n * .17 * nz, vy: 1.5 + Math.min(1.5, forca * .07), alvo: -Math.PI / 2 }); // parede: volta e cai de costas
  const cai = (q.vy + Math.sqrt(q.vy ** 2 + 2 * QUEDA.g * (QUEDA.meio - QUEDA.chao))) / QUEDA.g; q.gira = (q.alvo - q.a) / cai; q.costas = q.alvo !== Math.PI / 2; p.queda = q; p.v = p.vx = p.vz = 0; return q;
}

/** Um passo. env: { chao(x, z), bate(p, r, altura) }. vivo: sem isso ninguém levanta. Devolve 'chao' ao bater, 'pe' quando começa a levantar e 'pronto' no fim. */
export function cai(p, env, dt, vivo = true) {
  const q = p.queda; if (!q || !(dt > 0)) return null; q.t += dt; let fato = null; const solta = () => { const m = { x: q.x, z: q.z }, h = env.bate(m, .3, q.livra && q.fase === 'voa' && q.t < .5 ? 9 : q.y - env.chao(q.x, q.z)); if (h) { q.x = m.x; q.z = m.z; const n = q.vx * h.nx + q.vz * h.nz; if (n < 0) { q.vx -= 1.25 * n * h.nx; q.vz -= 1.25 * n * h.nz; q.vx *= .6; q.vz *= .6; } } };
  if (q.fase === 'voa') {
    q.vy -= QUEDA.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; solta(); q.a += q.gira * dt; if ((q.a - q.alvo) * Math.sign(q.gira) > 0) q.a = q.alvo; const y = env.chao(q.x, q.z) + QUEDA.chao;
    if (q.y <= y && q.vy < 0) { q.y = y; fato = 'chao'; q.forca = -q.vy; if (!q.quicou && q.vy < -2.6) { q.quicou = true; q.vy *= -.24; q.vx *= .72; q.vz *= .72; q.gira = (q.alvo - q.a) / .14; } else { q.fase = 'rala'; q.t = 0; } }
  } else if (q.fase === 'rala') {
    const v = Math.hypot(q.vx, q.vz), k = Math.max(0, v - QUEDA.atrito * dt) / (v || 1); q.vx *= k; q.vz *= k; q.x += q.vx * dt; q.z += q.vz * dt; solta(); q.y = env.chao(q.x, q.z) + QUEDA.chao; q.a += (q.alvo - q.a) * Math.min(1, 14 * dt); if (v < .3) { q.fase = 'deitado'; q.t = 0; }
  } else if (q.fase === 'deitado') { if (vivo && q.t > QUEDA.deitado) { q.fase = 'levanta'; q.t = 0; fato = 'pe'; if (q.a > Math.PI) q.a -= 2 * Math.PI; q.de = q.a; } }
  else { const k = Math.min(1, q.t / QUEDA.levanta), e = k * k * (3 - 2 * k); q.k = e; q.a = q.de * (1 - e); q.y = env.chao(q.x, q.z) + QUEDA.chao + (QUEDA.meio - QUEDA.chao) * e; if (k >= 1) fato = 'pronto'; }
  p.x = q.x; p.z = q.z; p.y = env.chao(q.x, q.z); if (fato === 'pronto') p.queda = null; return fato;
}
