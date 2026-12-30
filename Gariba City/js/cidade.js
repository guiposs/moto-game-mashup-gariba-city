// Constrói a rua em 3D. Expõe window.criarCidade(THREE, mergeGeometries, cena, texturas)
window.criarCidade=function(T,merge,cena,TX){
const M=window.MAPA, V=T.Vector3, R=(()=>{let a=7;const f=()=>{a=(a*16807)%2147483647;return a/2147483647};f.em=v=>a=v;return f})();
// desvia a boca de quatro ruas laterais que, no mapa original, atravessavam os prédios de esquina da Buarque
const emenda=(nome,x,z,f)=>{const r=M.ruas.find(r=>r.n===nome&&r.p.some(p=>Math.hypot(p[0]-x,p[1]-z)<1));if(r&&!r.ok){r.ok=1;f(r)}};
emenda('Rua Borges de Medeiros',26.4,60.8,r=>r.p.splice(0,1,[31.8,67.7],[14,71.2],[0,72],[-30,66.5]));
emenda('Rua Borges de Medeiros',31.8,67.7,r=>{if(r.p[r.p.length-1][0]>31)r.p.splice(-1,1,[0,72],[31.8,67.7])});
emenda('Rua Júlio de Castilhos',-42.8,-32.7,r=>r.p.splice(-1,1,[-75,-38.5],[-58,-43],[-50,-43]));
emenda('Rua Júlio de Castilhos',-47.6,-39,r=>r.p.splice(0,1,[-50,-43],[-58,-43.5],[-75,-40]));
emenda('Avenida Rio Branco',59.4,100,r=>r.p.splice(0,1,[59.4,100],[68,100.5],[78,92.5],[89,90.5],[97,97.2],[125,100.5]));
emenda('Avenida Presidente Vargas',13.7,23.6,r=>{r.w=8;for(const p of r.p)if(p[0]<50)p[1]=21.7;else if(p[0]<75)p[1]=22.6});
// Arduíno D'Arrigo: a boca da rua fica junto ao sobrado vermelho e abre espaço para a Praça do Pacômio. r.re mantém o sorteio do resto da cidade
emenda('Rua Arduino Darrigo',45.9,85.7,r=>{r.w=6;r.re=417119222;r.p.splice(1,3,[29.4,104.1],[32.9,98.9],[36,96.4],[47.2,87.4])});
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
 const a=at(GR[k][0]),t=Math.max(-1.5,Math.min(1.5,(x-a.x)*a.dx+(z-a.z)*a.dz)),s=GR[k][0]+t,c=at(s);return{s,d:Math.sqrt(b),o:-(x-c.x)*c.dz+(z-c.z)*c.dx}}
const AL=window.ALTITUDE;
function alt(s){for(let i=1;i<AL.length;i++)if(s<=AL[i][0]){const t=Math.max(0,(s-AL[i-1][0])/(AL[i][0]-AL[i-1][0])),u=t;return AL[i-1][1]+u*(AL[i][1]-AL[i-1][1])-606}return AL[AL.length-1][1]-606}
const LIM={x:40,z:130,r:300}; // limite do mapa: círculo com cones
const suave=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
const GA=GR.map(g=>alt(g[0]));
// perto da Buarque vale a altitude da rua; longe, uma média suave (sem degraus onde a curva da rua muda de lado)
function chao(x,z){const q=proj(x,z),a=alt(q.s),k=suave(20,55,q.d),r=Math.hypot(x-LIM.x,z-LIM.z);let h=a;
 if(k>0){let sw=0,sh=0;for(let i=0;i<GR.length;i+=3){const w=1/((GR[i][1]-x)**2+(GR[i][2]-z)**2+100)**2;sw+=w;sh+=w*GA[i]}h=a+(sh/sw-a)*k}
 return h+(r>345?Math.min(20,(r-345)**2*.0012):0)}
const dentro=(P,x,z)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r}return r};
// ---------- malha viária ----------
const SEG=[];M.ruas.forEach((r,i)=>{for(let k=1;k<r.p.length;k++)SEG.push([...r.p[k-1],...r.p[k],r.w,i,r.n])});
for(let i=5;i<GR.length;i+=5)SEG.push([GR[i-5][1],GR[i-5][2],GR[i][1],GR[i][2],8.2,-1,'Rua Buarque de Macedo']);
function ruaPerto(x,z,menos){let b=1e9,q=null,kt=0;for(const s of SEG){if(s[5]===menos)continue;const vx=s[2]-s[0],vz=s[3]-s[1],t=Math.max(0,Math.min(1,((x-s[0])*vx+(z-s[1])*vz)/(vx*vx+vz*vz||1))),d=Math.hypot(x-s[0]-t*vx,z-s[1]-t*vz);if(d-s[4]/2<b){b=d-s[4]/2;q=s;kt=t}}
 const l=Math.hypot(q[2]-q[0],q[3]-q[1])||1;return{d:b+q[4]/2,x:q[0]+kt*(q[2]-q[0]),z:q[1]+kt*(q[3]-q[1]),dx:(q[2]-q[0])/l,dz:(q[3]-q[1])/l,w:q[4],i:q[5],nome:q[6]||'Rua sem nome'}}
// ---------- texturas ----------
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const tex=(c,rep)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const tom=(h,k)=>{const c=new T.Color(h);c.multiplyScalar(k);c.r=Math.min(1,c.r);c.g=Math.min(1,c.g);c.b=Math.min(1,c.b);return'#'+c.getHexString()};
function graos(g,w,h,n,a){for(let i=0;i<n;i++){g.fillStyle=`rgba(${R()<.5?'0,0,0':'255,255,255'},${R()*a})`;g.fillRect(R()*w,R()*h,1+R()*3,1+R()*3)}}
function manchas(g,w,h,n,c,a){for(let i=0;i<n;i++){const x=R()*w,y=R()*h,r=w*(.05+R()*.16);for(const ox of[-w,0,w])for(const oy of[-h,0,h]){if(x+ox+r<0||x+ox-r>w||y+oy+r<0||y+oy-r>h)continue;const q=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x+ox-r,y+oy-r,r*2,r*2)}}}
function tTelha(){const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#6d3520';g.fillRect(0,0,256,256);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=.72+R()*.42,q=g.createLinearGradient(x*32,0,x*32+32,0);q.addColorStop(0,tom('#7a3d26',v));q.addColorStop(.5,tom('#b56a48',v));q.addColorStop(1,tom('#70361f',v));g.fillStyle=q;g.fillRect(x*32+1,y*32,30,29);g.fillStyle='rgba(20,8,4,.4)';g.fillRect(x*32,y*32+27,32,5)}manchas(g,256,256,7,'40,38,30',.3);graos(g,256,256,2500,.14);return c}
function tGrama(){const c=cv(512,512),g=c.getContext('2d');g.fillStyle='#4d6130';g.fillRect(0,0,512,512);manchas(g,512,512,16,'120,112,62',.28);manchas(g,512,512,12,'34,52,24',.35);for(let i=0;i<26000;i++){const v=R();g.strokeStyle=`rgba(${50+v*85},${75+v*72},${28+v*38},.55)`;const x=R()*512,y=R()*512;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*4,y-3-R()*5);g.stroke()}return c}
function tMuro(){const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#4f4a43';g.fillRect(0,0,256,256);for(let y=0;y<5;y++)for(let x=-1;x<4;x++){const v=100+R()*48;g.fillStyle=`rgb(${v},${v*.95},${v*.86})`;g.beginPath();g.roundRect(x*70+(y%2)*34+3,y*51+3,64,45,7);g.fill()}manchas(g,256,256,8,'45,52,30',.3);graos(g,256,256,5000,.18);return c}
// relevo calculado a partir da própria textura
function relevo(c,f){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data,L=new Float32Array(w*h);for(let i=0;i<w*h;i++)L[i]=(d[i*4]+d[i*4+1]+d[i*4+2])/765;
 const o=cv(w,h),g=o.getContext('2d'),q=g.createImageData(w,h),at=(x,y)=>L[((y+h)%h)*w+(x+w)%w];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(at(x-1,y)-at(x+1,y))*f,dy=(at(x,y+1)-at(x,y-1))*f,l=Math.hypot(dx,dy,1),i=(y*w+x)*4;q.data[i]=(dx/l*.5+.5)*255;q.data[i+1]=(dy/l*.5+.5)*255;q.data[i+2]=(1/l*.5+.5)*255;q.data[i+3]=255}g.putImageData(q,0,0);const t=new T.CanvasTexture(o);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const pbr=(c,f,o)=>mat(Object.assign({map:tex(c,1),normalMap:relevo(c,f)},o));
const mat=(o)=>new T.MeshStandardMaterial(Object.assign({roughness:.9},o));
// pisos: ruído e relevo calculados em texturas.js. R.em mantém o sorteio das casas, cores e árvores igual ao de antes
const pisoM=(o,k)=>{const m=mat({map:o.map,normalMap:o.normalMap,roughnessMap:o.roughnessMap,roughness:1});m.userData.piso=true;if(k)Object.assign(m.userData,k);return m};
const mP=pisoM(TX.pePedra),mX=pisoM(TX.peCal),mA=pisoM(TX.peAsf);R.em(146721984);
const mT=pbr(tTelha(),2.2,{side:T.DoubleSide}),mG=mat({map:tex(tGrama(),1),roughness:1}),mM=pbr(tMuro(),2.4);
// ---------- lotes: junta geometrias por cor ----------
const lote=new Map(),lotes=[]; // lotes: para esconder o que está longe
const corMat=new Map();
function cor(c,o){const k=c+(o?JSON.stringify(o):'');if(!corMat.has(k)){const m=mat(Object.assign({color:c},o));if(!o)m.userData.liso=true;corMat.set(k,m)}return corMat.get(k)}
const mLiso=mat({vertexColors:true,roughness:.85}),mLisoS=mat({vertexColors:true,roughness:.85});mLisoS.userData.semSombra=true;mLiso.userData.parede=mLisoS.userData.parede=.7;
function pintar(g,c){const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new T.BufferAttribute(a,3))}
function por(g,m,mx){if(g.index)g=g.toNonIndexed();if(mx)g.applyMatrix4(mx);if(m.userData.liso){pintar(g,m.color);g.deleteAttribute('uv');m=m.userData.semSombra?mLisoS:mLiso}
 g.computeBoundingBox();const b=g.boundingBox,k=Math.floor((b.min.x+b.max.x)/260)+','+Math.floor((b.min.z+b.max.z)/260);if(!lote.has(m))lote.set(m,new Map());const l=lote.get(m);if(!l.has(k))l.set(k,[]);l.get(k).push(g)}
function caixa(m,mx,x,y,z,w,h,d,ry){const g=new T.BoxGeometry(w,h,d);if(ry)g.rotateY(ry);g.translate(x,y,z);por(g,m,mx)}
function fechar(){for(const[m,cel]of lote)for(const l of cel.values()){const me=new T.Mesh(merge(l),m);me.castShadow=!m.userData.semSombra;me.matrixAutoUpdate=false;me.receiveShadow=true;cena.add(me);me.geometry.computeBoundingSphere();const b=me.geometry.boundingSphere;lotes.push({me,x:b.center.x,z:b.center.z,r:b.radius,perto:!!m.userData.perto})}lote.clear()}
// ---------- faixas de chão ----------
const chaoFis={p:[],id:[]};const guardar=(p,id)=>{const b=chaoFis.p.length/3;for(const v of p)chaoFis.p.push(v);for(const i of id)chaoFis.id.push(i+b)};
function faixa(m,f,n,o1,o2,dy,esc,vis){const p=[],u=[],id=[];
 for(let i=0;i<=n;i++){const q=f(i/n);for(const o of[o1,o2]){const x=q.x-q.dz*o,z=q.z+q.dx*o;p.push(x,(q.y??chao(x,z))+dy,z);u.push(o/esc,q.s/esc)}}
 for(let i=0;i<n;i++){const a=i*2;id.push(a,a+2,a+1,a+1,a+2,a+3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(id);g.computeVertexNormals();
 if(g.attributes.normal.getY(0)<0){id.reverse();g.setIndex(id);g.computeVertexNormals()}
 if(!vis)guardar(p,id);por(g,m)}
const RUA=4.1, CALC=.14;
const eixoF=(a,b)=>t=>{const s=a+t*(b-a),q=at(s);q.s=s;q.y=alt(s);return q};
const tre=(m,a,b,o1,o2,dy,e)=>faixa(m,eixoF(a,b),Math.max(1,Math.ceil((b-a)/2)),o1,o2,dy,e);
tre(mA,sMin,101,-RUA,RUA,0,4);tre(mP,101,sMax,-RUA,RUA,0,3.2);
// ---------- buracos: recortes do próprio piso, encaixados no desenho dele ----------
const mFuros=Object.fromEntries(Object.entries(TX.FUROS).map(([k,l])=>[k,l.map(o=>Object.assign(pisoM(o,{buraco:o.prof/o.tam,semSombra:true,perto:true}),{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,o}))]));
// F descreve a faixa de piso (os mesmos dados de faixa()); o buraco vai para o encaixe mais próximo de (s, lado) e usa os triângulos dela
function buraco(tipo,n,F,s,o){const l=mFuros[tipo],m=l[n%l.length],q=m.o,cs=(Math.round(s/q.met-q.v0-.25)+q.v0)*q.met,co=(Math.round(o/q.met-q.u0-.25)+q.u0)*q.met,k=8,p=[],u=[],id=[];
 const vt=(i,o)=>{const e=F.f(i/F.n),x=e.x-e.dz*o,z=e.z+e.dx*o;return[x,(e.y??chao(x,z))+F.dy+.004,z]},ponto=(s,o)=>{const t=Math.max(0,Math.min(F.n-1e-6,(s-F.a)/(F.b-F.a)*F.n)),i=Math.floor(t),k=t-i,w=(o-F.o1)/(F.o2-F.o1),B=vt(i,F.o2),C=vt(i+1,F.o1),A=k+w<=1?vt(i,F.o1):vt(i+1,F.o2);return A.map((v,e)=>k+w<=1?v+k*(C[e]-v)+w*(B[e]-v):v+(1-k)*(B[e]-v)+(1-w)*(C[e]-v))};
 for(let j=0;j<=k;j++)for(let i=0;i<=k;i++){p.push(...ponto(cs+j/k*q.tam,co+i/k*q.tam));u.push(i/k,j/k)}
 for(let j=0;j<k;j++)for(let i=0;i<k;i++){const a=j*(k+1)+i;id.push(a,a+k+1,a+1,a+1,a+k+1,a+k+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(id);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){id.reverse();g.setIndex(id);g.computeVertexNormals()}por(g,m)}
const faixaF=(a,b,o1,o2,dy)=>({f:eixoF(a,b),n:Math.max(1,Math.ceil((b-a)/2)),a,b,o1,o2,dy}),fAsf=faixaF(sMin,101,-RUA,RUA,0),fPed=faixaF(101,sMax,-RUA,RUA,0);
[[-38,1.6],[-9,-1.8],[34,-1.4],[47,2.2],[63,-2],[87,1.2]].forEach(([s,o],i)=>buraco('asfalto',i,fAsf,s,o));
[[108,1.6],[124,-.8],[139,2],[157,1.2],[172,-1],[189,2.2],[206,.4],[226,1.4],[252,-1.6],[274,-.6],[293,-2],[325,1.4],[351,-1.2],[372,.8],[392,-1.8]].forEach(([s,o],i)=>buraco('pedra',i,fPed,s,o));
// calçadas (interrompidas nas esquinas)
const CAL={'-1':[[-60,238.6],[252.5,261],[280.5,sMax]],'1':[[-60,67],[95.5,215],[232.5,312.5],[327,sMax]]};
const FCAL=[[30,-6.2],[58,6.4],[126,6.8],[160,-6.6],[203,6.4],[222,-6.4],[270,6.6],[297,-6.4],[352,6.6]]; // ladrilhos faltando
const blu=cor('#2f5f9e'),guia=cor('#a8a49b'),ama=cor('#d9a92e');
for(const l of[-1,1])for(const[a,b]of CAL[l]){const w=x=>l*x;
 const larg=s=>8.3;
 let o1=w(RUA),o2=w(8.4);if(o1>o2)[o1,o2]=[o2,o1];tre(mX,a,b,o1,o2,CALC,3.2);for(const[s,o]of FCAL)if(o*l>0&&s>a+3&&s<b-3)buraco('calcada',0,faixaF(a,b,o1,o2,CALC),s,o);
 for(let s=a;s<b;s+=3){const e=Math.min(b,s+3),A=lado(s,l*RUA),B=lado(e,l*RUA),L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<.1)continue;
  const est=(l<0&&s>112&&s<240)||(l>0&&s>235&&s<308);
  const m=new T.Matrix4().makeRotationY(Math.atan2(B[0]-A[0],B[1]-A[1]));m.setPosition((A[0]+B[0])/2,alt((s+e)/2)+CALC/2+.01,(A[1]+B[1])/2);caixa(est?blu:guia,m,0,0,0,.2,CALC+.04,L+.02)}}
// ruas laterais (OpenStreetMap)
const ARV=[],vagas=[],fios=[],CC=['#e9e9e7','#b9bcbf','#8e1f1c','#2b2d30','#3c4a63','#d9d7cf','#7c8589','#efefef'];
const cPoste=cor('#9b978e'),cPostE=cor('#4b4a48'),mLampR=mat({color:'#fff1da',emissive:'#ffb566',emissiveIntensity:0});mLampR.userData.k=9;janelasNoite.push(mLampR);
function posteLuz(x,z,q,ant){const y=chao(x,z),m=new T.Matrix4().makeRotationY(Math.atan2(q.dx,q.dz)).setPosition(x,y,z);const g=new T.CylinderGeometry(.1,.17,8.4,8);g.translate(0,4.2,0);por(g,cPoste,m);caixa(cor('#6b5642'),m,0,7.7,0,1.7,.1,.1);caixa(cPostE,m,.9,6.6,0,1.7,.07,.07);caixa(cPostE,m,1.75,6.55,0,.5,.1,.2);caixa(mLampR,m,1.75,6.48,0,.4,.05,.16);{const l=new V(1.75,6.4,0).applyMatrix4(m);lamps.push([l.x,l.y,l.z,1])}circ(x,z,.2);
 if(ant&&Math.hypot(ant[0]-x,ant[1]-z)<45){const ya=chao(ant[0],ant[1]),nx=-q.dz,nz=q.dx;for(const[o,h]of[[-.75,7.8],[0,7.8],[.75,7.8],[0,6.2]]){let pv=null;for(let i=0;i<=6;i++){const t=i/6,p=[ant[0]+t*(x-ant[0])+nx*o,ya+t*(y-ya)+h-Math.sin(t*Math.PI)*.45,ant[1]+t*(z-ant[1])+nz*o];if(pv)fios.push(...pv,...p);pv=p}}}}
for(const r of M.ruas){const P=r.p,ac=[0];for(let i=1;i<P.length;i++)ac.push(ac[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const L=ac[ac.length-1];if(L<3)continue;
 const f=t=>{const s=t*L;let i=1;while(i<ac.length-1&&ac[i]<s)i++;const k=(s-ac[i-1])/((ac[i]-ac[i-1])||1),a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return{x:a[0]+k*(b[0]-a[0]),z:a[1]+k*(b[1]-a[1]),dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l,s}};
 const pedra=/Borges|Arduino|Presidente Vargas|Rio Branco/.test(r.n);
 const dyR=-.03-(r.w%2)*.01,nF=Math.ceil(L/3);faixa(pedra?mP:mA,f,nF,-r.w/2,r.w/2,dyR,pedra?3.2:4);
 const ri=M.ruas.indexOf(r),dentroLim=q=>Math.hypot(q.x-LIM.x,q.z-LIM.z)<LIM.r+30,lat=(q,o)=>[q.x-q.dz*o,q.z+q.dx*o];
 const livre=(x,z,f)=>{const v=ruaPerto(x,z,ri);return v.d>v.w/2+(v.i<0?4.6:0)+f};
 // buracos nos trechos retos das laterais
 for(let s=22,i=ri;s<L-12;s+=47,i++){const q=f(s/L),z0=f((s-3)/L),z1=f((s+3)/L);if(dentroLim(q)&&z0.dx===z1.dx&&z0.dz===z1.dz&&livre(q.x,q.z,5))buraco(pedra?'pedra':'asfalto',i,{f,n:nF,a:0,b:L,o1:-r.w/2,o2:r.w/2,dy:dyR},s,(i%2?1:-1)*(r.w/2-2)*.7)}
 // calçada com guia, interrompida nas esquinas
 for(const l of[-1,1]){let a=null;for(let s=0;s<=L+1.5;s+=1.5){const q=f(Math.min(1,s/L)),ok=s<=L&&dentroLim(q)&&[.2,2.6].every(k=>livre(...lat(q,l*(r.w/2+k)),.4));if(ok&&a===null)a=s;if(a!==null&&!ok){const a0=a,b0=s-1.5,n=Math.ceil((b0-a0)/3);if(b0-a0>4){const h=t=>f((a0+t*(b0-a0))/L);const e=[l*r.w/2,l*(r.w/2+2.6)].sort((x,y)=>x-y);faixa(mX,h,n,e[0],e[1],.11,3.2);
   for(let i=0;i<n;i++){const A=h(i/n),B=h((i+1)/n),u=lat(A,l*r.w/2),v=lat(B,l*r.w/2),C1=Math.hypot(v[0]-u[0],v[1]-u[1]),m=new T.Matrix4().makeRotationY(Math.atan2(v[0]-u[0],v[1]-u[1]));m.setPosition((u[0]+v[0])/2,(chao(...u)+chao(...v))/2+.04,(u[1]+v[1])/2);caixa(guia,m,0,0,0,.16,.17,C1+.02)}}a=null}}}
 // faixa amarela nas ruas de mão dupla
 if(!pedra)for(let s=3;s<L-4;s+=6){const q=f(s/L);if(dentroLim(q)&&livre(q.x,q.z,7))faixa(ama,t=>f((s+t*2.4)/L),1,-.06,.06,.0,3,1)}
 // postes de luz com fiação de um lado, árvores do outro, carros estacionados
 {let ant=null;for(let s=9;s<L-6;s+=14){const q=f(s/L),k=Math.round((s-9)/14);if(!dentroLim(q)){ant=null;continue}
  if(k%2===0){const p=lat(q,r.w/2+.6);if(livre(...p,2)){posteLuz(p[0],p[1],q,ant);ant=[p[0],p[1]]}else ant=null}
  const a=lat(q,-(r.w/2+1.1));if(k%2&&R()<.75&&livre(...a,3))ARV.push([a[0],a[1],.62+R()*.25]);
  const o=(k%3?1:-1)*(r.w/2-1.15),c=lat(q,o);if(R()<.42&&livre(q.x,q.z,11)&&Math.hypot(q.x-LIM.x,q.z-LIM.z)<LIM.r-14)vagas.push({x:c[0],z:c[1],a:Math.atan2(q.dx,q.dz)+(o<0?Math.PI:0),cor:CC[R()*CC.length|0],alto:R()<.35})}}
 if(r.re)R.em(r.re);
}
// postes do trecho de asfalto da Buarque, que ficava no escuro (sem fiação: ela é enterrada)
[-52,-38,-24,-10,5,19,33,47,61,79,101].forEach((s,i)=>{const l=i%2?1:-1,q=at(s),p=lado(s,l*4.75);if(CAL[l].some(([a,b])=>s>a&&s<b))posteLuz(p[0],p[1],{dx:q.dx*l,dz:q.dz*l})});
// terreno
{const n=150,g=new T.PlaneGeometry(900,900,n,n);g.rotateX(-Math.PI/2);g.translate(40,0,130);const p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),q=proj(x,z),d=ruaPerto(x,z);p.setY(i,chao(x,z)-.12-(q.d<11||d.d<d.w/2+4?.13:0));u.setXY(i,x/6,z/6)}
 g.computeVertexNormals();const me=new T.Mesh(g,mG);me.receiveShadow=true;cena.add(me);guardar(p.array,g.index.array)}
// piso de quadra (evita grama colada nas fachadas)
const mPiso=cor('#8f8a80');tre(mPiso,95,sMax,-17,17,-.075,4);tre(mPiso,-60,95,-9,17,-.075,4);
for(const[l,a,b]of[[-1,-60,20],[-1,70,238.4],[-1,281,sMax],[1,-60,67],[1,95.5,215],[1,232.5,312.5],[1,343,sMax]]){let o=[l*8.3,l*17];o.sort((x,y)=>x-y);tre(mPiso,a,b,o[0],o[1],.1,4)}
// ---------- fachadas ----------
const PX=52, vid='#445662';
function fachada(b,W,H,pd,fh){
 const c=cv(Math.min(2048,Math.round(W*PX)),Math.round(H*PX)),k=c.width/W,g=c.getContext('2d'),q0=b.placa?1:2,e=cv(c.width/q0|0,c.height/q0|0),ge=e.getContext('2d'),e2=cv(c.width>>1,c.height>>1),gr=e2.getContext('2d');gr.scale(k/2,c.height/H/2);gr.fillStyle='rgb(0,222,0)';gr.fillRect(0,0,W,H);
 g.scale(k,c.height/H);ge.scale(k/q0,c.height/H/q0);ge.fillStyle='#000';ge.fillRect(0,0,W,H);
 const Y=v=>H-v, cj=b.cj||'#f4f2ea', fr=b.friso||tom(b.cor,.88);
 const ret=(x,v,w,h,f)=>{g.fillStyle=f;g.fillRect(x,Y(v+h),w,h)};
 // luz acesa por dentro: mais forte perto do forro. O brilho máximo do mapa fica para os letreiros
 const luz=(x,v,w,h,p=.45)=>{if(R()<p){const c=R()<.7?'#e8a94c':'#d8c79a',q=ge.createLinearGradient(0,Y(v+h),0,Y(v));q.addColorStop(0,tom(c,.17));q.addColorStop(.35,tom(c,.085));q.addColorStop(1,tom(c,.035));ge.fillStyle=q;ge.fillRect(x,Y(v+h),w,h);return 1}};
 const sombra=(x,v,w,h)=>{g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x,Y(v+h),w,.09);g.fillRect(x,Y(v+h),.07,h)};
 const vidro=(x,v,w,h)=>{gr.fillStyle='rgb(0,26,175)';gr.fillRect(x,Y(v+h),w,h);const q=g.createLinearGradient(x,Y(v+h),x+w*.6,Y(v));q.addColorStop(0,'#6d8797');q.addColorStop(.45,'#33434e');q.addColorStop(1,'#1c262d');g.fillStyle=q;g.fillRect(x,Y(v+h),w,h);g.fillStyle='rgba(255,255,255,.10)';g.beginPath();g.moveTo(x+w*.15,Y(v+h));g.lineTo(x+w*.45,Y(v+h));g.lineTo(x+w*.2,Y(v));g.lineTo(x,Y(v));g.lineTo(x,Y(v+h*.5));g.fill()};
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
 let andar=1,saca=0;function janela(cx,v,w,h,est,cc){const x=cx-w/2,vj={k:'jan',x,y:v,w,h,est,cc,a:andar,sac:saca};vaos.push(vj);moldura(x,v,w,h);
  if(!b.orn)ret(x-.07,v-.07,w+.14,h+.14,tom(b.cor,.8));
  vidro(x,v,w,h);vj.ac=luz(x,v,w,h);sombra(x,v,w,h);g.strokeStyle=cc;g.lineWidth=.08;g.strokeRect(x+.04,Y(v+h)+.04,w-.08,h-.08);
  g.lineWidth=.045;g.beginPath();
  if(est==='vidro'){g.moveTo(cx,Y(v));g.lineTo(cx,Y(v+h))}
  if(est==='caixilho'||est==='veneziana'||est==='grade'){g.moveTo(cx,Y(v));g.lineTo(cx,Y(v+h));for(let i=1;i<4;i++){g.moveTo(x,Y(v+h*i/4));g.lineTo(x+w,Y(v+h*i/4))}}g.stroke();
  if(est==='persiana'){const p=.35+R()*.6;vj.p=p;ret(x+.08,v+h*(1-p),w-.16,h*p-.08,'#e6e3da');g.strokeStyle='rgba(0,0,0,.14)';g.lineWidth=.02;for(let q=0;q<h*p-.1;q+=.09){g.beginPath();g.moveTo(x+.08,Y(v+h-.08-q));g.lineTo(x+w-.08,Y(v+h-.08-q));g.stroke()}}
  if(est==='grade'){g.strokeStyle='#33363a';g.lineWidth=.035;g.beginPath();for(let q=.15;q<w;q+=.18){g.moveTo(x+q,Y(v));g.lineTo(x+q,Y(v+h))}for(const q of[.25,.5,.75]){g.moveTo(x,Y(v+h*q));g.lineTo(x+w,Y(v+h*q))}g.stroke()}
  if(est==='veneziana'){for(const q of[x-w*.52,x+w*1.02]){ret(q,v,w*.5,h,cc);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.02;for(let y=.12;y<h-.08;y+=.09){g.beginPath();g.moveTo(q+.07,Y(v+y));g.lineTo(q+w*.5-.07,Y(v+y));g.stroke()}g.strokeStyle='rgba(0,0,0,.35)';g.strokeRect(q,Y(v+h),w*.5,h)}}}
 // andares
 const ups=[],vaos=[];
 if(b.jan!=='nenhuma')for(let f=2;f<=b.h;f++){const y=pd+(f-2)*fh;andar=f;ret(0,y-.12,W,.13,fr);ret(0,y-.15,W,.04,'rgba(0,0,0,.22)');
  if(b.faixas&&b.n){const l=W/b.n;for(let i=0;i<b.n;i+=2)ret(i*l+.1,y+.1,l-.2,.75,b.faixas)}
  if(b.xj)for(const[x,p]of b.xj){p?janela(x,y+.12,.95,2.15,'caixilho',cj):janela(x,y+.8,.75,1.35,'caixilho',cj);if(p)ups.push([x,y])}
  for(let i=0;i<b.n;i++){const x=(i+.5)*W/b.n,s=(b.sac||[]).some(q=>q[0]===i&&q[1]===f),w=Math.min(1.35,W/b.n*(b.jan==='veneziana'?.45:.6));
   saca=s?1:0;s?(janela(x,y+.1,Math.min(1.15,w),2.2,b.jan==='grade'?'caixilho':b.jan,cj),ups.push([x,y])):janela(x,y+.85,w,1.45,b.jan,cj)}}
 // térreo
 const T0=b.tp?b.tp.map(q=>[q[1],q[2],q[3],q[0]]):(()=>{const l=b.t||[],s=l.reduce((a,q)=>a+q[1],0),esc=Math.min(1,(W-.6)/s),gap=Math.max(.05,(W-s*esc)/(l.length+1));let x=gap;return l.map(q=>{const w=q[1]*esc,r=[q[0],w,q[2],x+w/2];x+=w+gap;return r})})();
 andar=1;saca=0;for(const[tp,w,cc,cx]of T0){const x=cx-w/2;{const q={vitrine:[.38,pd-1.4],porta:[.08,2.45],garagem:[.04,2.6],arco:[0,2.2],galeria:[.02,2.98]}[tp];if(q)vaos.push({k:tp,x,y:q[0],w,h:q[1],cc,a:1})}
  if(tp==='vitrine'){const h=pd-1.35;if(cc)ret(x-.14,0,w+.28,h+.75,cc);ret(x-.07,.3,w+.14,h+.1,'#2b2b2b');vidro(x,.38,w,h-.05);const ac=luz(x,.38,w,h-.05,.8);
   for(let q=x+.35;q<x+w-.3;q+=.55){const a=.5+R()*.9,co=['#b5483a','#d9c8a0','#3f6f8c','#e6e0d2','#7b5d86','#52724f'][R()*6|0],l=.22+R()*.2;g.globalAlpha=.75;for(const G of ac?[g,ge]:[g]){G.fillStyle=G===g?co:tom(co,.012);G.fillRect(q,Y(.42+a),l,a);if(a>1){G.beginPath();G.arc(q+.15,Y(.5+a+.05),.1,0,7);G.fill()}}g.globalAlpha=1}
   sombra(x,.33,w,h);g.fillStyle='#d8d8d4';for(let q=1;q<Math.round(w/1.6);q++)g.fillRect(x+q*w/Math.round(w/1.6)-.025,Y(.33+h),.05,h)}
  else if(tp==='porta'){const h=2.45,o=b.orn;b.orn=Math.min(o||0,2);moldura(x,.05,w,h+.35);b.orn=o;if(!b.orn)ret(x-.1,.05,w+.2,h+.45,tom(b.cor,.75));vidro(x,.08,w,h+.3);luz(x,.08,w,h+.3,.7);const m=cc||'#5b4030';
   for(const q of[x,cx+.01]){g.strokeStyle=m;g.lineWidth=.11;g.strokeRect(q+.055,Y(.08+h)+.055,w/2-.12,h-.1);ret(q+.05,.08,w/2-.1,.75,m)}ret(x,h+.05,w,.08,m)}
  else if(tp==='janela'){janela(cx,1,w,1.6,cc?'veneziana':'caixilho',cc||cj)}
  else if(tp==='janelao'){janela(cx,.95,w,2.25,b.jan==='grade'?'grade':'caixilho',cj)}
  else if(tp==='garagem'){ret(x-.08,.04,w+.16,2.72,tom(b.cor,.7));ret(x,.04,w,2.6,cc||'#8b8e90');g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.025;for(let q=.15;q<2.6;q+=.17){g.beginPath();g.moveTo(x,Y(q));g.lineTo(x+w,Y(q));g.stroke()}g.fillStyle='#e0b64a';g.font='bold .22px Arial';g.textAlign='center';g.fillText('GARAGEM',cx,Y(1.55));g.fillText('NÃO ESTACIONE',cx,Y(1.25))}
  else if(tp==='grade'){ret(x,.04,w,2.55,'#2a2724');g.strokeStyle=cc||'#ddd8cc';g.lineWidth=.05;g.beginPath();for(let q=0;q<=w;q+=.17){g.moveTo(x+q,Y(.05));g.lineTo(x+q,Y(2.55))}g.moveTo(x,Y(1.2));g.lineTo(x+w,Y(1.2));g.stroke()}
  else if(tp==='arco'){const h=2.2;g.fillStyle=fr;g.beginPath();g.rect(x-.17,Y(h),w+.34,h);g.arc(cx,Y(h),w/2+.17,Math.PI,0);g.fill();g.save();g.beginPath();g.rect(x,Y(h),w,h-.1);g.arc(cx,Y(h),w/2,Math.PI,0);g.clip();vidro(x,0,w,h+w/2);g.strokeStyle='#4a3a2a';g.lineWidth=.06;g.strokeRect(x,Y(h),w,h);g.beginPath();g.moveTo(cx,Y(0));g.lineTo(cx,Y(h));for(let a=1;a<6;a++){g.moveTo(cx,Y(h));g.lineTo(cx-Math.cos(a*Math.PI/6)*w,Y(h)-Math.sin(a*Math.PI/6)*w)}g.stroke();g.restore();luz(x,.2,w,h-.2,.6)}
  else if(tp==='galeria'){ret(x-.15,0,w+.3,3.15,'#55524c');const q=g.createLinearGradient(x,0,x+w,0);q.addColorStop(0,'#5b3521');q.addColorStop(.28,'#2a1a12');q.addColorStop(.5,'#0f0c0a');q.addColorStop(.72,'#2a1a12');q.addColorStop(1,'#5b3521');g.fillStyle=q;g.fillRect(x,Y(3),w,3);
   g.fillStyle='#8a7a60';g.beginPath();g.moveTo(x,Y(0));g.lineTo(x+w,Y(0));g.lineTo(x+w*.62,Y(.95));g.lineTo(x+w*.38,Y(.95));g.fill();for(const[a,z]of[[.03,1],[.17,.8],[.72,.8],[.86,1]]){vidro(x+a*w,.35,w*.11,2.2*z);ge.fillStyle=tom('#d99b45',.14);ge.fillRect(x+a*w,Y(.35+2.2*z),w*.11,2.2*z)}}}
 for(const[t,x,v,w,h,bg,fg,es]of[]){if(bg)ret(x,v,w,h,bg);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=`${es||''} ${h*.78}px ${es==='italic'?'"Segoe Script","Brush Script MT",cursive':'Arial, sans-serif'}`;g.fillText(t,x+w/2,Y(v+h/2),w*.95);g.textBaseline='alphabetic';
  // à noite o letreiro acende: caixa de luz na cor do fundo e letras claras (letra escura vira luz quente)
  const esc=c=>{const q=new T.Color(c);return q.r*.3+q.g*.6+q.b*.1<.12};gr.fillStyle='rgb(0,70,0)';if(bg){gr.fillRect(x,Y(v+h),w,h);ge.fillStyle=esc(bg)?tom(bg,1.3):tom(bg,.3);ge.fillRect(x,Y(v+h),w,h)}
  ge.fillStyle=ge.shadowColor=esc(fg)?'#ffc98a':fg;ge.font=g.font;ge.textAlign='center';ge.textBaseline='middle';ge.shadowBlur=.12*k/q0;ge.fillText(t,x+w/2,Y(v+h/2),w*.95);ge.shadowBlur=0}
 if(b.num&&!(b.rel&&b.rel.modelo)){const[nx,ny]=b.numP||[W-1.05,2.15];ret(nx,ny,.72,.36,'#1f4a8a');g.fillStyle='#fff';g.font='bold .26px Arial';g.textAlign='center';g.fillText(b.num,nx+.36,Y(ny+.09))}
 const m=mat({map:tex(c),roughnessMap:(e2.t=new T.CanvasTexture(e2)),metalnessMap:e2.t,roughness:1,metalness:1,emissiveMap:tex(e),emissive:0xffffff,emissiveIntensity:0});m.userData.k=4.6;m.userData.parede=1;janelasNoite.push(m);return{m,ups,vaos}}
function telhado(tipo,mx,W,y,D,m=mT,o=.55){const h=Math.min(3.2,Math.min(W,D)*.24);let F;const a=-o,b=W+o,f=o,t=-D-o,u=(v)=>v/3;
 const q=(...p)=>p;const tr=[];const quad=(p,q,r,s)=>{tr.push(p,q,r,p,r,s)};
 if(tipo==='quatro'){const k=Math.min(W,D)/2,l=W>D?[[k,y+h,-D/2],[W-k,y+h,-D/2]]:[[W/2,y+h,-k],[W/2,y+h,-D+k]];
  if(W>D){quad([a,y,f],[b,y,f],l[1],l[0]);quad([b,y,t],[a,y,t],l[0],l[1]);tr.push([b,y,f],[b,y,t],l[1],[a,y,t],[a,y,f],l[0])}
  else{tr.push([a,y,f],[b,y,f],l[0]);quad([b,y,f],[b,y,t],l[1],l[0]);tr.push([b,y,t],[a,y,t],l[1]);quad([a,y,t],[a,y,f],l[0],l[1])}}
 else if(tipo==='frontao'){quad([a,y,t],[a,y,f],[W/2,y+h+.3,f],[W/2,y+h+.3,t]);quad([b,y,f],[b,y,t],[W/2,y+h+.3,t],[W/2,y+h+.3,f])}
 else{quad([a,y,f],[b,y,f],[b,y+h,-D/2],[a,y+h,-D/2]);quad([b,y,t],[a,y,t],[a,y+h,-D/2],[b,y+h,-D/2])}
 const p=[],uv=[];for(const v of tr){p.push(...v);uv.push(u(tipo==='frontao'?v[2]:v[0]),u(tipo==='frontao'?v[0]:v[2]))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();por(g,m,mx);return h}
// sombra de contato: escurece o chão junto às paredes
const contatos=[];function contato(a,b,n){contatos.push([a,b,n])}
const ferro=cor('#1f2022'),concreto=cor('#c9c5bb');
const locais={},PAC={pol:[]}; // PAC: Praça do Pacômio
const mLamp=mat({color:'#f3efe2',emissive:'#ffd9a0',emissiveIntensity:0});janelasNoite.push(mLamp);mLamp.userData.k=3.6;
const vaso=cor('#a89f92'),folha=cor('#46682f'),flor=cor('#c23a4e'),mad=cor('#7a4528');
const LJ=window.criarLojas(T,{por,caixa,cor,mat,tex,cv,tom,janelasNoite,circ,telhado});
for(const b of window.FACHADAS){const off=b.off||8.4,L=b.lado,A=lado(L>0?b.s[1]:b.s[0],L*off),B=lado(L>0?b.s[0]:b.s[1],L*off);
 const W=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/W,(B[1]-A[1])/W],n=[-u[1],u[0]];
 const y0=(alt(b.s[0])+alt(b.s[1]))/2+CALC-.02,pd=b.pd||3.6,fh=3.1,D=b.prof||13,mod=!!(b.rel&&b.rel.modelo),plat=b.telha||b.terraco||mod?0:(b.plat?1.1:.75),H=pd+(b.h-1)*fh+plat;
 const mx=new T.Matrix4().makeBasis(new V(u[0],0,u[1]),new V(0,1,0),new V(n[0],0,n[1])).setPosition(A[0],y0,A[1]);
 const par=cor(tom(b.cor,.94)),fri=cor(b.friso||tom(b.cor,.88));
 const{m,ups,vaos}=fachada(b,W,H,pd,fh);
 const pl=new T.Mesh(new T.PlaneGeometry(W,H),m);pl.geometry.translate(W/2,H/2,.02);pl.applyMatrix4(mx);pl.receiveShadow=true;cena.add(pl);pl.updateMatrixWorld();pl.geometry.computeBoundingSphere();{const c=pl.geometry.boundingSphere.center.clone().applyMatrix4(pl.matrixWorld);lotes.push({me:pl,x:c.x,z:c.z,r:pl.geometry.boundingSphere.radius})}
 caixa(par,mx,W/2,H/2-1.5,-D/2,W,H+3,D);
 // relevo: cornijas, pilastras, platibanda
 if(!mod&&(b.h>1||b.orn))caixa(fri,mx,W/2,H-plat-.02,.14,W+.2,.24,.34);
 if(!b.telha&&!b.terraco&&!mod){caixa(fri,mx,W/2,H+.05,-.02,W+.16,.16,.42)}
 if(b.plat===2){for(let i=0;i<=8;i++)caixa(fri,mx,.3+i*(W-.6)/8,H+.35,0,.28,.5,.28);caixa(fri,mx,W/2,H+.65,0,W*.3,.95,.3)}
 if(b.plat===1&&b.orn)caixa(fri,mx,W/2,H+.45,0,W*.26,.75,.3);
 if(b.plat===3)for(let i=0;i<=2;i++)caixa(fri,mx,.35+i*(W-.7)/2,H/2+.4,.12,.6,H+.8,.4);
 if(b.pil&&b.plat!==3)for(let i=0;i<b.pil;i++)caixa(fri,mx,.25+i*(W-.5)/(b.pil-1),(b.h>1&&b.id!=='banco'&&!/Brad/.test(b.nome)?(H+pd)/2:H/2),.08,.42,(b.h>1&&b.id!=='banco'&&!/Brad/.test(b.nome)?H-pd:H),.26);
 // sacadas
 for(const[x,y]of ups){const w=b.bal==='pedra'?2.3:1.9,d=.85;caixa(b.bal==='ferro'?fri:b.corB?cor(b.corB):concreto,mx,x,y+.02,d/2,w,.16,d);
  if(b.bal==='ferro'){for(let q=0;q<=12;q++)caixa(ferro,mx,x-w/2+.04+q*(w-.08)/12,y+.55,d-.04,.03,.95,.03);for(const z of[-1,1])for(let q=0;q<4;q++)caixa(ferro,mx,x+z*(w/2-.04),y+.55,d*q/4+.1,.03,.95,.03);caixa(ferro,mx,x,y+1.03,d-.04,w,.05,.06);for(const z of[-1,1]){caixa(ferro,mx,x+z*(w/2-.04),y+1.03,d/2,.05,.05,d);caixa(fri,mx,x+z*(w/2-.25),y-.2,.2,.14,.36,.4)}}
  else LJ.sacadaPedra(b.corB?cor(b.corB):concreto,mx,x,y+.1,w,d)}
 // marquises e toldos
 if(b.marq){const h=b.marqH||.32;caixa(cor(b.marq),mx,W/2,pd-.55+h/2-.1,.85,W-.1,h,1.7);
  if(b.placaM){const c=cv(512,96),g=c.getContext('2d');g.fillStyle=b.marq;g.fillRect(0,0,512,96);g.fillStyle=b.placaM[1];g.font='bold 78px Arial';g.textAlign='center';g.fillText(b.placaM[0],256,74);const tl=tex(c),ml=mat({map:tl,emissive:0xffffff,emissiveMap:tl,emissiveIntensity:0});ml.userData.k=2.6;janelasNoite.push(ml);const q=new T.Mesh(new T.PlaneGeometry(6,1.12),ml);q.geometry.translate(W/2,pd-.6+h/2,1.72);q.applyMatrix4(mx);cena.add(q)}}
 const toldo=(x0,x1,c)=>{const g=new T.BoxGeometry(x1-x0,.06,1.5);g.rotateX(.42);g.translate((x0+x1)/2,pd-.75,.72);por(g,cor(c),mx);caixa(cor(tom(c,.8)),mx,(x0+x1)/2,pd-1.12,1.4,x1-x0,.2,.03)};
 if(b.toldo)toldo(.3,W-.3,b.toldo);if(b.rel)LJ.detalhar(b,{mx,W,H,pd,fh,plat,D});if(b.id==='deconto')PAC.M=mx.clone().multiply(new T.Matrix4().set(0,0,-1,0,0,1,0,0,1,0,0,0,0,0,0,1));else{LJ.relevo(b,vaos,{mx,W,H,pd,fh});for(const t of b.placa||[])LJ.letreiro(mx,t);for(const t of b.toldinho||[])LJ.KIT.toldo(mx,t[0],t[1],pd-.3,t[2])}
 if(b.marqT){const g=new T.BoxGeometry(W-.1,.1,1.7);g.rotateX(.3);g.translate(W/2,pd-.3,.8);por(g,mT,mx)}
 // cobertura
 if(b.telha){const h=telhado(b.telha,mx,W,H,D);if(b.telha!=='quatro'){const fr=b.telha==='frontao',s=new T.Shape();fr?(s.moveTo(0,0),s.lineTo(W,0),s.lineTo(W/2,h+.25)):(s.moveTo(0,0),s.lineTo(D,0),s.lineTo(D/2,h-.05));
   if(fr)for(const z of[0,-D+.05]){const g=new T.ShapeGeometry(s);if(z)g.rotateY(Math.PI),g.translate(W,0,0);g.translate(0,H,z+.0);por(g,par,mx)}else for(const x of[.01,W-.01]){const g=new T.ShapeGeometry(s);g.rotateY(x<1?-Math.PI/2:Math.PI/2);g.translate(x,H,x<1?-D:0);por(g,cor(tom(b.cor,.94),{side:2}),mx)}}}
 else{caixa(cor('#8b8780'),mx,W/2,H-plat+.05,-D/2,W-.4,.1,D-.4)}
 if(b.terraco)for(let i=0;i<14;i++)caixa(ferro,mx,.3+i*(W-.6)/13,H+.5,-.3,.04,1,.04),i||caixa(ferro,mx,W/2,H+1,-.3,W-.6,.05,.05);
 if(b.recuo){const r=b.recuo,rh=r.h*3;caixa(cor(r.cor),mx,W*.62,H+rh/2,-7,W*.7,rh,8);for(let f=0;f<r.h;f++)for(let i=0;i<r.n;i++)caixa(cor(vid,{roughness:.2}),mx,W*.32+i*W*.2,H+1.5+f*3,-2.98,1.5,1.3,.06),caixa(concreto,mx,W*.32+i*W*.2,H+.5+f*3,-2.6,2,.8,.8)}
 // laterais de esquina
 if(b.lateral)for(const x of[-.01,W+.01])for(let f=0;f<b.h;f++)for(let i=0;i<Math.floor((D-1.5)/2.6);i++){const v=f?pd+(f-1)*fh+.85+.72:1.7;caixa(fri,mx,x,v,-1.8-i*2.6,.1,1.75,1.25);caixa(b.jan==='veneziana'?cor(b.cj):cor(vid,{roughness:.2}),mx,x,v,-1.8-i*2.6,.14,1.45,.95)}
 const pt=(a,d)=>[A[0]+u[0]*a+n[0]*d,A[1]+u[1]*a+n[1]*d];const fz=b.rel?.frente||0;solidos.push([pt(0,.05+fz),pt(W,.05+fz),pt(W,-D),pt(0,-D)]);contato(pt(0,.03+fz),pt(W,.03+fz),n);
 if(b.id)locais[b.id]={...b,sm:(b.s[0]+b.s[1])/2};
}
R.em(745063768); // o casario ao fundo continua igual, mesmo mudando fachadas da Buarque
// ---------- Praça do Pacômio: ladrilho com meio-fio amarelo entre a rua e a lateral da Deconto ----------
{const l=[[4.3,0]],rc=2.6,zr=7.45;for(let i=0;i<=8;i++){const a=i/8*Math.PI/2;l.push([4.3-rc*(1-Math.cos(a)),zr-rc*(1-Math.sin(a))])}l.push([-4,zr],[-9.6,zr+.05],[-12.6,8.2],[-15.6,9.3],[-15.6,0]);const w=l.map(([x,z])=>{const v=new V(x,0,z).applyMatrix4(PAC.M);return[v.x,v.z]});PAC.pol=w;
 const tr=T.ShapeUtils.triangulateShape(l.map(q=>new T.Vector2(...q)),[]),p=[],u=[],id=[];w.forEach(([x,z],i)=>{p.push(x,chao(x,z)+CALC+.004,z);u.push(l[i][0]/3.2,l[i][1]/3.2)});for(const t of tr)id.push(...t);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(id);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){id.reverse();g.setIndex(id);g.computeVertexNormals()}guardar(p,id);por(g,mX);
 for(let i=1;i<w.length-2;i++){const[a,b]=[w[i],w[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=new T.Matrix4().makeRotationY(Math.atan2(b[0]-a[0],b[1]-a[1])).setPosition((a[0]+b[0])/2,(chao(...a)+chao(...b))/2+.07,(a[1]+b[1])/2);caixa(ama,m,0,0,0,.22,.2,L+.04)}{const a=w[0],b=w[1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=new T.Matrix4().makeRotationY(Math.atan2(b[0]-a[0],b[1]-a[1])).setPosition((a[0]+b[0])/2,(chao(...a)+chao(...b))/2+.07,(a[1]+b[1])/2);caixa(ama,m,0,0,0,.22,.2,L+.04)}
 window.LUGARES.pacomio(LJ.KIT,{M:PAC.M,chao:(x,z)=>chao(x,z)+CALC,poste,solido:circ,folha:LJ.KIT.folha})}
// ---------- casario ao fundo (contornos reais) ----------
const mV=mat({color:vid,roughness:.2,metalness:.5});mV.userData.semSombra=true;
const paleta=['#eadfc9','#dcc6a4','#f3eee3','#cfd3cf','#dfb9a0','#dcd6a9','#d3dcde','#c98f72','#e6cf8f','#b9c7b4'].map(c=>new T.Color(c));
// paredes com textura: 4 vãos por faixa (3,2 m cada), térreo e andares
function parede(terreo,est){const c=cv(1024,256),g=c.getContext('2d'),r2=cv(512,128),gr=r2.getContext('2d'),e=cv(512,128),ge=e.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1024,256);gr.fillStyle='rgb(0,225,0)';gr.fillRect(0,0,512,128);ge.fillStyle='#000';ge.fillRect(0,0,512,128);manchas(g,1024,256,16,'120,105,85',.12);graos(g,1024,256,5000,.06);
 g.fillStyle='rgba(0,0,0,.16)';g.fillRect(0,0,1024,4);g.fillStyle='rgba(255,255,255,.8)';g.fillRect(0,4,1024,8);if(terreo){const q=g.createLinearGradient(0,256,0,170);q.addColorStop(0,'rgba(70,58,44,.5)');q.addColorStop(1,'rgba(70,58,44,0)');g.fillStyle=q;g.fillRect(0,170,1024,86)}
 const esq=['#f4f2ec','#5d4331','#3f5a45','#2c2f33'][est],vidro=(x,y,w,h)=>{const q=g.createLinearGradient(x,y,x+w*.5,y+h);q.addColorStop(0,'#76909f');q.addColorStop(.5,'#34444f');q.addColorStop(1,'#1a2329');g.fillStyle=q;g.fillRect(x,y,w,h);gr.fillStyle='rgb(0,24,180)';gr.fillRect(x/2,y/2,w/2,h/2);if(R()<.45){ge.fillStyle=R()<.7?'#d99b48':'#cfc49a';ge.fillRect(x/2,y/2,w/2,h/2)}};
 const jan=(x,y,w,h)=>{g.fillStyle='rgba(90,78,62,.55)';g.fillRect(x-9,y-9,w+18,h+18);g.fillStyle='#f1ece0';g.fillRect(x-7,y-7,w+14,h+14);vidro(x,y,w,h);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x,y,w,7);g.strokeStyle=esq;g.lineWidth=6;g.strokeRect(x+3,y+3,w-6,h-6);g.lineWidth=4;g.beginPath();g.moveTo(x+w/2,y);g.lineTo(x+w/2,y+h);if(est<3){g.moveTo(x,y+h*.38);g.lineTo(x+w,y+h*.38)}g.stroke();g.fillStyle='#d8d2c4';g.fillRect(x-14,y+h+6,w+28,8);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x-14,y+h+14,w+28,5);
  if(est===1||est===2)for(const q of[x-w*.5-8,x+w+8]){g.fillStyle=esq;g.fillRect(q,y,w*.5,h);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;for(let k=6;k<h;k+=7){g.beginPath();g.moveTo(q+4,y+k);g.lineTo(q+w*.5-4,y+k);g.stroke()}}};
 for(let i=0;i<4;i++){const x=i*256+128;if(!terreo){est===3&&i%2?jan(x-34,92,68,70):jan(x-(est===3?66:40),70,est===3?132:80,108);continue}
  const k=(i+est)%4;if(k===0){g.fillStyle='#efe9dc';g.fillRect(x-48,42,96,214);g.fillStyle=['#5b3d29','#3e2a1e','#4a5a48','#6d6f70'][est];g.fillRect(x-40,50,80,206);g.fillStyle='rgba(0,0,0,.35)';for(const q of[-34,4])for(const y of[62,150])g.fillRect(x+q,y,30,y<100?74:92);vidro(x-34,56,68,34)}
  else if(k===1&&est!==1){g.fillStyle='#8d9092';g.fillRect(x-104,44,208,212);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=2;for(let y=54;y<256;y+=13){g.beginPath();g.moveTo(x-104,y);g.lineTo(x+104,y);g.stroke()}}
  else if(k===2&&est!==2){g.fillStyle='#3a3a3a';g.fillRect(x-108,56,216,172);vidro(x-100,64,200,156);g.fillStyle='#cfcfca';g.fillRect(x-2,64,4,156)}
  else jan(x-42,78,84,100)}
 const t=tex(c,1),tr=new T.CanvasTexture(r2),te=tex(e,1);tr.wrapS=tr.wrapT=T.RepeatWrapping;const m=mat({map:t,roughnessMap:tr,metalnessMap:tr,roughness:1,metalness:1,vertexColors:true,emissive:0xffffff,emissiveMap:te,emissiveIntensity:0});m.userData.k=.42;m.userData.parede=1;janelasNoite.push(m);return m}
const PT=[0,1,2,3].map(i=>parede(1,i)),PA=[0,1,2,3].map(i=>parede(0,i)),mCapa=cor('#8d8980'),mPeit=cor('#cdc7b9');
function quadra(m,a,b,y0,y1,u0,u1,c,v1=1){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([a[0],y0,a[1],b[0],y0,b[1],b[0],y1,b[1],a[0],y0,a[1],b[0],y1,b[1],a[0],y1,a[1]],3));g.setAttribute('uv',new T.Float32BufferAttribute([u0,0,u1,0,u1,v1,u0,0,u1,v1,u0,v1],2));g.computeVertexNormals();if(c)pintar(g,c);por(g,m)}
for(const p of M.predios){let P=p.p;const cx=P.reduce((a,q)=>a+q[0],0)/P.length,cz=P.reduce((a,q)=>a+q[1],0)/P.length;let ar=0;P.forEach((a,i)=>{const b=P[(i+1)%P.length];ar+=a[0]*b[1]-b[0]*a[1]});if(ar>0)P=[...P].reverse();
 const hs=P.map(q=>chao(...q)),y0=Math.min(...hs)-.5,y=Math.max(...hs)+.12,n=p.l||[1,1,2,2,2,3][R()*6|0],H=n*3.2,c=paleta[R()*paleta.length|0],est=R()*4|0,telh=P.length===4&&n<3;
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.3)continue;const v=Math.max(1,Math.round(l/3.2)),u=(R()*4|0)/4;
  const cb=cor('#8b8274');quadra(cb,a,b,y0,y,0,1);quadra(PT[est],a,b,y,y+3.2,u,u+v/4,c);if(n>1)quadra(PA[est],a,b,y+3.2,y+H,u,u+v/4,c,n-1);
  if(l>1.5){const m=new T.Matrix4().makeRotationY(Math.atan2(-(b[1]-a[1]),b[0]-a[0])).setPosition((a[0]+b[0])/2,0,(a[1]+b[1])/2);caixa(mPeit,m,0,y+H-.05+(telh?0:.3),0,l+.24,telh?.2:.8,.24);const nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,s=(nx*((a[0]+b[0])/2-cx)+nz*((a[1]+b[1])/2-cz))>0?1:-1;contato(a,b,[nx*s,nz*s])}}
 if(telh){const a=P[0],b=P[1],d=P[3];const W=Math.hypot(b[0]-a[0],b[1]-a[1]),D=Math.hypot(d[0]-a[0],d[1]-a[1]);let u=[(b[0]-a[0])/W,(b[1]-a[1])/W],n=[-u[1],u[0]],o=a;if((d[0]-a[0])*n[0]+(d[1]-a[1])*n[1]>0){o=b;u=[-u[0],-u[1]];n=[-n[0],-n[1]]}
  telhado('quatro',new T.Matrix4().makeBasis(new V(u[0],0,u[1]),new V(0,1,0),new V(n[0],0,n[1])).setPosition(o[0],y+H,o[1]),W,0,D)}
 else{const g=new T.ShapeGeometry(new T.Shape(P.map(q=>new T.Vector2(q[0],-q[1]))));g.rotateX(-Math.PI/2);g.translate(0,y+H+.1,0);por(g,mCapa);if(n>2)caixa(cor('#b9b4a8'),new T.Matrix4().setPosition(cx,y+H,cz),0,.9,0,2.2,1.8,2.2)}
 solidos.push(P)}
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
 const c=cv(256,64),t=c.getContext('2d');t.fillStyle='#2f4a2a';t.fillRect(0,0,256,64);t.fillStyle='#f2e6c0';t.font='italic 26px Georgia';t.textAlign='center';t.fillText('Jardim Gastronômico',128,41);const tl=tex(c),ml=mat({map:tl,side:2,emissive:0xffffff,emissiveMap:tl,emissiveIntensity:0});ml.userData.k=2;janelasNoite.push(ml);const q=new T.Mesh(new T.PlaneGeometry(2.6,.65),ml);q.geometry.rotateY(-Math.PI/2);q.position.set(0,0,0);q.geometry.translate(0,2.7,0);q.applyMatrix4(m(141.7,8.5));cena.add(q);
 solidos.push([lado(138,15.5),lado(145.5,15.5),lado(145.5,17),lado(138,17)])}
// ---------- mobiliário ----------
function circ(x,z,r){const p=[];for(let i=0;i<6;i++)p.push([x+Math.cos(i*Math.PI/3)*r,z+Math.sin(i*Math.PI/3)*r]);solidos.push(p)}
function poste(x,z,y=chao(x,z)+CALC){const m=new T.Matrix4().setPosition(x,y,z);const c=(r1,r2,h,v,mt=ferro)=>{const g=new T.CylinderGeometry(r1,r2,h,10);g.translate(0,v,0);por(g,mt,m)};
 c(.16,.24,.7,.35);c(.075,.12,2.7,2);c(.13,.08,.16,3.38);c(.24,.13,.52,3.72,mLamp);c(.03,.29,.24,4.08);
 caixa(ferro,m,0,2.75,0,1.2,.04,.04);for(const s of[-.5,.5]){const g=new T.CylinderGeometry(.17,.11,.16,9);g.translate(s,2.32,0);por(g,mad,m);LJ.KIT.folha(m,s,2.36,0,.17,.24,['#d9443a','#e88aa0'])}
 circ(x,z,.22);lamps.push([x,y+3.7,z,0])}
function vasao(x,z){const m=new T.Matrix4().setPosition(x,chao(x,z)+CALC,z);const g=new T.CylinderGeometry(.62,.4,.6,12);g.translate(0,.3,0);por(g,vaso,m);LJ.KIT.folha(m,0,.58,0,.55,1.15,['#d9443a','#e8a13a','#f1e6da']);circ(x,z,.6)}
function banco(s,o){const p=lado(s,o),a=at(s),m=new T.Matrix4().makeRotationY(Math.atan2(a.dx,a.dz)).setPosition(p[0],alt(s)+CALC,p[1]);const l=o>0?1:-1;caixa(mad,m,0,.45,0,.5,.07,1.9);for(const z of[-.7,.7])caixa(ferro,m,0,.22,z,.45,.44,.08);circ(p[0],p[1],.55)}
const canto=(s,l)=>CAL[l].some(([a,b])=>s>a+1.5&&s<b-1.5);
for(let s=108;s<400;s+=17)for(const l of[-1,1]){const q=s+(l>0?8:0);if(canto(q,l))poste(...lado(q===210&&l<0?218.2:q,l*4.9))}
for(let s=115;s<395;s+=13)for(const l of[-1,1]){const q=s+(l>0?4:0);if(canto(q,l)&&!(l<0?q===219:q===119))vasao(...lado(q,l*5))}
for(const[s,o]of[[50,9.5],[55,9.5],[60,9.5],[300,6.2],[260,6],[296,-6],[104,8.5]])banco(s,o);
// árvores
const copas=[cor('#4f7a35'),cor('#5e8a3c'),cor('#33502a')],tronco=cor('#54432f');
const mFolha=(()=>{const c=cv(256,256),g=c.getContext('2d');for(let i=0;i<420;i++){const a=R()*6.283,d=Math.sqrt(R())*108,v=R();g.save();g.translate(128+Math.cos(a)*d,128+Math.sin(a)*d);g.rotate(R()*6.283);g.fillStyle=`rgb(${70+v*95},${98+v*100},${38+v*48})`;g.beginPath();g.ellipse(0,0,13+R()*7,5+R()*3,0,0,7);g.fill();g.strokeStyle='rgba(30,45,15,.35)';g.beginPath();g.moveTo(-12,0);g.lineTo(12,0);g.stroke();g.restore()}
 return mat({map:tex(c),alphaTest:.42,side:T.DoubleSide,vertexColors:true,roughness:.95})})();
function arvore(x,z,e=1,y){y=y??chao(x,z);const m=new T.Matrix4().makeRotationY(R()*6).scale(new V(e,e,e)).setPosition(x,y,z);const g=new T.CylinderGeometry(.13,.27,3,8);g.translate(0,1.5,0);por(g,tronco,m);
 for(let i=0;i<4;i++){const b=new T.CylinderGeometry(.04,.09,1.7,5);b.translate(0,.85,0);b.rotateZ(.7);b.rotateY(i*1.57+.4);b.translate(0,2.5,0);por(b,tronco,m)}
 const P=[],N=[],U=[],Q=[],k=.8+R()*.35,tm=[.85+R()*.3,.9+R()*.2,.8+R()*.25],v=new V(),q=new T.Quaternion(),eu=new T.Euler(),cn=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
 for(let i=0;i<38;i++){const a=i*2.39996,h=1-2*(i+.5)/38,rr=Math.sqrt(1-h*h),d=.62+R()*.38,cx=Math.cos(a)*rr*1.85*d,cy=4.25+h*1.45*d,cz=Math.sin(a)*rr*1.85*d,s=.8+R()*.42;eu.set(R()*3,R()*6,R()*3);q.setFromEuler(eu);const som=(.62+.38*(h*.5+.5))*k*(.7+.3*d);
  for(const[u,w]of cn){v.set(u*s,w*s,0).applyQuaternion(q);P.push(cx+v.x,cy+v.y,cz+v.z);const l=Math.hypot(cx,cy-3.6,cz)||1;N.push(cx/l,(cy-3.6)/l,cz/l);U.push((u+1)/2,(w+1)/2);Q.push(som*tm[0],som*tm[1],som*tm[2])}}
 const f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute(P,3));f.setAttribute('normal',new T.Float32BufferAttribute(N,3));f.setAttribute('uv',new T.Float32BufferAttribute(U,2));f.setAttribute('color',new T.Float32BufferAttribute(Q,3));por(f,mFolha,m)}
function araucaria(x,z,e,y){const m=new T.Matrix4().makeScale(e,e,e).setPosition(x,y??chao(x,z),z);const g=new T.CylinderGeometry(.12,.28,9,6);g.translate(0,4.5,0);por(g,tronco,m);for(let i=0;i<4;i++){const c=new T.CylinderGeometry(3-i*.35,.5,.9,9);c.translate(0,6.9+i*.75,0);por(c,copas[2],m)}}
for(const[s,o,e]of[[46,10,1.5],[63,9.8,1.7],[98,9.4,1.2],[104,9.6,1.3],[111,9.3,1.1],[24,-15,1.4],[31,-20,1.2],[40,-14,1.5],[48,-19,1.3],[53,-12,1.4],[58,-10.5,.9],[326,-13,1.3],[331,-14,1.1]]){const p=lado(s,o);arvore(p[0],p[1],e);if(o>-9.5)circ(p[0],p[1],.4)}
for(let i=0;i<7;i++){const x=14-i*8,z=77;arvore(x,z,.8);circ(x,z,.3)}
for(let i=0;i<5;i++){const x=24+i*9,z=15.6;arvore(x,z,.8);circ(x,z,.3)}
for(let i=0;i<150;i++){const a=R()*6.28,d=210+R()*190,x=40+Math.cos(a)*d,z=130+Math.sin(a)*d,q=proj(x,z);const rp=ruaPerto(x,z);if(q.d<60||rp.d<rp.w/2+4)continue;const y=chao(x,z)-.4;R()<.35?araucaria(x,z,1+R()*.6,y):arvore(x,z,1.2+R(),y)}
for(let[x,z,e]of ARV){if(dentro(PAC.pol,x,z)){const v=new V(-17.5,0,3).applyMatrix4(PAC.M);x=v.x;z=v.z}arvore(x,z,e);circ(x,z,.22)}
// faixas de pedestre
const fx=mat({color:'#e9e7e0',transparent:true,opacity:.85});fx.userData.semSombra=true;
for(const s of[69,99,216,243.5,263,314])for(let o=-3.6;o<3.7;o+=1.02)tre(fx,s-1.5,s+1.5,o,o+.55,.025,3);
// ---------- Praça Loureiro da Silva ----------
const anim=[];let praca;
{const pol=[[10.4,17.4],lado(327,8.2),lado(331,8.2),lado(335,8.2),lado(339,8.2),lado(343,8.2),lado(345,21),[36.8,-25],[48.9,-22.3],[49.9,-15.8],[65.4,-14.8],[66.8,17.4]],yb=x=>chao(x[0],x[1]);
 const s=new T.Shape(pol.map(p=>new T.Vector2(p[0],-p[1]))),g=new T.ShapeGeometry(s);g.rotateX(-Math.PI/2);const y=alt(335)+.12;g.translate(0,y,0);const u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/3.2,p.getZ(i)/3.2);guardar(p.array,g.index.array);praca={pol,y};por(g,mP);
 {const h=new T.ExtrudeGeometry(s,{depth:2,bevelEnabled:false});h.rotateX(-Math.PI/2);h.translate(0,y-2.02,0);por(h,mM)}
 // lampiões da praça
 for(const[x,z]of[[15,-1.5],[13.5,15.5],[27,-3],[41,-9],[42.2,13]])poste(x,z,y);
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
placaRua(68,5,'AV. INDEPENDÊNCIA');placaRua(214,5,'AV. RIO BRANCO');placaRua(237.6,-5,'R. ARDUÍNO D’ARRIGO');placaRua(281.5,-5,'R. BORGES DE MEDEIROS');placaRua(311.5,5,'AV. PRES. VARGAS');placaRua(20,-5,'R. BUARQUE DE MACEDO');
// ---------- vagas (os carros são criados em veiculos.js, com física) ----------
const est=[];for(let s=116;s<238;s+=5.6)if(R()<.72)est.push([s,-3]);for(let s=238;s<308;s+=5.6)if(R()<.72&&!(s>240&&s<245))est.push([s,3]);for(let s=346;s<395;s+=6)if(R()<.6)est.push([s,3]);
for(const[s,o]of est){const p=lado(s,o),a=at(s);vagas.push({x:p[0],z:p[1],a:Math.atan2(a.dx,a.dz),cor:CC[R()*8|0],alto:R()<.4})}
// serra ao fundo
{const cs=['#5d7a63','#6f8a7c','#8aa098'];cs.forEach((c,i)=>{const r=430+i*90,p=[],n=120;for(let k=0;k<=n;k++){const a=k/n*6.2832,h=26+i*20+Math.sin(a*5+i)*13+Math.sin(a*13+i*2)*7+Math.sin(a*29)*3;p.push(40+Math.cos(a)*r,-20,130+Math.sin(a)*r,40+Math.cos(a)*r,h,130+Math.sin(a)*r)}const id=[];for(let k=0;k<n;k++){const a=k*2;id.push(a,a+1,a+2,a+1,a+3,a+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,side:2,fog:false}));m.userData.cor=c;cena.add(m);anim['serra']=(anim['serra']||[]).concat(m)})}
{const c=cv(8,64),g=c.getContext('2d'),q=g.createLinearGradient(0,64,0,0);q.addColorStop(0,'rgba(0,0,0,.5)');q.addColorStop(.4,'rgba(0,0,0,.18)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,8,64);const m=new T.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});m.userData.semSombra=m.userData.perto=true;
 for(const[a,b,n]of contatos){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(l/4)),p=[],u=[],id=[];for(let i=0;i<=k;i++){const x=a[0]+(b[0]-a[0])*i/k,z=a[1]+(b[1]-a[1])*i/k;for(const d of[0,1.3]){const X=x+n[0]*d,Z=z+n[1]*d,q=proj(X,Z);p.push(X,(q.d<18?alt(q.s)+CALC:chao(X,Z)-.1)+.035,Z);u.push(0,d?1:0)}if(i<k)id.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(id);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){id.reverse();g.setIndex(id);g.computeVertexNormals()}por(g,m)}}
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(fios,3));cena.add(new T.LineSegments(g,new T.LineBasicMaterial({color:'#24262a'})))}
// cones em todo o limite do mapa: fechados nas ruas, espaçados no resto; placa em cada rua que sai
const coneGeo=(()=>{const l=[];const add=(g,c)=>{g=g.toNonIndexed();pintar(g,new T.Color(c));g.deleteAttribute('uv');l.push(g)};add(new T.BoxGeometry(.44,.05,.44).translate(0,.025,0),'#d4531a');const f=(y0,y1,c)=>{const r=y=>.17*(1-y/.86);add(new T.CylinderGeometry(r(y1),r(y0),y1-y0,9,1,true).translate(0,(y0+y1)/2,0),c)};f(.05,.26,'#e8601c');f(.26,.4,'#f4f2ec');f(.4,.53,'#e8601c');f(.53,.62,'#f4f2ec');f(.62,.75,'#e8601c');return merge(l)})();
const mCone=mat({vertexColors:true,roughness:.6});
{const l=[],n=Math.round(2*Math.PI*LIM.r/.95);for(let i=0;i<n;i++){const a=i/n*6.28319,x=LIM.x+Math.cos(a)*LIM.r,z=LIM.z+Math.sin(a)*LIM.r,v=ruaPerto(x,z),rua=v.d<v.w/2+.6;if(!rua&&i%4)continue;if(!rua&&solidos.some(P=>dentro(P,x,z)))continue;l.push([x,chao(x,z)-(rua?.02:.1),z,a])}
 const m=new T.Matrix4();for(let k=0;k<l.length;k+=40){const t=l.slice(k,k+40),im=new T.InstancedMesh(coneGeo,mCone,t.length);t.forEach((p,i)=>{m.makeRotationY(p[3]).setPosition(p[0],p[1],p[2]);im.setMatrixAt(i,m)});im.computeBoundingSphere();cena.add(im)}LIM.cones=l.length;
 const c=cv(512,160),g=c.getContext('2d');g.fillStyle='#f4f2ec';g.fillRect(0,0,512,160);g.fillStyle='#e8601c';for(let x=-160;x<640;x+=80){g.beginPath();g.moveTo(x,160);g.lineTo(x+40,160);g.lineTo(x+80,112);g.lineTo(x+40,112);g.fill()}g.fillStyle='#1d1d1d';g.font='bold 74px Arial';g.textAlign='center';g.fillText('FIM DO MAPA',256,88,480);const mp=mat({map:tex(c),side:T.DoubleSide});LIM.saidas=[];
 for(const s of SEG){const f=t=>Math.hypot(s[0]+t*(s[2]-s[0])-LIM.x,s[1]+t*(s[3]-s[1])-LIM.z)-LIM.r;if(f(0)*f(1)>=0)continue;let a=0,b=1;for(let i=0;i<20;i++){const h=(a+b)/2;f(a)*f(h)<=0?b=h:a=h}const x=s[0]+a*(s[2]-s[0]),z=s[1]+a*(s[3]-s[1]),l2=Math.hypot(s[2]-s[0],s[3]-s[1]);let dx=(s[2]-s[0])/l2,dz=(s[3]-s[1])/l2;if(dx*(x-LIM.x)+dz*(z-LIM.z)<0){dx=-dx;dz=-dz}LIM.saidas.push([x,z,s[6]]);
  const mx=new T.Matrix4().makeRotationY(Math.atan2(-dx,-dz)).setPosition(x+dx*1.4,chao(x,z),z+dz*1.4);por(new T.PlaneGeometry(3.4,1.06).translate(0,1.35,.05),mp,mx);for(const q of[-1.4,1.4])caixa(cor('#6b5642'),mx,q,.9,0,.1,1.8,.08)}}
fechar();TX.postes(lamps,LIM.x,LIM.z,LIM.r+45);
// ---------- colisão ----------
const sol=solidos.map(P=>{const cx=P.reduce((a,p)=>a+p[0],0)/P.length,cz=P.reduce((a,p)=>a+p[1],0)/P.length;return{P,cx,cz,r:Math.max(...P.map(p=>Math.hypot(p[0]-cx,p[1]-cz)))}});
const GS=new Map(),cel=v=>Math.floor(v/20);for(const q of sol){q.y=chao(q.cx,q.cz);for(let i=cel(q.cx-q.r-1);i<=cel(q.cx+q.r+1);i++)for(let j=cel(q.cz-q.r-1);j<=cel(q.cz+q.r+1);j++){const k=i+','+j;GS.has(k)?GS.get(k).push(q):GS.set(k,[q])}}
const perto=(x,z)=>GS.get(cel(x)+','+cel(z))||[],tapado=(x,z)=>perto(x,z).some(q=>q.r>4&&dentro(q.P,x,z));
function colidir(x,z,r){let hit=0,nx=0,nz=0;for(const q of perto(x,z)){const ex=x-q.cx,ez=z-q.cz;if(ex*ex+ez*ez>(q.r+r)**2)continue;let dn=1e9,bx,bz,den=false;const P=q.P;
  for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],vx=b[0]-a[0],vz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz||1))),px=a[0]+t*vx,pz=a[1]+t*vz,d=Math.hypot(x-px,z-pz);if(d<dn){dn=d;bx=px;bz=pz}if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])den=!den}
  if(den||dn<r){let ux=x-bx,uz=z-bz,l=Math.hypot(ux,uz)||1e-6;ux/=l;uz/=l;if(den){ux=-ux;uz=-uz;x=bx+ux*r;z=bz+uz*r}else{x=bx+ux*r;z=bz+uz*r}hit=1;nx=ux;nz=uz}}
 return{x,z,hit,nx,nz}}
function altura(x,z){if(dentro(praca.pol,x,z))return praca.y;if(dentro(PAC.pol,x,z))return chao(x,z)+CALC;const q=proj(x,z);if(q.d<17){let y=alt(q.s);if(q.d>RUA&&canto2(q.s,q.o))y+=CALC;return y}const v=ruaPerto(x,z),f=v.d-v.w/2;return chao(x,z)+(f<0?-.03:f<2.6?.11:-.12)}
const canto2=(s,o)=>CAL[o<0?-1:1].some(([a,b])=>s>=a&&s<=b)||o<0&&s>245.6&&s<252.6;
return{at,pos,lado,proj,alt,altura,colidir,locais,lamps,lotes,janelasNoite,anim,vagas,CC,LIM,chaoFis,ruaPerto,chao,tapado,coneGeo,mCone,RUA,CALC,sMin,sMax,mat,cor,canto2,sol};
};
