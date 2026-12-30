// Carro dirigível e o motorista automático (polícia e quem passeia pela cidade). Sem Three.js.
import { clamp } from './geo.js';

const G = 9.8, ADERE = 8.6; // aceleração lateral que o pneu aguenta (m/s²)
/** max: m/s; forca: m/s² na arrancada; pega: quanto segura de lado. */
export const FORCA = { logan: [38, 4.2], punto: [40, 4.6], hatch: [41, 4.8], duster: [41, 4.6], amarok: [44, 5.2], furgao: [34, 3.4], fusca: [31, 3.2], kombi: [29, 2.7], seda: [43, 5], civic: [48, 6.2], picape: [36, 3.8], policia: [47, 6] };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** Contorno do veículo c contra o círculo pos/r: empurra pos para fora e devolve { nx, nz, carro } ou null. */
export function encosta(c, pos, r) {
  const dx = pos.x - c.x, dz = pos.z - c.z; if (dx * dx + dz * dz > (c.l / 2 + r + 1) ** 2) return null; const fx = Math.sin(c.h), fz = Math.cos(c.h), f = dx * fx + dz * fz, e = dx * fz - dz * fx, a = c.l / 2, b = c.wide / 2, qf = clamp(f, -a, a), qe = clamp(e, -b, b); let nf = f - qf, ne = e - qe, d = Math.hypot(nf, ne);
  if (d >= r) return null; if (d > 1e-5) { nf /= d; ne /= d; } else { const f1 = a - Math.abs(f), e1 = b - Math.abs(e); nf = f1 < e1 ? Math.sign(f) || 1 : 0; ne = f1 < e1 ? 0 : Math.sign(e) || 1; d = -Math.min(f1, e1); }
  const nx = nf * fx + ne * fz, nz = nf * fz - ne * fx; pos.x += nx * (r - d); pos.z += nz * (r - d); return { nx, nz, carro: c };
}

/** cmd: { gas, re, freio, vira } (freio: de mão; vira: 1 esquerda). mundo: { chao, bate(p, r, menos) }. Devolve a batida mais forte do quadro: { forca, carro, x, z, nx, nz } ou null. */
export function passoCarro(c, { gas = 0, re = 0, freio = false, vira = 0 }, mundo, dt) {
  const [max, forca] = FORCA[c.tipo ?? c.model] ?? [38, 4.2], L = c.l * .58, av = Math.abs(c.v), morto = c.vida <= 0; if (morto) gas = re = 0; c.lat ??= 0; c.steer ??= 0; c.giro ??= 0;
  const lim = Math.min(.62, Math.atan(ADERE * 1.15 * L / Math.max(1, c.v * c.v))); c.steer += clamp(vira * lim - c.steer, -3.2 * dt, 3.2 * dt);
  if (gas) c.v += c.v < -.3 ? 9 * dt : forca * gas * Math.max(0, 1 - (av / max) ** 1.5) * dt; if (re) c.v = c.v > .4 ? Math.max(0, c.v - 10.5 * re * dt) : Math.max(-8, c.v - 3.6 * re * dt); if (freio) c.v -= Math.sign(c.v) * Math.min(av, 6.5 * dt);
  if (!gas && !re) c.v -= Math.sign(c.v) * Math.min(av, (.5 + .025 * av) * dt * (morto ? 5 : 1)); c.v -= .0011 * c.v * av * dt;
  const fx = Math.sin(c.h), fz = Math.cos(c.h), rampa = (mundo.chao(c.x + fx * 1.2, c.z + fz * 1.2) - mundo.chao(c.x - fx * 1.2, c.z - fz * 1.2)) / 2.4; if (av > .4 || gas || re) c.v -= clamp(rampa, -.35, .35) * G * .7 * dt;
  let wx = fx * c.v + fz * c.lat, wz = fz * c.v - fx * c.lat; const w = c.v * Math.tan(c.steer) / L * (freio && av > 5 ? 1.55 : 1) + c.giro; c.giro *= Math.exp(-3.5 * dt); c.h = wrap(c.h + w * dt);
  const gx = Math.sin(c.h), gz = Math.cos(c.h); c.v = wx * gx + wz * gz; c.lat = (wx * gz - wz * gx) * Math.exp(-(freio && av > 4 ? 1.5 : 7.5) * dt); c.derrapa = Math.abs(c.lat) > 1.6 || freio && av > 4;
  wx = gx * c.v + gz * c.lat; wz = gz * c.v - gx * c.lat; const n = Math.max(1, Math.ceil(Math.hypot(wx, wz) * dt / .3)); let pior = null;
  for (let i = 0; i < n; i++) { c.x += wx * dt / n; c.z += wz * dt / n;
    for (const f of [c.l / 2 - c.wide / 2, 0, c.wide / 2 - c.l / 2]) { const p = { x: c.x + gx * f, z: c.z + gz * f }, x0 = p.x, z0 = p.z, hit = mundo.bate(p, c.wide / 2, c); if (!hit) continue;
      c.x += p.x - x0; c.z += p.z - z0; const o = hit.carro, ox = o ? Math.sin(o.h) * o.v + Math.cos(o.h) * (o.lat ?? 0) : 0, oz = o ? Math.cos(o.h) * o.v - Math.sin(o.h) * (o.lat ?? 0) : 0, vn = (wx - ox) * hit.nx + (wz - oz) * hit.nz; if (vn >= 0) continue;
      const k = o ? .62 : 1.22; wx -= vn * hit.nx * k; wz -= vn * hit.nz * k; c.giro += (f * (hit.nx * gz - hit.nz * gx) > 0 ? 1 : -1) * Math.min(1.6, -vn * .09) * (f ? 1 : 0);
      if (o) empurra(o, vn * hit.nx * .62, vn * hit.nz * .62, f); if (!pior || -vn > pior.forca) pior = { forca: -vn, carro: o ?? null, x: p.x - hit.nx * c.wide / 2, z: p.z - hit.nz * c.wide / 2, nx: hit.nx, nz: hit.nz };
      c.v = wx * gx + wz * gz; c.lat = wx * gz - wz * gx; } }
  c.spin = (c.spin ?? 0) + c.v * dt / .31; c.brake = re > 0 && c.v > .3 || freio; return pior;
}
/** Tranco num veículo parado ou de outro. */
export function empurra(o, vx, vz, f = 0) { const fx = Math.sin(o.h), fz = Math.cos(o.h); o.v = (o.v ?? 0) + vx * fx + vz * fz; o.lat = (o.lat ?? 0) + vx * fz - vz * fx; o.giro = clamp((o.giro ?? 0) + (Math.random() - .5) * Math.hypot(vx, vz) * .25, -2, 2); o.solto = true; }
/** Veículo sem motorista que levou um tranco: escorrega e para. */
export function rola(c, mundo, dt) { const r = passoCarro(c, { freio: true }, mundo, dt); c.brake = false; c.derrapa = false; c.lat *= Math.exp(-3 * dt); if (Math.abs(c.v) < .12 && Math.abs(c.lat) < .12 && Math.abs(c.giro) < .08) { c.v = c.lat = c.giro = 0; c.solto = false; } return r; }

/**
 * Segue c.rota (pontos de nav.js) pela direita e devolve os comandos para passoCarro. vel: velocidade desejada; frente: obstáculos { x, z, r, v } para não bater; alvo: { x, z } para ir direto.
 */
export function motorista(c, { vel = 9, frente = [], alvo = null, afoito = false }, dt) {
  const gx = Math.sin(c.h), gz = Math.cos(c.h); let tx, tz, fim = false;
  if (alvo) { tx = alvo.x; tz = alvo.z; }
  else { const R = c.rota ?? []; c.no ??= 0; const olha = 5 + Math.abs(c.v) * .55, em = i => { const p = R[i], q = R[Math.min(R.length - 1, i + 1)], o = R[Math.max(0, i - 1)], ux = q.x - o.x, uz = q.z - o.z, l = Math.hypot(ux, uz) || 1, k = p.unica ? .2 : p.w * .22; return [p.x - uz / l * k, p.z + ux / l * k]; };
    while (c.no < R.length) { const [x, z] = em(c.no), dx = x - c.x, dz = z - c.z; if (Math.hypot(dx, dz) < olha || c.no && dx * gx + dz * gz < 0 && Math.hypot(dx, dz) < 16) c.no++; else break; } fim = c.no >= R.length; [tx, tz] = R.length ? em(Math.min(c.no, R.length - 1)) : [c.x + gx * 5, c.z + gz * 5]; }
  const d = Math.hypot(tx - c.x, tz - c.z); let a = wrap(Math.atan2(tx - c.x, tz - c.z) - c.h), desvia = 0, preso = false;
  for (const o of frente) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * gx + dz * gz, e = dx * gz - dz * gx, falta = c.wide / 2 + o.r + .45 - Math.abs(e); if ((o.v ?? 0) < 1.5 && f > 0 && f < 15 && falta > 0) { const q = -(Math.sign(e) || 1) * Math.atan2(falta, Math.max(3, f - 2)); if (Math.abs(q) > Math.abs(desvia)) desvia = q; } } a += clamp(desvia, -.5, .5); // parado no caminho: contorna
  let quer = vel * clamp(1.25 - Math.abs(a) * 1.3, .28, 1);
  if (fim && !alvo) quer = 0; for (const o of frente) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * gx + dz * gz - c.l / 2 - o.r, e = Math.abs(dx * gz - dz * gx); if (f > -1 && f < 4 + c.v * 1.5 && e < c.wide / 2 + o.r - (afoito ? .3 : .05)) { quer = Math.min(quer, Math.max(0, (o.v ?? 0) + (f - (afoito ? .5 : 2.2)) * .9)); preso = true; } }
  if ((c.re ?? 0) > 0) { c.re -= dt; return { re: 1, vira: -Math.sign(a || 1) * .9, fim, chegou: false }; } // encalhou: volta um pouco virando para o outro lado
  c.parado = !fim && Math.abs(c.v) < .6 ? (c.parado ?? 0) + dt * (quer > 1.5 ? 1 : afoito ? .7 : .3) : 0; if (c.parado > 1.6) { c.parado = 0; c.re = 1.1; c.tranco = (c.tranco ?? 0) + 1; }
  if (Math.abs(a) > 2.1 && d < 14 && !fim) return { re: c.v > -.5 || true ? .7 : 0, vira: -Math.sign(a), fim, preso };
  return { gas: c.v < quer - .3 ? (afoito ? 1 : .6) : 0, re: c.v > quer + 1.2 ? Math.min(1, (c.v - quer) / 5) : 0, freio: false, vira: clamp(a * 2.1, -1, 1), fim, preso };
}
