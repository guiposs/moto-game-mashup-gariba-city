# Gariba City

Mundo aberto no centro de Garibaldi/RS, com a Rua Buarque de Macedo no meio.

**Para jogar:** abra `index.html` no Chrome ou no Edge. É preciso internet, pois as bibliotecas 3D (three.js) e de física (Rapier) vêm de um CDN.

Escolha a CG 125 1982 ou o Fusca amarelo no menu. Os dois existem na rua: dá para descer de um e subir no outro (E), ou trocar pelo menu de pausa (Esc). O mapa termina nos cones. Tecla G alterna gráficos completos e leves. O jogo abre de noite; N troca entre dia e noite e a escolha fica guardada.

- `js/fachadas.js`: prédios da Buarque (cor, andares, janelas, letreiros, posição em metros). É aqui que se corrige uma fachada. `int` diz o que se vê pela vitrine (moda, loja, farmacia, bar, cafe, pub).
- `js/lugares.js`: prédios modelados a partir de foto, um a um: Café Luna Park, Óli, Disco Center, Casa Deconto com a Farmácia São João, e a Praça do Pacômio com o busto.
- `js/lojas.js`: as peças usadas em toda a rua: janelas, portas, toldos, sacadas e letreiros em relevo, plantas, mesas e os interiores vistos pelo vidro.
- `js/letreiros.js`: imagens de letreiros embutidas (hoje, a da Óli).
- `js/texturas.js`: tudo o que é textura feita por código. Ruído do asfalto e do reboco, relevo do calçamento, buracos (`FUROS`: posição, raio, nível da poça), luz dos postes (`uLuz`: cor e força) e céu HDR da noite.
- `js/cidade.js`: monta ruas, relevo, casas, árvores e o limite com cones (`LIM`: centro e raio em metros).
- `js/veiculos.js`: modelos da CG, do Fusca e dos carros. `js/pessoas.js`: personagens com esqueleto e animação de andar.
- `js/fisica.js`: física. Em `DEF` ficam motor, velocidade máxima, aderência e suspensão de cada veículo.
- `js/jogo.js`: controles, trânsito, entregas, câmera e gráficos. O bloom está em `brilho` (força, raio e limite).
- `js/mapa.js`: ruas e prédios do OpenStreetMap (© colaboradores, ODbL), gerado por `dados/gerar_mapa.py`.
- `versao-anterior-3/`: o jogo antes das fachadas em relevo e da Praça do Pacômio.
- `versao-anterior-2/`: o jogo antes das texturas por código, do céu HDR e do bloom.
- `versao-anterior/`: o jogo antes da física. `teste-rapier.html`: o teste de física (usa a cidade antiga).
