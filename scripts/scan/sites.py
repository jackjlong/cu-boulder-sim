"""The CU building footprints on Main Campus, joined from the game's records."""
from common import CLIP, DATA, read_json, ring_area

CORE = DATA / "main-campus/core"
MAIN = 46226108  # OSM area of Main Campus, as tagged in districts/sites.json


def footprints():
    """Every mapped footprint in the clip: id, name, source file, ring, levels."""
    out = []
    for name in ("buildings", "neighbors"):
        for b in read_json(CORE / f"{name}.json")["buildings"]:
            out.append(dict(id=b["id"], name=b["name"], source=f"core/{name}.json", ring=b["ring"], levels=b["levels"]))
    out.append(dict(id="relation/18555106", name="Folsom Field", source="core/folsom.json", ring=read_json(CORE / "folsom.json")["outline"], levels=None))
    sewall = read_json(CORE / "sewall.json")
    out.append(dict(id="sewall", name="Sewall Hall", source="core/sewall.json", ring=sewall["outer"], levels=None, holes=sewall.get("inner")))
    for s in read_json(DATA / "districts/sites.json"):
        kind = "way" if s["id"] > 0 else "relation"
        out.append(
            dict(
                id=f"{kind}/{abs(s['id'])}",
                name=s["name"],
                source="districts/sites.json",
                ring=s["ring"],
                levels=s["mappedLevels"] or None,
                modeled_levels=s["levels"],
                district=s["district"],
            )
        )
    kept = []
    for b in out:
        xs, zs = zip(*b["ring"])
        if min(xs) > CLIP[2] or max(xs) < CLIP[0] or min(zs) > CLIP[3] or max(zs) < CLIP[1]:
            continue
        b["area"] = ring_area(b["ring"])
        kept.append(b)
    return kept
