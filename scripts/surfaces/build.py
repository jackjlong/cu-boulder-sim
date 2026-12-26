"""Make every surface texture. Takes about ten seconds. The same seed always gives the same pictures."""
import os
import subprocess
import sys

here = os.path.dirname(os.path.abspath(__file__))
jobs = [["stone.py"], ["roof.py"], ["leaves.py"], ["bark.py"]] + [["ground.py", n] for n in ("grain", "walk", "asphalt", "boards", "lawn", "chips")]
running = [subprocess.Popen([sys.executable, *job], cwd=here) for job in jobs]
sys.exit(max(p.wait() for p in running))
