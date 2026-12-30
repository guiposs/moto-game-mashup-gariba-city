// Teste isolado: um carro com física do Rapier na Buarque. Não é usado pelo jogo (index.html).
(async()=>{
const $=i=>document.getElementById(i);
let T,merge,R;
try{T=await import('three');merge=(await import('three/addons/utils/BufferGeometryUtils.js')).mergeGeometries;R=(await import('rapier')).default;await R.init()}
catch(e){console.error(e);$('carga').textContent='Não consegui carregar as bibliotecas. O teste precisa de internet; confira a conexão e recarregue.';return}
const V=T.Vector3;
// ---------- cena ----------
const cena=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.1,1500),rend=new T.WebGLRenderer({canvas:$('c'),antialias:true});
rend.shadowMap.enabled=true;rend.shadowMap.type=T.PCFShadowMap;rend.shadowMap.autoUpdate=false;rend.toneMapping=T.ACESFilmicToneMapping;
let qual=Math.min(devicePixelRatio,1);
const tam=()=>{rend.setPixelRatio(qual);rend.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',tam);tam();
const C=window.criarCidade(T,merge,cena);
cena.background=new T.Color('#a9c6d8');cena.fog=new T.Fog('#c3d3da',130,560);
const sol=new T.DirectionalLight('#fff0d6',3.1),dirSol=new V(-.55,.72,.42).normalize();cena.add(new T.HemisphereLight('#dfeaf2','#a39478',2.1),sol,sol.target);
sol.castShadow=true;sol.shadow.mapSize.set(1024,1024);{const c=sol.shadow.camera;c.left=c.bottom=-32;c.right=c.top=32;c.near=1;c.far=260}sol.shadow.bias=-.0006;sol.shadow.normalBias=.06;
// ---------- mundo físico ----------
const PASSO=1/60,mundo=new R.World({x:0,y:-9.81,z:0});mundo.timestep=PASSO;
const S1=-60,S2=C.sMax-2;
// chão: malha que acompanha a rua, com as calçadas mais altas e guia rampada
{const O=[-60,-20,-8,-4.35,-4.1,0,4.1,4.35,8,20,60],v=[],id=[];let n=0;
 for(let s=S1;s<=S2;s+=2,n++)for(const o of O){const p=C.lado(s,o);v.push(p[0],C.alt(s)+(Math.abs(o)>4.2&&C.canto2(s,o)?C.CALC:0),p[1])}
 const w=O.length;for(let i=0;i<n-1;i++)for(let j=0;j<w-1;j++){const a=i*w+j;id.push(a,a+1,a+w,a+1,a+w+1,a+w)}
 mundo.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(id),R.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(.9))}
// prédios, muros, postes e carros estacionados: prismas fixos
for(const q of C.sol){const y=C.altura(q.cx,q.cz),v=[];for(const p of q.P)v.push(p[0],y-3,p[1],p[0],y+(q.r<3.2?1.6:14),p[1]);const d=R.ColliderDesc.convexHull(new Float32Array(v));if(d)mundo.createCollider(d.setFriction(.25).setRestitution(.1))}
// paredes invisíveis nas pontas do trecho
for(const s of[S1+4,S2-4]){const a=C.at(s);mundo.createCollider(R.ColliderDesc.cuboid(60,15,.5).setTranslation(a.x,C.alt(s),a.z).setRotation({x:0,y:Math.sin(Math.atan2(a.dx,a.dz)/2),z:0,w:Math.cos(Math.atan2(a.dx,a.dz)/2)}))}
// ---------- corpos dinâmicos (guardam a pose anterior para desenhar suave) ----------
const corpos=[];
function ligar(rb,obj,ini){const p=rb.translation(),q=rb.rotation(),c={rb,obj,ini,p0:new V(p.x,p.y,p.z),p1:new V(p.x,p.y,p.z),q0:new T.Quaternion(q.x,q.y,q.z,q.w),q1:new T.Quaternion(q.x,q.y,q.z,q.w)};cena.add(obj);corpos.push(c);return c}
function pose(s,o,h=0,giro=0){const a=C.at(s),p=C.lado(s,o),w=Math.atan2(a.dx,a.dz)+giro;return{p:{x:p[0],y:C.altura(...p)+h,z:p[1]},q:{x:0,y:Math.sin(w/2),z:0,w:Math.cos(w/2)}}}
const corpo=(k,extra=d=>d)=>mundo.createRigidBody(extra(R.RigidBodyDesc.dynamic().setTranslation(k.p.x,k.p.y,k.p.z).setRotation(k.q)));
function recolocar(c,k){c.rb.setTranslation(k.p,true);c.rb.setRotation(k.q,true);c.rb.setLinvel({x:0,y:0,z:0},true);c.rb.setAngvel({x:0,y:0,z:0},true);c.p0.copy(k.p);c.p1.copy(k.p);c.q0.copy(k.q);c.q1.copy(k.q)}
const ALT=.62; // altura da origem do carro em relação ao chão
function visualCarro(cor,alto,semRodas){const f=C.carro(cor,alto),g=new T.Group();f.position.y=-ALT;if(semRodas)f.remove(f.children[2]);g.add(f);return g}
function corpoCarro(k,massa){const rb=corpo(k,d=>d.setAdditionalMassProperties(massa,{x:0,y:-.22,z:.05},{x:massa*1.35,y:massa*1.5,z:massa*.5},{x:0,y:0,z:0,w:1}).setLinearDamping(.05).setAngularDamping(.35));return rb}
const casco=(rb,y,hy)=>{mundo.createCollider(R.ColliderDesc.cuboid(.86,hy,2.03).setTranslation(0,y-ALT,0).setDensity(0).setFriction(.35).setRestitution(.15),rb);mundo.createCollider(R.ColliderDesc.cuboid(.66,.25,.8).setTranslation(0,1.2-ALT,-.62).setDensity(0).setFriction(.35),rb)};
// carro do jogador
const kIni=pose(26,1.1,ALT+.1),rbCarro=corpoCarro(kIni,1000);rbCarro.enableCcd(true);casco(rbCarro,.68,.3);rbCarro.setCanSleep&&rbCarro.setCanSleep(false);
const carro=ligar(rbCarro,visualCarro('#b8322a',false,true),kIni);
const vc=mundo.createVehicleController(rbCarro);vc.indexUpAxis=1;vc.setIndexForwardAxis=2;
const RAIO=.33,REP=.3,rodas=[];
{const pneu=new T.CylinderGeometry(RAIO,RAIO,.22,18).rotateZ(Math.PI/2),calota=new T.BoxGeometry(.235,.36,.09);
 for(const[x,z]of[[-.78,1.28],[.78,1.28],[-.78,-1.25],[.78,-1.25]]){const i=rodas.length,y=RAIO+REP-.06-ALT;vc.addWheel({x,y,z},{x:0,y:-1,z:0},{x:-1,y:0,z:0},REP,RAIO);
  vc.setWheelSuspensionStiffness(i,32);vc.setWheelSuspensionCompression(i,3.2);vc.setWheelSuspensionRelaxation(i,4.6);vc.setWheelMaxSuspensionTravel(i,.22);vc.setWheelMaxSuspensionForce(i,14000);
  const g=new T.Group(),e=new T.Group(),m=new T.Mesh(pneu,C.cor('#181818'));m.castShadow=true;e.add(m,new T.Mesh(calota,C.cor('#cfcfcf')),new T.Mesh(calota.clone().rotateX(Math.PI/2),C.cor('#cfcfcf')));g.add(e);carro.obj.add(g);rodas.push({g,e,x,y,z,giro:0})}}
const MODOS={firme:{nome:'Carro firme',motor:5200,frente:2.6,tras:2.5,mao:1.1,vmax:27},solto:{nome:'Carro solto (derrapa)',motor:6800,frente:2.2,tras:1.45,mao:.6,vmax:31}};
let M=MODOS.firme;
// coisas para bater: carros sem motorista, cones e caixas
[[66,2.4,'#e0b01f',.25],[140,1.6,'#3c4a63',0],[262,-2,'#efefef',.4]].forEach(([s,o,c,g])=>{const k=pose(s,o,ALT+.05,g),rb=corpoCarro(k,950);casco(rb,.52,.46);ligar(rb,visualCarro(c,false),k)});
const gCone=merge([new T.ConeGeometry(.17,.62,12).translate(0,.04,0),new T.BoxGeometry(.42,.05,.42).translate(0,-.28,0)].map(g=>g.toNonIndexed()));
for(let i=0;i<8;i++){const k=pose(40+i*5,i%2?.9:-1.3,.32),rb=corpo(k);mundo.createCollider(R.ColliderDesc.cone(.3,.2).setMass(3).setFriction(.7),rb);const m=new T.Mesh(gCone,C.cor('#e2621b'));m.castShadow=true;ligar(rb,m,k)}
const gCaixa=new T.BoxGeometry(.6,.6,.6),mCaixa=C.cor('#b07a45');
function caixa(k){const rb=corpo(k);mundo.createCollider(R.ColliderDesc.cuboid(.3,.3,.3).setMass(14).setFriction(.6).setRestitution(.1),rb);const m=new T.Mesh(gCaixa,mCaixa);m.castShadow=true;return ligar(rb,m,k)}
for(let l=0;l<3;l++)for(let i=0;i<4-l;i++)caixa(pose(98,-1+(i+l/2)*.64,.31+l*.61));
const soltas=[];
function soltarCaixas(){const f=new V(0,0,1).applyQuaternion(carro.q1);for(let i=0;i<4;i++){const p={x:carro.p1.x+f.x*9+(i%2)*.7,y:carro.p1.y+2+i*.7,z:carro.p1.z+f.z*9},k={p,q:{x:0,y:0,z:0,w:1}};if(soltas.length<16)soltas.push(caixa(k));else{const c=soltas.shift();recolocar(c,k);soltas.push(c)}}}
function desvirar(){const s=Math.max(S1+12,Math.min(S2-12,C.proj(carro.p1.x,carro.p1.z).s));recolocar(carro,pose(s,1.1,ALT+.15));dir=0}
function recomecar(){for(const c of corpos)if(!soltas.includes(c))recolocar(c,c.ini);dir=0;olho.d=0}
// ---------- controles ----------
const K={},olho={d:0,p:.24,solto:9,perto:0};let dir=0,sombras=true;
addEventListener('keydown',e=>{if(/^(Space|Arrow)/.test(e.code))e.preventDefault();if(e.repeat)return;K[e.code]=1;
 if(e.code==='KeyR')desvirar();if(e.code==='KeyT')recomecar();if(e.code==='KeyB')soltarCaixas();if(e.code==='KeyC')olho.perto=(olho.perto+1)%3;
 if(e.code==='KeyG'){sombras=!sombras;sol.castShadow=sombras}
 if(e.code==='Digit1')M=MODOS.firme;if(e.code==='Digit2')M=MODOS.solto;$('modo').textContent=M.nome});
addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});
let arr=false;$('c').addEventListener('pointerdown',()=>arr=true);addEventListener('pointerup',()=>arr=false);addEventListener('pointermove',e=>{if(!arr)return;olho.d-=e.movementX*.005;olho.p=Math.max(-.05,Math.min(1.1,olho.p+e.movementY*.004));olho.solto=0});
// ---------- passo da física ----------
const frente=new V(),qi=new T.Quaternion(),vel=()=>{const v=rbCarro.linvel();frente.set(0,0,1).applyQuaternion(carro.q1);return v.x*frente.x+v.y*frente.y+v.z*frente.z};
function passo(){
 const ac=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0),vi=(K.KeyA||K.ArrowLeft?1:0)-(K.KeyD||K.ArrowRight?1:0),v=vel(),av=Math.abs(v),mao=!!K.Space;
 const max=.56/(1+av*.075);dir+=Math.max(-2.4*PASSO,Math.min(2.4*PASSO,vi*max-dir));
 let motor=0,freio=0;
 if(ac>0)v<-1?freio=32:motor=M.motor*Math.max(0,1-Math.max(0,v)/M.vmax);
 else if(ac<0)v>1?freio=32:motor=-M.motor*.6*Math.max(0,1-Math.max(0,-v)/8);
 else freio=1.2;
 for(let i=0;i<4;i++){const tras=i>1;vc.setWheelSteering(i,tras?0:dir);vc.setWheelEngineForce(i,mao?0:motor/4);vc.setWheelBrake(i,mao?(tras?26:0):freio);vc.setWheelFrictionSlip(i,tras?(mao?M.mao:M.tras):M.frente);vc.setWheelSideFrictionStiffness(i,tras&&mao?.55:1)}
 vc.updateVehicle(PASSO,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,c=>c.parent()?.handle!==rbCarro.handle);
 mundo.step();
 for(const c of corpos){c.p0.copy(c.p1);c.q0.copy(c.q1);if(c.rb.isSleeping())continue;c.p1.copy(c.rb.translation());c.q1.copy(c.rb.rotation())}
 for(const r of rodas)r.giro+=v*PASSO/RAIO;
 if(carro.p1.y<C.altura(carro.p1.x,carro.p1.z)-4)desvirar();
}
// ---------- desenho ----------
const cp=new V(),cl=new V(),lataria=carro.obj.children[0],vAnt=new V(),ace=new V();let ini=true,rol=0,arf=0;
function desenhar(k,dt){
 for(const c of corpos){c.obj.position.lerpVectors(c.p0,c.p1,k);c.obj.quaternion.slerpQuaternions(c.q0,c.q1,k)}
 rodas.forEach((r,i)=>{const l=vc.wheelSuspensionLength(i)??REP;r.g.position.set(r.x,r.y-l,r.z);r.g.rotation.y=i<2?dir:0;r.e.rotation.x=r.giro});
 // inclinação visual da lataria nas curvas, arrancadas e freadas (a do Rapier é discreta demais)
 if(dt>0){const l=rbCarro.linvel();ace.set(l.x,l.y,l.z).sub(vAnt).divideScalar(dt);vAnt.set(l.x,l.y,l.z);ace.applyQuaternion(qi.copy(carro.q1).invert());const lim=(a,m)=>Math.max(-m,Math.min(m,a)),e=Math.min(1,dt*6);rol+=(lim(ace.x*.011,.09)-rol)*e;arf+=(lim(-ace.z*.007,.05)-arf)*e;lataria.rotation.set(arf,0,rol)}
 const p=carro.obj.position;frente.set(0,0,1).applyQuaternion(carro.obj.quaternion);const v=vel();
 olho.solto+=dt;if(olho.solto>2&&Math.abs(v)>1){olho.d-=olho.d*Math.min(1,dt*2.4);olho.p+=(.24-olho.p)*Math.min(1,dt*2)}
 const w=Math.atan2(frente.x,frente.z)+olho.d,D=[6.6,10.5,4.8][olho.perto],f=Math.cos(olho.p);
 cp.set(p.x-Math.sin(w)*D*f,p.y+1.1+Math.sin(olho.p)*D,p.z-Math.cos(w)*D*f);if(ini||cam.position.distanceTo(cp)>25){cam.position.copy(cp);ini=false}else cam.position.lerp(cp,Math.min(1,dt*7));
 cl.set(p.x+Math.sin(w)*1.6,p.y+.75,p.z+Math.cos(w)*1.6);cam.lookAt(cl);
 const a=62+Math.min(12,Math.abs(v)*.45);if(Math.abs(cam.fov-a)>.1){cam.fov+=(a-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix()}
 sol.target.position.copy(p);sol.position.copy(p).addScaledVector(dirSol,130);$('kmh').textContent=Math.round(Math.abs(v)*3.6)}
// ---------- laço ----------
let ult=performance.now(),acum=0,q=0,n=0,soma=0,fis=0,passos=0,rodando=true;
function quadro(t){requestAnimationFrame(quadro);const ms=t-ult;ult=t;if(!rodando)return;const dt=Math.min(.1,ms/1000);acum+=dt;
 const a=performance.now();let i=0;while(acum>=PASSO&&i++<6){passo();acum-=PASSO;passos++}if(acum>PASSO)acum=0;fis+=performance.now()-a;
 C.anim.forEach(f=>f(t/1000));desenhar(acum/PASSO,dt);if(sombras&&q++%3===0)rend.shadowMap.needsUpdate=true;rend.render(cena,cam);
 if(ms<250){n++;soma+=ms}if(soma>1000){const m=soma/n;$('med').textContent=`${Math.round(1000/m)} quadros/s · física ${(fis/Math.max(1,passos)).toFixed(1)} ms · resolução ${Math.round(qual*100)}%`;if(m>26&&qual>.6){qual=Math.max(.6,qual*.87);tam()}n=soma=fis=passos=0}}
requestAnimationFrame(quadro);$('carga').hidden=true;
window.__teste={K,carro,corpos,rbCarro,vc,C,mundo,passo,desenhar,vel,recomecar,desvirar,soltarCaixas,rend,cena,cam,modo:m=>M=MODOS[m],pausa:v=>rodando=!v,get dir(){return dir}};
})();
