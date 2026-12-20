# Regenerate public/icons from the artwork:  python scripts/make-icons.py assets/icon-source.png public/icons
import os, sys
from PIL import Image, ImageDraw, ImageFilter

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert("RGB")

# "any" icon: the rounded square itself, white margin made transparent.
box = (48, 48, 1205, 1205)
art = im.crop(box)
n = art.size[0]
mask = Image.new("L", (n * 4, n * 4), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, n * 4 - 1, n * 4 - 1], radius=365 * 4, fill=255)
mask = mask.resize((n, n), Image.LANCZOS)
rounded = art.convert("RGBA")
rounded.putalpha(mask)
for px, name in [(192, "icon-192.png"), (512, "icon-512.png"), (64, "favicon-64.png")]:
    rounded.resize((px, px), Image.LANCZOS).save(os.path.join(out, name), optimize=True)

# Full-bleed icon for maskable / Apple: artwork feathered onto a gradient of its own edge colours.
inner = im.crop((60, 60, 1194, 1194))
m = inner.size[0]
feather = Image.new("L", inner.size, 0)
ImageDraw.Draw(feather).rounded_rectangle([20, 20, m - 20, m - 20], radius=200, fill=255)
feather = feather.filter(ImageFilter.GaussianBlur(28))
C = 1296
corners = Image.new("RGB", (2, 2))
corners.putdata([im.getpixel((200, 200)), im.getpixel((1050, 200)), im.getpixel((200, 1050)), im.getpixel((1050, 1050))])
bg = corners.resize((C, C), Image.BILINEAR).filter(ImageFilter.GaussianBlur(40))
scale = int(C * 0.78)
off = (C - scale) // 2
bg.paste(inner.resize((scale, scale), Image.LANCZOS), (off, off), feather.resize((scale, scale), Image.LANCZOS))
bg.resize((512, 512), Image.LANCZOS).save(os.path.join(out, "maskable-512.png"), optimize=True)
bg.resize((180, 180), Image.LANCZOS).save(os.path.join(out, "apple-touch-icon.png"), optimize=True)
