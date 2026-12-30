"""Highest lidar return over every footprint -> scripts/lidar-peaks.json, for scripts/check-building.mjs. Overhanging trees count too, so it is an upper limit."""
import json
import numpy as np
from PIL import Image, ImageDraw
from common import *
Z = np.load(SRC / "lidar.npz")["zmax"].astype(float) - json.loads((OUT / "campus.json").read_text())["origin"]["elevation"]
out = {}
for s in json.loads((OUT / "campus.json").read_text())["structures"]:
    m = Image.new("1", Z.shape[::-1]); d = ImageDraw.Draw(m)
    for r in s["footprint"]: d.polygon([((r[i] - X0) * 2, (r[i + 1] - Z0) * 2) for i in range(0, len(r), 2)], fill=1)
    v = Z[np.asarray(m)]; v = v[np.isfinite(v)]
    if len(v): out[s["id"]] = round(float(v.max()), 1)
(ROOT / "scripts" / "lidar-peaks.json").write_text(json.dumps(out, indent=0))
print(len(out), out["osm/way/422876626"], out["osm/way/422876632"])
