"""Build 16: regenerate every BirdsVee icon from site/icons/icon-192-g.png (the only BirdsVee source: 192px).
Run from the repo root: python3 -I tools/make-icons.py"""
import base64, shutil
import numpy as np
from PIL import Image
from scipy import ndimage

D = "site/icons/"
src = Image.open(D + "icon-192-g.png").convert("RGBA")

# "any" 512: Lanczos upscale (Pillow resizes RGBA premultiplied), rounded corners stay transparent
any512 = src.resize((512, 512), Image.LANCZOS)
any512.save(D + "icon-512-bv.png", optimize=True)
any512.save(D + "icon-512-g.png", optimize=True)  # old name: stale references show the new logo

def filled(img):
    """Opaque square: replace the transparent rounded corners with the nearest opaque pixel colour."""
    a = np.array(img); hole = a[..., 3] < 250
    idx = ndimage.distance_transform_edt(hole, return_distances=False, return_indices=True)
    a = a[idx[0], idx[1]]; a[..., 3] = 255
    return Image.fromarray(a, "RGBA").convert("RGB")

full = filled(any512)  # 512, opaque, full-bleed
# maskable 512: drop the anti-aliased rounded-corner fringe (inset), shrink the artwork to 84% about the centre, and
# extend the background with a blurred mirror of itself, so the plane sits inside the 80% safe circle
from PIL import ImageFilter
S = 0.84; n = round(512 * S); pad = (512 - n) // 2; INSET = 14
core = full.crop((INSET, INSET, 512 - INSET, 512 - INSET)).resize((n, n), Image.LANCZOS)
c = np.array(core)
P = ((pad, 512 - n - pad), (pad, 512 - n - pad), (0, 0))
ring = np.pad(c, P, mode="symmetric")
blur = np.array(Image.fromarray(ring).filter(ImageFilter.GaussianBlur(14))).astype(float)
m = np.zeros((512, 512)); m[pad:pad + n, pad:pad + n] = 1  # feathered seam between the artwork and the blurred ring
m = np.array(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(4))) / 255.0
big = (blur * (1 - m[..., None]) + ring * m[..., None]).astype("uint8")
Image.fromarray(big).convert("RGBA").save(D + "icon-maskable-512-bv.png", optimize=True)

shutil.copyfile(D + "icon-192-g.png", D + "icon-192-bv.png")
shutil.copyfile(D + "favicon-32-g.png", D + "favicon-32-bv.png")
shutil.copyfile(D + "favicon-16-g.png", D + "favicon-16-bv.png")
full.resize((180, 180), Image.LANCZOS).convert("RGBA").save(D + "apple-touch-icon-bv.png", optimize=True)  # opaque: iOS rounds it itself

b64 = base64.b64encode(open(D + "icon-192-g.png", "rb").read()).decode()
svg = ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" width="512" height="512">'
       '<image width="512" height="512" xlink:href="data:image/png;base64,%s"/></svg>\n' % b64)
for f in ("birdsvee.svg", "fikro-g.svg"):
    open(D + f, "w").write(svg)
