"""Package, publish and roll back the game. Only a verified build of main is ever published.

npm run candidate                                     build this clean checkout and package it in dist/
npm run verify:release                                check dist/ against its own list and this revision
python3 scripts/release.py --stage                    lay the verified build out in server/site, for local testing
python3 scripts/release.py --live [--all]             which version the public address serves, or compare every file
python3 scripts/release.py --live --all --staged    compare the homepage and any following addresses with server/site
python3 scripts/release.py --publish [--approved]     what publishing dist/ would change, then do it
python3 scripts/release.py --rollback [--approved]    go back to the version before the one that is live
"""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from http.client import HTTPException
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
import time

root = Path("dist")
game = "CU Boulder Sim.html"
limit = 25 * 1024 * 1024
manifest = root / "version.json"
staged = Path("server/site")
# The one public address. The page's share card uses the same line.
site = json.loads(Path("package.json").read_text())["homepage"].rstrip("/") + "/"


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
    for path in info["sha256"]:
        if path.lower().endswith(".zip"):
            sys.exit(f"Unexpected ZIP in browser release: {path}")
        if path != game and (root / path).stat().st_size > limit:
            sys.exit(f"Cloudflare file exceeds 25 MiB: {path}")
    print("Verified", info["source"], info["sha256"]["index.html"])
    return info


def package():
    info = {"source": command("git", "rev-parse", "HEAD"),
            "node": command("node", "--version"), "sha256": inventory()}
    manifest.write_text(json.dumps(info, indent=2) + "\n")
    verify()


def stage():
    """Keep the standalone browser test fixture and its checksum out of the public site."""
    info = verify()
    shutil.rmtree(staged, ignore_errors=True)
    del info["sha256"][game]
    for path in info["sha256"]:
        (staged / path).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(root / path, staged / path)
    (staged / manifest.name).write_text(json.dumps(info, indent=2) + "\n")
    # Names in assets/ change with their contents, so a browser never has to ask for one twice.
    # no-transform keeps Cloudflare from adding its own script to the page, which then would not be the one that was checked.
    (staged / "_headers").write_text("/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n"
                                     "/\n  Cache-Control: public, max-age=0, must-revalidate, no-transform\n"
                                     "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n")
    return info


def fetch(path, address=site):
    # Ask past any cache, and say nothing about who is asking.
    return urlopen(Request(address + quote(path) + "?" + os.urandom(4).hex(), headers={"User-Agent": "photo-measure/1.0"}), timeout=60).read()


def parse_version(data):
    info = json.loads(data)
    if (not isinstance(info, dict) or not isinstance(info.get("source"), str) or not info["source"]
            or not isinstance(info.get("sha256"), dict) or "index.html" not in info["sha256"]):
        raise ValueError("Invalid version.json")
    return info


def served(address=site):
    """Only a missing version file means there may be no release yet."""
    try:
        return parse_version(fetch("version.json", address))
    except HTTPError as error:
        if error.code != 404:
            raise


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
    return deployment_addresses(rows)


def deployment_addresses(rows):
    """Read production URLs from Wrangler's JSON lines, including labelled custom domains."""
    addresses = []
    for row in rows:
        if row["type"] != "deploy":
            continue
        for target in row.get("targets") or []:
            if not target:
                continue
            # Example: game.example (custom domain - zone name: example) [previews: disabled]
            domain = re.fullmatch(r"(\S+) \(custom domain(?: - zone (?:name|id): [^()]+)?\)(?: \[([^\]]+)\])?", target)
            if domain:
                if "production: disabled" in (domain[2] or ""):
                    continue
                target = domain[1]
            addresses.append(target if "://" in target else "https://" + target)
    return addresses


def publish(approved):
    info = stage()
    source, new = info["source"], info["sha256"]
    command("git", "fetch", "--quiet", "origin")
    if subprocess.run(["git", "merge-base", "--is-ancestor", source, "origin/main"]).returncode:
        sys.exit("This build is not from main, so it cannot be published.")
    nothing = "no version.json (404)"
    try:
        now = served()
    except HTTPError:
        raise
    except URLError as error:
        # The first release to a new address is what creates its DNS record and certificate.
        now, nothing = None, f"no answer ({error.reason}). That is right only before the first release to a new address"
    old = now["sha256"] if now else {}
    changed = [path for path in {**old, **new} if old.get(path) != new.get(path) and path != game]
    if now and now["source"] == source and not changed:
        sys.exit("That version is live already.")
    current = now["source"][:9] if now else nothing
    print(f"Publish {source[:9]} from main. {len(changed)} files change at {site}. Currently: {current}")
    if not approved:
        cloudflare("deploy", "--dry-run")
        return print("Nothing has been published. Once it is approved, run this again with --approved.")
    addresses = cloudflare("deploy", "--strict", "--tag", source[:9], "--message", f"Publish {source[:9]} from main")
    confirm(addresses, expected=info)


def confirm(addresses, expected=None, previous=None):
    addresses = [address.rstrip("/") + "/" for address in addresses]
    try:
        if not addresses:
            raise ValueError("Cloudflare reported no published address.")
        if site not in addresses:
            raise ValueError(f"Cloudflare named {', '.join(addresses)}, but share links use homepage in package.json ({site}).")
        for address in addresses:
            check_live(True, address, expected, previous)
    except (ValueError, OSError, HTTPException) as error:
        retry = "python3 scripts/release.py --live --all"
        if expected:
            retry += " --staged" + "".join(" " + shlex.quote(url) for url in addresses if url != site)
        elif previous:
            print(f"Before rollback: {previous['source']}, index.html {previous['sha256']['index.html']}")
        sys.exit(f"{error}\nThe new version may still arrive. Check again without deploying: {retry}")


def rollback(approved):
    if not approved:
        cloudflare("deployments", "list")
        return print("Nothing has changed. Once it is approved, run this again with --approved to go back one version.")
    previous = served()
    if not previous:
        sys.exit(f"No version.json at {site}. Cannot verify a rollback.")
    cloudflare("rollback", "--yes", "--message", "Go back one version")
    confirm([site], previous=previous)


def wait_for_change(address, expected, previous):
    start = time.monotonic()
    for attempt in range(30):
        if attempt:
            time.sleep(2)
        if time.monotonic() - start > 120:
            break
        try:
            info = served(address)
        except (OSError, HTTPException) as error:
            # A new address needs a moment for its DNS record and certificate.
            problem = f"no answer, {error}"
            continue
        if not info:
            problem = "no version.json"
        elif expected:
            if info["source"] == expected["source"]:
                if info["sha256"] != expected["sha256"]:
                    raise ValueError(f"{address} serves a different file list from the staged copy.")
                return info
            problem = f"expected {expected['source']}, found {info['source']}"
        elif any(info[key] != previous[key] for key in ("source", "sha256")):
            return info
        else:
            problem = f"no change from {previous['source']}"
    raise ValueError(f"Timed out at {address}: {problem}.")


def check_live(everything, address=site, expected=None, previous=None):
    print("Checking", address)
    if expected or previous:
        info = wait_for_change(address, expected, previous)
        print("Live:", info["source"])
    else:
        info = served(address)
        if not info:
            raise ValueError(f"No version.json at {address}")
        command("git", "fetch", "--quiet", "origin")
        behind = command("git", "rev-list", "--count", info["source"] + "..origin/main")
        print(f"Live: {info['source'][:9]}, {behind} commits behind main")
    if everything:
        files = expected["sha256"] if expected else {path: want for path, want in info["sha256"].items() if path != game}

        def read(path):
            try:
                return fetch(path, address)
            except (OSError, HTTPException) as error:
                raise ValueError(f"Cannot read {address}{path}: {error}") from error

        with ThreadPoolExecutor(8) as pool:
            wrong = [path for path, data in zip(files, pool.map(read, files)) if sha256(data).hexdigest() != files[path]]
        if wrong:
            raise ValueError("These files differ: " + ", ".join(wrong))
        print(f"All {len(files)} files match")


def main():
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
        if "--staged" in more:
            addresses = [site] + [arg for arg in more if not arg.startswith("--")]
            confirm(addresses, expected=parse_version((staged / manifest.name).read_text()))
        else:
            check_live("--all" in more)
    elif what in ("--publish", "--rollback"):
        (publish if what == "--publish" else rollback)("--approved" in more)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, HTTPException) as error:
        sys.exit(f"Could not check {site}: {error}")
