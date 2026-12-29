"""USGS 3DEP 1 m bare-earth terrain -> source-data/terrain.npy on the 1 m scene grid (NAVD88 m)."""
import os
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MULTIPLEX="YES", GDAL_NUM_THREADS="4")
import rasterio, numpy as np
from rasterio.windows import from_bounds
from scipy.ndimage import map_coordinates
from common import *
U = "/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CA_LosAngeles_B23/TIFF/USGS_1M_11_x36y%d_CA_LosAngeles_B23.tif"
xs, zs = np.meshgrid(np.arange(X0, X1 + 1), np.arange(Z0, Z1 + 1))
e, n = scene2utm(xs, zs)
out = np.full(xs.shape, np.nan)
for y in (377, 378):
    with rasterio.open(U % y) as r:
        L, B, R, T = max(e.min() - 3, r.bounds.left), max(n.min() - 3, r.bounds.bottom), min(e.max() + 3, r.bounds.right), min(n.max() + 3, r.bounds.top)
        print(y, r.crs, r.bounds, 'overlap', B < T and L < R)
        if not (B < T and L < R): continue
        w = from_bounds(L, B, R, T, r.transform).round_offsets().round_lengths()
        a = r.read(1, window=w).astype(float); a[a < -100] = np.nan
        t = r.window_transform(w)
        v = map_coordinates(a, [(t.f - n) / 1 - .5, (e - t.c) / 1 - .5], order=1, cval=np.nan)
        out = np.where(np.isnan(out), v, out)
print(out.shape, 'missing', np.isnan(out).mean(), 'range', np.nanmin(out), np.nanmax(out))
np.save(SRC / "terrain.npy", out.astype(np.float32))
