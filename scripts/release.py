"""Package, publish and roll back the game. Only a verified build of main is ever published.

npm run candidate                                     build this clean checkout and package it in dist/
npm run verify:release                                check dist/ against its own list and this revision
python3 scripts/release.py --live [--all]             which version the public address serves, or compare every file
python3 scripts/release.py --publish [--approved]     what publishing dist/ would change, then do it
python3 scripts/release.py --rollback [--approved]    the same for the version before the one that is live
"""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen
import json
import os
import subprocess
import sys
import tempfile
import zipfile

root = Path("dist")
game = "CU Boulder Sim.html"
archive = "CU-Boulder-Sim.zip"
manifest = root / "version.json"
site = "https://jackjlong.github.io/cu-boulder-sim/"
live = "origin/gh-pages"


def command(*args, **more):
    return subprocess.check_output(args, text=True, **more).strip()


def inventory():
    return {p.relative_to(root).as_posix(): sha256(p.read_bytes()).hexdigest()
            for p in sorted(root.rglob("*")) if p.is_file() and p != manifest}


def verify():
    info = json.loads(manifest.read_text())
    if info["source"] != command("git", "rev-parse", "HEAD") or info["sha256"] != inventory():
        sys.exit("Source or artifact mismatch")
    stamp = f'<meta name="version" content="{info["source"]}">'
    if any(stamp not in (root / page).read_text() for page in ("index.html", game)):
        sys.exit("A page does not carry the version it was built from")
    with zipfile.ZipFile(root / archive) as z:
        if z.namelist() != [game] or z.read(game) != (root / game).read_bytes():
            sys.exit("Unexpected ZIP contents")
    print("Verified", info["source"], info["sha256"][archive])
    return info


def package():
    with zipfile.ZipFile(root / archive, "w") as z:
        # Fixed DOS epoch, permissions and compression. No local metadata.
        entry = zipfile.ZipInfo(game)
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        z.writestr(entry, (root / game).read_bytes(), zipfile.ZIP_DEFLATED, 9)
    info = {"source": command("git", "rev-parse", "HEAD"),
            "node": command("node", "--version"), "sha256": inventory()}
    manifest.write_text(json.dumps(info, indent=2) + "\n")
    verify()


def tree():
    """Stores dist/ as Git would, beside this checkout's own index. The standalone page is left out, since the ZIP holds it."""
    with tempfile.TemporaryDirectory() as folder:
        env = {**os.environ, "GIT_DIR": command("git", "rev-parse", "--absolute-git-dir"),
               "GIT_WORK_TREE": str(root.resolve()), "GIT_INDEX_FILE": folder + "/index"}
        files = [p.relative_to(root).as_posix() for p in sorted(root.rglob("*")) if p.is_file() and p.name != game]
        command("git", "add", "--force", "--", *files, env=env, cwd=root)
        # Pages would otherwise leave out names that start with an underscore.
        empty = command("git", "hash-object", "-w", "--stdin", env=env, input="")
        command("git", "update-index", "--add", "--cacheinfo", f"100644,{empty},.nojekyll", env=env)
        return command("git", "write-tree", env=env)


def step(new, message, approved):
    """Adds one commit to the published branch. Its history is never rewritten, so every version can come back."""
    now = command("git", "rev-parse", live)
    changed = command("git", "diff", "--name-only", now, new).splitlines()
    if not changed:
        sys.exit("That version is live already.")
    print(f"{message}. This changes {len(changed)} files at {site}")
    if not approved:
        return print("Nothing has been published. Once it is approved, run this again with --approved.")
    commit = command("git", "commit-tree", new, "-p", now, "-m", message)
    subprocess.run(["git", "push", "--quiet", "origin", commit + ":refs/heads/gh-pages"], check=True, env={**os.environ, "PUBLISH": commit})
    print("Published as", commit[:9], "- in a few minutes, compare every file with --live --all")


def publish(approved):
    source = verify()["source"]
    command("git", "fetch", "--quiet", "origin")
    if subprocess.run(["git", "merge-base", "--is-ancestor", source, "origin/main"]).returncode:
        sys.exit("This build is not from main, so it cannot be published.")
    step(tree(), f"Publish {source[:9]} from main", approved)


def rollback(approved):
    command("git", "fetch", "--quiet", "origin")
    before = live + "~1"
    step(command("git", "rev-parse", before + "^{tree}"), "Go back to: " + command("git", "log", "-1", "--format=%s", before), approved)


def fetch(path):
    # Ask past any cache, and say nothing about who is asking.
    return urlopen(Request(site + quote(path) + "?" + os.urandom(4).hex(), headers={"User-Agent": "photo-measure/1.0"}), timeout=60).read()


def check_live(everything):
    command("git", "fetch", "--quiet", "origin")
    try:
        info = json.loads(fetch("version.json"))
    except HTTPError as error:
        if error.code != 404:
            raise
        return print("The live site does not name its version. Its branch says:", command("git", "log", "-1", "--format=%s (%cs)", live))
    behind = command("git", "rev-list", "--count", info["source"] + "..origin/main")
    print(f"Live: {info['source'][:9]}, {behind} commits behind main")
    if everything:
        files = {path: want for path, want in info["sha256"].items() if path != game}
        with ThreadPoolExecutor(8) as pool:
            wrong = [path for path, data in zip(files, pool.map(fetch, files)) if sha256(data).hexdigest() != files[path]]
        sys.exit("These files differ: " + ", ".join(wrong) if wrong else print(f"All {len(files)} files match"))


if __name__ == "__main__":
    what, *more = sys.argv[1:] or ["--candidate"]
    if what == "--candidate":
        if command("git", "status", "--porcelain"):
            sys.exit("Use a clean checkout for release candidates")
        subprocess.run(["npm", "run", "offline"], check=True)
        package()
    elif what == "--verify":
        verify()
    elif what == "--live":
        check_live("--all" in more)
    elif what in ("--publish", "--rollback"):
        (publish if what == "--publish" else rollback)("--approved" in more)
    else:
        sys.exit(__doc__)
