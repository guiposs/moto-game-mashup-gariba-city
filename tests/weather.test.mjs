// Sol e lua no lugar certo e leitura do clima.
import assert from 'node:assert/strict';
import { sunAt, moonAt, todayAt } from '../src/sun.js';
import { readWeather } from '../src/weather.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) < e, `${m}: ${a} (esperado ${b})`);
// 29/12/2026 em Garibaldi, segundo o Open-Meteo: nasce 5h28, põe-se 19h28 (borda do sol + refração = -0,83°)
near(sunAt(new Date('2026-12-29T05:28-03:00')).elevation, -.83, .5, 'nascer'); near(sunAt(new Date('2026-12-29T19:28-03:00')).elevation, -.83, .5, 'pôr');
const rise = sunAt(new Date('2026-12-29T06:00-03:00')).dir, set = sunAt(new Date('2026-12-29T19:00-03:00')).dir, noon = sunAt(new Date('2026-06-21T12:27-03:00'));
assert.ok(rise[0] > .8 && rise[2] > 0, 'verão: nasce a leste, puxado para o sul'); assert.ok(set[0] < -.8, 'põe-se a oeste'); assert.ok(noon.dir[2] < -.7, 'no inverno, ao meio-dia, fica ao norte'); near(noon.elevation, 90 - 29.256 - 23.44, .5, 'altura no inverno'); near(Math.hypot(...rise), 1, 1e-9, 'unitário');
near(moonAt(new Date('2026-08-28T04:18Z')).lit, 1, .02, 'lua cheia (eclipse de 28/08/2026)'); near(moonAt(new Date('2026-08-12T17:37Z')).lit, 0, .02, 'lua nova (eclipse de 12/08/2026)');
assert.equal(todayAt(18.5, new Date('2026-12-29T01:00Z')).toISOString(), '2026-12-28T21:30:00.000Z');
const api = (code, o = {}, past = [0, 0, 0, 0]) => readWeather({ current: { temperature_2m: 22.5, precipitation: 0, weather_code: code, cloud_cover: 20, wind_speed_10m: 18, wind_direction_10m: 0, ...o }, hourly: { precipitation: past } });
assert.deepEqual([api(0).rain, api(0).wet, api(0).cover, api(0).label], [0, 0, .2, 'Céu limpo']);
assert.ok(api(51).rain > 0 && api(51).cover >= .9 && api(51).rain < api(65).rain); assert.equal(api(63, { precipitation: 9 }).rain, 1); assert.ok(api(95).storm && !api(63).storm); assert.equal(api(45).fog, 1);
assert.ok(api(1, {}, [0, 0, 3, 1]).wet > .9 && api(1, {}, [1, 0, 0, 0]).wet < .2, 'rua seca aos poucos'); assert.ok(api(1).wind[1] > 4.9, 'vento norte sopra para o sul'); assert.equal(api(12345).rain, 0);
console.log('ok');
