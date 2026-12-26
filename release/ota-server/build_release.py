# -*- coding: utf-8 -*-
"""星环疾驰 OTA · 生成一次发布（新版 game.html + manifest.json）。
示例：
  python build_release.py --version 1.1.1 --manifest-url https://你的域名/starloop/manifest.json ^
      --note "新增每日挑战" --note "修复一个问题"
把生成的 site 目录整站上传到静态托管，使 manifest.json 的公开地址与 --manifest-url 一致。
也可用 --out-dir 指定别的输出目录；--manifest-url 默认读取 src/ota-config.json。
注意：首次接入 OTA 时，还要把 src/ota-config.json 的 manifest_url 填好并重新生成
     StarloopRush.html，那一次发给同学的版本才带 OTA 客户端。
"""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SRC = ROOT / "src"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--version", required=True, help="X.Y.Z，必须比已发布的版本大")
    ap.add_argument("--manifest-url", default="", help="manifest.json 的公开地址，默认读 src/ota-config.json")
    ap.add_argument("--note", action="append", default=[], help="更新说明（英文/纯文本推荐），可写多次；不传则读取 src/ota-config.json 的 notes")
    ap.add_argument("--notes-file", default="", help="从 UTF-8 文本文件读取更新说明（每行一条），避免 Windows 命令行中文乱码")
    ap.add_argument("--out-dir", default=str(HERE / "site"))
    ns = ap.parse_args()
    cfg = json.loads((SRC / "ota-config.json").read_text(encoding="utf-8"))
    manifest_url = (ns.manifest_url or str(cfg.get("manifest_url") or "")).strip()
    if not manifest_url.startswith(("http://", "https://")):
        raise SystemExit("需要 --manifest-url 或先在 src/ota-config.json 里填好 manifest_url")
    out = Path(ns.out_dir).resolve()
    out.mkdir(parents=True, exist_ok=True)
    game = out / "game.html"
    cmd = [sys.executable, "-X", "utf8", str(SRC / "build.py"), "--version=" + ns.version,
           "--ota-url=" + manifest_url, "--out=" + str(game)]
    subprocess.run(cmd, check=True)
    data = game.read_bytes()
    if ns.notes_file:
        notes = [x.strip() for x in Path(ns.notes_file).read_text(encoding="utf-8-sig").splitlines() if x.strip()]
    elif ns.note:
        notes = [x for x in ns.note if x.strip()]
    else:
        raw_notes = cfg.get("notes")
        notes = [str(x) for x in raw_notes if str(x).strip()] if isinstance(raw_notes, list) else []
    notes = notes or ["常规更新"]
    manifest = {
        "schema": 1,
        "version": ns.version,
        "url": "game.html",
        "sha256": hashlib.sha256(data).hexdigest(),
        "size": len(data),
        "notes": notes,
        "publishedAt": time.strftime("%Y-%m-%d %H:%M:%S")
    }
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")
    print("发布完成：", out)
    print("  manifest:", manifest_url)
    print("  version :", ns.version, "size:", len(data), "sha256:", manifest["sha256"])
    print("  上传 site 目录内的 manifest.json 和 game.html 到静态托管即可。")


if __name__ == "__main__":
    main()
