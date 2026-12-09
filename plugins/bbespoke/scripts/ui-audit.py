#!/usr/bin/env python3
"""Audit a scrambled page snapshot against BBespoke's design rules.

Usage: ui-audit.py <snapshot.html> <meta.json> <dist/app.css> [--chrome PATH]

Renders the snapshot in headless Chromium at the page's own size with the
current build's CSS swapped in for the plugin's (so a fresh build is checked
without a reload), runs scripts/ui-audit.js, and prints the findings: text
sizes off the scale, monospace in sans rows, corners over 4px, cut text, and
bb icons not drawn as Lucide.
"""
import ast
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).parent
CHROME = Path.home() / "Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell"


def mapped_icons() -> list[str]:
    source = (HERE / "gen-lucide-css.py").read_text()
    start = source.index("MAP = {")
    end = source.index("}\n", start) + 1
    return sorted(ast.literal_eval(source[start + len("MAP = "):end]))


def page_with_audit(snapshot: str, plugin_css: str) -> str:
    audit = (HERE / "ui-audit.js").read_text()
    icons = json.dumps(mapped_icons())
    extra = f"<style data-bbespoke-current-build>{plugin_css}</style>"
    script = f"<script>window.__AADE_MAPPED_ICONS__={icons};</script><script>{audit}</script>"
    page = snapshot.replace("</head>", extra + "</head>", 1)
    return page.replace("</body>", script + "</body>", 1)


def render(page: str, meta: dict, chrome: Path) -> str:
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as f:
        f.write(page)
        path = f.name
    args = [str(chrome), "--headless", "--disable-gpu", "--force-device-scale-factor=1",
            f"--window-size={int(meta['width'])},{int(meta['height'])}",
            "--virtual-time-budget=4000", "--dump-dom", f"file://{path}"]
    return subprocess.run(args, capture_output=True, text=True, timeout=120).stdout


def result_json(dom: str) -> dict:
    match = re.search(r'<pre id="bbespoke-audit-result">(.*?)</pre>', dom, re.S)
    if not match:
        raise SystemExit("audit produced no result")
    text = match.group(1).replace("&quot;", '"').replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&")
    return json.loads(text)


def main(argv: list[str]) -> None:
    snapshot, meta, css = (Path(a) for a in argv[1:4])
    chrome = Path(argv[argv.index("--chrome") + 1]) if "--chrome" in argv else CHROME
    page = page_with_audit(snapshot.read_text(), css.read_text())
    result = result_json(render(page, json.loads(meta.read_text()), chrome))
    print(json.dumps(result, indent=1))


if __name__ == "__main__":
    main(sys.argv)
