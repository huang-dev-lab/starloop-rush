# -*- coding: utf-8 -*-
"""把 intro_template.html 中的占位符替换为原分辨率无损 PNG，生成独立的游戏介绍 HTML。"""
from pathlib import Path
from io import BytesIO
import base64

try:
    from PIL import Image
except ImportError:
    raise SystemExit("需要 Pillow：请用带 Pillow 的 Python 运行本脚本")

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(__file__).resolve().parent
PREVIEW = ROOT / "previews"
OUTPUT = ROOT / "StarloopRush-Intro.html"

# 占位符 -> 预览目录里的原始 PNG 截图（保持原始分辨率与无损画质，不做缩放/有损压缩）
IMAGES = {
    "{{IMG_HERO}}": "login-dark.png",
    "{{IMG_STORY}}": "tutorial-guide.png",
    "{{IMG_GAME}}": "gameplay.png",
    "{{IMG_SHOP}}": "shop-all.png",
    "{{IMG_BOX}}": "blind-box.png",
    "{{IMG_HIDDEN}}": "hidden-reveal.png",
    "{{IMG_PROFILE}}": "profile.png",
}


def data_url(img: Image.Image) -> str:
    buf = BytesIO()
    img.save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def icon_data_url(path: Path) -> str:
    img = Image.open(path).convert("RGBA")
    img = img.resize((128, 128), Image.LANCZOS)
    return data_url(img)


def main() -> None:
    html = (SRC / "intro_template.html").read_text(encoding="utf-8")
    for placeholder, filename in IMAGES.items():
        path = PREVIEW / filename
        if not path.exists():
            raise SystemExit(f"缺少预览图：{path}")
        if placeholder not in html:
            raise SystemExit(f"模板里没有占位符：{placeholder}")
        # 不改尺寸、不转 JPEG，原样无损嵌入，保证高分屏下文字清晰
        html = html.replace(placeholder, data_url(Image.open(path)))
    icon_path = PREVIEW / "StarloopRush-icon.png"
    if not icon_path.exists():
        raise SystemExit(f"缺少游戏图标：{icon_path}")
    html = html.replace("{{ICON}}", icon_data_url(icon_path))
    if "{{IMG_" in html:
        raise SystemExit("还有未替换的占位符")
    OUTPUT.write_text(html, encoding="utf-8", newline="\n")
    print(f"已生成 {OUTPUT.name}（{OUTPUT.stat().st_size:,} 字节）")


if __name__ == "__main__":
    main()
