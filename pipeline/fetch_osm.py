"""Download campus map data from OpenStreetMap -> source-data/osm.json (all ways/relations/nodes with geometry)."""
import json, sys, time, urllib.parse, urllib.request
from common import SRC, BBOX
b = f"{BBOX['south']},{BBOX['west']},{BBOX['north']},{BBOX['east']}"
Q = f"""[out:json][timeout:170];
(relation(7493269);
 way["building"]({b});relation["building"]({b});
 way["building:part"]({b});relation["building:part"]({b});
 way["highway"]({b});
 way["landuse"]({b});relation["landuse"]({b});
 way["leisure"]({b});relation["leisure"]({b});
 way["natural"]({b});relation["natural"]({b});
 way["place"]({b});way["area:highway"]({b});relation["highway"]({b});
 way["amenity"]({b});relation["amenity"]({b});
 way["man_made"]({b});way["barrier"]({b});
 way["tourism"]({b});way["historic"]({b});
 node["name"]({b});node["natural"="tree"]({b});node["amenity"="fountain"]({b});
);out geom;"""
for i in range(6):
    try:
        r = urllib.request.Request("https://overpass-api.de/api/interpreter", data=urllib.parse.urlencode({"data": Q}).encode(), headers={"User-Agent": "campus-map-builder/1.0"})
        d = json.load(urllib.request.urlopen(r, timeout=180))
        if not d.get("remark"): break
        print(d["remark"])
    except Exception as e: print("retry", e)
    time.sleep(12 * (i + 1))
else: sys.exit("Overpass failed")
SRC.mkdir(exist_ok=True)
json.dump(d, open(SRC / "osm.json", "w"))
print(len(d["elements"]), "elements", d["osm3s"]["timestamp_osm_base"])
