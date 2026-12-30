// Física do jogo com Rapier: chão, paredes, veículos dirigíveis e objetos soltos. Expõe window.criarFisica(THREE, RAPIER, cidade, cena)
window.criarFisica=function(T,R,C,cena){
const V=T.Vector3,PASSO=1/60,mundo=new R.World({x:0,y:-9.81,z:0});mundo.timestep=PASSO;
mundo.createCollider(R.ColliderDesc.trimesh(new Float32Array(C.chaoFis.p),new Uint32Array(C.chaoFis.id)).setFriction(.9));
for(const q of C.sol){const v=[],h=q.r<3?1.7:14;for(const p of q.P)v.push(p[0],q.y-3,p[1],p[0],q.y+h,p[1]);const d=R.ColliderDesc.convexHull(new Float32Array(v));if(d)mundo.createCollider(d.setFriction(.2).setRestitution(.1))}
const giro=a=>({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)});
// parede invisível logo antes dos cones do limite
{const n=72,r=C.LIM.r-.15,l=Math.PI*r/n+.3;for(let i=0;i<n;i++){const a=i/n*6.28319,x=C.LIM.x+Math.cos(a)*(r+.5),z=C.LIM.z+Math.sin(a)*(r+.5);mundo.createCollider(R.ColliderDesc.cuboid(.5,20,l).setTranslation(x,C.chao(x,z),z).setRotation(giro(-a)).setFriction(.15))}}
const corpos=[];
function ligar(rb,obj){const p=rb.translation(),q=rb.rotation(),c={rb,obj,p0:new V().copy(p),p1:new V().copy(p),q0:new T.Quaternion().copy(q),q1:new T.Quaternion().copy(q)};cena.add(obj);corpos.push(c);return c}
function recolocar(c,x,y,z,a){c.rb.setTranslation({x,y,z},true);c.rb.setRotation(giro(a),true);c.rb.setLinvel({x:0,y:0,z:0},true);c.rb.setAngvel({x:0,y:0,z:0},true);c.p0.set(x,y,z);c.p1.set(x,y,z);c.q0.copy(giro(a));c.q1.copy(giro(a))}
const massa=(m,cy,ix,iy,iz)=>d=>d.setAdditionalMassProperties(m,{x:0,y:cy,z:0},{x:m*ix,y:m*iy,z:m*iz},{x:0,y:0,z:0,w:1}).setLinearDamping(.05).setAngularDamping(.35);
const novo=(x,y,z,a,f=d=>d)=>mundo.createRigidBody(f(R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation(giro(a))));
const cuboide=(rb,w,h,d,x,y,z)=>mundo.createCollider(R.ColliderDesc.cuboid(w,h,d).setTranslation(x,y,z).setDensity(0).setFriction(.2).setFrictionCombineRule(R.CoefficientCombineRule.Min).setRestitution(.12),rb);
// ---------- veículos dirigíveis ----------
const DEF={
 fusca:{alt:.6,m:820,cy:-.2,in:[1.2,1.35,.5],cx:[[.74,.26,1.85,.68,0],[.56,.24,.8,1.2,-.35]],raio:.32,rodas:[[-.64,1.2],[.64,1.2],[-.64,-1.18],[.64,-1.18]],motor:5,vmax:28,frente:2.5,tras:2.2,mao:.85,dir:.56,mola:28},
 cg:{alt:.55,m:190,cy:-.3,in:[.35,.32,.5],cx:[[.17,.24,.86,.7,0]],raio:.31,rodas:[[-.16,.62],[.16,.62],[-.16,-.6],[.16,-.6]],motor:6.6,vmax:30,frente:2.7,tras:2.5,mao:1,dir:.5,mola:34,moto:true}};
const REP=.28;
function veiculo(tipo,vis,x,z,a){const d=DEF[tipo],rb=novo(x,C.altura(x,z)+d.alt+.1,z,a,massa(d.m,d.cy,...d.in));rb.enableCcd(true);for(const[w,h,p,y,oz]of d.cx)cuboide(rb,w,h,p,0,y-d.alt,oz);
 const raiz=new T.Group(),incl=new T.Group();incl.add(vis.g);raiz.add(incl,vis.sombra);vis.sombra.position.y=-d.alt;const c=ligar(rb,raiz),vc=mundo.createVehicleController(rb),ch=d.raio+REP-.05-d.alt;vc.indexUpAxis=1;vc.setIndexForwardAxis=2;
 d.rodas.forEach(([x,z],i)=>{vc.addWheel({x,y:ch,z},{x:0,y:-1,z:0},{x:-1,y:0,z:0},REP,d.raio);vc.setWheelSuspensionStiffness(i,d.mola);vc.setWheelSuspensionCompression(i,3.2);vc.setWheelSuspensionRelaxation(i,4.6);vc.setWheelMaxSuspensionTravel(i,.22);vc.setWheelMaxSuspensionForce(i,d.m*16)});
 const f=new V(),cima=new V(),vA=new V(),ac=new V(),qi=new T.Quaternion();
 return Object.assign(c,{tipo,d,vis,vc,dir:0,giro:0,rol:0,arf:0,y0:-d.alt,pancada:0,
  frenteV(){return f.set(0,0,1).applyQuaternion(c.q1)},ang(){c.frenteV();return Math.atan2(f.x,f.z)},vel(){const v=rb.linvel();c.frenteV();return v.x*f.x+v.y*f.y+v.z*f.z},
  por(x,z,a){c.dir=0;recolocar(c,x,C.altura(x,z)+d.alt+.06,z,a);vA.set(0,0,0)},
  frear(k){const v=rb.linvel();rb.setLinvel({x:v.x*k,y:v.y,z:v.z*k},true)},
  comando(ac,vi,mao,solto){const v=c.vel(),av=Math.abs(v),mx=d.dir/(1+av*.075);c.dir+=Math.max(-2.4*PASSO,Math.min(2.4*PASSO,vi*mx-c.dir));let mt=0,fr=0;
   if(solto){mao=true;ac=0}else if(ac>0)v<-1?fr=.034:mt=d.motor*d.m*Math.max(0,1-Math.max(0,v)/d.vmax);else if(ac<0)v>1?fr=.034:mt=-d.motor*.6*d.m*Math.max(0,1-Math.max(0,-v)/7);else fr=.0014;
   for(let i=0;i<4;i++){const t=i>1;vc.setWheelSteering(i,t?0:c.dir);vc.setWheelEngineForce(i,mao?0:mt/4);vc.setWheelBrake(i,(solto?.04:mao?(t?.028:0):fr)*d.m);vc.setWheelFrictionSlip(i,t?(mao&&!solto?d.mao:d.tras):d.frente);vc.setWheelSideFrictionStiffness(i,t&&mao&&!solto?.6:1)}
   vc.updateVehicle(PASSO,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,k=>k.parent()?.handle!==rb.handle);c.giro+=v*PASSO/d.raio;
   if(d.moto){cima.set(0,1,0).applyQuaternion(c.q1);const w=rb.angvel(),k=9*PASSO;rb.setAngvel({x:w.x*.9-cima.z*k,y:w.y,z:w.z*.9+cima.x*k},true)}},
  desenhar(dt){const l=rb.linvel();if(dt>0){ac.set(l.x,l.y,l.z).sub(vA).divideScalar(dt);vA.set(l.x,l.y,l.z);ac.applyQuaternion(qi.copy(c.q1).invert())}const lim=(a,m)=>Math.max(-m,Math.min(m,a)),e=Math.min(1,dt*6);
   if(d.moto){const w=rb.angvel().y;c.rol+=((c.solta?-.0:-lim(Math.atan(c.vel()*w/9.81),.75))-c.rol)*e;let s=0;for(let i=0;i<4;i++)s+=(vc.wheelSuspensionLength(i)??REP)/4;incl.position.y=ch-s-d.raio;incl.rotation.z=c.rol+(c.solta?.16:0);vis.dir.rotation.y=c.dir;for(const r of vis.rodas)r.e.rotation.x=c.giro}
   else{c.rol+=(lim(ac.x*.011,.09)-c.rol)*e;c.arf+=(lim(-ac.z*.007,.05)-c.arf)*e;incl.position.y=-d.alt;incl.rotation.set(c.arf,0,c.rol);vis.rodas.forEach((r,i)=>{r.d.position.y=ch-(vc.wheelSuspensionLength(i)??REP)+d.alt;r.d.rotation.y=i<2?c.dir:0;r.e.rotation.x=c.giro})}}})}
// carro comum (estacionado ou do trânsito)
function carro(obj,x,z,a,dorme){const rb=novo(x,C.altura(x,z)+.62,z,a,massa(950,-.2,1.35,1.5,.6));cuboide(rb,.84,.42,2.03,0,-.18,0);cuboide(rb,.68,.25,.95,0,.55,-.45);const g=new T.Group();obj.position.y=-.62;g.add(obj);const c=ligar(rb,g);if(dorme)rb.sleep();return c}
function caixote(obj,x,y,z,a,h=.3,m=12){const rb=novo(x,y,z,a);mundo.createCollider(R.ColliderDesc.cuboid(h,h,h).setMass(m).setFriction(.6),rb);return ligar(rb,obj)}
function cone(obj,x,z){const rb=novo(x,C.altura(x,z)+.37,z,0);mundo.createCollider(R.ColliderDesc.cone(.35,.21).setMass(3).setFriction(.6),rb);const g=new T.Group();obj.position.y=-.36;g.add(obj);return ligar(rb,g)}
// corpo de quem anda a pé: empurra caixas e cones
const pe=mundo.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-60,0));mundo.createCollider(R.ColliderDesc.capsule(.5,.3),pe);
const mover=(rb,x,y,z,a)=>{rb.setNextKinematicTranslation({x,y,z});if(a!==undefined)rb.setNextKinematicRotation(a.w===undefined?giro(a):a)};
const fixo=(c,s)=>c.rb.setBodyType(s?R.RigidBodyType.KinematicPositionBased:R.RigidBodyType.Dynamic,true);
// um passo; "observado" recebe em .pancada a mudança brusca de velocidade (m/s) causada por batida
function passo(obs){const a=obs&&obs.rb.linvel();mundo.step();if(obs){const b=obs.rb.linvel();obs.pancada=Math.hypot(b.x-a.x,b.z-a.z)}
 for(const c of corpos){c.p0.copy(c.p1);c.q0.copy(c.q1);if(c.rb.isSleeping())continue;c.p1.copy(c.rb.translation());c.q1.copy(c.rb.rotation())}}
function desenhar(k){for(const c of corpos){c.obj.position.lerpVectors(c.p0,c.p1,k);c.obj.quaternion.slerpQuaternions(c.q0,c.q1,k)}}
return{PASSO,mundo,corpos,veiculo,carro,caixote,cone,pe,mover,fixo,recolocar,giro,passo,desenhar}};
