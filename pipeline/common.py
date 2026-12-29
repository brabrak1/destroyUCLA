"""Shared paths and coordinates. Scene: 1 unit = 1 m, x east, z south, y up (0 = ORIGIN_ELEV)."""
from pathlib import Path
import math
import numpy as np
from pyproj import Transformer
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "source-data"
OUT = ROOT / "public" / "data"
# Royce Quad, between Royce Hall and Powell Library
ORIGIN_LAT, ORIGIN_LON = 34.07235, -118.44215
BBOX = dict(south=34.0565, west=-118.4570, north=34.0795, east=-118.4355)
M_LAT = 110922.0                                    # true metres per degree at 34.07 N
M_LON = 111320.0 * math.cos(math.radians(ORIGIN_LAT)) * 1.00106
_utm = Transformer.from_crs("EPSG:4326", "EPSG:6340", always_xy=True)
_ll = Transformer.from_crs("EPSG:6340", "EPSG:4326", always_xy=True)
_web = Transformer.from_crs("EPSG:3857", "EPSG:4326", always_xy=True)
def ll2scene(lon, lat): return (np.asarray(lon) - ORIGIN_LON) * M_LON, -(np.asarray(lat) - ORIGIN_LAT) * M_LAT
def scene2ll(x, z): return ORIGIN_LON + np.asarray(x) / M_LON, ORIGIN_LAT - np.asarray(z) / M_LAT
def scene2utm(x, z): return _utm.transform(*scene2ll(x, z))
def utm2scene(e, n): return ll2scene(*_ll.transform(e, n))
def web2scene(e, n): return ll2scene(*_web.transform(e, n))
# Playable rectangle in scene metres: the main campus polygon (OSM way 807458549) plus a margin
CAMPUS_WAY = 807458549
_x, _z = ll2scene(np.array([-118.4553993, -118.4374163]), np.array([34.0780784, 34.0637597]))
MARGIN = 70
X0, X1 = float(np.floor(_x[0] - MARGIN)), float(np.ceil(_x[1] + MARGIN))
Z0, Z1 = float(np.floor(_z[0] - MARGIN)), float(np.ceil(_z[1] + MARGIN))
