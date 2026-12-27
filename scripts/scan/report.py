"""Compare the game with the scan and list the CU buildings.

Run game-surface.ts first. Writes report-buildings.md, differences.json,
ground-differences.json, buildings.md and buildings.json into $SCAN_WORK.
"""
import json
import re

import numpy as np

from common import AREA, CLIP, OUT, REPO, WORK, Raster, box_filter, edge_distance, inside, label, read_json
from sites import NOT_YET_BUILT, cu_buildings, footprints

HALLS = "src/worlds/boulder/main-campus/core/"
OWN = {
    "Koelbel Building/Leeds School of Business": ("src/leeds/", "measured", "photographs and the laser scan"),
    "Rustandy Building": ("src/leeds/", "measured", "photographs and the laser scan"),
    "University Memorial Center": ("src/halls/umc.ts", "measured", "laser scan and photographs"),
    "Folsom Field": ("src/folsom.ts", "measured", "photographs"),
    "Dal Ward Athletic Center": ("src/dalWard.ts", "part measured", "field and street side"),
    "Champions Center": ("src/dalWard.ts", "part measured", "field and street side"),
    "Wolf Law": ("src/halls/wolfLaw.ts", "measured", "laser scan and four photographs"),
    "Fiske Planetarium": ("src/halls/fiske.ts", "part measured", "laser scan and one photograph"),
    "CU Events Center": ("src/halls/eventsCenter.ts", "part measured", "laser scan and one aerial"),
    "Kittredge Central": ("src/halls/kittredgeCentral.ts", "measured", "laser scan and photographs"),
    "Buckingham Hall": ("src/halls/buckingham.ts", "measured", "laser scan and one photograph"),
    "Kittredge West Hall": ("src/halls/kittredgeWest.ts", "measured", "laser scan and three photographs"),
    "Andrews Hall": ("src/halls/andrews.ts", "part measured", "laser scan and estimated details"),
    "Smith Hall": ("src/halls/smith.ts", "part measured", "laser scan and estimated details"),
    "Arnett Hall": ("src/halls/arnett.ts", "measured", "laser scan and one photograph"),
    "Joint Institute for Lab Astrophysics": ("src/halls/jila.ts", "measured", "laser scan and three photographs"),
    "Eaton Humanities": ("src/halls/humanities.ts", "part measured", "laser scan and estimated details"),
    "Claire Small Arts and Sciences": ("src/halls/clareSmall.ts", "measured", "laser scan and one photograph"),
    "CU Student Recreation Center": ("src/halls/recCenter.ts", "measured", "laser scan and one photograph"),
    "Balch Fieldhouse": ("src/stadium/balch.ts", "measured", "laser scan"),
    "Indoor Practice Facility and Parking Garage": ("src/stadium/practice.ts", "measured", "laser scan"),
    "Duane Physics and Astrophysics": ("src/halls/duane.ts", "measured", "laser scan and three photographs"),
    "Duane D-Wing": ("src/halls/duaneD.ts", "measured", "laser scan and three photographs"),
    "Benson Earth Sciences": ("src/halls/benson.ts", "measured", "laser scan and one photograph"),
    "Gold Biosciences Building": ("src/halls/gold.ts", "measured", "laser scan and two photographs"),
    "Muenzinger Psychology": ("src/halls/muenzinger.ts", "measured", "laser scan and one photograph"),
    "Porter Biosciences": ("src/halls/porter.ts", "part measured", "laser scan and two weak photographs"),
    "Carlson Gymnasium": ("src/halls/carlson.ts", "measured", "laser scan and two photographs"),
    "Mathematics Building": ("src/halls/mathematics.ts", "measured", "laser scan and two photographs"),
    "Wardenburg Health Center": ("src/halls/wardenburg.ts", "measured", "laser scan and one photograph"),
    "Cooperative Institute for Research in Environmental Sciences Building": ("src/halls/cires.ts", "measured", "laser scan and one photograph"),
    "Regent Administrative Building": ("src/halls/regent.ts", "part measured", "laser scan and estimated details"),
    "Norlin Library": ("src/halls/norlin.ts", "measured", "laser scan and photographs"),
    "Old Main": ("src/halls/oldMain.ts", "measured", "laser scan and photographs"),
    "Macky Auditorium": ("src/halls/macky.ts", "measured", "laser scan and photographs"),
    "Hellems Arts and Sciences": ("src/halls/hellems.ts", "measured", "laser scan and photographs"),
    "University Theatre": ("src/halls/universityTheatre.ts", "measured", "laser scan and photographs"),
    "Woodbury Arts and Sciences": ("src/halls/woodbury.ts", "measured", "laser scan and photographs"),
    "Museum of Natural History - Henderson Building": ("src/halls/henderson.ts", "measured", "laser scan and photographs"),
    "McKenna Languages": ("src/halls/mckenna.ts", "measured", "laser scan, one small photograph"),
    "Sewall Hall": ("src/sewall.ts", "generic", "own builder, no recorded photo solve"),
    "Center for Community (C4C)": ("src/halls/c4c.ts", "part measured", "laser scan and estimated details"),
    "Aden Hall": ("src/halls/aden.ts", "part measured", "laser scan and estimated details"),
    "University Admin Center Annex": ("src/halls/adminAnnex.ts", "part measured", "laser scan and estimated details"),
    "University Admin Center": ("src/halls/adminCenter.ts", "part measured", "laser scan and estimated details"),
    "Armory Building": ("src/halls/armory.ts", "part measured", "laser scan and estimated details"),
    "CU Art Museum": ("src/halls/artMuseum.ts", "part measured", "laser scan and estimated details"),
    "ATLAS Center": ("src/halls/atlas.ts", "part measured", "laser scan and estimated details"),
    "Baker Hall": ("src/halls/baker.ts", "part measured", "laser scan and estimated details"),
    "Brackett Hall": ("src/halls/brackett.ts", "part measured", "laser scan and estimated details"),
    "Lucile Berkeley Buchanan Building": ("src/halls/buchanan.ts", "part measured", "laser scan and estimated details"),
    "The Center for Academic Success and Engagement": ("src/halls/case.ts", "part measured", "laser scan and estimated details"),
    "Cheyenne Arapaho Hall": ("src/halls/cheyenne.ts", "part measured", "laser scan and estimated details"),
    "Cockerell Hall": ("src/halls/cockerell.ts", "part measured", "laser scan and estimated details"),
    "Continuing Education Building": ("src/halls/continuingEducation.ts", "part measured", "laser scan and estimated details"),
    "Cristol Chemistry and Biochemistry": ("src/halls/cristol.ts", "part measured", "laser scan and estimated details"),
    "Crosman Hall": ("src/halls/crosman.ts", "part measured", "laser scan and estimated details"),
    "Museum Collections - Bruce Curtis Building": ("src/halls/curtis.ts", "part measured", "laser scan and estimated details"),
    "Denison Arts and Sciences": ("src/halls/denison.ts", "part measured", "laser scan and estimated details"),
    "Department of Economics": ("src/halls/economics.ts", "part measured", "laser scan and estimated details"),
    "Ekeley Sciences Building": ("src/halls/ekeley.ts", "part measured", "laser scan and estimated details"),
    "Environmental Design": ("src/halls/environmentalDesign.ts", "part measured", "laser scan and estimated details"),
    "Farrand Hall": ("src/halls/farrand.ts", "part measured", "laser scan and estimated details"),
    "1320 Grandview Avenue": ("src/halls/grandview.ts", "part measured", "laser scan and estimated details"),
    "1338 Grandview Avenue": ("src/halls/grandview.ts", "part measured", "laser scan and estimated details"),
    "Guggenheim Geography": ("src/halls/guggenheim.ts", "part measured", "laser scan and estimated details"),
    "Hale Science": ("src/halls/hale.ts", "part measured", "laser scan and estimated details"),
    "Hallett Hall": ("src/halls/hallett.ts", "part measured", "laser scan and estimated details"),
    "Imig Music": ("src/halls/imig.ts", "part measured", "laser scan and estimated details"),
    "Department of Information Science": ("src/halls/informationScience.ts", "part measured", "laser scan and estimated details"),
    "Institute of Behavioral Science": ("src/halls/jessor.ts", "part measured", "laser scan and estimated details"),
    "Ketchum Arts and Sciences Building": ("src/halls/ketchum.ts", "part measured", "laser scan and estimated details"),
    "Koenig Alumni Center": ("src/halls/koenig.ts", "part measured", "laser scan and estimated details"),
    "Libby Hall": ("src/halls/libby.ts", "part measured", "laser scan and estimated details"),
    "A&S Office Building 1 (OB1)": ("src/halls/office1.ts", "part measured", "laser scan and estimated details"),
    "Page Foundation Center": ("src/halls/page.ts", "part measured", "laser scan and estimated details"),
    "Varsity Lake Pump Station": ("src/halls/pumpStation.ts", "part measured", "laser scan and estimated details"),
    "Ramaley Biology": ("src/halls/ramaley.ts", "part measured", "laser scan and estimated details"),
    "Albert and Vera Ramírez Temporary Building 1": ("src/halls/ramirez.ts", "part measured", "laser scan and estimated details"),
    "Reed Hall": ("src/halls/reed.ts", "part measured", "laser scan and estimated details"),
    "Stadium Ticket Building": ("src/halls/ticketBuilding.ts", "part measured", "laser scan and estimated details"),
    "University Club": ("src/halls/universityClub.ts", "part measured", "laser scan and estimated details"),
    "Visual Arts Complex": ("src/halls/visualArts.ts", "part measured", "laser scan and estimated details"),
    "West District Energy Plant": ("src/halls/westEnergyPlant.ts", "part measured", "laser scan and estimated details"),
    "Willard Hall": ("src/halls/willard.ts", "part measured", "laser scan and estimated details"),
    "Gates Woodruff Women’s Studies Cottage": ("src/halls/woodruffCottage.ts", "part measured", "laser scan and estimated details"),
}
ENGINEERING = {
    "engineeringTower": "ECOT",
    "engineeringWest": "ECCR ECCS",
    "engineeringSouth": "ECAD ECCE ECSL ECST",
    "engineeringNorth": "ECEE ECME ECNT",
    "itll": "ITLL",
    "dlc": "DLC",
}
SHARED = (HALLS + "buildings.ts", "generic", "plain shared hall")


def builder(b):
    if b["name"] in OWN:
        return OWN[b["name"]]
    code = "DLC" if b["name"] == "ITLL to DLC link" else b["code"]
    for file, codes in ENGINEERING.items():
        if code in codes.split():
            seen = file in ("engineeringTower", "engineeringWest", "engineeringSouth")
            return f"src/halls/{file}.ts", "measured" if seen else "part measured", "laser scan and photographs"
    if b["source"].startswith("districts"):
        return "src/perimeter.ts", "generic", "eastSkyline massing"
    return SHARED


def years():
    """Year built by code, from the text of CU's public Master Building List."""
    path = WORK / "raw/list/mbl.txt"
    out = {}
    for line in path.read_text().splitlines() if path.exists() else []:
        m = re.match(r"^(\S+)\s+\S+\s+(.+?)\s{2,}(MAIN CAMP|GRANDVIEW)\s.*?\b80\d{3}\s+(\d{4})?", line)
        if m:
            out[m[1]] = (m[2], m[3], int(m[4]) if m[4] else None)
    return out


def table(head, rows):
    return "\n".join(["| " + " | ".join(head) + " |", "|" + " --- |" * len(head)] + ["| " + " | ".join(str(c) for c in r) + " |" for r in rows]) + "\n"


def sign(v):
    return "n/a" if v is None or not np.isfinite(v) else f"{v:+.1f}"


def main():
    d = np.load(WORK / "rasters.npz")
    r = Raster(AREA, 0.5)
    ground, top = d["ground"], d["top"]
    scan = np.where(np.isnan(top), ground, top)
    game_ground = np.fromfile(WORK / "game-ground.f32", "<f4").reshape(r.shape)
    game_top = np.fromfile(WORK / "game-top.f32", "<f4").reshape(r.shape)
    game = np.fmax(game_top, game_ground)
    leaf = np.load(WORK / "tree-labels.npz")["label"] > 0
    X, Z = r.centres()
    measured = {(m["id"], m["part"]): m for m in read_json(OUT / "buildings.json")["buildings"]}
    built = years()
    listing, rows = [], []
    for b in cu_buildings():
        m = measured[(b["id"], b["part"])]
        ring = np.array(b["ring"])
        w = r.window(*(ring.min(0) - 4), *(ring.max(0) + 4))
        x, z = X[w], Z[w]
        body = inside(x, z, ring)
        for hole in b.get("holes") or []:
            body &= ~inside(x, z, hole)
        dist = edge_distance(x, z, ring)
        rim = ~body & (dist > 1) & (dist < 3.5) & d["seen"][w]
        core = body & (dist > 1)
        stands = core & (scan[w] - ground[w] > 1.8) & (game[w] - game_ground[w] > 1.0)
        diff = (game - scan)[w]
        file, kind, basis = builder(b)
        name, site, year = built.get(b["code"], (None, None, None))
        row = dict(id=b["id"], part=b["part"], code=b["code"], name=b["name"], confidence=m["confidence"], file=file, kind=kind, note=b["note"])
        if rim.any():
            row["ground"] = float(np.median((game_ground - ground)[w][rim]))
        if stands.sum() > 40 and b["id"] not in NOT_YET_BUILT:
            q = diff[stands]
            row["roof"] = float(np.median(q))
            row["shape"] = float(np.percentile(abs(q - np.median(q)), 80))
            row["off"] = float((abs(q) > 1.5).mean())
            row["peak"] = float(np.percentile(game[w][stands], 99) - np.percentile(scan[w][stands], 99))
            row["game_tall"] = float(np.percentile(game[w][stands], 99) - np.median(game_ground[w][rim])) if rim.any() else None
            row["scan_tall"] = float(np.percentile(scan[w][stands], 99) - np.median(ground[w][rim])) if rim.any() else None
            row["score"] = float(np.mean(np.minimum(abs(q), 12)) * np.sqrt(b["area"] / 1000))
        rows.append(row)
        listing.append(dict(id=b["id"], part=b["part"], code=b["code"], name=b["name"], official_name=name, site=site or "MAIN CAMP", year_built=year,
                            footprint=b["source"], area_m2=round(b["area"]), file=file, status=kind, basis=basis, scan_confidence=m["confidence"], note=b["note"]))
    (WORK / "differences.json").write_text(json.dumps(rows, indent=1))
    (WORK / "buildings.json").write_text(json.dumps(listing, indent=1, ensure_ascii=False))

    # Ground, on the delivered area, away from buildings.
    clip = (X > CLIP[0]) & (X < CLIP[2]) & (Z > CLIP[1]) & (Z < CLIP[3])
    taken = np.zeros(r.shape, bool)
    wide = np.zeros(r.shape, bool)
    for b in footprints():
        w = r.window(*(np.array(b["ring"]).min(0) - 3), *(np.array(b["ring"]).max(0) + 3))
        hit = inside(X[w], Z[w], b["ring"])
        taken[w] |= hit
        wide[w] |= hit | (edge_distance(X[w], Z[w], b["ring"]) < 2.5)
    open_ground = clip & d["seen"] & ~taken
    e = (game_ground - ground)
    zones = []
    for x0 in range(-420, 900, 60):
        for z0 in range(-330, 950, 60):
            w = r.window(x0, z0, x0 + 60, z0 + 60)
            m = open_ground[w]
            if m.sum() > 2000:
                zones.append((x0 + 30, z0 + 30, float(np.median(e[w][m])), float(np.percentile(abs(e[w][m]), 90))))
    # Standing things on no footprint, and footprints with nothing on them.
    loose = clip & (scan - ground > 2.5) & (d["low"] - ground > 2) & (d["multi"] < 0.3) & ~wide & ~leaf
    lab, n = label(box_filter(box_filter(loose.astype(float), 1, "min"), 1) > 0)
    size = np.bincount(lab.ravel(), minlength=n + 1) * 0.25
    extra = [(size[i], X[lab == i].mean(), Z[lab == i].mean(), float(np.median((scan - ground)[lab == i]))) for i in np.flatnonzero(size > 45) if i]
    result = dict(
        ground=dict(p5_50_95=np.percentile(e[open_ground], [5, 50, 95]).round(2).tolist(), within_half_metre=float((abs(e[open_ground]) < 0.5).mean()), over_two_metres=float((abs(e[open_ground]) > 2).mean())),
        zones=sorted(zones, key=lambda q: -abs(q[2]))[:25],
        loose=sorted(extra, reverse=True)[:40],
    )
    (WORK / "ground-differences.json").write_text(json.dumps(result, indent=1))
    ranked = sorted((q for q in rows if "score" in q), key=lambda q: -q["score"])
    show = lambda q: [q["code"] or "-", q["name"] + (f" part {q['part']}" if q["part"] else ""), sign(q["roof"]), sign(q["peak"]), f"{q['game_tall']:.1f} / {q['scan_tall']:.1f}", f"{q['shape']:.1f}", f"{q['off'] * 100:.0f}%", sign(q.get("ground", np.nan)), q["confidence"]]
    text = table(["Code", "Building", "Roof, game minus scan", "Peak, game minus scan", "Height above ground, game / scan", "Shape misfit", "Roof over 1.5 m off", "Ground, game minus scan", "Scan confidence"], map(show, ranked))
    (WORK / "report-buildings.md").write_text(text)
    names = lambda b: b["name"] + (f" part {b['part']}" if b["part"] else "")
    (WORK / "buildings.md").write_text(
        table(["Code", "Name", "Id", "Site", "Built", "Footprint", "Builder now", "Status", "Basis", "Scan", "Note"],
              [[b["code"] or "-", names(b), b["id"], b["site"].title(), b["year_built"] or "", b["footprint"], b["file"].replace("src/worlds/boulder/main-campus/core/", "core/"), b["status"], b["basis"], b["scan_confidence"], b["note"]] for b in listing]))
    print(text)
    print(json.dumps(result, indent=None))
    print(len(listing), "outlines,", len({b["id"] for b in listing}), "footprints", {k: len({b["id"] for b in listing if b["status"] == k}) for k in ("measured", "part measured", "generic")})
    linked = {b["code"] for b in listing}
    print("official, no footprint here:", [(c, v[0], v[1][:5]) for c, v in built.items() if c not in linked])


if __name__ == "__main__":
    main()
