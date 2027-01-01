# -*- coding: utf-8 -*-
"""星环疾驰 · 打包器：把 src 下的 CSS/HTML/JS 内联为单个原版网页 HTML
用法：
  python build.py          # 离线原版（带 OTA 启动器/更新中心）：StarloopRush.html
  python build.py --toy    # B站 Toy 专用版：release/bilibili-toy/index.html（含应援任务桥，不含 OTA）
可选参数（仅原版）：
  --version=1.1.1             临时覆盖版本号（不改 ota-config.json）
  --ota-url=https://...       临时覆盖版本清单地址
  --out=路径.html             输出到指定路径
（打包本身无需联网、无需第三方库；Toy 版运行时在 B站 Toy 环境内加载官方 SDK）
"""
from pathlib import Path
import base64
import json
import re
import sys

args = sys.argv[1:]
src = Path(__file__).resolve().parent
TOY_MODE = "--toy" in args


def opt(name, default=None):
    prefix = "--" + name + "="
    for a in args:
        if a.startswith(prefix):
            return a[len(prefix):]
    return default


cfg_path = src / "ota-config.json"
try:
    ota_cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
except Exception:
    ota_cfg = {}
version = str(opt("version") or ota_cfg.get("version") or "1.1.0")
if not re.fullmatch(r"\d+\.\d+\.\d+", version):
    raise SystemExit("version 必须是 X.Y.Z 格式：%r" % version)
manifest_url = opt("ota-url")
if manifest_url is None:
    manifest_url = str(ota_cfg.get("manifest_url") or "")
manifest_url = manifest_url.strip()
if manifest_url and not re.match(r"^https?://", manifest_url, re.I):
    raise SystemExit("manifest_url 必须以 https:// 或 http:// 开头")
auto_download = bool(ota_cfg.get("auto_download", True))
check_on_start = bool(ota_cfg.get("check_on_start", True))

out_arg = opt("out")
if out_arg:
    out = Path(out_arg).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
elif TOY_MODE:
    out = src.parent / "release" / "bilibili-toy" / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
else:
    out = src.parent / "StarloopRush.html"

css = (src / "style.css").read_text(encoding="utf-8")
if TOY_MODE:
    css += "\n/* ================= toy.css（B站 Toy 应援层） ================= */\n" + (src / "toy.css").read_text(encoding="utf-8")
else:
    ota_css = (src / "ota.css").read_text(encoding="utf-8")
    if "</style" in ota_css.lower():
        raise SystemExit("ota.css 中出现 </style>，需要转义")
    css += "\n/* ================= ota.css（原版 OTA 更新中心） ================= */\n" + ota_css
body = (src / "body.html").read_text(encoding="utf-8")
license_text = (src / "vendor" / "LICENSE").read_text(encoding="utf-8").replace("*/", "* /")
vendor_js = (src / "vendor" / "day-night-toggle-4.0.js").read_text(encoding="utf-8")
js_parts = [
    "\n/* ================= vendor/day-night-toggle-4.0.js =================\n"
    "   Day-night-toggle-button v4.0 · Copyright(c) 2024 Xiumuzaidiao · ISC License\n"
    "   https://github.com/Xiumuzaidiao/Day-night-toggle-button\n"
    + license_text + "\n*/\n" + vendor_js
]
parts = ["difficulty.js", "audio.js", "skins.js"]
if TOY_MODE:
    parts.append("toy.js")
parts += ["data.js", "gl.js", "game.js"]
if not TOY_MODE:
    ota_js = (src / "ota.js").read_text(encoding="utf-8")
    if "</script" in ota_js.lower():
        raise SystemExit("ota.js 中出现 </script>，需要转义")
    cfg_js = json.dumps({"manifestUrl": manifest_url, "autoDownload": auto_download, "checkOnStart": check_on_start}, ensure_ascii=False).replace("<", "\\u003c")
    js_parts.append(
        "\n/* ================= ota.js（单文件 OTA 更新中心） ================= */\n"
        "window.__STARLOOP_OTA_CONFIG__ = " + cfg_js + ";\n" + ota_js
    )
for name in parts:
    code = (src / name).read_text(encoding="utf-8")
    js_parts.append("\n/* ================= " + name + " ================= */\n" + code)
dict_js = (src / "i18n-en.json").read_text(encoding="utf-8").replace("<", "\\u003c")
i18n_js = (src / "i18n.js").read_text(encoding="utf-8")
if "</script" in i18n_js.lower() or "</script" in dict_js.lower():
    raise SystemExit("i18n 中出现 </script>，需要转义")
js_parts.append("\n/* ================= i18n（中文默认 / English 切换） ================= */\n"
                "window.__STARLOOP_EN__ = " + dict_js + ";\n" + i18n_js)
guard_js = (src / "browser-guard.js").read_text(encoding="utf-8")
if "</script" in guard_js.lower():
    raise SystemExit("browser-guard.js 中出现 </script>，需要转义")
js_parts.append("\n/* ================= browser-guard（微信 / QQ 内置浏览器提示） ================= */\n" + guard_js)
js = "\n;\n".join(js_parts)

if not TOY_MODE:
    boot_js = (src / "ota-boot.js").read_text(encoding="utf-8")
    if "</script" in boot_js.lower():
        raise SystemExit("ota-boot.js 中出现 </script>，需要转义")
    ota_head = (
        '<meta name="starloop-version" content="' + version + '">\n'
        '<meta name="starloop-ota-boot" content="1">\n'
        '<script>\nwindow.__STARLOOP_VERSION__ = "' + version + '";\n'
        + 'window.__STARLOOP_OTA_CONFIG__ = ' + cfg_js + ';\n'
        + boot_js + '\n</script>\n'
    )
else:
    ota_head = ""

icon_svg = (src / "icon.svg").read_bytes()
favicon_svg = "data:image/svg+xml;base64," + base64.b64encode(icon_svg).decode("ascii")
# 标签页图标优先使用 512px PNG（所有现代浏览器都支持），并保留 SVG 作为补充
icon_png_path = src.parent / "previews" / "StarloopRush-icon.png"
if icon_png_path.exists():
    favicon_png = "data:image/png;base64," + base64.b64encode(icon_png_path.read_bytes()).decode("ascii")
    favicon_links = ('<link rel="icon" type="image/png" sizes="512x512" href="' + favicon_png + '">\n'
                     '<link rel="apple-touch-icon" href="' + favicon_png + '">\n')
else:
    favicon_links = '<link rel="icon" type="image/svg+xml" href="' + favicon_svg + '">\n'
if "</script" in js.lower():
    raise SystemExit("JS 中出现 </script>，需要转义")
if "</style" in css.lower():
    raise SystemExit("CSS 中出现 </style>，需要转义")

html = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<meta name="theme-color" content="#050712">
<meta name="description" content="星环疾驰 STARLOOP RUSH —— 纯离线、单文件、WebGL 3D 霓虹跑酷游戏，带本地账号与 JSON 存档。">
<meta name="author" content="黄帅钧 (huang-dev-lab)">
<meta name="copyright" content="© 2026 黄帅钧（huang-dev-lab）· 星环疾驰 STARLOOP RUSH · MIT License">
<title>星环疾驰 · STARLOOP RUSH</title>
__OTA_HEAD____TOY_SDK____FAVICON_LINKS__
<style>
""" + css + """
</style>
</head>
<body data-state="landing">
""" + body + """
<script>
""" + js + """
</script>
</body>
</html>
"""
html = html.replace("__OTA_HEAD__", ota_head)
html = html.replace("__FAVICON_LINKS__", favicon_links)
toy_sdk = ('<script src="https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js"></script>\n' if TOY_MODE else '')
html = html.replace("__TOY_SDK__", toy_sdk)
brand_icon_path = src / "brand-icon-96.png"
if brand_icon_path.exists():
    brand_icon_data = "data:image/png;base64," + base64.b64encode(brand_icon_path.read_bytes()).decode("ascii")
else:
    brand_icon_data = favicon_svg
html = html.replace("__BRAND_ICON__", brand_icon_data)
out.write_text(html, encoding="utf-8", newline="\n")
if TOY_MODE:
    print("built [TOY]", out, len(html.encode("utf-8")), "bytes")
else:
    print("built [v%s OTA=%s]" % (version, "on" if manifest_url else "unconfigured"), out, len(html.encode("utf-8")), "bytes")
