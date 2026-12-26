# -*- coding: utf-8 -*-
"""生成星环疾驰图标：PNG 多尺寸 + Windows ICO（纯 Pillow + numpy）。"""
from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src = Path(__file__).resolve().parent
root = src.parent
preview = root / "previews"
preview.mkdir(exist_ok=True)

W = 1024
Y, X = np.mgrid[0:W, 0:W].astype(np.float32)

# 深空渐变底
cx, cy = 512.0, 512.0
dx = (X - cx) / 720.0
dy = (Y - cy) / 720.0
t = np.clip(np.sqrt(dx * dx + dy * dy), 0.0, 1.0)[..., None]
c1 = np.array([8, 14, 46], dtype=np.float32)
c2 = np.array([38, 18, 88], dtype=np.float32)
bg_arr = (c1 * (1 - t) + c2 * t).astype(np.uint8)
alpha = np.full((W, W, 1), 255, dtype=np.uint8)
bg = Image.fromarray(np.concatenate([bg_arr, alpha], axis=2), "RGBA")

mask = Image.new("L", (W, W), 0)
ImageDraw.Draw(mask).rounded_rectangle([44, 44, W - 44, W - 44], radius=232, fill=255)
img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
img.paste(bg, (0, 0), mask)

# 小星星
rnd = random.Random(7)
stars = Image.new("RGBA", (W, W), (0, 0, 0, 0))
sd = ImageDraw.Draw(stars)
for _ in range(46):
    px, py = rnd.randint(90, W - 90), rnd.randint(90, W - 90)
    rr = rnd.choice([2, 2, 3, 4])
    col = rnd.choice([(160, 240, 255), (255, 182, 241), (220, 228, 255)])
    sd.ellipse([px - rr, py - rr, px + rr, py + rr], fill=col + (rnd.randint(80, 170),))
stars.putalpha(Image.composite(stars.getchannel("A"), Image.new("L", (W, W), 0), mask))
img = Image.alpha_composite(img, stars)

# 星环（青色 → 品红渐变，倾斜 -22°）
ring_mask = Image.new("L", (W, W), 0)
ImageDraw.Draw(ring_mask).ellipse([cx - 380, cy - 180, cx + 380, cy + 180], outline=255, width=66)
tone = np.clip((X - 130.0) / 760.0, 0.0, 1.0)[..., None]
ca = np.array([86, 240, 255], dtype=np.float32)
cb = np.array([255, 92, 210], dtype=np.float32)
ring_rgb = (ca * (1 - tone) + cb * tone).astype(np.uint8)
ring = Image.fromarray(np.dstack([ring_rgb, np.array(ring_mask, dtype=np.uint8)]), "RGBA")
ring = ring.rotate(-22, resample=Image.BICUBIC, center=(512, 512))
ring_glow = ring.filter(ImageFilter.GaussianBlur(30))
rga = np.array(ring_glow)
rga[..., 3] = (rga[..., 3].astype(np.float32) * 0.9).astype(np.uint8)
ring_glow = Image.fromarray(rga, "RGBA")
img = Image.alpha_composite(img, ring_glow)
img = Image.alpha_composite(img, ring)

# 四芒星（astroid 曲线） + 光晕
star_mask = Image.new("L", (W, W), 0)
pts = []
for i in range(80):
    a = 2 * math.pi * i / 80
    px = cx + 262.0 * (math.cos(a) ** 3)
    py = cy + 286.0 * (math.sin(a) ** 3)
    pts.append((px, py))
ImageDraw.Draw(star_mask).polygon(pts, fill=255)
star_mask = star_mask.rotate(-10, resample=Image.BICUBIC, center=(512, 512))
ty = np.clip((Y - 220.0) / 600.0, 0.0, 1.0)[..., None]
sa = np.array([255, 255, 255], dtype=np.float32)
sb = np.array([164, 238, 255], dtype=np.float32)
star_rgb = (sa * (1 - ty) + sb * ty).astype(np.uint8)
star = Image.fromarray(np.dstack([star_rgb, np.array(star_mask, dtype=np.uint8)]), "RGBA")

glow = Image.new("RGBA", (W, W), (120, 235, 255, 0))
ga = np.array(star_mask, dtype=np.float32) * 0.85
glow.putalpha(Image.fromarray(ga.astype(np.uint8), "L"))
glow = glow.filter(ImageFilter.GaussianBlur(34))
img = Image.alpha_composite(img, glow)
img = Image.alpha_composite(img, star)

out512 = img.resize((512, 512), Image.LANCZOS)
out512.save(preview / "StarloopRush-icon.png")

# 应用图标：256 源图生成多尺寸 ICO
ico_base = out512.resize((256, 256), Image.LANCZOS)
ico_path = root / "StarloopRush.ico"
ico_base.save(ico_path, format="ICO", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("written", preview / "StarloopRush-icon.png", ico_path)
