"""USDA NAIP 2024 aerial -> source-data/aerial.npy on a 0.75 m scene grid (RGB+NIR)."""
import os, json, urllib.request
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_NUM_THREADS="4")
import rasterio, numpy as np
from rasterio.windows import from_bounds
from pyproj import Transformer
from common import *
S = .75
xs, zs = np.meshgrid(np.arange(X0, X1 + S, S), np.arange(Z0, Z1 + S, S))
lon, lat = scene2ll(xs, zs)
out = np.zeros(xs.shape + (4,), np.uint8)
for q in ("nw", "ne", "sw", "se"):
    url = f"https://naipeuwest.blob.core.windows.net/naip/v002/ca/2024/ca_060cm_2024/34118/m_3411861_{q}_11_060_20240506.tif"
    s = json.load(urllib.request.urlopen("https://planetarycomputer.microsoft.com/api/sas/v1/sign?href=" + url, timeout=60))["href"]
    with rasterio.open("/vsicurl/" + s) as r:
        e, n = Transformer.from_crs("EPSG:4326", r.crs, always_xy=True).transform(lon, lat)
        L, B, R, T = max(e.min(), r.bounds.left), max(n.min(), r.bounds.bottom), min(e.max(), r.bounds.right), min(n.max(), r.bounds.top)
        if L >= R or B >= T: continue
        w = from_bounds(L, B, R, T, r.transform).round_offsets().round_lengths()
        a = r.read(window=w); t = r.window_transform(w)
        c = np.floor((e - t.c) / t.a).astype(int); k = np.floor((t.f - n) / -t.e).astype(int)
        ok = (c >= 0) & (k >= 0) & (c < a.shape[2]) & (k < a.shape[1]) & (out.sum(-1) == 0)
        out[ok] = a[:, k[ok], c[ok]].T
        print(q, ok.mean())
print(out.shape, 'empty', (out.sum(-1) == 0).mean())
np.save(SRC / "aerial.npy", out)
