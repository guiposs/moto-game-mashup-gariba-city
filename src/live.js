import * as THREE from 'three';
import { PLACE, sunAt, moonAt, todayAt } from './sun.js';
import { fetchWeather, PRESETS } from './weather.js';
import { palette } from './sky.js';
import { DAY, LAMPS } from './night.js';
import { GLOW } from './glow.js';
import { WET, RAIN } from './wet.js';
import { acende } from './texturas.js';

const EVERY = 10 * 60e3, RETRY = 2 * 60e3, EASE = 2.5; // ms entre consultas do clima (e após falha); s para o tempo mudar na tela
const S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, clock = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: PLACE.zone });
const HOURS = { real: null, dia: 15, tarde: 'por', noite: 22 }, NAMES = ['real', 'sol', 'nublado', 'chuva', 'trovoada', 'neblina', 'molhado'];

/** Hora e clima de Garibaldi, agora, aplicados à cena. hora: 'real', 'dia', 'tarde', 'noite' ou número 0..24; clima: 'real' ou um de PRESETS. */
export function createLive({ scene, sky, sun, hemi, world, volume, bike, birds, puffs, rain, reflect, show, calm, hour = 'real', weather = 'real' }) {
  let real = null, fresh = true, failed = false, time = -Infinity, last = null, bakeAt = 0, sign = '', sound = null, flash = 0, next = 6, sunE = 0, wasHour;
  const bolt = new THREE.AmbientLight('#cfdfff', 0); scene.add(bolt); // clarão do relâmpago
  const now = { ...PRESETS.sol, wind: [...PRESETS.sol.wind], drift: 0 }, goal = () => weather === 'real' ? real ?? PRESETS.sol : PRESETS[weather];
  const ask = async () => { try { const w = await fetchWeather(); fresh ||= !real; real = w; failed = false; } catch (e) { failed = true; console.warn('Sem clima ao vivo:', e.message); } time = -Infinity; setTimeout(ask, failed ? RETRY : EVERY); };
  const date = () => { const h = HOURS[hour] ?? hour; if (hour === 'real') return new Date(); if (h === 'por') { for (let t = 15; t < 22; t += .05) if (sunAt(todayAt(t)).elevation < 4) return todayAt(t); } return todayAt(+h); };
  const u = sky.uniforms, light = new THREE.Vector3(), c = new THREE.Color(), warm = new THREE.Color('#ff8a45'), noon = new THREE.Color('#fff0cf'), moonC = new THREE.Color('#9dbaff'), fogV = puffs.points.material.uniforms.uFog.value;

  function apply(at) {
    const s = sunAt(at), m = moonAt(at), e = sunE = s.elevation, [zenith, horizon, lit, shade] = palette(e), day = S(e, -7, 5), deck = Math.max(S(now.cover, .6, .95), now.fog), gloom = 1 - (.16 + .34 * now.rain) * deck;
    const direct = S(e, -1, 14) * (1 - .94 * deck) * (1 - .8 * now.fog), moonlight = S(-e, 4, 8) * S(m.elevation, 0, 12) * m.lit * (1 - .9 * deck);
    // de onde vem a luz: o sol, ou a lua depois que ele some. Nunca abaixo de 5°, senão as sombras viram riscos sem fim
    light.set(...(e > -4 ? s.dir : m.dir)); const low = Math.sin(5 * Math.PI / 180); if (light.y < low) { const k = Math.sqrt((1 - low * low) / Math.max(1e-6, light.x ** 2 + light.z ** 2)); light.set(light.x * k, low, light.z * k); }
    if (light.angleTo(sky.sun) > .003) sky.sun.copy(light); // em degraus de 0,2°: a sombra não treme
    if (e > -4) { sun.color.copy(warm).lerp(noon, S(e, 0, 24)); sun.intensity = 2.75 * direct; } else { sun.color.copy(moonC); sun.intensity = .45 * moonlight; }
    hemi.color.set('#7f9fe0').lerp(c.set('#ffd8c2'), S(e, -9, -1)).lerp(c.set(deck > .5 ? '#e4e9ee' : '#e6f6ff'), S(e, 0, 16)); hemi.groundColor.set('#2a3040').lerp(c.set('#b7a67c'), day); hemi.intensity = L(.42, 1.3, S(e, -8, 12)) * (1 + .3 * deck * day) * gloom;
    u.uSun.value.set(...s.dir); u.uMoon.value.set(...m.dir); u.uZenith.value.setRGB(...zenith); u.uHorizon.value.setRGB(...horizon); u.uLit.value.setRGB(...lit).multiplyScalar(gloom); u.uShade.value.setRGB(...shade).multiplyScalar(gloom);
    u.uCover.value = now.cover; u.uDeck.value = deck; u.uHigh.value = S(e, 12, 30) * (1 - deck); u.uNight.value = 1 - S(e, -14, -5); u.uHaze.value = Math.max(now.fog, now.rain * .6);
    const g = (shade[0] + shade[1] + shade[2]) / 3 * .45 + (lit[0] + lit[1] + lit[2]) / 3 * .24, grey = c.setRGB(g * .95, g, g * 1.07).multiplyScalar(gloom); scene.fog.color.setRGB(...horizon).multiplyScalar(.72).lerp(grey, Math.max(deck, now.fog * .7)); u.uFogC.value.copy(scene.fog.color);
    scene.fog.near = L(L(200, 40, now.rain), 1, now.fog); scene.fog.far = L(L(1900, 800, now.rain), 110, now.fog); fogV.set(scene.fog.near, scene.fog.far);
    scene.environmentIntensity = L(1, .32, day); DAY.value = L(.12, 1, S(e, -8, 10)) * (1 - .2 * deck); const lamps = 1 - S(e, -3, 3), dim = 1 - (1 - lamps) * (1 - .35 * deck);
    GLOW.value = 1 + dim; LAMPS.value = .42 * lamps; acende(lamps, dim); world.scatter.value = volume.strength.value = direct;
    bike.dash.light(L(.8, .25, day)); bike.lamp.intensity = 55 * lamps + 12 * Math.max(now.rain, now.fog, 0) * (1 - lamps); birds.mesh.visible = e > -3 && now.rain < .2 && now.fog < .5;
    WET.value = now.wet < .02 ? 0 : now.wet; RAIN.value = now.rain;
    const live = hour === 'real' && weather === 'real' && !failed && real, w = goal(); show([clock.format(at), w.temp !== null && w.temp + ' °C', weather === 'real' && !real ? failed ? 'clima indisponível' : 'buscando o clima…' : w.label].filter(Boolean).join(' · '), !!live);
    return [Math.round(e * 2), Math.round(now.cover * 20), Math.round(now.rain * 10), Math.round(now.fog * 10)].join();
  }
  const api = { now, get sunElevation() { return sunE; }, get real() { return real; }, get mode() { return { hour, weather }; },
    set({ hour: h = hour, weather: w = weather }) { hour = h; weather = w; time = -Infinity; },
    nextHour() { const k = Object.keys(HOURS); api.set({ hour: k[(k.indexOf(hour) + 1) % k.length] }); }, nextWeather() { api.set({ weather: NAMES[(NAMES.indexOf(weather) + 1) % NAMES.length] }); },
    sound(s) { sound = s; },
    update(dt, camera) {
      const w = goal(), k = last === null || fresh ? 1 : 1 - Math.exp(-dt / EASE); fresh = false; let moved = 0; // ao abrir, já começa no clima certo
      for (const f of ['cover', 'rain', 'fog', 'wet']) { moved += Math.abs(w[f] - now[f]); now[f] += (w[f] - now[f]) * k; if (Math.abs(w[f] - now[f]) < .002) now[f] = w[f]; } now.wind.forEach((v, i) => now.wind[i] = v + (w.wind[i] - v) * k); now.storm = w.storm;
      now.drift += dt * .00035 * (1 + Math.hypot(...now.wind)); u.uDrift.value = now.drift;
      const t = performance.now(); if (moved > 0 || time < 0 || t - time > 15e3 || last === null) { last = apply(date()); time = t; }
      if (last !== sign && (t - bakeAt > 700 || !sign)) { const first = !sign; sign = last; bakeAt = t; scene.environment = sky.bake(); if (first) reflect(scene.environment); }
      rain.update(dt, now.rain, now.wind, camera); sound?.set(now.rain);
      if (now.storm && now.rain > .4 && (next -= dt) < 0) { next = 6 + Math.random() * 14; const near = Math.random(); if (!calm) flash = .35 + .65 * near; sound?.thunder(.3 + (1 - near) * 3, .25 + .5 * near); } // quem pede menos movimento não vê o clarão, só ouve
      flash = flash > .01 ? flash * Math.exp(-7 * dt) : 0; u.uFlash.value = flash; bolt.intensity = flash * 1.6;
    },
  };
  ask(); return api;
}
