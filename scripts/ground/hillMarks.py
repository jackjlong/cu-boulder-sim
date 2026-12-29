"""The Hill's crossings and bike routes, in campus metres. Called by boulder.py."""
import shapely as sh


def markings(folder, area, asphalt, query, local):
    url = "https://gis.bouldercolorado.gov/ags_svr3/rest/services/trans/BikePedOnStreetOpenData/MapServer/0"
    features = query(folder, 'bikePed', url, outFields='OBJECTID,FACILITYTYPE,ONEWAY',
                     where="LIFECYCLE='Active' AND (FACILITYTYPE LIKE 'Crossing%' OR FACILITYTYPE LIKE '%Bike Lane')")
    # Crossings are links in a route graph. Join the halves where they meet on a refuge,
    # then clip to paving so a zebra crossing cannot run over a median or a sidewalk.
    paths = {key: [] for key in ('bikes', 'ramps', 'marked', 'enhanced')}
    for f in features:
        p = f['properties']
        kind = p['FACILITYTYPE']
        key = ('bikes' if 'Bike Lane' in kind else 'ramps' if kind == 'Crossing Other'
               else 'marked' if kind == 'Crossing Marked' else 'enhanced')
        line = local(f)
        paths[key].append(line.reverse() if p['ONEWAY'] == 'TF' else line)
    floor = asphalt.buffer(-0.45)
    for key, lines in paths.items():
        lines = sh.line_merge(sh.union_all(lines), directed=key == 'bikes')
        mask = area if key in ('bikes', 'ramps') else floor
        paths[key] = [[[round(x, 2), round(z, 2)] for x, z in line.simplify(0.05).coords]
                      for line in sh.get_parts(lines.intersection(mask)) if line.length > 2]
    return paths
