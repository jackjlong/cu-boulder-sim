"""Package a clean Git revision after its offline build. Never deploy."""
from hashlib import sha256
from pathlib import Path
import json
import subprocess
import sys
import zipfile

root = Path("dist")
game = "CU Boulder Sim.html"
archive = "CU-Boulder-Sim.zip"
manifest = root / "version.json"


def command(*args):
    return subprocess.check_output(args, text=True).strip()


def inventory():
    return {p.relative_to(root).as_posix(): sha256(p.read_bytes()).hexdigest()
            for p in sorted(root.rglob("*")) if p.is_file() and p != manifest}


def verify():
    info = json.loads(manifest.read_text())
    if info["source"] != command("git", "rev-parse", "HEAD") or info["sha256"] != inventory():
        sys.exit("Source or artifact mismatch")
    with zipfile.ZipFile(root / archive) as z:
        if z.namelist() != [game] or z.read(game) != (root / game).read_bytes():
            sys.exit("Unexpected ZIP contents")
    print("Verified", info["source"], info["sha256"][archive])


if __name__ == "__main__":
    if sys.argv[1:] == ["--verify"]:
        verify()
    elif not sys.argv[1:]:
        if command("git", "status", "--porcelain"):
            sys.exit("Use a clean checkout for release candidates")
        subprocess.run(["npm", "run", "offline"], check=True)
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
    else:
        sys.exit("Usage: python3 scripts/release.py [--verify]")
