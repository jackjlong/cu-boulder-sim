"""What kind each tree of the map is, from the City of Boulder's tree inventory (public domain, CC0).

  python3 scripts/ground/treeNames.py inventory.json

inventory.json holds the features of the city's TreesOpenData layer round the campus and the Hill, with GENUS, COMMONNAME, CULTIVAR
and DBHINT. Run it again after scripts/ground/trees.ts or scripts/scan/hillCanopy.py changes the trees. It writes one letter for
each tree of src/ground/trees.json and then of hillCanopy.json to src/ground/treeNames.json, "." where the city has no name for it."""
import json
import sys
from collections import Counter
from pathlib import Path

import numpy as np

# The game draws eight kinds of tree. Each stands for those that look like it from a few metres: its leaf first, then its shape.
KINDS = {
    "ash": "Fraxinus Ailanthus Juglans Koelreuteria Sorbus Phellodendron Carya",
    "maple": "Acer",
    "locust": "Gleditsia Robinia Gymnocladus Styphnolobium Albizia Sophora",
    "elm": "Ulmus Celtis Zelkova Salix",
    "oak": "Quercus",
    "linden": "Tilia Pyrus Malus Populus Catalpa Cercis Prunus Crataegus Corylus Aesculus Amelanchier Elaeagnus Betula Alnus Syringa Rhamnus Ginkgo "
    "Liriodendron Platanus Morus Carpinus Ostrya Magnolia Cornus Liquidambar Fagus Eucommia Cladrastis Maclura Cotinus Viburnum",
    "pine": "Pinus",
    "spruce": "Picea Abies Pseudotsuga Juniperus Taxodium Thuja Cedrus Larix Calocedrus Metasequoia",
}
LETTERS = {"ash": "a", "maple": "m", "red maple": "r", "locust": "l", "elm": "e", "oak": "o", "linden": "t", "pine": "p", "spruce": "s"}
# Maples sold for a red autumn. The rest turn yellow or gold here.
RED = ("Maple, Red", "Maple, Freeman")
RED_SORTS = ("Flashfire", "Hot Wings", "Sensation", "Autumn Blaze", "Red Sunset", "October Glory")


def kind_of(p):
    genus, name = p["GENUS"], p.get("COMMONNAME") or ""
    if name.startswith("Boxelder"):
        return "red maple" if p.get("CULTIVAR") == "Sensation" else "ash"
    if genus == "Acer" and (name.startswith(RED) or p.get("CULTIVAR") in RED_SORTS):
        return "red maple"
    return next((kind for kind, genera in KINDS.items() if genus in genera.split()), None)


inventory = [f for f in json.loads(Path(sys.argv[1]).read_text()) if f.get("geometry") and (f["properties"]["DBHINT"] or 0) > 0]
found = [(f, kind_of(f["properties"])) for f in inventory]
print("no kind for", Counter(f["properties"]["GENUS"] for f, kind in found if not kind).most_common(12))
found = [(f, kind) for f, kind in found if kind]
# Metres east and south of the middle of the map, as in scripts/ground/boulder.py.
at = np.array([[(f["geometry"]["coordinates"][0] + 105.27086) * 85383.01268, (40.00868 - f["geometry"]["coordinates"][1]) * 111034.77209] for f, _ in found])
inches = np.array([f["properties"]["DBHINT"] for f, _ in found], float)

own = json.loads(Path("src/ground/trees.json").read_text())
yards = json.loads(Path("data/processed/boulder/districts/hillCanopy.json").read_text())
trees = np.array(own + yards, float).reshape(-1, 5)
place, height, scanned = trees[:, :2] / 10, trees[:, 2] / 10, trees[:, 4] >= 8
names = ["."] * len(trees)


def give(rows, shift, reach):
    """Name trees by the nearest inventoried one, closest pairs first and each name used once."""
    pairs = []
    for i in rows:
        away = np.hypot(*(at + shift - place[i]).T)
        for k in np.flatnonzero(away < reach):
            # A trunk of 20 inches does not carry a crown 4 m high, nor a sapling one of 15 m.
            guess = 1.8 + 2.65 * inches[k] ** 0.5
            if 0.45 * guess < height[i] < 2.4 * guess:
                pairs.append((away[k], i, k))
    taken = set()
    for _, i, k in sorted(pairs):
        if names[i] == "." and k not in taken:
            taken.add(k)
            names[i] = LETTERS[found[k][1]]
    return len(taken)


# Trees beyond the scan were set down at the inventory's own places. On campus the inventory lies about 1.7 m north-west of the scan.
beyond = [i for i in range(len(trees)) if not scanned[i]]
print("at the inventory's places", give(beyond, np.zeros(2), 0.12))
print("on campus", give(np.flatnonzero(scanned), np.array([-1.25, -1.25]), 3.2), "of", scanned.sum())
# Yard trees come from the scan too, and few of them are the city's.
print("in yards", give(range(len(own) // 5, len(trees)), np.zeros(2), 1.5))
names = "".join(names)
print({kind: names.count(letter) for kind, letter in LETTERS.items()})
# The sums of the places show whether the trees have changed since.
out = {"letters": {letter: kind for kind, letter in LETTERS.items()}, "sums": [int(trees[:, 0].sum()), int(trees[:, 1].sum())], "trees": names}
Path("src/ground/treeNames.json").write_text(json.dumps(out) + "\n")
