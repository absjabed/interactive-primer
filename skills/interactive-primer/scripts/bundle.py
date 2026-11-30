"""Pack a site made of ES modules and CSS files into ONE self-contained HTML file.

    python bundle.py <site-folder> [--entry index.html] [--out dist/index.html]

The single file opens by double-click (no server), can be e-mailed, and can be
published as a Claude artifact. Local stylesheets and scripts are inlined;
anything loaded from another host (web fonts, a CDN copy of three.js) is left
as a link and listed at the end so you know what still needs a network.

What it understands, which is everything the starters use:
  import { a, b as c } from './x.js'      import d from './x.js'
  import * as ns from './x.js'            import './x.js'
  import('./x.js')  (a literal relative path)
  export function / const / let / class   export default <expression>
  export { a, b as c }
Bare imports such as `import * as THREE from 'three'` are kept as real imports
at the top of the script, so the page's import map still resolves them.

Not supported: `export ... from`, `import.meta`, computed import() paths, and
circular imports. The script stops with a message if it meets one.
"""

import argparse
import posixpath
import re
import sys
from pathlib import Path

STATIC_IMPORT = re.compile(r"""^[ \t]*import\s+(?:([^;'"]+?)\s+from\s+)?(['"])([^'"]+)\2[ \t]*;?[ \t]*(?://[^\n]*)?$""", re.M)
DYNAMIC_IMPORT = re.compile(r"""\bimport\(\s*(['"])(\.{1,2}/[^'"]+)\1\s*\)""")
EXPORT_DECL = re.compile(r"^([ \t]*)export\s+((?:async\s+)?function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)", re.M)
EXPORT_DEFAULT = re.compile(r"^([ \t]*)export\s+default\s+", re.M)
EXPORT_LIST = re.compile(r"^[ \t]*export\s*\{([^}]*)\}\s*;?[ \t]*$", re.M)
LINK_CSS = re.compile(r"""<link\b[^>]*\brel=["']stylesheet["'][^>]*>""", re.I)
SCRIPT_SRC = re.compile(r"""<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>\s*</script>""", re.I)
HREF = re.compile(r"""\bhref=["']([^"']+)["']""", re.I)


def fail(message):
    sys.exit("bundle.py: " + message)


def is_local(url):
    return not re.match(r"^([a-z][a-z0-9+.-]*:|//)", url, re.I)


def resolve(importer, spec):
    return posixpath.normpath(posixpath.join(posixpath.dirname(importer), spec))


def binding(clause, ref):
    """Turn an import clause into a declaration that reads from the registry."""
    clause = " ".join(clause.split())
    out = []
    m = re.match(r"^([A-Za-z_$][\w$]*)\s*(?:,\s*(.*))?$", clause)
    if m and not clause.startswith(("{", "*")):
        out.append("const %s = %s.default;" % (m.group(1), ref))
        clause = m.group(2) or ""
    if clause.startswith("*"):
        out.append("const %s = %s;" % (re.sub(r"^\*\s*as\s+", "", clause), ref))
    elif clause.startswith("{"):
        names = [n.strip() for n in clause.strip("{} ").split(",") if n.strip()]
        out.append("const { %s } = %s;" % (", ".join(re.sub(r"\s+as\s+", ": ", n) for n in names), ref))
    elif clause:
        fail("cannot read import clause: " + clause)
    return " ".join(out)


class Bundle:
    def __init__(self, root):
        self.root = root
        self.modules = {}   # path -> transformed body
        self.order = []
        self.visiting = set()
        self.bare = []      # hoisted imports from other hosts or the import map

    def add(self, path):
        if path in self.modules:
            return
        if path in self.visiting:
            fail("circular import through " + path)
        file = self.root / path
        if not file.is_file():
            fail("cannot find module " + path)
        self.visiting.add(path)
        src = file.read_text(encoding="utf-8")
        if "import.meta" in src:
            fail(path + " uses import.meta, which cannot be bundled")
        if re.search(r"^[ \t]*export\s+(\*|\{[^}]*\})\s+from\b", src, re.M):
            fail(path + " re-exports from another module; import and export it in two statements instead")

        def static(m):
            clause, spec = m.group(1), m.group(3)
            if not spec.startswith("."):
                line = " ".join(m.group(0).split()).rstrip(";") + ";"
                if line not in self.bare:
                    self.bare.append(line)
                return ""
            dep = resolve(path, spec)
            self.add(dep)
            return binding(clause, '__m["%s"]' % dep) if clause else ""

        def dynamic(m):
            dep = resolve(path, m.group(2))
            self.add(dep)
            return 'Promise.resolve(__m["%s"])' % dep

        body = STATIC_IMPORT.sub(static, src)
        body = DYNAMIC_IMPORT.sub(dynamic, body)
        if re.search(r"\bimport\(", body):
            fail(path + " has an import() whose path is not a plain relative string")

        exports = []
        body = EXPORT_DECL.sub(lambda m: (exports.append(m.group(3)), "%s%s %s" % (m.group(1), m.group(2), m.group(3)))[1], body)

        def listed(m):
            for item in m.group(1).split(","):
                names = item.split()
                if len(names) == 1:
                    exports.append(names[0])                       # export { a }
                elif len(names) == 3 and names[1] == "as":
                    exports.append("%s: %s" % (names[2], names[0]))  # export { a as b }
                elif names:
                    fail(path + " has an export list this script cannot read: " + item.strip())
            return ""

        body = EXPORT_LIST.sub(listed, body)
        if EXPORT_DEFAULT.search(body):
            body = EXPORT_DEFAULT.sub(lambda m: m.group(1) + "const __default = ", body, count=1)
            exports.append("default: __default")
        if re.search(r"^[ \t]*export\b", body, re.M):
            fail(path + " has an export form this script does not understand")

        self.modules[path] = '__m["%s"] = (() => {\n%s\nreturn { %s };\n})();' % (path, body.strip(), ", ".join(exports))
        self.order.append(path)
        self.visiting.discard(path)

    def script(self, entry):
        self.add(entry)
        parts = self.bare + ["const __m = {};"] + [self.modules[p] for p in self.order]
        return "\n".join(parts).replace("</script", "<\\/script")


def main():
    ap = argparse.ArgumentParser(description="Pack a starter into one HTML file.")
    ap.add_argument("folder")
    ap.add_argument("--entry", default="index.html")
    ap.add_argument("--out", default=None)
    args = ap.parse_args()

    root = Path(args.folder).resolve()
    entry = root / args.entry
    if not entry.is_file():
        fail("cannot find " + str(entry))
    html = entry.read_text(encoding="utf-8")
    out = Path(args.out).resolve() if args.out else root / "dist" / args.entry
    base = posixpath.dirname(args.entry.replace("\\", "/"))

    def css(m):
        href = HREF.search(m.group(0))
        if not href or not is_local(href.group(1)):
            return m.group(0)
        path = posixpath.normpath(posixpath.join(base, href.group(1)))
        text = (root / path).read_text(encoding="utf-8")
        if re.search(r"url\(\s*['\"]?(?!data:|#|https?:)", text):
            print("  note: %s refers to a local file with url(); that file is NOT inlined" % path)
        return "<style>\n%s\n</style>" % text.strip().replace("</style", "<\\/style")

    html = LINK_CSS.sub(css, html)

    def js(m):
        before, src, after = m.group(1), m.group(2), m.group(3)
        if not is_local(src):
            return m.group(0)
        attrs = (before + after).strip()
        path = posixpath.normpath(posixpath.join(base, src))
        if "module" not in attrs:
            text = (root / path).read_text(encoding="utf-8").replace("</script", "<\\/script")
            return "<script%s>\n%s\n</script>" % ((" " + attrs) if attrs else "", text)
        return '<script type="module">\n%s\n</script>' % Bundle(root).script(path)

    html = SCRIPT_SRC.sub(js, html)

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8", newline="\n")
    remote = sorted(set(re.findall(r"""(?:href|src)=["'](https?://[^"'/]+)""", html)) | set(re.findall(r""":\s*["'](https?://[^"'/]+)""", html)))
    print("wrote %s  (%.0f kB)" % (out, out.stat().st_size / 1024))
    print("still loaded from the network: " + (", ".join(remote) if remote else "nothing"))


if __name__ == "__main__":
    main()
