// Modelos 3D dos veículos. Frente = +z, esquerda = +x, chão = y 0. Expõe window.criarVeiculos(THREE, mergeGeometries)
window.criarVeiculos=function(T,merge){
const V=T.Vector3,M=(c,r,m,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},o));
const cromo=M('#e9ecef',.13,1),preto=M('#161616',.5,.1),borr=M('#1c1c1d',.92,0),alum=M('#b4b7ba',.4,.8),couro=M('#191817',.6,0),fosco=M('#0b0b0c',.95,0),laranja=M('#e8780f',.3,0),verm=M('#b3170f',.3,0),madeira=M('#a5713f',.85,0);
const farolM=M('#f4f4ea',.12,.1,{emissive:'#fff0c4',emissiveIntensity:0}),lantM=M('#a5130f',.3,0,{emissive:'#ff2010',emissiveIntensity:0});
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},tex=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
// junta peças por material para gastar poucas chamadas de desenho
function pecas(){const m=new Map();const f=(mat,...gs)=>{for(let g of gs){if(g.index)g=g.toNonIndexed();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);if(!m.has(mat))m.set(mat,[]);m.get(mat).push(g)}return f};f.grupo=(sombra=true)=>{const g=new T.Group();for(const[mat,l]of m){const q=new T.Mesh(merge(l),mat);q.castShadow=sombra;g.add(q)}return g};return f}
const caixa=(w,h,d,x,y,z,rx=0)=>new T.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z);
const cilX=(r,w,x,y,z,n=20)=>new T.CylinderGeometry(r,r,w,n).rotateZ(Math.PI/2).translate(x,y,z);
const cilZ=(r1,r2,w,x,y,z,n=20)=>new T.CylinderGeometry(r1,r2,w,n).rotateX(Math.PI/2).translate(x,y,z);
const bola=(r,x,y,z,sx=1,sy=1,sz=1)=>new T.SphereGeometry(r,18,12).scale(sx,sy,sz).translate(x,y,z);
function barra(a,b,r,r2=r){const A=new V(...a),B=new V(...b),g=new T.CylinderGeometry(r2,r,A.distanceTo(B),10);return g.applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new V(0,1,0),B.sub(A).normalize()),new V(1,1,1)))}
const tubo=(p,r,n=24)=>new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>new V(...q))),n,r,8);
// casca por seções ao longo de z: [z, centro y, meia largura, meia altura]; e = quão quadrada; afina(y) estreita em cima
function casca(s,e,n=28,afina){const p=[],id=[],k=s.length;const pot=(v)=>Math.sign(v)*Math.abs(v)**(2/e);
 for(const[z,cy,w,h]of s)for(let i=0;i<n;i++){const a=i/n*6.283185,y=cy+h*pot(Math.sin(a));p.push(w*pot(Math.cos(a))*(afina?afina(y):1),y,z)}
 for(let q=0;q<k-1;q++)for(let i=0;i<n;i++){const a=q*n+i,b=q*n+(i+1)%n;id.push(a,b,a+n,b,b+n,a+n)}
 const c0=p.length/3;p.push(0,s[0][1],s[0][0],0,s[k-1][1],s[k-1][0]);for(let i=0;i<n;i++)id.push(c0,(i+1)%n,i,c0+1,(k-1)*n+i,(k-1)*n+(i+1)%n);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);g.computeVertexNormals();const o=g.toNonIndexed();o.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(o.attributes.position.count*2),2));return o}
function suavizar(s,n=4){const c=new T.CatmullRomCurve3(s.map(q=>new V(q[1],q[2],q[3])),false,'catmullrom',.5),o=[],k=s.length-1;for(let i=0;i<k;i++)for(let j=0;j<n;j++){const t=j/n,p=c.getPoint((i+t)/k);o.push([s[i][0]+t*(s[i+1][0]-s[i][0]),p.x,Math.max(.01,p.y),Math.max(.01,p.z)])}o.push(s[k]);return o}
function projetar(g,f){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i+=3){let x=0,y=0,z=0,a=0,b=0,c=0;for(let j=0;j<3;j++){x+=p.getX(i+j)/3;y+=p.getY(i+j)/3;z+=p.getZ(i+j)/3;a+=n.getX(i+j)/3;b+=n.getY(i+j)/3;c+=n.getZ(i+j)/3}const h=f(x,y,z,a,b,c);for(let j=0;j<3;j++)u.setXY(i+j,...h(p.getX(i+j),p.getY(i+j),p.getZ(i+j)))}return g}
const mSombra=(()=>{const c=cv(128,128),g=c.getContext('2d'),q=g.createRadialGradient(64,64,12,64,64,64);q.addColorStop(0,'rgba(0,0,0,.62)');q.addColorStop(.55,'rgba(0,0,0,.4)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,128,128);return new T.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})})();
const sombra=(w,d)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(0,.035,0),mSombra);m.renderOrder=1;return m};
// ---------- pintura dos carros: um desenho com lateral, frente e traseira projetado na lataria ----------
const LX=z=>(z+2.1)/4.2*1024,LY=y=>400-y/1.6*400,FX=x=>(x+1)*256,FY=y=>800-y/1.6*400;
const naLateral=(x,y,z)=>[LX(z)/1024,1-LY(y)/1024],naFrente=(x,y)=>[FX(x)/1024,1-FY(y)/1024],naTras=(x,y)=>[(FX(x)+512)/1024,1-FY(y)/1024];
const pintura=(g,lim=.3)=>projetar(g,(x,y,z,a,b,c)=>c>lim&&c>Math.abs(a)?naFrente:c<-lim&&-c>Math.abs(a)?naTras:naLateral);
function desenho(o){const c=cv(1024,1024),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1024,1024);
 const poli=(P,fx,fy,b=5)=>{g.beginPath();P.forEach(([a,y],i)=>i?g.lineTo(fx(a),fy(y)):g.moveTo(fx(a),fy(y)));g.closePath();g.lineJoin='round';g.lineWidth=b+7;g.strokeStyle='#26282a';g.stroke();if(o.friso){g.lineWidth=b;g.strokeStyle='#dcdfe2';g.stroke()}g.save();g.clip();const ys=P.map(p=>fy(p[1])),q=g.createLinearGradient(0,Math.min(...ys),0,Math.max(...ys));q.addColorStop(0,'#5a6c78');q.addColorStop(.5,'#222c33');q.addColorStop(1,'#0e1317');g.fillStyle=q;g.fillRect(0,0,1024,1024);g.restore()};
 const q=g.createLinearGradient(0,LY(.6),0,LY(.25));q.addColorStop(0,'rgba(60,50,40,0)');q.addColorStop(1,'rgba(60,50,40,.35)');g.fillStyle=q;g.fillRect(0,LY(.6),1024,LY(.25)-LY(.6));
 for(const P of o.lado)poli(P,LX,LY);for(const P of o.frente)poli(P,FX,FY);for(const P of o.tras)poli(P,x=>FX(x)+512,FY);
 g.strokeStyle='rgba(15,15,15,.75)';g.lineWidth=2.5;for(const P of o.portas){g.beginPath();P.forEach(([a,y],i)=>i?g.lineTo(LX(a),LY(y)):g.moveTo(LX(a),LY(y)));g.stroke()}
 g.fillStyle='#c9ccd0';for(const[a,y]of o.macanetas){g.fillRect(LX(a)-14,LY(y)-3,28,7);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(LX(a)-14,LY(y)+4,28,2);g.fillStyle='#c9ccd0'}
 o.extra&&o.extra(g);return tex(c)}
const placa=(txt)=>{const c=cv(256,96),g=c.getContext('2d');g.fillStyle='#8e9194';g.fillRect(0,0,256,96);g.strokeStyle='#222';g.lineWidth=5;g.strokeRect(4,4,248,88);g.fillStyle='#161616';g.textAlign='center';g.font='bold 20px Arial';g.fillText('GARIBALDI - RS',128,27);g.font='bold 54px Arial';g.fillText(txt,128,78,236);return M('#fff',.6,.1,{map:tex(c)})};
const mPlaca=placa('GC 1982');
// roda de carro
function roda(r,w,fusca){const p=pecas();p(borr,cilX(r,w*.8,0,0,0,24),new T.TorusGeometry(r-.035,.035,8,24).rotateY(Math.PI/2).translate(w*.4,0,0),new T.TorusGeometry(r-.035,.035,8,24).rotateY(Math.PI/2).translate(-w*.4,0,0));
 for(const s of[-1,1]){if(fusca)p(cromo,bola(r*.4,s*w*.42,0,0,.35),new T.TorusGeometry(r*.62,.014,6,24).rotateY(Math.PI/2).translate(s*w*.43,0,0))(M('#efe9da',.5,.1),cilX(r*.62,.02,s*w*.4,0,0));
  else{p(alum,cilX(r*.64,.02,s*w*.42,0,0));for(let i=0;i<5;i++)p(fosco,cilX(r*.13,.02,s*(w*.42+.004),Math.cos(i*1.2566)*r*.38,Math.sin(i*1.2566)*r*.38,10))}}return p}
const mover=(p,x,y,z)=>{const g=p.grupo(false).children;return g.map(m=>[m.material,m.geometry.clone().translate(x,y,z)])};
// ---------- Fusca ----------
function fusca(cor='#eab412'){
 const g=new T.Group(),p=pecas(),pint=M(cor,.24,.12,{side:T.DoubleSide,map:desenho({friso:1,
  lado:[[[.44,1.02],[.24,1.33],[-.33,1.37],[-.33,1.02]],[[-.41,1.02],[-.41,1.37],[-.76,1.31],[-1.0,1.06]]],frente:[[[-.47,1.07],[-.4,1.35],[.4,1.35],[.47,1.07]]],tras:[[[-.34,1.12],[-.3,1.32],[.3,1.32],[.34,1.12]]],
  portas:[[[.5,1.02],[.5,.42],[-.37,.42],[-.37,1.4]]],macanetas:[[-.25,.9]],
  extra:c=>{c.fillStyle='#d9dcdf';c.fillRect(LX(-1.25),LY(.965),LX(1.3)-LX(-1.25),5);c.fillStyle='rgba(20,18,12,.8)';for(let i=0;i<9;i++)for(const s of[-1,1])c.fillRect(FX(s*.12)+512-24,FY(1.02-i*.016),48,3);c.strokeStyle='rgba(20,18,12,.7)';c.lineWidth=3;c.beginPath();c.moveTo(FX(-.42)+512,FY(.45));c.quadraticCurveTo(FX(0)+512,FY(1.35),FX(.42)+512,FY(.45));c.stroke()}})});
 const casco=suavizar([[-1.8,.55,.2,.1],[-1.66,.6,.43,.24],[-1.35,.64,.57,.36],[-.9,.64,.64,.37],[0,.62,.67,.37],[.6,.63,.65,.38],[.95,.65,.57,.33],[1.3,.63,.47,.27],[1.55,.59,.35,.2],[1.72,.55,.18,.1]]);
 const cab=suavizar([[-1.56,.8,.28,.1],[-1.3,.88,.46,.23],[-.95,.94,.56,.37],[-.5,.97,.6,.49],[-.1,.98,.61,.52],[.2,.96,.6,.46],[.43,.94,.585,.28],[.64,.93,.56,.09]]);
 p(pint,pintura(casca(casco,3)),pintura(casca(cab,2.7),.34));
 const para=(x,z,rz)=>{const f=new T.SphereGeometry(1,26,12,0,6.2832,0,Math.PI*.42).scale(.215,.4,rz).translate(x,.4,z).toNonIndexed();return projetar(f,()=>()=>[.99,.02])};
 for(const s of[-1,1]){p(pint,para(s*.62,1.2,.56),para(s*.62,-1.18,.55));p(fosco,cilX(.36,.1,s*.6,.36,1.2,24),cilX(.36,.1,s*.6,.36,-1.18,24),caixa(.2,.05,1.5,s*.68,.29,.02));p(cromo,caixa(.02,.03,1.5,s*.785,.3,.02));
  p(cromo,cilZ(.125,.135,.07,s*.56,.69,1.56),bola(.04,s*.63,.83,1.28,.8,.7,1.5));p(farolM,bola(.112,s*.56,.69,1.585,1,1,.45));p(laranja,bola(.035,s*.63,.85,1.3,.8,.7,1.3));
  p(lantM,bola(.075,s*.64,.66,-1.63,.75,1.15,.6));p(cromo,barra([s*.68,1.05,.52],[s*.78,1.12,.5],.008),new T.CylinderGeometry(.055,.055,.02,16).rotateX(Math.PI/2).translate(s*.82,1.14,.49),cilZ(.022,.022,.14,s*.16,.3,-1.86,10));
  p(cromo,barra([s*.42,.46,1.62],[s*.42,.44,1.86],.02),barra([s*.42,.46,-1.62],[s*.42,.44,-1.88],.02),barra([s*.3,.36,1.87],[s*.3,.56,1.87],.024),barra([s*.3,.36,-1.89],[s*.3,.56,-1.89],.024))}
 for(const s of[1,-1])p(cromo,tubo([[-.74,.45,s*1.66],[-.6,.45,s*1.83],[0,.45,s*1.9],[.6,.45,s*1.83],[.74,.45,s*1.66]],.042));
 p(cromo,cilZ(.045,.045,.03,0,.885,1.4));p(preto,barra([-.38,1.08,.63],[-.05,1.17,.5],.007),barra([.05,1.08,.64],[.38,1.17,.48],.007));
 const pl=new T.PlaneGeometry(.38,.14);p(mPlaca,pl.clone().translate(0,.45,1.95),pl.clone().rotateY(Math.PI).translate(0,.62,-1.82));
 const corpo=p.grupo();g.add(corpo);const rodas=[[-.64,1.2],[.64,1.2],[-.64,-1.18],[.64,-1.18]].map(([x,z])=>{const d=new T.Group(),e=roda(.32,.17,1).grupo();d.position.set(x,.32,z);d.add(e);g.add(d);return{d,e,x,z}});
 // bagageiro de teto para a carga
 const carga=new T.Group(),b=pecas();for(const s of[-1,1])b(cromo,barra([s*.42,1.6,-.7],[s*.42,1.6,.2],.014));for(const z of[-.65,-.25,.15])b(cromo,barra([-.42,1.6,z],[.42,1.6,z],.012),barra([-.42,1.4,z],[-.42,1.6,z],.012),barra([.42,1.4,z],[.42,1.6,z],.012));b(madeira,caixa(.6,.24,.5,0,1.73,-.25));carga.add(b.grupo(),garrafas(1.9,-.25));g.add(carga);
 return{g,rodas,carga,sombra:sombra(2.3,4.8),raio:.32}}
function garrafas(y,z){const g=new T.Group(),vid=M('#1f4d2c',.12,.2),our=M('#d9ab35',.35,.7);for(let i=0;i<6;i++){const p=pecas();p(vid,new T.CylinderGeometry(.036,.04,.2,12).translate(0,0,0),new T.CylinderGeometry(.014,.036,.08,12).translate(0,.14,0))(our,new T.CylinderGeometry(.017,.017,.07,10).translate(0,.21,0));const m=p.grupo();m.position.set(-.15+(i%3)*.15,y,z+(i>2?.09:-.09));m.name='g'+i;g.add(m)}return g}
// ---------- CG 125 de 1982 (branca com faixas vermelhas) ----------
function cg(){
 const g=new T.Group(),p=pecas(),creme='#f3efe4';
 // tanque com faixas e nome
 const ct=cv(1024,512),t=ct.getContext('2d');t.fillStyle=creme;t.fillRect(0,0,1024,512);const fa=(cor,l,o)=>{t.strokeStyle=cor;t.lineWidth=l;t.lineJoin='round';t.beginPath();t.moveTo(1010,150+o);t.lineTo(330,128+o);t.quadraticCurveTo(190,140+o,150,230);t.quadraticCurveTo(170,330-o,300,352-o);t.lineTo(1010,372-o);t.stroke()};fa('#c8371f',20,0);fa('#e2622a',8,24);
 t.fillStyle='#17181a';t.font='900 92px "Arial Black",Arial';t.textAlign='center';t.fillText('HONDA',600,286,430);
 const mTq=M('#fff',.2,.05,{map:tex(ct)}),tq=casca(suavizar([[-.17,.795,.07,.05],[-.1,.8,.105,.075],[.05,.815,.13,.095],[.2,.83,.135,.105],[.33,.835,.12,.095],[.4,.83,.07,.06]]),2.7,32);
 // lado esquerdo (+x): a frente fica à esquerda de quem olha
 p(mTq,projetar(tq,x=>x>0?(X,y,z)=>[(.42-z)/.6,(y-.71)/.24]:(X,y,z)=>[(z+.18)/.6,(y-.71)/.24]));
 const cl=cv(512,256),k=cl.getContext('2d');k.fillStyle=creme;k.fillRect(0,0,512,256);k.fillStyle='#c8371f';k.fillRect(0,196,512,14);k.fillStyle='#17181a';k.font='900 96px "Arial Black",Arial';k.textAlign='center';k.fillText('CG',256,112);k.beginPath();k.moveTo(176,126);k.lineTo(336,126);k.lineTo(316,184);k.lineTo(196,184);k.fill();k.fillStyle='#f3efe4';k.font='bold 50px Arial';k.fillText('125',256,173);
 const mLt=M('#fff',.25,.05,{map:tex(cl)});p(mLt,projetar(casca([[-.4,.62,.03,.03],[-.37,.61,.115,.075],[-.25,.6,.135,.095],[-.12,.59,.13,.09],[-.08,.59,.03,.03]],4),x=>x>0?(X,y,z)=>[(-.08-z)/.32,(y-.5)/.2]:(X,y,z)=>[(z+.4)/.32,(y-.5)/.2]));
 // banco com friso cromado
 p(couro,casca(suavizar([[-.8,.8,.07,.03],[-.76,.815,.12,.055],[-.5,.81,.135,.06],[-.25,.79,.13,.05],[-.08,.785,.1,.045],[-.05,.785,.05,.03]]),4.2));for(let i=0;i<9;i++)p(preto,caixa(.23,.008,.008,0,.868-(i<4?0:.012+(i-4)*.004),-.7+i*.06));for(const s of[-1,1])p(cromo,caixa(.012,.016,.66,s*.134,.772,-.43));
 // quadro
 p(preto,barra([0,.92,.36],[0,.72,.42],.03),barra([0,.88,.36],[0,.74,-.2],.022),tubo([[0,.78,.39],[0,.55,.27],[0,.36,.2],[0,.25,.1]],.02));
 for(const s of[-1,1])p(preto,barra([s*.07,.73,-.05],[s*.1,.73,-.76],.013),barra([s*.07,.72,-.12],[s*.07,.3,-.18],.016),barra([s*.07,.44,-.2],[s*.1,.71,-.6],.011),barra([s*.07,.25,.1],[s*.07,.27,-.2],.015),barra([s*.075,.35,-.18],[s*.085,.31,-.6],.019),barra([s*.06,.28,-.05],[s*.24,.29,-.05],.012));
 for(const s of[-1,1])p(borr,barra([s*.17,.29,-.05],[s*.27,.29,-.05],.021));
 // motor: cárter, cilindro aletado, tampas
 p(alum,casca([[-.18,.35,.07,.07],[-.14,.35,.105,.105],[.06,.35,.105,.115],[.14,.34,.075,.075]],3.4),cilX(.092,.31,0,.345,.03,26),cilX(.06,.29,0,.37,-.12,20),caixa(.12,.1,.13,0,.66,.1,.12));for(let i=0;i<9;i++)p(alum,caixa(.17,.009,.18,0,.465+i*.02,.075+i*.003,.12));p(preto,caixa(.11,.2,.12,0,.53,.08,.12));p(cromo,cilX(.045,.33,0,.345,.03,20));p(alum,barra([0,.6,.02],[0,.59,-.1],.028));p(preto,barra([0,.59,-.08],[0,.6,-.16],.036));
 p(borr,barra([.1,.25,-.05],[.13,.02+.05,.02],.012));p(cromo,barra([-.12,.35,-.1],[-.17,.55,-.16],.008));
 // escapamento (lado direito)
 p(cromo,tubo([[-.02,.6,.17],[-.05,.5,.26],[-.1,.33,.2],[-.13,.27,0],[-.14,.28,-.25]],.019),barra([-.14,.28,-.24],[-.155,.31,-.42],.022,.038),barra([-.155,.31,-.42],[-.165,.36,-.86],.039),barra([-.165,.36,-.86],[-.166,.367,-.9],.038,.026));
 // amortecedores com mola, protetor de corrente
 for(const s of[-1,1]){const a=[s*.125,.7,-.46],b=[s*.115,.34,-.58];p(cromo,barra(a,b,.013));p(alum,barra([s*.119,.46,-.54],b,.024));for(let i=0;i<9;i++){const q=.1+i*.062;p(cromo,new T.TorusGeometry(.026,.0065,5,12).rotateX(Math.PI/2-.3).translate(a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q))}}
 p(cromo,caixa(.03,.055,.46,.1,.4,-.4,.06));p(fosco,barra([.085,.3,-.15],[.085,.265,-.6],.007));
 // para-lama: tira curva
 const lama=(zc,yc,r,w,a0,a1)=>{const P=[],I=[],n=22;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;for(let j=0;j<=6;j++){const t=j/3-1,q=r-.032*t*t;P.push(w*t,yc+Math.sin(a)*q,zc+Math.cos(a)*q)}}for(let i=0;i<n;i++)for(let j=0;j<6;j++){const a=i*7+j;I.push(a,a+7,a+1,a+1,a+7,a+8)}const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setIndex(I);o.computeVertexNormals();const u=o.toNonIndexed();u.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(u.attributes.position.count*2),2));return u};
 const cromo2=cromo.clone();cromo2.side=T.DoubleSide;p(cromo2,lama(-.6,.31,.355,.068,.75,3.0));
 // traseira
 p(cromo,tubo([[.115,.74,-.62],[.12,.83,-.8],[.06,.85,-.87],[-.06,.85,-.87],[-.12,.83,-.8],[-.115,.74,-.62]],.01));p(preto,caixa(.1,.05,.1,0,.68,-.86));p(lantM,caixa(.11,.075,.05,0,.7,-.93));p(mPlaca,new T.PlaneGeometry(.2,.1).rotateY(Math.PI).rotateX(-.2).translate(0,.57,-.955));
 for(const s of[-1,1]){p(cromo,barra([s*.05,.7,-.82],[s*.15,.7,-.82],.008));p(laranja,bola(.036,s*.175,.7,-.82,.75,1,1))}
 g.add(p.grupo());
 // roda raiada
 const rd=()=>{const q=pecas();q(borr,new T.TorusGeometry(.277,.034,10,36).rotateY(Math.PI/2))(cromo,new T.TorusGeometry(.243,.015,8,36).rotateY(Math.PI/2));q(alum,cilX(.06,.1,0,0,0),cilX(.035,.17,0,0,0));for(let i=0;i<32;i++){const a=i/32*6.2832,b=a+(i%4<2?.5:-.5),s=i%2?1:-1;q(cromo,barra([s*.045,Math.cos(b)*.05,Math.sin(b)*.05],[0,Math.cos(a)*.24,Math.sin(a)*.24],.0024))}const e=q.grupo(),d=new T.Group();d.add(e);return{d,e}};
 const tr=rd();tr.d.position.set(0,.31,-.6);tr.z=-.6;g.add(tr.d);
 // frente que esterça: garfo, farol, guidão, para-lama
 const f=pecas(),O=[0,0,.38],dir=new T.Group();for(const s of[-1,1]){f(alum,barra([s*.085,.29,.63],[s*.085,.6,.51],.027,.024));f(cromo,barra([s*.085,.58,.52],[s*.085,.8,.44],.017));f(preto,barra([s*.085,.76,.455],[s*.085,.93,.39],.027));
  f(cromo,barra([s*.06,.86,.46],[s*.17,.85,.46],.008));f(laranja,bola(.037,s*.195,.85,.46,.75,1,1));f(cromo,bola(.037,s*.18,.85,.46,.5,1.02,1.02));
  f(preto,cilZ(.048,.052,.07,s*.058,1.0,.44).rotateX(0));f(cromo,new T.TorusGeometry(.049,.006,6,20).rotateX(.0).translate(s*.058,1.0,.405));f(borr,barra([s*.27,1.055,.27],[s*.39,1.03,.2],.018));f(cromo,barra([s*.27,1.05,.32],[s*.39,1.03,.27],.006));f(preto,bola(.024,s*.255,1.06,.285));
  f(cromo,tubo([[s*.24,1.06,.29],[s*.27,1.18,.3],[s*.31,1.3,.27]],.005,10),new T.CylinderGeometry(.062,.062,.016,22).rotateX(Math.PI/2).translate(s*.32,1.34,.27))}
 f(cromo,tubo([[-.33,1.045,.235],[-.24,1.06,.3],[-.12,.97,.39],[0,.955,.4],[.12,.97,.39],[.24,1.06,.3],[.33,1.045,.235]],.011,32));f(preto,caixa(.21,.03,.07,0,.93,.39),caixa(.21,.03,.07,0,.75,.455),cilZ(.085,.055,.1,0,.86,.5,24));f(cromo,new T.TorusGeometry(.086,.01,8,28).translate(0,.86,.55));f(farolM,bola(.08,0,.86,.548,1,1,.35));
 f(cromo2,lama(.62,.31,.35,.055,.35,2.75));for(const s of[-1,1])f(cromo,barra([s*.05,.63,.72],[s*.08,.3,.63],.005),barra([s*.05,.5,.33],[s*.08,.3,.62],.005));f(preto,tubo([[.05,.95,.42],[.12,.85,.52],[.1,.6,.55],[.085,.33,.62]],.005));
 const fr=rd();fr.d.position.set(0,.31,.62-O[2]);fr.z=.62;const gf=f.grupo();gf.position.z=-O[2];dir.add(gf,fr.d);dir.position.z=O[2];g.add(dir);
 const carga=new T.Group(),b=pecas();b(madeira,caixa(.5,.22,.32,0,.98,-.74));b(cromo,barra([-.12,.85,-.6],[.12,.85,-.6],.01));carga.add(b.grupo(),garrafas(1.13,-.74));g.add(carga);
 return{g,rodas:[fr,tr],dir,carga,sombra:sombra(.9,2.3),raio:.31}}
// ---------- carros do trânsito e estacionados ----------
const desCarro=desenho({lado:[[[.6,.98],[.2,1.31],[-.42,1.35],[-.42,.98]],[[-.5,.98],[-.5,1.35],[-1.12,1.3],[-1.36,.98]]],frente:[[[-.6,1.0],[-.52,1.33],[.52,1.33],[.6,1.0]]],tras:[[[-.55,1.02],[-.49,1.3],[.49,1.3],[.55,1.02]]],portas:[[[.66,.98],[.6,.36],[-.46,.36],[-.46,1.38]],[[-.46,.36],[-1.0,.36],[-1.3,.7],[-1.4,.95]]],macanetas:[[-.32,.86],[-1.12,.86]],
 extra:c=>{c.fillStyle='rgba(20,20,20,.8)';c.fillRect(LX(-.95),LY(.62),LX(.95)-LX(-.95),8);c.fillStyle='#17181a';c.fillRect(FX(-.42),FY(.72),FX(.42)-FX(-.42),34);c.fillStyle='#85888b';for(let i=1;i<4;i++)c.fillRect(FX(-.42),FY(.72)+i*9,FX(.42)-FX(-.42),2);c.fillStyle='#25272a';c.fillRect(0,FY(.5),1024,40)}});
const mEsc=M('#fff',.6,.15,{vertexColors:true});
const geoCarro=[1,1.13].map(k=>{const p=pecas();const casco=suavizar([[-2.06,.6,.6,.18],[-1.96,.6,.77,.27],[-1.5,.61,.83,.31],[0,.6,.845,.32],[.9,.6,.835,.31],[1.5,.57,.81,.27],[1.93,.53,.75,.21],[2.06,.5,.58,.13]],1),af=y=>1-.32*Math.max(0,y-.95),cab=[[-1.76,.92,.62,.03],[-1.6,.94,.7,.2],[-1.38,.97,.72,.38],[-1.1,.99,.73,.43],[-.5,1.0,.74,.45],[-.05,.99,.74,.43],[.2,.97,.735,.35],[.5,.95,.73,.2],[.88,.92,.7,.04]];
 const pt=merge([pintura(casca(casco,5.5,24)),pintura(casca(cab,5,20,af))]);
 for(const s of[-1,1]){for(const z of[-1.25,1.28]){p(fosco,cilX(.39,.12,s*.79,.35,z,14));p(borr,cilX(.33,.2,s*.77,.33,z,14));p(alum,cilX(.21,.02,s*.872,.33,z,10));for(let i=0;i<4;i++)p(fosco,caixa(.02,.09,.05,s*.876,.33+Math.sin(i*1.571+.4)*.13,z+Math.cos(i*1.571+.4)*.13))}
  p(farolM,new T.SphereGeometry(.13,10,6).scale(1.15,.6,.6).translate(s*.58,.67,1.93));p(lantM,caixa(.16,.24,.08,s*.68,.76,-1.98));p(preto,caixa(.13,.11,.09,s*.87,1.0,.55),caixa(.2,.05,.04,s*.78,.98,.55))}
 p(preto,caixa(1.4,.1,.12,0,.36,2.0),caixa(1.4,.1,.12,0,.38,-2.02));p(mPlaca,new T.PlaneGeometry(.4,.13).translate(0,.46,2.09),new T.PlaneGeometry(.4,.13).rotateY(Math.PI).translate(0,.52,-2.09));
 // peças escuras viram uma malha só, com cor por vértice
 const o=[],esc=[];for(const m of p.grupo().children){if([farolM,lantM,mPlaca].includes(m.material)){o.push([m.material,m.geometry]);continue}const q=m.geometry,n=q.attributes.position.count,a=new Float32Array(n*3),c=m.material.color;for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);q.setAttribute('color',new T.BufferAttribute(a,3));q.deleteAttribute('uv');esc.push(q)}o.unshift([mEsc,merge(esc)]);if(k>1){pt.scale(1.03,k,1.02);o.forEach(q=>q[1].scale(1.03,1,1.02))}return{pt,o}}),pts=new Map();
// parado: estacionado fica de luz apagada
const apagado=new Map([farolM,lantM].map(m=>[m,m.clone()]));
function carro(cor,alto,parado){if(!pts.has(cor))pts.set(cor,M(cor,.26,.25,{map:desCarro}));const g=new T.Group(),q=geoCarro[alto?1:0];for(const[m,a]of[[pts.get(cor),q.pt],...q.o.map(x=>x)]){const k=new T.Mesh(a,parado&&apagado.get(m)||m);k.castShadow=a===q.pt;g.add(k)}g.add(sombra(2.4,4.9));g.userData.longe=d=>{g.visible=d<170;const l=d<42;for(let i=2;i<g.children.length;i++){const m=g.children[i].material;g.children[i].visible=l||d<130&&(m===farolM||m===lantM)}g.children[0].castShadow=l};return g}
return{fusca,cg,carro,noite:v=>{farolM.emissiveIntensity=v?16:0;lantM.emissiveIntensity=v?3.2:0}}};
