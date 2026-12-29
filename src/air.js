// Salto: a moto segue um voo livre e o chão só empurra para cima. Se o chão cai mais rápido que ela, ela voa.
export const AIR = { gravity: 9.8, droop: .05, kick: 3, look: 6 }; // m/s²; droop: folga (m) que a suspensão cobre esticando, sem a roda sair do chão; kick: impulso máximo na crista (m/s), é o que limita a altura dos saltos; look: a crista é suavizada olhando estes metros à frente

/** Aceleração (m/s²) com tudo aberto: a força cai até a velocidade máxima. */
export const thrust = (v, vmax) => Math.max(0, 9 * (1 - v / vmax));

/** Velocidade vertical (m/s) que o chão dá à moto em (x, z), andando de fato a `speed` na direção (dx, dz). No mapa as cristas são quinas secas; numa rua são curvas, então o tranco satura em AIR.kick. */
export function climb(H, x, z, dx, dz, speed) {
  if (speed < 0) { dx = -dx; dz = -dz; speed = -speed; }
  const B = .5, here = H(x, z), rate = (here - H(x - dx * B, z - dz * B)) / B * speed, ahead = (H(x + dx * AIR.look, z + dz * AIR.look) - here) / AIR.look * speed, over = rate - ahead; // rate: trecho que acabou de passar, na crista ainda vale o da rampa
  return over > 0 ? ahead + AIR.kick * Math.tanh(over / AIR.kick) : rate;
}

/** Um passo. ground: altura do chão; rate: velocidade com que ele sobe sob a moto (m/s). Muda s.y, s.vy, s.air (altura das rodas) e devolve a velocidade do tombo ao pousar (m/s) ou 0. */
export function fly(s, { ground, rate, dt }) {
  s.vy -= AIR.gravity * dt; s.free += s.vy * dt; let hit = 0;
  if (!(s.free > ground)) { if (s.hop) hit = Math.max(0, rate - s.vy); s.free = ground; s.vy = rate; s.hop = false; } // !(>) também cobre o primeiro passo, com free = NaN
  s.air = Math.max(0, s.free - ground - AIR.droop); if (s.air) s.hop = true; s.y = ground + s.air; return hit;
}

/** Ondulação da grama (m) em um ponto; o relevo desenhado é liso, isto só mexe as rodas. */
export const bumps = (x, z) => .034 * Math.sin(x * 1.25 + 1.3 * Math.sin(z * .4)) * Math.cos(z * 1.1 + Math.sin(x * .33)) + .018 * Math.sin(x * 2.9 + z * 1.7) * Math.sin(z * 3.1 - x * .8);
