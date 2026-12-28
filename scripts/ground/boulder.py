"""Project one neighborhood of Boulder Open Data into the game's metres. See docs/BOULDER_STREETS.md."""
import json
from pathlib import Path
from statistics import median
import sys
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from shapely import LineString, MultiLineString, Polygon, box, get_parts, set_precision, union_all
from shapely.geometry import shape
from shapely.geometry.polygon import orient
from shapely.ops import transform

CITY = "https://gis.bouldercolorado.gov"
PAVING = CITY + "/ags_svr3/rest/services/pw/ImperviousSurfaces/MapServer/0"
STREETS = "https://services.arcgis.com/ePKBjXrBZ2vEEgWd/arcgis/rest/services/StreetCenterlinesOpenData/FeatureServer/0"
LIMITS = CITY + "/ags_svr1/rest/services/plan/CityLimits/MapServer/0"
# Follow the outside of 9th, Arapahoe and Baseline. Hand over to the existing district just east of 12th.
HILL = Polygon([(-1094, -514), (-546, -658), (-546, 977), (-967, 977),
                (-972, -134), (-1018, -250), (-1053, -350)])


def query(folder, key, url, **params):
    """Cache the source features outside the repository. Keep paging in object ID order."""
    args = dict(geometry="-105.2845,39.9994,-105.2763,40.0152", geometryType="esriGeometryEnvelope",
                inSR=4326, outSR=4326, f="geojson", where="1=1", outFields="OBJECTID",
                orderByFields="OBJECTID", resultRecordCount=1000)
    args.update(params)
    result = []
    for page in range(100):
        path = folder / f"{key}-{page}.json"
        if not path.exists():
            args["resultOffset"] = len(result)
            request = Request(url + "/query?" + urlencode(args), headers={"User-Agent": "CU-Boulder-Sim/1.0"})
            data = urlopen(request, timeout=60).read()
            if "features" not in json.loads(data):
                raise ValueError(data[:300])
            path.write_bytes(data)
        response = json.loads(path.read_bytes())
        result.extend(response["features"])
        if len(response["features"]) < 1000 and not response.get("properties", {}).get("exceededTransferLimit"):
            return result
    raise RuntimeError(f"Incomplete {key} response")


def local(feature):
    # Same tangent plane as projectToLocal in landscape/coordinates.ts. z increases south.
    return transform(lambda lon, lat: ((lon + 105.27086) * 85383.01268494812,
                                      (40.00868 - lat) * 111034.77209016451), shape(feature["geometry"]))


def points(line):
    out = []
    for x, z in line.coords:
        p = [round(x, 2), round(z, 2)]
        if not out or out[-1] != p:
            out.append(p)
    return out


def polygons(surface):
    return [[points(p.exterior), *map(points, p.interiors)] for p in get_parts(surface)
            if p.geom_type == "Polygon" and p.area > 0.05]


def tails():
    """The original district extends past the edge of its paint. Keep the parts outside the new streets."""
    data = Path("data/processed/boulder")
    streets = json.loads((data / "districts/surfaces.json").read_bytes())["streets"]
    edge = json.loads((data / "main-campus/core/perimeter.json").read_bytes())
    lines = {s["id"]: LineString(s["line"]) for s in streets + edge["roads"] + edge["walks"]}
    # Match the angled north edge where 13th leaves the survey. Also drop the old
    # district tails west of its paint, which would project into the next blocks.
    clip = HILL.union(box(-100000, -658, -576, 977))
    return [dict(id=i, parts=[points(p) for p in get_parts(l.difference(clip)) if p.length])
            for i, l in lines.items() if l.intersects(clip)]


def width_at(line, asphalt, dual, limit):
    """Median road polygon span normal to the centreline. Avoid measuring up side streets."""
    spans = []
    for n in range(1, 10):
        d = line.length * n / 10
        p, a, b = [line.interpolate(max(0, t)) for t in (d, d - 1, d + 1)]
        scale = 18 / a.distance(b)
        dx, dz = (b.y - a.y) * scale, (a.x - b.x) * scale
        cross = LineString([(p.x - dx, p.y - dz), (p.x + dx, p.y + dz)])
        for part in get_parts(cross.intersection(asphalt)):
            span = part.length / 2 if dual and part.length > 15 else part.length
            if part.distance(p) < .05 and 2 < span < limit and part.length < 26:
                spans.append(span)
    return round(median(spans), 1) if spans else None


def streets(source, asphalt):
    for p, line in source:
        road = line.reverse() if p["ONEWAY"] == "TF" else line
        kind = p["STREETCLASS"]
        dual = p["CENTERLINE"] == "Dual"
        name = " ".join((p[k] or "").strip() for k in ("PREDIR", "STREETNAME", "STREETTYPE", "SUFFIX")
                        if (p[k] or "").strip())
        # Follow the paving around the bend to Grandview, through the narrow mouth
        # on Euclid and down the middle of the parking lot entrance on Marine.
        if p["OBJECTID"] == 2313:
            road = LineString([(-978.3, -266.03), (-975.4, -250.7), (-974.2, -248.6),
                               (-972.1, -247.8), *road.coords[1:]])
        if p["OBJECTID"] == 4494:
            road = LineString([road.coords[0], (-720.54, 351.0), (-720.4, 339), road.coords[-1]])
        if p["OBJECTID"] == 4881:
            road = LineString([road.coords[0], (-776.25, -385), (-791.56, -418), road.coords[-1]])
        # Reject broad cross sections through junctions. Very short links with no valid
        # samples use the adjoining street's width, or a nominal single alley lane.
        limit = 7 if kind == "Alley" else 13 if kind == "Residential" else 20
        if p["NUMLANES"] == 1:
            limit = min(limit, 12)
        width = width_at(road, asphalt, dual, limit)
        if not width or p["OBJECTID"] == 5708:
            width = 3.5 if kind == "Alley" else {2260: 8.6, 5708: 9.0, 8862: 9.7}[p["OBJECTID"]]
            print("Estimated width", p["OBJECTID"], name, width)
        yield {"id": -10000000 - p["OBJECTID"], "class": kind, "name": name, "lanes": p["NUMLANES"],
               "dual": dual, "oneway": p["ONEWAY"] in ("FT", "TF"), "width": round(width, 1), "line": points(road)}


def build(folder):
    folder.mkdir(parents=True, exist_ok=True)
    boundary = query(folder, "hill-city", LIMITS, where="TYPE='City'")
    area = HILL.intersection(union_all([local(f).buffer(0) for f in boundary]))
    assert HILL.difference(area).area < 0.01

    def surface(kind):
        features = query(folder, "imp-" + kind, PAVING, where=f"SURFTYPE='{kind}'")
        joined = union_all([local(f).buffer(0).intersection(area) for f in features])
        return set_precision(joined.simplify(.03), .01)

    asphalt, walks, drives, parking = map(surface, ["Road", "Sidewalk", "Driveway", "Parking Lot"])
    fields = "OBJECTID,STREETCLASS,PREDIR,STREETNAME,STREETTYPE,SUFFIX,NUMLANES,ONEWAY,CENTERLINE"
    lines = query(folder, "hill-streets", STREETS, outFields=fields, where="LIFECYCLE='Active'")
    source = [(f["properties"], local(f).intersection(area)) for f in lines if f["properties"]["ONEWAY"] != "N"]
    source = [(p, line) for p, line in source if line.length]
    roads = list(streets(source, asphalt))
    # The alley off Marine passes through a parking lot. Two alley entrances
    # carry sidewalks across them. They remain paved for the rides.
    links = [LineString(r["line"]).buffer(r["width"] / 2) for r in roads if r["id"] in (-10004881, -10003932)]
    aprons = union_all(links).intersection(parking.union(walks).buffer(.05))
    # Compare the original centreline lengths, before aligning the three alleys.
    prior, paved = box(-576, -1170, 2781, 1818), set_precision(asphalt.union(aprons), .01)
    for label in ("Residential", "Collector", "Principal Arterial", "Minor Arterial", "Alley", "All"):
        paths = [line for p, line in source if label in ("All", p["STREETCLASS"])]
        net = MultiLineString(paths)
        print(f"{label}: {len(paths)} lines, {net.length:.2f} m, {net.intersection(prior).length:.2f} m "
              f"inside old paint bounds, {net.intersection(paved).length:.2f} m on paving")
    # Driveway mouths, alleys and the edge of the study area have no raised kerb.
    alleys = [LineString(r["line"]).buffer(r["width"] / 2 + 1) for r in roads if r["class"] == "Alley"]
    gaps = union_all([drives.buffer(.25), parking.buffer(.25), area.boundary.buffer(.1), *alleys])
    curbs = [points(c) for p in get_parts(asphalt) for c in get_parts(orient(p).boundary.difference(gaps))
             if c.length >= .6]
    city = dict(area=points(HILL.exterior), roads=roads, tails=tails(), asphalt=polygons(paved))
    paving = dict(walks=polygons(walks), drives=polygons(drives), parking=polygons(parking), curbs=curbs)
    from hillMarks import markings
    paving.update(markings(folder, area, asphalt, query, local))
    for path, data in [("src/ground/boulder.json", city), ("scripts/ground/hillPaving.json", paving)]:
        Path(path).write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    build(Path(sys.argv[1]))
