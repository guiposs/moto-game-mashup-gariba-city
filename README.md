# Moto Garibaldi

Jogo de moto no navegador, na região da Av. Independência, Garibaldi/RS.

    python3 tools/serve.py           # abra o endereço que aparecer (http://localhost:8123, se a porta estiver livre)
    node tests/geo.test.mjs          # checagem do mapa e das colisões
    sh tools/build.sh                # gera dist/, a versão enxuta para publicar (precisa de Node)
    python3 tools/serve.py dist      # testa essa versão, em http://localhost:8124
    python3 tools/build_map.py       # regenera data/map.json (--refresh baixa tudo de novo)

- `src/world.js`: ruas, prédios, pontos conhecidos e árvores · `src/bike.js`: moto, a partir de `moto_scrambler.glb` (com `?leve` no endereço usa `moto_scrambler_leve.glb`) · `src/finish.js`: acabamentos PBR da moto e do piloto (metal, verniz, couro, tecido) · `src/rider.js`: piloto humano com esqueleto de 20 ossos (tronco animado, braços e pernas por cinemática inversa; teste em `node tests/rider.test.mjs`) · `src/main.js`: pilotagem, câmera e HUD
- **Reais:** traçado das ruas, contorno dos prédios, ferrovia, nomes e relevo (SRTM 30 m, suavizado).
- **Observados no local:** as fachadas da Rua Buarque de Macedo até a Rua Júlio de Castilhos (do Gariba City).
- **Inventados:** altura, cor e fachada dos demais prédios, larguras de rua, árvores, postes, faixas e morros ao fundo.

Mapa © colaboradores do OpenStreetMap (ODbL): manter o crédito na tela. Three.js: licença MIT em `vendor/LICENSE`.

Materiais: `src/surfaces.js` gera os mapas de normais e de rugosidade (reboco, telha, pedra, madeira, paralelepípedo…); `NOISE`, `NORMAL_POWER`, `GLOSS` e `AO`, em `src/world.js`, regulam manchas, relevo, brilho e oclusão de ambiente (calculada ao carregar em `src/ao.js`). O calçamento de paralelepípedo segue o OpenStreetMap; trechos sem informação ficam como asfalto.

Hora e clima reais: `src/live.js` põe no jogo a hora e o tempo de Garibaldi agora. O sol, a lua e as fases são calculados em `src/sun.js`; o clima vem do [Open-Meteo](https://open-meteo.com) (`src/weather.js`, sem chave, CC BY 4.0: manter o crédito na tela; o plano grátis é só para uso não comercial), consultado a cada 10 min. Só as coordenadas da cidade são enviadas. Sem internet, o relógio continua certo e o céu fica com sol e poucas nuvens. Tecla **N**: agora, dia, tarde, noite. Tecla **T**: agora, sol, nublado, chuva, trovoada, neblina, depois da chuva. No endereço: `?hora=18.5`, `?clima=chuva`. As intensidades de luz ficam em `apply()`; o teste é `node tests/weather.test.mjs`.

Céu: `src/sky.js`. As cores por altura do sol ficam em `palette`; as nuvens são do HDRI [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), Poly Haven, CC0 (`assets/sky.hdr`). Chuva e trovão: `src/rain.js`.

Sombras: penumbra variável em `src/shadows.js`; `SOFT` (maciez) e `S` (raio da área com sombra) ficam no início de `src/main.js`.

Qualidade: `NIVEIS`, em `src/main.js` (alta, média e baixa), regula nitidez, de quantos em quantos quadros a sombra é refeita, efeitos (`nivel`, em `src/volumetric.js`) e até onde aparecem gente, carros e detalhes. Em placa integrada o jogo já abre em média, e desce sozinho se passar de 24 ms por quadro; no menu dá para fixar. No console, `game.muda('baixa')` troca na hora e `game.tempos` mostra o carregamento em ms.

Água: reflexo planar da barragem em `src/water.js` (cor, ondas e alcance `REACH`); o fundo visto por refração (areia, pedras, limo) fica em `below`, no mesmo arquivo.

Rua molhada: segue o clima (`?seco` no endereço para abrir com sol). Poças, umidade, pingos e reflexo planar em `src/wet.js`. O reflexo desliga sozinho se o jogo precisar baixar a resolução duas vezes; aí as poças refletem só o céu.

Árvores à distância: `src/forest.js`. Até `NEAR` m, modelo completo; até `FAR` m, modelo simples; além disso, uma imagem virada para a câmera, fotografada do próprio modelo ao carregar (teste em `node tests/forest.test.mjs`).

O que está escondido atrás de prédios e morros não é desenhado: `src/occlusion.js`, por blocos de 160 m, com consultas à placa de vídeo. Para comparar, no console: `game.hide.on = false`.

Ruas niveladas: `src/grade.js` corta e aterra o relevo para cada rua ficar plana de um lado ao outro, mantendo subidas e descidas; no cruzamento, a menor se ajusta à maior (teste em `node tests/grade.test.mjs`).

Beira das ruas (capim, pedras e flores): `src/verge.js`; `DENSITY`, `WIDE` e `REACH` regulam quantidade, largura da faixa e alcance.

Pássaros: `src/birds.js`; `FLOCKS` regula os bandos (urubus e pombos). Não aparecem à noite.

Luz volumétrica: `src/volumetric.js` (`strength` regula, 0 desliga). Névoa distante e folhas contra a luz: `SCATTER` em `src/world.js`. Alcance dos detalhes dos prédios: `DETAIL` em `src/world.js`.

Desfoque de movimento: `blur` em `src/volumetric.js` (0 desliga; desligado sozinho se o sistema pede menos movimento).

Profundidade de campo e correção de cor: `focus` e `grade` em `src/volumetric.js` (0 desliga); as distâncias de foco ficam em `blurred`, e contraste, tons, saturação e vinheta em `graded`.

Estátua de Giuseppe Garibaldi: `src/statue.js`, modelo próprio feito a partir de fotos de turismo usadas só como referência (nenhuma foto entra no jogo). Fica de costas para a avenida, olhando para os trilhos e para quem entra na cidade. 

Cooperativa Cairú: `src/cairu.js`, modelo próprio a partir da foto da fachada no site da cooperativa (03/2023) e, no antigo moinho e silo da esquina, de outra foto do mesmo site e de uma de 1977; o que é dedução está anotado no arquivo.

Estação da Maria Fumaça: `src/patio.js` deixa o pátio plano e põe a rua e a pista de caminhada no lugar (teste em `node tests/patio.test.mjs`; também refina a malha do relevo para 5 m); `src/estacao.js` faz os prédios e o jardim; `src/trem.js`, a locomotiva nº 156 (ALCo 2-8-2, 1941) e os carros. Modelos próprios, com fotos da prefeitura, de turismo e do Wikimedia só como referência; o que é dedução está anotado no início dos arquivos.

Rodoviária: `src/rodoviaria.js`, **versão provisória, sem foto de referência**. Vêm de fontes o contorno (OpenStreetMap), o ano (1972) e as 5 plataformas; a aparência é dedução, anotada no arquivo. Ferramentas comuns aos prédios especiais ficam em `src/parts.js`.

Posto SIM: `src/posto.js`, modelo próprio a partir da foto da unidade no site da rede ([Garibaldi Centro](https://www.simrede.com.br/unidade/garibaldi-centro)), usada só como referência. Terreno do OpenStreetMap; medidas estimadas pela perspectiva da foto; o que é dedução está anotado no arquivo. Os preços do cavalete são os da foto. Pátio aberto à moto, com entrada pelas duas pontas; `clearPosto`, em `src/lots.js`, tira a alça de rua que o mapa desenha ali dentro.

## Jogo de mundo aberto

O jogador pilota a moto, desce quando quiser, entra em carros, anda a pé, soca, atira, é procurado pela polícia, ganha e gasta dinheiro e faz missões. O menu inicial tem **Garibaldi Livre** (o mundo aberto, com o dinheiro guardado), **Missões** (cada uma com "Jogar") e "Começar do zero". O dinheiro de cada missão vai para Garibaldi Livre. No endereço, `?direto` pula o menu e começa a primeira missão; `?livre` abre sem missão. **É tudo invenção**: histórias, personagens, loja de armas, oficina, hospital e delegacia não representam ninguém nem nenhum endereço da cidade. A exceção é o Bar do Chuvisco, que existe (ver abaixo). Sem sangue.

Regra e desenho são separados. As regras não usam Three.js e são testadas em `node tests/jogo.test.mjs`:

- `src/missoes.js`: as seis missões (`MISSOES`), cada uma com começo, passo, texto e alvo; a ordem da lista é a do menu. **Missão nova entra aqui.** A 1, "Caça a vítima": ir pela Buarque até achar a vítima, que anda na calçada leste perto do nº 3324 (`PONTO`, em `src/jogo.js`; os textos não citam o lugar); parar perto; controlar o garupa; acertar várias vezes; voltar para a moto e despistar a polícia. A 2, "Uma cerveja no Chuvisco": ir ao bar, sentar, pedir, tomar em cinco goles e pagar.
- `src/armas.js`: tabela `ARMAS` (dano, cadência, pente, abertura, preço), pontaria contra gente e carros e o arsenal do jogador. Quantos tiros cada um aguenta: `vida` em `src/jogo.js` (vítima 170, pedestre 60, policial 90; a pistola tira 22).
- `src/policia.js`: quanto cada crime pesa (`CRIMES`), o calor de cada estrela (`ESTRELAS`), quantas viaturas vêm (`TROPA`), quanto tempo fora de vista até desistirem e como cada policial age.
- `src/empina.js`: empinar (`Shift` + `W`). `EMPINA` tem o ângulo de equilíbrio e a velocidade a partir da qual a roda sobe menos; `PREMIO`, quanto vale uma empinada longa. Não capota sozinha.
- `src/queda.js`: o tombo. `QUEDA.bate` é a batida que derruba (10,5 m/s, uns 38 km/h) e `QUEDA.empinado`, a mesma com a roda no alto. Contra carro, o corpo passa por cima; contra parede, volta e cai de costas; entalar entre dois carros também conta (`s.pico`, em `src/main.js`). O garupa cai junto, levanta e sobe de novo quando a moto está em pé. Teste: `node tests/tombo.test.mjs`.
- `src/bar.js`: a cena da cerveja, fase por fase (`TEMPO`), preço, goles e quantas o garçom serve (`BAR`). `src/mesa.js` desenha: porta, garçom, garrafa, copo e a câmera da cena. **Fato:** o Bar do Chuvisco existe, na R. Buarque de Macedo, 3184; a fachada veio do Gariba City. **Invenção:** o garçom, as falas, o preço, a mesa e o que há dentro. Funciona também fora da missão.
- `src/gente.js`: andar, correr, fugir, levar golpe e cair. `src/carro.js`: física do carro (`FORCA`: velocidade e arrancada de cada modelo) e o motorista automático. `src/nav.js`: rede de ruas para a polícia, os carros que passeiam e o GPS.

Desenho e junção:

- `src/jogo.js` junta tudo: quem o jogador é agora (`J.modo`: moto, carro ou pe), colisões, tiros, viaturas, explosões, lugares (`LUGARES`), itens na calçada (`PEGAR`) e a câmera a pé e no carro.
- `src/boneco.js`: poses do corpo (mirar, socar, sentir, cair, garupa, subir e descer da moto) e as formas das armas. O jogador e a polícia usam o modelo do piloto; os pedestres, os da avenida.
- `src/tela.js`: estado, minimapa com rota, avisos, legenda de quem fala (`fala`), faixa de fim de missão (`resultado`), loja e menu (mapa, missões, opções, controles). O jogo salvo e as opções ficam no navegador (`localStorage`).

Sons: `src/sons.js` toca as gravações de `assets/sons.wav` e `assets/sons_lacos.wav` com lugar, distância, atraso e o eco das fachadas. São gravações reais em domínio público (CC0), recortadas e equilibradas por `tools/build_sons.py`; origem em `assets/sons_LICENSE.md`. Fim de missão, garrafa, copo, gole e a moto raspando no chão são sintetizados no próprio arquivo (`feitos`), sem gravação. No som da moto (`src/engine.js`), a gravação passa por um equalizador antes da saturação: quase toda a energia dela fica abaixo de 250 Hz, que caixa pequena não toca. O áudio começa no primeiro clique ou tecla, exigência dos navegadores.

Rua Buarque de Macedo: é a do **Gariba City**, trazida para o mapa daqui, da altura da VIPO até a Rua Júlio de Castilhos. Os dois jogos partem do OpenStreetMap, então a rua cai no mesmo lugar e só a origem das coordenadas muda (`x - 903,21`, `z - 277,15`). Tudo se mede em `s`, metros ao longo da rua, a mesma conta do Gariba City (0 na VIPO, 87 na Av. Independência, 335 na Praça das Rosas).

- `src/rua.js`, sem Three.js: a curva do eixo, as larguras (`HALF`, `CALCADA`), a boca das ruas laterais (`tracaRua`) e o perfil de altura (`nivelaRua`, com a tabela `PERFIL`). Teste: `node tests/rua.test.mjs`.
- `src/fachadas.js`: a lista das casas (cor, andares, janelas, letreiros, posição). **É aqui que se corrige uma fachada**; os campos estão explicados no topo do arquivo. Uma fachada copiada do Gariba City (`js/fachadas.js`) funciona sem mudar nada.
- `src/lugares.js`: prédios modelados a partir de foto: Café Luna Park, Óli, Disco Center, Casa Deconto com a Farmácia São João, e a Praça do Pacômio com o busto. A **Lotérica Debiasi** (nº 3324, só cenário) e o sobrado ao lado, com a barbearia, a Talismã e a Realce, são deste jogo: cores, vãos, letreiros e o beco foram observados no Street View (imagens de junho de 2025, só como referência); medidas, interior e fundos são dedução.
- `src/lojas.js`: janelas, portas, toldos, sacadas e letreiros em relevo, mesas, plantas e os interiores vistos pelo vidro. `src/letreiros.js`: a imagem do letreiro da Óli, enviada pelo Guilherme.
- `src/texturas.js`: relevo do paralelepípedo e do ladrilho, buracos, reboco, luz dos postes (`uLuz`: cor e força) e o brilho dos letreiros à noite (`LUZ`). Os materiais daqui também recebem chuva, poças, oclusão e névoa, como o resto da cidade.
- `src/buarque.js` junta tudo: paredes, telhados, piso, meio-fio (azul, cinza ou amarelo conforme o trecho, em `guia`), escola, postes e vasos. `FUROS` dá o lugar dos buracos; `LONGE`, a distância em que somem as peças miúdas.
- Carros parados: `estaciona`, em `src/world.js`, com os modelos da frota.

O que mudou em relação ao Gariba City: seis casas de esquina ficaram um pouco mais estreitas ou rasas, porque as laterais daqui têm outra largura; a altura do terreno segue o perfil de lá só perto da rua; a Praça das Rosas é a deste jogo; não vieram as entregas, as placas de história nem os cones do limite.

Ao norte da Rua Júlio de Castilhos, aonde o Gariba City não vai, e na Casa Bellini, seguem as casas da rota "Passadas": `src/centro.js` tem a lista `CASAS` (cores, andares, vãos, coroamento) e `TRECHOS` (quem fica de cada lado, de sul para norte, e a largura); `src/casario.js` desenha. Referências, só para olhar: [rota Passadas](https://turismo.garibaldi.rs.gov.br/rotas-atrativos/passadas-a-arquitetura-do-olhar), [Garibaldi Vintage](https://www.garibaldi.rs.gov.br/noticias/garibaldi-vintage-ocorre-nesta-sexta-feira-e-promete-uma-noite-de-nostalgia-no-centro-historico), [Jornal do Comércio](https://www.jornaldocomercio.com/jornal-cidades/2025/08/1214665-confira-a-historia-das-casas-da-rota-passadas-em-garibaldi.html). Ali, larguras, fundos, alturas, posição exata das casas e dos móveis e as casas sem nome (`n`) são dedução. O mapa marca asfalto ao norte da Av. Presidente Vargas; o certo é paralelepípedo, confirmado por quem mora lá (`planCentro`). O mapa foi estendido 50 m a oeste e 70 m ao norte (`GROW_W`, `GROW_N` em `tools/build_map.py`). O Café Luna Park não está no OpenStreetMap: o ponto foi somado em `tools/build_map.py`. Testes: `node tests/centro.test.mjs` e `node tests/luna.test.mjs`.

Praça das Rosas (nome oficial: Praça Loureiro da Silva): `src/praca.js`, modelo próprio a partir de fotos públicas, só como referência ([Portal Adesso, 2025](https://www.portaladesso.com.br/noticias/18490/adeus-ao-posto-de-combustivel-secretaria-anuncia-projeto-de-nova-praca-das-rosas.html), [2018](https://www.portaladesso.com.br/noticias/5264/cobertura-da-praca-loureiro-da-silva-ganha-extensao.html), [Turismo de Garibaldi](https://turismo.garibaldi.rs.gov.br/noticias/piccola-garibaldi-aberta-para-contemplacao)). `MID`, `IN` e `OUT` dão lugar e tamanho da cobertura; `PAREDAO`, o contorno da pedra. Medidas, posições, altura do paredão e canteiros de rosas são dedução. Níveis (`gradePraca` em `src/centro.js`): praça e Av. Presidente Vargas planas e juntas, travessa subindo até o Clube 31 de Outubro, mais alto; contado por quem mora lá, porque o relevo SRTM diz o contrário. `CLUBE` e `SUBIDA` ajustam o desnível (o tamanho é dedução) e `MESA`, o trecho elevado da avenida. A cobertura existe (confirmado em 29/12/2026), mas a prefeitura anunciou a retirada. Teste: `node tests/praca.test.mjs`.

Lugares conhecidos: `src/pontos.js` tem a tabela `PONTOS` (nome, endereço real, posição e a nota do que não é igual ao de verdade), escolhe que prédio do mapa vira cada um (`PREDIOS`) e acrescenta os que faltam no OpenStreetMap; `src/marcos.js` desenha as vinícolas, os mercados, o Jardim Gastronômico e a barragem; `src/bares.js`, os bares, os bombeiros e o posto; `src/lote.js` tem as ferramentas e os letreiros, todos numa textura só (`Letreiros`). Teste: `node tests/pontos.test.mjs`. No jogo, menu > Lugares lista todos e marca a rota. São só cenário: nenhuma missão usa os lugares desta tabela, e os nomes são texto simples, sem copiar logotipo.

| Lugar | Endereço | Visto da rua (fato) | Dedução |
| --- | --- | --- | --- |
| Cooperativa Vinícola Garibaldi | Av. Independência, 845 | pórtico preto, empenas de telha, janelas ocre, telhados escuros atrás | medidas, tanques de aço, galpões da Rio Branco |
| Vinícola Peterlongo | R. Manoel Peterlongo Filho, 216 | torre creme com arquinhos e escadaria, nome no telhado, muro de pedra com balaústres, portaria | laterais dos pavilhões, fundos |
| Boulevard Garibaldi e Caitá | Av. Rio Branco, 210 | bloco cinza com dois andares de vitrine, praça coberta de estrutura branca, armazém de telha | lojas sem nome conhecido (genéricas), em que parede ficam Santa Gula e Bazilio |
| Jardim Gastronômico | R. Buarque de Macedo, 3038 | arco de ferro com placa oval, corredor de ardósia, vasos | o pátio dos fundos |
| Super Apolo | R. João Pessoa, 58 | garagem coberta de chapa, pavilhão de telhado em arco | fundos |
| Cairú do Centro | Tv. Raul Cisiloto, 120 | testeira de chapa sobre as vagas, tijolo e vidro | laterais |
| Passeio da Barragem | R. Ercílio José Flores | ponte de pedra do trem, passarela de madeira, pórtico de toras | altura e largura da ponte (`PONTE`), lugar do pórtico e dos bancos |
| Bar do Rica | R. General Osório, 78 | sobrado branco, cobertura marrom, treliça com a placa, pátio coberto | fundos |
| Corpo de Bombeiros | R. General Osório, 83 | dois andares brancos com faixas vermelhas, garagem ao lado | viatura, mastro |
| Marubas Café | Av. Independência, 232 | **fechado**: salão de vidro e testeira de madeira de uma foto pública de 2019, casa de cima de uma imagem de 2011 | o pátio lateral; hoje há um prédio de vidro no lugar |
| Bar do Contini e Posto Fanti | R. João Pessoa, 255 | casinha de telha com toldo cinza e mesas vermelhas; cobertura amarela, totem na esquina | loja e lavagem, preços |
| Trinker Cervejaria | R. Heitor Mazzini, 55 | parede de blocos de pedra, arco de vidro, neon verde | **o lugar**: o endereço fica 250 m além da borda oeste do mapa; aqui está na Rua Borges de Medeiros |

Referências, só para olhar: Google Street View (2011 e 2025) e fotos públicas do Google Maps, vistas em 29/12/2026. A Piccola Garibaldi fica na Praça das Rosas (`src/praca.js`).

Frentistas: `src/frentistas.js`. `ROUNDS` são as rondas (paradas em metros dentro do posto); eles desviam da moto e nunca saem do terreno. O teste `node tests/frentistas.test.mjs` monta o posto e confere isso com 400 passagens de moto.

Trânsito e pedestres, só na Avenida Independência: `src/avenue.js` calcula o caminho dos carros, as faixas de segurança e as vagas; `src/traffic.js` tem as regras (seguir o da frente, parar na faixa para o pedestre, contornar a moto parada, desviar dela a pé); `src/street.js` carrega e desenha, e no início dele ficam as quantidades (`CARS`, `BIKES`, `PEOPLE`). Os modelos, com medidas e frequência, estão em `MODELS`, em `src/fleet.js`. Teste: `node tests/avenida.test.mjs`. Vagas, faixas, volume de trânsito e duas faixas de rolamento por sentido são dedução, não levantamento.

Canteiro central: vai pela avenida inteira, com árvores e postes, e abre nos cruzamentos, nas travessias e em frente à rodoviária (`BUS_GATE`, em `src/world.js`). No mapa as pistas quase se encostam em alguns trechos; `widenAvenue`, em `src/lots.js`, as afasta até 10 m entre os eixos. Fonte: relato de quem mora na cidade; os postes de braço duplo foram confirmados; largura do canteiro e tamanho do vão são dedução.

Som do trânsito: `src/horns.js`, gerado no navegador (pneu, motor e buzina, com distância, lado e efeito Doppler; volumes no início do arquivo); as outras motos usam os laços gravados da nossa. Quem buzina e quando está em `src/traffic.js` (`honk`): moto trancando a rua ou fechada; esperando pedestre na faixa, ninguém buzina.

Modelos de veículos: 14, de autores do Sketchfab, **CC BY 4.0** (crédito obrigatório: autores, links e o que foi modificado em `assets/veiculos_LICENSE.md`), convertidos por `tools/build_vehicles.html`. Pedestres: 10 avatares do Microsoft Rocketbox (MIT), por `tools/build_people.html`. Os motoqueiros são cópias da moto e do piloto do jogo.

Chuva e cobertura: quem constrói um teto aberto põe `{ p: contorno, y: altura }` em `roofs`; ali não chove e o piso fica seco (canal azul do mapa de `bakeLamps`, em `src/ao.js`).

Som da moto: `src/engine.js` (câmbio de 5 marchas e mistura; teste em `node tests/engine.test.mjs`) toca os laços de `assets/moto.wav`, gerados por `tools/build_sound.py` (ffmpeg, numpy, scipy) a partir de "[Engines - Startup, Idle & Rev](https://opengameart.org/content/engines-startup-idle-rev)", de dklon, CC BY-SA 3.0. O pneu é "[Screeching tires 3](https://bigsoundbank.com/screeching-tires-3-s2370.html)", de Joseph Sardin (BigSoundBank, CC0); o vento é gerado no navegador. `assets/moto.wav` é obra derivada e segue a CC BY-SA 3.0.

Mapas de emissão: `src/glow.js` desenha os interiores acesos (casas e lojas) projetados nos vidros; `GLOW` regula o brilho. O halo das luzes fica em `src/volumetric.js` (`halo`, 0 desliga); farol, lanterna e pisca, no campo `glow` de `src/finish.js`.

Piloto: `assets/piloto.glb` e `assets/piloto_*.jpg` vêm do avatar Male_Adult_12 do [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (licença MIT, cópia em `assets/piloto_LICENSE.md`), convertidos por `tools/build_rider.mjs`, que junta ossos, fecha os dedos na manopla e separa luvas e botas. O capacete é feito em `src/rider.js`; as cores ficam em `C`.

Derrapagem (`src/slide.js`, teste em `node tests/slide.test.mjs`): **Espaço** é o freio traseiro. Com curva, correndo, dá drift; perto de 35 km/h, cavalo de pau; parado e acelerando junto, zerinho. `DRIFT` regula tudo. As marcas de pneu ficam em `src/marks.js`.

Segurar **Q** ou **E** mostra a moto de lado (esquerda ou direita) ou, na câmera do piloto, vira o olhar.

Suspensão: `src/suspension.js`. Mola e amortecedor em cada roda; `SUSP`, no início do arquivo, regula quanto mergulha (`dive`), a rapidez (`hz`), o balanço (`damp`) e o curso (`min`, `max`). O teste é `node tests/suspension.test.mjs`.

Prédios e calçadas: `src/lots.js` gira, recua ou apara cada prédio para ficar paralelo à rua e atrás da calçada (as larguras ficam em `walk`) e estende o piso até a parede quando sobra um vão (`aprons`); `src/sidewalk.js` eleva a calçada (`TOP`) e a recorta nas ruas, entradas e trilhos, e dá à moto a altura do piso. O teste é `node tests/lots.test.mjs`. Fim do mapa: barreiras de obra e tela laranja em `src/barrier.js`.

Saltos: `src/air.js`. Quando o chão cai mais rápido que a moto, ela voa; `AIR` regula a gravidade e a altura (`kick`: maior, salta mais). No ar não há tração, freio nem curva. A ondulação da grama fica em `bumps`, no mesmo arquivo: só mexe as rodas, o relevo desenhado é liso. O teste `node tests/air.test.mjs` percorre todas as ruas acelerando tudo e lista os maiores saltos; use-o ao mexer em `AIR`. O som do pouso e das batidas é `thump`, em `src/engine.js`.

Primeira pessoa: tecla **C** até a terceira câmera. O painel (`src/dash.js`) tem velocímetro, conta-giros com a marcha e manetes que se movem: o do freio com S, o da embreagem nas trocas. A câmera sai de `eye`, em `src/rider.js`; `LOOK`, em `src/main.js`, regula quanto ela olha para baixo.

Retrovisores: `src/mirrors.js`, uma câmera virada para trás, desenhada quadro sim, quadro não e só na câmera do piloto.

Noite: estrelas e farol em `src/night.js`. A poça de luz dos postes é um mapa feito em `src/ao.js` (`bakeLamps`). O farol não faz sombra.

A largada é provisória e acompanha o ponto em trabalho (`reset(…)` em `src/main.js`).

Partículas (fumaça, poeira, freada, impacto, respingo, folhas): `src/particles.js`.
