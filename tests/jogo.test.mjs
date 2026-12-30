// node tests/jogo.test.mjs: regras do jogo aberto: pontaria e armas, rotas, carro, polícia e cada missão do começo ao fim (com um jogo de mentira no lugar de jogo.js)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARMAS, CORPO, acerta, acertaCarro, arsenal, dispara, ve } from '../src/armas.js';
import { criaMalha } from '../src/nav.js';
import { passoCarro, motorista, encosta } from '../src/carro.js';
import { pessoa, andaPe, andaEixo, fere, hyp, vive } from '../src/gente.js';
import { procurado, passoPolicial, CRIMES } from '../src/policia.js';
import { criaMissoes, MISSOES } from '../src/missoes.js';
import { criaBar, BAR } from '../src/bar.js';
import { axis, tracaRua } from '../src/rua.js';
import { widenAvenue } from '../src/lots.js';
const map = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))); widenAvenue(map, 'Avenida Independência'); tracaRua(map); const C = axis(map), DT = 1 / 60, liso = { chao: () => 0, bate: () => null, parede: () => null };
let semente = 7; const random = () => (semente = semente * 16807 % 2147483647) / 2147483647;

{ // pontaria
  const p = { x: 0, y: 0, z: 10 }, mira = (o, a) => { const d = a.map((v, i) => v - o[i]), l = Math.hypot(...d); return d.map(v => v / l); }, o = [0, 1.6, 0];
  assert.ok(Math.abs(acerta(o, mira(o, [0, 1.2, 10]), p) - (10 - CORPO.raio)) < .1); assert.equal(acerta(o, mira(o, [.4, 1.2, 10]), p), null, 'ao lado'); assert.equal(acerta(o, mira(o, [0, 2.4, 10]), p), null, 'por cima'); assert.equal(acerta(o, mira(o, [0, 1.2, -10]), p), null, 'para trás');
  const c = { x: 0, y: 0, z: 10, h: 0, l: 4, wide: 1.8 }; assert.ok(Math.abs(acertaCarro([0, 1, 0], [0, 0, 1], c) - 8) < 1e-6); assert.equal(acertaCarro([3, 1, 0], [0, 0, 1], c), null); assert.ok(encosta(c, { x: 1.2, z: 10 }, .5) && !encosta(c, { x: 1.6, z: 10 }, .5));
  const muro = q => q.z > 5 && q.z < 5.4 ? { nx: 0, nz: -1 } : null; assert.ok(dispara('pistola', { o, d: [0, 0, 1] }, { gente: [p], mundo: { ...liso, parede: muro } }).every(t => !t.quem), 'atravessou o muro'); assert.ok(ve({ x: 0, z: 0 }, { x: 0, z: 9 }, () => null) && !ve({ x: 0, z: 0 }, { x: 0, z: 9 }, q => q.z > 4 && q.z < 5.5));
  assert.equal(dispara('escopeta', { o, d: [0, -.04, 1] }, { gente: [p], mundo: liso, random }).length, 8);
}
{ // arsenal: pente, recarga e munição
  const a = arsenal(); assert.ok(a.troca('pistola')); let n = 0; for (let i = 0; i < 4000 && a.balas.pente; i++) { if (a.puxa() === 'tiro') n++; a.passo(DT); } assert.equal(n, 12); a.espera = 0; assert.equal(a.puxa(), 'recarga'); for (let i = 0; i < 120; i++) a.passo(DT); assert.deepEqual({ ...a.balas }, { pente: 12, bolsa: 36 }); assert.ok(a.ganha('smg')); assert.ok(!a.ganha('smg', 10)); assert.ok(!a.troca('escopeta'));
}
{ // vários tiros para derrubar: ninguém cai com um só de pistola, e a vítima aguenta mais
  const tiros = vida => { const p = pessoa({ vida, max: vida }); let n = 0; while (!p.cai) { fere(p, ARMAS.pistola.dano, 0, 1, liso); n++; } return n; }; assert.ok(tiros(60) >= 3); assert.ok(tiros(170) >= 7, 'a vítima cai cedo demais'); assert.ok(170 > ARMAS.pistola.dano * 1.6 * 4, 'nem com tiros na cabeça cai em menos de 5');
}
{ // rotas: do centro a qualquer lado, sem buraco; passeio nunca acaba num beco
  const b = { x0: map.x0 + 6, z0: map.z0 + 6, x1: map.x0 + (map.nx - 1) * map.cell - 6, z1: map.z0 + (map.nz - 1) * map.cell - 6 }, M = criaMalha(map.roads, { b }); assert.ok(M.nos.length > 1000 && M.nos.filter(q => q.fora).length < 40);
  for (const [a, z] of [[C.P(106), C.P(480)], [C.P(300), [600, 28]], [[-636, -286], [230, -96]], [[-118, -273], C.P(200)]]) { const r = M.rota(a, z); assert.ok(r.length > 5); for (let i = 1; i < r.length; i++) assert.ok(hyp(r[i], r[i - 1]) < 32, 'buraco na rota'); assert.ok(Math.hypot(r.at(-1).x - z[0], r.at(-1).z - z[1]) < 25); }
  for (const q of M.nos.filter(q => !q.beco)) { const v = q.viz.find(v => v.mao && !v.morto); assert.equal(M.passeio(q, Math.atan2(v.n.x - q.x, v.n.z - q.z), 60, random).length, 61); }
  // um motorista atravessa a cidade sem sair da rua
  const r = M.rota(C.P(106), [-535, -160]), c = { model: 'hatch', x: r[0].x, z: r[0].z, h: Math.atan2(r[1].x - r[0].x, r[1].z - r[0].z), v: 0, l: 4, wide: 1.7, vida: 100, rota: r, no: 0 }; let t = 0, longe = 0; for (; t < 200; t += DT) { const m = motorista(c, { vel: 10 }, DT); if (m.fim) break; passoCarro(c, m, liso, DT); longe = Math.max(longe, Math.min(...r.map(q => hyp(q, c)))); } assert.ok(t < 150, 'não chegou'); assert.ok(longe < 15, 'saiu da rota: ' + longe);
}
{ // carro: acelera, freia, vira para o lado certo, derrapa com o freio de mão e para no muro
  const novo = () => ({ model: 'hatch', x: 0, z: 0, h: 0, v: 0, l: 4, wide: 1.7, vida: 100 }), anda = (c, cmd, s, m = liso) => { let b = null; for (let t = 0; t < s; t += DT) b = passoCarro(c, cmd, m, DT) ?? b; return b; };
  let c = novo(); anda(c, { gas: 1 }, 6); assert.ok(c.v > 14 && c.v < 28, 'arrancada ' + c.v); const v = c.v; anda(c, { re: 1 }, 1); assert.ok(c.v < v - 8); anda(c, { re: 1 }, 4); assert.ok(c.v < -2 && c.v >= -8.01);
  c = novo(); c.v = 10; anda(c, { gas: .4, vira: 1 }, 1); assert.ok(c.h > .4 && c.x > 0, 'esquerda é +x quando se olha para +z'); const pega = novo(), solta = novo(); pega.v = solta.v = 16; anda(pega, { vira: 1 }, .6); anda(solta, { vira: 1, freio: true }, .6); assert.ok(Math.abs(solta.lat) > Math.abs(pega.lat) * 1.5, 'freio de mão solta a traseira');
  c = novo(); c.v = 18; const muro = { ...liso, bate: (p, r) => p.z + r > 20 ? (p.z = 20 - r, { nx: 0, nz: -1 }) : null }, b = anda(c, {}, 2, muro); assert.ok(b.forca > 10 && c.z < 19 && c.v < 3, 'atravessou o muro');
}
{ // polícia: crime sem testemunha pesa menos; some da vista e desistem; prende quem não reage
  const a = procurado(), z = procurado(); for (let i = 0; i < 6; i++) { a.crime('tiro', { visto: true, em: { x: 0, z: 0 } }); z.crime('tiro', { visto: false, em: { x: 0, z: 0 } }); } assert.ok(a.estrelas >= 1 && z.estrelas === 0); while (a.estrelas < 5) a.crime('matar', { em: { x: 0, z: 0 } }); let t = 0; while (a.estrelas && t < 60) { a.passo(DT, t < 3, { x: 0, z: 0 }); t += DT; } assert.ok(t > 20 && t < 40, 'despistou em ' + t);
  assert.ok(5 * CRIMES.tiro + 8 * CRIMES.ferir + CRIMES.matar < 150, 'a primeira missão passa de duas estrelas');
  const p = pessoa({ tipo: 'policia', z: -12, vida: 90, max: 90 }), alvo = { x: 0, y: 0, z: 0, v: 0, dentro: false }; let preso = 0; for (t = 0; t < 12 && !preso; t += DT) { vive(p, liso, DT); preso = passoPolicial(p, { alvo, nivel: 1, onde: alvo, env: liso, random }, DT).some(q => q.n === 'preso'); } assert.ok(preso, 'não prendeu'); let tiros = 0, dentro = 0; const q = pessoa({ tipo: 'policia', z: -14 }); for (t = 0; t < 20; t += DT) for (const e of passoPolicial(q, { alvo, nivel: 3, onde: alvo, env: liso, random }, DT)) if (e.n === 'tiro') { tiros++; dentro += e.acertou; } assert.ok(tiros > 10 && dentro > 2 && dentro < tiros * .8, `${dentro} de ${tiros}`);
}
{ // a pé: anda, corre e não atravessa parede; o pedestre vai e volta na calçada
  const e = pessoa({ yaw: 0, pitch: 0 }); for (let i = 0; i < 120; i++) andaPe(e, { frente: 1, corre: true }, liso, DT); assert.ok(e.z > 8.5 && Math.abs(e.x) < .01 && e.v > 4.8); const [x, z] = C.P(300, 6.6), p = pessoa({ x, z, lado: 1, rumo: 1, de: 290, ate: 312 }); let mi = 1e9, ma = 0; for (let i = 0; i < 6000; i++) { andaEixo(p, C, liso, DT); const s = C.at([p.x, p.z]); mi = Math.min(mi, s); ma = Math.max(ma, s); assert.ok(Math.abs(C.side([p.x, p.z]) - 6.6) < 1.2); } assert.ok(mi < 291 && mi > 287 && ma > 311 && ma < 315);
}
{ // missões, com um jogo de mentira que obedece ao que elas pedem
  const joga = (id, faz, limite = 400) => {
    const s = { x: 0, y: 0, z: 0, v: 0, air: 0 }, eu = pessoa({}), J = { modo: 'moto', quem: 'piloto', s, eu, carro: null, avisos: [], ganhou: 0, policia: procurado(), arsenal: arsenal(), get foco() { return J.modo === 'moto' ? s : J.modo === 'carro' ? J.carro : eu; }, aviso: (a, b) => J.avisos.push(a), som() {}, ganha: n => J.ganhou += n, poeGarupa: v => J.garupa = v, trocaPara: q => { if (q === 'garupa') { J.modo = 'pe'; J.quem = 'garupa'; Object.assign(eu, { x: s.x + 1, z: s.z }); } else { J.modo = 'moto'; J.quem = 'piloto'; } },
      criaVitima: () => J.v = pessoa({ tipo: 'vitima', x: 300, z: 0, vida: 170, max: 170 }), tiraVitima() {}, naRua: (x, z) => ({ x, z, y: 0 }), caminho: (a, b) => hyp(a, b) * 1.3, poeCarro: (m, x, z) => ({ model: m, x, z, y: 0, h: 0, v: 0, vida: 100 }), crime: (t, f) => { while (J.policia.calor < f) J.policia.crime(t, { em: s }); }, procura: n => { while (J.policia.estrelas < n) J.policia.crime('matar', { em: s }); }, lugar: () => ({ x: 500, z: 0, y: 0 }), saiDoCarro: () => { J.modo = 'pe'; J.carro = null; }, resultado: r => J.fim = r }; J.bar = criaBar({ dinheiro: 99, cobra: v => J.pagou = v }); J.bar.lugar = { x: 200, y: 0, z: 0 };
    const M = criaMissoes(J); M.comeca(id); let t = 0; for (; t < limite && M.atual; t += .1) { assert.ok(M.texto()?.[0], 'sem texto'); M.alvo(); faz(J, M.m, t); J.policia.passo(.1, false, J.foco); M.passo(.1); } return { J, M, t };
  };
  const vaiA = (J, p, v = 12) => { const f = J.foco, d = hyp(f, p); if (d < 1) return; const k = Math.min(1, v * .1 / d); f.x += (p.x - f.x) * k; f.z += (p.z - f.z) * k; };
  { let textos = new Set(); const garupa = erra => joga('garupa', (J, m, t) => { textos.add(m.fase === 'ir' && !m.achou ? 'busca' : m.fase); if (m.fase === 'ir') { J.s.v = hyp(J.s, J.v) > 12 ? 12 : 0; if (J.s.v) vaiA(J, J.v); } if (m.fase === 'cacar') { if (erra) { J.v.foge = 9; J.v.x += .45; } else if ((m.k = (m.k ?? 0) + 1) % 4 === 0) fere(J.v, 22, 1, 0, liso); } if (m.fase === 'voltar') vaiA(J, J.s, 3); if (m.fase === 'subir' && !m.q) { m.q = 1; J.procura(2); } });
    const r = garupa(false); assert.ok(r.M.feitas.has('garupa') && r.J.ganhou === 600, r.J.avisos.join()); for (const f of ['busca', 'ir', 'descer', 'cacar', 'voltar', 'subir', 'sumir']) assert.ok(textos.has(f), f); assert.equal(garupa(true).M.perdeu.motivo, 'A vítima escapou'); assert.deepEqual([r.J.fim.ok, r.J.fim.nome, r.J.fim.total, r.J.fim.proxima.id], [true, 'Caça a vítima', 600, 'chuvisco']); assert.equal(MISSOES[1].id, 'chuvisco');
    const J = { modo: 'moto', foco: {}, s: {}, policia: {} }; assert.equal(MISSOES[0].texto({ fase: 'ir', vitima: {} }, J)[0], 'Vá andando pela Buarque até achar a vítima'); assert.ok(!MISSOES.some(d => /debiasi|lot[eé]rica/i.test(JSON.stringify(d) + d.passo + d.texto)), 'a lotérica saiu da missão'); }
  { const vistos = new Set(), r = joga('chuvisco', (J, m) => { const b = J.bar; vistos.add(J.modo === 'moto' ? 'vai' : b.fase); if (J.modo === 'moto') { vaiA(J, b.lugar); if (hyp(J.s, b.lugar) < 5) { J.modo = 'pe'; Object.assign(J.eu, { x: J.s.x, z: J.s.z }); } } else if (!b.sentado) { vaiA(J, b.lugar, 3); if (hyp(J.eu, b.lugar) < 1.5) b.senta(); } else { b.passo(.1); vistos.add(b.fase); if (/pede|bebe/.test(b.fase)) b.usa(); else if (b.fase === 'acabou') b.sai(); } }); assert.ok(r.M.feitas.has('chuvisco') && r.J.ganhou === 250 && r.J.pagou === BAR.preco, r.t + ' ' + r.J.bar.fase); for (const f of ['vai', 'vem', 'pede', 'serve', 'bebe', 'gole', 'acabou', 'levanta']) assert.ok(vistos.has(f), f); assert.ok(!joga('chuvisco', () => {}, 30).M.feitas.size, 'não basta chegar'); }
  { const r = joga('entrega', (J, m) => vaiA(J, m.pontos[m.i], 14)); assert.ok(r.M.feitas.has('entrega')); assert.equal(joga('entrega', () => {}).M.perdeu.motivo, 'O tempo acabou'); }
  { const r = joga('racha', (J, m) => vaiA(J, m.pontos[m.i], 19)); assert.ok(r.M.feitas.has('racha') && r.J.ganhou >= 450); }
  { const r = joga('encomenda', (J, m) => { if (m.fase === 'achar') { vaiA(J, m.carro); if (hyp(J.foco, m.carro) < 2) { J.modo = 'carro'; J.carro = m.carro; } } else if (!J.policia.estrelas) vaiA(J, { x: 500, z: 0 }); }); assert.ok(r.M.feitas.has('encomenda')); assert.equal(joga('encomenda', (J, m) => { m.carro.vida = 0; }).M.perdeu.motivo, 'O carro foi destruído'); }
  { const r = joga('cerco', () => {}); assert.ok(r.M.feitas.has('cerco') && r.t > 75 && r.J.arsenal.tem.smg); }
}
console.log('ok');
