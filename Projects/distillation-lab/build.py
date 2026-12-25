"""Build the self-contained offline Distillation Lab page.

Everything (CSS, JS, icon) is embedded so that index.html can be copied to a
USB stick, opened from file:// and still run without a network connection.
Only Python's standard library is used.
"""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts'))
from shared_experience import embed_experience

ROOT = Path(__file__).resolve().parent

SCRIPTS = [
    "../desalination-lab/vendor/three.min.js",
    "../../assets/model-geometry.js",
    "../../assets/model-view.js",
    "src/thermo.js",
    "src/aspen.js",
    "src/ui.js",
    "src/plots.js",
    "src/column.js",
    "src/internals-3d.js",
    "src/registry.js",
    "src/modules/a-vle.js",
    "src/modules/b-flash.js",
    "src/modules/c-mccabe.js",
    "src/modules/d-shortcut.js",
    "src/modules/e-batch.js",
    "src/modules/f-azeotrope.js",
    "src/modules/g-vacuum-steam.js",
    "src/modules/h-internals.js",
    "src/modules/i-crude.js",
    "src/modules/j-compare.js",
    "src/app.js",
]

TOKENS = ("<!-- SITE_ICON -->", "/* LAB_STYLES */", "<!-- LAB_SCRIPTS -->")


def read(path: Path) -> str:
    if not path.exists():
        raise SystemExit(f"missing source file: {path.relative_to(ROOT)}")
    return path.read_text(encoding="utf-8")


def main() -> None:
    html = read(ROOT / "src/page.html")
    html = html.replace("/* LAB_STYLES */", read(ROOT / "src/lab.css"))
    html = embed_experience(html, "distillation-lab")

    scripts = []
    for name in SCRIPTS:
        code = read(ROOT / name).replace("</script", "<\\/script")
        scripts.append("<script>\n" + code + "\n</script>")
    html = html.replace("<!-- LAB_SCRIPTS -->", "\n".join(scripts))

    leftover = [t for t in TOKENS if t in html]
    if leftover:
        raise SystemExit("unreplaced build tokens: " + ", ".join(leftover))
    for bad in ("<script src=", "<link rel=\"stylesheet\"", "@import url(", "srcset="):
        if bad in html:
            raise SystemExit(f"remote subresource detected: {bad}")

    out = ROOT / "index.html"
    with out.open("w", encoding="utf-8", newline="\n") as fh:
        fh.write(html)
    print(f"Built {out.name} ({len(html.encode('utf-8')):,} bytes), all resources embedded.")


if __name__ == "__main__":
    main()
