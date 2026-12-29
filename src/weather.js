// Clima atual, do Open-Meteo (gratuito, sem chave, CC BY 4.0). Sem Three.js.
import { PLACE } from './sun.js';
const q = new URLSearchParams({ latitude: PLACE.lat, longitude: PLACE.lon, current: 'temperature_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m', hourly: 'precipitation', past_hours: 3, forecast_hours: 1, timezone: PLACE.zone });
const URL_ = 'https://api.open-meteo.com/v1/forecast?' + q, clamp = v => Math.min(1, Math.max(0, v));

// Código WMO → [nome, intensidade mínima da chuva 0..1, neblina 0..1]
const CODES = { 0: ['Céu limpo'], 1: ['Quase limpo'], 2: ['Parcialmente nublado'], 3: ['Nublado'], 45: ['Neblina', 0, 1], 48: ['Neblina', 0, 1], 51: ['Garoa fraca', .15], 53: ['Garoa', .25], 55: ['Garoa forte', .35], 56: ['Garoa gelada', .2], 57: ['Garoa gelada', .35],
  61: ['Chuva fraca', .35], 63: ['Chuva', .6], 65: ['Chuva forte', .95], 66: ['Chuva gelada', .4], 67: ['Chuva gelada', .8], 71: ['Neve fraca', .2], 73: ['Neve', .3], 75: ['Neve forte', .5], 77: ['Neve', .2], 80: ['Pancadas de chuva', .45], 81: ['Pancadas de chuva', .65], 82: ['Pancadas fortes', 1], 85: ['Neve', .3], 86: ['Neve forte', .5], 95: ['Trovoada', .7], 96: ['Trovoada com granizo', .85], 99: ['Trovoada com granizo', 1] };

/** Resposta da API → o que o jogo usa. cover, rain, fog, wet: 0..1; wind: m/s [para leste, para sul]. */
export function readWeather({ current: c, hourly }) {
  const [label, least = 0, fog = 0] = CODES[c.weather_code] ?? ['Tempo indefinido'], rain = least && clamp(Math.max(least, c.precipitation * 4 / 12)); // mm em 15 min → 12 mm/h já é chuva forte
  const past = (hourly?.precipitation ?? []).slice(-4).reduce((s, mm, i, a) => s + (mm ?? 0) * (i + 1) / a.length, 0), a = c.wind_direction_10m * Math.PI / 180, v = c.wind_speed_10m / 3.6;
  return { label, rain, fog, storm: c.weather_code >= 95, cover: Math.max(c.cloud_cover / 100, rain ? .9 : 0), wet: rain ? clamp(.6 + rain) : clamp(past / 2), wind: [-Math.sin(a) * v, Math.cos(a) * v], temp: Math.round(c.temperature_2m) };
}
export async function fetchWeather() {
  const r = await fetch(URL_, { signal: AbortSignal.timeout(8000), referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('clima: ' + r.status); return readWeather(await r.json());
}
const calm = { rain: 0, fog: 0, storm: false, wet: 0, wind: [1, 1.5], temp: null };
/** Climas escolhidos à mão (tecla T ou ?clima=). */
export const PRESETS = { sol: { ...calm, label: 'Sol', cover: .3 }, nublado: { ...calm, label: 'Nublado', cover: 1 }, chuva: { ...calm, label: 'Chuva', cover: 1, rain: .7, wet: 1, wind: [2, 3] }, trovoada: { ...calm, label: 'Trovoada', cover: 1, rain: 1, wet: 1, storm: true, wind: [5, 5] }, neblina: { ...calm, label: 'Neblina', cover: .8, fog: 1, wet: .3 }, molhado: { ...calm, label: 'Depois da chuva', cover: .45, wet: 1 } };
