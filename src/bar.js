// A cena da cerveja: sentar, o garçom vem, pedir, ele serve, tomar em goles, pedir outra ou pagar e levantar. Sem Three.js; mesa.js desenha.
// O Bar do Chuvisco existe (R. Buarque de Macedo, 3184) e a fachada é a dele. O garçom, as falas e o preço são invenção.
export const BAR = { preco: 12, goles: 5, copos: 3, zonzo: .3, passa: 80 }; // R$ por cerveja; goles por copo; quantas o garçom serve; zonzeira por copo (0 a 1) e s para uma inteira passar
export const TEMPO = { senta: 1.25, vem: 2.1, volta: 1.9, dentro: 1.3, poe: .9, serve: 2.2, gole: 2.1, levanta: 1.1 }; // s de cada parte
const DEPOIS = ['Ah… bem gelada.', 'Que vista, a Buarque.', 'Essa desceu redonda.', 'Dia bom para não fazer nada.', 'Última gota.'];

/** J: { fala(quem, texto), som(nome), dinheiro, cobra(valor) }. B.usa() é a tecla E e B.sai(), a tecla F. */
export function criaBar(J) {
  const vai = f => { B.fase = f; B.t = 0; }, fala = (t, quem = 'Garçom') => J.fala?.(quem, t), som = n => J.som?.(n);
  const B = { fase: 'livre', t: 0, copos: 0, goles: 0, nivel: 0, total: 0, zonzo: 0, conta: 0,
    get sentado() { return B.fase !== 'livre'; }, get gole() { return B.fase === 'gole' ? B.t / TEMPO.gole : 0; },
    senta() { if (B.sentado) return false; Object.assign(B, { copos: 0, goles: 0, nivel: 0, conta: 0 }); vai('senta'); return true; },
    /** O que as teclas fazem agora: [[tecla, texto]]. */
    opcoes() { const pagar = B.conta ? `pagar R$ ${B.conta} e levantar` : 'levantar'; return { pede: [['E', 'pedir uma cerveja'], ['F', 'levantar']], bebe: [['E', B.goles ? 'mais um gole' : 'tomar um gole']], acabou: [...B.copos < BAR.copos ? [['E', 'pedir mais uma']] : [], ['F', pagar]] }[B.fase] ?? []; },
    usa() {
      if (B.fase === 'pede') { fala('Uma cerveja bem gelada!', 'Você'); vai('volta'); } else if (B.fase === 'bebe') { vai('gole'); som('gole'); } else if (B.fase === 'acabou') { if (B.copos >= BAR.copos) return; fala('Mais uma, por favor!', 'Você'); vai('volta'); } else return false; return true;
    },
    sai() { if (B.fase !== 'pede' && B.fase !== 'acabou') return false; if (B.conta) { const falta = J.dinheiro < B.conta; J.cobra?.(Math.min(B.conta, J.dinheiro)); fala(falta ? 'O resto fica por conta da casa.' : 'Valeu, volte sempre!'); } vai('levanta'); return true; },
    /** Levanta na hora, sem conta: tiro, susto, polícia. */
    larga() { if (B.sentado) vai('livre'); },
    passo(dt) {
      if (!B.sentado) { B.zonzo = Math.max(0, B.zonzo - dt / BAR.passa); return null; } B.t += dt; const T = TEMPO[B.fase];
      if (B.fase === 'serve') { const k = Math.min(1, Math.max(0, (B.t - .5) / (T - .8))); if (k > 0 && !B.nivel) som('serve'); B.nivel = k; }
      if (T === undefined || B.t < T) return null;
      if (B.fase === 'senta') vai('vem'); else if (B.fase === 'vem') { fala(B.pediu ? 'Bem gelada, como pediu.' : 'Buenas! O que vai ser hoje?'); vai(B.pediu ? 'poe' : 'pede'); } else if (B.fase === 'volta') { B.pediu = true; vai('dentro'); } else if (B.fase === 'dentro') vai('vem');
      else if (B.fase === 'poe') { B.pediu = false; som('tampa'); B.nivel = 0; vai('serve'); } else if (B.fase === 'serve') { B.nivel = 1; B.goles = 0; B.copos++; B.conta += BAR.preco; som('brinde'); fala(['Saúde!', 'Essa é a segunda, hein?', 'Terceira e última. A moto dorme aqui.'][B.copos - 1]); vai('bebe'); }
      else if (B.fase === 'gole') { B.goles++; B.nivel = 1 - B.goles / BAR.goles; fala(DEPOIS[B.goles - 1], 'Você'); if (B.goles < BAR.goles) vai('bebe'); else { B.total++; B.zonzo = Math.min(1, B.zonzo + BAR.zonzo); if (B.copos >= BAR.copos) fala('Chega por hoje, vivente. Vá a pé!'); vai('acabou'); } }
      else if (B.fase === 'levanta') { vai('livre'); return 'levantou'; } return null;
    } };
  return B;
}
