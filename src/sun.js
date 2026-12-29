// Onde estão o sol e a lua no céu de Garibaldi (sem Three.js). Fórmulas de baixa precisão do SunCalc / Astronomy Answers: erro de poucos décimos de grau.
export const PLACE = { lat: -29.256, lon: -51.533, zone: 'America/Sao_Paulo' };
const { sin, cos, asin, atan2, tan, PI } = Math, R = PI / 180, TILT = R * 23.4397;

// do equador celeste para o mapa do jogo: x = leste, y = cima, z = sul
function toMap(days, ra, dec, { lat, lon }) {
  const H = R * (280.16 + 360.9856235 * days) + R * lon - ra, f = R * lat, up = asin(sin(f) * sin(dec) + cos(f) * cos(dec) * cos(H)), az = atan2(sin(H), cos(H) * sin(f) - tan(dec) * cos(f)); // az: a partir do sul, para oeste
  return { dir: [-sin(az) * cos(up), sin(up), cos(az) * cos(up)], elevation: up / R };
}
const ecliptic = (l, b) => [atan2(sin(l) * cos(TILT) - tan(b) * sin(TILT), cos(l)), asin(sin(b) * cos(TILT) + cos(b) * sin(TILT) * sin(l))], since = date => date.valueOf() / 864e5 - .5 + 2440588 - 2451545;

export function sunAt(date, place = PLACE) {
  const d = since(date), M = R * (357.5291 + .98560028 * d), L = M + R * (1.9148 * sin(M) + .02 * sin(2 * M) + .0003 * sin(3 * M)) + R * 102.9372 + PI;
  return toMap(d, ...ecliptic(L, 0), place);
}
export function moonAt(date, place = PLACE) {
  const d = since(date), M = R * (134.963 + 13.064993 * d), F = R * (93.272 + 13.22935 * d);
  const m = toMap(d, ...ecliptic(R * (218.316 + 13.176396 * d) + R * 6.289 * sin(M), R * 5.128 * sin(F)), place), s = sunAt(date, place).dir;
  return { ...m, lit: (1 - m.dir.reduce((a, v, i) => a + v * s[i], 0)) / 2 }; // parte iluminada: 0 nova, 1 cheia
}
/** Data de hoje em Garibaldi, na hora `hour` (0 a 24, com decimais). O Rio Grande do Sul fica em UTC-3 o ano todo. */
export function todayAt(hour, now = new Date()) { const t = new Date(now - 3 * 36e5); t.setUTCHours(0, 0, 0, 0); return new Date(+t + (hour + 3) * 36e5); }
