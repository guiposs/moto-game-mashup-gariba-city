// Empinar e a moto deitada depois do tombo. Sem Three.js: main.js pilota e desenha com isto.
// A roda da frente sobe em volta do eixo de trás. Com o acelerador aberto e o corpo puxado (Shift), ela procura um ângulo de equilíbrio; soltou, cai. Não capota sozinha: quem derruba é bater com ela no alto (queda.js).
export const EMPINA = { alvo: .86, minimo: 1.2, folga: 14, vira: .16, mola: 17, freio: 5.6, peso: 7.5, eixo: .72, roda: .345 }; // rad no equilíbrio; m/s para começar; daí em diante, quanto mais rápido, menos ela sobe; quanto a curva tira do ângulo; mola e amortecedor do equilíbrio; queda (rad/s²); meio da moto ao eixo e raio da roda (m)
export const PREMIO = { de: 25, porMetro: .4, max: 60 }; // empinada que vale dinheiro: a partir de tantos metros, R$ por metro, até tanto

/** Um passo. Muda s.emp (rad) e s.empV (rad/s); s.empD soma os metros. Devolve { bate, metros } quando a roda volta ao chão. */
export function empina(s, { puxa, gas, freio, vira = 0, up, dt }) {
  s.emp ??= 0; s.empV ??= 0; s.empD ??= 0; if (!(dt > 0)) return null;
  const pode = puxa && !freio && !s.sliding && !s.caida && s.v > EMPINA.minimo && (gas || s.emp > .1); if (!pode && !s.emp) return null;
  if (up && s.emp) s.empV += ((puxa ? .5 : -.4) - s.empV) * Math.min(1, 2 * dt); // no ar ela quase guarda o ângulo
  else if (pode) { const rapido = Math.max(0, s.v - EMPINA.folga) / 16, quer = (gas ? EMPINA.alvo * (1 - .55 * Math.min(1, rapido)) : .32) + Math.sin((s.empD + s.v * .1) * .31) * .035 - Math.abs(vira) * EMPINA.vira; s.empV += ((quer - s.emp) * EMPINA.mola - s.empV * EMPINA.freio) * dt; }
  else s.empV -= (EMPINA.peso * Math.cos(s.emp) + (freio ? 9 : 0)) * dt;
  s.emp += s.empV * dt; if (s.emp > .15) s.empD += Math.abs(s.v) * dt; if (s.emp > 0) return null;
  const r = { bate: Math.max(0, -s.empV), metros: s.empD }; s.emp = s.empV = s.empD = 0; return r;
}

/** Quanto o meio da moto anda para a frente e sobe quando ela gira `e` em volta do eixo de trás, numa ladeira de `p` rad. */
export function apoio(p, e) { const c = Math.cos(e), n = Math.sin(e), { eixo: a, roda: r } = EMPINA, f = -a + a * c + r * n, u = r + a * n - r * c; return [f * Math.cos(p) - u * Math.sin(p), f * Math.sin(p) + u * Math.cos(p)]; }

export const TOMBO = { lado: 1.24, atrito: 8.5 }; // rad com ela deitada; m/s² raspando no chão
/** A moto sem piloto, caída: escorrega e para. */
export function escorrega(s, dt) { s.v = Math.sign(s.v) * Math.max(0, Math.abs(s.v) - TOMBO.atrito * dt); s.steer *= Math.exp(-6 * dt); return Math.abs(s.v) > .6; }
