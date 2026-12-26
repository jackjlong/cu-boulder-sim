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
    out.append(dict(id="sewall", name="Sewall Hall", source="core/sewall.json", ring=sewall["outer"], levels=None, holes=[sewall["inner"]]))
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


# Kept beside the official code list: who builds each hall in the game, and what
# codes.json leaves out. Notes record changes around the May 2020 flight.
EXTRA_CODES = {
    "relation/18555106": "STAD",
    "way/216703114": "FBST",
    "way/206751727": "VPMP",
    "way/1000962570": None,  # Rustandy, not listed apart from Koelbel
    "way/206682696": None,  # practice gym on the north side of the Events Center
    "way/706728928": None,  # raised link between ITLL and the DLC
    "way/209345512": "JESS",  # Institute of Behavioral Science, now the Richard Jessor Building
    "way/293930527": "VAC",  # CU Art Museum, the west part of the Visual Arts Complex
    "way/208751706": "GCOT",
    "way/208751711": "TB88",
}
NOTES = {
    "way/1000962570": "Opened 2021. Flown while under construction: the main roof levels are up, but edges, glass and rooftop plant are unfinished.",
    "way/1436763895": "Built after the scan. The scan shows the old ground.",
    "way/46371936": "Flown during its expansion, with a crane on site. `top` is the crane, so use `roof`. Check the south side against newer photographs.",
    "way/46200736": "Renovated after the scan. Check the roof against newer photographs.",
    "way/28775431": "Renovated after the scan. Check the roof against newer photographs.",
    "way/46194626": "Renovated after the scan. Check the roof against newer photographs.",
}
NOT_YET_BUILT = {"way/1436763895"}


def cu_buildings():
    """Footprints of CU buildings, one row per outline, with code and part number."""
    codes = {}
    for code, name in read_json(DATA / "codes.json").items():
        codes.setdefault(name, code)
    rows, seen = [], {}
    for b in footprints():
        code = codes.get(b["name"]) if b["name"] else None
        if b["id"] in EXTRA_CODES:
            code = EXTRA_CODES[b["id"]]
        elif not code or b.get("district", MAIN) != MAIN:
            continue
        seen.setdefault(b["id"], []).append(b)
        rows.append(dict(b, code=code, note=NOTES.get(b["id"], "")))
    for b in rows:
        same = seen[b["id"]]
        b["part"] = 1 + next(i for i, s in enumerate(same) if s["ring"] is b["ring"]) if len(same) > 1 else None
        if not b["name"]:
            b["name"] = "ITLL to DLC link"
    return rows
