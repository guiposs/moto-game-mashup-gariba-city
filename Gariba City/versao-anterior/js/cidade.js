// Constrói a rua em 3D. Expõe window.criarCidade(THREE, mergeGeometries, cena)
window.criarCidade=function(T,merge,cena){
const M=window.MAPA, V=T.Vector3, R=(()=>{let a=7;return()=>{a=(a*16807)%2147483647;return a/2147483647}})();
const solidos=[]; // polígonos convexos de colisão
const janelasNoite=[], lamps=[];
// ---------- eixo da rua ----------
const curva=new T.CatmullRomCurve3(M.eixo.map(p=>new V(p[0],0,p[1])),false,'centripetal');
const bruto=curva.getPoints(1600), AM=[]; let ac=0;
bruto.forEach((p,i)=>{if(i)ac+=p.distanceTo(bruto[i-1]);AM.push([ac,p.x,p.z])});
let i0=0,md=1e9;AM.forEach((a,i)=>{const d=Math.hypot(a[1]-27.6,a[2]-288.2);if(d<md){md=d;i0=i}});
const S0=AM[i0][0];AM.forEach(a=>a[0]-=S0);
const sMin=AM[0][0],sMax=AM[AM.length-1][0];
function pos(s){s=Math.max(sMin,Math.min(sMax,s));let a=0,b=AM.length-1;while(b-a>1){const m=(a+b)>>1;AM[m][0]<=s?a=m:b=m}
 const t=(s-AM[a][0])/((AM[b][0]-AM[a][0])||1);return[AM[a][1]+t*(AM[b][1]-AM[a][1]),AM[a][2]+t*(AM[b][2]-AM[a][2])]}
function at(s){const p=pos(s),q=pos(s-2.5),r=pos(s+2.5),l=Math.hypot(r[0]-q[0],r[1]-q[1])||1;return{x:p[0],z:p[1],dx:(r[0]-q[0])/l,dz:(r[1]-q[1])/l}}
const lado=(s,o)=>{const a=at(s);return[a.x-a.dz*o,a.z+a.dx*o]}; // o>0 = leste
const GR=[];for(let s=sMin;s<sMax;s+=2){const p=pos(s);GR.push([s,p[0],p[1]])}
function proj(x,z){let b=1e9,k=0;for(let i=0;i<GR.length;i++){const d=(GR[i][1]-x)**2+(GR[i][2]-z)**2;if(d<b){b=d;k=i}}
 const a=at(GR[k][0]),t=Math.max(-1.5,Math.min(1.5,(x-a.x)*a.dx+(z-a.z)*a.dz)),s=GR[k][0]+t,c=at(s);return{s,o:-(x-c.x)*c.dz+(z-c.z)*c.dx}}
const AL=window.ALTITUDE;
function alt(s){for(let i=1;i<AL.length;i++)if(s<=AL[i][0]){const t=Math.max(0,(s-AL[i-1][0])/(AL[i][0]-AL[i-1][0])),u=t;return AL[i-1][1]+u*(AL[i][1]-AL[i-1][1])-606}return AL[AL.length-1][1]-606}
const chao=(x,z)=>alt(proj(x,z).s);
// ---------- texturas ----------
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const tex=(c,rep)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const tom=(h,k)=>{const c=new T.Color(h);c.multiplyScalar(k);c.r=Math.min(1,c.r);c.g=Math.min(1,c.g);c.b=Math.min(1,c.b);return'#'+c.getHexString()};
function graos(g,w,h,n,a){for(let i=0;i<n;i++){g.fillStyle=`rgba(${R()<.5?'0,0,0':'255,255,255'},${R()*a})`;g.fillRect(R()*w,R()*h,1+R()*3,1+R()*3)}}
function tPedra(){const c=cv(512,512),g=c.getContext('2d');g.fillStyle='#4b4844';g.fillRect(0,0,512,512);
 for(let y=0;y<16;y++)for(let x=-1;x<11;x++){const v=105+R()*45,w=51.2;g.fillStyle=`rgb(${v},${v*.97},${v*.92})`;g.beginPath();g.roundRect(x*w+(y%2)*25+2,y*32+2,w-4,28,6);g.fill();g.fillStyle='rgba(255,255,255,.09)';g.fillRect(x*w+(y%2)*25+6,y*32+4,w-14,5)}
 graos(g,512,512,5000,.14);return tex(c,1)}
function tXadrez(){const c=cv(512,512),g=c.getContext('2d');for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=((x+y)%2?172:128)+R()*16;g.fillStyle=`rgb(${v},${v*.98},${v*.94})`;g.fillRect(x*64,y*64,64,64);g.strokeStyle='rgba(40,38,35,.5)';g.strokeRect(x*64+.5,y*64+.5,63,63)}graos(g,512,512,5000,.12);return tex(c,1)}
function tAsf(){const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#63625f';g.fillRect(0,0,256,256);graos(g,256,256,7000,.16);return tex(c,1)}
function tTelha(){const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#8d4a30';g.fillRect(0,0,256,256);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=.8+R()*.4;g.fillStyle=tom('#a85a3a',v);g.fillRect(x*32+1,y*32,30,30);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x*32,y*32+26,32,6);g.fillRect(x*32,y*32,4,32)}return tex(c,1)}
function tGrama(){const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#5f7a3e';g.fillRect(0,0,256,256);for(let i=0;i<6000;i++){g.fillStyle=`rgba(${60+R()*60},${95+R()*60},${35+R()*40},.5)`;g.fillRect(R()*256,R()*256,2,4)}return tex(c,1)}
function tMuro(){const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#6f6a62';g.fillRect(0,0,256,256);for(let y=0;y<5;y++)for(let x=-1;x<4;x++){const v=120+R()*40;g.fillStyle=`rgb(${v},${v*.96},${v*.88})`;g.fillRect(x*70+(y%2)*34+2,y*51+2,66,47)}graos(g,256,256,3000,.15);return tex(c,1)}
const mat=(o)=>new T.MeshStandardMaterial(Object.assign({roughness:.9},o));
const mP=mat({map:tPedra()}),mX=mat({map:tXadrez()}),mA=mat({map:tAsf()}),mT=mat({map:tTelha(),side:T.DoubleSide}),mG=mat({map:tGrama()}),mM=mat({map:tMuro()});
// ---------- lotes: junta geometrias por cor ----------
const lote=new Map();
const corMat=new Map();
function cor(c,o){const k=c+(o?JSON.stringify(o):'');if(!corMat.has(k))corMat.set(k,mat(Object.assign({color:c},o)));return corMat.get(k)}
function por(g,m,mx){if(g.index)g=g.toNonIndexed();if(mx)g.applyMatrix4(mx);if(!lote.has(m))lote.set(m,[]);lote.get(m).push(g)}
function caixa(m,mx,x,y,z,w,h,d,ry){const g=new T.BoxGeometry(w,h,d);if(ry)g.rotateY(ry);g.translate(x,y,z);por(g,m,mx)}
function fechar(){for(const[m,l]of lote){const me=new T.Mesh(merge(l),m);me.castShadow=!m.userData.semSombra;me.receiveShadow=true;cena.add(me)}lote.clear()}
// ---------- faixas de chão ----------
function faixa(m,f,n,o1,o2,dy,esc,parede){const p=[],u=[],id=[];
 for(let i=0;i<=n;i++){const q=f(i/n);for(const o of[o1,o2]){const x=q.x-q.dz*o,z=q.z+q.dx*o;p.push(x,(q.y??chao(x,z))+dy,z);u.push(o/esc,q.s/esc)}}
 for(let i=0;i<n;i++){const a=i*2;id.push(a,a+2,a+1,a+1,a+2,a+3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(id);g.computeVertexNormals();
 if(g.attributes.normal.getY(0)<0){id.reverse();g.setIndex(id);g.computeVertexNormals()}
 por(g,m)}
const RUA=4.1, CALC=.14;
const eixoF=(a,b)=>t=>{const s=a+t*(b-a),q=at(s);q.s=s;q.y=alt(s);return q};
const tre=(m,a,b,o1,o2,dy,e)=>faixa(m,eixoF(a,b),Math.max(1,Math.ceil((b-a)/2)),o1,o2,dy,e);
tre(mA,sMin,101,-RUA,RUA,0,4);tre(mP,101,sMax,-RUA,RUA,0,3.2);
// calçadas (interrompidas nas esquinas)
const CAL={'-1':[[-60,242],[263.5,264],[280.5,sMax]],'1':[[-60,67],[95.5,215],[232.5,312.5],[327,sMax]]};
const blu=cor('#2f5f9e'),guia=cor('#a8a49b'),ama=cor('#d9a92e');
for(const l of[-1,1])for(const[a,b]of CAL[l]){const w=x=>l*x;
 const larg=s=>8.3;
 let o1=w(RUA),o2=w(8.4);if(o1>o2)[o1,o2]=[o2,o1];tre(mX,a,b,o1,o2,CALC,3.2);
 for(let s=a;s<b;s+=3){const e=Math.min(b,s+3),A=lado(s,l*RUA),B=lado(e,l*RUA),L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<.1)continue;
  const est=(l<0&&s>112&&s<240)||(l>0&&s>235&&s<308);
  const m=new T.Matrix4().makeRotationY(Math.atan2(B[0]-A[0],B[1]-A[1]));m.setPosition((A[0]+B[0])/2,alt((s+e)/2)+CALC/2+.01,(A[1]+B[1])/2);caixa(est?blu:guia,m,0,0,0,.2,CALC+.04,L+.02)}}
// ruas laterais (OpenStreetMap)
for(const r of M.ruas){const P=r.p,ac=[0];for(let i=1;i<P.length;i++)ac.push(ac[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const L=ac[ac.length-1];if(L<3)continue;
 const f=t=>{const s=t*L;let i=1;while(i<ac.length-1&&ac[i]<s)i++;const k=(s-ac[i-1])/((ac[i]-ac[i-1])||1),a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return{x:a[0]+k*(b[0]-a[0]),z:a[1]+k*(b[1]-a[1]),dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l,s}};
 const pedra=/Borges|Arduino|Presidente Vargas|Rio Branco/.test(r.n);
 faixa(pedra?mP:mA,f,Math.ceil(L/3),-r.w/2,r.w/2,-.03-(r.w%2)*.01,pedra?3.2:4);
 if(pedra||/Independ/.test(r.n)){let a=null;for(let s=0;s<=L;s+=1.5){const q=f(s/L),o=Math.abs(proj(q.x,q.z).o),ok=o>9.5&&o<95;if(ok&&a===null)a=s;if(a!==null&&(!ok||s+1.5>L)){if(s-a>3){const a0=a,b0=s,h=t=>f((a0+t*(b0-a0))/L);for(const l of[-1,1]){const e=[l*r.w/2,l*(r.w/2+2.6)].sort((x,y)=>x-y);faixa(mX,h,Math.ceil((s-a)/3),e[0],e[1],.07,3.2)}}a=null}}}}
// terreno
{const n=150,g=new T.PlaneGeometry(900,900,n,n);g.rotateX(-Math.PI/2);g.translate(40,0,130);const p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),q=proj(x,z),d=Math.max(0,Math.abs(q.o)-260);p.setY(i,alt(q.s)-.12-(Math.abs(q.o)<9?.12:0)+d*d*.0012);u.setXY(i,x/6,z/6)}
 g.computeVertexNormals();const me=new T.Mesh(g,mG);me.receiveShadow=true;cena.add(me)}
// piso de quadra (evita grama colada nas fachadas)
const mPiso=cor('#8f8a80');tre(mPiso,95,sMax,-17,17,-.075,4);tre(mPiso,-60,95,-9,17,-.075,4);
for(const[l,a,b]of[[-1,-60,20],[-1,70,242],[-1,281,sMax],[1,-60,67],[1,95.5,215],[1,232.5,312.5],[1,343,sMax]]){let o=[l*8.3,l*17];o.sort((x,y)=>x-y);tre(mPiso,a,b,o[0],o[1],.1,4)}
// ---------- fachadas ----------
const PX=52, vid='#445662';
function fachada(b,W,H,pd,fh){
 const c=cv(Math.min(2048,Math.round(W*PX)),Math.round(H*PX)),k=c.width/W,g=c.getContext('2d'),e=cv(c.width>>1,c.height>>1),ge=e.getContext('2d');
 g.scale(k,c.height/H);ge.scale(k/2,c.height/H/2);ge.fillStyle='#000';ge.fillRect(0,0,W,H);
 const Y=v=>H-v, cj=b.cj||'#f4f2ea', fr=b.friso||tom(b.cor,.88);
 const ret=(x,v,w,h,f)=>{g.fillStyle=f;g.fillRect(x,Y(v+h),w,h)};
 const luz=(x,v,w,h,p=.45)=>{if(R()<p){ge.fillStyle=R()<.7?'#e8a94c':'#d8c79a';ge.fillRect(x,Y(v+h),w,h)}};
 const sombra=(x,v,w,h)=>{g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x,Y(v+h),w,.09);g.fillRect(x,Y(v+h),.07,h)};
 const vidro=(x,v,w,h)=>{const q=g.createLinearGradient(x,Y(v+h),x+w*.6,Y(v));q.addColorStop(0,'#6d8797');q.addColorStop(.45,'#33434e');q.addColorStop(1,'#1c262d');g.fillStyle=q;g.fillRect(x,Y(v+h),w,h);g.fillStyle='rgba(255,255,255,.10)';g.beginPath();g.moveTo(x+w*.15,Y(v+h));g.lineTo(x+w*.45,Y(v+h));g.lineTo(x+w*.2,Y(v));g.lineTo(x,Y(v));g.lineTo(x,Y(v+h*.5));g.fill()};
 ret(0,0,W,H,b.cor);
 if(b.tijolo){ret(0,pd,W,H-pd,'#a9684c');g.strokeStyle='rgba(235,220,200,.45)';g.lineWidth=.018;for(let v=pd,i=0;v<H;v+=.12,i++){g.beginPath();g.moveTo(0,Y(v));g.lineTo(W,Y(v));g.stroke();for(let x=(i%2)*.14;x<W;x+=.28){g.beginPath();g.moveTo(x,Y(v));g.lineTo(x,Y(v+.12));g.stroke()}}}
 if(b.azulejo){ret(0,0,W,pd-.35,b.azulejo);g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=.015;for(let x=0;x<W;x+=.25){g.beginPath();g.moveTo(x,Y(0));g.lineTo(x,Y(pd-.35));g.stroke()}for(let v=0;v<pd-.35;v+=.25){g.beginPath();g.moveTo(0,Y(v));g.lineTo(W,Y(v));g.stroke()}}
 for(let i=0;i<W*H*7;i++){g.fillStyle=`rgba(${R()<.6?'60,50,40':'255,255,255'},${R()*.05})`;g.fillRect(R()*W,R()*H,R()*.5,R()*.35)}
 {const q=g.createLinearGradient(0,Y(0),0,Y(1.1));q.addColorStop(0,'rgba(70,60,48,.34)');q.addColorStop(1,'rgba(70,60,48,0)');g.fillStyle=q;g.fillRect(0,Y(1.1),W,1.1)}
 if(!b.azulejo&&(b.painel||[]).length===0)ret(0,0,W,.35,tom(b.cor,.72));
 for(const p of b.painel||[])ret(...p);
 if(b.quoin)for(let v=.4;v<H-.5;v+=.62)for(const x of[0,W-.55])ret(x+((v/.62|0)%2&&x?.15:0),v,(v/.62|0)%2?.4:.55,.5,fr);
 function moldura(x,v,w,h){if(b.orn>=1){ret(x-.16,v-.12,w+.32,h+.28,fr);ret(x-.26,v-.2,w+.52,.13,tom(fr,1.08))}
  if(b.orn>=2){ret(x-.3,v+h+.2,w+.6,.14,tom(fr,1.1));ret(x-.3,v+h+.15,w+.6,.05,'rgba(0,0,0,.25)');}
  if(b.orn>=3){g.fillStyle=tom(fr,.95);g.beginPath();g.ellipse(x+w/2,Y(v+h+.36),w*.32,.24,0,Math.PI,0);g.fill();g.beginPath();g.arc(x+w/2,Y(v+h+.44),.12,0,7);g.fillStyle=tom(fr,1.12);g.fill();for(const q of[x-.2,x+w+.08])ret(q,v+h-.35,.13,.5,tom(fr,.9))}}
 function janela(cx,v,w,h,est,cc){const x=cx-w/2;moldura(x,v,w,h);
  if(!b.orn)ret(x-.07,v-.07,w+.14,h+.14,tom(b.cor,.8));
  vidro(x,v,w,h);luz(x,v,w,h);sombra(x,v,w,h);g.strokeStyle=cc;g.lineWidth=.08;g.strokeRect(x+.04,Y(v+h)+.04,w-.08,h-.08);
  g.lineWidth=.045;g.beginPath();
  if(est==='vidro'){g.moveTo(cx,Y(v));g.lineTo(cx,Y(v+h))}
  if(est==='caixilho'||est==='veneziana'||est==='grade'){g.moveTo(cx,Y(v));g.lineTo(cx,Y(v+h));for(let i=1;i<4;i++){g.moveTo(x,Y(v+h*i/4));g.lineTo(x+w,Y(v+h*i/4))}}g.stroke();
  if(est==='persiana'){const p=.35+R()*.6;ret(x+.08,v+h*(1-p),w-.16,h*p-.08,'#e6e3da');g.strokeStyle='rgba(0,0,0,.14)';g.lineWidth=.02;for(let q=0;q<h*p-.1;q+=.09){g.beginPath();g.moveTo(x+.08,Y(v+h-.08-q));g.lineTo(x+w-.08,Y(v+h-.08-q));g.stroke()}}
  if(est==='grade'){g.strokeStyle='#33363a';g.lineWidth=.035;g.beginPath();for(let q=.15;q<w;q+=.18){g.moveTo(x+q,Y(v));g.lineTo(x+q,Y(v+h))}for(const q of[.25,.5,.75]){g.moveTo(x,Y(v+h*q));g.lineTo(x+w,Y(v+h*q))}g.stroke()}
  if(est==='veneziana'){for(const q of[x-w*.52,x+w*1.02]){ret(q,v,w*.5,h,cc);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.02;for(let y=.12;y<h-.08;y+=.09){g.beginPath();g.moveTo(q+.07,Y(v+y));g.lineTo(q+w*.5-.07,Y(v+y));g.stroke()}g.strokeStyle='rgba(0,0,0,.35)';g.strokeRect(q,Y(v+h),w*.5,h)}}}
 // andares
 const ups=[];
 if(b.jan!=='nenhuma')for(let f=2;f<=b.h;f++){const y=pd+(f-2)*fh;ret(0,y-.12,W,.13,fr);ret(0,y-.15,W,.04,'rgba(0,0,0,.22)');
  if(b.faixas&&b.n){const l=W/b.n;for(let i=0;i<b.n;i+=2)ret(i*l+.1,y+.1,l-.2,.75,b.faixas)}
  if(b.xj)for(const[x,p]of b.xj){p?janela(x,y+.12,.95,2.15,'caixilho',cj):janela(x,y+.8,.75,1.35,'caixilho',cj);if(p)ups.push([x,y])}
  for(let i=0;i<b.n;i++){const x=(i+.5)*W/b.n,s=(b.sac||[]).some(q=>q[0]===i&&q[1]===f),w=Math.min(1.35,W/b.n*(b.jan==='veneziana'?.45:.6));
   s?(janela(x,y+.1,Math.min(1.15,w),2.2,b.jan==='grade'?'caixilho':b.jan,cj),ups.push([x,y])):janela(x,y+.85,w,1.45,b.jan,cj)}}
 // térreo
 const T0=b.tp?b.tp.map(q=>[q[1],q[2],q[3],q[0]]):(()=>{const l=b.t||[],s=l.reduce((a,q)=>a+q[1],0),esc=Math.min(1,(W-.6)/s),gap=Math.max(.05,(W-s*esc)/(l.length+1));let x=gap;return l.map(q=>{const w=q[1]*esc,r=[q[0],w,q[2],x+w/2];x+=w+gap;return r})})();
 for(const[tp,w,cc,cx]of T0){const x=cx-w/2;
  if(tp==='vitrine'){const h=pd-1.35;if(cc)ret(x-.14,0,w+.28,h+.75,cc);ret(x-.07,.3,w+.14,h+.1,'#2b2b2b');vidro(x,.38,w,h-.05);luz(x,.38,w,h-.05,.8);
   for(let q=x+.35;q<x+w-.3;q+=.55){const a=.5+R()*.9;g.fillStyle=['#b5483a','#d9c8a0','#3f6f8c','#e6e0d2','#7b5d86','#52724f'][R()*6|0];g.globalAlpha=.75;g.fillRect(q,Y(.42+a),.22+R()*.2,a);if(a>1){g.beginPath();g.arc(q+.15,Y(.5+a+.05),.1,0,7);g.fill()}g.globalAlpha=1}
   sombra(x,.33,w,h);g.fillStyle='#d8d8d4';for(let q=1;q<Math.round(w/1.6);q++)g.fillRect(x+q*w/Math.round(w/1.6)-.025,Y(.33+h),.05,h)}
  else if(tp==='porta'){const h=2.45,o=b.orn;b.orn=Math.min(o||0,2);moldura(x,.05,w,h+.35);b.orn=o;if(!b.orn)ret(x-.1,.05,w+.2,h+.45,tom(b.cor,.75));vidro(x,.08,w,h+.3);luz(x,.08,w,h+.3,.7);const m=cc||'#5b4030';
   for(const q of[x,cx+.01]){g.strokeStyle=m;g.lineWidth=.11;g.strokeRect(q+.055,Y(.08+h)+.055,w/2-.12,h-.1);ret(q+.05,.08,w/2-.1,.75,m)}ret(x,h+.05,w,.08,m)}
  else if(tp==='janela'){janela(cx,1,w,1.6,cc?'veneziana':'caixilho',cc||cj)}
  else if(tp==='janelao'){janela(cx,.95,w,2.25,b.jan==='grade'?'grade':'caixilho',cj)}
  else if(tp==='garagem'){ret(x-.08,.04,w+.16,2.72,tom(b.cor,.7));ret(x,.04,w,2.6,cc||'#8b8e90');g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.025;for(let q=.15;q<2.6;q+=.17){g.beginPath();g.moveTo(x,Y(q));g.lineTo(x+w,Y(q));g.stroke()}g.fillStyle='#e0b64a';g.font='bold .22px Arial';g.textAlign='center';g.fillText('GARAGEM',cx,Y(1.55));g.fillText('NÃO ESTACIONE',cx,Y(1.25))}
  else if(tp==='grade'){ret(x,.04,w,2.55,'#2a2724');g.strokeStyle=cc||'#ddd8cc';g.lineWidth=.05;g.beginPath();for(let q=0;q<=w;q+=.17){g.moveTo(x+q,Y(.05));g.lineTo(x+q,Y(2.55))}g.moveTo(x,Y(1.2));g.lineTo(x+w,Y(1.2));g.stroke()}
  else if(tp==='arco'){const h=2.2;g.fillStyle=fr;g.beginPath();g.rect(x-.17,Y(h),w+.34,h);g.arc(cx,Y(h),w/2+.17,Math.PI,0);g.fill();g.save();g.beginPath();g.rect(x,Y(h),w,h-.1);g.arc(cx,Y(h),w/2,Math.PI,0);g.clip();vidro(x,0,w,h+w/2);g.strokeStyle='#4a3a2a';g.lineWidth=.06;g.strokeRect(x,Y(h),w,h);g.beginPath();g.moveTo(cx,Y(0));g.lineTo(cx,Y(h));for(let a=1;a<6;a++){g.moveTo(cx,Y(h));g.lineTo(cx-Math.cos(a*Math.PI/6)*w,Y(h)-Math.sin(a*Math.PI/6)*w)}g.stroke();g.restore();luz(x,.2,w,h-.2,.6)}
  else if(tp==='galeria'){ret(x-.15,0,w+.3,3.15,'#55524c');const q=g.createLinearGradient(x,0,x+w,0);q.addColorStop(0,'#5b3521');q.addColorStop(.28,'#2a1a12');q.addColorStop(.5,'#0f0c0a');q.addColorStop(.72,'#2a1a12');q.addColorStop(1,'#5b3521');g.fillStyle=q;g.fillRect(x,Y(3),w,3);
   g.fillStyle='#8a7a60';g.beginPath();g.moveTo(x,Y(0));g.lineTo(x+w,Y(0));g.lineTo(x+w*.62,Y(.95));g.lineTo(x+w*.38,Y(.95));g.fill();for(const[a,z]of[[.03,1],[.17,.8],[.72,.8],[.86,1]]){vidro(x+a*w,.35,w*.11,2.2*z);ge.fillStyle='#d99b45';ge.fillRect(x+a*w,Y(.35+2.2*z),w*.11,2.2*z)}}}
 for(const[t,x,v,w,h,bg,fg,es]of b.placa||[]){if(bg)ret(x,v,w,h,bg);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=`${es||''} ${h*.78}px ${es==='italic'?'"Segoe Script","Brush Script MT",cursive':'Arial, sans-serif'}`;g.fillText(t,x+w/2,Y(v+h/2),w*.95);g.textBaseline='alphabetic';if(bg||1){ge.fillStyle=bg||fg;ge.globalAlpha=.7;if(bg)ge.fillRect(x,Y(v+h),w,h);ge.globalAlpha=1}}
 if(b.num){ret(W-1.05,2.15,.72,.36,'#1f4a8a');g.fillStyle='#fff';g.font='bold .26px Arial';g.textAlign='center';g.fillText(b.num,W-.69,Y(2.24))}
 const m=mat({map:tex(c),emissiveMap:tex(e),emissive:0xffffff,emissiveIntensity:0});janelasNoite.push(m);return{m,ups}}
function telhado(tipo,mx,W,y,D,m=mT,o=.55){const h=Math.min(3.2,Math.min(W,D)*.24);let F;const a=-o,b=W+o,f=o,t=-D-o,u=(v)=>v/3;
 const q=(...p)=>p;const tr=[];const quad=(p,q,r,s)=>{tr.push(p,q,r,p,r,s)};
 if(tipo==='quatro'){const k=Math.min(W,D)/2,l=W>D?[[k,y+h,-D/2],[W-k,y+h,-D/2]]:[[W/2,y+h,-k],[W/2,y+h,-D+k]];
  if(W>D){quad([a,y,f],[b,y,f],l[1],l[0]);quad([b,y,t],[a,y,t],l[0],l[1]);tr.push([b,y,f],[b,y,t],l[1],[a,y,t],[a,y,f],l[0])}
  else{tr.push([a,y,f],[b,y,f],l[0]);quad([b,y,f],[b,y,t],l[1],l[0]);tr.push([b,y,t],[a,y,t],l[1]);quad([a,y,t],[a,y,f],l[0],l[1])}}
 else if(tipo==='frontao'){quad([a,y,t],[a,y,f],[W/2,y+h+.3,f],[W/2,y+h+.3,t]);quad([b,y,f],[b,y,t],[W/2,y+h+.3,t],[W/2,y+h+.3,f])}
 else{quad([a,y,f],[b,y,f],[b,y+h,-D/2],[a,y+h,-D/2]);quad([b,y,t],[a,y,t],[a,y+h,-D/2],[b,y+h,-D/2])}
 const p=[],uv=[];for(const v of tr){p.push(...v);uv.push(u(tipo==='frontao'?v[2]:v[0]),u(tipo==='frontao'?v[0]:v[2]))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();por(g,m,mx);return h}
const ferro=cor('#1f2022',{roughness:.5,metalness:.4}),concreto=cor('#c9c5bb');
const locais={};
for(const b of window.FACHADAS){const off=b.off||8.4,L=b.lado,A=lado(L>0?b.s[1]:b.s[0],L*off),B=lado(L>0?b.s[0]:b.s[1],L*off);
 const W=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/W,(B[1]-A[1])/W],n=[-u[1],u[0]];
 const y0=(alt(b.s[0])+alt(b.s[1]))/2+CALC-.02,pd=b.pd||3.6,fh=3.1,D=b.prof||13,plat=b.telha||b.terraco?0:(b.plat?1.1:.75),H=pd+(b.h-1)*fh+plat;
 const mx=new T.Matrix4().makeBasis(new V(u[0],0,u[1]),new V(0,1,0),new V(n[0],0,n[1])).setPosition(A[0],y0,A[1]);
 const par=cor(tom(b.cor,.94)),fri=cor(b.friso||tom(b.cor,.88));
 const{m,ups}=fachada(b,W,H,pd,fh);
 const pl=new T.Mesh(new T.PlaneGeometry(W,H),m);pl.geometry.translate(W/2,H/2,.02);pl.applyMatrix4(mx);pl.receiveShadow=true;cena.add(pl);
 caixa(par,mx,W/2,H/2-1.5,-D/2,W,H+3,D);
 // relevo: cornijas, pilastras, platibanda
 if(b.h>1||b.orn)caixa(fri,mx,W/2,H-plat-.02,.14,W+.2,.24,.34);
 if(!b.telha&&!b.terraco){caixa(fri,mx,W/2,H+.05,-.02,W+.16,.16,.42)}
 if(b.plat===2){for(let i=0;i<=8;i++)caixa(fri,mx,.3+i*(W-.6)/8,H+.35,0,.28,.5,.28);caixa(fri,mx,W/2,H+.65,0,W*.3,.95,.3)}
 if(b.plat===1&&b.orn)caixa(fri,mx,W/2,H+.45,0,W*.26,.75,.3);
 if(b.plat===3)for(let i=0;i<=2;i++)caixa(fri,mx,.35+i*(W-.7)/2,H/2+.4,.12,.6,H+.8,.4);
 if(b.pil&&b.plat!==3)for(let i=0;i<b.pil;i++)caixa(fri,mx,.25+i*(W-.5)/(b.pil-1),(b.h>1&&b.id!=='banco'&&!/Brad/.test(b.nome)?(H+pd)/2:H/2),.08,.42,(b.h>1&&b.id!=='banco'&&!/Brad/.test(b.nome)?H-pd:H),.26);
 // sacadas
 for(const[x,y]of ups){const w=b.bal==='pedra'?2.5:1.9,d=.85;caixa(b.bal==='ferro'?fri:concreto,mx,x,y+.02,d/2,w,.16,d);
  if(b.bal==='ferro'){for(let q=0;q<=12;q++)caixa(ferro,mx,x-w/2+.04+q*(w-.08)/12,y+.55,d-.04,.03,.95,.03);for(const z of[-1,1])for(let q=0;q<4;q++)caixa(ferro,mx,x+z*(w/2-.04),y+.55,d*q/4+.1,.03,.95,.03);caixa(ferro,mx,x,y+1.03,d-.04,w,.05,.06);for(const z of[-1,1]){caixa(ferro,mx,x+z*(w/2-.04),y+1.03,d/2,.05,.05,d);caixa(fri,mx,x+z*(w/2-.25),y-.2,.2,.14,.36,.4)}}
  else{caixa(concreto,mx,x,y+.55,d-.06,w,.85,.1);for(const z of[-1,1])caixa(concreto,mx,x+z*(w/2-.05),y+.55,d/2,.1,.85,d)}}
 // marquises e toldos
 if(b.marq){const h=b.marqH||.32;caixa(cor(b.marq),mx,W/2,pd-.55+h/2-.1,.85,W-.1,h,1.7);
  if(b.placaM){const c=cv(512,96),g=c.getContext('2d');g.fillStyle=b.marq;g.fillRect(0,0,512,96);g.fillStyle=b.placaM[1];g.font='bold 78px Arial';g.textAlign='center';g.fillText(b.placaM[0],256,74);const q=new T.Mesh(new T.PlaneGeometry(6,1.12),mat({map:tex(c)}));q.geometry.translate(W/2,pd-.6+h/2,1.72);q.applyMatrix4(mx);cena.add(q)}}
 const toldo=(x0,x1,c)=>{const g=new T.BoxGeometry(x1-x0,.06,1.5);g.rotateX(.42);g.translate((x0+x1)/2,pd-.75,.72);por(g,cor(c),mx);caixa(cor(tom(c,.8)),mx,(x0+x1)/2,pd-1.12,1.4,x1-x0,.2,.03)};
 if(b.toldo)toldo(.3,W-.3,b.toldo);for(const t of b.toldinho||[])toldo(...t);
 if(b.marqT){const g=new T.BoxGeometry(W-.1,.1,1.7);g.rotateX(.3);g.translate(W/2,pd-.3,.8);por(g,mT,mx)}
 // cobertura
 if(b.telha){const h=telhado(b.telha,mx,W,H,D);if(b.telha!=='quatro'){const fr=b.telha==='frontao',s=new T.Shape();fr?(s.moveTo(0,0),s.lineTo(W,0),s.lineTo(W/2,h+.25)):(s.moveTo(0,0),s.lineTo(D,0),s.lineTo(D/2,h-.05));
   if(fr)for(const z of[0,-D+.05]){const g=new T.ShapeGeometry(s);if(z)g.rotateY(Math.PI),g.translate(W,0,0);g.translate(0,H,z+.0);por(g,par,mx)}else for(const x of[.01,W-.01]){const g=new T.ShapeGeometry(s);g.rotateY(x<1?-Math.PI/2:Math.PI/2);g.translate(x,H,x<1?-D:0);por(g,cor(tom(b.cor,.94),{side:2}),mx)}}}
 else{caixa(cor('#8b8780'),mx,W/2,H-plat+.05,-D/2,W-.4,.1,D-.4)}
 if(b.terraco)for(let i=0;i<14;i++)caixa(ferro,mx,.3+i*(W-.6)/13,H+.5,-.3,.04,1,.04),i||caixa(ferro,mx,W/2,H+1,-.3,W-.6,.05,.05);
 if(b.recuo){const r=b.recuo,rh=r.h*3;caixa(cor(r.cor),mx,W*.62,H+rh/2,-7,W*.7,rh,8);for(let f=0;f<r.h;f++)for(let i=0;i<r.n;i++)caixa(cor(vid,{roughness:.2}),mx,W*.32+i*W*.2,H+1.5+f*3,-2.98,1.5,1.3,.06),caixa(concreto,mx,W*.32+i*W*.2,H+.5+f*3,-2.6,2,.8,.8)}
 // laterais de esquina
 if(b.lateral)for(const x of[-.01,W+.01])for(let f=0;f<b.h;f++)for(let i=0;i<Math.floor((D-1.5)/2.6);i++){const v=f?pd+(f-1)*fh+.85+.72:1.7;caixa(fri,mx,x,v,-1.8-i*2.6,.1,1.75,1.25);caixa(cor(vid,{roughness:.2}),mx,x,v,-1.8-i*2.6,.14,1.45,.95)}
 const pt=(a,d)=>[A[0]+u[0]*a+n[0]*d,A[1]+u[1]*a+n[1]*d];solidos.push([pt(0,.05),pt(W,.05),pt(W,-D),pt(0,-D)]);
 if(b.id)locais[b.id]={...b,sm:(b.s[0]+b.s[1])/2};
}
// ---------- casario ao fundo (contornos reais) ----------
const paleta=['#e2d6c0','#d9c4a6','#efe9dd','#c9cdc9','#dcb8a0','#d7d2a8','#cfd8da'].map(c=>mat({color:c}));const mV=mat({color:vid,roughness:.25}),mTF=mat({map:mT.map,side:T.DoubleSide});for(const m of[...paleta,mV,mTF])m.userData.semSombra=true;
for(const p of M.predios){const P=p.p,cx=P.reduce((a,q)=>a+q[0],0)/P.length,cz=P.reduce((a,q)=>a+q[1],0)/P.length,y=chao(cx,cz)-.6;
 const h=(p.l?p.l*3:[3.6,3.9,6.6,6.9,7,9.8][R()*6|0])+.6,s=new T.Shape(P.map(q=>new T.Vector2(q[0],-q[1])));const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,y,0);por(g,paleta[R()*7|0]);
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<4)continue;const ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);for(let f=0;f<Math.floor((h-.6)/3);f++)for(let k=0;k<Math.floor(l/3);k++){const t=(k+.5)/Math.floor(l/3);const m=new T.Matrix4().makeRotationY(ry);m.setPosition(a[0]+t*(b[0]-a[0]),y+2.3+f*3,a[1]+t*(b[1]-a[1]));caixa(mV,m,0,0,0,1.1,1.2,.12)}}
 if(P.length===4&&h<9){const a=P[0],b=P[1],d=P[3];let W=Math.hypot(b[0]-a[0],b[1]-a[1]),D=Math.hypot(d[0]-a[0],d[1]-a[1]);let u=[(b[0]-a[0])/W,(b[1]-a[1])/W],n=[-u[1],u[0]];let o=a;if((d[0]-a[0])*n[0]+(d[1]-a[1])*n[1]>0){o=b;u=[-u[0],-u[1]];n=[-n[0],-n[1]]}
  telhado('quatro',new T.Matrix4().makeBasis(new V(u[0],0,u[1]),new V(0,1,0),new V(n[0],0,n[1])).setPosition(o[0],y+h,o[1]),W,0,D,mTF);solidos.push(P)}}
// ---------- escola e muro com gramado (s 20-53, oeste) ----------
{for(let s=20.5;s<70.5;s+=2){const A=lado(s,-8.8),B=lado(s+2,-8.8),l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(s>60&&s<63)continue;const m=new T.Matrix4().makeRotationY(Math.atan2(B[0]-A[0],B[1]-A[1]));m.setPosition((A[0]+B[0])/2,alt(s+1),(A[1]+B[1])/2);const hm=s<53?1.9:1;
  const g=new T.BoxGeometry(.4,hm,l+.05);g.translate(0,hm/2,0);por(g,mM,m);if(s<53){for(let q=-1;q<1;q+=.25)caixa(ferro,m,0,hm+.45,q,.03,.9,.03);caixa(ferro,m,0,hm+.9,0,.04,.04,l)}solidos.push([lado(s,-8.6),lado(s+2,-8.6),lado(s+2,-9.1),lado(s,-9.1)])}
 let o=[-30,-9];tre(mG,20.5,53,o[0],o[1],1.75,6);
 const A=lado(22,-27),B=lado(52,-27),W=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/W,(B[1]-A[1])/W],n=[-u[1],u[0]],mx=new T.Matrix4().makeBasis(new V(u[0],0,u[1]),new V(0,1,0),new V(n[0],0,n[1])).setPosition(A[0],alt(38)+1.7,A[1]);
 caixa(cor('#e6dcc0'),mx,W/2,3.6,-5,W,7.2,10);for(let f=0;f<2;f++)for(let i=0;i<10;i++){caixa(cor('#f6f2e4'),mx,1.6+i*(W-3.2)/9,2+f*3.4,.02,1.5,1.9,.1);caixa(mV,mx,1.6+i*(W-3.2)/9,2+f*3.4,.06,1.2,1.6,.1)}telhado('quatro',mx,W,7.2,10)}
// muro com escada ao lado da foto (s 322-333, oeste)
for(let s=322.5;s<333;s+=1.75){const A=lado(s,-8.5),B=lado(s+1.75,-8.5),m=new T.Matrix4().makeRotationY(Math.atan2(B[0]-A[0],B[1]-A[1]));m.setPosition((A[0]+B[0])/2,alt(s),(A[1]+B[1])/2);const g=new T.BoxGeometry(.4,2,1.8);g.translate(0,1,0);por(g,mM,m)}
solidos.push([lado(322,-8.3),lado(334,-8.3),lado(334,-9),lado(322,-9)]);
// portão do Jardim (s 138-145, leste)
{const m=(s,o)=>{const p=lado(s,o),a=at(s);return new T.Matrix4().makeRotationY(Math.atan2(a.dx,a.dz)).setPosition(p[0],alt(s)+CALC,p[1])};
 for(const s of[139.2,144.2])caixa(cor('#3a2f28'),m(s,8.6),0,1.5,0,.25,3,.25);const g=new T.TorusGeometry(2.5,.09,6,24,Math.PI);g.rotateY(Math.PI/2);g.translate(0,3,0);por(g,ferro,m(141.7,8.6));
 for(let q=0;q<5;q++){const f=new T.IcosahedronGeometry(.7,1);f.translate(0,.5,0);por(f,cor('#4d7038'),m(138.8+q*1.4,q%2?13:15))}
 const c=cv(256,64),t=c.getContext('2d');t.fillStyle='#2f4a2a';t.fillRect(0,0,256,64);t.fillStyle='#f2e6c0';t.font='italic 26px Georgia';t.textAlign='center';t.fillText('Jardim Gastronômico',128,41);const q=new T.Mesh(new T.PlaneGeometry(2.6,.65),mat({map:tex(c),side:2}));q.geometry.rotateY(-Math.PI/2);q.position.set(0,0,0);q.geometry.translate(0,2.7,0);q.applyMatrix4(m(141.7,8.5));cena.add(q);
 solidos.push([lado(138,15.5),lado(145.5,15.5),lado(145.5,17),lado(138,17)])}
// ---------- mobiliário ----------
const circ=(x,z,r)=>{const p=[];for(let i=0;i<6;i++)p.push([x+Math.cos(i*Math.PI/3)*r,z+Math.sin(i*Math.PI/3)*r]);solidos.push(p)};
const mLamp=mat({color:'#f3efe2',emissive:'#ffd9a0',emissiveIntensity:0});janelasNoite.push(mLamp);mLamp.userData.k=3;
const vaso=cor('#a89f92'),folha=cor('#46682f'),flor=cor('#c23a4e'),mad=cor('#7a4528');
function poste(x,z){const y=chao(x,z)+CALC,m=new T.Matrix4().setPosition(x,y,z);const c=(r1,r2,h,v,mt=ferro)=>{const g=new T.CylinderGeometry(r1,r2,h,10);g.translate(0,v,0);por(g,mt,m)};
 c(.16,.24,.7,.35);c(.075,.12,2.7,2);c(.13,.08,.16,3.38);c(.24,.13,.52,3.72,mLamp);c(.03,.29,.24,4.08);
 caixa(ferro,m,0,2.75,0,1.2,.04,.04);for(const s of[-.5,.5]){const g=new T.SphereGeometry(.2,8,6);g.translate(s,2.45,0);por(g,folha,m);const f=new T.IcosahedronGeometry(.15,0);f.translate(s,2.6,.05);por(f,flor,m)}
 circ(x,z,.22);lamps.push([x,y+3.7,z])}
function vasao(x,z){const m=new T.Matrix4().setPosition(x,chao(x,z)+CALC,z);const g=new T.CylinderGeometry(.62,.4,.6,12);g.translate(0,.3,0);por(g,vaso,m);const f=new T.IcosahedronGeometry(.55,1);f.scale(1,1.25,1);f.translate(0,1.05,0);por(f,folha,m);for(let i=0;i<6;i++){const q=new T.IcosahedronGeometry(.11,0);q.translate(Math.cos(i)*.42,.85+(i%3)*.3,Math.sin(i)*.42);por(q,flor,m)}circ(x,z,.6)}
function banco(s,o){const p=lado(s,o),a=at(s),m=new T.Matrix4().makeRotationY(Math.atan2(a.dx,a.dz)).setPosition(p[0],alt(s)+CALC,p[1]);const l=o>0?1:-1;caixa(mad,m,0,.45,0,.5,.07,1.9);for(const z of[-.7,.7])caixa(ferro,m,0,.22,z,.45,.44,.08);circ(p[0],p[1],.55)}
const canto=(s,l)=>CAL[l].some(([a,b])=>s>a+1.5&&s<b-1.5);
for(let s=108;s<400;s+=17)for(const l of[-1,1]){const q=s+(l>0?8:0);if(canto(q,l))poste(...lado(q,l*4.9))}
for(let s=115;s<395;s+=13)for(const l of[-1,1]){const q=s+(l>0?4:0);if(canto(q,l))vasao(...lado(q,l*5))}
for(const[s,o]of[[50,9.5],[55,9.5],[60,9.5],[300,6.2],[122,6],[260,6],[215-6,-6],[296,-6],[104,8.5]])banco(s,o);
// árvores
const copas=[cor('#4f7a35'),cor('#5e8a3c'),cor('#3f6630')],tronco=cor('#5a4433');
function arvore(x,z,e=1,y){y=y??chao(x,z);const m=new T.Matrix4().makeRotationY(R()*6).scale(new V(e,e,e)).setPosition(x,y,z);const g=new T.CylinderGeometry(.16,.26,2.8,7);g.translate(0,1.4,0);por(g,tronco,m);
 for(let i=0;i<5;i++){const c=new T.IcosahedronGeometry(1.25+R()*.5,1),p=c.attributes.position;for(let k=0;k<p.count;k++){const f=1+Math.sin(p.getX(k)*9+p.getY(k)*7+p.getZ(k)*11)*.13;p.setXYZ(k,p.getX(k)*f,p.getY(k)*f*.85,p.getZ(k)*f)}c.computeVertexNormals();const a=i*1.26;c.translate(i?Math.cos(a)*1.1:0,i?3.4+R()*.7:4.4,i?Math.sin(a)*1.1:0);por(c,copas[R()*3|0],m)}}
function araucaria(x,z,e,y){const m=new T.Matrix4().makeScale(e,e,e).setPosition(x,y??chao(x,z),z);const g=new T.CylinderGeometry(.12,.28,9,6);g.translate(0,4.5,0);por(g,tronco,m);for(let i=0;i<4;i++){const c=new T.CylinderGeometry(3-i*.35,.5,.9,9);c.translate(0,6.9+i*.75,0);por(c,copas[2],m)}}
for(const[s,o,e]of[[46,10,1.5],[63,9.8,1.7],[98,9.4,1.2],[104,9.6,1.3],[111,9.3,1.1],[24,-15,1.4],[31,-20,1.2],[40,-14,1.5],[48,-19,1.3],[53,-12,1.4],[58,-10.5,.9],[326,-13,1.3],[331,-14,1.1]]){const p=lado(s,o);arvore(p[0],p[1],e);if(o>-9.5)circ(p[0],p[1],.4)}
for(let i=0;i<7;i++){const x=14-i*8,z=77;arvore(x,z,.8);circ(x,z,.3)}
for(let i=0;i<5;i++){const x=24+i*9,z=17.6;arvore(x,z,.8);circ(x,z,.3)}
for(let i=0;i<150;i++){const a=R()*6.28,d=210+R()*190,x=40+Math.cos(a)*d,z=130+Math.sin(a)*d,q=proj(x,z);if(Math.abs(q.o)<60)continue;const o=Math.max(0,Math.abs(q.o)-260),y=alt(q.s)+o*o*.0012-.4;R()<.35?araucaria(x,z,1+R()*.6,y):arvore(x,z,1.2+R(),y)}
// faixas de pedestre
const fx=mat({color:'#e9e7e0',transparent:true,opacity:.85});fx.userData.semSombra=true;
for(const s of[69,99,216,243.5,263,314])for(let o=-3.6;o<3.7;o+=1.02)tre(fx,s-1.5,s+1.5,o,o+.55,.025,3);
// ---------- Praça Loureiro da Silva ----------
const anim=[];
{const pol=[[10.4,20.2],lado(327,8.2),lado(331,8.2),lado(335,8.2),lado(339,8.2),lado(343,8.2),lado(345,21),[36.8,-25],[48.9,-22.3],[49.9,-15.8],[65.4,-14.8],[66.8,19]],yb=x=>chao(x[0],x[1]);
 const s=new T.Shape(pol.map(p=>new T.Vector2(p[0],-p[1]))),g=new T.ShapeGeometry(s);g.rotateX(-Math.PI/2);const y=alt(335)+.12;g.translate(0,y,0);const u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/3.2,p.getZ(i)/3.2);por(g,mP);
 {const h=new T.ExtrudeGeometry(s,{depth:2,bevelEnabled:false});h.rotateX(-Math.PI/2);h.translate(0,y-2.02,0);por(h,mM)}
 // cobertura em asa
 const cx=27,cz=8,w=26,d=13,nx=14,nz=7,pp=[],id=[];const alt2=(a,b)=>y+3.7+1.9*Math.pow(Math.abs(a-.45)*1.7,1.6)+.7*b;
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const a=i/nx,b=j/nz;pp.push(cx-w/2+a*w,alt2(a,b),cz+d/2-b*d)}
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const k=i*(nz+1)+j;id.push(k,k+nz+1,k+1,k+1,k+nz+1,k+nz+2)}
 const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(pp,3));cg.setAttribute('uv',new T.Float32BufferAttribute(new Array(pp.length/3*2).fill(0),2));cg.setIndex(id);cg.computeVertexNormals();
 const cm=new T.Mesh(cg,new T.MeshStandardMaterial({color:'#dfe8e4',transparent:true,opacity:.62,side:2,roughness:.4}));cena.add(cm);
 const bar=(a,b,r=.05)=>{const A=new V(...a),B=new V(...b),l=A.distanceTo(B),g=new T.CylinderGeometry(r,r,l,6);const m=new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new V(0,1,0),B.clone().sub(A).normalize()),new V(1,1,1));por(g,cor('#e8e8e4'),m)};
 const pt=(i,j)=>[pp[(i*(nz+1)+j)*3],pp[(i*(nz+1)+j)*3+1]-.06,pp[(i*(nz+1)+j)*3+2]];
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){if(i<nx)bar(pt(i,j),pt(i+1,j));if(j<nz)bar(pt(i,j),pt(i,j+1),.035);if(i<nx&&j<nz)bar(pt(i,j),pt(i+1,j+1),.03)}
 for(const i of[3,11])for(const j of[1,6]){const q=pt(i,j);bar([q[0],y,q[2]],q,.17);circ(q[0],q[2],.3)}
 // canteiro redondo com banco
 {const m=new T.Matrix4().setPosition(20,y,8);let c=new T.CylinderGeometry(3,3,.45,28);c.translate(0,.22,0);por(c,concreto,m);c=new T.CylinderGeometry(2.3,2.3,.6,24);c.translate(0,.3,0);por(c,mG,m);circ(20,8,3)}
 // quiosques de madeira
 for(const[x,z]of[[12,2],[17,-3],[22,-8]]){const m=new T.Matrix4().makeRotationY(.85).setPosition(x,y,z);caixa(cor('#a5713f'),m,0,1.1,0,2.2,2.2,2);caixa(cor('#3a281a'),m,0,1.5,1.01,1.5,.8,.05);const g=new T.ConeGeometry(2,1,4);g.rotateY(Math.PI/4);g.translate(0,2.7,0);por(g,mT,m);circ(x,z,1.35)}
 // totem verde
 {const p=lado(341,7.4),m=new T.Matrix4().makeRotationY(.8).setPosition(p[0],y,p[1]);caixa(cor('#57b32c'),m,0,1.3,0,.3,2.6,.5);caixa(cor('#57b32c'),m,0,2.9,.3,.35,.8,1.4);circ(p[0],p[1],.5)}
 // Piccola Garibaldi: a cidade em miniatura
 const px=52,pz=4,m=new T.Matrix4().setPosition(px,y,pz);caixa(mM,m,0,.4,0,17,.8,14);const gr=new T.BoxGeometry(16.6,.1,13.6);gr.translate(0,.84,0);por(gr,mG,m);solidos.push([[px-8.6,pz-7],[px+8.6,pz-7],[px+8.6,pz+7],[px-8.6,pz+7]]);
 const casa=(x,z,w,h,d,c,ry=0,tc=mT)=>{const q=new T.Matrix4().makeRotationY(ry).setPosition(px+x,y+.88,pz+z);caixa(cor(c),q,0,h/2,0,w,h,d);const n=Math.max(2,Math.round(w/.4));for(let i=0;i<n;i++)for(let f=0;f<Math.max(1,Math.round(h/.8));f++)caixa(cor('#27508f'),q,-w/2+(i+.5)*w/n,.38+f*.7,d/2+.01,w/n*.4,.32,.03);telhado('quatro',new T.Matrix4().copy(q).multiply(new T.Matrix4().makeTranslation(-w/2,h,d/2)),w,0,d,tc,.1)};
 casa(3.6,3.6,2.6,1.3,1.2,'#f4f4f2');casa(-4.5,3.9,2,1,1.1,'#e9c4a5');casa(-1.4,-3.8,1.6,1.5,1.2,'#d98b74',.2);casa(4.8,-3.6,1.8,1.1,1.3,'#ecdca6',-.2);casa(-5.4,-2.6,1.5,1,1.2,'#bcd0c2',.5);casa(.6,.6,1.4,1.4,1.1,'#f0e6cf',.1);
 {const q=new T.Matrix4().setPosition(px+1.8,y+.88,pz-.9);caixa(cor('#e8dfc8'),q,0,.9,0,1,1.8,1.6);caixa(cor('#e8dfc8'),q,0,1.5,.9,.6,3,.6);const g=new T.ConeGeometry(.45,1.1,4);g.rotateY(.785);g.translate(0,3.5,.9);por(g,cor('#7d8a90'),q)}
 // trilho e trenzinho
 const tr=new T.TorusGeometry(1,.02,4,60);tr.rotateX(Math.PI/2);tr.scale(6.9,1,5.4);tr.translate(0,.93,0);por(tr,ferro,m);const tr2=new T.TorusGeometry(1,.02,4,60);tr2.rotateX(Math.PI/2);tr2.scale(6.65,1,5.15);tr2.translate(0,.93,0);por(tr2,ferro,m);
 const vag=['#26396e','#2a2a2a','#a92f2a','#e0b01f'].map((c,i)=>{const q=new T.Group(),b=new T.Mesh(new T.BoxGeometry(.32,.32,.72),mat({color:c}));b.position.y=.25;q.add(b);if(!i){const h=new T.Mesh(new T.CylinderGeometry(.06,.09,.25,8),mat({color:'#111'}));h.position.set(0,.5,.22);q.add(h)}cena.add(q);return q});
 anim.push(t=>vag.forEach((q,i)=>{const a=t*.32-i*.125,x=Math.cos(a)*6.78,z=Math.sin(a)*5.28;q.position.set(px+x,y+.88,pz+z);q.rotation.y=Math.atan2(-Math.sin(a)*6.78,Math.cos(a)*5.28)}));
 const rg=new T.Group();for(let i=0;i<8;i++){const a=i*Math.PI/4,h=new T.Mesh(new T.BoxGeometry(.03,1.6,.03),mat({color:'#ddd'}));h.rotation.z=a;rg.add(h);const c=new T.Mesh(new T.BoxGeometry(.18,.16,.18),mat({color:['#d33','#e8b020','#27a','#3a5'][i%4]}));c.position.set(Math.cos(a)*.8,Math.sin(a)*.8,0);rg.add(c)}const aro=new T.Mesh(new T.TorusGeometry(.8,.025,5,28),mat({color:'#eee'}));rg.add(aro);rg.position.set(px-1.8,y+1.95,pz+3.2);cena.add(rg);anim.push(t=>rg.rotation.z=t*.5)}
// placa de rua
function placaRua(s,o,txt){const p=lado(s,o),a=at(s),y=chao(...p);const c=cv(512,120),g=c.getContext('2d');g.fillStyle='#17479e';g.fillRect(0,0,512,120);g.strokeStyle='#fff';g.lineWidth=6;g.strokeRect(8,8,496,104);g.fillStyle='#fff';g.font='bold 42px Arial';g.textAlign='center';g.fillText(txt,256,75,470);
 const m=new T.Mesh(new T.PlaneGeometry(1.7,.4),mat({map:tex(c),side:2}));m.position.set(p[0],y+2.75,p[1]);m.rotation.y=Math.atan2(-a.dx,-a.dz);cena.add(m);const q=new T.Matrix4().setPosition(p[0],y,p[1]);caixa(cor('#777'),q,0,1.5,0,.07,3,.07);circ(p[0],p[1],.15)}
placaRua(68,5,'AV. INDEPENDÊNCIA');placaRua(214,5,'AV. RIO BRANCO');placaRua(241.5,-5,'R. ARDUÍNO D’ARRIGO');placaRua(281.5,-5,'R. BORGES DE MEDEIROS');placaRua(311.5,5,'AV. PRES. VARGAS');placaRua(20,-5,'R. BUARQUE DE MACEDO');
// ---------- carros ----------
const mRoda=cor('#181818'),mVid=cor('#1a242b',{roughness:.15,metalness:.3}),mFar=mat({color:'#fff8e0',emissive:'#fff0c0',emissiveIntensity:0});janelasNoite.push(mFar);mFar.userData.k=2;const mLan=cor('#b01a1a');
function carroGeos(alto){const e=(pts,w,x=0)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2});g.translate(0,0,-w/2);g.rotateY(-Math.PI/2);return g.toNonIndexed()};
 const a=alto?.22:0;const corpo=e([[-2,.35],[2,.35],[2.02,.72],[1.75,.86+a*.4],[.95,.95+a*.5],[-1.75,.98+a*.6],[-2.02,.85]],1.6);const teto=e([[-1.45,1.42+a],[.1,1.44+a],[.15,1.5+a],[-1.4,1.48+a]],1.28);const vd=e([[-1.72,.95],[.98,.95],[.18,1.44+a],[-1.45,1.44+a]],1.36);
 const w=[];for(const z of[-1.25,1.28])for(const x of[-.78,.78]){const c=new T.CylinderGeometry(.33,.33,.22,14);c.rotateZ(Math.PI/2);c.translate(x,.33,z);w.push(c.toNonIndexed())}
 const f=[-.55,.55].map(x=>{const b=new T.BoxGeometry(.36,.14,.06);b.translate(x,.72,2.06);return b.toNonIndexed()}),l=[-.6,.6].map(x=>{const b=new T.BoxGeometry(.28,.16,.06);b.translate(x,.8,-2.07);return b.toNonIndexed()});
 return{corpo:merge([corpo,teto]),vd,w:merge(w),f:merge(f),l:merge(l)}}
const GC=[carroGeos(0),carroGeos(1)];
function carro(c,alto){const q=GC[alto?1:0],g=new T.Group(),pt=cor(c,{roughness:.35,metalness:.25});for(const[a,m]of[[q.corpo,pt],[q.vd,mVid],[q.w,mRoda],[q.f,mFar],[q.l,mLan]]){const k=new T.Mesh(a,m);k.castShadow=true;g.add(k)}return g}
const CC=['#e9e9e7','#b9bcbf','#8e1f1c','#2b2d30','#3c4a63','#d9d7cf','#7c8589','#efefef'];
const est=[];for(let s=116;s<238;s+=5.6)if(R()<.72)est.push([s,-3]);for(let s=238;s<308;s+=5.6)if(R()<.72&&!(s>240&&s<245))est.push([s,3]);for(let s=346;s<395;s+=6)if(R()<.6)est.push([s,3]);
for(const[s,o]of est){const c=carro(CC[R()*8|0],R()<.4),p=lado(s,o),a=at(s);c.position.set(p[0],alt(s),p[1]);c.rotation.y=Math.atan2(a.dx,a.dz);c.rotation.x=0;c.updateMatrixWorld(true);c.children.forEach(k=>por(k.geometry.clone(),k.material,k.matrixWorld));solidos.push([lado(s-2.05,o-.88),lado(s+2.05,o-.88),lado(s+2.05,o+.88),lado(s-2.05,o+.88)])}
// serra ao fundo
{const cs=['#5d7a63','#6f8a7c','#8aa098'];cs.forEach((c,i)=>{const r=430+i*90,p=[],n=120;for(let k=0;k<=n;k++){const a=k/n*6.2832,h=26+i*20+Math.sin(a*5+i)*13+Math.sin(a*13+i*2)*7+Math.sin(a*29)*3;p.push(40+Math.cos(a)*r,-20,130+Math.sin(a)*r,40+Math.cos(a)*r,h,130+Math.sin(a)*r)}const id=[];for(let k=0;k<n;k++){const a=k*2;id.push(a,a+1,a+2,a+1,a+3,a+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,side:2,fog:false}));m.userData.cor=c;cena.add(m);anim['serra']=(anim['serra']||[]).concat(m)})}
fechar();
// ---------- colisão ----------
const sol=solidos.map(P=>{const cx=P.reduce((a,p)=>a+p[0],0)/P.length,cz=P.reduce((a,p)=>a+p[1],0)/P.length;return{P,cx,cz,r:Math.max(...P.map(p=>Math.hypot(p[0]-cx,p[1]-cz)))}});
function colidir(x,z,r){let hit=0,nx=0,nz=0;for(const q of sol){const ex=x-q.cx,ez=z-q.cz;if(ex*ex+ez*ez>(q.r+r)**2)continue;let dn=1e9,bx,bz,den=false;const P=q.P;
  for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],vx=b[0]-a[0],vz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz||1))),px=a[0]+t*vx,pz=a[1]+t*vz,d=Math.hypot(x-px,z-pz);if(d<dn){dn=d;bx=px;bz=pz}if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])den=!den}
  if(den||dn<r){let ux=x-bx,uz=z-bz,l=Math.hypot(ux,uz)||1e-6;ux/=l;uz/=l;if(den){ux=-ux;uz=-uz;x=bx+ux*r;z=bz+uz*r}else{x=bx+ux*r;z=bz+uz*r}hit=1;nx=ux;nz=uz}}
 return{x,z,hit,nx,nz}}
function altura(x,z){const q=proj(x,z),o=Math.abs(q.o);let y=alt(q.s);if(o>RUA&&canto2(q.s,q.o))y+=CALC;return y}
const canto2=(s,o)=>CAL[o<0?-1:1].some(([a,b])=>s>=a&&s<=b);
return{at,pos,lado,proj,alt,altura,colidir,locais,lamps,janelasNoite,anim,carro,CC,RUA,CALC,sMin,sMax,mat,cor,canto2,sol};
};
