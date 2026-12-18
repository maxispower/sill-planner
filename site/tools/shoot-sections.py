"""Scroll screenshots of the site for review: python -I tools/shoot-sections.py OUTDIR"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    for name, w, h in [("d", 1440, 900), ("m", 390, 844)]:
        c = b.new_context(viewport={"width": w, "height": h}, is_mobile=name == "m", has_touch=name == "m")
        t = c.new_page(); errs = []
        t.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        t.goto("http://127.0.0.1:3300/"); t.wait_for_timeout(1500)
        t.locator(".toggle button").nth(0).click(); t.wait_for_timeout(330); t.screenshot(path=str(out / f"{name}-0-mid.png"))
        t.wait_for_timeout(1200); t.screenshot(path=str(out / f"{name}-1-morning.png"))
        t.locator(".toggle button").nth(1).click(); t.wait_for_timeout(1500); t.screenshot(path=str(out / f"{name}-2-golden.png"))
        t.locator(".toggle button").nth(2).click(); t.wait_for_timeout(1500); t.screenshot(path=str(out / f"{name}-2b-night.png"))
        t.locator(".toggle button").nth(0).click(); t.wait_for_timeout(1500)
        def at(sel, frac=0.0, tag=""):
            t.evaluate(f"""()=>{{const e=document.querySelector('{sel}');const r=e.getBoundingClientRect();scrollTo(0,scrollY+r.top+{frac}*(r.height-innerHeight))}}""")
            t.wait_for_timeout(1400); t.screenshot(path=str(out / f"{name}-{tag}.png"))
        at(".band", 0, "2c-band")
        at("#quick", 0, "3-quick"); t.wait_for_timeout(5200); t.screenshot(path=str(out / f"{name}-3b-quick.png"))
        at("#grow", 0.05, "4-grow-a"); at("#grow", 0.45, "5-grow-b"); at("#grow", 0.95, "6-grow-c")
        at("#inside", 0, "7-inside")
        at("#why", 0, "8-why"); at("#why", 1, "8b-why")
        at("#themes", 0.5, "9-themes")
        t.locator("#swatches button").nth(3).click(); t.wait_for_timeout(1000); t.screenshot(path=str(out / f"{name}-10-dusk.png"))
        at("#price", 0, "11-price"); at(".faq", 0, "12-faq"); at("#join", 0, "13-final")
        print(name, "errors:", errs)
        c.close()
    b.close()
