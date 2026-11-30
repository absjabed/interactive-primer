"""Rebuild the starter examples on the GitHub Pages site from the skill's starters.

    python tools/build_examples.py

Packs each starter into one HTML file in docs/examples/. The other examples
there were built by Claude with the skill and are kept as they were made.
Refresh docs/previews/<name>.jpg by hand (a 1440 x 900 screenshot) if a
starter's look changes.
"""

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STARTERS = ROOT / "skills" / "interactive-primer" / "assets"
BUNDLE = ROOT / "skills" / "interactive-primer" / "scripts" / "bundle.py"
OUT = ROOT / "docs" / "examples"

JOBS = [
    ("starter-2d", "index.html", "primer-lab.html"),
    ("starter-2d", "deck.html", "surviving-the-spike.html"),
    ("starter-3d", "index.html", "lever-bench.html"),
]

for folder, entry, name in JOBS:
    subprocess.run([sys.executable, str(BUNDLE), str(STARTERS / folder), "--entry", entry, "--out", str(OUT / name)], check=True)
