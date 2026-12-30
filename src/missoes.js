// Missões. Só a regra, sem Three.js: J é a ponte com o jogo (jogo.js) e, nos testes, um jogo de mentira. Histórias, lugares marcados e personagens são invenção.
import { hyp } from './gente.js';

const ACHA = 45, PARA = 16, LENTO = .9, DESCE = 1.5, SOBE = 1.4, VE = 2.2, ESCAPA = 70; // m: distância em que a vítima é notada e em que o garupa desce; m/s; s para descer, subir e ver a queda; m: sumiu
export const TEMPO = { DESCE, SOBE };

/** Entregas e corrida: pontos do mapa por onde passar, encaixados na rua mais perto. */
const ENTREGA = [[-930, -300], [-640, -230], [-535, -160], [-722, -10]], VOLTA = [[-430, -10], [-180, 9], [37, -91], [230, -96], [140, 27], [-100, 17], [-400, -166], [-535, -100], [-560, 0]];

export const MISSOES = [
  { id: 'garupa', nome: 'Caça a vítima', resumo: 'Leve o garupa pela Buarque até achar quem ele procura.', paga: 600, onde: { s: 106, t: 0 }, veiculo: 'moto',
    comeca(m, J) { m.fase = 'ir'; J.poeGarupa(true); m.vitima = J.criaVitima(); },
    fim(m, J) { J.tiraVitima(); },
    passo(m, J, dt) {
      const v = m.vitima, vai = f => { m.fase = f; m.t = 0; };
      if (m.fase === 'ir') { m.achou = J.modo === 'moto' && hyp(J.s, v) < (m.achou ? ACHA + 12 : ACHA); if (J.semGarupa) return; if (m.achou && !m.disse) { m.disse = true; J.aviso('Achou!', 'É o homem de camisa vermelha. Pare a moto perto dele'); } if (J.modo === 'moto' && hyp(J.s, v) < PARA && Math.abs(J.s.v) < LENTO && !(J.s.air > .06)) { vai('descer'); J.trocaPara('garupa'); } }
      else if (m.fase === 'descer') { if (m.t > DESCE) { vai('cacar'); J.aviso('Você é o garupa', 'Um tiro só não resolve: acerte várias vezes'); } }
      else if (m.fase === 'cacar') { if (v.cai) { vai('voltar'); J.aviso('Resolvido', 'Volte para a moto'); } else if (v.foge > 0 && hyp(J.foco, v) > ESCAPA) return ['falha', 'A vítima escapou']; }
      else if (m.fase === 'voltar') { if (m.t > VE && hyp(J.eu, J.s) < 1.7) { vai('subir'); J.trocaPara('piloto'); } }
      else if (m.fase === 'subir') { if (m.t > SOBE) { if (!J.policia.estrelas) return 'feita'; vai('sumir'); J.aviso('Polícia!', 'Suma daqui até as estrelas apagarem'); } }
      else if (m.fase === 'sumir' && !J.policia.estrelas) return 'feita';
    },
    texto(m, J) { const v = m.vitima; return { ir: () => J.modo !== 'moto' ? ['Volte para a moto', hyp(J.foco, J.s)] : J.semGarupa ? ['Espere o garupa subir'] : m.achou ? ['Achou! Pare a moto perto dele', hyp(J.s, v)] : ['Vá andando pela Buarque até achar a vítima'], descer: () => ['O garupa está descendo…'], cacar: () => [v.foge > 0 ? 'Ele está fugindo! Acerte a vítima' : 'Acerte a vítima', hyp(J.foco, v), v.vida / v.max], voltar: () => ['Volte para a moto', hyp(J.eu, J.s)], subir: () => ['Subindo na moto…'], sumir: () => ['Despiste a polícia'] }[m.fase](); },
    alvo(m, J) { return m.fase === 'ir' ? J.modo !== 'moto' ? { ...at(J.s), tipo: 'moto' } : m.achou ? { ...at(m.vitima), tipo: 'vitima' } : null : /descer|cacar/.test(m.fase) ? { ...at(m.vitima), tipo: 'vitima' } : m.fase === 'voltar' ? { ...at(J.s), tipo: 'moto' } : null; } },

  { id: 'chuvisco', nome: 'Uma cerveja no Chuvisco', resumo: 'Sem pressa: senta na mesa da calçada e pede uma bem gelada.', paga: 250, onde: { s: 196, t: 0 },
    comeca(m, J) { m.antes = J.bar.total; J.aviso('Uma cerveja no Chuvisco', 'Vá até o bar, na Buarque de Macedo'); },
    passo(m, J) { if (J.bar.total > m.antes) m.bebeu = true; if (m.bebeu && !J.bar.sentado) return 'feita'; },
    texto(m, J) { const b = J.bar, d = hyp(J.foco, b.lugar); if (b.sentado) return b.fase === 'pede' ? ['Peça uma cerveja'] : /bebe|gole/.test(b.fase) ? ['Tome a cerveja, com calma', undefined, b.nivel] : m.bebeu ? ['Pague e levante'] : ['O garçom já vem']; return J.modo !== 'pe' && d < 22 ? ['Estacione e desça'] : J.modo === 'pe' && d < 14 ? ['Sente à mesa da calçada', d] : ['Vá até o Bar do Chuvisco', d]; },
    alvo(m, J) { return J.bar.sentado ? null : { ...at(J.bar.lugar), tipo: hyp(J.foco, J.bar.lugar) < 14 ? 'mesa' : 'ponto' }; } },

  { id: 'entrega', nome: 'Entrega rápida', resumo: 'Quatro encomendas, quatro endereços, pouco tempo.', paga: 350, onde: { s: 292, t: 0 },
    comeca(m, J) { m.i = 0; m.pontos = ENTREGA.map(p => J.naRua(...p)); let l = 0, a = J.foco; for (const p of m.pontos) { l += J.caminho(a, p); a = p; } m.resta = 14 + l / 9.5; J.aviso('Entrega rápida', 'Leve tudo antes que o tempo acabe'); },
    passo(m, J, dt) { if ((m.resta -= dt) < 0) return ['falha', 'O tempo acabou']; if (hyp(J.foco, m.pontos[m.i]) < 6.5) { m.i++; J.som('dinheiro'); if (m.i >= m.pontos.length) return 'feita'; J.aviso(`Entregue: ${m.i} de ${m.pontos.length}`, 'Próximo endereço no mapa'); } },
    texto(m, J) { return [`Entrega ${m.i + 1} de ${m.pontos.length} · ${relogio(m.resta)}`, hyp(J.foco, m.pontos[m.i])]; }, alvo: m => ({ ...at(m.pontos[m.i]), tipo: 'ponto' }) },

  { id: 'encomenda', nome: 'Carro sob encomenda', resumo: 'Alguém quer um certo Fusca. Inteiro, de preferência.', paga: 700, onde: { x: -700, z: -176 },
    comeca(m, J) { m.fase = 'achar'; m.carro = J.poeCarro('fusca', -620, -334, '#c2342b'); J.aviso('Carro sob encomenda', 'Ache o Fusca vermelho'); },
    passo(m, J) {
      const c = m.carro; if (c.vida <= 0) return ['falha', 'O carro foi destruído'];
      if (m.fase === 'achar') { if (J.carro === c) { m.fase = 'levar'; J.crime('roubar', 70); J.aviso('O dono viu!', 'Despiste a polícia e leve à oficina'); } }
      else if (hyp(c, J.lugar('oficina')) < 7 && J.carro === c && Math.abs(c.v) < 2) { if (J.policia.estrelas) { if (!m.avisou) { m.avisou = true; J.aviso('Com a polícia atrás, não', 'Despiste primeiro'); } } else { m.bonus = Math.round(c.vida * 3); J.saiDoCarro(true); return 'feita'; } }
    },
    texto(m, J) { return m.fase === 'achar' ? ['Pegue o Fusca vermelho', hyp(J.foco, m.carro)] : J.carro !== m.carro ? ['Volte para o Fusca', hyp(J.foco, m.carro)] : J.policia.estrelas ? ['Despiste a polícia', undefined, m.carro.vida / 100] : ['Leve o Fusca à oficina', hyp(m.carro, J.lugar('oficina')), m.carro.vida / 100]; },
    alvo(m, J) { return J.carro === m.carro ? { ...at(J.lugar('oficina')), tipo: 'ponto' } : { ...at(m.carro), tipo: 'ponto' }; } },

  { id: 'racha', nome: 'Racha', resumo: 'Uma volta pela cidade contra o relógio.', paga: 450, onde: { x: -560, z: -2 },
    comeca(m, J) { m.i = 0; m.tempo = 0; m.pontos = VOLTA.map(p => J.naRua(...p)); let l = 0, a = J.foco; for (const p of m.pontos) { l += J.caminho(a, p); a = p; } m.limite = 10 + l / 13; J.aviso('Racha', `Uma volta em ${relogio(m.limite)}`); },
    passo(m, J, dt) { if (J.modo === 'pe' && (m.pe = (m.pe ?? 0) + dt) > 20) return ['falha', 'Racha é em cima de rodas']; m.tempo += dt; if (m.tempo > m.limite) return ['falha', 'O tempo acabou']; if (hyp(J.foco, m.pontos[m.i]) < 10) { m.i++; J.som('ponto'); if (m.i >= m.pontos.length) { m.bonus = Math.round((m.limite - m.tempo) * 8); return 'feita'; } } },
    texto(m, J) { return [`Ponto ${m.i + 1} de ${m.pontos.length} · ${relogio(m.limite - m.tempo)}`, hyp(J.foco, m.pontos[m.i])]; }, alvo: m => ({ ...at(m.pontos[m.i]), tipo: 'ponto' }) },

  { id: 'cerco', nome: 'Cerco', resumo: 'Alguém deu seu nome para a polícia. Aguente firme.', paga: 900, onde: { x: -720, z: -34 },
    comeca(m, J) { m.fase = 'aguenta'; m.resta = 75; J.arsenal.ganha('smg', 90); J.procura(3); J.aviso('Cerco', 'Fique vivo até a poeira baixar'); },
    passo(m, J, dt) { if (m.fase === 'aguenta') { J.procura(3); if ((m.resta -= dt) <= 0) { m.fase = 'sumir'; J.aviso('Agora suma!', 'Saia da vista deles até as estrelas apagarem'); } } else if (!J.policia.estrelas) return 'feita'; },
    texto: m => m.fase === 'aguenta' ? [`Sobreviva · ${relogio(m.resta)}`] : ['Despiste a polícia'], alvo: () => null },
];
const at = p => ({ x: p.x, y: p.y, z: p.z }), relogio = t => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;
export { relogio };

/** Começa, acompanha e encerra uma missão por vez. */
export function criaMissoes(J) {
  const M = { proxima: () => MISSOES.find(d => !M.feitas.has(d.id)) ?? null, atual: null, m: null, feitas: new Set(), ultima: null, perdeu: null,
    comeca(id) { if (M.atual) M.encerra(); const d = MISSOES.find(q => q.id === id); M.atual = d; M.ultima = id; M.perdeu = null; M.m = { t: 0 }; d.comeca(M.m, J); return d; },
    encerra() { M.atual?.fim?.(M.m, J); M.atual = null; M.m = null; },
    falha(motivo) { if (!M.atual) return; M.perdeu = { nome: M.atual.nome, motivo, t: 0 }; M.encerra(); J.resultado?.({ ok: false, nome: M.perdeu.nome, motivo }); },
    passo(dt) {
      if (M.perdeu && (M.perdeu.t += dt) > 25) M.perdeu = null; if (!M.atual) return; M.m.t += dt; const d = M.atual, r = d.passo(M.m, J, dt);
      if (r === 'feita') { const nova = !M.feitas.has(d.id), total = d.paga + (M.m.bonus ?? 0); M.feitas.add(d.id); M.encerra(); J.ganha(total); J.resultado?.({ ok: true, nome: d.nome, total, nova, proxima: M.proxima() }); } else if (r) M.falha(r[1]);
    },
    texto: () => M.atual ? M.atual.texto(M.m, J) : M.perdeu ? [`${M.perdeu.motivo} · Enter: tentar de novo`] : null,
    alvo: () => M.atual?.alvo(M.m, J) ?? null };
  return M;
}
