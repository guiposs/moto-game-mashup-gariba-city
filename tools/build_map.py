#!/usr/bin/env python3
"""Gera data/map.json (ruas, prédios, relevo) da região da Av. Independência, Garibaldi/RS.

Fontes: OpenStreetMap via Overpass (ODbL) e SRTM 30 m via OpenTopoData.
Uso: python3 tools/build_map.py [--refresh]   (respostas brutas ficam em data/raw/)
"""
import json, math, sys, time, urllib.parse, urllib.request
from pathlib import Path

S, W, N, E = -29.2608, -51.5312, -29.2542, -51.5112
LAT0, LON0 = (S + N) / 2, (W + E) / 2
MX, MZ = 111320 * math.cos(math.radians(LAT0)), 110850
GROW_W, GROW_N = 50, 70  # m além do recorte: fecha o centro histórico (Rua Buarque de Macedo); cabe na folga de 90 m das amostras de relevo
SRC_STEP, CELL, SIGMA = 30, 10, 32  # m: amostra SRTM, malha do jogo, suavização
ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data/raw"
WIDTH = dict(primary=9, secondary=7.5, tertiary=8, residential=7, unclassified=7, living_street=6,
             service=4, pedestrian=5, track=3.5, footway=2, path=1.5, steps=2, cycleway=2)


def xz(lat, lon):
    return round((lon - LON0) * MX, 2), round((LAT0 - lat) * MZ, 2)


def fetch(name, url, body):
    f = RAW / name
    if f.exists() and "--refresh" not in sys.argv:
        return json.loads(f.read_text())
    req = urllib.request.Request(url, urllib.parse.urlencode(body).encode(), {"User-Agent": "osm-map-builder/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r:
        d = json.load(r)
    if "elements" not in d and "results" not in d:
        raise SystemExit(f"resposta inesperada de {url}: {str(d)[:200]}")
    f.write_text(json.dumps(d))
    time.sleep(1.1)  # limite do OpenTopoData: 1 req/s
    return d


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    box = f"({S},{W},{N},{E})"
    osm = fetch("osm.json", "https://overpass-api.de/api/interpreter", {"data":
        f'[out:json][timeout:90];(way["highway"]{box};way["building"]{box};way["railway"="rail"]{box};'
        f'way["natural"]{box};way["landuse"]{box};way["leisure"]{box};nwr["name"]["highway"!~"."]{box};);out tags geom;'})

    X0, Z0 = xz(N, W); X1, Z1 = xz(S, E)
    src = [(x, z) for z in range(int(Z0) - 90, int(Z1) + 91, SRC_STEP) for x in range(int(X0) - 90, int(X1) + 91, SRC_STEP)]
    pts = []
    for i in range(0, len(src), 100):
        loc = "|".join(f"{LAT0 - z / MZ:.6f},{LON0 + x / MX:.6f}" for x, z in src[i:i + 100])
        res = fetch(f"elev_{i // 100:02}.json", "https://api.opentopodata.org/v1/srtm30m", {"locations": loc})["results"]
        pts += [(x, z, r["elevation"]) for (x, z), r in zip(src[i:i + 100], res) if r["elevation"] is not None]

    X0 -= GROW_W; Z0 -= GROW_N
    # Centro histórico: segunda consulta, só com o que ainda não veio na primeira; entra no fim, porque o índice do prédio é a semente da aparência dele
    c = "(-29.2565,-51.5350,-29.2515,-51.5285)"
    more = fetch("osm_centro.json", "https://overpass-api.de/api/interpreter", {"data":
        f'[out:json][timeout:50];(way["highway"]{c};way["building"]{c};nwr["name"]["highway"!~"."]{c};);out tags geom;'})
    seen = {(e["type"], e["id"]) for e in osm["elements"]}
    near = lambda e: any(q and X0 < xz(q["lat"], q["lon"])[0] < X1 and Z0 < xz(q["lat"], q["lon"])[1] < Z1 for q in e.get("geometry", [e] if "lat" in e else []))
    osm["elements"] += [e for e in more["elements"] if (e["type"], e["id"]) not in seen and near(e)]

    # Média gaussiana: tira o ruído de prédios/árvores que o SRTM enxerga como terreno.
    # ponytail: O(malha x amostras); troque por MDE municipal/LiDAR se precisar de rampas exatas.
    nx, nz = int((X1 - X0) // CELL) + 1, int((Z1 - Z0) // CELL) + 1
    hs = []
    for j in range(nz):
        z = Z0 + j * CELL
        row = [p for p in pts if abs(p[1] - z) < 3 * SIGMA]
        for i in range(nx):
            x = X0 + i * CELL; sw = sh = 0
            for px, pz, h in row:
                if abs(px - x) < 3 * SIGMA:
                    w = math.exp(-((px - x) ** 2 + (pz - z) ** 2) / (2 * SIGMA ** 2)); sw += w; sh += w * h
            hs.append(sh / sw)
    base = min(hs)

    roads, blds, areas, rails, pois = [], [], [], [], []
    for e in osm["elements"]:
        t = e.get("tags", {})
        g = [xz(p["lat"], p["lon"]) for p in e.get("geometry", []) if p]
        if "highway" in t:
            if t["highway"] in WIDTH and t.get("area") != "yes":
                roads.append(dict(n=t.get("name", ""), k=t["highway"], w=WIDTH[t["highway"]], one=t.get("oneway") == "yes",
                                  s=t.get("surface", ""), p=g))
        elif "building" in t:
            if len(g) > 3:
                blds.append(dict(n=t.get("name", ""), k=t.get("amenity") or t.get("shop") or t["building"], p=g[:-1]))
        elif t.get("railway") == "rail":
            rails.append(g)
        elif len(g) > 3 and g[0] == g[-1]:
            k = t.get("natural") or t.get("landuse") or t.get("leisure")
            if k: areas.append(dict(k=k, n=t.get("name", ""), p=g[:-1]))
        if t.get("name") and "highway" not in t and "railway" not in t:
            c = (e["lat"], e["lon"]) if "lat" in e else None
            if c or g:
                q = xz(*c) if c else (sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g))
                pois.append(dict(n=t["name"], x=round(q[0], 1), z=round(q[1], 1),
                                 k=t.get("amenity") or t.get("shop") or t.get("historic") or t.get("tourism") or t.get("craft") or t.get("building") or t.get("landuse") or t.get("leisure") or t.get("place") or "", t=e["type"]))

    pois.append(dict(n="Café Luna Park", x=-846, z=-152, k="cafe", t="node"))  # não está no OSM: ponto do mapa no site do café
    out = dict(x0=X0, z0=Z0, cell=CELL, nx=nx, nz=nz, base=round(base, 1), h=[round(h - base, 2) for h in hs],
               roads=roads, buildings=blds, areas=areas, rails=rails, pois=pois)
    # Checagem mínima: a avenida existe, o relevo é plausível para Garibaldi (~600 m).
    assert len(hs) == nx * nz and 500 < base < 700
    assert sum(r["n"] == "Avenida Independência" for r in roads) >= 3 and len(blds) > 300
    (ROOT / "data/map.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(f"{len(roads)} ruas, {len(blds)} prédios, {len(areas)} áreas, malha {nx}x{nz}, relevo {base:.0f}-{max(hs):.0f} m")


if __name__ == "__main__":
    main()
