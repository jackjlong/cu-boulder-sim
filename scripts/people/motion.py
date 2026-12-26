#!/usr/bin/env python3
"""python3 motion.py <folder of CMU .asf and .amc files> <out.json>
Averages many steps from the CMU Graphics Lab Motion Capture Database (free for any use, mocap.cs.cmu.edu) into a few smooth curves.
Every step is also mirrored, so left and right match. Nothing of a single recording is kept."""
import json, math, re, sys
from pathlib import Path
import numpy as np

src, out = Path(sys.argv[1]), Path(sys.argv[2])
CLIPS = "07_02 07_03 07_12 08_01 08_02 08_08 16_15 16_16 16_21 16_31 35_01 35_02 35_05 16_35 16_36 16_45 16_55 35_17 35_18 35_20 35_22 09_01 09_02 09_05".split()
METRES = 0.0254 / 0.45
FLIP = np.diag([-1.0, 1.0, -1.0])  # their people face +z, ours -z

def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def euler(x, y, z): return rz(math.radians(z)) @ ry(math.radians(y)) @ rx(math.radians(x))
def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), float(a @ b)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)
def log(R):
    a = math.acos(max(-1, min(1, (np.trace(R) - 1) / 2)))
    if a < 1e-6: return np.zeros(3)
    return np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) * a / (2 * math.sin(a))

def exp(v):
    a = float(np.linalg.norm(v))
    if a < 1e-9: return np.eye(3)
    x, y, z = v / a; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K

def skeleton(path):
    text = path.read_text(errors="replace")
    bones = {}
    for block in re.findall(r"begin\s(.*?)\send", text.split(":bonedata")[1].split(":hierarchy")[0], re.S):
        get = lambda k: re.search(rf"^\s*{k}\s+(.*?)\s*$", block, re.M)
        ax = [float(v) for v in get("axis").group(1).split()[:3]]
        bones[get("name").group(1)] = dict(dir=np.array([float(v) for v in get("direction").group(1).split()]), len=float(get("length").group(1)) * METRES,
            C=euler(*ax), dof=get("dof").group(1).split() if get("dof") else [])
    kids = {}
    for line in text.split(":hierarchy")[1].splitlines():
        w = line.split()
        if len(w) > 1:
            for c in w[1:]: kids[c] = w[0]
    return bones, kids

def frames(path):
    frame, all_ = None, []
    for line in path.read_text(errors="replace").splitlines():
        w = line.split()
        if len(w) == 1 and w[0].isdigit(): frame = {}; all_.append(frame)
        elif frame is not None and len(w) > 1: frame[w[0]] = [float(v) for v in w[1:]]
    return all_

def solve(bones, parent, frame):
    r = frame["root"]
    G = {"root": euler(*r[3:6])}; P = {"root": np.array(r[:3]) * METRES}
    def bone(n):
        if n in G: return
        p = parent[n]; bone(p)
        b = bones[n]; v = dict(zip(b["dof"], frame.get(n, [])))
        G[n] = G[p] @ b["C"] @ euler(v.get("rx", 0), v.get("ry", 0), v.get("rz", 0)) @ b["C"].T
        P[n] = P[p] + G[n] @ b["dir"] * b["len"]
    for n in bones: bone(n)
    return {k: FLIP @ g @ FLIP for k, g in G.items()}, {k: FLIP @ p for k, p in P.items()}

# Our rest directions, from src/people/skeleton.ts.
k = lambda *v: np.array(v, float)
ARM, FORE = k(.1635, -.2335, .002), k(.1463, -.2085, -.022)
OUR = {"clav": k(1, -.05, .1), "arm": ARM, "fore": FORE, "hand": k(.0527, -.0775, -.008)}
THEIR = {"clav": "clavicle", "arm": "humerus", "fore": "radius", "hand": "hand"}
LEG = 0.8302
TRUNK = [("pelvis", "root"), ("spine", "lowerback"), ("chest", "thorax"), ("neck", "lowerneck"), ("head", "head")]
LIMB = ["clav", "arm", "fore", "hand"]
KEYS = [b for b, _ in TRUNK] + [b + s for s in "LR" for b in LIMB]
N = 64
cycles = []
for clip in CLIPS:
    if not (src / f"{clip}.amc").exists(): continue
    bones, parent = skeleton(src / f"{clip[:2]}.asf")
    fr = [f for f in frames(src / f"{clip}.amc") if any(f.get("lhumerus", [0])) and any(f.get("rhumerus", [0]))]
    leg = bones["lfemur"]["len"] + bones["ltibia"]["len"]
    rest = {}
    for s, t in (("L", "l"), ("R", "r")):
        for b in LIMB:
            mine = OUR[b] * k(-1 if s == "L" else 1, 1, 1)
            rest[b + s] = between(mine, FLIP @ bones[t + THEIR[b]]["dir"])
    data = []
    for f in fr:
        G, P = solve(bones, parent, f)
        W = {b: G[c] for b, c in TRUNK}
        for s, t in (("L", "l"), ("R", "r")):
            for b in LIMB: W[b + s] = G[t + THEIR[b]] @ rest[b + s]
        foot = {}
        for s, t in (("L", "l"), ("R", "r")):
            d = P[t + "foot"] - P[t + "tibia"]
            foot[s] = (P[t + "tibia"], d, P[t + "foot"], P[t + "femur"])
        data.append((W, P["root"], foot))
    root = np.array([d[1] for d in data])
    if len(root) < 70: continue
    ank = {s: np.array([d[2][s][0] for d in data]) for s in "LR"}
    # Heading: a smooth line through the pelvis track.
    T = len(root); w = 40
    head = np.array([root[min(T - 1, i + w)] - root[max(0, i - w)] for i in range(T)]); head[:, 1] = 0
    head /= np.linalg.norm(head, axis=1)[:, None]
    ahead = np.sum((ank["L"] - root) * head, 1)
    kern = np.hanning(9); kern /= kern.sum()
    ahead = np.convolve(ahead, kern, "same")
    strikes = [i for i in range(5, T - 5) if ahead[i] == ahead[max(0, i - 12):i + 13].max() and ahead[i] > 0.08]
    for a, b in zip(strikes, strikes[1:]):
        if not 55 < b - a < 190: continue
        go = root[b] - root[a]; go[1] = 0; dist = np.linalg.norm(go); go /= dist
        if go @ head[a] < 0.985: continue
        yaw = math.atan2(-go[0], -go[2])
        Y = ry(-yaw)
        speed = dist / ((b - a) / 120)
        low = min(ank[s][a:b, 1].min() for s in "LR")
        rows = []
        for j in range(N):
            x = a + (b - a) * j / N; i = min(int(x), T - 2); t = x - i
            row = {}
            near = data[i] if t < 0.5 else data[i + 1]
            W = {n: Y @ m for n, m in near[0].items()}
            loc = {"pelvis": W["pelvis"], "spine": W["pelvis"].T @ W["spine"], "chest": W["spine"].T @ W["chest"], "neck": W["chest"].T @ W["neck"], "head": W["neck"].T @ W["head"]}
            for s in "LR":
                p = "chest"
                for n in LIMB: loc[n + s] = W[p].T @ W[n + s]; p = n + s
            row["turn"] = np.concatenate([log(loc[n]) for n in KEYS])
            q = data[i][1] * (1 - t) + data[i + 1][1] * t
            even = root[a] + go * dist * j / N
            right = np.cross(go, [0, 1, 0])
            row["pelvis"] = np.array([(q - even) @ right, q[1] - low, (q - even) @ go]) / leg
            ft = []
            for s in "LR":
                A = data[i][2][s][0] * (1 - t) + data[i + 1][2][s][0] * t
                D = data[i][2][s][1] * (1 - t) + data[i + 1][2][s][1] * t
                K = data[i][2][s][3]
                pitch = math.atan2(D[1], math.hypot(D[0], D[2]))
                toe = math.atan2(D @ right, D @ go) * (1 if s == "R" else -1)
                ft += [(A - even) @ go / leg, (A[1] - low) / leg, (A - even) @ right / leg * (1 if s == "R" else -1), pitch, toe]
            row["foot"] = np.array(ft)
            rows.append(row)
        turn = np.array([r["turn"] for r in rows]).reshape(N, -1, 3)
        # Marker offsets lift every collarbone and bend every wrist the same way. Keep their movement and leave the arm where it was.
        for s in (0, 1):
            c, u, h = [len(TRUNK) + s * len(LIMB) + q for q in (0, 1, 3)]
            was = turn[:, c].copy(); turn[:, c] -= was.mean(0)
            for j in range(N): turn[j, u] = log(exp(turn[j, c]).T @ exp(was[j]) @ exp(turn[j, u]))
            turn[:, h] = (turn[:, h] - turn[:, h].mean(0)) * 0.6
        turn = np.unwrap(turn.reshape(N, -1), axis=0)
        cycles.append(dict(clip=clip, speed=speed * LEG / leg, froude=speed / math.sqrt(9.81 * leg), time=(b - a) / 120, stride=dist / leg, turn=turn, pelvis=np.array([r["pelvis"] for r in rows]), foot=np.array([r["foot"] for r in rows])))

for c in cycles: c["pelvis"][:, [0, 2]] -= c["pelvis"][:, [0, 2]].mean(0) * [1, 1]
def mirrored(c):
    h = N // 2
    roll = lambda a: np.roll(a, -h, axis=0)
    m = np.array([1, -1, -1])
    t = roll(c["turn"]).reshape(N, -1, 3) * m
    n = len(TRUNK); q = len(LIMB)
    t = np.concatenate([t[:, :n], t[:, n + q:], t[:, n:n + q]], 1).reshape(N, -1)
    p = roll(c["pelvis"]) * [-1, 1, 1]
    f = roll(c["foot"]); f = np.concatenate([f[:, 5:], f[:, :5]], 1)
    return {**c, "turn": t, "pelvis": p, "foot": f}
print(len(cycles), "cycles")
for c in sorted(cycles, key=lambda c: c["speed"]): print(c["clip"], f'{c["speed"]:.2f} m/s, cycle {c["time"]:.2f} s, stride {c["stride"]:.2f} legs')

BANDS = {"walk": (1.05, 1.5), "brisk": (1.5, 2.3), "jog": (2.4, 3.3), "run": (3.4, 6)}
H = 6
def fit(y):
    F = np.fft.rfft(y, axis=0) / N
    o = [F[0].real]
    for h in range(1, H + 1): o += [2 * F[h].real, -2 * F[h].imag]
    return np.array(o)
result = {"keys": KEYS, "harmonics": H, "gaits": {}}
for name, (lo, hi) in BANDS.items():
    pick = [c for c in cycles if lo <= c["speed"] < hi]
    if not pick: print(name, "EMPTY"); continue
    # Each recording counts once, however many steps it has.
    clips = {c["clip"] for c in pick}
    w = [1 / sum(o["clip"] == c["clip"] for o in pick) for c in pick]
    both = pick + [mirrored(c) for c in pick]; w = np.array(w + w) / sum(w) / 2
    mean = lambda key: sum(k_ * c[key] for k_, c in zip(w, both))
    turn, pelvis, foot = mean("turn"), mean("pelvis"), mean("foot")
    result["gaits"][name] = dict(speed=float(sum(k_ * c["speed"] for k_, c in zip(w, both))), stride=float(sum(k_ * c["stride"] for k_, c in zip(w, both))) * LEG,
        turn=fit(turn).round(4).tolist(), pelvis=(fit(pelvis) * LEG).round(4).tolist(), foot=(foot[:, :5] * [LEG, LEG, LEG, 1, 1]).round(4).tolist())
    g = result["gaits"][name]
    print(name, len(pick), "cycles from", len(clips), "clips", f'speed {g["speed"]:.2f} stride {g["stride"]:.2f}')
out.write_text(json.dumps(result))
