"""Keep the skill's reference files in step with the guides.

    python tools/sync_skill.py              copy guides into the skill's references/
    python tools/sync_skill.py --check      only report what is out of date (exit 1 if anything is)
    python tools/sync_skill.py --install    also copy the skill to ~/.claude/skills/interactive-primer/

guides/*.md are the source. Each is copied into skills/interactive-primer/references/
under its short name, with cross-references rewritten to the short names.

--install is for people who installed the skill by hand. If you installed the
plugin, do not use it: the skill would then be loaded twice.
"""

import argparse
import filecmp
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GUIDES = ROOT / "guides"
SKILL = ROOT / "skills" / "interactive-primer"
INSTALLED = Path.home() / ".claude" / "skills" / "interactive-primer"

NAMES = {
    "01-pattern-and-lineage.md": "pattern.md",
    "02-design-approach.md": "design-approach.md",
    "03-ui-ux-guide.md": "ui-ux.md",
    "04-motion-guide.md": "motion.md",
    "05-content-brief.md": "content-brief.md",
    "06-example-prompts.md": "example-prompts.md",
}
PHRASES = {  # prose that names a guide instead of its file
    "UI/UX guide §": "`ui-ux.md` §",
    "motion guide §": "`motion.md` §",
}
IGNORE = ["__pycache__", ".DS_Store", "dist"]


def reference_text(guide: Path) -> str:
    text = guide.read_text(encoding="utf-8")
    for long, short in NAMES.items():
        text = text.replace(f"`{long}`", f"`{short}`")
    for long, short in PHRASES.items():
        text = text.replace(long, short)
    return text


def tree_differs(a: Path, b: Path) -> list:
    if not b.exists():
        return ["(not installed)"]
    out = []

    def walk(c, prefix=""):
        out.extend(prefix + n for n in c.left_only + c.right_only + c.diff_files + c.funny_files)
        for n in c.same_files:
            if not filecmp.cmp(Path(c.left) / n, Path(c.right) / n, shallow=False):
                out.append(prefix + n)
        for name, sub in c.subdirs.items():
            walk(sub, f"{prefix}{name}/")

    walk(filecmp.dircmp(a, b, ignore=IGNORE))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="report only; change nothing")
    ap.add_argument("--install", action="store_true", help="also install the skill by hand into ~/.claude/skills")
    args = ap.parse_args()

    stale = []
    for long, short in NAMES.items():
        dst = SKILL / "references" / short
        want = reference_text(GUIDES / long)
        if not dst.exists() or dst.read_text(encoding="utf-8") != want:
            stale.append(short)
            if not args.check:
                dst.write_text(want, encoding="utf-8", newline="\n")
    print(("out of date: " if args.check else "updated: ") + (", ".join(stale) or "none") + "  (references)")

    if args.install:
        diff = tree_differs(SKILL, INSTALLED)
        if args.check:
            print("installed copy differs: " + (", ".join(diff) or "no"))
        elif diff:
            if INSTALLED.exists():
                shutil.rmtree(INSTALLED)
            shutil.copytree(SKILL, INSTALLED, ignore=shutil.ignore_patterns(*IGNORE))
            print(f"installed: {INSTALLED}  ({len(diff)} file(s) changed)")
        else:
            print(f"installed copy already current: {INSTALLED}")
        stale += diff
    if args.check and stale:
        sys.exit(1)


if __name__ == "__main__":
    main()
