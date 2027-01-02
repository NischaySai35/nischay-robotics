"""Draws the plug and wire pictures: public/products/wires/*.webp.
Needs the dev server:  npx vite --port 4725     then:  python scripts/plug_pictures/make.py
"""
import base64, io, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

out = Path(__file__).resolve().parents[2] / 'public/products/wires'
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    page = b.new_page()
    page.on('console', lambda m: m.type == 'error' and print('!', m.text))
    page.on('pageerror', lambda e: print('!!', e))
    page.goto('http://localhost:4725/scripts/plug_pictures/index.html')
    page.wait_for_function('window.shots', timeout=60000)
    for k in page.evaluate('window.shots'):
        if len(sys.argv) > 1 and not any(a in k for a in sys.argv[1:]):
            continue
        im = Image.open(io.BytesIO(base64.b64decode(page.evaluate('k => window.shoot(k)', k).split(',')[1])))
        im.save(out / f'{k}.webp', quality=86, method=6)
    b.close()
print(sum(f.stat().st_size for f in out.glob('*.webp')) // 1024, 'KB in', len(list(out.glob('*.webp'))), 'pictures')
