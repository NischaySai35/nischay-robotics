"""Small WebP copies of the product pictures, for cards and tiles.

    python scripts/thumbs.py

Run it after adding or replacing a picture in public/products/. Each copy has
a piece of the original's hash in its name, so a replaced picture gets a new
address and browsers never show the old one. The build stops if a copy is
missing or out of date. Needs Pillow.
"""

import hashlib
import json
import pathlib
import subprocess
from concurrent.futures import ThreadPoolExecutor

from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
OUT = PUBLIC / "thumbs"
SIZE = (800, 800)

# Only pictures that are in git: files left out on purpose stay out.
tracked = subprocess.run(
    ["git", "ls-files", "--cached", "public/products", "public/visuals"],
    cwd=ROOT, capture_output=True, text=True, check=True,
).stdout.split("\n")


def copy(name):
    """(address, hash, original size, small copy), or None when there is nothing to gain."""
    src = ROOT / name
    if src.suffix.lower() not in (".jpg", ".jpeg", ".png") or not src.exists():
        return None
    data = src.read_bytes()
    tag = hashlib.sha256(data).hexdigest()[:8]
    url = "/" + src.relative_to(PUBLIC).as_posix()
    dst = OUT / src.relative_to(PUBLIC).with_suffix("").with_name(f"{src.stem}.{tag}.webp")
    if not dst.exists():
        dst.parent.mkdir(parents=True, exist_ok=True)
        im = ImageOps.exif_transpose(Image.open(src))
        im.thumbnail(SIZE, Image.LANCZOS)
        im.save(dst, "WEBP", quality=78, method=5)
    if dst.stat().st_size >= len(data):
        dst.unlink()
        return None
    return url, tag, len(data), dst


with ThreadPoolExecutor(4) as pool:
    done = [r for r in pool.map(copy, sorted(filter(None, tracked))) if r]
made = {url: tag for url, tag, _, _ in done}
keep = {dst for *_, dst in done}
before = sum(size for _, _, size, _ in done)
after = sum(dst.stat().st_size for dst in keep)

for old in OUT.rglob("*.webp"):
    if old not in keep:
        old.unlink()

(ROOT / "src/content/thumbs.json").write_text(json.dumps(made, indent=2) + "\n", encoding="utf8", newline="\n")
print(f"{len(made)} small copies: {before // 1024} KB -> {after // 1024} KB")
