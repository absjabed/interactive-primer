"""Rebuild the examples on the GitHub Pages site that ship with the skill.

    python tools/build_examples.py                      pack them into docs/examples/
    python tools/build_examples.py --assemble <folder>  also leave the fridge example there as a runnable project

Packs each starter into one HTML file in docs/examples/. The worked example
(skills/interactive-primer/assets/example-fridge) holds only its own files, so
it is laid over a copy of the 2D starter first: it always runs on the current
engine. The other examples in docs/examples/ were built by Claude with the
skill and are kept as they were made (Blood's Journey was rebuilt once, on the
1.6.0 engine, so that its labels fit smaller windows).

Refresh docs/previews/<name>.jpg by hand (a 1440 x 900 screenshot) if an
example's look changes.
"""

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "skills" / "interactive-primer" / "assets"
BUNDLE = ROOT / "skills" / "interactive-primer" / "scripts" / "bundle.py"
OUT = ROOT / "docs" / "examples"

STARTERS = [
    ("starter-2d", "index.html", "primer-lab.html"),
    ("starter-2d", "deck.html", "surviving-the-spike.html"),
    ("starter-3d", "index.html", "lever-bench.html"),
]
OVERLAYS = [  # (base starter, example folder, packed name)
    ("starter-2d", "example-fridge", "keeping-food-cold.html"),
]


def pack(folder: Path, entry: str, name: str) -> None:
    subprocess.run([sys.executable, str(BUNDLE), str(folder), "--entry", entry, "--out", str(OUT / name)], check=True)


def assemble(base: str, example: str, dest: Path) -> None:
    """The starter with the example's files laid over it: the same thing a builder does by hand."""
    shutil.copytree(ASSETS / base, dest, dirs_exist_ok=True)
    shutil.copytree(ASSETS / example, dest, dirs_exist_ok=True)


parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
parser.add_argument("--assemble", metavar="FOLDER", help="also write the fridge example as a runnable project into FOLDER")
args = parser.parse_args()

for folder, entry, name in STARTERS:
    pack(ASSETS / folder, entry, name)

for base, example, name in OVERLAYS:
    with tempfile.TemporaryDirectory() as tmp:
        assemble(base, example, Path(tmp))
        pack(Path(tmp), "index.html", name)
    if args.assemble:
        assemble(base, example, Path(args.assemble))
        print(f"runnable project: {args.assemble}")
