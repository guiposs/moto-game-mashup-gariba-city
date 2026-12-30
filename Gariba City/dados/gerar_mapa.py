# Converte dados/osm.json (OpenStreetMap, ODbL) em js/mapa.js, em metros. x = leste, z = sul.
import json,math
LA,LO=-29.2550,-51.5305;K=111320*math.cos(math.radians(LA))
xy=lambda p:[round((p['lon']-LO)*K,1),round((LA-p['lat'])*110860,1)]
eixo=[[13.5,410.9],[13.1,408.6],[18.7,375.3],[18.5,340.8],[18.6,313.1],[21.2,300.4],[27.6,288.2],[43.5,266.6],[57.8,251.7],[75.5,234.0],[85.8,224.2],[94.1,205.6],[97.6,188.6],[97.8,172.3],[95.6,157.4],[90.0,141.2],[79.1,125.3],[59.4,100.0],[45.9,85.7],[31.8,67.7],[26.4,60.8],[0.9,23.6],[-42.8,-32.7],[-47.6,-39.0],[-66.3,-71.4],[-68.3,-81.8]]
def segd(p,a,b):
    vx,vy=b[0]-a[0],b[1]-a[1];t=max(0,min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/((vx*vx+vy*vy) or 1)))
    return math.dist(p,(a[0]+t*vx,a[1]+t*vy))
de=lambda p:min(segd(p,a,b) for a,b in zip(eixo,eixo[1:]))
ruas,pred=[],[]
els=json.load(open('dados/osm.json',encoding='utf8'))['elements']
for e in els:
    t=e.get('tags',{});g=e.get('geometry')
    if not g: continue
    pts=[xy(p) for p in g]
    if 'highway' in t and t['highway'] not in('steps','service','footway'):
        if 'Buarque' in t.get('name','') and min(de(p) for p in pts)<1: continue
        if min(math.hypot(p[0]-40,p[1]-130) for p in pts)<330: ruas.append(dict(n=t.get('name',''),p=pts,w=9 if t['highway'] in('tertiary','residential') else 8))
    elif 'building' in t:
        pts=pts[:-1]
        c=[sum(p[0] for p in pts)/len(pts),sum(p[1] for p in pts)/len(pts)]
        if math.hypot(c[0]-40,c[1]-130)<340 and min(de(p) for p in pts)>27 and de(c)>30:
            pred.append(dict(p=pts,l=int(float(t.get('building:levels',0) or 0))))
open('js/mapa.js','w',encoding='utf8').write('// Gerado por dados/gerar_mapa.py - (c) colaboradores do OpenStreetMap, ODbL\nwindow.MAPA='+json.dumps(dict(eixo=eixo,ruas=ruas,predios=pred),ensure_ascii=False,separators=(',',':'))+';\n')
print(len(ruas),len(pred))
