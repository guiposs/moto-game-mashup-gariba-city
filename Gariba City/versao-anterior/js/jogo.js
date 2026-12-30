(async()=>{
const $=i=>document.getElementById(i);
let T,merge;
try{T=await import('three');merge=(await import('three/addons/utils/BufferGeometryUtils.js')).mergeGeometries}
catch(e){$('mtxt').textContent='Não consegui carregar a biblioteca 3D. O jogo precisa de internet para abrir; confira a conexão e recarregue a página.';$('b1').hidden=$('b2').hidden=true;return}
const V=T.Vector3,cena=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.1,1500);
const rend=new T.WebGLRenderer({canvas:$('c'),antialias:true});rend.shadowMap.enabled=true;rend.shadowMap.type=T.PCFSoftShadowMap;rend.toneMapping=T.ACESFilmicToneMapping;
let qual=Math.min(devicePixelRatio,1.5);const tam=()=>{rend.setPixelRatio(qual);rend.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',tam);tam();
const C=window.criarCidade(T,merge,cena);
// ---------- luz, dia e noite ----------
const hemi=new T.HemisphereLight('#dfeaf2','#a39478',2.1),sol=new T.DirectionalLight('#fff0d6',3.1);cena.add(hemi,sol,sol.target);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);const sc=sol.shadow.camera;sc.left=sc.bottom=-48;sc.right=sc.top=48;sc.near=1;sc.far=260;sol.shadow.bias=-.0004;sol.shadow.normalBias=.05;
cena.fog=new T.Fog('#c3d3da',130,560);
const ceu=new T.Mesh(new T.SphereGeometry(1200,24,12),new T.ShaderMaterial({side:1,depthWrite:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()}},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 a,b;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float t=clamp(p.y*1.6,0.,1.);vec3 c=mix(b,a,pow(t,.6));vec2 q=p.xz/(p.y+.18)*1.6;float k=n(q)*.5+n(q*2.1)*.3+n(q*4.3)*.2;c=mix(c,mix(b,vec3(1.),.55*b.b),smoothstep(.52,.8,k)*smoothstep(.02,.25,p.y)*.7);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));cena.add(ceu);
const luzes=[0,1,2,3].map(()=>{const l=new T.PointLight('#ffc987',0,20,1.6);cena.add(l);return l});
let noite=false;const dirSol=new V(-.55,.72,.42).normalize();
function ambiente(){ceu.material.uniforms.a.value.set(noite?'#0b1430':'#3f82bd');ceu.material.uniforms.b.value.set(noite?'#2c3458':'#cfdde2');cena.fog.color.set(noite?'#1c2442':'#c3d3da');hemi.intensity=noite?.55:2.1;hemi.color.set(noite?'#7f95d6':'#dfeaf2');sol.intensity=noite?.45:3.1;sol.color.set(noite?'#a9bcff':'#fff0d6');rend.toneMappingExposure=noite?1.2:1.02;
 for(const m of C.janelasNoite)m.emissiveIntensity=noite?(m.userData.k||1.1):0;for(const m of C.anim.serra)m.material.color.set(m.userData.cor).multiplyScalar(noite?.16:1);farol.intensity=noite?60:0;farol.visible=noite;for(const l of luzes)l.visible=noite}
// ---------- pessoas e lambreta ----------
const bx=(w,h,d,c,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),C.cor(c));m.position.set(x,y,z);m.castShadow=true;return m};
const cy=(r,R,h,c,x,y,z,rz=0,rx=0)=>{const m=new T.Mesh(new T.CylinderGeometry(r,R,h,14),C.cor(c));m.position.set(x,y,z);m.rotation.z=rz;m.rotation.x=rx;m.castShadow=true;return m};
const esf=(r,c,x,y,z)=>{const m=new T.Mesh(new T.SphereGeometry(r,14,10),C.cor(c));m.position.set(x,y,z);m.castShadow=true;return m};
const mV=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
// funde as malhas soltas de um grupo numa só, com cor por vértice (menos chamadas de desenho)
function fundir(g){const l=g.children.filter(m=>m.isMesh&&!m.name);if(!l.length)return;const gs=l.map(m=>{m.updateMatrix();let q=m.geometry.clone();if(q.index)q=q.toNonIndexed();q.applyMatrix4(m.matrix);const n=q.attributes.position.count,c=m.material.color,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);q.setAttribute('color',new T.BufferAttribute(a,3));g.remove(m);return q});const m=new T.Mesh(merge(gs),mV);m.castShadow=true;g.add(m)}
function pessoa(cam,cal,pele,cab,chapeu){const g=new T.Group();const memb=(w,h,c,x,y)=>{const p=new T.Group();p.position.set(x,y,0);const q=new T.Mesh(new T.CapsuleGeometry(w,h,3,8),C.cor(c));q.position.y=-h/2-w*.4;q.castShadow=true;p.add(q);g.add(p);return p};
 const pe=memb(.085,.62,cal,-.11,.86),pd=memb(.085,.62,cal,.11,.86),be=memb(.055,.46,cam,-.27,1.4),bd=memb(.055,.46,cam,.27,1.4);
 for(const p of[pe,pd])p.add(bx(.13,.09,.27,'#2a2220',0,-.8,.05));for(const b of[be,bd])b.add(esf(.06,pele,0,-.58,0));
 const t=new T.Mesh(new T.CapsuleGeometry(.19,.34,4,10),C.cor(cam));t.position.y=1.16;t.scale.z=.72;t.castShadow=true;g.add(t,esf(.145,pele,0,1.63,0));const h=esf(.155,cab,0,1.67,-.025);h.scale.y=.85;g.add(h);
 if(chapeu)g.add(cy(.2,.27,.05,chapeu,0,1.73,0),cy(.13,.16,.14,chapeu,0,1.8,0));for(const q of[pe,pd,be,bd,g])fundir(q);g.userData={pe,pd,be,bd};return g}
const andar=(g,f,a)=>{const s=Math.sin(f)*a,u=g.userData;u.pe.rotation.x=s;u.pd.rotation.x=-s;u.be.rotation.x=-s*.8;u.bd.rotation.x=s*.8};
const lamb=new T.Group(),rodas=[];{const c='#b8322a',k='#f1ead6';for(const z of[-.6,.68]){const r=cy(.24,.24,.12,'#191919',0,.24,z,Math.PI/2);const cc=cy(.13,.13,.13,'#cfcfcf',0,.24,z,Math.PI/2);lamb.add(r,cc);rodas.push(r)}
 const cs=esf(.36,c,0,.52,-.48);cs.scale.set(.75,.8,1.35);const esc=bx(.5,.72,.07,c,0,.68,.42);esc.rotation.x=-.2;const pl=esf(.2,c,0,.4,.68);pl.scale.set(.6,.8,1.2);lamb.add(cs,esc,pl,bx(.36,.07,.75,k,0,.3,.05),bx(.3,.1,.72,'#4a2f20',0,.84,-.38),cy(.03,.03,.68,'#ccc',0,1.05,.44,Math.PI/2),cy(.045,.05,.5,'#ccc',0,.86,.46,0,-.2),esf(.1,'#fff4cf',0,1.05,.56),bx(.52,.36,.4,'#a5713f',0,1.03,-.84),bx(.12,.08,.03,'#d22',0,.62,-.97));
 for(let i=0;i<6;i++){const g=cy(.035,.045,.3,'#1f4d2c',-.16+(i%3)*.16,1.3,-.93+(i>2?.17:0));g.name='g'+i;lamb.add(g)}fundir(lamb)}
cena.add(lamb);const farol=new T.SpotLight('#fff1cf',0,38,.5,.6,1.2);farol.position.set(0,1.05,.6);farol.target.position.set(0,.2,9);lamb.add(farol,farol.target);
const heroi=pessoa('#2f5f7f','#3a3f4a','#e0ad87','#3b2518','#6a5a44');cena.add(heroi);
const J={x:0,z:0,y:0,vy:0,a:0,v:0,moto:true,f:0,inc:0},L={x:0,z:0,a:0};
const nascer=s=>{const a=C.at(s),p=C.lado(s,1);Object.assign(J,{x:p[0],z:p[1],a:Math.atan2(a.dx,a.dz),v:0,vy:0,moto:true});J.y=C.altura(J.x,J.z);olho.d=0};
// ---------- trânsito e pedestres ----------
const faixaS=s=>{const k=Math.max(0,Math.min(1,(s-228)/18));return 1.1-k*2.3};
const carros=[...Array(7)].map((_,i)=>{const g=C.carro(C.CC[(i*3)%8],i%3===1);cena.add(g);return{g,s:-55+i*66,v:6,vm:5.5+(i%4)*.8}});
const roupas=['#7d2e2e','#2f4f6f','#e0d6c0','#55683f','#8a6a9a','#c58a2d','#40444a','#b9c4cc'],peles=['#e9bd98','#d9a47c','#a8714a','#f0c9a8'],cabs=['#2a1b12','#5a3a20','#8f8a84','#c7a060','#151515'];
const peds=[...Array(26)].map((_,i)=>{const g=pessoa(roupas[i%8],['#2e3542','#4b4037','#23252a'][i%3],peles[i%4],cabs[i%5]);const e=.93+((i*7)%10)*.013;g.scale.setScalar(e);cena.add(g);return{g,s:12+i*14.6,o:(i%2?1:-1)*(5.9+((i*13)%10)*.16),d:i%3?1:-1,v:1+((i*5)%7)*.09,f:i,susto:0}});
// ---------- som ----------
let ac,mot,gan,mudo=false;function som(){if(ac)return;ac=new(window.AudioContext||window.webkitAudioContext)();mot=ac.createOscillator();mot.type='sawtooth';const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=420;gan=ac.createGain();gan.gain.value=0;mot.connect(f).connect(gan).connect(ac.destination);mot.start()}
function nota(fs,t=.12,tp='triangle',v=.12){if(!ac||mudo)return;fs.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),q=ac.currentTime+i*t;o.type=tp;o.frequency.value=f;g.gain.setValueAtTime(v,q);g.gain.exponentialRampToValueAtTime(.001,q+t*1.6);o.connect(g).connect(ac.destination);o.start(q);o.stop(q+t*1.7)})}
// ---------- entregas ----------
const LUG={vipo:['VIPO Eletrônicos',11,-1],rosa:['casa rosa, nº 3028',121,1],creme:['sobrado dos dois balcões, nº 3056',154,1],forh:['casa das venezianas verdes, nº 3092',190,1],venez:['sobrado das venezianas vermelhas, nº 3129',235,-1],deconto:['Casa Deconto',256,-1],chuvisco:['Bar do Chuvisco',283,1],koff:['Galeria Koff Nehme',299,-1],foto:['prédio dos azulejos verdes',315,-1],praca:['Praça Loureiro da Silva',333,1],bradesco:['prédio branco, nº 2999',88,-1]};
const ENT=[['vipo','praca','Leve a primeira caixa para a festa na praça.'],['praca','venez','O sobrado das venezianas vermelhas pediu brut.'],['deconto','rosa','Aniversário na casa rosa. É contra o fluxo dos carros!'],['rosa','koff','Brinde de fim de ano na galeria.'],['foto','bradesco','Reunião importante. Chegue com as garrafas inteiras.'],['bradesco','creme','Coquetel de vitrine nova.'],['forh','vipo','O pessoal da VIPO fechou o mês e quer comemorar.'],['vipo','chuvisco','Última do dia: o Chuvisco está sem espumante!']];
const mira=new T.Group();{const c=new T.Mesh(new T.CylinderGeometry(1.5,1.5,14,28,1,true),new T.MeshBasicMaterial({color:'#ffcf4a',transparent:true,opacity:.26,side:2,depthWrite:false,fog:false}));c.position.y=7;const a=new T.Mesh(new T.TorusGeometry(1.5,.07,8,36),new T.MeshBasicMaterial({color:'#ffcf4a'}));a.rotation.x=Math.PI/2;a.position.y=.12;mira.add(c,a)}cena.add(mira);
const seta=new T.Mesh(new T.ConeGeometry(.24,.8,4),new T.MeshBasicMaterial({color:'#ffcf4a',depthTest:false}));seta.geometry.rotateX(Math.PI/2);seta.renderOrder=9;cena.add(seta);
const E={modo:null,i:0,fase:0,t:0,g:6,pts:0,alvo:null,imune:0,fim:false};
const placas=window.PLACAS.map(p=>{const q=C.lado(p[0],p[1]*6.4),g=new T.Group(),m=new T.Mesh(new T.CylinderGeometry(.42,.42,.07,24),new T.MeshStandardMaterial({color:'#e3b341',metalness:.6,roughness:.3,emissive:'#7a5510',emissiveIntensity:.6}));m.rotation.x=Math.PI/2;g.add(m);g.position.set(q[0],C.altura(...q)+1.35,q[1]);cena.add(g);return{g,p,ok:false}});
let tdica=0,tficha=0;const dica=(t,s=3)=>{$('dica').textContent=t;$('dica').style.opacity=1;tdica=s};
const ficha=(h,t)=>{$('ficha').children[0].textContent=h;$('ficha').children[1].textContent=t;$('ficha').style.opacity=1;tficha=9};
function alvo(k){const l=LUG[k],p=C.lado(l[1],l[2]*5.4);E.alvo={x:p[0],z:p[1],s:l[1],nome:l[0]};mira.position.set(p[0],C.altura(...p),p[1])}
function fase(){const m=ENT[E.i];if(!m)return final();E.fase=0;alvo(m[0]);painel()}
function painel(){if(E.modo!=='ent'){$('missao').hidden=true;return}$('missao').hidden=false;const m=ENT[E.i];if(!m)return;$('mt').textContent=E.fase?`Leve até: ${LUG[m[1]][0]}`:`Busque a caixa em: ${LUG[m[0]][0]}`;$('ms').textContent=E.fase?m[2]:`Entrega ${E.i+1} de ${ENT.length}`}
function chegou(){const m=ENT[E.i];if(!E.fase){E.fase=1;E.g=6;alvo(m[1]);E.t=Math.abs(LUG[m[0]][1]-LUG[m[1]][1])/7.5+13;nota([523,659,784]);dica('Caixa a bordo! Cuidado com as batidas.')}
 else{const g=E.g*20+Math.max(0,Math.round(E.t))*5,p=E.t>0?g:Math.round(E.g*10);E.pts+=p;nota([659,784,988,1319]);dica(E.t>0?`Entregue! +${p} pontos (${E.g} garrafas)`:`Chegou atrasado. +${p} pontos`,4);E.i++;fase()}
 garrafas();painel();$('pts').textContent=E.pts}
function garrafas(){for(let i=0;i<6;i++)lamb.getObjectByName('g'+i).visible=E.modo==='ent'&&E.fase===1&&i<E.g}
function quebrar(n,txt){if(E.imune>0)return;E.imune=1.4;nota([1900,1300,2500],.05,'square',.05);if(E.modo==='ent'&&E.fase&&E.g>0){E.g=Math.max(0,E.g-n);garrafas();dica(txt+(n>1?` Lá se foram ${n} garrafas.`:' Quebrou uma garrafa.'))}else dica(txt)}
function final(){E.fim=true;E.alvo=null;mira.visible=false;let r=0;try{r=+localStorage.gariba||0;if(E.pts>r)localStorage.gariba=E.pts}catch(e){}
 abrir('Saúde!',`Você fechou o dia no Chuvisco com ${E.pts} pontos. ${E.pts>r?'É o seu novo recorde!':`Seu recorde é ${r}.`}`,'Jogar de novo')}
// ---------- menus ----------
let rodando=false;function abrir(h,t,b){rodando=false;$('menu').hidden=false;$('menu').querySelector('h1').textContent=h;$('mtxt').textContent=t;$('b1').textContent=b;if(gan)gan.gain.value=0}
function iniciar(m){som();ac.resume();$('menu').hidden=true;$('hud').hidden=false;rodando=true;Object.assign(E,{modo:m,i:0,fase:0,pts:0,fim:false,alvo:null,t:0,imune:0});nascer(m==='ent'?-6:24);for(const p of placas){p.ok=false;p.g.visible=true}$('plq').textContent=`Placas 0/${placas.length}`;$('pts').textContent=0;$('pl').hidden=$('pts').hidden=m!=='ent';mira.visible=m==='ent';if(m==='ent')fase();else{painel();dica('Passeio livre: ache as 10 placas douradas pela rua.',6)}garrafas()}
$('b1').onclick=()=>{if(E.modo&&!E.fim&&$('b1').textContent==='Continuar'){$('menu').hidden=true;rodando=true}else iniciar('ent')};$('b2').onclick=()=>iniciar('livre');
// ---------- controles ----------
const K={},olho={d:0,p:.24,solto:9,modo:0};
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&rodando)e.preventDefault();if(e.repeat)return;K[e.code]=1;
 if(e.code==='Escape'&&E.modo&&!E.fim){if(rodando)abrir('Pausa','A rua espera por você.','Continuar');else{$('menu').hidden=true;rodando=true}}
 if(!rodando)return;
 if(e.code==='KeyE'){if(J.moto){if(Math.abs(J.v)<3){J.moto=false;Object.assign(L,{x:J.x,z:J.z,a:J.a});const l=[1,-1].map(k=>{const x=J.x+Math.cos(J.a)*k,z=J.z-Math.sin(J.a)*k;return C.colidir(x,z,.35)}).find(q=>!q.hit)||{x:J.x,z:J.z};J.x=l.x;J.z=l.z;J.v=0}else dica('Pare a lambreta antes de descer.')}else if(Math.hypot(J.x-L.x,J.z-L.z)<3){J.moto=true;J.x=L.x;J.z=L.z;J.a=L.a;J.v=0}else dica('A lambreta está longe. Chegue mais perto.')}
 if(e.code==='KeyN'){noite=!noite;ambiente()}if(e.code==='KeyC')olho.modo=(olho.modo+1)%3;if(e.code==='KeyM'){mudo=!mudo;dica(mudo?'Som desligado':'Som ligado',1.5)}
 if(e.code==='KeyR'){const s=C.proj(J.x,J.z).s;nascer(Math.max(-20,Math.min(372,s)));dica('De volta à rua.',1.5)}});
addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});
let arr=false;$('c').addEventListener('pointerdown',e=>{arr=true;$('c').setPointerCapture(e.pointerId)});addEventListener('pointerup',()=>arr=false);$('c').addEventListener('pointermove',e=>{if(!arr)return;olho.d-=e.movementX*.005;olho.p=Math.max(-.25,Math.min(1.1,olho.p+e.movementY*.004));olho.solto=0});
// ---------- mapa ----------
const mg=$('mapa').getContext('2d');function mini(){const e=2.1,g=mg;g.setTransform(1,0,0,1,0,0);g.fillStyle='#d9d3bf';g.fillRect(0,0,380,380);g.translate(190,190);g.scale(e,e);g.translate(-J.x,-J.z);
 g.lineCap='round';g.strokeStyle='#f7f3e6';for(const r of window.MAPA.ruas){g.lineWidth=7;g.beginPath();r.p.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}g.lineWidth=9;g.strokeStyle='#fff';g.beginPath();for(let s=C.sMin;s<C.sMax;s+=5)g.lineTo(...C.pos(s));g.stroke();
 g.fillStyle='#b98a6c';for(const q of C.sol){if(q.r<4||Math.hypot(q.cx-J.x,q.cz-J.z)>120)continue;g.beginPath();q.P.forEach(p=>g.lineTo(...p));g.fill()}
 const pt=(x,z,c,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,z,r,0,7);g.fill()};for(const p of placas)if(!p.ok)pt(p.g.position.x,p.g.position.z,'#c99516',2);if(!J.moto)pt(L.x,L.z,'#b8322a',2.6);
 if(E.alvo){let dx=E.alvo.x-J.x,dz=E.alvo.z-J.z;const m=Math.max(Math.abs(dx),Math.abs(dz)),k=m>82?82/m:1;pt(J.x+dx*k,J.z+dz*k,'#fff',6);pt(J.x+dx*k,J.z+dz*k,'#d94f1e',4.5)}
 g.translate(J.x,J.z);g.rotate(-J.a);g.fillStyle='#17479e';g.beginPath();g.moveTo(0,7);g.lineTo(-4.4,-5);g.lineTo(0,-2.4);g.lineTo(4.4,-5);g.fill()}
// ---------- laço ----------
const cp=new V(),cl=new V();let tt=0,quad=0,ini=true;
const interp=(t,s)=>{for(let i=1;i<t.length;i++)if(s<=t[i][0]){const k=Math.max(0,(s-t[i-1][0])/(t[i][0]-t[i-1][0]));return t[i-1][1]+k*(t[i][1]-t[i-1][1])}return t[t.length-1][1]};
const ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
function passo(dt){tt+=dt;
 const fr=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0),vi=(K.KeyA||K.ArrowLeft?1:0)-(K.KeyD||K.ArrowRight?1:0);E.imune-=dt;
 const ax=J.x,az=J.z;
 if(J.moto){const mx=K.ShiftLeft||K.ShiftRight?16.5:12.5;if(K.Space)J.v-=Math.sign(J.v)*Math.min(Math.abs(J.v),20*dt);else if(fr>0)J.v+=(J.v<0?16:7.5)*dt*(J.v<mx?1:0);else if(fr<0)J.v-=(J.v>0?15:5)*dt;else J.v-=J.v*.7*dt;J.v=Math.max(-3.5,J.v);if(J.v>mx)J.v-=9*dt;
  J.a+=vi*dt*Math.min(1,Math.abs(J.v)/3.5)*(2.35-Math.abs(J.v)*.065)*Math.sign(J.v||1);J.inc+=((-vi*Math.min(.42,Math.abs(J.v)*.034))-J.inc)*Math.min(1,dt*7);J.x+=Math.sin(J.a)*J.v*dt;J.z+=Math.cos(J.a)*J.v*dt}
 else{const cam_a=J.a+0,al=(K.ShiftLeft||K.ShiftRight?5.6:2.6)*(fr<0?-.6:fr);J.v+=(al-J.v)*Math.min(1,dt*9);J.a+=vi*dt*2.7;J.x+=Math.sin(J.a)*J.v*dt;J.z+=Math.cos(J.a)*J.v*dt;J.inc=0}
 const c=C.colidir(J.x,J.z,J.moto?.55:.33);if(c.hit){J.x=c.x;J.z=c.z;const q=-(Math.sin(J.a)*c.nx+Math.cos(J.a)*c.nz)*J.v;if(q>0){if(J.moto&&q>4.5)quebrar(1,'Bateu!');J.v*=q>1.5?1-Math.min(.85,q/Math.abs(J.v||1)*.8):.96}}
 const P=C.proj(J.x,J.z);if(P.s<-34||P.s>384||Math.abs(P.o)>62){J.x=ax;J.z=az;J.v*=.2;dica('O mapa acaba aqui. Volte para a Buarque.',2)}
 const y=C.altura(J.x,J.z);if(!J.moto&&K.Space&&J.y<=y+.02)J.vy=4.4;J.vy-=12*dt;J.y+=J.vy*dt;if(J.y<=y||J.moto){J.y+=(y-J.y)*(J.moto?Math.min(1,dt*14):1);J.vy=0}
 // carros
 for(const k of carros){const o=faixaS(k.s);let d=99;const js=P.s-k.s;if(js>0&&js<16&&Math.abs(P.o-o)<1.9)d=js;for(const m of carros)if(m!==k){const e=m.s-k.s;if(e>0&&e<d)d=e}for(const p of peds){const e=p.s-k.s;if(e>0&&e<9&&Math.abs(p.o-o)<1.7&&e<d)d=e}
  const vv=d<5.2?0:d<14?k.vm*(d-5.2)/9:k.vm;k.v+=(vv-k.v)*Math.min(1,dt*(vv<k.v?6:1.2));k.s+=k.v*dt;if(k.s>C.sMax-4&&Math.abs(P.s+60)>50)k.s=-60;
  const a=C.at(k.s),p=C.lado(k.s,faixaS(k.s)),w=Math.atan2(a.dx,a.dz);k.g.position.set(p[0],C.alt(k.s),p[1]);k.g.rotation.set(Math.atan((C.alt(k.s-2)-C.alt(k.s+2))/4),w,0,'YXZ');
  const dx=J.x-p[0],dz=J.z-p[1],fz=dx*Math.sin(w)+dz*Math.cos(w),fx=dx*Math.cos(w)-dz*Math.sin(w);if(Math.abs(fz)<2.5&&Math.abs(fx)<1.35){const sx=1.35-Math.abs(fx),sz=2.5-Math.abs(fz);let ux=0,uz=0;if(sx<sz)ux=Math.sign(fx||1)*sx;else uz=Math.sign(fz)*sz;J.x+=ux*Math.cos(w)+uz*Math.sin(w);J.z+=-ux*Math.sin(w)+uz*Math.cos(w);if(Math.abs(J.v*Math.cos(J.a-w)-k.v)>4){quebrar(2,'Bateu no carro!');nota([330,330],.14,'square',.05)}if(fz>0)k.v*=.3;J.v=Math.min(J.v,fz<0?k.v*.8:J.v*.4)}}
 // pedestres
 for(const p of peds){p.susto-=dt;const q=C.lado(p.s,p.o),dx=J.x-q[0],dz=J.z-q[1],d=Math.hypot(dx,dz);if(d<.95&&J.moto){if(Math.abs(J.v)>3&&p.susto<0){p.susto=3;quebrar(1,['Bah, te liga, tchê!','Ô, calçada é pra gente!','Mamma mia, que susto!'][p.f*7%3|0]);J.v*=.3}}
  const ob=C.colidir(q[0],q[1],.3);if(ob.hit){const r=C.proj(ob.x,ob.z);p.o=Math.sign(p.o)*Math.max(4.6,Math.min(7.9,Math.abs(r.o)))}
  const v=p.susto>0?3.4:p.v;p.s+=p.d*v*dt;if(p.s>380||p.s<-20)p.d*=-1;p.f+=v*dt*3.4;const n=C.lado(p.s,p.o),a=C.at(p.s);p.g.position.set(n[0],C.alt(p.s)+(C.canto2(p.s,p.o)?C.CALC:0),n[1]);p.g.rotation.y=Math.atan2(a.dx*p.d,a.dz*p.d);p.g.visible=(n[0]-J.x)**2+(n[1]-J.z)**2<8100;if(p.g.visible)andar(p.g,p.f,.5)}
 // objetivo
 if(E.modo==='ent'&&E.alvo){if(E.fase)E.t-=dt;if(Math.hypot(J.x-E.alvo.x,J.z-E.alvo.z)<2.6&&Math.abs(J.v)<5)chegou()}
 for(const p of placas)if(!p.ok){p.g.rotation.y+=dt*2;if(Math.hypot(J.x-p.g.position.x,J.z-p.g.position.z)<1.9){p.ok=true;p.g.visible=false;ficha(p.p[2],p.p[3]);nota([784,1175]);const n=placas.filter(q=>q.ok).length;$('plq').textContent=`Placas ${n}/${placas.length}`;if(E.modo==='ent'){E.pts+=30;$('pts').textContent=E.pts}if(n===placas.length)dica('Você achou todas as placas da Buarque!',6)}}
 if((tdica-=dt)<0)$('dica').style.opacity=0;if((tficha-=dt)<0)$('ficha').style.opacity=0;
 if(gan)gan.gain.value=J.moto&&!mudo?.018+Math.abs(J.v)*.0016:0;if(mot)mot.frequency.value=48+Math.abs(J.v)*9;
}
function desenhar(dt){const m=J.moto?J:L;const my=J.moto?J.y:C.altura(L.x,L.z);lamb.position.set(m.x,my,m.z);const a=m.a,h=.7,pf=C.altura(m.x+Math.sin(a)*h,m.z+Math.cos(a)*h),pt=C.altura(m.x-Math.sin(a)*h,m.z-Math.cos(a)*h);lamb.rotation.set(Math.atan((pt-pf)/1.4)*.6,a,J.moto?J.inc:.14,'YXZ');
 heroi.position.set(J.x,J.y,J.z);const u=heroi.userData;if(J.moto){heroi.rotation.set(0,J.a,J.inc,'YXZ');heroi.position.x-=Math.sin(J.a)*.3;heroi.position.z-=Math.cos(J.a)*.3;heroi.position.y+=.06;u.pe.rotation.x=u.pd.rotation.x=-1.05;u.be.rotation.x=u.bd.rotation.x=-1.05}else{heroi.rotation.set(0,J.a,0);J.f+=J.v*dt*2.6;andar(heroi,J.f,Math.min(.8,Math.abs(J.v)*.2))}
 heroi.visible=olho.modo!==2;
 olho.solto+=dt;if(olho.solto>2.2&&Math.abs(J.v)>1){olho.d-=ang(olho.d)*Math.min(1,dt*2.4);olho.p+=(.24-olho.p)*Math.min(1,dt*2)}
 const w=J.a+olho.d,D=[J.moto?5.6:4,9.5,0][olho.modo],alvoY=J.y+1.55;
 if(olho.modo===2){cam.position.set(J.x+Math.sin(J.a)*.15,J.y+1.72,J.z+Math.cos(J.a)*.15);cl.set(J.x+Math.sin(w)*9,J.y+1.72-(olho.p-.24)*9,J.z+Math.cos(w)*9);cam.lookAt(cl)}
 else{const f=Math.cos(olho.p);let d=D;for(let t=1;t<=D;t+=.4){const x=J.x-Math.sin(w)*t*f,z=J.z-Math.cos(w)*t*f;const q=C.sol.some(q=>q.r>4&&Math.hypot(q.cx-x,q.cz-z)<q.r+.3&&dentro(q.P,x,z));if(q){d=Math.max(1.2,t-.5);break}}
  cp.set(J.x-Math.sin(w)*d*f,Math.max(J.y+.5,alvoY+Math.sin(olho.p)*d),J.z-Math.cos(w)*d*f);if(ini||cam.position.distanceTo(cp)>25)cam.position.copy(cp);else cam.position.lerp(cp,Math.min(1,dt*9));ini=false;cl.set(J.x+Math.sin(w)*1.5,alvoY,J.z+Math.cos(w)*1.5);cam.lookAt(cl)}
 seta.visible=!!E.alvo&&rodando;if(E.alvo){seta.position.set(J.x,J.y+2.75,J.z);seta.lookAt(E.alvo.x,J.y+2.75,E.alvo.z);mira.rotation.y=tt}
 luzEm(J.x,J.y,J.z);
 if((quad++)%4===0&&rodando){mini();const s=C.proj(J.x,J.z).s;$('num').textContent=Math.round(interp(window.NUMEROS,s));$('kmh').textContent=Math.round(Math.abs(J.v)*3.6);
  if(E.modo==='ent'&&E.alvo){const d=Math.round(Math.hypot(J.x-E.alvo.x,J.z-E.alvo.z));$('tempo').textContent=E.fase?(E.t>0?`${Math.ceil(E.t)} s`:'Atrasado'):`${d} m`;$('tempo').className=E.fase&&E.t<6?'curto':'';$('garr').textContent=E.fase?`${E.g} garrafas · ${d} m`:''}}}
function dentro(P,x,z){let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r}return r}
function luzEm(x,y,z){sol.target.position.set(x,y,z);sol.position.set(x,y,z).addScaledVector(dirSol,130);ceu.position.copy(cam.position);if(noite){const l=[...C.lamps].sort((a,b)=>(a[0]-x)**2+(a[2]-z)**2-(b[0]-x)**2-(b[2]-z)**2);luzes.forEach((q,i)=>{q.position.set(l[i][0],l[i][1]-.35,l[i][2]);q.intensity=26})}else luzes.forEach(q=>q.intensity=0)}
nascer(24);ambiente();desenhar(.016);ini=true;
// qualidade automática: baixa a resolução e a frequência das sombras se o PC não acompanhar
let nq=0,tq=0,leve=false;function medir(ms){if(ms>250)return;nq++;tq+=ms;if(nq<50)return;const m=tq/nq;nq=tq=0;if(m>24){if(qual>.7){qual=Math.max(.7,qual*.82);tam()}leve=true;rend.shadowMap.autoUpdate=false}}
let ult=performance.now(),cont=0;function quadro(n){medir(n-ult);if(leve&&cont++%3===0)rend.shadowMap.needsUpdate=true;const dt=Math.min(.05,(n-ult)/1000);ult=n;C.anim.forEach(f=>f(n/1000));
 if(rodando){passo(dt);desenhar(dt)}else if(!E.modo){const s=150+Math.sin(n/26000)*110,a=C.lado(s,-1.5),b=C.lado(s+22,2);cam.position.set(a[0],C.alt(s)+3.6,a[1]);cam.lookAt(b[0],C.alt(s+22)+3.4,b[1]);mira.visible=seta.visible=false;luzEm(b[0],C.alt(s),b[1])}
 rend.render(cena,cam);requestAnimationFrame(quadro)}requestAnimationFrame(quadro);
$('b1').disabled=$('b2').disabled=false;$('b1').textContent='Fazer entregas';
window.__jogo={get qual(){return qual},J,E,C,K,cam,cena,rend,olho,passo,desenhar,iniciar,carros,pausa:v=>rodando=!v,ver(s,o,ds,d2,h=2.2,dh=1){rodando=false;E.modo=E.modo||'x';const a=C.lado(s,o),b=C.lado(ds,d2);cam.position.set(a[0],C.alt(s)+h,a[1]);cam.lookAt(b[0],C.alt(ds)+h+dh,b[1]);luzEm(b[0],C.alt(ds),b[1]);$('menu').hidden=true}};
})();
