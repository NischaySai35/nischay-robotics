"""WebP copies of the pictures in three sizes, so every screen loads only what it can show.

    s  240 px   the little squares under a gallery
    m  800 px   cards and tiles
    x  1200 px  the big picture of a gallery on a phone
    l  1600 px  the big picture of a gallery or a guide on a computer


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
# Longest side in px, and WebP quality. "m" keeps its old file name, so addresses already in use stay.
SIZES = {"s": (240, 74), "m": (800, 78), "x": (1200, 82), "l": (1600, 84)}

# Only pictures that are in git: files left out on purpose stay out.
tracked = subprocess.run(
    ["git", "ls-files", "--cached", "public/products", "public/visuals"],
    cwd=ROOT, capture_output=True, text=True, check=True,
).stdout.split("\n")


def copy(name):
    """(address, facts for thumbs.json, original size, copies), or None when there is nothing to gain."""
    src = ROOT / name
    if src.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp") or not src.exists():
        return None
    data = src.read_bytes()
    tag = hashlib.sha256(data).hexdigest()[:8]
    url = "/" + src.relative_to(PUBLIC).as_posix()
    facts, copies, opened = {"t": tag}, [], None
    smallest = len(data)
    # Biggest first: a smaller copy is kept only when it is lighter than every bigger one.
    for size in ("l", "x", "m", "s"):
        px, quality = SIZES[size]
        end = f"{tag}.webp" if size == "m" else f"{tag}.{size}.webp"
        dst = OUT / src.relative_to(PUBLIC).with_suffix("").with_name(f"{src.stem}.{end}")
        if not dst.exists():
            dst.parent.mkdir(parents=True, exist_ok=True)
            opened = opened or ImageOps.exif_transpose(Image.open(src))
            im = opened.copy()
            im.thumbnail((px, px), Image.LANCZOS)
            im.save(dst, "WEBP", quality=quality, method=5)
        if dst.stat().st_size >= smallest:
            dst.unlink()
            continue
        smallest = dst.stat().st_size
        with Image.open(dst) as made_copy:
            facts[size] = made_copy.width
        copies.append(dst)
    # A picture that is no wider than 800 px needs no second copy of the same width.
    for big, small in (("l", "x"), ("x", "m"), ("l", "m"), ("m", "s")):
        if big in facts and facts.get(small) == facts[big]:
            gone = next(d for d in copies if d.name.endswith(f"{tag}.webp" if big == "m" else f"{tag}.{big}.webp"))
            gone.unlink()
            copies.remove(gone)
            del facts[big]
    if not copies:
        return None
    return url, facts, len(data), copies


with ThreadPoolExecutor(4) as pool:
    done = [r for r in pool.map(copy, sorted(filter(None, tracked))) if r]
made = {url: facts for url, facts, _, _ in done}
keep = {dst for *_, copies in done for dst in copies}
before = sum(size for _, _, size, _ in done)
after = sum(dst.stat().st_size for *_, copies in done for dst in copies[:1])

for old in OUT.rglob("*.webp"):
    if old not in keep:
        old.unlink()

(ROOT / "src/content/thumbs.json").write_text(json.dumps(made, indent=2) + "\n", encoding="utf8", newline="\n")
print(f"{len(made)} pictures, {len(keep)} copies. Biggest copies together: {before // 1024} KB -> {after // 1024} KB")
