import * as THREE from 'three';
import { buildWorld } from './world.js';
import { normalMaps } from './surfaces.js';
import { softShadows, snapper } from './shadows.js';
import { createVolumetric } from './volumetric.js';
import { NO_MIRROR } from './water.js';
import { createSky } from './sky.js';
import { createLive } from './live.js';
import { createRain, createRainSound } from './rain.js';
import { createParticles } from './particles.js';
import { GLOW } from './glow.js';
import { createBike, WHEEL } from './bike.js';
import { reflect } from './finish.js';
import { createEngine, gearbox, CATCH } from './engine.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { slide } from './slide.js';
import { createMarks } from './marks.js';
import { PRESETS } from './weather.js';
import { createWet, WET } from './wet.js';
import { createBirds } from './birds.js';
import { createAttendants } from './frentistas.js';
import { createStreet } from './street.js';
import { createStreetSound } from './horns.js';
import { createOcclusion } from './occlusion.js';
import { fly, bumps, climb, thrust, AIR } from './air.js';
import { clamp, Grid } from './geo.js';
import { createJogo } from './jogo.js';
import { createTela } from './tela.js';
import { createSons } from './sons.js';
import { encosta } from './carro.js';
import { TOMBO, apoio, empina, escorrega } from './empina.js';
import { QUEDA } from './queda.js';
import { clone } from '../vendor/SkeletonUtils.js';

const $ = s => document.querySelector(s);
try { await start(); } catch (e) { console.error(e); $('#load').style.display = ''; $('#load').textContent = 'Não deu para abrir o jogo: ' + e.message; }

async function start() {
  const tempos = {}, t0 = performance.now(), marca = n => { tempos[n] = Math.round(performance.now() - t0); }; // ms até cada etapa do carregamento, em game.tempos
  const res = await fetch('./data/map.json'); if (!res.ok) throw new Error('data/map.json não encontrado. Rode tools/build_map.py');
  const map = await res.json();
  const renderer = new THREE.WebGLRenderer({ antialias: false }) /* o MSAA fica no alvo de volumetric.js */;
  // Anti-aliasing: MSAA nos contornos + imagem desenhada maior e reduzida. Se o jogo ficar lento, a resolução desce um degrau.
  const SHARP = [1.5, 1.25, 1, .75].filter(q => q <= Math.max(1.25, Math.min(devicePixelRatio, 1.5))); let level = 0, slow = 0, seen = 0;
  renderer.setPixelRatio(SHARP[0]);
  const S = 75, FAR = 320, SOFT = .045; // área com sombra (raio, m), alcance do sol e maciez das bordas
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap; softShadows({ width: S * 2, depth: FAR - 1, soft: SOFT });
  document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const sky = await createSky('./assets/sky.hdr', renderer); // hora, clima e luz: live.js
  scene.fog = new THREE.Fog(0, 200, 1900);
  const camera = new THREE.PerspectiveCamera(62, 1, .4, 2600);
  const hemi = new THREE.HemisphereLight(); scene.add(hemi);
  const sun = new THREE.DirectionalLight(), snap = snapper(sky.sun, S * 2 / 2048); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: FAR }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .06; sun.shadow.bias = -.00012;
  scene.add(sun, sun.target);

  // Qualidade: em placa integrada o jogo já começa em 'media'. sombra: de quantos em quantos quadros ela é refeita; efeitos: ver volumetric.js; gente: até quantos metros aparece; perto: quanto do alcance dos detalhes dos prédios
  const NIVEIS = { alta: { nitidez: 1.5, sombra: 1, efeitos: 0, gente: 120, perto: 1, carros: 330, molhado: true }, media: { nitidez: 1, sombra: 2, efeitos: 1, gente: 90, perto: .7, carros: 170, molhado: true }, baixa: { nitidez: .75, sombra: 3, efeitos: 2, gente: 60, perto: .45, carros: 120, molhado: false } };
  const placa = (() => { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; })(), fraca = /Intel|UHD|Iris|Mali|Adreno|Radeon\(TM\) Graphics|Vega \d|SwiftShader|Basic Render/i.test(placa) && !/Arc/i.test(placa); let nivel = 'alta', quadro = 0;
  camera.layers.enable(NO_MIRROR); let J = null; // o jogo de mundo aberto (jogo.js), montado mais abaixo
  const world = buildWorld(map, scene, normalMaps(Math.min(8, renderer.capabilities.getMaxAnisotropy())), sky, renderer), glb = async f => (await new GLTFLoader().loadAsync(f)).scene, photo = async (f, color) => { const t = await new THREE.TextureLoader().loadAsync(f); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  marca('mundo'); const hide = createOcclusion(renderer, scene, sun, world.pavement); // antes da moto e do resto que se mexe
  const [moto, person, corpo, normal, cabeca] = await Promise.all([glb(new URLSearchParams(location.search).has('leve') ? './moto_scrambler_leve.glb' : './moto_scrambler.glb'), glb('./assets/piloto.glb'), photo('./assets/piloto_corpo.jpg', true), photo('./assets/piloto_normal.jpg'), photo('./assets/piloto_cabeca.jpg', true)]);
  marca('arquivos'); const staff = createAttendants({ scene, person, maps: { normal, cabeca }, world }); // antes do piloto, que põe capacete e roupa no mesmo modelo
  const corpos = { piloto: clone(person), garupa: clone(person), guarda: clone(person), garcom: clone(person) }; // quem anda a pé com o corpo do piloto; também antes de createBike, que veste o original
  const bike = createBike(moto, person, { maps: { corpo, normal, cabeca } }); scene.add(bike.root);
  const volume = createVolumetric(renderer, sun, sky.sun), wet = createWet(world.pavement, world.H), birds = createBirds(scene, world.H), draw = dt => { const n = NIVEIS[nivel].sombra; renderer.shadowMap.autoUpdate = n < 2; if (n > 1 && (quadro++ % n === 0 || !dt)) renderer.shadowMap.needsUpdate = true; world.lod(camera.position); hide.begin(camera); if (sun.shadow.map) wet.render(renderer, scene, camera, bike.root.position, dt); volume.render(scene, camera, J && J.modo !== 'moto' ? J.foco : bike.root.position, dt); hide.end(camera, volume.scene.depthTexture); };

  const puffs = createParticles(scene, world.H), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; if (calm) volume.blur.value = 0;
  scene.add(sky.dome); const rain = createRain(scene, world.shelter), ask = new URLSearchParams(location.search), clima = ask.get('clima'); // ?hora=18.5 (ou dia, tarde, noite) e ?clima=chuva fixam; sem nada, é o de Garibaldi agora
  const live = createLive({ scene, sky, sun, hemi, world, volume, bike, birds, puffs, rain, reflect, calm, hour: ask.has('noite') ? 'noite' : ask.get('hora') || 'real', weather: ask.has('seco') ? 'sol' : clima in PRESETS ? clima : 'real',
    show(text, on) { $('#live').textContent = text; $('#live').classList.toggle('on', on); } });
  live.update(0, camera.position);
  const treeGrid = new Grid(20); for (const t of world.trees) treeGrid.add(t, t.x, t.z, t.x, t.z);

  // Largada provisória: na Rua Buarque de Macedo, onde começa o paralelepípedo, com a Disco Center à direita. Chegando na Praça das Rosas (à direita): reset(-880, -221, r => r.n === 'Rua Buarque Macedo'). Na parte de asfalto, perto da VIPO: reset(-880, 20, r => r.n === 'Rua Buarque de Macedo'). Na frente do Posto SIM (à direita): reset(466, 28, eastbound). Na rua da estação, chegando pelo lado da locomotiva: reset(-118, -273). Na rodoviária: reset(-722, -36, eastbound). Na entrada da cidade, de frente para a estátua e o antigo silo: reset(671, 30, r => r.one && r.p.at(-1)[0] < r.p[0][0]). Chegando no Supermercado Cairú pela avenida: reset(534, 28, eastbound). A original: reset(-560, 0, eastbound)
  const AV = 'Avenida Independência', s = { x: 0, z: 0, h: 0, v: 0, steer: 0, lean: 0, spin: 0, rear: 0, pitch: 0, y: 0, slip: 0, sliding: false, slide: 0, free: NaN, vy: 0, air: 0, hop: false, land: 0, rough: 0, deck: 0, emp: 0, empV: 0, empD: 0, caida: 0 }; // free, vy, air, hop: salto (air.js); land: força do último pouso; deck: altura do piso sobre o relevo (calçada, rua ou grama); emp, empV, empD: ângulo da empinada, rapidez e metros andados (empina.js); caida: 1 ou -1 com a moto deitada de um lado
  const eastbound = r => r.n === AV && r.one && r.p.at(-1)[0] > r.p[0][0];
  const reset = (x, z, ok = r => r.w >= 6) => {
    const r = world.nearRoad(x, z, 400, ok); if (!r) return;
    let h = Math.atan2(r.b[0] - r.a[0], r.b[1] - r.a[1]);
    if (!r.road.one && Math.cos(h - s.h) < 0) h += Math.PI;
    Object.assign(s, { x: r.x, z: r.z, y: world.H(r.x, r.z) + world.floor(r.x, r.z), h, v: 0, steer: 0, slip: 0, sliding: false, free: NaN, vy: 0, air: 0, hop: false, emp: 0, empV: 0, empD: 0, caida: 0 });
  };
  const larga = () => { s.h = Math.PI; reset(-809.5, -70, r => r.n === 'Rua Buarque Macedo'); }; larga(); const traffic = await createStreet({ scene, world, bike }); traffic.clear(s);

  marca('transito'); const arvore = (p, r) => { let hit = null; for (const t of treeGrid.near(p.x, p.z, 1)) { const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz) || 1e-6; if (d < r + .2) { hit = { nx: dx / d, nz: dz / d }; p.x = t.x + hit.nx * (r + .2); p.z = t.z + hit.nz * (r + .2); } } return hit; };
  const keys = new Set(), MAP = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' }, tela = createTela({ map, world, destaque: AV });
  // mouse: a pé gira a câmera e atira; no carro, olha em volta. Preso à página, não bate na borda da tela. O primeiro clique prende; se o navegador não deixar, funciona solto
  const mouse = { giro: 0, sobe: 0, atira: false, segura: false, zoom: false, solto: false, quer: false, prende: async clique => { mouse.quer = true; try { await renderer.domElement.requestPointerLock(); } catch { mouse.solto ||= !!clique; } }, solta: () => { mouse.quer = false; mouse.segura = mouse.zoom = false; if (preso()) document.exitPointerLock(); } }, preso = () => document.pointerLockElement === renderer.domElement;
  let view = 0;
  J = createJogo({ scene, world, camera, s, bike, street: traffic, arvore, puffs, corpos, maps: { corpo, normal, cabeca }, keys, mouse, volume, calm, tela });
  const ARMA = { Digit1: 'maos', Digit2: 'pistola', Digit3: 'smg', Digit4: 'escopeta' };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code, um = !e.repeat, pe = J.modo === 'pe';
    if (tela.aberto) { if (um && (c === 'Escape' || c === 'KeyP' || c === 'KeyM' && tela.aberto === 'pausa') && tela.aberto !== 'inicio') { e.preventDefault(); tela.fecha(); } return; }
    if (/Arrow|Space|Tab/.test(c)) e.preventDefault(); if (um) {
      if (c === 'Escape' || c === 'KeyP') return tela.abre('pausa'); if (c === 'KeyM') return tela.abre('pausa', 'mapa'); if (c === 'KeyH') tela.ajuda(); if (c === 'KeyF') { J.usaVeiculo(); return; } if (c === 'KeyE' && J.dica?.faz) { J.usa(); return; } if (c === 'KeyN') live.nextHour(); if (c === 'KeyT') live.nextWeather(); if (c === 'KeyG' && !pe) J.som('buzina', J.foco);
      if (J.bar.sentado) return; if (c === 'Enter' && J.missoes.perdeu && !J.morto) { recomeca(J.missoes.ultima); return; }
      if (pe) { if (c === 'Space') { mouse.atira = mouse.segura = true; } if (c === 'KeyR' && J.arsenal.recarregar()) J.som(J.arsenal.na === 'escopeta' ? 'bomba' : 'recarga'); if (ARMA[c] && J.quem !== 'garupa' && J.arsenal.troca(ARMA[c])) J.som('vazio', null, { vol: .5 }); }
      else { if (c === 'KeyC') view = (view + 1) % 3; if (c === 'KeyR') { if (J.modo === 'moto') { reset(s.x, s.z); traffic.clear(s); } else { const q = J.naRua(J.carro.x, J.carro.z); Object.assign(J.carro, { x: q.x, z: q.z, v: 0, lat: 0, giro: 0 }); } } }
    }
    if (pe) { if (um) keys.add(c); } else keys.add(J.modo === 'moto' ? MAP[c] || c : c); // a pé, tecla que já vinha apertada da moto não vale
  });
  addEventListener('keyup', e => { keys.delete(MAP[e.code]); keys.delete(e.code); if (e.code === 'Space') mouse.segura = false; });
  addEventListener('blur', () => { keys.clear(); mouse.segura = mouse.zoom = false; });
  addEventListener('mousemove', e => { if (tela.aberto || J.modo === 'moto') return; const k = .0005 + tela.opcoes.sensibilidade / 100 * .0036; mouse.giro -= clamp(e.movementX, -150, 150) * k; mouse.sobe -= clamp(e.movementY, -150, 150) * k * (tela.opcoes.inverte ? -1 : 1); });
  addEventListener('mousedown', e => { if (tela.aberto || J.modo !== 'pe' || e.target.closest?.('a')) return; if (!preso() && !mouse.solto) return void mouse.prende(true); if (e.button === 2) mouse.zoom = true; else if (!e.button) mouse.atira = mouse.segura = true; });
  addEventListener('mouseup', e => { if (e.button === 2) mouse.zoom = false; else mouse.segura = false; });
  addEventListener('contextmenu', e => { if (!tela.aberto) e.preventDefault(); });
  addEventListener('wheel', e => { if (!tela.aberto && J.modo === 'pe' && J.quem !== 'garupa' && !J.bar.sentado && J.arsenal.gira(Math.sign(e.deltaY))) J.som('vazio', null, { vol: .5 }); }, { passive: true });
  document.addEventListener('pointerlockchange', () => { if (!preso() && mouse.quer && !tela.aberto && !J.morto) { mouse.quer = false; tela.abre('pausa'); } }); // Esc com o mouse preso

  // ---------- começar, salvar e opções ----------
  const COFRE = 'moto-garibaldi', le = () => { try { return JSON.parse(localStorage.getItem(COFRE)) ?? {}; } catch { return {}; } }, grava = o => { try { localStorage.setItem(COFRE, JSON.stringify({ ...le(), ...o })); } catch { /* sem armazenamento, o jogo só não lembra */ } };
  J.salva = () => grava({ jogo: J.guarda() });
  const naMoto = () => { Object.assign(J, { modo: 'moto', quem: 'piloto', trans: null, morto: null, solto: null, carona: null }); if (J.bar.sentado) { J.bar.larga(); J.mesa.acaba(J.piloto); } J.eu.queda = null; Object.assign(s, { caida: 0, emp: 0, empV: 0, lean: 0 }); if (J.carro) { J.carro.moves = false; J.carro = null; } J.piloto.corpo.visible = false; bike.pilot.mesh.visible = true; J.eu.cai = null; J.eu.vida = Math.max(J.eu.vida, 60); $('#cortina').classList.remove('on'); keys.clear(); mouse.solta(); first = true; };
  const recomeca = id => { if (id === 'garupa') { naMoto(); larga(); traffic.clear(s); J.policia.limpa(); } J.missoes.comeca(id); }, naLargada = id => { const q = J.inicios.find(i => i.id === id); naMoto(); if (id === 'garupa') larga(); else reset(q.x, q.z); traffic.clear(s); J.policia.limpa(); J.missoes.perdeu = null; J.missoes.comeca(id); };
  const muda = n => { nivel = n; const q = NIVEIS[n]; level = Math.max(0, SHARP.findIndex(v => v <= q.nitidez)); renderer.setPixelRatio(SHARP[level]); volume.nivel(q.efeitos); wet.on = q.molhado; world.lod.fator = q.perto; traffic.longe = q.gente; traffic.fleet.longe = q.carros; traffic.fleet.sombras(n === 'alta'); slow = seen = 0; size(); };
  let comecou = false; const abreSalvo = () => { comecou = true; J.abre(le().jogo ?? {}); }, hyp2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const livre = ask.has('livre'), acoes = {
    temSalvo: () => !!le().jogo, saldo: () => le().jogo?.dinheiro ?? 150, zera() { comecou = true; J.abre({}); J.arsenal.tem = { maos: {}, pistola: { pente: 12, bolsa: 48 } }; J.arsenal.na = 'maos'; J.missoes.feitas.clear(); J.missoes.perdeu = null; if (J.missoes.atual) J.missoes.encerra(); J.poeGarupa(false); J.eu.vida = 100; J.policia.limpa(); naMoto(); larga(); traffic.clear(s); J.destino = null; J.salva(); },
    novo() { acoes.zera(); if (!livre) J.missoes.comeca('garupa'); }, // ?direto
    joga(id) { if (J.missoes.atual) J.missoes.encerra(); J.poeGarupa(false); if (!comecou) abreSalvo(); naLargada(id); },
    livre() { if (!comecou) abreSalvo(); J.poeGarupa(false); J.aviso('Garibaldi Livre', 'A cidade é sua. As missões estão com M no mapa'); const d = J.missoes.proxima(), q = d && J.inicios.find(i => i.id === d.id); if (q && hyp2(q, s) > 30) J.destino = J.naRua(q.x, q.z); },
    desiste() { if (J.quem === 'garupa') { naMoto(); J.poeGarupa(false); } },
    pausou(on) { keys.clear(); mouse.segura = mouse.zoom = false; if (on) { mouse.quer = false; if (preso()) document.exitPointerLock(); audio?.suspend(); } else { audio?.resume(); if (J.modo === 'pe') mouse.prende(false); } last = undefined; },
    opcoes(o) { grava({ opcoes: o }); J.opcoes = o; engine?.volume(o.volume / 80); J.sons()?.volume(o.volume / 80); J.sons()?.ambiente?.(o.ambiente); if (mexeu || !ask.has('hora') && !ask.has('noite')) live.set({ hour: o.hora }); if (mexeu || !ask.has('clima') && !ask.has('seco')) live.set({ weather: o.clima }); // o endereço vale até alguém mexer no menu
      travada = o.qualidade !== 'auto'; muda(travada ? o.qualidade : mexeu && nivel !== 'alta' ? nivel : fraca ? 'media' : 'alta'); },
  }; let travada = false, mexeu = false, last;

  // ---------- som ----------
  // O navegador só libera áudio depois de uma tecla ou clique. Sem som, o câmbio continua valendo para o mostrador.
  const silent = gearbox(), files = ['moto.wav', 'moto.json'].map(async f => { const q = await fetch('./assets/' + f); if (!q.ok) throw new Error(f + ' não encontrado'); return f.endsWith('json') ? q.json() : q.arrayBuffer(); });
  let engine = null, audio = null, gear = 1, turns = 0, running = false; for (const f of files) f.catch(() => {}); // o erro aparece em listen
  const listen = async () => {
    removeEventListener('keydown', listen); removeEventListener('pointerdown', listen);
    try { audio = new AudioContext(); audio.resume(); engine = await createEngine(audio, ...await Promise.all(files)); live.sound(createRainSound(audio, engine.bus)); traffic.sound(createStreetSound(audio, engine.bus, engine.loops)); const sons = await createSons(audio, engine.saida, camera); J.ligaSom(sons); { const g = audio.createGain(); g.gain.value = .16; engine.bus.connect(g).connect(sons.eco); } engine.estouro = v => sons.toca('estouro', s, { vol: v, tom: .9 + Math.random() * .3 }); { const m = mexeu; mexeu = false; acoes.opcoes(tela.opcoes); mexeu = m; } if (tela.aberto) audio.suspend(); setTimeout(() => running = true, CATCH * 1000); } // a moto só anda depois que o motor pega
    catch (e) { console.warn('Sem som:', e); running = true; }
  };
  addEventListener('keydown', listen); addEventListener('pointerdown', listen);
  addEventListener('visibilitychange', () => audio?.[document.hidden ? 'suspend' : 'resume']());

  const NADA = new Set(), naRuaMoto = (p, r) => world.fixo(p, r) || null;
  function step(dt) {
    const T = J.modo === 'moto' && !J.trans && !J.morto && !J.carona ? keys : NADA, up = s.air > .06, gas = running && T.has('KeyW'), rev = T.has('KeyS'), brake = T.has('Space'), turn = T.has('KeyA') - T.has('KeyD') + (J.bar.zonzo > .05 && Math.abs(s.v) > 2 ? Math.sin(performance.now() / 700) * J.bar.zonzo * .7 : 0), puxa = T.has('ShiftLeft') || T.has('ShiftRight') || T.has('KeyX'); if (s.caida) escorrega(s, dt); else if (T === NADA && !J.morto) s.v = 0; // sem ninguém pilotando, a moto espera
    const road = world.nearRoad(s.x, s.z, 40), onRoad = road && (road.d < 3 || world.paved(s.x, s.z)), vmax = onRoad ? 30 : 11;
    // no ar (up) não há tração, freio nem curva
    const alta = Math.min(1, s.emp / .4), pouso = empina(s, { puxa, gas, freio: brake || rev, vira: s.steer, up, dt }); if (pouso) { if (pouso.bate > .6) { engine?.thump(Math.min(1, pouso.bate / 4)); s.land = Math.max(s.land, pouso.bate); } J.empinou(pouso.metros); }
    if (gas && !s.sliding && !up) s.v += thrust(s.v, vmax) * (1 - .3 * alta) * dt;
    if (rev && !up) s.v = s.v > .2 ? Math.max(0, s.v - 15 * dt) : Math.max(-3, s.v - 5 * dt);
    if (brake && !s.sliding && !up) s.v = Math.sign(s.v) * Math.max(0, Math.abs(s.v) - 13 * dt); // freio traseiro: segura menos que os dois juntos (S)
    if (!gas && !rev && !up) s.v -= s.v * .35 * dt;
    if (s.v > vmax && !up) s.v += (vmax - s.v) * 2.5 * dt;
    const fx = Math.sin(s.h), fz = Math.cos(s.h), slope = (world.H(s.x + fx, s.z + fz) - world.H(s.x - fx, s.z - fz)) / 2;
    if (Math.abs(s.v) > .5 && !up) s.v -= slope * AIR.gravity * dt;

    s.steer += (turn - s.steer) * Math.min(1, 7 * dt);
    const av = Math.abs(s.v), yaw = up || s.caida ? 0 : (1 - .55 * alta) * s.steer * Math.min(1.9, 8.5 / (av + .01)) * Math.min(1, av / 3) * Math.sign(s.v);
    if (!up) slide(s, { brake, gas, yaw, dt });
    s.slide += ((s.sliding ? s.steer : 0) - s.slide) * Math.min(1, 9 * dt);
    if (!up || s.caida) s.lean += ((s.caida ? s.caida * TOMBO.lado : s.sliding ? s.steer * .42 : Math.atan(s.v * yaw / 9.8)) - s.lean) * Math.min(1, (s.caida ? 7 : J.trans?.sobe ? 3.4 : 9) * dt);
    const x0 = s.x, z0 = s.z, way = s.h - s.slip; // way: para onde ela anda de fato
    s.x = clamp(s.x + Math.sin(way) * s.v * dt, world.bounds.x0, world.bounds.x1);
    s.z = clamp(s.z + Math.cos(way) * s.v * dt, world.bounds.z0, world.bounds.z1);

    if (world.wet(s.x, s.z) && !world.wet(x0, z0)) { if (Math.abs(s.v) > 2) puffs.splash(s.x, s.y + .2, s.z, Math.abs(s.v)); s.x = x0; s.z = z0; s.v *= -.25; } // moto não nada
    let hit = world.fixo(s, .6), baixo = false; for (const c of traffic.lista) if (!c.moves || c.ia || c === J.carro) { const q = encosta(c, s, .5); if (q) { hit = q; baixo = true; if (c.v !== undefined && Math.abs(s.v) > 6 && !c.moves) { c.solto = true; c.v += Math.sin(s.h - c.h + Math.PI / 2) * s.v * .06; } } } const W = world.bounds, nx = (s.x <= W.x0) - (s.x >= W.x1), nz = (s.z <= W.z0) - (s.z >= W.z1); if (nx || nz) hit = { nx: nx / Math.hypot(nx, nz), nz: nz / Math.hypot(nx, nz) }; // o fim do mapa é uma parede como as outras
    for (const t of treeGrid.near(s.x, s.z, 1)) { const dx = s.x - t.x, dz = s.z - t.z, d = Math.hypot(dx, dz) || 1e-6; if (d < .8) { hit = { nx: dx / d, nz: dz / d }; s.x = t.x + dx / d * .8; s.z = t.z + dz / d * .8; } }
    { const c = traffic.hit(s, .5); if (c) { hit = c; baixo = true; } }
    if (Math.abs(s.v) < 3.2) for (const p of [...staff.people, ...J.gente()]) { if (p.cai) continue; const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz) || 1e-6; if (d < .7) { hit = { nx: dx / d, nz: dz / d }; s.x = p.x + dx / d * .7; s.z = p.z + dz / d * .7; } } // encurralado, sem ter para onde desviar
    s.pico = s.caida ? 0 : Math.max(Math.abs(s.v), (s.pico ?? 0) * Math.exp(-dt / .3)); // a maior velocidade do último instante
    if (hit) { // desliza rente à parede e perde velocidade conforme o ângulo
      const into = -(Math.sin(way) * hit.nx + Math.cos(way) * hit.nz) * Math.sign(s.v || 1);
      if (into > 0) J.bateuMoto(into * Math.abs(s.v), hit, baixo); if (into * Math.abs(s.v) > 4) engine?.thump(into * Math.abs(s.v) / 12), puffs.crash(s.x - hit.nx * .5, s.y + .5, s.z - hit.nz * .5, hit.nx, hit.nz, Math.abs(s.v) * into);
      if (into > 0 && s.vy > 0) s.vy *= 1 - Math.min(1, into); // a parede também tira o impulso da ladeira
      if (into > 0 && s.slip) { s.v *= 1 - .85 * into; s.slip *= .5; } else if (into > 0) { s.v *= 1 - .85 * into; const tx = -hit.nz, tz = hit.nx, k = Math.sign(tx * Math.sin(s.h) + tz * Math.cos(s.h)) || 1; const d = Math.atan2(tx * k, tz * k) - s.h; if (into < .8) s.h += Math.atan2(Math.sin(d), Math.cos(d)) * .3; }
      if (!s.caida && Math.abs(s.v) < 3 && s.pico > QUEDA.bate + 1) { const v = s.pico; s.pico = 0; J.bateuMoto(v, { nx: -Math.sin(way), nz: -Math.cos(way), v }, baixo); } // entalou entre dois carros: nenhum toque foi de frente, mas ela parou de vez
    }
    s.spin += s.v * Math.cos(s.slip) * dt / WHEEL; s.rear += (!brake ? s.v * Math.cos(s.slip) : s.sliding && gas ? 14 : 0) * dt / WHEEL; if (up && gas) s.rear += 25 * dt; // no ar ela dispara
    // o freio trava a de trás; acelerando junto, ela patina
    if (Math.hypot(s.x - x0, s.z - z0) > 2) s.free = NaN;
    const dx = Math.sin(way), dz = Math.cos(way), rate = dt > 0 ? climb(world.H, s.x, s.z, dx, dz, ((s.x - x0) * dx + (s.z - z0) * dz) / dt) : 0; // o que ela andou de fato, não s.v: contra a parede é zero
    const fall = fly(s, { ground: world.H(s.x, s.z) + (s.deck = world.floor(s.x, s.z)), rate, dt }); if (fall > 1.2) engine?.thump(fall / 6); if (fall > 2) { s.land = fall; s.v *= 1 - Math.min(.2, fall * .012); }
    s.pitch += s.air > .06 ? (Math.atan2(s.vy, Math.max(4, Math.abs(s.v))) * Math.sign(s.v || 1) - s.pitch) * Math.min(1, 1.6 * dt) : (Math.atan(slope) - s.pitch) * Math.min(1, 10 * dt); // no ar o nariz acompanha a trajetória, devagar
    s.rough += (!onRoad - s.rough) * Math.min(1, 6 * dt);
    s.gas = gas; s.brake = brake || rev; s.front = rev; s.skid = !up && onRoad && (s.caida && Math.abs(s.v) > 1 || brake && s.v > 5 || s.sliding || Math.abs(s.slip) > .25 && s.v > 2); s.offroad = !onRoad && !up;
  }

  // ---------- partículas ----------
  const pipe = new THREE.Vector3(), rear = new THREE.Vector3(), tread = new THREE.Vector3(), marks = createMarks(scene);
  function effects(dt) {
    if (dt < 1e-3) return;
    const dx = Math.sin(s.h), dz = Math.cos(s.h), v = Math.abs(s.v);
    bike.root.updateMatrixWorld(); bike.pipe.getWorldPosition(pipe); bike.root.localToWorld(rear.set(0, .1, -.75));
    if (running) puffs.exhaust(pipe, dx * (s.v * .5 - 1), dz * (s.v * .5 - 1), s.gas ? 26 - Math.min(v, 18) : 5, dt); // mais fumaça arrancando do que em velocidade
    if (s.offroad && v > 2) puffs.dust(rear, dx * s.v * .25, dz * s.v * .25, v, dt);
    if (world.stack && Math.hypot(world.stack.x - s.x, world.stack.z - s.z) < 350) puffs.steam(world.stack, dt);
    if (s.land) { const t = Math.min(s.land, 10) * .04; s.offroad ? puffs.dust(rear, dx * s.v * .25, dz * s.v * .25, 8, t) : puffs.skid(rear, t); s.land = 0; } // poeira do pouso
    if (s.skid) { puffs.skid(rear, s.sliding ? dt * 2 : dt); marks.at(tread.set(rear.x, s.y + .05, rear.z)); } else marks.stop();
    if (!calm && Math.random() < 7 * dt) { const near = [...treeGrid.near(s.x + dx * 18, s.z + dz * 18, 22)].filter(t => t.t === 0); if (near.length) puffs.leaf(near[Math.random() * near.length | 0]); }
    birds.update(dt, s, s.h); if (!calm) world.verge.time.value += dt * (.6 + Math.hypot(...live.now.wind) * .12); puffs.update(dt, renderer.domElement.height);
  }

  // ---------- câmera ----------
  const cam = new THREE.Vector3(), look = new THREE.Vector3(), CAMS = [[6.2, 2.7], [11, 5.5]], LOOK = -.4; let first = true, peek = 0, aimH = 0; // peek: 1 = Q (esquerda), -1 = E (direita). LOOK: quanto o piloto olha para baixo, para ver o painel (rad)
  function follow(dt) {
    const vista = J.modo === 'moto' && !J.trans && J.camPrimeira() ? view : view === 2 ? 0 : view; peek += (keys.has('KeyQ') - keys.has('KeyE') - peek) * (1 - Math.exp(-7 * dt)); const side = Math.abs(peek), mix = (a, b) => a + (b - a) * side;
    const near = vista === 2 ? .28 : .4, fov = (vista === 2 ? 70 : 60) + clamp(s.v, 0, 30) * (vista === 2 ? .25 : .5);
    if (near !== camera.near || Math.abs(fov - camera.fov) > .05) { camera.fov += (fov - camera.fov) * (near !== camera.near ? 1 : Math.min(1, 4 * dt)); camera.near = near; camera.updateProjectionMatrix(); }
    if (vista === 2) { bike.pilot.eye.getWorldPosition(camera.position); bike.pilot.eye.getWorldQuaternion(camera.quaternion); camera.rotateY(peek * 1.4); camera.rotateX(mix(LOOK, -.12)); first = true; return; }
    // derrapando, a câmera fica mais atrás do caminho do que da moto, para se ver a traseira sair
    const to = s.h - s.slip * .55 - aimH; aimH = first ? s.h : aimH + Math.atan2(Math.sin(to), Math.cos(to)) * (1 - Math.exp(-(s.sliding || Math.abs(s.slip) > .1 ? 4 : 18) * dt));
    const fx = Math.sin(aimH), fz = Math.cos(aimH), d = mix(CAMS[vista][0], 3.7), up = mix(CAMS[vista][1], 1.35), a = aimH - peek * Math.PI / 2, eye = { x: s.x - Math.sin(a) * d, z: s.z - Math.cos(a) * d }; // Q e E giram a câmera até o lado da moto
    if (side > .02) world.solid(eye, .4); const { x, z } = eye; // sem entrar nas casas
    const want = new THREE.Vector3(x, Math.max(world.H(x, z) + 1.2, s.y + up - Math.tan(s.pitch) * d * mix(.6, 0)), z);
    const k = first ? 1 : mix(1 - Math.exp(-7 * dt), 1); first = false; // de lado acompanha sem atraso, senão a moto sai do quadro ao correr
    cam.lerp(want, k); look.lerp(new THREE.Vector3(s.x + fx * mix(7, 0), s.y + mix(1.25, .95) + Math.tan(s.pitch) * mix(7, 0), s.z + fz * mix(7, 0)), k);
    camera.position.copy(cam); camera.lookAt(look);
  }
  function frame(dt) {
    if (tela.aberto) dt = 0;
    const n = Math.max(1, Math.ceil(Math.abs(s.v) * dt / .3)), dono = J.modo === 'moto' && !J.trans; if (dt > 0) for (let i = 0; i < n; i++) step(dt / n);
    const olhos = dono && view === 2 && J.camPrimeira(); { const [f, u] = s.emp ? apoio(s.pitch, s.emp) : [0, 0]; bike.root.position.set(s.x + Math.sin(s.h) * f, s.y + u, s.z + Math.cos(s.h) * f); bike.root.rotation.set(-s.pitch - s.emp, s.h, 0, 'YXZ'); } bike.pilot.hideHead(olhos);
    bike.update({ steerAngle: clamp(s.steer * clamp(.42 - Math.abs(s.v) * .018, .06, .42) * (1 - Math.abs(s.slide)) - Math.sin(s.slip) * .5, -.42, .42), slide: s.slide, slip: s.slip, rear: s.rear, front: s.front, lean: s.lean, spin: s.spin, v: s.v, gas: s.gas, brake: s.brake && s.v > -.1, offroad: s.offroad, y: s.y, pitch: s.pitch, air: s.air, emp: s.emp, bump: z => { const x = s.x + Math.sin(s.h) * z, y = s.z + Math.cos(s.h) * z, d = world.floor(x, y) - s.deck; return s.rough * bumps(x, y) + Math.sign(d) * Math.max(0, Math.abs(d) - s.air); }, dt, rpm: running && dono ? turns : 0, gear, first: olhos });
    J.update(dt); const f = J.foco, h = J.modo === 'pe' ? J.eu.yaw : f.h, fy = f.y ?? s.y; sun.target.position.set(f.x + Math.sin(h) * 35, fy, f.z + Math.cos(h) * 35); snap(sun.target.position); sun.position.copy(sun.target.position).addScaledVector(sky.sun, 150);
    if (dt > 0) { ({ gear, rpm: turns } = (engine ? engine.update({ v: s.v, gas: s.gas, brake: s.brake, skid: s.skid, off: !dono, dt }) : silent.step({ v: s.v, gas: s.gas, brake: s.brake, dt }))); }
    staff.update(dt, f, camera.position); effects(dt); if (dt > 0) J.olha(dt, follow); live.update(dt, camera.position); traffic.update(dt, J.modo === 'moto' ? s : { x: f.x, z: f.z, h, v: f.v ?? 0 }, camera, olhos, live.now.rain, J.outros); tela.hud(dt || .1);
    mouse.giro = mouse.sobe = 0; draw(dt); bike.mirrors.render(renderer, scene, olhos);
  }
  function size() { renderer.setSize(innerWidth, innerHeight); volume.resize(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } addEventListener('resize', size); size();
  // ponytail: só desce, nunca volta a subir; evita ficar oscilando. Com a qualidade escolhida no menu, não mexe
  const adapt = ms => {
    if (ms > 400 || travada || tela.aberto) return; // aba voltou do segundo plano
    slow += ms > 24; if (++seen < 70) return;
    if (slow > 42 && nivel !== 'baixa') { muda(nivel === 'alta' ? 'media' : 'baixa'); J.aviso('Imagem mais leve', 'Para o jogo correr melhor. Dá para mudar nas opções'); }
    seen = slow = 0;
  };
  marca('jogo'); tela.liga({ J, s, opcoes: le().opcoes, acoes, painel: { marcha: () => !running ? 'ligando' : s.emp > .25 && s.empD > 5 ? `empinando · ${Math.round(s.empD)} m` : s.v < -.1 ? 'ré' : gear + 'ª' } });
  const quadros = t => { const ms = t - (last ?? t); last = t; adapt(ms); frame(Math.min(.05, ms / 1000)); };
  mexeu = true; J.olha(.001, follow); if (ask.has('direto')) acoes.novo(); else tela.abre('inicio');
  window.game = { tempos, muda, get nivel() { return nivel; }, placa, J, tela, acoes, mouse, GLOW, staff, street: traffic, WET, wet, live, rain, birds, hide, bike, volume, size, puffs, adapt, scene, sky, s, frame, keys, view: v => view = v, world, renderer, camera, get engine() { return engine; }, 
    shot(p, t) { camera.position.set(...p); camera.lookAt(...t); camera.updateMatrixWorld(); draw(); } }; // para testes no console
  // os shaders compilam em paralelo, sem travar a aba; depois o primeiro quadro já os encontra prontos
  renderer.setAnimationLoop(null); $('#load').textContent = 'Preparando as luzes…'; bike.root.updateMatrixWorld(true); renderer.setRenderTarget(volume.scene); try { await renderer.compileAsync(scene, camera); } catch (e) { console.warn(e); } renderer.setRenderTarget(null); marca('shaders');
  frame(0); marca('primeiro quadro'); renderer.setAnimationLoop(quadros); $('#load').style.display = 'none';
}
