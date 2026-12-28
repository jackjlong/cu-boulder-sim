"""Package, publish and roll back the game. Only a verified build of main is ever published.

npm run candidate                                     build this clean checkout and package it in dist/
npm run verify:release                                check dist/ against its own list and this revision
python3 scripts/release.py --stage                    lay the verified build out in server/site, to try it with the rooms
python3 scripts/release.py --live [--all]             which version the public address serves, or compare every file
python3 scripts/release.py --publish [--approved]     what publishing dist/ would change, then do it
python3 scripts/release.py --rollback [--approved]    go back to the version before the one that is live
"""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import zipfile

root = Path("dist")
game = "CU Boulder Sim.html"
archive = "CU-Boulder-Sim.zip"
manifest = root / "version.json"
staged = Path("server/site")
# The one public address. The page's share card uses the same line.
site = json.loads(Path("package.json").read_text())["homepage"]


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


def stage():
    """The verified build as Cloudflare serves it. The standalone page is over its size limit, and the ZIP holds it anyway."""
    info = verify()
    shutil.rmtree(staged, ignore_errors=True)
    shutil.copytree(root, staged, ignore=shutil.ignore_patterns(game))
    # Names in assets/ change with their contents, so a browser never has to ask for one twice.
    (staged / "_headers").write_text("/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n"
                                     "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n")
    return info


def fetch(path, address=site):
    # Ask past any cache, and say nothing about who is asking.
    return urlopen(Request(address + quote(path) + "?" + os.urandom(4).hex(), headers={"User-Agent": "photo-measure/1.0"}), timeout=60).read()


def served(address=site):
    """What a public address says about itself, or None while nothing is there."""
    try:
        return json.loads(fetch("version.json", address))
    except HTTPError as error:
        if error.code != 404:
            raise
    except URLError as error:
        print("No answer from", address, error.reason)


def cloudflare(*args):
    """Runs Cloudflare's own tool, and gives the addresses it published to. It finds the account through CLOUDFLARE_API_TOKEN
    or an earlier `npx wrangler login`."""
    if not Path("server/node_modules").exists():
        sys.exit("Run npm ci --prefix server first.")
    with tempfile.TemporaryDirectory() as folder:
        notes = Path(folder, "notes")
        subprocess.run(["npx", "wrangler", *args], check=True, cwd="server",
                       env={**os.environ, "WRANGLER_SEND_METRICS": "false", "WRANGLER_OUTPUT_FILE_PATH": str(notes)})
        rows = [json.loads(line) for line in notes.read_text().splitlines()] if notes.exists() else []
    return [address if "://" in address else "https://" + address for row in rows if row["type"] == "deploy" for address in row["targets"]]


def publish(approved):
    info = stage()
    source, new = info["source"], info["sha256"]
    command("git", "fetch", "--quiet", "origin")
    if subprocess.run(["git", "merge-base", "--is-ancestor", source, "origin/main"]).returncode:
        sys.exit("This build is not from main, so it cannot be published.")
    now = served()
    old = now["sha256"] if now else {}
    changed = [path for path in {**old, **new} if old.get(path) != new.get(path) and path != game]
    if now and now["source"] == source and not changed:
        sys.exit("That version is live already.")
    print(f"Publish {source[:9]} from main. {len(changed)} files change at {site}, which serves {now['source'][:9] if now else 'nothing'} now")
    if not approved:
        cloudflare("deploy", "--dry-run")
        return print("Nothing has been published. Once it is approved, run this again with --approved.")
    for address in cloudflare("deploy", "--strict", "--tag", source[:9], "--message", f"Publish {source[:9]} from main"):
        address = address.rstrip("/") + "/"
        # A new version takes a few seconds to reach every Cloudflare location.
        for _ in range(30):
            if (served(address) or {}).get("source") == source:
                break
            time.sleep(2)
        check_live(True, address)
        if address != site:
            print(f"{address} works, but the page names {site} as its address. That is homepage in package.json.")


def rollback(approved):
    if not approved:
        cloudflare("deployments", "list")
        return print("Nothing has changed. Once it is approved, run this again with --approved to go back one version.")
    cloudflare("rollback", "--yes", "--message", "Go back one version")
    check_live(False)


def check_live(everything, address=site):
    info = served(address)
    if not info:
        sys.exit(f"{address} does not name its version.")
    command("git", "fetch", "--quiet", "origin")
    behind = command("git", "rev-list", "--count", info["source"] + "..origin/main")
    print(f"Live: {info['source'][:9]}, {behind} commits behind main")
    if everything:
        files = {path: want for path, want in info["sha256"].items() if path != game}
        with ThreadPoolExecutor(8) as pool:
            wrong = [path for path, data in zip(files, pool.map(lambda path: fetch(path, address), files)) if sha256(data).hexdigest() != files[path]]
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
    elif what == "--stage":
        stage()
    elif what == "--live":
        check_live("--all" in more)
    elif what in ("--publish", "--rollback"):
        (publish if what == "--publish" else rollback)("--approved" in more)
    else:
        sys.exit(__doc__)
