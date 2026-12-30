// Fachadas do trecho, observadas no local (imagens de 2025).
// s = metros ao longo da rua (0 = perto da VIPO, cresce rumo à praça). lado: -1 oeste, +1 leste.
// Os elementos do térreo ("t") vão da esquerda para a direita de quem olha a fachada.
// rel: fachada caprichada (lojas.js), com molduras em relevo, interior visível pelo vidro, mesas [x, distância da parede] e lousa
// int: o que se vê pela vitrine (moda, loja, farmacia, bar, cafe, pub). corB: cor da sacada de pedra
// rel.modelo: prédio modelado a partir de foto, em lugares.js
// t: [tipo, largura, cor]   tipos: vitrine, porta, janela, garagem, arco, galeria, grade
window.FACHADAS=[
// ---------- lado oeste ----------
{lado:-1,s:[-30,0],off:11,h:3,cor:'#d8cdb8',jan:'vidro',n:6,t:[['vitrine',4],['porta',1.4],['vitrine',4],['garagem',3]]},
{id:'vipo',nome:'VIPO Eletrônicos',num:2941,lado:-1,s:[2,20],off:11,h:4,int:'loja',cor:'#d3c9b8',friso:'#8b6a55',jan:'veneziana',cj:'#7a5238',n:5,sac:[[1,3],[2,3],[3,3],[1,4],[2,4],[3,4]],
 t:[['vitrine',4.4,'#9ac42e'],['porta',1.2],['vitrine',3.2,'#d3202a'],['vitrine',3.6,'#d3202a']],
 painel:[[0.3,0,6,3.7,'#a4cc38'],[8.3,0,9.4,3.8,'#d3202a']],placa:[['vipo',9.6,2.72,3.4,.95,null,'#fff','bold'],['ELETRÔNICOS',13.4,2.85,3.6,.5,null,'#fff','bold']]},
{lado:-1,s:[54,69],off:13,h:1,cor:'#efece4',friso:'#d8d4c8',jan:'vidro',n:0,telha:'duas',t:[['arco',1.7],['arco',1.7],['porta',1.3],['arco',1.7],['janela',1.4]],painel:[[1,3,13,.55,'#2d4f9a']]},
{nome:'Bradesco',int:'casa',num:2999,lado:-1,s:[73,105],h:2,pd:4.6,cor:'#eeeeec',friso:'#d9d9d6',jan:'nenhuma',n:0,pil:7,
 t:[['janela',1.4],['janela',1.4],['vitrine',2.6],['vitrine',2.6],['vitrine',2.6],['vitrine',4],['vitrine',4]],placa:[['bradesco',27.5,3.7,3.4,.8,'#cc092f','#fff','bold']]},
{lado:-1,s:[105,112],h:2,cor:'#e4ddd0',jan:'caixilho',n:2,t:[['vitrine',2.6],['porta',1.1]],marq:'#f4f4f2'},
{num:3027,lado:-1,s:[112,131],h:4,cor:'#d6cbba',friso:'#b7aa95',jan:'veneziana',cj:'#4a2f26',n:5,sac:[[2,3],[3,3],[2,4],[3,4]],bal:'ferro',t:[['vitrine',4.2],['vitrine',4.2],['porta',1.4],['vitrine',4.6]],placa:[['drops de menta',.8,3.0,9.4,.52,'#17181a','#ffffff','bold']],toldinho:[[12.2,18.6,'#cfc8bb']]},
{num:3035,int:'bar',lado:-1,s:[131,149],h:4,cor:'#e6e2df',friso:'#cfcac1',jan:'persiana',n:5,sac:[[2,2],[2,3],[2,4]],bal:'pedra',corB:'#f3f1ec',faixas:'#a8495a',t:[['vitrine',2.6],['porta',1.2],['grade',1.3],['grade',2.6],['vitrine',4]],marq:'#e2ded6',placa:[['FARRÁ',.8,2.92,2.6,.4,'#2a1512','#ff4a33','bold',1.66]]},
{num:3051,int:'loja',lado:-1,s:[152,165.5],h:3,cor:'#c9c6bd',friso:'#efece4',jan:'caixilho',n:4,sac:[[0,2],[0,3]],bal:'pedra',corB:'#f0ede6',t:[['garagem',3.6,'#7d756a'],['garagem',6.6,'#8a857b']],marq:'#e9e6de',placa:[['Ateliê do Açaí',5.6,2.78,6.4,.56,'#43206b','#ffc04a','bold',1.66]]},
{num:3069,int:'loja',lado:-1,s:[167,181],h:2,cor:'#b3b7a4',friso:'#ecebe2',jan:'caixilho',cj:'#fbfaf5',n:3,telha:'frontao',t:[['porta',1.1,'#26282a'],['garagem',3.2,'#3a4238'],['porta',1.1,'#d9d6cc'],['vitrine',3.4],['porta',1.0,'#26282a']],marq:'#3f4144',marqH:.22,placa:[['La Prima',7.6,2.86,2.4,.42,'#6d2233','#fff','italic',1.66]]},
{num:3083,lado:-1,s:[181,190.5],h:1,pd:3.9,cor:'#eae5db',jan:'nenhuma',n:0,terraco:true,t:[['porta',1.1,'#26282a'],['vitrine',3.0],['vitrine',3.4]],marq:'#3f3a36'},
{num:3091,lado:-1,s:[190.5,199.5],h:2,pd:3.8,cor:'#e2dedf',friso:'#d98e78',jan:'veneziana',cj:'#e9dcd4',n:2,sac:[[1,2]],bal:'pedra',corB:'#d98e78',t:[['vitrine',2.3],['porta',1.1,'#8b8e90'],['vitrine',2.3]],toldinho:[[.5,3.6,'#77736f'],[5.2,8.3,'#77736f']]},
{num:3095,lado:-1,s:[199.5,209.5],h:2,pd:4,cor:'#f2f1ec',friso:'#dcdad2',jan:'caixilho',cj:'#8a8d90',n:3,sac:[[1,2]],bal:'ferro',orn:1,plat:1,t:[['vitrine',2.0],['porta',1.4],['vitrine',2.0]],placa:[['La Moda',6.2,3.2,2.6,.62,null,'#222','italic']]},
{id:'luna',nome:'Café Luna Park',num:3115,lado:-1,s:[209.5,217.7],h:1,pd:5.3,cor:'#f1ece1',friso:'#b8977f',jan:'nenhuma',n:0,rel:{modelo:'luna'}},
{id:'oli',nome:'Óli',num:3119,lado:-1,s:[217.7,227],h:1,pd:4.75,cor:'#e8dbb0',friso:'#666d75',jan:'nenhuma',n:0,rel:{modelo:'oli',frente:.45}},
{lado:-1,s:[227,228],h:1,pd:2.2,cor:'#e6d9a8',jan:'nenhuma',n:0,prof:.3,t:[['grade',.7,'#6d4b30']]},
{id:'venez',nome:'Sobrado das venezianas vermelhas',num:3129,int:'loja',lado:-1,s:[228,238.3],prof:10,h:2,pd:4,cor:'#ecdcb4',friso:'#a5876a',jan:'veneziana',cj:'#9c2b22',n:5,sac:[[2,2]],bal:'ferro',orn:2,quoin:1,telha:'quatro',lateral:1,
 t:[['janelao',1.0],['janelao',1.0],['porta',1.3,'#5a2a1d'],['janelao',1.0],['janelao',1.0]]},
{id:'deconto',nome:'Casa Deconto e Farmácia São João',num:3159,lado:-1,s:[252.5,259.6],h:1,pd:8.5,cor:'#e8e1ca',friso:'#cdbd8c',jan:'nenhuma',n:0,prof:22,rel:{modelo:'deconto'},
 info:'Erguida em 1920 para morar e comerciar, fica em três esquinas. Vendeu fazendas e tecidos e abrigou o Café Paganelli. A ampliação de 1937 segue pela Rua Borges de Medeiros.'},
{lado:-1,s:[283,291],h:2,pd:4.2,cor:'#f0ede2',friso:'#cfc8b4',jan:'caixilho',n:3,orn:2,plat:1,sac:[[1,2]],bal:'ferro',lateral:1,t:[['vitrine',1.8],['porta',1.3],['vitrine',1.8]]},
{id:'koff',nome:'Galeria Koff Nehme',num:3201,int:'bar',lado:-1,s:[291,307],h:3,pd:4.6,cor:'#d8d7d1',friso:'#f0efea',jan:'caixilho',n:6,sac:[[1,2],[4,2]],bal:'pedra',corB:'#e6e5df',orn:2,pil:4,plat:1,t:[['janelao',1.0],['janelao',1.0],['galeria',6.4],['janelao',1.0],['janelao',1.0]],placa:[['Galeria Koff Nehme',4.9,3.75,4.6,.62,null,'#4a3a2c','italic'],['3201',10.2,3.8,1.0,.4,null,'#4a3a2c','']],
 info:'A Casa Koff Nehme é de 1923, projeto do engenheiro Valentim Maffaziolli para André Pedro Koff. João Nehme comprou o prédio em 1955. A fachada tem um ornamento que lembra Mercúrio, deus do comércio.'},
{id:'foto',nome:'Foto 3x4 dos azulejos verdes',num:3217,int:'loja',lado:-1,s:[307,322],h:4,cor:'#e6dcc6',friso:'#c98a72',jan:'persiana',cj:'#efe9dc',n:4,sac:[[1,2],[3,2],[1,3],[3,3],[1,4],[3,4]],bal:'pedra',corB:'#ddd5c4',azulejo:'#6fa392',t:[['vitrine',2],['porta',1.3,'#6b4a33'],['vitrine',4.6],['porta',1.1,'#6b4a33']],placa:[['KONTATO FOTO',7.4,3,5.6,.62,'#5a2a1d','#ff5a3c','bold'],['3x4',1.2,3.02,1.5,.55,'#fff','#c22','bold']]},
{num:3179,lado:-1,s:[334,349],h:3,cor:'#d8cdb9',friso:'#e9e2d2',jan:'persiana',n:4,tijolo:1,t:[['vitrine',3.4],['vitrine',3.4],['porta',1.2],['vitrine',3]],marq:'#cfc6b4'},
{num:3185,lado:-1,s:[350,366],h:2,pd:4,cor:'#e6dbb2',friso:'#c9b67e',jan:'persiana',n:4,sac:[[2,2],[3,2]],bal:'pedra',corB:'#d9c890',telha:'quatro',t:[['janelao',2.2],['janelao',2.2],['porta',1.3,'#e9e2cc']],placa:[['Farroupilha sports',1.6,3.35,10.6,.6,'#b8392f','#ffffff','bold']]},
{lado:-1,s:[367,384],h:3,cor:'#d4d6d2',jan:'vidro',n:5,t:[['vitrine',4],['porta',1.4],['vitrine',4]],marq:'#eee'},
{lado:-1,s:[385,404],h:2,cor:'#ead9bf',friso:'#a9835c',jan:'veneziana',cj:'#4c6b4f',n:5,telha:'quatro',t:[['janela',1.2],['porta',1.3],['vitrine',3]]},
// ---------- lado leste ----------
{lado:1,s:[-30,-2],off:10,h:3,cor:'#d5d0c6',jan:'vidro',n:6,t:[['vitrine',4],['vitrine',4],['porta',1.4],['vitrine',4]]},
{lado:1,s:[-1,13],off:11,h:4,cor:'#e2c9bb',friso:'#f1eae3',jan:'vidro',n:4,sac:[[1,2],[1,3],[1,4]],t:[['garagem',3.4],['porta',1.4],['vitrine',4]]},
{id:'sicredi',nome:'Sicredi',int:'casa',num:2940,lado:1,s:[15,38],off:14,h:3,pd:4.6,cor:'#e9e7e0',friso:'#d2cfc6',jan:'vidro',n:4,t:[['vitrine',5],['vitrine',5],['porta',2],['vitrine',5]],marq:'#3fae2a',marqH:1.5,placaM:['Sicredi','#fff']},
{num:2990,lado:1,s:[42,66],off:15,h:4,cor:'#eadfc6',friso:'#d5c6a5',jan:'vidro',n:5,t:[['janela',1.4],['porta',1.4],['janela',1.4]]},
{num:3008,lado:1,s:[97,113],off:12,h:5,cor:'#ece8df',friso:'#a9603f',jan:'persiana',n:5,sac:[[1,2],[3,2],[1,3],[3,3],[1,4],[3,4],[1,5],[3,5]],t:[['vitrine',4,'#1f7a4a'],['porta',1.4],['vitrine',4,'#1f7a4a']]},
{id:'rosa',nome:'Disco Center',num:3028,lado:1,s:[115,127],h:1,pd:5.4,cor:'#e6b5a8',friso:'#b5695d',jan:'nenhuma',n:0,rel:{modelo:'disco'}},
{lado:1,s:[127.5,138],int:'loja',h:1,pd:4.1,cor:'#dccfba',friso:'#bda78c',jan:'nenhuma',cj:'#a85a32',n:0,orn:3,plat:1,quoin:1,t:[['janelao',1.2],['porta',1.35,'#a85a32'],['porta',1.35,'#a85a32']]},
{id:'creme',nome:'Sobrado dos dois balcões',num:3056,lado:1,s:[145.5,162.5],h:2,pd:4.4,cor:'#d2bdaf',friso:'#efe4d8',jan:'caixilho',cj:'#6b4a35',n:4,sac:[[0,2],[3,2]],bal:'pedra',corB:'#efe4d8',orn:3,quoin:1,pil:3,plat:1,t:[['vitrine',2.0],['porta',1.6,'#2a1d18'],['vitrine',1.8],['vitrine',1.8],['porta',1.6,'#1c1c1e']],placa:[['CACAU SHOW',3.6,3.24,2.7,.36,'#2b1712','#f3e3c4','',1.37]],toldinho:[[3.3,6.6,'#1d1b1b'],[12.6,16.2,'#1d1b1b']]},
{num:3074,int:'loja',lado:1,s:[164.5,183],off:10,h:1,pd:3.6,cor:'#dcd8ce',jan:'nenhuma',n:0,recuo:{h:3,cor:'#d8cfbf',n:4},t:[['vitrine',4,'#5b3521'],['vitrine',4,'#5b3521'],['vitrine',3.6,'#d9641e'],['vitrine',4,'#1d7fb8']],marq:'#efeeea',marqH:.9},
{id:'forh',nome:'Loja das venezianas verdes',num:3092,lado:1,s:[184,195.5],h:2,pd:4,cor:'#f0ebdf',friso:'#d9d2c0',jan:'veneziana',cj:'#75805a',n:3,sac:[[1,2]],bal:'ferro',telha:'quatro',azulejo:'#dcd8cb',t:[['vitrine',1.9],['vitrine',3.4],['vitrine',2.2]],placa:[['förh',3.7,3.22,4.4,.68,'#7f868a','#bfe4f7','bold']]},
{id:'banco',nome:'Santander',int:'casa',num:3110,lado:1,s:[196.5,213],h:2,pd:4.8,cor:'#f1f1ef',friso:'#dadad6',jan:'grade',n:6,pil:7,plat:1,lateral:1,tp:[[1.4,'janelao',1.4],[4.1,'janelao',1.4],[6.85,'janelao',1.4],[9.6,'janelao',1.4],[12.3,'janelao',1.4],[15.1,'porta',1.5]],placa:[['Santander',11.2,3.95,2.2,.42,'#c00','#fff','bold']]},
{num:3146,int:'loja',lado:1,s:[235,247],h:2,cor:'#a9a9ab',friso:'#b5b4b1',jan:'vidro',n:4,telha:'frontao',lateral:1,t:[['vitrine',3],['porta',1.3],['vitrine',3]]},
{num:3152,int:'loja',lado:1,s:[247,257.5],h:2,cor:'#ebdcb6',friso:'#cdb98a',jan:'caixilho',n:4,t:[['vitrine',2],['porta',1.1],['vitrine',2],['porta',1.1]],marqT:'#c2683c'},
{num:3160,int:'loja',lado:1,s:[257.5,268.5],h:2,pd:4,cor:'#efece2',friso:'#cbc6b6',jan:'caixilho',cj:'#2a2a2a',n:3,sac:[[1,2]],bal:'ferro',orn:1,t:[['vitrine',2.6],['porta',1.3],['vitrine',2.6]]},
{id:'deco',nome:'Prédio art déco da ótica',num:3166,int:'farmacia',lado:1,s:[269,277],h:2,pd:3.9,cor:'#e3e4e6',friso:'#a9adb2',jan:'vidro',n:2,pil:3,plat:3,t:[['vitrine',2.6],['porta',1.4],['vitrine',1.8]],placa:[['vízia',.6,3.0,3.6,.6,'#2b2350','#fff','bold'],['CENA',5.2,3.05,1.7,.42,'#f4f2ee','#c8202f','bold']]},
{id:'chuvisco',nome:'Bar do Chuvisco',num:3184,lado:1,s:[277.5,288.5],h:2,pd:3.7,cor:'#d9cfbb',friso:'#7c332c',jan:'caixilho',cj:'#8d2f2b',n:0,xj:[[1.5,1],[4.4,0],[6.5,0],[9.0,0]],bal:'ferro',plat:0,
 tp:[[1.5,'porta',1.05,'#d79a1c'],[4.45,'vitrine',1.15,null,'loja'],[6.55,'porta',1.15,'#7d2630','loja'],[9.1,'vitrine',1.45,'#7d2630','loja']],toldinho:[[.05,2.95,'#a08a68'],[3.15,10.4,'#b5686a']],placa:[['Chuvisco',2.2,1.95,1.3,.5,null,'#222','italic'],['Risco de Giz',7.27,1.98,.86,.32,null,'#6d2a1c','italic']],numP:[7.36,1.45],
 rel:{interior:'bar',mesas:[[2.95,.85]],plantas:[[5.5,.45,.34,1.25]],lousa:[.5,.8,[['Hoje',58,92],['Espumante',40,180],['na taça',44,240],['Saúde!',46,322]]]},
 info:'Ponto de encontro da Buarque: piso original e um espumante para ver a rua passar.'},
{num:3202,int:'farmacia',lado:1,s:[290.5,305],prof:8,h:5,pd:3.9,cor:'#cfcac4',friso:'#a9a5a3',jan:'persiana',n:6,sac:[[0,3],[0,4],[0,5]],bal:'pedra',lateral:1,t:[['vitrine',3.6],['vitrine',4],['vitrine',4],['vitrine',4]],marq:'#dedbd6',placa:[['natura',1.2,3.02,2.6,.42,'#f2efe9','#5a4a3a','italic',1.66],['oBOTICÁRIO',8.8,3.02,4.2,.42,'#2f6b4a','#fff','',1.66]]},
{id:'casa40',nome:'Sobrado branco da praça',int:'loja',lado:1,s:[344,357],h:3,pd:3.8,cor:'#f0eae0',friso:'#5d4336',jan:'caixilho',cj:'#5d4336',n:4,sac:[[1,2]],bal:'ferro',telha:'quatro',lateral:1,t:[['janela',1.2],['porta',1.3,'#f7f5ee'],['porta',1.3,'#f7f5ee'],['janela',1.2]]},
{num:3240,lado:1,s:[358.5,367],h:1,pd:4.4,cor:'#b9bcc6',friso:'#eceef2',jan:'nenhuma',cj:'#4a4d58',n:0,orn:2,plat:1,t:[['janelao',1.5],['porta',1.7,'#efece6'],['janelao',1.5]],placa:[['Trainer',2.1,3.72,4.2,.55,'#4c4f5c','#ffffff','bold']]},
{lado:1,s:[367.5,376.5],h:2,pd:3.8,cor:'#c2b6a6',friso:'#ece4d6',jan:'caixilho',n:3,sac:[[0,2],[1,2],[2,2]],bal:'pedra',corB:'#ece4d6',telha:'quatro',t:[['vitrine',2.4],['garagem',3.0,'#8f857a']]},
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
