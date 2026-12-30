// Fachadas do trecho, observadas no local (imagens de 2025).
// s = metros ao longo da rua (0 = perto da VIPO, cresce rumo à praça). lado: -1 oeste, +1 leste.
// Os elementos do térreo ("t") vão da esquerda para a direita de quem olha a fachada.
// t: [tipo, largura, cor]   tipos: vitrine, porta, janela, garagem, arco, galeria, grade
window.FACHADAS=[
// ---------- lado oeste ----------
{lado:-1,s:[-30,0],off:11,h:3,cor:'#d8cdb8',jan:'vidro',n:6,t:[['vitrine',4],['porta',1.4],['vitrine',4],['garagem',3]]},
{id:'vipo',nome:'VIPO Eletrônicos',num:2941,lado:-1,s:[2,20],off:11,h:4,cor:'#c9b9a0',friso:'#a08a70',jan:'veneziana',cj:'#7a5b45',n:5,sac:[[1,3],[2,3],[3,3],[1,4],[2,4],[3,4]],
 t:[['vitrine',4.4,'#9ac42e'],['porta',1.2],['vitrine',3.2,'#d3202a'],['vitrine',3.6,'#d3202a']],
 painel:[[0.3,0,6,3.7,'#a4cc38'],[8.3,0,9.4,3.8,'#d3202a']],placa:[['vipo',9.6,2.72,3.4,.95,null,'#fff','bold'],['ELETRÔNICOS',13.4,2.85,3.6,.5,null,'#fff','bold']]},
{lado:-1,s:[54,69],off:13,h:1,cor:'#efece4',friso:'#d8d4c8',jan:'vidro',n:0,telha:'duas',t:[['arco',1.7],['arco',1.7],['porta',1.3],['arco',1.7],['janela',1.4]],painel:[[1,3,13,.55,'#2d4f9a']]},
{nome:'Bradesco',num:2999,lado:-1,s:[73,105],h:2,pd:4.6,cor:'#eeeeec',friso:'#d9d9d6',jan:'nenhuma',n:0,pil:7,
 t:[['janela',1.4],['janela',1.4],['vitrine',2.6],['vitrine',2.6],['vitrine',2.6],['vitrine',4],['vitrine',4]],placa:[['bradesco',27.5,3.7,3.4,.8,'#cc092f','#fff','bold']]},
{lado:-1,s:[105,112],h:2,cor:'#e4ddd0',jan:'caixilho',n:2,t:[['vitrine',2.6],['porta',1.1]],marq:'#f4f4f2'},
{num:3027,lado:-1,s:[112,131],h:4,cor:'#cfc4b2',friso:'#b7aa95',jan:'veneziana',cj:'#e9e4da',n:5,t:[['porta',1.4],['vitrine',4],['vitrine',4],['vitrine',4]],toldo:'#8d8478'},
{num:3035,lado:-1,s:[131,149],h:4,cor:'#e9e6e0',friso:'#cfcac1',jan:'persiana',n:5,faixas:'#9b3a44',t:[['porta',1.2],['grade',2.4],['grade',2.6],['vitrine',5]],marq:'#e2ded6'},
{lado:-1,s:[152,165.5],h:3,cor:'#d9d2c3',friso:'#f0ece2',jan:'caixilho',n:4,sac:[[0,2],[0,3]],bal:'pedra',t:[['garagem',3.6,'#6b4a33'],['garagem',6.4,'#8f9496']],placa:[['MULTI SOLUÇÕES',7,2.95,5.2,.6,'#4b2f83','#f3d33b','bold']]},
{num:3069,lado:-1,s:[167,181],h:2,cor:'#c9cabc',friso:'#e7e6da',jan:'caixilho',n:3,telha:'frontao',t:[['garagem',3.6,'#1b1b1b'],['porta',1.1],['vitrine',3],['vitrine',3.2]],marq:'#3a3532'},
{num:3083,lado:-1,s:[181,192],h:1,pd:3.9,cor:'#e8e2d6',jan:'nenhuma',n:0,terraco:true,t:[['porta',1.1],['vitrine',3.2],['vitrine',3.8]],marq:'#4a4038'},
{lado:-1,s:[192,198],h:1,pd:3.8,cor:'#e9d7b8',friso:'#b56a4a',jan:'nenhuma',n:0,telha:'duas',t:[['janela',1.1],['porta',1.1]]},
{num:3095,lado:-1,s:[198,209.5],h:2,cor:'#f2f1ec',friso:'#d6d4cb',jan:'caixilho',n:3,sac:[[1,2]],bal:'ferro',orn:1,t:[['vitrine',2.6],['porta',1.5],['vitrine',2.6]],placa:[['La Moda',7.8,3.1,2.4,.6,null,'#222','italic']]},
{lado:-1,s:[209.5,222],h:1,pd:4,cor:'#e3d2b8',friso:'#c9b08d',jan:'nenhuma',n:0,orn:1,plat:1,toldo:'#c8a27c',t:[['vitrine',2.4],['porta',1.2],['vitrine',2.4],['janela',1.2]]},
{lado:-1,s:[222,228],h:1,pd:2.7,cor:'#e6d9a8',jan:'nenhuma',n:0,prof:.5,t:[['grade',3.2,'#6d4b30']]},
{id:'venez',nome:'Sobrado das venezianas vermelhas',num:3129,lado:-1,s:[228,240.5],h:2,pd:4,cor:'#ecdcae',friso:'#9a7550',jan:'veneziana',cj:'#9c2b22',n:4,sac:[[2,2]],bal:'ferro',orn:2,quoin:1,telha:'quatro',lateral:1,
 t:[['janela',1.2,'#9c2b22'],['janela',1.2,'#9c2b22'],['porta',1.3,'#5a2a1d'],['janela',1.2,'#9c2b22']]},
{id:'deconto',nome:'Casa Deconto',num:3159,lado:-1,s:[249,262],h:2,pd:4.2,cor:'#e9dfc0',friso:'#c8b98e',jan:'caixilho',n:4,orn:2,quoin:1,telha:'quatro',lateral:1,prof:26,t:[['arco',1.6],['arco',1.6],['arco',1.6],['arco',1.6]],
 info:'Erguida em 1920 para morar e comerciar, fica em três esquinas. Vendeu fazendas e tecidos e abrigou o Café Paganelli. A ampliação de 1937 segue pela Rua Borges de Medeiros.'},
{lado:-1,s:[283,291],h:2,pd:4.2,cor:'#f0ede2',friso:'#cfc8b4',jan:'caixilho',n:3,orn:2,plat:1,sac:[[1,2]],bal:'ferro',lateral:1,t:[['vitrine',1.8],['porta',1.3],['vitrine',1.8]]},
{id:'koff',nome:'Galeria Koff Nehme',num:3201,lado:-1,s:[291,307],h:3,pd:4.6,cor:'#dcdcd6',friso:'#f3f3ee',jan:'caixilho',n:6,orn:2,pil:5,plat:1,t:[['vitrine',2,'#5b3521'],['galeria',8.6],['vitrine',2,'#5b3521']],placa:[['Galeria Koff Nehme',3.4,3.75,5.6,.7,null,'#4a3a2c','italic'],['3201',11.6,3.75,1.2,.45,null,'#4a3a2c','']],
 info:'A Casa Koff Nehme é de 1923, projeto do engenheiro Valentim Maffaziolli para André Pedro Koff. João Nehme comprou o prédio em 1955. A fachada tem um ornamento que lembra Mercúrio, deus do comércio.'},
{id:'foto',nome:'Foto 3x4 dos azulejos verdes',num:3217,lado:-1,s:[307,322],h:4,cor:'#e6dcc6',friso:'#cbbd9f',jan:'persiana',n:4,sac:[[1,2],[3,2],[1,3],[3,3],[1,4],[3,4]],bal:'pedra',azulejo:'#6fa392',t:[['vitrine',3],['porta',1.3],['janela',1.1],['vitrine',5]],placa:[['FOTO 3x4',.8,3,3,.55,'#fff','#c22','bold'],['FOTOS NA HORA',9.4,3,4.8,.55,'#5a2a1d','#f0c040','bold']]},
{num:3179,lado:-1,s:[334,349],h:3,cor:'#d8cdb9',friso:'#e9e2d2',jan:'persiana',n:4,tijolo:1,t:[['vitrine',3.4],['vitrine',3.4],['porta',1.2],['vitrine',3]],marq:'#cfc6b4'},
{lado:-1,s:[350,366],h:2,cor:'#e8e0cd',friso:'#bfb193',jan:'caixilho',n:4,orn:1,telha:'quatro',t:[['vitrine',2.6],['porta',1.2],['vitrine',2.6],['vitrine',2.6]]},
{lado:-1,s:[367,384],h:3,cor:'#d4d6d2',jan:'vidro',n:5,t:[['vitrine',4],['porta',1.4],['vitrine',4]],marq:'#eee'},
{lado:-1,s:[385,404],h:2,cor:'#ead9bf',friso:'#a9835c',jan:'veneziana',cj:'#4c6b4f',n:5,telha:'quatro',t:[['janela',1.2],['porta',1.3],['vitrine',3]]},
// ---------- lado leste ----------
{lado:1,s:[-30,-2],off:10,h:3,cor:'#d5d0c6',jan:'vidro',n:6,t:[['vitrine',4],['vitrine',4],['porta',1.4],['vitrine',4]]},
{lado:1,s:[-1,13],off:11,h:4,cor:'#e2c9bb',friso:'#f1eae3',jan:'vidro',n:4,sac:[[1,2],[1,3],[1,4]],t:[['garagem',3.4],['porta',1.4],['vitrine',4]]},
{id:'sicredi',nome:'Sicredi',num:2940,lado:1,s:[15,38],off:14,h:3,pd:4.6,cor:'#e9e7e0',friso:'#d2cfc6',jan:'vidro',n:4,t:[['vitrine',5],['vitrine',5],['porta',2],['vitrine',5]],marq:'#3fae2a',marqH:1.5,placaM:['Sicredi','#fff']},
{num:2990,lado:1,s:[42,66],off:15,h:4,cor:'#eadfc6',friso:'#d5c6a5',jan:'vidro',n:5,t:[['janela',1.4],['porta',1.4],['janela',1.4]]},
{num:3008,lado:1,s:[97,113],off:12,h:5,cor:'#ece8df',friso:'#a9603f',jan:'persiana',n:5,sac:[[1,2],[3,2],[1,3],[3,3],[1,4],[3,4],[1,5],[3,5]],t:[['vitrine',4,'#1f7a4a'],['porta',1.4],['vitrine',4,'#1f7a4a']]},
{id:'rosa',nome:'Casa rosa ornamentada',num:3028,lado:1,s:[115,127],h:1,pd:4.9,cor:'#e7ae9c',friso:'#c98373',jan:'nenhuma',n:0,orn:3,quoin:1,plat:2,t:[['janelao',1.7],['porta',1.7,'#4a2c1f'],['janelao',1.7]]},
{lado:1,s:[127.5,138],h:1,pd:3.9,cor:'#e8c9b4',friso:'#f3e6d8',jan:'nenhuma',n:0,telha:'frontao',orn:2,t:[['janela',1.2],['porta',1.2,'#5a3a28'],['janela',1.2]]},
{id:'creme',nome:'Sobrado dos dois balcões',num:3056,lado:1,s:[145.5,162.5],h:2,pd:4.4,cor:'#e3cdbb',friso:'#f5ebe0',jan:'caixilho',n:5,sac:[[0,2],[4,2]],bal:'ferro',orn:3,quoin:1,pil:3,plat:1,t:[['vitrine',2.2],['porta',1.6],['vitrine',2.2],['vitrine',2.2],['porta',1.6]],placa:[['CREME SHOW',4.2,3.35,2.6,.55,'#1c1c1c','#fff','']]},
{num:3074,lado:1,s:[164.5,183],off:10,h:1,pd:3.6,cor:'#dcd8ce',jan:'nenhuma',n:0,recuo:{h:3,cor:'#d8cfbf',n:4},t:[['vitrine',4,'#5b3521'],['vitrine',4,'#5b3521'],['vitrine',3.6,'#d9641e'],['vitrine',4,'#1d7fb8']],marq:'#efeeea',marqH:.9},
{id:'forh',nome:'Loja das venezianas verdes',num:3092,lado:1,s:[184,195.5],h:2,pd:4,cor:'#f0ebdf',friso:'#d9d2c0',jan:'veneziana',cj:'#75805a',n:3,sac:[[1,2]],bal:'ferro',telha:'quatro',azulejo:'#cfccc2',t:[['vitrine',2.2],['porta',2.8],['vitrine',2.6]],placa:[['förh',4,3.3,4,.7,'#8d9291','#fff','bold']]},
{id:'banco',nome:'Santander',num:3110,lado:1,s:[196.5,213],h:2,pd:4.8,cor:'#f1f1ef',friso:'#dadad6',jan:'grade',n:6,pil:7,plat:1,lateral:1,t:[['janelao',1.4],['janelao',1.4],['janelao',1.4],['janelao',1.4],['porta',1.6]],placa:[['Santander',12.2,3.9,3,.5,'#c00','#fff','bold']]},
{num:3146,lado:1,s:[235,247],h:2,cor:'#c9c8c6',friso:'#b5b4b1',jan:'vidro',n:4,telha:'frontao',lateral:1,t:[['vitrine',3],['porta',1.3],['vitrine',3]]},
{num:3152,lado:1,s:[247,257.5],h:2,cor:'#ebdcb6',friso:'#cdb98a',jan:'caixilho',n:4,t:[['vitrine',2],['porta',1.1],['vitrine',2],['porta',1.1]],marqT:'#c2683c'},
{num:3160,lado:1,s:[257.5,268.5],h:2,pd:4,cor:'#efece2',friso:'#cbc6b6',jan:'caixilho',cj:'#2a2a2a',n:3,sac:[[1,2]],bal:'ferro',orn:1,t:[['vitrine',2.6],['porta',1.3],['vitrine',2.6]]},
{id:'deco',nome:'Prédio art déco da ótica',num:3166,lado:1,s:[269,277],h:2,pd:3.9,cor:'#e3e4e6',friso:'#a9adb2',jan:'vidro',n:2,pil:3,plat:3,t:[['vitrine',2.6],['porta',1.4],['vitrine',1.8]],placa:[['vízia',1.6,3.1,3.8,.65,'#2b2350','#fff','bold']]},
{id:'chuvisco',nome:'Bar do Chuvisco',num:3184,lado:1,s:[277.5,288.5],h:2,pd:3.7,cor:'#d9cfbb',friso:'#7c332c',jan:'caixilho',cj:'#8d2f2b',n:0,xj:[[2.2,1],[5.6,0],[7.6,0],[9.6,0]],bal:'ferro',plat:0,
 tp:[[2.2,'porta',1.1,'#d79a1c'],[5.9,'vitrine',1.2],[9.9,'vitrine',1.1]],toldinho:[[0.2,4.6,'#a08a68'],[5,10.8,'#b5686a']],placa:[['Chuvisco',.05,1.9,1.55,.55,null,'#222','italic']],
 info:'Ponto de encontro da Buarque: piso original e um espumante para ver a rua passar.'},
{num:3202,lado:1,s:[290.5,305],prof:8,h:5,pd:3.9,cor:'#cfcac4',friso:'#a9a5a3',jan:'persiana',n:6,sac:[[0,3],[0,4],[0,5]],bal:'pedra',lateral:1,t:[['vitrine',3.6],['vitrine',4],['vitrine',4],['vitrine',4]],marq:'#dedbd6',placa:[['natura',1.4,3.05,2.4,.5,null,'#444','italic'],['oBOTICÁRIO',8.8,3.05,4.4,.5,'#2f6b4a','#fff','']]},
{id:'casa40',nome:'Sobrado branco da praça',lado:1,s:[344,357],h:2,pd:4,cor:'#f1efe8',friso:'#6b4a3a',jan:'caixilho',n:4,telha:'quatro',lateral:1,t:[['janela',1.2],['porta',1.3,'#f7f5ee'],['porta',1.3,'#f7f5ee'],['janela',1.2]]},
{lado:1,s:[358,376],h:2,cor:'#e5cfa9',friso:'#fff4dd',jan:'veneziana',cj:'#6a4630',n:5,orn:2,quoin:1,telha:'quatro',t:[['vitrine',2.4],['porta',1.3],['vitrine',2.4],['janela',1.2]]},
{lado:1,s:[377,404],h:3,cor:'#d9d5cb',jan:'vidro',n:7,t:[['vitrine',4],['vitrine',4],['porta',1.4],['vitrine',4]],marq:'#ddd'}
];
// altitude aproximada (m) ao longo da rua
window.ALTITUDE=[[-120,615],[10,612.8],[42,612.3],[90,611.9],[122,610.9],[154,610.2],[202,609.8],[250,609.1],[298,608.2],[346,607.2],[420,606]];
window.NUMEROS=[[-40,2880],[18,2941],[58,2995],[90,3004],[122,3028],[154,3056],[186,3092],[234,3129],[266,3166],[284,3184],[298,3201],[346,3230],[400,3290]];
window.PLACAS=[
[34,-1,'A estrada','A Buarque de Macedo nasceu por volta de 1875 como estrada entre Montenegro e Lagoa Vermelha.'],
[118,1,'As curvas','O traçado original foi mantido, com suas pequenas curvas e esquinas chanfradas. As casas é que acompanharam a rua.'],
[158,1,'Arquitetura do olhar','As figuras em relevo das fachadas vinham de Porto Alegre e enfeitavam os prédios do centro.'],
[205,-1,'Loja embaixo, casa em cima','O térreo era do comércio e o andar de cima, da família. Boa parte dos sobrados segue essa divisão.'],
[238,-1,'Passadas','O roteiro Passadas reúne 36 construções históricas do centro de Garibaldi.'],
[256,-1,'Casa Deconto','De 1920, em três esquinas. Teve armazém, tecidos e o Café Paganelli.'],
[283,1,'Sem fios','A fiação elétrica do centro histórico foi enterrada para deixar as fachadas à vista.'],
[299,-1,'Casa Koff Nehme','De 1923, projetada por Valentim Maffaziolli. Procure o detalhe que lembra Mercúrio.'],
[318,-1,'Paralelepípedos','O calçamento de pedra foi preservado por seu valor histórico, e ainda ajuda a segurar a velocidade.'],
[336,1,'Praça Loureiro da Silva','Aqui fica a Piccola Garibaldi, a cidade em miniatura.']];
