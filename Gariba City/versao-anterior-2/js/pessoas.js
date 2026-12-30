// Pessoas de malha única com esqueleto: a pele acompanha joelhos, cotovelos e pescoço sem emendas.
// Frente = +z, esquerda = +x, pés em y 0. Expõe window.criarPessoas(THREE, mergeGeometries)
window.criarPessoas=function(T,merge){
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.82}),O={raiz:0,tronco:1,cabeca:2,cE:3,kE:4,pE:5,cD:6,kD:7,pD:8,bE:9,aE:10,bD:11,aD:12};
const tom=(c,k)=>{const q=new T.Color(c);return q.multiplyScalar(k)};
// anéis horizontais de baixo para cima: [y, x, z, raioX, raioZ, cor, pesos {osso:peso}]
function pele(an,n){const P=[],K=[],SI=[],SW=[],I=[];const vert=(x,y,z,a)=>{P.push(x,y,z);K.push(a[5].r,a[5].g,a[5].b);const w=Object.entries(a[6]);for(let i=0;i<4;i++){SI.push(w[i]?O[w[i][0]]:0);SW.push(w[i]?w[i][1]:0)}};
 for(const a of an)for(let i=0;i<n;i++){const t=i/n*6.283185;vert(a[1]+Math.cos(t)*a[3],a[0],a[2]+Math.sin(t)*a[4],a)}
 for(let q=0;q<an.length-1;q++)for(let i=0;i<n;i++){const a=q*n+i,b=q*n+(i+1)%n;I.push(a,a+n,b,b,a+n,b+n)}
 const u=an.length-1,c=P.length/3;vert(an[0][1],an[0][0],an[0][2],an[0]);vert(an[u][1],an[u][0],an[u][2],an[u]);for(let i=0;i<n;i++)I.push(c,i,(i+1)%n,c+1,u*n+(i+1)%n,u*n+i);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(SW,4));return g.toNonIndexed()}
// peça rígida presa a um osso (nariz, olhos, cabelo, chapéu)
function peca(g,cor,osso){if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');const n=g.attributes.position.count,c=new T.Color(cor),k=new Float32Array(n*3),s=new Uint16Array(n*4),w=new Float32Array(n*4);for(let i=0;i<n;i++){k.set([c.r,c.g,c.b],i*3);s[i*4]=O[osso];w[i*4]=1}g.setAttribute('color',new T.BufferAttribute(k,3));g.setAttribute('skinIndex',new T.BufferAttribute(s,4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4));return g}
const ovo=(x,y,z,a,b,c,n=10,m=7)=>new T.SphereGeometry(1,n,m).scale(a,b,c).translate(x,y,z);
// mechas: ondula a superfície do cabelo
function tufo(g,k){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.hypot(x,y,z)||1,a=Math.atan2(x,z),f=1+k/l*(Math.sin(a*9+y*30)*.6+Math.sin(a*17-y*55)*.4);p.setXYZ(i,x*f,y*f,z*f)}g.computeVertexNormals();return g}
function pessoa(o){
 const F=!!o.mulher,G=[],cam=new T.Color(o.camisa),cam2=tom(o.camisa,.82),cal=new T.Color(o.calca),cal2=tom(o.calca,.85),pl=new T.Color(o.pele),pl2=tom(o.pele,.86),sap=new T.Color(o.sapato||'#2a2220'),cinto=new T.Color('#2b201a');
 // tronco: quadril, cinto, camisa, ombros, gola
 const r=(y,rx,rz,c,w,z=0)=>[y,0,z,rx,rz,c,w],R={raiz:1},M={raiz:.5,tronco:.5},X={tronco:1},om=F?.9:1;
 G.push(pele([r(.84,.09,.075,cal2,R),r(.88,.145,.1,cal,R,-.008),r(.94,F?.172:.162,.115,cal,R,-.01),r(1.0,F?.158:.158,.108,cal,R,-.004),r(1.0,.161,.111,cinto,R),r(1.025,.158,.108,cinto,R),r(1.02,F?.163:.168,.116,cam2,{raiz:.8,tronco:.2}),r(1.1,F?.136:.157,.104,cam,M,.004),r(1.2,F?.142:.166,F?.112:.112,cam,{raiz:.15,tronco:.85},.008),r(1.29,F?.158:.182,F?.13:.121,cam,X,F?.018:.012),r(1.37,.186*om,.115,cam,X,.006),r(1.43,.172*om,.095,cam,X,-.002),r(1.47,.125*om,.077,cam,X,-.008),r(1.5,.074,.066,cam,X,-.006),r(1.515,.06,.061,cam2,X,-.002)],14));
 // pescoço e cabeça
 const H={cabeca:1};G.push(pele([r(1.46,.052,.054,pl2,X,-.006),r(1.51,.05,.052,pl2,{tronco:.6,cabeca:.4},-.002),r(1.555,.05,.056,pl2,H,.004),r(1.565,.054,.074,pl,H,.02),r(1.59,.064,.086,pl,H,.02),r(1.625,.071,.092,pl,H,.015),r(1.665,.075,.095,pl,H,.01),r(1.71,.074,.095,pl,H,.004),r(1.755,.062,.08,pl,H,0),r(1.785,.034,.046,pl,H,-.002)],14));
 const cab=o.cabelo;G.push(peca(ovo(0,1.638,.108,.012,.022,.016,8,6),pl2,'cabeca'),peca(new T.BoxGeometry(.04,.007,.012).translate(0,1.594,.1),'#8a4038','cabeca'));
 for(const s of[-1,1]){G.push(peca(ovo(s*.076,1.648,-.002,.01,.028,.018,6,5),pl2,'cabeca'),peca(ovo(s*.029,1.664,.092,.013,.0085,.009,8,5),'#f3efe8','cabeca'),peca(ovo(s*.029,1.664,.099,.0062,.0068,.004,6,5),'#2b1c12','cabeca'),peca(new T.BoxGeometry(.03,.006,.012).rotateZ(-s*.1).translate(s*.03,1.685,.096),cab,'cabeca'))}
 if(o.barba)G.push(peca(ovo(0,1.585,.045,.062,.034,.064,10,6),tom(cab,.95),'cabeca'));
 if(!o.capacete){G.push(peca(tufo(new T.SphereGeometry(1,20,11,0,6.2832,0,F?1.95:1.86).scale(.0875,F?.112:.104,.112),F?.007:.0055).rotateX(-.5).translate(0,1.694,-.01),cab,'cabeca'));if(F)G.push(peca(ovo(0,1.585,-.062,.078,.145,.046,10,8),cab,'cabeca'))}
 if(o.chapeu)G.push(peca(new T.CylinderGeometry(.19,.2,.012,20).translate(0,1.735,0),o.chapeu,'cabeca'),peca(new T.CylinderGeometry(.078,.096,.1,16).translate(0,1.785,-.002),o.chapeu,'cabeca'),peca(new T.CylinderGeometry(.0975,.098,.022,16).translate(0,1.75,-.002),'#1d1713','cabeca'));
 if(o.capacete)G.push(peca(new T.SphereGeometry(1,20,12,0,6.2832,0,2.05).scale(.124,.138,.146).rotateX(-.5).translate(0,1.69,-.012),o.capacete,'cabeca'),peca(new T.BoxGeometry(.17,.012,.07).rotateX(.15).translate(0,1.752,.125),'#17181a','cabeca'));
 for(const s of[1,-1]){const l=s>0?'E':'D',c='c'+l,k='k'+l,p='p'+l,b='b'+l,a='a'+l,e=(y,x,z,rx,rz,co,w)=>[y,s*x,z,rx,rz,co,w];
  // perna contínua do tornozelo ao quadril
  G.push(pele([e(.07,.1,-.008,.05,.058,cal2,{[k]:1}),e(.1,.1,-.008,.05,.057,cal,{[k]:1}),e(.28,.1,-.018,.058,.066,cal,{[k]:1}),e(.4,.1,-.01,.056,.062,cal,{[k]:1}),e(.46,.1,-.002,.058,.063,cal,{[k]:.75,[c]:.25}),e(.505,.1,.002,.06,.066,cal,{[k]:.5,[c]:.5}),e(.55,.099,0,.063,.069,cal,{[k]:.25,[c]:.75}),e(.63,.098,0,.07,.077,cal,{[c]:1}),e(.76,.095,0,.08,.09,cal,{[c]:1}),e(.86,.09,-.004,.086,.1,cal,{[c]:.8,raiz:.2}),e(.95,.08,-.008,.08,.1,cal,{[c]:.35,raiz:.65})],10));
  G.push(pele([e(0,.1,.04,.042,.125,tom('#15110f',1),{[p]:1}),e(.02,.1,.04,.045,.132,sap,{[p]:1}),e(.05,.1,.034,.043,.118,sap,{[p]:1}),e(.075,.1,.012,.04,.08,sap,{[p]:1}),e(.11,.1,-.008,.038,.046,sap,{[p]:.5,[k]:.5})],10));
  // braço contínuo; manga curta ou comprida
  const m=o.manga?cam:pl,x=om;G.push(pele([e(.875,.262*x+.004,.006,.024,.029,m,{[a]:1}),e(.95,.256*x+.004,.004,.03,.034,m,{[a]:1}),e(1.05,.248*x+.003,0,.036,.04,m,{[a]:1}),e(1.09,.243*x+.002,0,.037,.04,m,{[a]:.75,[b]:.25}),e(1.125,.239*x+.002,-.002,.037,.041,m,{[a]:.5,[b]:.5}),e(1.16,.234*x+.002,0,.039,.042,m,{[a]:.25,[b]:.75}),e(1.2,.229*x+.001,0,.042,.044,m,{[b]:1}),e(1.2,.229*x+.001,0,.05,.054,cam2,{[b]:1}),e(1.29,.215*x,0,.052,.057,cam,{[b]:1}),e(1.37,.199*x,-.002,.057,.063,cam,{[b]:.85,tronco:.15}),e(1.425,.177*x,-.004,.056,.062,cam,{[b]:.6,tronco:.4}),e(1.46,.145*x,-.006,.044,.05,cam,{[b]:.25,tronco:.75})],10));
  G.push(pele([e(.755,.265*x+.004,.012,.01,.02,pl,{[a]:1}),e(.79,.266*x+.004,.012,.015,.034,pl,{[a]:1}),e(.835,.265*x+.004,.01,.018,.04,pl,{[a]:1}),e(.87,.263*x+.004,.006,.019,.032,pl2,{[a]:1}),e(.9,.26*x+.004,.005,.02,.025,pl2,{[a]:1})],8),peca(ovo(0,0,0,.011,.03,.012,6,5).rotateX(-.5).translate(s*(.258*x),.83,.052),pl,a))}
 for(const g of G)for(const k of Object.keys(g.attributes))if(!['position','normal','color','skinIndex','skinWeight'].includes(k))g.deleteAttribute(k);
 const me=new T.SkinnedMesh(merge(G),mat),B=[];const osso=(pai,x,y,z=0)=>{const b=new T.Bone();const q=pai?pai.userData.p:[0,0,0];b.position.set(x-q[0],y-q[1],z-q[2]);b.userData.p=[x,y,z];b.rotation.order='YXZ';if(pai)pai.add(b);B.push(b);return b};
 const raiz=osso(null,0,.95),tr=osso(raiz,0,1.05),ca=osso(tr,0,1.52);const bs={raiz,tr,ca};for(const[l,s]of[['E',1],['D',-1]]){bs['c'+l]=osso(raiz,s*.095,.9);bs['k'+l]=osso(bs['c'+l],s*.1,.505);bs['p'+l]=osso(bs['k'+l],s*.1,.09)}for(const[l,s]of[['E',1],['D',-1]]){bs['b'+l]=osso(tr,s*.185*om,1.415);bs['a'+l]=osso(bs['b'+l],s*.239*om,1.125)}
 me.add(raiz);me.updateMatrixWorld(true);me.bind(new T.Skeleton(B));ca.position.y-=.022;me.castShadow=true;me.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.3);const g=new T.Group();g.add(me);g.userData=bs;return g}
// caminhada e corrida: a 0 (parado) a 1 (correndo)
function andar(g,f,a){const u=g.userData,A=a*.95,c=Math.max(0,a-.5)*2;for(const[l,q]of[['E',0],['D',Math.PI]]){const s=Math.sin(f+q),k=Math.cos(f+q);u['c'+l].rotation.x=-s*A*.75-A*.08;u['k'+l].rotation.x=.04+Math.max(0,k)*A*1.55+Math.max(0,-s)*A*.25;u['p'+l].rotation.x=s*A*.25-Math.max(0,k)*A*.2;u['b'+l].rotation.x=s*A*.72;u['b'+l].rotation.z=l==='E'?.05:-.05;u['a'+l].rotation.x=-.16-A*.35-c*.9}
 u.raiz.position.y=.95-A*.03+Math.abs(Math.cos(f))*A*.045;u.raiz.rotation.y=-Math.sin(f)*A*.14;u.tr.rotation.y=Math.sin(f)*A*.26;u.tr.rotation.x=.02+c*.16;u.ca.rotation.y=-Math.sin(f)*A*.12}
// sentado na moto, pés nas pedaleiras e mãos nas manoplas
function pilotar(g){const u=g.userData;u.raiz.position.set(0,.965,-.305);u.tr.rotation.x=.27;u.ca.rotation.x=-.2;for(const[l,s]of[['E',1],['D',-1]]){u['c'+l].rotation.set(-1.27,s*.27,0);u['k'+l].rotation.x=1.52;u['p'+l].rotation.x=-.22;u['b'+l].rotation.set(-1.12,s*.15,0);u['a'+l].rotation.x=-.07}}
return{pessoa,andar,pilotar}};
