"""Street trees and building envelopes beside the new Hill roads. Run after boulder.py using the same private folder."""
import json
import sys
from pathlib import Path

from shapely import Polygon, STRtree, get_parts, union_all
from shapely.geometry.polygon import orient
from boulder import CITY, HILL, query, local, points

folder = Path(sys.argv[1])
districts = Path("data/processed/boulder/districts")
existing = STRtree([Polygon(b["ring"]) for b in json.loads((districts / "sites.json").read_text())])
buildings = query(folder, "blocks", CITY + "/ags_svr3/rest/services/pw/BuildingFootprints/MapServer/0",
                  outFields="OBJECTID,BLDGHEIGHT,LIFECYCLE")
# Keep both sides of the streets on the boundary. Existing district buildings retain ownership.
area = HILL.buffer(38)
# Roof overhangs in the footprint layer can cover parts of the narrow alleys.
asphalt = json.loads(Path("src/ground/boulder.json").read_bytes())["asphalt"]
street = union_all([Polygon(outer, holes) for outer, *holes in asphalt]).buffer(.1)
blocks = []
for f in buildings:
    p = f["properties"]
    if p["LIFECYCLE"] != "Active":
        continue
    for n, piece in enumerate(get_parts(local(f).buffer(0))):
        if piece.area < 18 or not area.contains(piece.centroid) or len(existing.query(piece, predicate="intersects")):
            continue
        walls = piece.simplify(.22).difference(street)
        largest = max(get_parts(walls), key=lambda part: part.area, default=None)
        if largest is None or largest.area < 18:
            continue
        ring = orient(largest)
        height = round((p["BLDGHEIGHT"] or 0) * .3048, 2)  # feet
        if not 2 < height < 45:
            height = 4 if piece.area < 90 else 8
        blocks.append(dict(id=-2000000000 - 10 * p["OBJECTID"] - n, height=height,
                           ring=points(ring.exterior)[:-1]))

inventory = query(folder, "streetTrees", CITY + "/ags_svr2/rest/services/parks/TreesOpenData/MapServer/0",
                  outFields="OBJECTID,GENUS,LEAFTYPE,DBHINT")
trees = []
seen = set()
for f in inventory:
    at, p = local(f), f["properties"]
    position = round(at.x, 1), round(at.y, 1)
    if not area.contains(at) or at.x > -546 or (p["DBHINT"] or 0) <= 0 or position in seen:
        continue
    kinds = {"Acer": "maple", "Fraxinus": "ash", "Gleditsia": "locust", "Pinus": "pine", "Picea": "spruce"}
    kind = kinds.get(p["GENUS"], "conifer" if p["LEAFTYPE"] == "Needleleaved" else "broadleaf")
    seen.add(position)
    trees.append([*position, p["DBHINT"], kind])

print(len(blocks), "buildings and", len(trees), "trees")
for path, data in [(districts / "hill.json", blocks), (Path("scripts/ground/hillTrees.json"), trees)]:
    path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
