<div align="center">

<img src="previews/StarloopRush-icon.png" width="112" height="112" alt="Starloop Rush icon">

# 星环疾驰 · STARLOOP RUSH

**A tiny 3D neon space runner packed into ONE HTML file.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Single File HTML](https://img.shields.io/badge/Single%20File-HTML-E34F26?logo=html5&logoColor=white)
![WebGL](https://img.shields.io/badge/Renderer-WebGL%202.0-990000)
![Dependencies](https://img.shields.io/badge/Dependencies-Zero-00c853)
![OTA](https://img.shields.io/badge/OTA-Auto%20Update-8A2BE2)
![Bilibili Toy](https://img.shields.io/badge/Bilibili%20Toy-Optional-fb7299?logo=bilibili&logoColor=white)

[English](README.md) · [Chinese README](README.cn.md) · [MIT License](LICENSE) · [Play Online](https://huang-dev-lab.github.io/starloop-rush/) · [Releases](https://github.com/huang-dev-lab/starloop-rush/releases/latest)

</div>

---

![Starloop Rush gameplay](previews/gameplay.png)

## ✨ What is Starloop Rush?

**星环疾驰 (Starloop Rush)** is a complete 3D neon endless runner that fits in **one offline HTML file**. Double-click the file in a modern browser and play — no install, no server, no build step, no internet required for the original offline experience. Every model, line of code, stylesheet, script, icon and effect is inlined.

> **Bilingual quick-start for classmates:** [`使用说明.txt`](使用说明.txt) explains what the `.bat` launcher and `.ps1` updater do, where saves live, and why school/lab PCs with restore cards or cache-cleaning software should start via `StarloopRush-Portable.bat`.

Under the hood there is **no Three.js, no game engine, no runtime dependency**. The renderer, physics, particle systems, procedural synthwave music, sound effects, UI and persistence layer are written from scratch in plain JavaScript + raw WebGL + Web Audio.

<p align="center">
  <img src="previews/login-dark.png" width="49%" alt="Dark neon home screen">
  <img src="previews/shop-all.png" width="49%" alt="3D ship skin shop">
</p>

## 🎮 Features

| | |
|---|---|
| 🚀 **Fast arcade run** | 3-lane neon space highway, speed builds over time, ships, gates and pickups. |
| 🧊 **Zero dependencies** | Single-file build, procedural geometry, no CDN, no external fonts or images in the game HTML. |
| 🎨 **20 ship skins** | 17 regular + 3 hidden ship designs; purchase in shop or win from boxes. |
| 🎁 **Starloop blind boxes** | Common / Rare / Epic / Legendary / Hidden tiers with rarity FX, multi-pull and guaranteed rules. |
| 🎧 **Live audio** | Different procedural synthwave moods for home, gameplay, shop, boxes and profile; volume slider + custom local music. |
| 👤 **Local profile** | Local account system, JSON export/import backup, custom avatar, achievements, flight log and wardrobe. |
| 🏆 **Admin panel** | `admin / 123456` demo panel to manage players, export/import saves and edit data. |
| 📱 **Mobile ready** | Landscape-first full-screen play, enlarged touch controls, safe layout for short screens. |
| 🌗 **Themes & languages** | Day/night toggle (inspired by Day-night-toggle-button), full English / 中文 interface switch. |
| 🔄 **Optional OTA** | Built-in single-file updater with SHA-256 verification; saves, accounts and settings are preserved. |
| 🎀 **Bilibili Toy edition** | Optional Toy build with fan-support tasks for Bilibili’s interactive platform. |

## 🚀 Quick start

### Play instantly

Open the [**GitHub Pages portal**](https://huang-dev-lab.github.io/starloop-rush/) → **Play Now**.

### Play offline on your computer

1. Download [`StarloopRush.html`](StarloopRush.html) (or grab it from [Releases](https://github.com/huang-dev-lab/starloop-rush/releases/latest)).
2. Double-click → opens in Edge / Chrome / Firefox.
3. That's it. The original build already includes the OTA client, preconfigured to the GitHub Pages update feed.

> **Portable save mode:** run [`StarloopRush-Portable.bat`](StarloopRush-Portable.bat) on Windows. It runs the PowerShell disk updater [`StarloopRush-Update.ps1`](StarloopRush-Update.ps1), then launches Edge with a local profile folder next to the game, so saves live in the game folder and survive browser resets.

### Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | `←` `→` / `A` `D` | On-screen ◀ ▶ buttons |
| Jump / Boost | `↑` / `W` / `Space` | ▲ button |
| Slide / Brake | `↓` / `S` | ▼ button |
| Pause | `P` / `Esc` | Pause button |

## 🔄 Automatic updates (OTA)

The original build checks for new versions on startup. You can also press **Check for updates** in the footer or open **Update Center**.

- New version → download in background → **SHA-256 verified** → cached safely → **Restart to update**.
- Only the game HTML is replaced. Accounts, saves, skins, star dust, custom music and admin data stay in browser storage.
- Offline, network failures, bad manifests or mismatched hashes never break the current version.
- A broken cached build is automatically marked bad and the previous version is restored.
- The Bilibili Toy build strips OTA code; it is intended as a standalone release.

> **⚠️ If the PC clears browser storage/cache (e.g. school lab computers):** the in-HTML OTA cache lives in `localStorage`, so it falls back to the old on-disk HTML when storage is wiped. Launch the game with **`StarloopRush-Portable.bat`** instead: it runs the PowerShell disk updater `StarloopRush-Update.ps1` first. The updater downloads the new HTML to a temporary file on disk, verifies its size, SHA-256 and embedded version marker, backs up the old file as `StarloopRush.html.bak`, replaces `StarloopRush.html`, and only then starts Edge with the portable `StarloopEdgeProfile` folder. Both the game and saves stay on the persistent D/E drive folder even when browser cache is wiped. This requires a **writable, non-restored folder**; if the whole drive is reset or locked down, local updates/saves cannot persist.

**For friends with pre-OTA files:** send them this version once. After that, future updates are automatic.

### Publishing a new version

1. Update `version` (and `notes`) in [`src/ota-config.json`](src/ota-config.json) — semantic `X.Y.Z`, strictly increasing.
2. Rebuild the offline game:
   ```powershell
   python -X utf8 src/build.py
   ```
3. Generate the OTA assets:
   ```powershell
   python -X utf8 release\ota-server\build_release.py --version 1.2.0 --manifest-url https://huang-dev-lab.github.io/starloop-rush/ota/manifest.json
   ```
4. Push `release/ota-server/site/{manifest.json,game.html}` to the `gh-pages` branch under `ota/`, commit the rebuilt `StarloopRush.html` and config on `main`, and tag a GitHub Release.

Live feed: [`ota/manifest.json`](https://huang-dev-lab.github.io/starloop-rush/ota/manifest.json) · Portal: [huang-dev-lab.github.io/starloop-rush](https://huang-dev-lab.github.io/starloop-rush/)

## 🌐 Language / Languages

Language is remembered per browser. The default experience is **English**; switch anytime with the floating **`E · 中`** pill in the top bar or by pressing **`L`**. All main menus, login/register flow, shop, boxes, upgrades, profiles, dialogs, notifications and in-game HUD switch instantly — without reloading.

中文说明见 [README.cn.md](README.cn.md)。网页端可在右上角切换 English / 中文。

## 📁 Project layout

```text
星环疾驰/
├── StarloopRush.html              # ⭐ Ready-to-play single-file game (English default, OTA enabled)
├── StarloopRush-Portable.bat      # Windows portable-save launcher (runs the disk updater first)
├── StarloopRush-Update.ps1        # Disk-level OTA updater: verify and replace local StarloopRush.html (keeps .bak)
├── StarloopRush-Intro.html        # Rich standalone intro page with screenshots
├── 使用说明.txt                   # Bilingual (中文 / English) quick-start: scripts, saves, restore-card PCs
├── StarloopRush.ico               # App icon
├── release/
│   ├── StarloopRush-bilibili-toy.zip   # Bilibili Toy distribution
│   ├── bilibili-toy/              # Toy build output
│   └── ota-server/                # portal.html, build_release.py, local_test_server.py
├── previews/                      # README / intro screenshots (PNG)
├── src/                           # Modular source: game.js, gl.js, skins.js, i18n.js, ota.js, ...
├── tests/                         # Browser E2E scripts and screenshots (ignored)
├── README.md                      # English README (this file)
├── README.cn.md                   # Full Chinese documentation
└── LICENSE                        # MIT
```

The single-file build command is `python -X utf8 src/build.py`. It inlines CSS/JS/data URLs from `src/` into `StarloopRush.html`. `--toy` builds the Bilibili Toy variant; `--out=...` overrides output path (use the equals sign).

## 🛠️ Tech notes

- **Renderer:** raw WebGL custom scene graph, glow sprites, instanced-ish neon geometry, shader-based star field/planet rings, DPR-aware canvas.
- **Audio:** Web Audio procedural composition per scene (bass, pads, arpeggio, drums, SFX) — no external audio files.
- **Persistence:** browser `localStorage` + `IndexedDB` where appropriate; JSON backup/restore.
- **i18n:** `src/i18n.js` + `src/i18n-en.json`; DOM text nodes and attributes translated, with dynamic content/plural handling.
- **OTA:** `src/ota.js` + `src/ota-boot.js` + `src/ota.css`; manifest + SHA-256 + localStorage cache + safe fallback.
- **Build:** pure Python standard library (`src/build.py`), optional Pillow only for intro-page generation.

## 🙏 Credits & license

- Game design, engine, art, music, UI and source: **huang-dev-lab**.
- Day/night toggle inspired by [Day-night-toggle-button v4.0](https://github.com/Xiumuzaidiao/Day-night-toggle-button) (Xiumuzaidiao, ISC) — license notice kept in `src/vendor/LICENSE`.
- Distribute and remix under the [MIT License](LICENSE).

<div align="center">

**Grip the throttle. Go faster.** — [Play Starloop Rush](https://huang-dev-lab.github.io/starloop-rush/) 🚀

</div>
