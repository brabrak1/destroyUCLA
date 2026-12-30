"""Turns the downloaded survey data into the game's files in public/data/.
  campus.json      structures (id, name, footprint, measured roof parts, walls), stairs, places, boundary
  terrain.bin   1 m ground heights, centimetres, row deltas (see src/sim/terrain.js)
  trees.bin     x, z, height, crown radius, kind
  ground.png       surface weights: R road, G planted, B paved path/plaza (neither = bare concrete); aerial.jpg = NAIP colour
"""
import json, gzip, math, re
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import shapely
from shapely.geometry import Polygon, MultiPolygon, Point, LineString, box
from shapely.ops import unary_union, polygonize, linemerge
from shapely.affinity import rotate
from common import *

OSM = json.load(open(SRC / "osm.json"))["elements"]
T = np.load(SRC / "terrain.npy").astype(float)
ORIGIN_ELEV = float(T[int(0 - Z0), int(0 - X0)])
T -= ORIGIN_ELEV
_l = np.load(SRC / "lidar.npz")
ZL = _l["zlast"].astype(float) - ORIGIN_ELEV; ZM = _l["zmax"].astype(float) - ORIGIN_ELEV; CNT = _l["count"].astype(int); MUL = _l["multi"].astype(int)
AIR = np.load(SRC / "aerial.npy"); AS = .75

# The football practice field is a deck over the Strathmore Place tunnel. The terrain model shows the road underneath, the 2023 lidar the deck:
# level at -18.6 up to its edges, with a paved walk climbing to it from the west at 7%.
DECK = -18.6
_z, _x = np.mgrid[Z0:Z0 + T.shape[0], X0:X0 + T.shape[1]]
def raise_ground(ring, y):
    m = shapely.contains_xy(Polygon(ring), _x, _z); T[m] = np.maximum(T, y)[m]
raise_ground([(-515.5, 285), (-364.5, 285), (-364.5, 388), (-371.4, 388), (-371.4, 412.6), (-499.5, 412.6), (-499.5, 387.4), (-515.5, 387.4)], DECK)
raise_ground([(-499.5, 412), (-371.4, 412), (-371.4, 419.5), (-499.5, 419.5)], DECK) # really an open gap before Parking 8, closed at both ends: a player who fell in could not get out
raise_ground([(-561, 374.6), (-509, 374.6), (-509, 387.4), (-561, 387.4)], DECK - .073 * np.clip(-510 - _x, 0, None))

def ground(x, z):
    return nd.map_coordinates(T, [np.asarray(z) - Z0, np.asarray(x) - X0], order=1, mode="nearest")
def pts(g): return np.c_[ll2scene([p["lon"] for p in g], [p["lat"] for p in g])]
def polys(e):
    if e["type"] == "way":
        g = e.get("geometry")
        return [Polygon(pts(g)).buffer(0)] if g and len(g) > 3 and g[0] == g[-1] else []
    out, inn = [], []
    for m in e.get("members", []):
        if m["type"] == "way" and m.get("geometry") and len(m["geometry"]) > 1: (inn if m["role"] == "inner" else out).append(LineString(pts(m["geometry"])))
    mk = lambda ls: [p.buffer(0) for p in polygonize(unary_union(ls))] if ls else []
    o = unary_union(mk(out))
    if inn: o = o.difference(unary_union(mk(inn)))
    return [p for p in (o.geoms if hasattr(o, "geoms") else [o]) if p.area > 0]

campus = Polygon(pts(next(m for e in OSM if e["type"] == "relation" and e["id"] == 7493269 for m in e["members"] if m["ref"] == CAMPUS_WAY)["geometry"]))
tag = lambda e: e.get("tags", {})

# ---------------------------------------------------------------- buildings: which, and what they are called
NAMED_POINTS = [(tag(e)["name"], Point(*pts([e])[0])) for e in OSM if e["type"] == "node" and "name" in tag(e) and re.search(r"Hall|Geology|Molecular|Building|Center|Laborator", tag(e)["name"]) and "amenity" not in tag(e) and "tourism" not in tag(e)]
AREAS = [(tag(e)["name"], unary_union(polys(e))) for e in OSM if e["type"] != "node" and "name" in tag(e) and "building" not in tag(e) and ("leisure" in tag(e) or tag(e).get("landuse") == "recreation_ground") and polys(e)]
def readable(name):
    m = re.fullmatch(r"Parking (\w+)", name)
    return name.split(";")[0].strip() if ";" in name else name
raw = []
for e in OSM:
    t = tag(e)
    if "building" not in t or e["type"] == "node": continue
    p = unary_union(polys(e))
    if p.is_empty or p.area < 12 or p.intersection(campus).area < .5 * p.area: continue
    if t.get("location") == "underground": continue
    # One nameless relation can hold several separate halls, each named by its own map point: split it
    G = [g for g in p.geoms if g.area > 40] if hasattr(p, "geoms") and "name" not in t else [p]
    for n, g in enumerate(G): raw.append(dict(id=f"osm/{e['type']}/{e['id']}" + (f"/{n + 1}" if len(G) > 1 else ""), t=t, p=g))
for r in list(raw): # one nameless outline holding several named halls: share it out between them
    q = [(n, x) for n, x in NAMED_POINTS if "name" not in r["t"] and r["p"].contains(x)]
    if len(q) < 2: continue
    raw.remove(r)
    for v in shapely.voronoi_polygons(shapely.MultiPoint([x for _, x in q]), extend_to=r["p"]).geoms:
        g = v.intersection(r["p"]); n = next(n for n, x in q if v.contains(x))
        raw.append(dict(id=r["id"] + "/" + re.sub(r"\W+", "-", n.lower()), t=r["t"], p=g))
for r in raw:
    t, p = r["t"], r["p"]
    if "name" in t: r["name"], r["src"] = readable(t["name"]), "osm"; continue
    inside = [n for n, q in NAMED_POINTS if p.contains(q)]
    wiki = t.get("wikipedia", "").split(":")[-1]
    around = sorted([(a.area, n) for n, a in AREAS if a.buffer(3).intersection(p).area > .5 * p.area])
    if inside: r["name"], r["src"] = inside[0], "osm-point"
    elif wiki or "labschool" in t.get("website", ""): r["name"], r["src"] = wiki or "UCLA Lab School", "osm-wikipedia"
    elif around: r["name"], r["src"] = around[0][1], "osm-area"
MANUAL = {"osm/way/232480959": "Drake Stadium", "osm/way/422876698": "Pavilion by Student Activities Center (SAC)"}  # the grandstand along Marshall Field
for r in raw:
    if r["id"] in MANUAL: r["name"], r["src"] = MANUAL[r["id"]], "manual"
known = [r for r in raw if "name" in r and r["src"] == "osm"]
for r in raw:
    if "name" not in r:
        n = min(known, key=lambda k: k["p"].distance(r["p"]))["name"]
        kind = "Parking structure" if "parking" in (r["t"].get("amenity"), r["t"].get("building")) else "Building"
        r["name"], r["src"] = f"{kind} by {n}", "generated"
# Overlapping outlines: the smaller building keeps the shared ground
raw.sort(key=lambda r: r["p"].area)
tree = shapely.STRtree([r["p"] for r in raw])
for i, r in enumerate(raw):
    over = [raw[j]["p"] for j in tree.query(r["p"], predicate="intersects") if j < i]
    r["q"] = r["p"].difference(unary_union(over).buffer(.05)).buffer(-.2).buffer(.2, join_style=2) if over else r["p"]

HAND_BUILT = {"osm/way/422876626", "osm/way/422876632", "osm/way/422876581"} # Powell, Royce, Kerckhoff: modelled on their measured parts, so those must not move
# ---------------------------------------------------------------- measured roof levels -> parts and walls
def main_angle(p):
    acc = 0j
    for g in (p.geoms if hasattr(p, "geoms") else [p]):
        c = np.array(g.exterior.coords); d = np.diff(c, axis=0); L = np.hypot(*d.T); a = np.arctan2(d[:, 1], d[:, 0])
        acc += (L * np.exp(4j * a)).sum()
    return float(np.angle(acc) / 4)

def aerial_color(g):
    x0, z0, x1, z1 = g.bounds
    xs, zs = np.meshgrid(np.arange(x0, x1, .75), np.arange(z0, z1, .75)); xs, zs = xs.ravel(), zs.ravel()
    ok = shapely.contains_xy(g.buffer(-1) if g.buffer(-1).area > 4 else g, xs, zs)
    if ok.sum() < 3: return [150, 145, 138]
    c = AIR[np.clip(((zs[ok] - Z0) / AS).astype(int), 0, AIR.shape[0] - 1), np.clip(((xs[ok] - X0) / AS).astype(int), 0, AIR.shape[1] - 1), :3].astype(float)
    s = c.sum(1); c = c[s >= np.median(s)]
    return [int(v) for v in np.median(c, 0)]

def build(r):
    q = r["q"]
    q = MultiPolygon([g for g in (q.geoms if hasattr(q, "geoms") else [q]) if g.area > 8])
    if q.is_empty: return None
    q = q.simplify(.15); q = q if hasattr(q, "geoms") else MultiPolygon([q])
    ang = main_angle(q); ca, sa = math.cos(ang), math.sin(ang)
    cx, cz = q.centroid.x, q.centroid.y
    loc = lambda x, z: ((x - cx) * ca + (z - cz) * sa, -(x - cx) * sa + (z - cz) * ca)
    wld = lambda u, v: (cx + u * ca - v * sa, cz + u * sa + v * ca)
    L = shapely.transform(q, lambda c: np.c_[loc(c[:, 0], c[:, 1])])
    u0, v0, u1, v1 = L.bounds; u0, v0 = math.floor(u0) - 1, math.floor(v0) - 1
    nu, nv = math.ceil(u1 - u0) + 2, math.ceil(v1 - v0) + 2
    # heights on a 0.5 m grid turned to the building, then 1 m medians
    U, V = np.meshgrid(u0 + .25 + .5 * np.arange(nu * 2), v0 + .25 + .5 * np.arange(nv * 2))
    x, z = wld(U, V)
    I, J = np.clip(((x - X0) * 2).astype(int), 0, ZL.shape[1] - 1), np.clip(((z - Z0) * 2).astype(int), 0, ZL.shape[0] - 1)
    h = np.where(CNT[J, I] > 0, ZL[J, I], np.nan) - 0
    inn = shapely.contains_xy(L.buffer(-.6) if L.buffer(-.6).area > .4 * L.area else L, U, V)
    h[~inn] = np.nan
    b = np.moveaxis(h.reshape(nv, 2, nu, 2), 2, 1).reshape(nv, nu, 4)
    with np.errstate(all="ignore"):
        import warnings; warnings.simplefilter("ignore")
        H = np.nanmedian(b, -1)
    per = np.concatenate([np.array(g.exterior.segmentize(2).coords) for g in q.geoms])
    pg = ground(per[:, 0], per[:, 1]); base = float(np.percentile(pg, 3)); high = float(np.percentile(pg, 97))
    osmh = None
    try: osmh = float(re.match(r"[\d.]+", r["t"].get("height", "")).group())
    except Exception: pass
    if osmh is None and "building:levels" in r["t"]:
        try: osmh = float(r["t"]["building:levels"]) * 3.9
        except ValueError: pass
    ok = np.isfinite(H); source = "lidar-2023"
    if ok.sum() < 6: H[:] = base + (osmh or 5); ok[:] = True; source = "osm-height" if osmh else "estimate"
    med = float(np.median(H[ok])) - base
    if med < 1.2 and osmh and osmh > 4: H[:] = base + osmh; ok[:] = True; source = "osm-height" # built after the 2023 flight
    idx = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); F = H[tuple(idx)]
    F = nd.median_filter(F, 3)
    # tile roofs slope: smooth them so one pitched roof stays one part
    gu, gv = np.meshgrid(u0 + .5 + np.arange(nu), v0 + .5 + np.arange(nv)); gx, gz = wld(gu, gv)
    rgb = AIR[np.clip(((gz - Z0) / AS).astype(int), 0, AIR.shape[0] - 1), np.clip(((gx - X0) / AS).astype(int), 0, AIR.shape[1] - 1), :3].astype(float)
    red = nd.median_filter(((rgb[..., 0] > 1.25 * rgb[..., 2]) & (rgb[..., 0] > 85)).astype(np.uint8), 5) > 0
    sep = 4
    if red.mean() > .12:
        w = nd.uniform_filter(red.astype(float), 7); sl = nd.uniform_filter(np.where(red, F, 0), 7) / np.maximum(w, 1e-3)
        F = np.where(red & (np.abs(sl - F) < 3), sl, F); sep = 6
    # levels: peaks of the height histogram
    vals = F[shapely.contains_xy(L, *np.meshgrid(u0 + .5 + np.arange(nu), v0 + .5 + np.arange(nv)))]
    if len(vals) < 4: vals = F.ravel()
    lo, hi = vals.min() - 2, vals.max() + 2; bins = np.arange(lo, hi + .5, .5)
    hist = nd.gaussian_filter1d(np.histogram(vals, bins)[0].astype(float), 1.4); mid = (bins[1:] + bins[:-1]) / 2
    need = max(6 if L.area < 700 else 14, .006 * L.area) / 5
    pk = [i for i in range(len(hist)) if hist[i] >= need and hist[i] == hist[max(0, i - sep):i + sep + 1].max()]
    levels = [mid[i] for i in pk] or [float(np.median(vals))]
    if L.area > 500: # 2 m blocks keep the steps between roof levels square
        pu, pv = nu % 2, nv % 2; E = np.pad(F, ((0, pv), (0, pu)), mode="edge")
        E = np.median(np.moveaxis(E.reshape((nv + pv) // 2, 2, (nu + pu) // 2, 2), 2, 1).reshape((nv + pv) // 2, (nu + pu) // 2, 4), -1)
        F = np.kron(E, np.ones((2, 2)))[:nv, :nu]
    lab = np.abs(F[..., None] - np.array(levels)).argmin(-1)
    for _ in range(1): # majority filter
        votes = np.stack([nd.uniform_filter((lab == k).astype(float), 5) for k in range(len(levels))]); lab = votes.argmax(0)
    parts = []
    small = max(12, .006 * L.area)
    for k in 2 * list(range(len(levels))): # merge specks into their surroundings
        c, n = nd.label(lab == k)
        if n:
            sz = nd.sum(lab == k, c, range(1, n + 1))
            for i, s in enumerate(sz, 1):
                if s < small:
                    m = c == i; ring = nd.binary_dilation(m) & ~m
                    if ring.any(): lab[m] = np.bincount(lab[ring]).argmax()
    # A tree over the roof reads as a tall thin tower. Leaves send back several echoes and are green from the air, roofs do neither: such spots take the level beside them
    if r["id"] not in HAND_BUILT:
        many, all_ = (np.where(inn, g[J, I], 0).reshape(nv, 2, nu, 2).sum((1, 3)).astype(float) for g in (MUL, CNT))
        px4 = AIR[np.clip(((gz - Z0) / AS).astype(int), 0, AIR.shape[0] - 1), np.clip(((gx - X0) / AS).astype(int), 0, AIR.shape[1] - 1)].astype(float); green = (px4[..., 3] - px4[..., 0]) / np.maximum(1, px4[..., 3] + px4[..., 0])
        within = shapely.contains_xy(L, gu, gv) # the grid runs past the outline
        for _ in range(4):
            changed = False
            for k in np.argsort(levels)[::-1]:
                c, n = nd.label(lab == k)
                for i in range(1, n + 1):
                    m = c == i; ring = nd.binary_dilation(m) & ~m & within; mi = m & within
                    if mi.sum() > 150 or not mi.any() or not ring.any(): continue
                    low = np.bincount(lab[ring], minlength=len(levels)); low[[q for q in range(len(levels)) if levels[q] > levels[k] - 2.5]] = 0
                    if low.sum() < .3 * ring.sum(): continue
                    leaf = many[m].sum() / max(1, all_[m].sum()); g_ = np.median(green[mi])
                    if (leaf > .4 and g_ > .03) or (leaf > .6 and mi.sum() < 60): lab[m] = low.argmax(); changed = True
            if not changed: break
    for k in range(len(levels)):
        c, n = nd.label(lab == k)
        for i in range(1, n + 1):
            m = c == i
            cells = [box(u0 + a, v0 + j, u0 + e, v0 + j + 1) for j in range(nv) for a, e in runs(m[j])]
            g = unary_union(cells).intersection(L)
            for s in (g.geoms if hasattr(g, "geoms") else [g]):
                if s.geom_type != "Polygon" or s.area < 2: continue
                w = m & ok; hh = H[w] if w.sum() > 3 else np.array([levels[k]])
                parts.append(dict(g=s, top=float(np.median(hh)), hh=hh, m=m))
    if not parts: return None
    if r["id"] == "osm/way/188532291": # Straus Stadium: trees hang over its corners, nothing stands above the walk behind the top row
        for p in parts: p["top"] = min(p["top"], -9.65); p["hh"] = np.minimum(p["hh"], -9.65)
    if r["id"] == "osm/way/422876618": # Parking 9: the survey saw the nanosystems institute's court walkways above its east deck, which is flat
        for p in parts:
            if p["g"].centroid.x > 74: p["top"] = -8.32; p["hh"] = np.array([-8.32])
    if L.area < 60 and len(parts) == 1 and parts[0]["top"] - base > 6 and MUL[J, I][inn].sum() > .5 * max(1, CNT[J, I][inn].sum()): parts[0]["top"] = base + 3.2; parts[0]["hh"] = np.array([base + 3.2]) # a shed wholly under a tree
    # keep a minimum height, so flush garage decks are still there
    for p in parts: p["top"] = max(p["top"], high + .35 if med < 1.2 else base + 1.5)
    out = []
    for p in parts:
        gw = shapely.transform(p["g"], lambda c: np.c_[wld(c[:, 0], c[:, 1])])
        col = aerial_color(gw); red = col[0] > 1.28 * col[2] and col[0] > 95
        rect = p["g"].minimum_rotated_rectangle; W = 0; p["hip"] = None
        ab = p["g"].bounds; bw, bh = ab[2] - ab[0], ab[3] - ab[1]
        if red and p["g"].area / max(1, bw * bh) > .8 and 5 < min(bw, bh) < 36 and len(p["hh"]) > 20:
            e, t_ = np.percentile(p["hh"], [8, 97])
            if .9 < t_ - e < 9: p["hip"] = dict(box=[round(v, 2) for v in ab], ridge=round(float(t_), 2)); p["top"] = float(e)
        p["col"], p["red"] = col, bool(red)
    # walls: only what stands above the neighbouring part
    walls = []
    st = shapely.STRtree([p["g"] for p in parts])
    for a, p in enumerate(parts):
        for ring in [p["g"].exterior, *p["g"].interiors]:
            c = np.array(ring.coords); ccw = ring.is_ccw
            for s, e in zip(c[:-1], c[1:]):
                d = e - s; ln = math.hypot(*d)
                if ln < .05: continue
                nrm = np.array([d[1], -d[0]]) / ln * (1 if ccw else -1)
                n = max(1, int(round(ln))); t = (np.arange(n) + .5) / n
                nb = []
                for f in t:
                    pt = Point(*(s + d * f + nrm * .3)); o = [parts[j]["top"] for j in st.query(pt, predicate="within") if j != a]
                    nb.append(round(max(o), 2) if o else None)
                i = 0
                while i < n:
                    j = i
                    while j + 1 < n and nb[j + 1] == nb[i]: j += 1
                    low = nb[i]
                    if low is None or low < p["top"] - .05:
                        A, B = wld(*(s + d * i / n)), wld(*(s + d * (j + 1) / n))
                        if not ccw: pass
                        walls.append([round(float(v), 2) for v in (*A, *B)] + [None if low is None else low, round(p["top"], 2), a, 1 if ccw else 0])
                    i = j + 1
        g = p["g"]
        out.append(dict(top=round(p["top"], 2), color=p["col"], tile=p["red"], **({"hip": p["hip"]} if p["hip"] else {}),
            rings=[[round(float(v), 2) for v in np.array(R.coords)[:-1].ravel()] for R in [g.exterior, *g.interiors]]))
    t = r["t"]; top = max(max(p["top"], (p["hip"] or {}).get("ridge", -99)) for p in parts)
    return dict(id=r["id"], name=r["name"], nameSource=r["src"], osm={k: t[k] for k in ("building", "height", "building:levels", "amenity", "wikidata", "website") if k in t},
        center=[round(cx, 2), round(cz, 2)], angle=round(ang, 5), base=round(base, 2), groundHigh=round(high, 2), top=round(top, 2), heightSource=source, osmHeight=osmh,
        area=round(q.area), bounds=[round(v, 2) for v in q.bounds], footprint=[[round(float(v), 2) for v in np.array(g.exterior.coords)[:-1].ravel()] for g in q.geoms], parts=out, walls=walls)
def runs(m):
    d = np.diff(np.r_[0, m.astype(int), 0]); return list(zip(np.where(d == 1)[0], np.where(d == -1)[0]))

# ---------------------------------------------------------------- stairs: burn an even slope into the ground
def stairs():
    out = []
    for e in OSM:
        t = tag(e)
        if t.get("highway") != "steps" or not e.get("geometry"): continue
        l = LineString(pts(e["geometry"]))
        if not campus.buffer(5).contains(l) or l.length < .8 or t.get("level", "0")[:1] == "-" or t.get("tunnel") or t.get("bridge"): continue
        if any(r["q"].buffer(-1).intersects(l) for r in raw): continue
        try: w = float(re.match(r"[\d.]+", t.get("width", "")).group())
        except Exception: w = 8.5 if t.get("name") == "Janss Steps" else 3.0
        c = np.array(l.coords); h = ground(c[:, 0], c[:, 1])
        out.append(dict(id=e["id"], line=l, w=w, h=h, name=t.get("name"), n=t.get("step_count")))
    return out

def main():
    with ProcessPoolExecutor(6) as ex: S = [s for s in ex.map(build, raw, chunksize=6) if s]
    st = []
    for s in stairs():
        c = np.array(s["line"].coords); seg = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
        a, b = float(s["h"][0]), float(s["h"][-1])
        if abs(b - a) < .25: continue
        m = s["line"].buffer(s["w"] / 2, cap_style=2); x0, z0, x1, z1 = m.bounds
        for j in range(int(z0 - Z0), int(z1 - Z0) + 2):
            for i in range(int(x0 - X0), int(x1 - X0) + 2):
                P = Point(i + X0, j + Z0)
                if 0 <= j < T.shape[0] and 0 <= i < T.shape[1] and m.buffer(.4).contains(P):
                    T[j, i] = a + (b - a) * s["line"].project(P) / s["line"].length - (.16 if s["name"] == "Janss Steps" else .12) # the drawn treads sit just above
        st.append(dict(id=f"osm/way/{s['id']}", name=s["name"], width=s["w"], y0=round(a, 2), y1=round(b, 2), line=[round(float(v), 2) for v in c.ravel()]))
    # -------- ground surfaces at 0.5 m
    W, H = int((X1 - X0) * 2), int((Z1 - Z0) * 2)
    img = {k: Image.new("L", (W, H), 0) for k in "RGB"}; dr = {k: ImageDraw.Draw(v) for k, v in img.items()}
    px = lambda c: [((x - X0) * 2, (z - Z0) * 2) for x, z in c]
    ndvi = (AIR[..., 3].astype(float) - AIR[..., 0]) / np.maximum(1, AIR[..., 3].astype(float) + AIR[..., 0])
    nv = np.asarray(Image.fromarray(np.uint8(np.clip(ndvi * 255, 0, 255))).resize((W, H), Image.BILINEAR)).astype(float) / 255
    chm = np.where(np.isfinite(ZM), ZM - np.kron(T[:H // 2, :W // 2], np.ones((2, 2))), 0)
    G = nd.binary_opening(nd.gaussian_filter(nv, 1.5) > .10, iterations=1)
    img["G"] = Image.fromarray(np.uint8(G) * 255); dr["G"] = ImageDraw.Draw(img["G"])
    def paint(k, geom):
        for g in (geom.geoms if hasattr(geom, "geoms") else [geom]):
            if g.geom_type != "Polygon" or g.is_empty: continue
            for kk in "RGB":
                dr[kk].polygon(px(g.exterior.coords), fill=255 if kk == k else 0)
    for e in OSM: # lawns, pitches, gardens
        t = tag(e)
        if e["type"] != "node" and (t.get("landuse") in ("grass", "recreation_ground") or t.get("leisure") in ("garden", "pitch") or t.get("natural") in ("wood", "scrub")) and t.get("sport") not in ("tennis", "basketball", "swimming") and "athletics" not in t:
            for p in polys(e): paint("G", p)
    RW = dict(primary=22, secondary=18, tertiary=13, residential=9, unclassified=9.5, service=5.5, living_street=7, motorway_link=8, busway=7)
    PW = dict(footway=3, path=2, pedestrian=7, cycleway=2.6, steps=3)
    lines = [(e, tag(e)) for e in OSM if e["type"] == "way" and e.get("geometry") and "highway" in tag(e) and not tag(e).get("tunnel") and tag(e).get("layer", "0")[:1] != "-" and tag(e).get("indoor") != "yes"]
    for e, t in lines:
        if t["highway"] in PW:
            closed = polys(e) if t.get("area") == "yes" else []
            g = closed[0] if closed else LineString(pts(e["geometry"])).buffer(PW[t["highway"]] / 2, cap_style=1)
            paint("B", g)
    for e in OSM:
        t = tag(e)
        if e["type"] != "node" and (t.get("place") == "square" or "area:highway" in t):
            for p in polys(e): paint("B", p)
        if e["type"] != "node" and t.get("amenity") == "parking" and "building" not in t and t.get("parking", "surface") == "surface":
            for p in polys(e): paint("R", p)
    for e, t in lines:
        if t["highway"] in RW: paint("R", LineString(pts(e["geometry"])).buffer(RW[t["highway"]] / 2, cap_style=1))
    Image.merge("RGB", [img[k] for k in "RGB"]).save(OUT / "ground.png", optimize=True)
    Image.fromarray(AIR[..., :3]).resize((2048, 2048), Image.LANCZOS).save(OUT / "aerial.jpg", quality=80)
    # -------- trees from the canopy: high, many-return, outside buildings
    mask = Image.new("L", (W, H), 0); d = ImageDraw.Draw(mask)
    for s in raw:
        g = s["p"].buffer(1.0)
        for q in (g.geoms if hasattr(g, "geoms") else [g]): d.polygon(px(q.exterior.coords), fill=1)
    inside = Image.new("L", (W, H), 0); ImageDraw.Draw(inside).polygon(px(campus.buffer(45).exterior.coords), fill=1)
    bl = np.asarray(mask).astype(bool); C = np.where(bl | ~np.asarray(inside).astype(bool) | (chm < 1.8) | (chm > 48), 0, chm)
    sm = nd.gaussian_filter(nd.grey_closing(C, 3), 2.0)
    leafy = nd.uniform_filter(MUL.astype(float), 9) / np.maximum(.05, nd.uniform_filter(CNT.astype(float), 9))
    peak = (sm == nd.maximum_filter(sm, 11)) & (sm > 2.4) & (leafy > .22)
    j, i = np.where(peak)
    from scipy.spatial import cKDTree
    kd = cKDTree(np.c_[i, j]); jj, ii = np.where(sm > 1.6); dist, own = kd.query(np.c_[ii, jj], distance_upper_bound=22)
    ok = own < len(i); ok &= sm[jj, ii] > .4 * np.r_[sm[j, i], 0][own]
    area = np.bincount(own[ok], minlength=len(i)) / 4.0
    top = nd.maximum_filter(C, 7)[j, i]; rad = np.sqrt(area / np.pi)
    keep = (rad > .9) & (top > 3)
    x, z, top, rad = X0 + (i[keep] + .5) / 2, Z0 + (j[keep] + .5) / 2, top[keep], np.clip(rad[keep], 1.0, 9)
    kind = np.where((top > 11) & (rad < 2.3), 2, np.where(top > 17, 1, 0)) # 3 and 4 floodlight masts (below), 2 palm, 1 tall evergreen, 0 broadleaf
    # Thin and tall, but no palms (research/light-poles.md): floodlight masts become kind 3 (lamps facing west) or 4 (east); two that drake.js draws itself and Royce's tower edge go
    MASTS = {3: [(-366.25, -51.25), (-366.25, -14.25), (-365.75, 30.75), (-365.75, 49.25), (-365.25, 85.75), (-511.25, 117.75), (-263.25, -67.75), (-258.75, 44.25), (-551.25, 206.25), (-551.25, 239.75), (-557.75, 271.75)],
             4: [(-508.25, -50.75), (-507.75, -14.75), (-507.75, 31.25), (-507.75, 45.25), (-507.25, 86.25), (-507.25, 122.25), (-353.75, -66.75), (-351.25, 6.75), (-479.25, 286.75), (-592.25, 206.25), (-569.75, 206.75), (-569.75, 239.25), (-575.75, 271.75), (-592.25, 239.75)]}
    NOT_TREES = [(-616.25, -40.75), (-615.75, 123.75), (14.75, -14.25)]
    at = lambda q: (np.hypot(x - q[0], z - q[1]) < .5)
    for way, places in MASTS.items():
        for q in places: assert at(q).sum() == 1, q; kind[at(q)] = way
    real = ~np.any([at(q) for q in NOT_TREES], axis=0)
    # A high roof edge leaning past the mapped outline also reads as a tall tree: against a wall, as high as that roof, and not green
    roofs = [Polygon(np.array(f).reshape(-1, 2)).buffer(0) for b in S for f in b["footprint"]]; owner = [b for b in S for _ in b["footprint"]]; index = shapely.STRtree(roofs)
    for k in np.where(real & (kind < 3) & (top > 14))[0]:
        a, b = int((z[k] - Z0) * 2), int((x[k] - X0) * 2); tip = top[k] + ground(np.array([x[k]]), np.array([z[k]]))[0]
        if np.median(nv[max(0, a - 3):a + 4, max(0, b - 3):b + 4]) >= .05: continue
        for q in index.query(Point(x[k], z[k]), predicate="dwithin", distance=2.5):
            if any(abs(p["top"] - tip) < 3 for p in owner[q]["parts"]): real[k] = False
    a = np.round(np.c_[x * 20, z * 20, top * 20, rad * 20, kind][real]).astype("<i2")
    (OUT / "trees.bin").write_bytes(gzip.compress(a.T.tobytes(), 9))
    # -------- terrain
    q = np.round((T - T.min()) * 100).astype(np.int32); dl = np.diff(q, axis=1, prepend=0).astype("<i2")
    dl[:, 0] = q[:, 0]; b = dl.view(np.uint8).reshape(-1, 2)
    (OUT / "terrain.bin").write_bytes(gzip.compress(b[:, 0].tobytes() + b[:, 1].tobytes(), 9))
    places = [dict(name=tag(e)["name"], kind=tag(e).get("tourism") or tag(e).get("leisure") or tag(e).get("place") or "place",
                   at=[round(float(v), 1) for v in (pts([e])[0] if e["type"] == "node" else np.array(unary_union(polys(e)).centroid.coords[0]))])
              for e in OSM if "name" in tag(e) and "building" not in tag(e) and (tag(e).get("leisure") in ("park", "stadium", "garden", "sports_centre", "swimming_pool") or tag(e).get("place") == "square" or tag(e).get("tourism") == "artwork" or tag(e).get("amenity") == "fountain" or tag(e).get("landuse") == "recreation_ground")
              and (e["type"] == "node" or polys(e))]
    places = [p for p in places if campus.contains(Point(*p["at"]))]
    pools = [[round(float(v), 2) for v in np.array(p.exterior.coords)[:-1].ravel()] for e in OSM if e["type"] != "node" and (tag(e).get("leisure") == "swimming_pool" or tag(e).get("natural") == "water") for p in polys(e) if campus.contains(p.centroid)]
    json.dump(dict(origin=dict(lat=ORIGIN_LAT, lon=ORIGIN_LON, elevation=round(ORIGIN_ELEV, 2)), extent=[X0, Z0, X1, Z1], terrain=dict(width=T.shape[1], height=T.shape[0], min=round(float(T.min()), 4)),
        boundary=[round(float(v), 1) for v in np.array(campus.simplify(.5).exterior.coords)[:-1].ravel()], structures=S, stairs=st, places=places, pools=pools, trees=len(a)), open(OUT / "campus.json", "w"), separators=(",", ":"))
    from collections import Counter
    print(len(raw), "footprints ->", len(S), "structures;", sum(len(s["parts"]) for s in S), "roof parts;", sum(len(s["walls"]) for s in S), "walls;", sum("hip" in p for s in S for p in s["parts"]), "pitched")
    print("names", Counter(s["nameSource"] for s in S)); print("heights", Counter(s["heightSource"] for s in S))
    print(len(st), "stairs;", int(keep.sum()), "trees", Counter(kind.tolist()), "; ground share R/G/B", [round(float((np.asarray(img[k]) > 0).mean()), 3) for k in "RGB"])
    dif = [(abs(s["top"] - s["groundHigh"] - s["osmHeight"]), s["name"], round(s["top"] - s["base"], 1), s["osmHeight"]) for s in S if s["osmHeight"]]
    print("lidar vs OSM height, median gap", round(float(np.median([d[0] for d in dif])), 2), "largest", sorted(dif, reverse=True)[:8])
    miss = {r["id"] for r in raw} - {s["id"] for s in S}; print("missing", [(r["id"], r["name"]) for r in raw if r["id"] in miss])
    print("non-osm names", [(s["name"], s["nameSource"], s["center"]) for s in S if s["nameSource"] != "osm"])
if __name__ == "__main__": main()
