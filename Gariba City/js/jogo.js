(async()=>{
const $=i=>document.getElementById(i);
let T,merge,R,PP;
try{T=await import('three');const pp=n=>import(`three/addons/postprocessing/${n}.js`);PP=Object.assign({},...await Promise.all(['EffectComposer','RenderPass','UnrealBloomPass','OutputPass'].map(pp)));merge=(await import('three/addons/utils/BufferGeometryUtils.js')).mergeGeometries;R=(await import('rapier')).default;await R.init()}
catch(e){$('mtxt').textContent='Não consegui carregar as bibliotecas 3D e de física. O jogo precisa de internet para abrir; confira a conexão e recarregue a página.';$('b1').hidden=$('b2').hidden=true;console.error(e);return}
let noite=true,simples=false;try{noite=localStorage.garibaNoite!=='0'}catch(e){}
const V=T.Vector3,cena=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.1,1500);
const rend=new T.WebGLRenderer({canvas:$('c'),antialias:false});rend.shadowMap.enabled=true;rend.shadowMap.type=T.PCFShadowMap;rend.shadowMap.autoUpdate=false;rend.toneMapping=T.ACESFilmicToneMapping;
let qual=Math.min(devicePixelRatio,1);const tam=()=>{rend.setPixelRatio(qual);rend.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();if(comp){comp.setPixelRatio(qual);comp.setSize(innerWidth,innerHeight)}};let comp=null;addEventListener('resize',tam);tam();
// à noite a cena passa pelo bloom: só o que é mais claro que 1,7 (letreiros, faróis, lampiões) ganha brilho em volta. De dia o desenho é direto
const brilho=new PP.UnrealBloomPass(new T.Vector2(256,256),.42,.8,1.7);{const f=brilho.setSize.bind(brilho);brilho.setSize=(w,h)=>{const k=simples?.3:.5;f(Math.round(w*k),Math.round(h*k))}}
const render=()=>{if(!noite)return rend.render(cena,cam);if(!comp){comp=new PP.EffectComposer(rend);comp.addPass(new PP.RenderPass(cena,cam));comp.addPass(brilho);comp.addPass(new PP.OutputPass());tam()}comp.render()};
const TX=window.criarTexturas(T),C=window.criarCidade(T,merge,cena,TX),VM=window.criarVeiculos(T,merge),F=window.criarFisica(T,R,C,cena);
// ---------- luz, dia e noite ----------
const hemi=new T.HemisphereLight('#dfeaf2','#a39478',2.1),sol=new T.DirectionalLight('#fff0d6',3.1);cena.add(hemi,sol,sol.target);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);const sc=sol.shadow.camera;sc.left=sc.bottom=-42;sc.right=sc.top=42;sc.near=1;sc.far=260;sol.shadow.bias=-.0004;sol.shadow.normalBias=.05;
cena.fog=new T.Fog('#c3d3da',130,560);
const ceu=new T.Mesh(new T.SphereGeometry(1200,24,12),new T.ShaderMaterial({side:1,depthWrite:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()},s:{value:new V(-.55,.72,.42).normalize()},f:{value:1}},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 a,b,s;uniform float f;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float t=clamp(p.y*1.6,0.,1.);vec3 c=mix(b,a,pow(t,.6));vec2 q=p.xz/(p.y+.18)*1.6;float k=n(q)*.5+n(q*2.1)*.3+n(q*4.3)*.2;c=mix(c,mix(b,vec3(1.),.55*b.b),smoothstep(.52,.8,k)*smoothstep(.02,.25,p.y)*.7);float d=max(dot(normalize(p),s),0.);c+=f*vec3(1.,.86,.62)*(pow(d,900.)*6.+pow(d,60.)*.35+pow(d,6.)*.14);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));cena.add(ceu);
const ceuDia=ceu.material,ceuNoite=TX.ceuNoite(rend);C.anim.push(t=>ceuNoite.uniforms.t.value=t);
const dirSol=new V(-.55,.72,.42).normalize();
const pm=new T.PMREMGenerator(rend),cenaR=new T.Scene();let envA=null;
function reflexos(){ceuNoite.uniforms.est.value=0;const p=ceu.position.clone();ceu.position.set(0,0,0);cenaR.add(ceu);if(cenaR.children.length<2){const c=new T.Mesh(new T.CircleGeometry(600,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial());c.position.y=-14;const a=new T.Mesh(new T.CylinderGeometry(60,60,16,24,1,true),new T.MeshBasicMaterial({side:1}));a.position.y=-4;cenaR.add(c,a)}cenaR.children.filter(o=>o!==ceu).forEach((o,i)=>o.material.color.set(noite?(i?'#2e241b':'#1c1815'):i?'#8d8272':'#6c675e'));const e=pm.fromScene(cenaR,0,.1,2000);cena.add(ceu);ceu.position.copy(p);ceuNoite.uniforms.est.value=1;if(envA)envA.dispose();envA=e;cena.environment=simples?null:e.texture;cena.environmentIntensity=noite?1:.62}
function ambiente(){ceu.material=noite?ceuNoite:ceuDia;ceuDia.uniforms.a.value.set('#3577b5');ceuDia.uniforms.b.value.set('#cfdde2');cena.fog.color.set(noite?'#2b2527':'#bfd0d8');cena.fog.near=simples?60:95;cena.fog.far=simples?230:360;reflexos();VM.noite(noite);
 // de noite não há sol nem lua: quem ilumina são os postes (TX.U.uNoite), o farol e o pouco que vem do próprio céu HDR
 TX.U.uNoite.value=noite?1:0;sol.visible=!noite;hemi.intensity=noite?(simples?.12:0):.95*(simples?2:1);hemi.color.set(noite?'#5c6480':'#dfeaf2');sol.intensity=3.5;sol.color.set('#fff0d6');rend.toneMappingExposure=noite?1.25:1.02;
 for(const m of C.janelasNoite)m.emissiveIntensity=noite?(m.userData.k||1.1):0;for(const m of C.anim.serra)m.material.color.set(m.userData.cor).multiplyScalar(noite?.035:1);farol.intensity=noite?120:0;farol.visible=noite}
// ---------- pessoas e lambreta ----------
const PS=window.criarPessoas(T,merge),andar=PS.andar,EU={camisa:'#2f5f7f',calca:'#343a46',pele:'#dba981',cabelo:'#3b2518',barba:true};
const heroi=PS.pessoa({...EU,chapeu:'#6a5a44'});cena.add(heroi);
const Vei={cg:F.veiculo('cg',VM.cg(),...C.lado(20,2.4),0),fusca:F.veiculo('fusca',VM.fusca(),...C.lado(28,2.4),0)},NOME={cg:'CG 125',fusca:'Fusca'};
const montado=PS.pessoa({...EU,manga:true,capacete:'#c8371f'});PS.pilotar(montado);Vei.cg.vis.g.add(montado);
let escolha='cg';try{if(Vei[localStorage.garibaVei])escolha=localStorage.garibaVei}catch(e){}
let ativo=Vei[escolha];const outro=()=>ativo===Vei.cg?Vei.fusca:Vei.cg;
const farol=new T.SpotLight('#fff1cf',0,45,.46,.85,1);cena.add(farol,farol.target);
const J={x:0,z:0,y:0,vy:0,a:0,v:0,moto:true,f:0,px:0,py:0,pz:0},D={x:0,y:0,z:0,a:0};
const sinc=()=>{const c=ativo;J.x=c.p1.x;J.z=c.p1.z;J.y=c.p1.y-c.d.alt;J.a=c.ang();J.v=c.vel()};
const nascer=s=>{const a=C.at(s),p=C.lado(s,1);ativo.por(p[0],p[1],Math.atan2(a.dx,a.dz));J.moto=true;J.vy=0;sinc();olho.d=0;ini=true};
const estacionar=(c,s,o)=>{const a=C.at(s),p=C.lado(s,o);c.por(p[0],p[1],Math.atan2(a.dx,a.dz))};
// volta para a rua mais próxima, seja a Buarque ou uma lateral
function voltar(){const r=C.ruaPerto(J.x,J.z);if(r.i<0)return nascer(Math.max(-60,Math.min(372,C.proj(J.x,J.z).s)));let x=r.x,z=r.z;const l=C.LIM,d=Math.hypot(x-l.x,z-l.z);if(d>l.r-8)return nascer(24);const f=Math.sin(J.a)*r.dx+Math.cos(J.a)*r.dz<0?-1:1;ativo.por(x-r.dz*f*1.8,z+r.dx*f*1.8,Math.atan2(r.dx*f,r.dz*f));J.moto=true;sinc();ini=true}
// ---------- trânsito e pedestres ----------
const faixaS=s=>{const k=Math.max(0,Math.min(1,(s-228)/18));return 1.1-k*2.3};
const carros=[...Array(7)].map((_,i)=>{const s=-55+i*66,c=F.carro(VM.carro(C.CC[(i*3)%8],i%3===1),...C.lado(s,1.1),0);F.fixo(c,true);return{c,s,v:6,vm:5.5+(i%4)*.8,livre:0,mix:0,a:0,x:0,z:0}});
const parados=C.vagas.map(v=>F.carro(VM.carro(v.cor,v.alto,true),v.x,v.z,v.a,true));
const auto=[...carros.map(k=>k.c),...parados];
// caixas de entrega empilhadas e cones de obra para trombar
{const g=new T.BoxGeometry(.6,.6,.6),cx=(s,o,h)=>{const p=C.lado(s,o),m=new T.Mesh(g,C.cor('#b07a45'));m.castShadow=true;F.caixote(m,p[0],C.altura(...p)+h,p[1],0)};for(const[s,o]of[[106,6.6],[262,-5.6]])for(let l=0;l<3;l++)for(let i=0;i<3-l;i++)cx(s+(i+l/2)*.64,o,.31+l*.61);
 for(let i=0;i<7;i++){const p=C.lado(70+i*2.6,-3.3+Math.sin(i)*.15),m=new T.Mesh(C.coneGeo,C.mCone);m.castShadow=true;F.cone(m,...p)}}
const qE=new T.Quaternion(),qR=new T.Quaternion(),eE=new T.Euler();
const roupas=['#7d2e2e','#2f4f6f','#e0d6c0','#55683f','#8a6a9a','#c58a2d','#40444a','#b9c4cc'],peles=['#e9bd98','#d9a47c','#a8714a','#f0c9a8'],cabs=['#2a1b12','#5a3a20','#8f8a84','#c7a060','#151515'];
const peds=[...Array(26)].map((_,i)=>{const g=PS.pessoa({camisa:roupas[i%8],calca:['#2e3542','#4b4037','#23252a','#5a6472'][(i*3)%4],pele:peles[(i*3)%4],cabelo:cabs[(i*2)%5],mulher:i%2===1,manga:i%3===0,barba:i%6===2,chapeu:i%9===4?'#54432f':null,sapato:['#2a2220','#5a3a24','#d8d5ce'][i%3]});const e=.93+((i*7)%10)*.013;g.scale.setScalar(e);cena.add(g);return{g,fuga:0,s:12+i*14.6,o:(i%2?1:-1)*(5.9+((i*13)%10)*.16),d:i%3?1:-1,v:1+((i*5)%7)*.09,f:i,susto:0}});
// ---------- som ----------
let ac,mot,gan,mudo=false;function som(){if(ac)return;ac=new(window.AudioContext||window.webkitAudioContext)();mot=ac.createOscillator();mot.type='sawtooth';const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=420;gan=ac.createGain();gan.gain.value=0;mot.connect(f).connect(gan).connect(ac.destination);mot.start()}
function nota(fs,t=.12,tp='triangle',v=.12){if(!ac||mudo)return;fs.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),q=ac.currentTime+i*t;o.type=tp;o.frequency.value=f;g.gain.setValueAtTime(v,q);g.gain.exponentialRampToValueAtTime(.001,q+t*1.6);o.connect(g).connect(ac.destination);o.start(q);o.stop(q+t*1.7)})}
// ---------- entregas ----------
const LUG={vipo:['VIPO Eletrônicos',11,-1],rosa:['Disco Center, nº 3028',121,1],creme:['sobrado dos dois balcões, nº 3056',154,1],forh:['casa das venezianas verdes, nº 3092',190,1],venez:['sobrado das venezianas vermelhas, nº 3129',235,-1],deconto:['Casa Deconto',256,-1],chuvisco:['Bar do Chuvisco',283,1],koff:['Galeria Koff Nehme',299,-1],foto:['prédio dos azulejos verdes',315,-1],praca:['Praça Loureiro da Silva',333,1],bradesco:['prédio branco, nº 2999',88,-1],
 rodo:{n:'Estação Rodoviária',x:216,z:273},marisa:{n:'restaurante da Júlio de Castilhos',x:-88,z:-16},clube:{n:'Clube 31 de Outubro',x:91,z:-7},dalbo:{n:'Casa Dal Bó, na Dante Grossi',x:-180,z:-47},forum:{n:'Fórum de Garibaldi',x:-123,z:331}};
// ponto de parada: na Buarque pela metragem; no resto do bairro, na beira da rua mais próxima
const nomeL=k=>LUG[k].n||LUG[k][0],ptL=k=>{const l=LUG[k];if(!l.n)return C.lado(l[1],l[2]*(l[2]>0?2.7:3.2));const r=C.ruaPerto(l.x,l.z),d=Math.hypot(l.x-r.x,l.z-r.z)||1,o=Math.min(d,r.w/2-1.6);return[r.x+(l.x-r.x)/d*o,r.z+(l.z-r.z)/d*o]};
const ENT=[['vipo','praca','Leve a primeira caixa para a festa na praça.'],['praca','venez','O sobrado das venezianas vermelhas pediu brut.'],['deconto','rosa','Aniversário na Disco Center. É contra o fluxo dos carros!'],['rosa','clube','Tem baile no clube, do outro lado da praça.'],['clube','rodo','Vai embarcar no próximo ônibus. Corre!'],['rosa','koff','Brinde de fim de ano na galeria.'],['foto','bradesco','Reunião importante. Chegue com as garrafas inteiras.'],['bradesco','creme','Coquetel de vitrine nova.'],['creme','dalbo','Almoço de família lá na Dante Grossi.'],['dalbo','marisa','O restaurante ficou sem espumante no almoço.'],['marisa','forum','Despedida de um servidor no fórum.'],['forh','vipo','O pessoal da VIPO fechou o mês e quer comemorar.'],['vipo','chuvisco','Última do dia: o Chuvisco está sem espumante!']];
const mira=new T.Group();{const c=new T.Mesh(new T.CylinderGeometry(1.5,1.5,14,28,1,true),new T.MeshBasicMaterial({color:'#ffcf4a',transparent:true,opacity:.26,side:2,depthWrite:false,fog:false}));c.position.y=7;const a=new T.Mesh(new T.TorusGeometry(1.5,.07,8,36),new T.MeshBasicMaterial({color:'#ffcf4a'}));a.rotation.x=Math.PI/2;a.position.y=.12;mira.add(c,a)}cena.add(mira);
const seta=new T.Mesh(new T.ConeGeometry(.24,.8,4),new T.MeshBasicMaterial({color:'#ffcf4a',depthTest:false}));seta.geometry.rotateX(Math.PI/2);seta.renderOrder=9;cena.add(seta);
const E={modo:null,i:0,fase:0,t:0,g:6,pts:0,alvo:null,imune:0,fim:false};
const placas=window.PLACAS.map(p=>{const q=C.lado(p[0],p[1]*6.4),g=new T.Group(),m=new T.Mesh(new T.CylinderGeometry(.42,.42,.07,24),new T.MeshStandardMaterial({color:'#e3b341',metalness:.6,roughness:.3,emissive:'#7a5510',emissiveIntensity:.6}));m.rotation.x=Math.PI/2;g.add(m);g.position.set(q[0],C.altura(...q)+1.35,q[1]);cena.add(g);return{g,p,ok:false}});
let tdica=0,tficha=0;const dica=(t,s=3)=>{$('dica').textContent=t;$('dica').style.opacity=1;tdica=s};
const ficha=(h,t)=>{$('ficha').children[0].textContent=h;$('ficha').children[1].textContent=t;$('ficha').style.opacity=1;tficha=9};
function alvo(k){const p=ptL(k);E.alvo={x:p[0],z:p[1]};mira.position.set(p[0],C.altura(...p),p[1])}
function fase(){const m=ENT[E.i];if(!m)return final();E.fase=0;alvo(m[0]);painel()}
function painel(){if(E.modo!=='ent'){$('missao').hidden=true;return}$('missao').hidden=false;const m=ENT[E.i];if(!m)return;$('mt').textContent=E.fase?`Leve até: ${nomeL(m[1])}`:`Busque a caixa em: ${nomeL(m[0])}`;$('ms').textContent=E.fase?m[2]:`Entrega ${E.i+1} de ${ENT.length}`}
function chegou(){const m=ENT[E.i];if(!E.fase){E.fase=1;E.g=6;alvo(m[1]);{const a=ptL(m[0]),b=ptL(m[1]);E.t=Math.hypot(a[0]-b[0],a[1]-b[1])*1.5/8+16}nota([523,659,784]);dica('Caixa a bordo! Cuidado com as batidas.')}
 else{const g=E.g*20+Math.max(0,Math.round(E.t))*5,p=E.t>0?g:Math.round(E.g*10);E.pts+=p;nota([659,784,988,1319]);dica(E.t>0?`Entregue! +${p} pontos (${E.g} garrafas)`:`Chegou atrasado. +${p} pontos`,4);E.i++;fase()}
 garrafas();painel();$('pts').textContent=E.pts}
function garrafas(){const c=E.modo==='ent'&&E.fase===1;for(const v of Object.values(Vei)){v.vis.carga.visible=c&&v===ativo;for(let i=0;i<6;i++)v.vis.carga.getObjectByName('g'+i).visible=i<E.g}}
function quebrar(n,txt){if(E.imune>0)return;E.imune=1.4;nota([1900,1300,2500],.05,'square',.05);if(E.modo==='ent'&&E.fase&&E.g>0){E.g=Math.max(0,E.g-n);garrafas();dica(txt+(n>1?` Lá se foram ${n} garrafas.`:' Quebrou uma garrafa.'))}else dica(txt)}
function final(){E.fim=true;E.alvo=null;mira.visible=false;let r=0;try{r=+localStorage.gariba||0;if(E.pts>r)localStorage.gariba=E.pts}catch(e){}
 abrir('Saúde!',`Você fechou o dia no Chuvisco com ${E.pts} pontos. ${E.pts>r?'É o seu novo recorde!':`Seu recorde é ${r}.`}`,'Jogar de novo')}
// ---------- menus ----------
let rodando=false;function abrir(h,t,b){rodando=false;$('menu').hidden=false;$('menu').querySelector('h1').textContent=h;$('mtxt').textContent=t;$('b1').textContent=b;if(gan)gan.gain.value=0}
function iniciar(m){som();ac.resume();$('menu').hidden=true;$('hud').hidden=false;rodando=true;Object.assign(E,{modo:m,i:0,fase:0,pts:0,fim:false,alvo:null,t:0,imune:0});ativo=Vei[escolha];nascer(m==='ent'?-6:24);estacionar(outro(),m==='ent'?1:33,2.9);for(const p of placas){p.ok=false;p.g.visible=true}$('plq').textContent=`Placas 0/${placas.length}`;$('pts').textContent=0;$('pl').hidden=$('pts').hidden=m!=='ent';mira.visible=m==='ent';if(m==='ent')fase();else{painel();dica('Passeio livre: o bairro é seu até os cones. Ache as 10 placas douradas na Buarque.',7)}garrafas()}
$('b1').onclick=()=>{if(E.modo&&!E.fim&&$('b1').textContent==='Continuar')continuar();else iniciar('ent')};$('b2').onclick=()=>iniciar('livre');
function marcar(k){escolha=k;for(const b of document.querySelectorAll('.vei'))b.setAttribute('aria-pressed',b.dataset.v===k);try{localStorage.garibaVei=k}catch(e){}}
for(const b of document.querySelectorAll('.vei'))b.onclick=()=>marcar(b.dataset.v);marcar(escolha);
// ao voltar da pausa com outro veículo escolhido, os dois trocam de lugar
function continuar(){$('menu').hidden=true;rodando=true;if(ativo.tipo===escolha)return;if(!J.moto){marcar(ativo.tipo);dica('Suba no seu veículo antes de trocar.');return}const a=ativo,b=outro(),A=[J.x,J.z,J.a],B=[b.p1.x,b.p1.z,b.ang()];ativo=b;a.por(...B);b.por(...A);sinc();garrafas();dica(`Agora você está ${escolha==='cg'?'na CG 125':'no Fusca'}.`)}
// ---------- controles ----------
const K={},olho={d:0,p:.24,solto:9,modo:0};
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&rodando)e.preventDefault();if(e.repeat)return;K[e.code]=1;
 if(e.code==='Escape'&&E.modo&&!E.fim){if(rodando)abrir('Pausa','A rua espera por você.','Continuar');else continuar()}
 if(!rodando)return;
 if(e.code==='KeyE'){if(J.moto){if(Math.abs(J.v)<3){J.moto=false;const e=ativo.d.moto?.85:1.35,l=[1,-1].map(k=>C.colidir(J.x+Math.cos(J.a)*k*e,J.z-Math.sin(J.a)*k*e,.35)).find(q=>!q.hit)||C.colidir(J.x-Math.sin(J.a)*2.6,J.z-Math.cos(J.a)*2.6,.35);J.x=J.px=l.x;J.z=J.pz=l.z;J.y=J.py=C.altura(J.x,J.z);J.v=0;garrafas()}else dica('Pare antes de descer.')}
  else{const c=Object.values(Vei).map(v=>[Math.hypot(J.x-v.p1.x,J.z-v.p1.z),v]).sort((a,b)=>a[0]-b[0])[0];if(c[0]<3.2){ativo=c[1];escolha=ativo.tipo;marcar(escolha);J.moto=true;sinc();garrafas()}else dica('Chegue mais perto da CG ou do Fusca (estão no mapa).')}}
 if(e.code==='KeyN'){noite=!noite;ambiente();try{localStorage.garibaNoite=noite?'1':'0'}catch(e){}}if(e.code==='KeyG'){manual=true;graficos(!simples);try{localStorage.garibaGraf=simples?'leve':'completo'}catch(e){}dica(simples?'Gráficos leves':'Gráficos completos',2)}if(e.code==='KeyC')olho.modo=(olho.modo+1)%3;if(e.code==='KeyM'){mudo=!mudo;dica(mudo?'Som desligado':'Som ligado',1.5)}
 if(e.code==='KeyR'){voltar();dica('De volta à rua.',1.5)}});
addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});
let arr=false;$('c').addEventListener('pointerdown',e=>{arr=true;$('c').setPointerCapture(e.pointerId)});addEventListener('pointerup',()=>arr=false);$('c').addEventListener('pointermove',e=>{if(!arr)return;olho.d-=e.movementX*.005;olho.p=Math.max(-.25,Math.min(1.1,olho.p+e.movementY*.004));olho.solto=0});
// ---------- mapa ----------
const mg=$('mapa').getContext('2d'),mRuas=new Path2D(),mBua=new Path2D(),mCasas=new Path2D();for(const r of window.MAPA.ruas)r.p.forEach((p,i)=>i?mRuas.lineTo(...p):mRuas.moveTo(...p));for(let s=C.sMin;s<C.sMax;s+=5)mBua.lineTo(...C.pos(s));for(const q of C.sol)if(q.r>4){q.P.forEach((p,i)=>i?mCasas.lineTo(...p):mCasas.moveTo(...p));mCasas.closePath()}
let zoom=2.1;function mini(){zoom+=((J.moto?2.05-Math.abs(J.v)*.035:2.3)-zoom)*.1;const g=mg,e=zoom;g.setTransform(1,0,0,1,0,0);g.fillStyle='#cfd0ae';g.fillRect(0,0,380,380);g.translate(190,190);g.scale(e,e);g.translate(-J.x,-J.z);
 g.lineCap=g.lineJoin='round';g.strokeStyle='#f7f3e6';g.lineWidth=8;g.stroke(mRuas);g.lineWidth=9;g.strokeStyle='#fff';g.stroke(mBua);g.fillStyle='#b98a6c';g.fill(mCasas);
 g.strokeStyle='#e8601c';g.lineWidth=3;g.setLineDash([.1,5]);g.beginPath();g.arc(C.LIM.x,C.LIM.z,C.LIM.r,0,7);g.stroke();g.setLineDash([]);
const pt=(x,z,c,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,z,r,0,7);g.fill()};for(const p of placas)if(!p.ok)pt(p.g.position.x,p.g.position.z,'#c99516',2);for(const v of Object.values(Vei))if(!J.moto||v!==ativo){pt(v.p1.x,v.p1.z,'#222',3.4);pt(v.p1.x,v.p1.z,v.tipo==='cg'?'#d63a20':'#f0bc18',2.6)}
 if(E.alvo){let dx=E.alvo.x-J.x,dz=E.alvo.z-J.z;const m=Math.max(Math.abs(dx),Math.abs(dz)),q=172/e,k=m>q?q/m:1;pt(J.x+dx*k,J.z+dz*k,'#fff',6);pt(J.x+dx*k,J.z+dz*k,'#d94f1e',4.5)}
 g.translate(J.x,J.z);g.rotate(-J.a);g.fillStyle='#17479e';g.beginPath();g.moveTo(0,7);g.lineTo(-4.4,-5);g.lineTo(0,-2.4);g.lineTo(4.4,-5);g.fill()}
// ---------- laço ----------
const cp=new V(),cl=new V();let tt=0,quad=0,ini=true;
const interp=(t,s)=>{for(let i=1;i<t.length;i++)if(s<=t[i][0]){const k=Math.max(0,(s-t[i-1][0])/(t[i][0]-t[i-1][0]));return t[i-1][1]+k*(t[i][1]-t[i-1][1])}return t[t.length-1][1]};
const ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
const F1=60/1000;
function passo(dt){tt+=dt;
 const fr=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0),vi=(K.KeyA||K.ArrowLeft?1:0)-(K.KeyD||K.ArrowRight?1:0);E.imune-=dt;const l=C.LIM;
 for(const v of Object.values(Vei)){const m=J.moto&&v===ativo;v.solta=!m;v.comando(m?fr:0,m?vi:0,m&&!!K.Space,!m)}
 J.px=J.x;J.py=J.y;J.pz=J.z;
 if(!J.moto){const al=(K.ShiftLeft||K.ShiftRight?5.6:2.6)*(fr<0?-.6:fr);J.v+=(al-J.v)*Math.min(1,dt*9);J.a+=vi*dt*2.7;J.x+=Math.sin(J.a)*J.v*dt;J.z+=Math.cos(J.a)*J.v*dt;
  // não atravessa carros
  for(const c of[...auto,Vei.cg,Vei.fusca]){const dx=J.x-c.p1.x,dz=J.z-c.p1.z;if(dx*dx+dz*dz>9)continue;const q=c.q1,w=Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y)),s=Math.sin(w),k=Math.cos(w),fz=dx*s+dz*k,fx=dx*k-dz*s,L=c.tipo==='cg'?1.15:2.35,W=c.tipo==='cg'?.5:1.18;if(Math.abs(fz)<L&&Math.abs(fx)<W){const sx=W-Math.abs(fx),sz=L-Math.abs(fz);let ux=0,uz=0;sx<sz?ux=Math.sign(fx||1)*sx:uz=Math.sign(fz||1)*sz;J.x+=ux*k+uz*s;J.z+=-ux*s+uz*k}}
  const c=C.colidir(J.x,J.z,.33);if(c.hit){J.x=c.x;J.z=c.z}
  const r=Math.hypot(J.x-l.x,J.z-l.z);if(r>l.r-.5){J.x=l.x+(J.x-l.x)/r*(l.r-.5);J.z=l.z+(J.z-l.z)/r*(l.r-.5)}
  const y=C.altura(J.x,J.z);if(K.Space&&J.y<=y+.02)J.vy=4.4;J.vy-=12*dt;J.y+=J.vy*dt;if(J.y<=y){J.y=y;J.vy=0}F.mover(F.pe,J.x,J.y+.82,J.z)}
 else F.mover(F.pe,0,-60,0);
 if(Math.hypot(J.x-l.x,J.z-l.z)>l.r-7&&tdica<.5)dica('Fim do mapa. Volte para dentro dos cones.',2);
 // carros do trânsito: seguem a rua; se você encosta, viram corpos soltos e depois retomam o caminho
 const P=C.proj(J.x,J.z),aS=Math.sin(J.a),aC=Math.cos(J.a),av=J.moto?ativo.rb.linvel():null,cj=J.moto?(ativo.d.moto?[[0,.95],[0,-.9],[.3,0],[-.3,0]]:[[.75,1.85],[-.75,1.85],[.75,-1.85],[-.75,-1.85],[0,1.9],[0,-1.9],[.78,0],[-.78,0]]):[];
 for(const k of carros){const b=k.c;
  if(k.livre>0){k.livre-=dt;k.s=C.proj(b.p1.x,b.p1.z).s;if(k.livre<=0){if(J.moto&&Math.hypot(J.x-b.p1.x,J.z-b.p1.z)<5)k.livre=1;else{F.fixo(b,true);k.mix=1;k.v=0;k.m0=b.p1.clone();k.mq=b.q1.clone()}}continue}
  const o=faixaS(k.s);let d=99;const js=P.s-k.s;if(P.d<9&&js>0&&js<16&&Math.abs(P.o-o)<1.9)d=js;for(const m of carros)if(m!==k){const e=m.s-k.s;if(e>0&&e<d)d=e}for(const p of peds){const e=p.s-k.s;if(e>0&&e<9&&Math.abs(p.o-o)<1.7&&e<d)d=e}
  const vv=d<5.2?0:d<14?k.vm*(d-5.2)/9:k.vm;k.v+=(vv-k.v)*Math.min(1,dt*(vv<k.v?6:1.2));if(k.mix>0){k.mix-=dt/1.6;k.v=0}k.s+=k.v*dt;let pulo=false;if(k.s>C.sMax-4&&(P.d>60||Math.abs(P.s+60)>50)){k.s=-60;pulo=true}
  const a=C.at(k.s),p=C.lado(k.s,faixaS(k.s)),w=Math.atan2(a.dx,a.dz),y=C.alt(k.s)+.62;qE.setFromEuler(eE.set(Math.atan((C.alt(k.s-2)-C.alt(k.s+2))/4),w,0,'YXZ'));
  if(pulo||!k.x){F.recolocar(b,p[0],y,p[1],w);k.x=1;continue}
  if(k.mix>0){const m=1-k.mix,u=m*m*(3-2*m);qR.slerpQuaternions(k.mq,qE,u);F.mover(b.rb,k.m0.x+(p[0]-k.m0.x)*u,k.m0.y+(y-k.m0.y)*u,k.m0.z+(p[1]-k.m0.z)*u,qR)}else F.mover(b.rb,p[0],y,p[1],qE);
  if(av){const s=Math.sin(w),c=Math.cos(w),rx=av.x-a.dx*k.v,rz=av.z-a.dz*k.v;for(const[cx,cz]of cj){const X=J.x+cx*aC+cz*aS+rx*F1-p[0],Z=J.z-cx*aS+cz*aC+rz*F1-p[1];if(Math.abs(X*s+Z*c)<2.2&&Math.abs(X*c-Z*s)<1.02){F.fixo(b,false);b.rb.setLinvel({x:a.dx*k.v,y:0,z:a.dz*k.v},true);k.livre=4.5;k.mix=0;break}}}}
 F.passo(J.moto?ativo:null);
 if(J.moto){sinc();if(ativo.pancada>1.6){nota([90,60],.05,'square',Math.min(.12,ativo.pancada*.02));if(ativo.pancada>2.6)quebrar(ativo.pancada>6?2:1,'Bateu!');tremor=Math.min(.35,ativo.pancada*.05)}
  if(J.y<C.altura(J.x,J.z)-5)voltar()}
 // pedestres
 const am=J.moto&&ativo.d.moto?[.55,1.2]:[1.1,2.15];
 for(const p of peds){p.susto-=dt;const q=C.lado(p.s,p.o),dx=J.x-q[0],dz=J.z-q[1];if(J.moto&&Math.abs(dx*aS+dz*aC)<am[1]&&Math.abs(dx*aC-dz*aS)<am[0]){const L=C.proj(J.x,J.z);p.o+=Math.sign(p.o-L.o||1)*5*dt;if(Math.abs(J.v)>3&&p.susto<0){p.susto=3;quebrar(1,['Bah, te liga, tchê!','Ô, calçada é pra gente!','Mamma mia, que susto!'][p.f*7%3|0]);ativo.frear(.35)}}
  const ob=C.colidir(q[0],q[1],.3);if(ob.hit){const r=C.proj(ob.x,ob.z);p.o=Math.sign(p.o)*Math.max(4.6,Math.min(7.9,Math.abs(r.o)))}
  const v=p.susto>0?3.4:p.v;p.s+=p.d*v*dt;if(p.s>380||p.s<-20)p.d*=-1;p.f+=v*dt*3.4;const n=C.lado(p.s,p.o),a=C.at(p.s);p.g.position.set(n[0],C.alt(p.s)+(C.canto2(p.s,p.o)?C.CALC:0),n[1]);p.g.rotation.y=Math.atan2(a.dx*p.d,a.dz*p.d);p.g.visible=(n[0]-J.x)**2+(n[1]-J.z)**2<4900;if(p.g.visible)andar(p.g,p.f*.62,p.susto>0?.85:.46)}
 // objetivo
 if(E.modo==='ent'&&E.alvo){if(E.fase)E.t-=dt;if(Math.hypot(J.x-E.alvo.x,J.z-E.alvo.z)<3.4&&Math.abs(J.v)<5)chegou()}
 for(const p of placas)if(!p.ok){p.g.rotation.y+=dt*2;if(Math.hypot(J.x-p.g.position.x,J.z-p.g.position.z)<1.9){p.ok=true;p.g.visible=false;ficha(p.p[2],p.p[3]);nota([784,1175]);const n=placas.filter(q=>q.ok).length;$('plq').textContent=`Placas ${n}/${placas.length}`;if(E.modo==='ent'){E.pts+=30;$('pts').textContent=E.pts}if(n===placas.length)dica('Você achou todas as placas da Buarque!',6)}}
 if((tdica-=dt)<0)$('dica').style.opacity=0;if((tficha-=dt)<0)$('ficha').style.opacity=0;
 if(gan)gan.gain.value=J.moto&&!mudo?.018+Math.abs(J.v)*.0016:0;if(mot)mot.frequency.value=ativo.d.moto?52+Math.abs(J.v)*9:34+Math.abs(J.v)*5.5;
}
const recorte=(tudo)=>{const l=simples?210:330;for(const o of C.lotes)o.me.visible=tudo||Math.hypot(o.x-cam.position.x,o.z-cam.position.z)-o.r<(o.perto?90:l)};
let tremor=0,nl=0;
function desenhar(dt,k=1){if(nl++%20===0)for(const c of auto)c.obj.children[0].userData.longe(Math.hypot(c.p1.x-cam.position.x,c.p1.z-cam.position.z)*(simples?1.6:1));if(nl%20===10)recorte();F.desenhar(k);for(const v of Object.values(Vei))v.desenhar(dt);
 if(J.moto){const p=ativo.obj.position;D.x=p.x;D.z=p.z;D.y=p.y-ativo.d.alt;const f=new V(0,0,1).applyQuaternion(ativo.obj.quaternion);D.a=Math.atan2(f.x,f.z)}else{D.x=J.px+(J.x-J.px)*k;D.y=J.py+(J.y-J.py)*k;D.z=J.pz+(J.z-J.pz)*k;D.a=J.a}
 heroi.visible=!J.moto&&olho.modo!==2;montado.visible=J.moto&&ativo.d.moto&&olho.modo!==2;if(!J.moto){heroi.position.set(D.x,D.y,D.z);heroi.rotation.set(0,D.a,0);J.f+=J.v*dt*(Math.abs(J.v)>3.4?1.75:2.15);andar(heroi,J.f,Math.min(.95,Math.abs(J.v)*.18))}
 farol.position.set(D.x+Math.sin(D.a)*1.9,D.y+.9,D.z+Math.cos(D.a)*1.9);farol.target.position.set(D.x+Math.sin(D.a)*12,D.y-1.1,D.z+Math.cos(D.a)*12);
 olho.solto+=dt;if(olho.solto>2.2&&Math.abs(J.v)>1){olho.d-=ang(olho.d)*Math.min(1,dt*2.4);olho.p+=(.24-olho.p)*Math.min(1,dt*2)}
 const carro=J.moto&&!ativo.d.moto,w=D.a+olho.d,Dc=[J.moto?(carro?6.2:4.2):4,9.5,0][olho.modo],alvoY=D.y+(carro?1.5:1.45);const fv=62+(J.moto?Math.min(12,Math.abs(J.v)*.42):0);if(Math.abs(cam.fov-fv)>.1){cam.fov+=(fv-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix()}
 if(olho.modo===2){const h=carro?1.24:1.68,z=J.moto?(carro?.75:.12):.15;cam.position.set(D.x+Math.sin(D.a)*z,D.y+h,D.z+Math.cos(D.a)*z);cl.set(D.x+Math.sin(w)*9,D.y+h-(olho.p-.24)*9,D.z+Math.cos(w)*9);cam.lookAt(cl)}
 else{const f=Math.cos(olho.p);let d=Dc;for(let t=1;t<=Dc;t+=.4)if(C.tapado(D.x-Math.sin(w)*t*f,D.z-Math.cos(w)*t*f)){d=Math.max(1.2,t-.5);break}
  cp.set(D.x-Math.sin(w)*d*f,Math.max(D.y+.5,alvoY+Math.sin(olho.p)*d),D.z-Math.cos(w)*d*f);if(ini||cam.position.distanceTo(cp)>25)cam.position.copy(cp);else cam.position.lerp(cp,Math.min(1,dt*9));ini=false;cl.set(D.x+Math.sin(w)*1.5,alvoY-(J.moto?.25:0),D.z+Math.cos(w)*1.5);cam.lookAt(cl)}
 if(tremor>.005){cam.position.y+=(Math.random()-.5)*tremor;cam.rotation.z+=(Math.random()-.5)*tremor*.12;tremor*=Math.exp(-dt*7)}
 seta.visible=!!E.alvo&&rodando;if(E.alvo){seta.position.set(D.x,D.y+2.6,D.z);seta.lookAt(E.alvo.x,D.y+2.6,E.alvo.z);mira.rotation.y=tt}
 luzEm(D.x,D.y,D.z);
 if((quad++)%4===0&&rodando){mini();const ru=C.ruaPerto(J.x,J.z);$('rua').textContent=ru.nome.replace(/^Rua /,'R. ').replace(/^Avenida /,'Av. ').replace(/^Travessa /,'Tv. ');$('num').hidden=ru.i>=0;if(ru.i<0)$('num').textContent=Math.round(interp(window.NUMEROS,C.proj(J.x,J.z).s));$('kmh').textContent=Math.round(Math.abs(J.v)*3.6);
  if(E.modo==='ent'&&E.alvo){const d=Math.round(Math.hypot(J.x-E.alvo.x,J.z-E.alvo.z));$('tempo').textContent=E.fase?(E.t>0?`${Math.ceil(E.t)} s`:'Atrasado'):`${d} m`;$('tempo').className=E.fase&&E.t<6?'curto':'';$('garr').textContent=E.fase?`${E.g} garrafas · ${d} m`:''}}}
function luzEm(x,y,z){sol.target.position.set(x,y,z);sol.position.set(x,y,z).addScaledVector(dirSol,130);ceu.position.copy(cam.position)}
TX.instalar(cena);
// envia texturas e programas à placa de vídeo já na carga, para não engasgar ao virar a esquina
{const ts=new Set();cena.traverse(o=>{if(o.material)for(const k of['map','normalMap','roughnessMap','emissiveMap'])if(o.material[k])ts.add(o.material[k])});ts.forEach(t=>rend.initTexture(t))}
nascer(24);estacionar(outro(),33,2.9);garrafas();ambiente();desenhar(.016);ini=true;{const v=[];cena.traverse(o=>{if(o.isMesh&&o.frustumCulled){v.push(o);o.frustumCulled=false}});rend.shadowMap.needsUpdate=true;render();v.forEach(o=>o.frustumCulled=true)}
// qualidade automática: baixa a resolução e a frequência das sombras se o PC não acompanhar
let nq=0,tq=0,leve=false,manual=false,lentos=0,relevos=null;
// modo leve: sem relevo, reflexos e sombras projetadas (as manchas de sombra sob os veículos continuam)
function graficos(v){simples=v;if(!relevos){relevos=new Map();cena.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)relevos.set(o.material,o.material.normalMap)})}
 relevos.forEach((n,m)=>{m.normalMap=v?null:n;if(v)m.defines.LEVE='';else delete m.defines.LEVE;m.needsUpdate=true});sol.castShadow=!v;cam.far=v?620:1500;cam.updateProjectionMatrix();ceu.scale.setScalar(v?.45:1);ambiente();qual=v?Math.min(devicePixelRatio,.68):Math.min(devicePixelRatio,1);leve=false;lentos=0;tam()}
try{const s=localStorage.garibaGraf;if(s){manual=true;if(s==='leve')graficos(true)}}catch(e){}
function medir(ms){if(ms>250)return;nq++;tq+=ms;if(nq<50)return;const m=tq/nq;nq=tq=0;if(m>24){if(leve&&!simples&&qual>.75){qual=Math.max(.75,qual*.88);tam()}else if(leve&&m>30&&rodando&&!manual&&!simples&&++lentos>=3){graficos(true);try{localStorage.garibaGraf='leve'}catch(e){}dica('Gráficos leves ligados para o jogo fluir. G volta ao visual completo.',5)}leve=true}else lentos=0}
let ult=performance.now(),cont=0,acum=0;function quadro(n){medir(n-ult);if(cont++%(leve?4:2)===0)rend.shadowMap.needsUpdate=true;const dt=Math.min(.05,(n-ult)/1000),ultR=ult;ult=n;C.anim.forEach(f=>f(n/1000));
 if(rodando){acum=Math.min(acum+(n-ultR)/1000,.1);let i=0;while(acum>=F.PASSO&&i++<6){passo(F.PASSO);acum-=F.PASSO}desenhar(dt,Math.min(1,acum/F.PASSO))}else if(!E.modo){const s=150+Math.sin(n/26000)*110,a=C.lado(s,-1.5),b=C.lado(s+22,2);cam.position.set(a[0],C.alt(s)+3.6,a[1]);cam.lookAt(b[0],C.alt(s+22)+3.4,b[1]);mira.visible=seta.visible=false;luzEm(b[0],C.alt(s),b[1])}
 render();requestAnimationFrame(quadro)}requestAnimationFrame(quadro);
$('b1').disabled=$('b2').disabled=false;$('b1').textContent='Fazer entregas';
window.__jogo={graficos,render,TX,brilho,get simples(){return simples},get qual(){return qual},F,Vei,D,VM,ambiente,noite:v=>{noite=v;ambiente()},get ativo(){return ativo},marcar,continuar,voltar,peds,parados,J,E,C,K,cam,cena,rend,olho,passo,desenhar,iniciar,carros,pausa:v=>rodando=!v,ver(s,o,ds,d2,h=2.2,dh=1){rodando=false;E.modo=E.modo||'x';const a=C.lado(s,o),b=C.lado(ds,d2);cam.position.set(a[0],C.alt(s)+h,a[1]);cam.lookAt(b[0],C.alt(ds)+h+dh,b[1]);luzEm(b[0],C.alt(ds),b[1]);$('menu').hidden=true}};
})();
