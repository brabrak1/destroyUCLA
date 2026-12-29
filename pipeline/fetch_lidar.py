"""USGS 2023 lidar (Entwine octree) -> source-data/lidar.npz: 0.5 m scene grids of zmax, last-return max, count, multi."""
import io, json, time, urllib.request
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor
import laspy
from common import *
BASE = "https://usgs-lidar-public.s3.us-west-2.amazonaws.com/CA_LosAngeles_1_B23/"
DIR = SRC / "ept"; C = .5; MAXD = 14
W, H = int((X1 - X0) / C), int((Z1 - Z0) / C)
from pyproj import Transformer
lo, la = scene2ll(np.array([X0, X1]), np.array([Z1, Z0]))
wx, wy = Transformer.from_crs("EPSG:4326", "EPSG:3857", always_xy=True).transform(lo, la)
def get(p, tries=4):
    for i in range(tries):
        try: return urllib.request.urlopen(BASE + p, timeout=60).read()
        except Exception:
            if i == tries - 1: raise
            time.sleep(1 + i)
def hit(key, b):
    d, x, y, z = map(int, key.split("-")); s = (b[3] - b[0]) / 2 ** d
    return b[0] + x * s < wx[1] and b[0] + (x + 1) * s > wx[0] and b[1] + y * s < wy[1] and b[1] + (y + 1) * s > wy[0]
def nodes(b):
    out, todo = {}, ["0-0-0-0"]
    with ThreadPoolExecutor(16) as ex:
        while todo:
            nxt = []
            for h in ex.map(lambda k: json.loads(get(f"ept-hierarchy/{k}.json")), todo):
                for k, n in h.items():
                    if not hit(k, b): continue
                    if n == -1: nxt.append(k)
                    elif n > 0: out[k] = n
            todo = nxt
    return out
def load(k):
    f = DIR / f"{k}.laz"
    if not f.exists(): f.write_bytes(get(f"ept-data/{k}.laz"))
    return k
def grid(keys):
    zm = np.full(W * H, -np.inf, np.float32); zl = zm.copy(); n = np.zeros(W * H, np.uint16); mu = n.copy()
    for k in keys:
        p = laspy.read(DIR / f"{k}.laz"); c = np.asarray(p.classification)
        x, z = web2scene(np.asarray(p.x), np.asarray(p.y)); h = np.asarray(p.z, np.float32)
        i, j = ((x - X0) / C).astype(int), ((z - Z0) / C).astype(int)
        ok = (x >= X0) & (z >= Z0) & (i < W) & (j < H) & (c != 7) & (c != 18)
        q = (j * W + i)[ok]; h = h[ok]; rn = np.asarray(p.return_number)[ok]; nr = np.asarray(p.number_of_returns)[ok]
        np.maximum.at(zm, q, h); L = rn == nr; np.maximum.at(zl, q[L], h[L])
        n += np.bincount(q, minlength=W * H).astype(np.uint16); mu += np.bincount(q[nr > 1], minlength=W * H).astype(np.uint16)
    return zm, zl, n, mu
if __name__ == "__main__":
    t = time.time(); DIR.mkdir(parents=True, exist_ok=True)
    b = json.loads(get("ept.json"))["bounds"]
    ns = nodes(b); byd = {}
    for k, v in ns.items(): byd[int(k.split("-")[0])] = byd.get(int(k.split("-")[0]), 0) + v
    print("points by depth", dict(sorted(byd.items())), len(ns), "nodes", flush=True)
    # finest level needed: stop once there are about 8 points per square metre
    tot = 0; use = 0; area = ((wx[1] - wx[0]) * (wy[1] - wy[0]))
    for d in sorted(byd):
        use = d; tot += byd[d]
        if tot / area > 5: break
    keys = [k for k in ns if int(k.split("-")[0]) <= use]
    print("using depth", use, tot, "points", len(keys), "nodes", flush=True)
    with ThreadPoolExecutor(24) as ex: list(ex.map(load, keys))
    print("downloaded", round(time.time() - t), "s", flush=True)
    with ProcessPoolExecutor(6) as ex: r = list(ex.map(grid, [keys[i::6] for i in range(6)]))
    zm = np.max([a[0] for a in r], 0); zl = np.max([a[1] for a in r], 0); n = np.sum([a[2] for a in r], 0); mu = np.sum([a[3] for a in r], 0)
    np.savez(SRC / "lidar.npz", zmax=zm.reshape(H, W), zlast=zl.reshape(H, W), count=n.reshape(H, W), multi=mu.reshape(H, W))
    print("done", round(time.time() - t), "s; empty", (n == 0).mean(), "mean per cell", n.mean())
