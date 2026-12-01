#!/usr/bin/env python3
"""Import a new version of the "Personal Computing in the Agent Era" essay.

Usage: python3 scripts/import-agent-era.py "<path to the exported .html>"

Copies the self-contained page to public/agent-era/index.html and applies the
adjustments the app relies on, so the page can be re-imported after each edit:

  * every SVG chart is wrapped so it keeps a readable minimum width on phones
    and scrolls sideways inside its card; the symmetric relationship graph
    opens centred on "Me";
  * matrix labels are bumped to 10px and the dock respects safe-area insets;
  * with ?embed=1 the page's own EN/中文 buttons are hidden (the app header
    drives them instead, see src/components/AgentEraFAB.tsx).

The page's own script, language detection and navigation dock stay untouched.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEST = ROOT / "public" / "agent-era" / "index.html"

MOBILE_CSS = """
/* --- mobile and embed adjustments (added by scripts/import-agent-era.py) --- */
.graphwrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
@media(max-width:620px){
  .graphwrap .graph{min-width:540px}
  .matrix .mhead,.matrix .mrow{font-size:10px}
  .matrix{grid-template-columns:minmax(52px,.9fr) repeat(6,1fr)}
  .dock{right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom))}
}
html.embed .dock-lang,html.embed .dock-lang+.dock-sep,html.embed .dock-sep:has(+.dock-lang){display:none}
html.embed main{padding-bottom:calc(72px + env(safe-area-inset-bottom))}
"""

EMBED_JS = """
  if(/[?&]embed=1/.test(location.search))document.documentElement.classList.add('embed');
  function centreGraphs(){var w=document.querySelectorAll('.graphwrap.center');for(var i=0;i<w.length;i++)w[i].scrollLeft=(w[i].scrollWidth-w[i].clientWidth)/2;}
  window.addEventListener('load',centreGraphs);
  window.addEventListener('hashchange',function(){setTimeout(centreGraphs,0);});"""

CENTRED_CHARTS = ("A person connected", "一个人与")


def main(src: str) -> None:
    t = pathlib.Path(src).read_text(encoding="utf-8")

    def wrap(m: re.Match) -> str:
        svg = m.group(0)
        label = re.search(r'aria-label="([^"]*)"', svg)
        centre = label and label.group(1).startswith(CENTRED_CHARTS)
        return f'<div class="graphwrap{" center" if centre else ""}">{svg}</div>'

    t, n = re.subn(r'<svg[^>]*class="graph"[^>]*>.*?</svg>', wrap, t, flags=re.S)
    if n == 0:
        sys.exit("no SVG charts found; is this the right file?")
    centred = t.count('class="graphwrap center"')

    if "</style>" not in t:
        sys.exit("no <style> block found")
    t = t.replace("</style>", MOBILE_CSS + "</style>", 1)

    anchor = "<script>\n(function(){"
    if anchor not in t:
        sys.exit("page script anchor not found; the page's script changed shape")
    t = t.replace(anchor, anchor + EMBED_JS, 1)

    for needle in ('.dock-lang button', 'data-l="en"', 'data-l="zh"'):
        if needle not in t:
            sys.exit(f"expected {needle!r} in the page; the language switch changed, update AgentEraFAB.tsx too")

    DEST.parent.mkdir(parents=True, exist_ok=True)
    DEST.write_text(t, encoding="utf-8")
    title = re.search(r"<title>([^<]*)</title>", t)
    print(f"wrote {DEST.relative_to(ROOT)}: {title.group(1) if title else '?'}; {n} charts wrapped, {centred} centred")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
