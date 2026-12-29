// Derrapagem: o freio traseiro trava a roda e, com a moto virando, a traseira escapa.
// s.h é para onde a moto aponta; ela anda para h - slip. slip > 0: traseira saindo para a direita, numa curva à esquerda.
export const DRIFT = { from: 4, turn: 3.6, drag: 6.5, hold: .95, grip: 4 }; // m/s para começar; giro (rad/s); perda de velocidade (m/s²); ângulo máximo correndo (rad); rapidez com que o pneu volta a agarrar
const FRONT = .72, clamp = (v, a, b) => Math.min(Math.max(v, a), b);

/** Um passo. yaw: giro normal da curva (rad/s). Muda h, v, slip, sliding e, girando sobre a roda da frente, x e z. */
export function slide(s, { brake, gas, yaw, dt }) {
  const spin = brake && gas && s.v < DRIFT.from, on = brake && Math.abs(s.steer) > .25 && s.v > -.5 && (spin || s.v > (s.sliding ? .8 : DRIFT.from)); // spin: "zerinho", acelerando com o freio preso
  s.sliding = on; let turn = yaw * dt;
  if (on) {
    // correndo, a traseira para num ângulo de drift; perto de 35 km/h ela passa direto e completa o cavalo de pau
    const cap = s.v > 13 ? DRIFT.hold : s.v > 9 ? DRIFT.hold + (Math.PI - DRIFT.hold) * (13 - s.v) / 4 : Math.PI, side = Math.sign(s.steer);
    const grow = s.steer * DRIFT.turn * (spin ? 1.1 : 1) * clamp((cap - s.slip * side) * 4, 0, 1) * dt; turn = yaw * .5 * Math.max(0, Math.cos(s.slip)) * dt + grow; // atravessada, a moto quase não faz curva: segue reto
    if (spin) { s.v *= Math.exp(-3 * dt); s.slip *= Math.exp(-6 * dt); } else { s.slip += grow; s.v = Math.max(0, s.v - (gas ? DRIFT.drag * .5 : DRIFT.drag) * dt); }
    s.x += Math.sin(s.h) * FRONT; s.z += Math.cos(s.h) * FRONT; s.h += turn; s.x -= Math.sin(s.h) * FRONT; s.z -= Math.cos(s.h) * FRONT; return;
  }
  s.h += turn; if (!s.slip) return;
  if (Math.abs(s.slip) > Math.PI / 2 && s.v > 0) { // virada para trás: arrasta até quase parar, e então rola de ré, já apontada para o outro lado
    s.v = Math.max(0, s.v - 12 * dt); if (s.v < 1.2) { s.v *= -1; s.slip -= Math.sign(s.slip) * Math.PI; }
  } else { s.v -= s.v * Math.min(1, Math.abs(Math.sin(s.slip)) * 1.3 * dt); s.slip *= Math.exp(-DRIFT.grip * dt); if (Math.abs(s.slip) < .002) s.slip = 0; }
}
