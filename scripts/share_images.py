"""The 1200×630 pictures WhatsApp, LinkedIn and others show for a link.

    python scripts/share_images.py

Names, contents and prices come from src/content/prices.ts, so run this again
after changing a kit or a price. The build stops if the pictures are older
than the prices. Needs Node, Google Chrome and Python's playwright.
"""

import base64
import html
import json
import pathlib
import subprocess

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public/share"

data = json.loads(subprocess.run(
    ["node", "--input-type=module", "-e", """
import * as p from './src/content/prices.ts'
console.log(JSON.stringify({ facts: p.shareFacts, kits: p.kitList.map((k) => ({
  id: k.id, name: k.name, size: k.size, line: k.line, price: p.rupees(k.price), separate: p.rupees(p.separatePrice(k)),
  saving: p.rupees(p.saving(k)), contents: p.kitContents(k), note: k.notIncluded ?? k.madeToOrder ?? '',
})) }))
"""], cwd=ROOT, capture_output=True, text=True, encoding="utf8", check=True).stdout)


def uri(path, kind):
    return f"data:{kind};base64,{base64.b64encode((ROOT / path).read_bytes()).decode()}"


fonts = "node_modules/@fontsource-variable"
CSS = f"""
@font-face {{ font-family: SG; src: url({uri(fonts + '/space-grotesk/files/space-grotesk-latin-wght-normal.woff2', 'font/woff2')}); font-weight: 300 700 }}
@font-face {{ font-family: IN; src: url({uri(fonts + '/inter/files/inter-latin-wght-normal.woff2', 'font/woff2')}); font-weight: 100 900 }}
* {{ box-sizing: border-box; margin: 0 }}
body {{ width: 1200px; height: 630px; display: flex; background: #faf9f6; color: #17151f; font: 26px/1.4 IN, 'Segoe UI', sans-serif; overflow: hidden }}
.t {{ flex: 1; padding: 54px 48px 46px 60px; display: flex; flex-direction: column }}
.b {{ display: flex; align-items: center; gap: 14px; font: 600 24px IN }}
.b img {{ width: 44px; height: 44px }}
h1 {{ font: 700 60px/1.05 SG; margin-top: 34px; letter-spacing: -.02em }}
.l {{ margin-top: 14px; color: #17151fb8 }}
.p {{ font: 700 76px/1 SG, 'Segoe UI'; margin-top: auto }}
.s {{ margin-top: 12px; font-weight: 600 }}
.u {{ margin-top: 20px; color: #8f5e00; font-weight: 600; font-size: 23px }}
.ph {{ width: 560px; height: 630px; object-fit: cover }}
.box {{ width: 470px; background: #ffc93c; padding: 54px 44px; display: flex; flex-direction: column; justify-content: center; font: 600 29px/1.3 IN }}
.box li {{ list-style: none; padding: 11px 0; border-bottom: 2px solid #17151f22 }}
.box ul {{ padding: 0 }}
.k {{ margin-top: auto; display: grid; gap: 9px }}
.k div {{ display: flex; justify-content: space-between; align-items: center; background: #fff; border-radius: 18px; padding: 9px 24px; font: 600 28px IN }}
.k b {{ font: 700 36px SG, 'Segoe UI' }}
.k .m {{ background: #ffc93c }}
"""
LOGO = f"<div class=b><img src='{uri('public/icon-192.png', 'image/png')}'>Nischay Robotics</div>"
V1 = "public/products/tetrobot-v1/"
e = html.escape


def photo(path, at="center"):
    return f"<img class=ph style='object-position:{at}' src='{uri(path, 'image/jpeg')}'>"


def kit_card(k, side):
    return (f"<div class=t>{LOGO}<h1>{e(k['name'])}</h1><div class=l>{e(k['line'])}</div><div class=p>{k['price']}</div>"
            f"<div class=s>{k['separate']} if bought separately.<br>You save {k['saving']}.</div><div class=u>nischayrobotics.in</div></div>{side}")


kits = {k["id"]: k for k in data["kits"]}


def box(k):
    """What is in the box, for kits without a photo that shows exactly their parts."""
    return "<div class=box><ul>" + "".join(f"<li>{e(c)}</li>" for c in k["contents"] + ["Manual"]) + "</ul></div>"


rows = "".join(f"<div class='{'m' if i == 'large' else ''}'><span>{kits[i]['size']}</span><b>{kits[i]['price']}</b></div>" for i in ("small", "large", "mega"))
pages = {
    "kits": f"<div class=t>{LOGO}<h1>Robot kits you join by hand</h1><div class=l>Rovers, arms and desk lamps.</div><div class=k>{rows}</div><div class=u>nischayrobotics.in</div></div>"
            + photo(V1 + "rover-gripper-camera.jpg"),
    "large": kit_card(kits["large"], photo(V1 + "rover-gripper-camera.jpg")),
    "mega": kit_card(kits["mega"], box(kits["mega"])),
    "small": kit_card(kits["small"], box(kits["small"])),
}

OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width": 1200, "height": 630})
    for name, body in pages.items():
        page.set_content(f"<!doctype html><meta charset=utf8><style>{CSS}</style>{body}")
        page.evaluate("document.fonts.ready")
        page.screenshot(path=OUT / f"{name}.jpg", type="jpeg", quality=84)
    browser.close()

(ROOT / "src/content/share.json").write_text(json.dumps(data["facts"], indent=2, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")
print("made", ", ".join(f"public/share/{n}.jpg" for n in pages))
