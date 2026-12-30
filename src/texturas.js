import * as T from 'three';
import { RUIDO, wetGLSL, wetU } from './wet.js';

// Texturas e materiais da Rua Buarque de Macedo, do Gariba City (js/texturas.js): relevo do calçamento, buracos, reboco, interiores das lojas e luz dos postes.
// Tudo é feito por código, nada vem de arquivo de imagem. O que é daqui: umidade e poças (wet.js), oclusão (ao.js), névoa ao sol e a hora do jogo (live.js).
export const NOITE = { value: 0 }; // 0 de dia, 1 com os postes acesos
const LUZ = .36; // brilho de letreiros e lâmpadas: aqui a imagem não tem o mapa de tons do Gariba City, e o que passa de 1,25 já ganha halo
const acesos = []; // materiais que acendem à noite; userData.k = força
/** lamps, dim: 0 a 1, de live.js (postes acesos; dia escuro). */
export function acende(lamps, dim) { NOITE.value = lamps; for (const m of acesos) m.emissiveIntensity = m.userData.k * LUZ * Math.max(lamps, dim * .8); }

// ---------- ruído que se repete sem emenda ----------
let sem=20250917;const R=()=>{sem=(sem*16807)%2147483647;return sem/2147483647}; // sorteio próprio, para não mexer no da cidade
const PM=new Uint8Array(512);{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=R()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PM[i]=p[i&255]}
const DX=new Float32Array(16),DY=new Float32Array(16);for(let i=0;i<16;i++){DX[i]=Math.cos(i*Math.PI/8);DY[i]=Math.sin(i*Math.PI/8)}
const mod=(a,n)=>((a%n)+n)%n,lim=(v,a=0,b=1)=>v<a?a:v>b?b:v,degrau=(a,b,v)=>{v=lim((v-a)/(b-a));return v*v*(3-2*v)};
// ruído de gradiente (Perlin) com período p, em células; vai de -1 a 1
function ruido(x,y,p,s=0){const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y;let a=X%p,b=Y%p;if(a<0)a+=p;if(b<0)b+=p;const a1=a+1===p?0:a+1,b1=b+1===p?0:b+1,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
 const A=PM[(a+s)&255],B=PM[(a1+s)&255],h0=PM[(A+b)&255]&15,h1=PM[(B+b)&255]&15,h2=PM[(A+b1)&255]&15,h3=PM[(B+b1)&255]&15;
 const n0=DX[h0]*fx+DY[h0]*fy,n1=DX[h1]*(fx-1)+DY[h1]*fy,n2=DX[h2]*fx+DY[h2]*(fy-1),n3=DX[h3]*(fx-1)+DY[h3]*(fy-1);
 const q=n0+u*(n1-n0);return(q+v*(n2+u*(n3-n2)-q))*1.45}
// soma de oitavas (fBm); u e v de 0 a 1 cobrem um ladrilho
function fbm(u,v,p,o,s=0){let r=0,a=.5;for(let i=0;i<o;i++){r+=a*ruido(u*p,v*p,p,s+i*37);p*=2;a*=.5}return r}
// células (Worley): preenche W com distância ao grão mais perto, ao segundo e o sorteio do grão
const W={a:0,b:0,id:0},GR=[];
function celulas(u,v,n,s=0){let g=GR[s];if(!g||g.n!==n){g=GR[s]=new Float32Array(n*n*3);g.n=n;for(let i=0;i<g.length;i++)g[i]=R()}
 const x=u*n,y=v*n,X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y;let a=9,b=9,id=0,m=(Y-1)%n;if(m<0)m+=n;let k0=(X-1)%n;if(k0<0)k0+=n;
 for(let j=-1;j<2;j++){let k=k0;const l=m*n;for(let i=-1;i<2;i++){const q=(l+k)*3,dx=i+g[q]-fx,dy=j+g[q+1]-fy,d=dx*dx+dy*dy;if(d<a){b=a;a=d;id=g[q+2]}else if(d<b)b=d;if(++k===n)k=0}if(++m===n)m=0}
 W.a=Math.sqrt(a);W.b=Math.sqrt(b);W.id=id}
// ---------- do mapa de altura para cor, relevo e brilho ----------
const O={h:0,r:0,g:0,b:0,q:.9}; // altura (m), cor (0-255) e aspereza de um ponto
const tx=(d,w,srgb,ch=T.RGBAFormat)=>{const t=new T.DataTexture(d,w,w,ch,T.UnsignedByteType);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};
// n: pixels; met: metros por ladrilho; (u0,v0,parte): recorte do ladrilho; f preenche O; prof: faixa de altura guardada no alfa do relevo
function gerar(n,met,f,{u0=0,v0=0,parte=1,forca=1,raio=.05,sombra=9,prof=null}={}){const mg=parte<1?24:0,N=n+mg*2,px=met*parte/n,H=new Float32Array(N*N),C=new Uint8Array(N*N*3),Q=new Uint8Array(N*N);
 for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){f(u0+(x-mg+.5)/n*parte,v0+(y-mg+.5)/n*parte);H[i]=O.h;C[i*3]=lim(O.r,0,255);C[i*3+1]=lim(O.g,0,255);C[i*3+2]=lim(O.b,0,255);Q[i]=lim(O.q)*255}
 const ix=mg?v=>lim(v,0,N-1):v=>mod(v,N);
 // média da vizinhança: o que está abaixo dela fica na sombra
 const r=Math.max(1,Math.round(raio/px)),A=new Float32Array(N*N),B=new Float32Array(N*N),k=1/(2*r+1);
 for(let y=0;y<N;y++){let s=0;for(let i=-r;i<=r;i++)s+=H[y*N+ix(i)];for(let x=0;x<N;x++){A[y*N+x]=s*k;s+=H[y*N+ix(x+r+1)]-H[y*N+ix(x-r)]}}
 for(let x=0;x<N;x++){let s=0;for(let i=-r;i<=r;i++)s+=A[ix(i)*N+x];for(let y=0;y<N;y++){B[y*N+x]=s*k;s+=A[ix(y+r+1)*N+x]-A[ix(y-r)*N+x]}}
 const cor=new Uint8Array(n*n*4),nor=new Uint8Array(n*n*4),rug=new Uint8Array(n*n*2),e=forca/(2*px),[p0,p1]=prof||[0,1];
 for(let y=0,o=0;y<n;y++)for(let x=0;x<n;x++,o++){const X=x+mg,Y=y+mg,i=Y*N+X,h=H[i],dx=(H[Y*N+ix(X-1)]-H[Y*N+ix(X+1)])*e,dy=(H[ix(Y-1)*N+X]-H[ix(Y+1)*N+X])*e,l=1/Math.hypot(dx,dy,1),s=lim(1-(B[i]-h)*sombra,.3,1.12);
  cor[o*4]=lim(C[i*3]*s,0,255);cor[o*4+1]=lim(C[i*3+1]*s,0,255);cor[o*4+2]=lim(C[i*3+2]*s,0,255);cor[o*4+3]=255;
  nor[o*4]=(dx*l*.5+.5)*255;nor[o*4+1]=(dy*l*.5+.5)*255;nor[o*4+2]=(l*.5+.5)*255;nor[o*4+3]=lim((h-p0)/(p1-p0))*255;rug[o*2]=255;rug[o*2+1]=Q[i]}
 return{map:tx(cor,n,1),normalMap:tx(nor,n),roughnessMap:tx(rug,n,0,T.RGFormat)}}
// ---------- terra, cascalho e poça do fundo dos buracos ----------
const FUNDO={h:0,r:0,g:0,b:0,q:1};
function fundo(u,v,met,base,agua,tom){const e=met/3.2,n1=Math.round(46*e),n2=Math.round(120*e),t=fbm(u,v,Math.round(9*e),4,60);celulas(u,v,n1,5);const c1=W.id,p=c1>.62?lim(1-W.a*(1.6+(c1*37%1)*1.5)):0;celulas(u,v,n2,6);const g=lim(1-W.a*1.7),c2=W.id;
 let h=base+t*.022+p*.02+g*.006,k=.78+t*.5+g*.12+(c2-.5)*.26;FUNDO.r=tom[0]*k;FUNDO.g=tom[1]*k;FUNDO.b=tom[2]*k;if(p>.12){const w=58+(c1*91%1)*62,f=lim(p*4);FUNDO.r+=(w*1.04-FUNDO.r)*f;FUNDO.g+=(w*.97-FUNDO.g)*f;FUNDO.b+=(w*.88-FUNDO.b)*f}FUNDO.q=.97;
 const m=degrau(agua+.028,agua,h);if(m>0){const z=1-m*.5;FUNDO.r*=z;FUNDO.g*=z;FUNDO.b*=z;FUNDO.q-=m*.45}
 if(h<agua){const f=degrau(agua,agua-.02,h);h=agua;FUNDO.r+=(30-FUNDO.r)*f;FUNDO.g+=(27-FUNDO.g)*f;FUNDO.b+=(23-FUNDO.b)*f;FUNDO.q=.05}FUNDO.h=h}
const usaFundo=k=>{O.h=FUNDO.h;O.r+=(FUNDO.r-O.r)*k;O.g+=(FUNDO.g-O.g)*k;O.b+=(FUNDO.b-O.b)*k;O.q+=(FUNDO.q-O.q)*k};
// distância ao centro do buraco (1 = borda), com contorno irregular
function dist(u,v,F,met){const x=(u-F.u)*met,y=(v-F.v)*met;return Math.hypot(x,y*(F.y||1))/F.r+fbm(u,v,F.p||10,3,90)*.55}
// ---------- paralelepípedo: 16 fiadas de 10 pedras em 3,2 m ----------
const MP=3.2,PD=[];for(let i=0;i<160;i++)PD.push([R(),R(),R()*2-1,R()*2-1,R(),R(),R()]);const FI=[];for(let i=0;i<16;i++)FI.push(R()*2-1);
function pedra(u,v,F){const ru=fbm(u,v,24,3,7),uu=u+ruido(u*7,v*7,7,11)*.0034,vv=v+ruido(u*6,v*6,6,23)*.0036,L=vv*16,j=Math.floor(L),f=mod(j,16),K=uu*10+(f&1)*.49+FI[f]*.07,c=Math.floor(K),x=(K-c-.5)*.32,y=(L-j-.5)*.2,P=PD[f*10+mod(c,10)];
 // junta de areia, com musgo em algumas manchas
 const ar=ruido(u*150,v*150,150,3),mu=degrau(.02,.3,fbm(u,v,3,3,41));O.h=.004+ar*.0025+ru*.004;const t=.82+ar*.22+ru*.4;O.r=(84-mu*16)*t;O.g=(78+mu*1)*t;O.b=(68-mu*23)*t;O.q=.97;
 let nivel=P[1]*.011,ix=P[2]*.035,iy=P[3]*.05,some=0,d=9;
 if(F){d=dist(u,v,F,MP);const cx=(u-F.u)*MP-x,cy=(v-F.v)*MP-y,q=Math.hypot(cx,cy*(F.y||1))/F.r+(P[4]-.5)*.5;if(q<1)some=1;else if(q<1.75){const w=(1.75-q)/.75;nivel-=w*.022*P[5];const l=Math.hypot(cx,cy)||1;ix+=cx/l*w*.14*(P[6]-.1);iy+=cy/l*w*.18*(P[6]-.1)}}
 if(!some){const hx=.153-P[4]*.011,hy=.0935-P[5]*.008,rc=.036,qx=Math.abs(x)-hx+rc,qy=Math.abs(y)-hy+rc,sd=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-rc+ruido(u*70,v*70,70,31)*.0045;
  if(sd<.003){const e=lim((.003-sd)/.042),k=1-(1-e)*(1-e)*(1-e),gr=ruido(u*220,v*220,220,17),md=fbm(u,v,40,3,53);O.h+=k*(.03+nivel+x*ix+y*iy+md*.007+gr*.0012);
   const m=lim((.003-sd)/.007),w=(98+P[0]*46)*(.86+k*.2+md*.34+gr*.07),q=P[6]*7-2;O.r+=(w+q-O.r)*m;O.g+=(w*.985-O.g)*m;O.b+=(w*.965-q-O.b)*m;O.q+=(.8-k*.17+md*.3-P[1]*.08-O.q)*m}}
 if(F){const po=degrau(1.35,.25,d);if(some||d<1){const h0=O.h;fundo(u,v,MP,-.012-.085*po,F.agua,[104,84,62]);if(some||FUNDO.h>h0)usaFundo(1)}
  // terra espalhada em volta e uma pedra solta
  else if(d<1.9&&O.h<.02+ru*.02){const k=(1.9-d)*.7;O.r+=(98-O.r)*k;O.g+=(80-O.g)*k;O.b+=(60-O.b)*k}
  if(F.solta){const[sx,sy,sa]=F.solta,X=(u-F.u)*MP-sx,Y=(v-F.v)*MP-sy,cs=Math.cos(sa),sn=Math.sin(sa),qx=Math.abs(X*cs+Y*sn)-.1,qy=Math.abs(-X*sn+Y*cs)-.05,s=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-.03+ruido(u*70,v*70,70,31)*.005;if(s<0){const e=lim(-s/.03),k=1-(1-e)*(1-e),w=122*(.85+k*.2+fbm(u,v,40,3,53)*.4);O.h=Math.max(O.h,-.045+k*.058+X*.12);O.r=w;O.g=w*.97;O.b=w*.93;O.q=.7}}}}
// ---------- ladrilho da calçada: 8 x 8 em 3,2 m ----------
const LD=[];for(let i=0;i<64;i++)LD.push([R(),R(),R()*2-1,R()*2-1,R(),R()]);
function ladrilho(u,v,F){const L=u*8,M=v*8,a=Math.floor(L),b=Math.floor(M),x=(L-a-.5)*.4,y=(M-b-.5)*.4,ia=mod(a,8),ib=mod(b,8),P=LD[ib*8+ia],t=fbm(u,v,5,4,12),gr=ruido(u*260,v*260,260,19),md=fbm(u,v,36,3,27);
 O.h=-.004+gr*.0015;O.r=70+t*30;O.g=66+t*30;O.b=58+t*26;O.q=.97;const sd=Math.max(Math.abs(x),Math.abs(y))-.1965+ruido(u*50,v*50,50,5)*.0018;let d=9;if(F)d=dist(u,v,F,MP);
 if(sd<0){const k=lim(-sd/.007),w=((ia+ib)%2?158:126)*(1+t*.24+md*.22+gr*.06)+(P[0]-.5)*18;let h=.004+k*.004+P[1]*.004+x*P[2]*.018+y*P[3]*.018+md*.0016+gr*.0006,z=1;
  // alguns quebrados ao meio
  if(P[4]>.86){const q=Math.abs(x*Math.cos(P[5]*3)+y*Math.sin(P[5]*3)+ruido(u*30,v*30,30,8)*.03);if(q<.0035){h-=.006;z=.5}}
  O.h=h;O.r=w*z;O.g=w*.98*z;O.b=w*.945*z;O.q=.86+md*.2-P[0]*.1;const s=lim(1+sd/.03);O.r-=s*s*16;O.g-=s*s*16;O.b-=s*s*17}
 if(F){const cx=(u-F.u)*MP-x,cy=(v-F.v)*MP-y,q=Math.hypot(cx,cy)/F.r+(P[4]-.5)*.35;if((q<.95&&d<1.7)||d<.72){fundo(u,v,MP,-.026-.02*degrau(1.3,.3,d),F.agua,[136,117,90]);usaFundo(1)}}}
// ---------- pisos e as versões com buraco ----------
/** Piso da rua e da calçada: { pedra, calcada, furos: { pedra, calcada } }. Demora perto de 1,5 s: chamar uma vez só. */
export function criarPisos() {
  const piso = (f, o) => gerar(1024, MP, f, o), pedras = piso(pedra, { forca: 1.15, raio: .04, sombra: 9 }), ladrilhos = piso(ladrilho, { forca: 1, raio: .03, sombra: 18 });
  // cada variante cobre meio ladrilho e encaixa no desenho do piso em volta. r em metros; agua: nível da poça
  const furo = (f, prof, F, forca, sombra) => { const o = { u0: F.u - .25, v0: F.v - .25, parte: .5, prof, forca, sombra, raio: .04 }, g = gerar(384, MP, (u, v) => f(u, v, F), o); for (const t of Object.values(g)) t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return { ...g, u0: mod(o.u0, 1), v0: mod(o.v0, 1), met: MP, tam: MP * .5, prof: prof[1] - prof[0] }; };
  const m = (o, k) => mat({ map: o.map, normalMap: o.normalMap, roughnessMap: o.roughnessMap, roughness: 1 }, { piso: true, ...k });
  const F = { pedra: [{ u: .36, v: .41, r: .42, agua: -.062, solta: [.3, -.38, .5] }, { u: .7, v: .72, r: .47, y: 1.25, agua: -.06 }, { u: .55, v: .2, r: .33, y: .8, agua: -.2, solta: [-.05, .04, 1.1] }].map(q => furo(pedra, [-.115, .036], q, 1.15, 9)), calcada: [{ u: .4375, v: .4375, r: .4, agua: -.2 }].map(q => furo(ladrilho, [-.06, .009], q, 1, 12)) };
  const furos = Object.fromEntries(Object.entries(F).map(([k, l]) => [k, l.map(o => ({ ...o, m: Object.assign(m(o, { buraco: o.prof / o.tam }), { polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 }) }))]));
  return { pedra: Object.assign(m(pedras), { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), calcada: Object.assign(m(ladrilhos), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), furos };
}
// ---------- reboco e manchas (usados pelos prédios e pelo chão em escala grande) ----------
// tDet, 2 m: R cor, G aspereza, B e A inclinação.  tMac: R e B manchas suaves, G rachaduras, A escorridos
const tDet=(()=>{const n=512,H=new Float32Array(n*n),D=new Uint8Array(n*n*4);for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const u=x/n,v=y/n,b=fbm(u,v,6,4,3),f=ruido(u*128,v*128,128,14)*.5+ruido(u*200,v*200,200,29)*.5,q=Math.abs(ruido(u*9+b*.8,v*24+b*.8,24,44));H[i]=b*.0055+f*.0012-degrau(.09,0,q)*.0011;celulas(u,v,40,9);const furinho=W.id>.86?lim(1-W.a*4.5):0;H[i]-=furinho*.004;D[i*4]=lim(.5+b*.3+f*.12-furinho*.3)*255;D[i*4+1]=lim(.5+b*.4+f*.2)*255}
 const e=n/2/2;for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){D[i*4+2]=lim(.5+(H[y*n+mod(x-1,n)]-H[y*n+mod(x+1,n)])*e*1.6)*255;D[i*4+3]=lim(.5+(H[mod(y-1,n)*n+x]-H[mod(y+1,n)*n+x])*e*1.6)*255}return tx(D,n)})();
const tMac=(()=>{const n=512,D=new Uint8Array(n*n*4);for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const u=x/n,v=y/n;D[i*4]=lim(.5+fbm(u,v,5,5,1)*.85)*255;D[i*4+2]=lim(.5+fbm(u,v,4,5,66)*.85)*255;
  const du=u+fbm(u,v,10,4,20)*.07,dv=v+fbm(u,v,10,4,58)*.07;celulas(du,dv,5,10);D[i*4+1]=degrau(.013,.001,(W.b-W.a)*(.55+W.id))*degrau(-.05,.18,fbm(u,v,4,2,83))*255;D[i*4+3]=lim(.5+(ruido(u*90,v*3,90,6)*.5+ruido(u*34,v*2,34,16)*.5)*.9)*255}return tx(D,n)})();
// ---------- luz dos postes: cada pixel consulta os 4 postes que mais o iluminam ----------
const U={uNoite:NOITE,tDet:{value:tDet},tMac:{value:tMac},tGrade:{value:null},tPoste:{value:null},uGrade:{value:new T.Vector4()},uLuz:{value:[new T.Color('#ffd09a').multiplyScalar(44),new T.Color('#ffd9b0').multiplyScalar(72)]}};
const ALC=[19,24]; // alcance (m): lampião e poste alto
/** L: [x, y, z, tipo] de cada lâmpada (0 lampião, 1 poste alto); área em metros. */
export function postes(L,x0,z0,w,h){const cel=3,nx=Math.ceil(w/cel),nz=Math.ceil(h/cel),D=new Float32Array(nx*nz*4).fill(-1),P=new Float32Array(L.length*4);L.forEach((l,i)=>P.set(l,i*4));
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+(i+.5)*cel,z=z0+(j+.5)*cel,c=[];L.forEach((l,k)=>{const d=Math.hypot(l[0]-x,l[2]-z),t=l[3];if(d<ALC[t]+cel*.71)c.push([(t?2:1)*(1-d/(ALC[t]+cel))/(d*d+16),k])});c.sort((a,b)=>b[0]-a[0]).slice(0,4).forEach((q,k)=>D[(j*nx+i)*4+k]=q[1])}
 const f=(d,w,h)=>{const t=new T.DataTexture(d,w,h,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t};U.tGrade.value=f(D,nx,nz);U.tPoste.value=f(P,L.length,1);U.uGrade.value.set(x0,z0,1/(nx*cel),1/(nz*cel))}
/** Uniformes da cidade que estes materiais usam: { uOcc, uGround, uRect, uGrid, uLamps, uSunDir, uScatter } de world.js. */
export const daCidade=u=>Object.assign(U,u);

// ---------- efeitos nos materiais ----------
const CH=T.ShaderChunk,troca=(s,a,b)=>{if(!s.includes(a))throw new Error('shader do Three.js mudou; revise src/texturas.js: '+a);return s.replace(a,()=>b)};
const VERT='varying vec3 vPM,vNM;\n#ifdef LISO\nattribute vec2 aRM;varying vec2 vRM;\n#endif\n#ifdef INTERIOR\nvarying vec2 vIn;\n#endif\n#include <common>',VERT2='#include <project_vertex>\nvPM=(modelMatrix*vec4(transformed,1.)).xyz;vNM=mat3(modelMatrix)*objectNormal;\n#ifdef LISO\nvRM=aRM;\n#endif\n#ifdef INTERIOR\nvIn=uv;\n#endif';
const PARS=`varying vec3 vPM,vNM;
uniform sampler2D tDet,tMac,uOcc,uGround;uniform highp sampler2D tGrade,tPoste;uniform vec4 uGrade,uRect;uniform vec2 uGrid;uniform vec3 uLuz[2],uSunDir;uniform float uNoite,uScatter;
#ifdef LISO
varying vec2 vRM;
#endif
#ifdef BURACO
uniform float uProf;
#endif
#ifdef INTERIOR
varying vec2 vIn;uniform sampler2D iF,iL,iP,iT,iM,iN;uniform vec3 iDim,iZ;uniform float iK;
#endif
#include <common>`;
// reboco: manchas grandes, escorridos, rachaduras e grão fino com relevo; o vidro (liso) fica de fora
const PAREDE=`#include <normal_fragment_maps>
#ifdef PAREDE
{vec3 nw=normalize(vNM);float vt=step(abs(nw.y),.7),pn=1.-smoothstep(.0,.004,dot(fwidth(vNM),vec3(1.)));vec3 tW=vt<.5?vec3(1.,0.,0.):pn>.5?normalize(vec3(-nw.z,0.,nw.x)):vec3(.7071,0.,.7071);vec3 bW=vt>.5?vec3(0.,1.,0.):vec3(0.,0.,1.);vec2 q=vec2(dot(vPM,tW),dot(vPM,bW));
vec4 d=texture2D(tDet,q*.5),g=texture2D(tMac,q*.083),e=texture2D(tMac,vec2(q.x*.19,q.y*.07));
float mk=smoothstep(.32,.7,roughnessFactor)*PAREDE,pl=step(abs(nw.y),.01)*pn; // pl: só parede plana e em pé escorre e racha
float suj=smoothstep(.45,.9,g.r)*.2+pl*smoothstep(.52,.88,e.a)*smoothstep(.42,.75,g.b)*.28;
vec3 c=diffuseColor.rgb*(1.+(d.r-.5)*.62+(g.b-.5)*.3);c*=mix(vec3(1.),vec3(.52,.47,.4),suj);c*=1.-pl*g.g*smoothstep(.5,.66,g.b)*.42;
diffuseColor.rgb=mix(diffuseColor.rgb,c,mk);roughnessFactor=clamp(roughnessFactor+(d.g-.5)*.3*mk,.05,1.);
normal=normalize(normal+(viewMatrix*vec4(tW*(d.b-.5)+bW*(d.a-.5),0.)).xyz*1.25*mk);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.82)*1.1;}
#endif`;
// piso: variação em escala grande (quebra a repetição do ladrilho) e umidade da noite
const PISO=`#include <roughnessmap_fragment>
#ifdef PISO
{vec4 g=texture2D(tMac,vPM.xz*.031),k=texture2D(tMac,vPM.zx*.0117+.37);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.8)*(.8+.53*g.r+.36*k.b); // aqui não há mapa de tons: mais claro e menos saturado que no Gariba City

float um=smoothstep(.47,.72,k.r*.6+g.b*.4)*uNoite;roughnessFactor*=1.-um*.42;diffuseColor.rgb*=1.-um*.22;}
#endif`;
// buraco: procura no mapa de altura onde o olhar bate, para o fundo ficar mesmo mais baixo
const BURACO=`vec2 pUv=vMapUv,dUx=dFdx(vMapUv),dUy=dFdy(vMapUv);
#ifdef USE_NORMALMAP
{mat3 B=getTangentFrame(-vViewPosition,normalize(vNormal),vMapUv);vec3 V=normalize(vViewPosition),t=vec3(dot(V,B[0]),dot(V,B[1]),dot(V,B[2]));vec2 e=min(vMapUv,1.-vMapUv);float f=smoothstep(0.,.24,min(e.x,e.y));
vec2 passo=-t.xy/max(t.z,.12)*uProf*f/18.;float cam=0.,h=1.-textureGrad(normalMap,pUv,dUx,dUy).a,ha=h;
for(int i=0;i<18;i++){if(cam>=h)break;ha=h;pUv+=passo;cam+=1./18.;h=1.-textureGrad(normalMap,pUv,dUx,dUy).a;}
float a=h-cam,b=ha-cam+1./18.;pUv-=passo*clamp(a/min(a-b,-1e-4),0.,1.);pUv=clamp(pUv,0.,1.);}
#endif
`;
const POSTES=`#ifdef RE_Direct
if(uNoite>0.){vec4 ix=texture2D(tGrade,(vPM.xz-uGrade.xy)*uGrade.zw);
for(int i=0;i<4;i++){if(ix[i]<0.)break;vec4 p=texelFetch(tPoste,ivec2(int(ix[i]+.5),0),0);vec3 d=p.xyz-vPM;float D=dot(d,d),al=p.w>.5?576.:361.,j=max(0.,1.-D*D/(al*al));if(j<=0.)continue;vec3 L=d/sqrt(D);
float cone=p.w>.5?smoothstep(-.02,.5,L.y):mix(.3,1.,smoothstep(-.45,.25,L.y));
directLight.direction=(viewMatrix*vec4(L,0.)).xyz;directLight.color=uLuz[p.w>.5?1:0]*(uNoite*cone*j*j/(D+3.));directLight.visible=true;
RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
#endif
#include <lights_fragment_maps>`;
// vidro de loja: segue o olhar para dentro de uma sala imaginária (caixa) com duas camadas de gente e móveis
const INTERIOR=`#include <emissivemap_fragment>
#ifdef INTERIOR
{vec3 n=normalize(vNM),d=normalize(vPM-cameraPosition),r=vec3(dot(d,vec3(n.z,0.,-n.x)),d.y,max(1e-3,-dot(d,n))),o=vec3(vIn.x,vIn.y-iZ.z,0.);r.x+=abs(r.x)<1e-4?2e-4:0.;r.y+=abs(r.y)<1e-4?2e-4:0.;
float a=((r.x>0.?iDim.x:0.)-o.x)/r.x,b=((r.y>0.?iDim.y:0.)-o.y)/r.y,c=iDim.z/r.z,t=min(a,min(b,c)),l=max(0.,log2((length(vPM-cameraPosition)+t)*.2));vec3 p=o+r*t,k;
if(t==c)k=textureLod(iF,p.xy/iDim.xy,l).rgb;else if(t==a)k=textureLod(iL,vec2(p.z/iDim.z,p.y/iDim.y),l).rgb*.8;else if(r.y<0.)k=textureLod(iP,p.xz/3.2,l).rgb*.7;else k=textureLod(iT,p.xz/3.2,l).rgb*.75;
k*=1.-.35*smoothstep(.0,1.,abs(p.x/iDim.x-.5)*2.)*smoothstep(0.,1.,p.z/iDim.z);
for(int i=0;i<2;i++){float z=(i==0?iZ.x:iZ.y)/r.z;if(z<t){vec2 q=(o+r*z).xy/iDim.xy;vec4 m=i==0?textureLod(iM,q,l):textureLod(iN,q,l);k=mix(k,m.rgb*(i==0?.95:.8),m.a);}}
totalEmissiveRadiance+=k*iK*mix(vec3(.42),vec3(1.05,.9,.7),uNoite);}
#endif`;
// oclusão, como nas outras paredes e ruas (world.js): vizinhos, encontro com o chão, contato
const OCLUSAO=`#include <aomap_fragment>
{vec2 m=(vPM.xz-uRect.xy)*uRect.zw;float o=1.,alto=max(0.,vPM.y-texture2D(uGround,(m*(uGrid-1.)+.5)/uGrid).r);vec3 N=normalize(vNM);
#ifdef PISO
vec2 c=texture2D(uOcc,m).rg;o=1.-min(.85,.55*c.r+1.5*c.g);
#else
if(abs(N.y)<.5){float f=texture2D(uOcc,(vPM.xz+N.xz*2.2-uRect.xy)*uRect.zw).g;o=(1.-.75*smoothstep(.22,.85,f)*(1.-smoothstep(3.,11.,alto)))*(1.-.45*exp(-alto*1.3));}
#endif
reflectedLight.indirectDiffuse*=o;reflectedLight.indirectSpecular*=o;reflectedLight.directDiffuse*=mix(1.,o,.4);}`;
const NEVOA=`{vec3 r=vPM-cameraPosition;float d=length(r);r/=d;float ar=.5*(1.-exp(-.0016*max(0.,d-45.)));gl_FragColor.rgb+=vec3(1.,.84,.58)*ar*(.05+.95*pow(.5+.5*dot(r,uSunDir),4.))*uScatter;}`;
const molha=wetGLSL(-1);
/** Material iluminado da rua. d diz o que ele recebe: { piso, buraco, interior, parede (0 a 1), liso (cor, aspereza e metal por vértice), k (brilho à noite), semSombra }. */
export function mat(o,d={}){const m=new T.MeshStandardMaterial({roughness:.9,...o});m.userData=d;if(d.k!==undefined){m.emissiveIntensity=0;acesos.push(m)}
 m.defines={...m.defines};if(d.parede)m.defines.PAREDE=d.parede.toFixed(2);for(const k of['piso','buraco','interior','liso'])if(d[k])m.defines[k.toUpperCase()]='';
 m.customProgramCacheKey=()=>'buarque'+(d.buraco?1:d.interior?2:d.piso?3:d.liso?4:0);
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);if(d.piso)Object.assign(s.uniforms,wetU);if(d.buraco)s.uniforms.uProf={value:d.buraco};if(d.interior){const i=d.interior;for(const[k,v]of Object.entries({iF:i.f,iL:i.l,iP:i.p,iT:i.t,iM:i.m,iN:i.n,iDim:i.dim,iZ:i.z,iK:i.forca}))s.uniforms[k]={value:v}}
  s.vertexShader=troca(troca(s.vertexShader,'#include <common>',VERT),'#include <project_vertex>',VERT2);
  let f=s.fragmentShader;const t=(a,b)=>f=troca(f,a,b);
  t('#include <common>',PARS+(d.piso?`\n#define vNoiseP vPM\n#define vWN vNM\nconst int vSurf=0;uniform sampler2D uLamps;\n${RUIDO}\n${molha.head}`:''));
  t('#include <roughnessmap_fragment>',d.liso?'float roughnessFactor=vRM.x;':PISO);if(d.liso)t('#include <metalnessmap_fragment>','float metalnessFactor=vRM.y;');
  t('#include <normal_fragment_maps>',PAREDE+(d.piso?'\n'+molha.surface:''));t('#include <lights_fragment_maps>',POSTES);if(d.interior)t('#include <emissivemap_fragment>',INTERIOR);else t('#include <aomap_fragment>',OCLUSAO);
  t('#include <opaque_fragment>','#include <opaque_fragment>\n'+(d.piso?molha.mirror:'')+NEVOA);
  if(d.buraco){const c=(n,a,b)=>troca(CH[n],`texture2D( ${a}, ${b} )`,`textureGrad( ${a}, pUv, dUx, dUy )`);t('#include <map_fragment>',BURACO+c('map_fragment','map','vMapUv'));t('#include <roughnessmap_fragment>',c('roughnessmap_fragment','roughnessMap','vRoughnessMapUv'));t('#include <normal_fragment_maps>',c('normal_fragment_maps','normalMap','vNormalMapUv'))}
  s.fragmentShader=f};return m}
