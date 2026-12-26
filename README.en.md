<div align="center">

# 星环疾驰 · STARLOOP RUSH

**STARLOOP RUSH — a single-file, offline-first 3D neon space runner with hand-written WebGL, procedural audio, local saves, and optional OTA updates.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Single File HTML](https://img.shields.io/badge/Single%20File-HTML-E34F26?logo=html5&logoColor=white)
![WebGL](https://img.shields.io/badge/Renderer-WebGL%202.0-990000)
![Dependencies](https://img.shields.io/badge/Dependencies-Zero-00c853)
![OTA](https://img.shields.io/badge/OTA-Auto%20Update-8A2BE2)
![Bilibili Toy](https://img.shields.io/badge/Bilibili%20Toy-Optional-fb7299?logo=bilibili&logoColor=white)

[中文说明](README.md) · [MIT License](LICENSE) · [Play Online](https://huang-dev-lab.github.io/starloop-rush/) · [Releases](https://github.com/huang-dev-lab/starloop-rush/releases)

</div>

![STARLOOP RUSH](预览/深色登录.png)

STARLOOP RUSH is a fast 3D neon space runner packed into **one HTML file**. Double-click the game HTML in a modern browser and play — no installation, no server, and no internet connection required. The 3D engine is built from scratch with raw WebGL; there is no Three.js or any other runtime dependency. All scripts, styles, icons, and fonts are inlined, and both the soundtrack and sound effects are synthesized live with the Web Audio API.

The original build also includes an **optional OTA updater**. It stays completely offline until a developer configures an update manifest URL.

> **Repository description (short version):** Single-file 3D neon space runner built with hand-written WebGL, procedural synthwave audio, local accounts, cloud-free saves, and optional single-file OTA updates.

## Quick start

1. Download or clone the repository.
2. Double-click `星环疾驰-原版网页.html` (the original all-in-one game) in a modern browser.
3. Register a local pilot account and take off!

No build step is needed to play. The game runs from `file://` as well as a web server.

## Highlights

- **Hand-written WebGL engine** — neon space track, rings, gates, particles, and fully modeled 3D ships, all in one file.
- **Multiple ships** — 20 skins (including 3 hidden skins) with live 3D preview and one-click equip.
- **Blind boxes with cinematic reveals** — 3 themed blind boxes, pity on 10-pulls, rare light reveals for higher rarities, and a special rainbow animation for hidden skins.
- **Star dust economy and upgrades** — engine, shield, and magnet upgrades, plus cosmetics and collectible achievements.
- **New-pilot tutorial** — new accounts get a short story-driven training sequence with five guided missions and a reward.
- **Local accounts and saves** — multiple local profiles, salted password hashes, and JSON export/import for backup or moving between browsers.
- **Admin panel** — local data management with export, append/replace import, edit, reset upgrades, and wipe-all actions, protected by confirmations.
- **Day/night theme** — an animated original-style toggle (day/night slider with clouds and stars).
- **Procedural music and SFX** — five scene-specific tracks, louder effects, and a persistent 0–100% volume control.
- **Personal profile** — avatar (presets or uploaded image), nickname, bio, tags, flight archive, and personal background music.
- **Mobile friendly** — landscape gate and on-screen controls on touch devices.
- **Bilibili Toy build (optional side variant)** — a separate build with “support missions” that read real follow/like/coin/favorite state through the official Bilibili Toy SDK.

## Controls

| Action | Keys |
| --- | --- |
| Move left / right | `A` / `D` or `←` / `→` |
| Jump over red barriers | `W` / `↑` / `Space` |
| Slide under purple light gates | `S` / `↓` |
| Pause / resume | `P` / `Esc` or the pause button |
| Mute / unmute | `M` or the “Sound” button |
| Switch dark / light theme | Sun-moon switch at the top right |

On narrow or touch devices, on-screen controls appear automatically. Playing in landscape is recommended.

## Two launchers

- **Original webpage (`星环疾驰-原版网页.html`)** — just double-click. Browser data lives in the default profile (usually on C:). If a lab PC restores C: on reboot, export a JSON backup to D:/E: first.
- **Portable-save edition (`星环疾驰-独立存档版（二合一）.bat`)** — a Windows batch launcher that starts Microsoft Edge with an isolated profile folder (`StarloopEdgeProfile`) next to the game, then opens the same game HTML. Because the profile is stored in the game folder on D:/E:, progress survives C: rollback and is easy to carry on a USB drive. You can export from the original edition and import into this one.

Keep using the same launcher, because each browser profile has its own storage.

## Gameplay and progression

- **Endless run** — auto-run with increasing speed; dodge barriers and gates; collect star dust and crystals; build combos; shields absorb hits; magnets pull in nearby pickups.
- **Blind boxes** — each themed box has 4 themed skins plus 1 hidden skin. The hidden-skin chance is 2% per pull (average 1 in 50, pure probability). A 10-pull guarantees epic or above. Duplicates convert into star dust. Star-dust consolation prizes appear with roughly 50% probability.
- **Upgrades** — engine, shield, and magnet, upgrading up to levels 8 / 3 / 4.
- **Achievements** — 8 flight-archive achievements shown under Profile → Flight Archive.
- **First-time tutorial** — auto-starts for brand-new accounts: calibrate the lane, jump a red barrier, slide through a purple gate, dodge monoliths, collect star energy. Completing training awards 50 star dust; it can be skipped and replayed from Help without duplicate rewards.

## Optional OTA updates

The original HTML contains a lightweight single-file updater. (The Bilibili Toy build does not include it.) It only replaces the game HTML; accounts, saves, skins, star dust, uploaded music, and admin data remain in the browser's `localStorage` / `IndexedDB` and are preserved.

- **How it works** — about 1.4 seconds after opening, the original build checks its configured manifest URL (you can also click “Check for updates” at the bottom of the home screen). If a newer version exists, it downloads it with progress, verifies the SHA-256 hash, then offers “Restart to update”. The cached new version is served by the inline `ota-boot.js` on the next load; if a new build fails during startup, it is marked bad and the old version is used.
- **Offline safe** — if the device is offline, the network is slow, the manifest is broken, or the hash is wrong, the old version keeps working.
- **Live update source** — this repository's `src/ota-config.json` points to GitHub Pages: `https://huang-dev-lab.github.io/starloop-rush/ota/manifest.json`. Rebuild with:
  ```
  python src/build.py --out=星环疾驰-原版网页.html
  ```
  If you clear `manifest_url`, the game makes no network requests and the update center simply reports that no update source is configured.
- **Publishing a new version** — run the release helper:
  ```
  python 发布/OTA服务端/构建发布.py --version 1.1.1 --manifest-url https://huang-dev-lab.github.io/starloop-rush/ota/manifest.json
  ```
  It writes `manifest.json` and `game.html` to `发布/OTA服务端/site/`. Publish those two files as `ota/manifest.json` and `ota/game.html` on the repository's `gh-pages` branch (GitHub Pages sends `Access-Control-Allow-Origin: *`), rebuild `星环疾驰-原版网页.html` with `python src/build.py`, and commit/push the updated main branch. For local tests there is a CORS-enabled test server at `发布/OTA服务端/本地测试服务器.py`.
- **Important** — friends who received old pre-OTA files must be sent this OTA-enabled build once. After that, future updates are picked up automatically when they open the game.

Manifest format:

```json
{ "schema": 1, "version": "1.1.1", "url": "game.html", "sha256": "...", "size": 720333, "notes": ["..."] }
```

`url` may be relative to the manifest address. The client verifies size, SHA-256, and the embedded version marker before caching a new build.

> GitHub tip: GitHub Pages serves cross-origin headers and is suitable as the OTA manifest host. GitHub Release attachment downloads do not expose cross-origin headers in the same way, so use Releases for human download and Pages for the updater feed.

## Audio and personalization

- Five WebAudio-synthesized scene tracks: bright C-major “Clear Sky Roam” on the home screen, an energetic run pulse, a neon display for the shop, a surprise theme for blind boxes, and “Starlight Wardrobe” on the profile page.
- Volume slider at the top right (plus pause panel), default 80%, saved locally; effects are boosted relative to the previous version with soft limiting.
- Profile avatar supports 11 emoji presets or a custom image up to 8 MB (center-cropped and compressed to 512×512).
- Personal background music accepts MP3/WAV/OGG/M4A/FLAC up to 32 MB, saved in IndexedDB and embedded as data URLs when exporting account JSON.

## Accounts, saves, and privacy

- Accounts, progress, and settings live in `localStorage` under `starloop_rush_db_v1`; uploaded media lives in IndexedDB `starloop_rush_media_v1`. Nothing is uploaded to a server.
- Passwords are local salted hashes only. This is an offline game’s accidental-deletion guard — **do not use a real password**.
- The Account & Save panel supports register / login / logout, JSON export, and JSON import.
- Clearing browser site data deletes local accounts; export a backup first.
- Admin panel: click “管理” at the top-right of the home or login screen. Default password is `123456` (account name `admin` is fixed); change it after first use. The panel supports player editing, single deletion, resetting all upgrades/items while keeping accounts, JSON export, append import (skips existing players), replace import, delete-all, and password change. Destructive actions require confirmation. The Toy build hides the admin button.
- Offline play requires no network. Only the original build’s OTA client (when `manifest_url` is set) requests that configured HTTPS update source. There are no third-party CDNs or remote scripts in the offline original.

## Bilibili Toy variant (side build)

`发布/bilibili-toy/index.html` is a separate build for Bilibili Toy sharing the same gameplay and save format, plus an optional “support missions” bridge via the official SDK. On launch in a Toy environment it shows a support lobby: follow the author (unlocks the Toy-exclusive ship), like the video (+1 starting shield), coin the video (+20% star dust earnings), favorite the video (+1.2 magnet range), and complete all four for a title and +200 star dust. It reads actual Bilibili interactions via official APIs; it does not auto-like, auto-coin, or auto-follow. The offline original HTML contains none of this code and loads no remote scripts. The local admin button is hidden in the Toy build. Rebuild with `python src/build.py --toy`; package `发布/bilibili-toy/index.html` as `发布/星环疾驰-bilibili-toy.zip`.

## Repository layout

```
星环疾驰/
├── 星环疾驰-原版网页.html              # original single-file game (double-click to play)
├── 星环疾驰-独立存档版（二合一）.bat    # isolated Edge profile launcher for portable saves
├── 星环疾驰-游戏介绍.html              # standalone visual introduction page with screenshots
├── 星环疾驰.ico                        # Windows icon
├── README.md / README.en.md            # documentation (Chinese / English)
├── LICENSE                             # MIT
├── src/
│   ├── style.css, body.html, audio.js, skins.js, data.js, gl.js, game.js
│   ├── ota.js, ota-boot.js, ota.css, ota-config.json
│   ├── toy.css, toy.js                 # Bilibili Toy support layer (only with --toy)
│   ├── vendor/                         # Day-night-toggle-button v4.0 (ISC) and assets
│   ├── build.py                        # inline build script (original / --toy)
│   ├── intro_template.html, build_intro.py
│   └── icon.svg, make_icon.py
├── 发布/
│   ├── bilibili-toy/index.html         # Toy build
│   ├── 星环疾驰-bilibili-toy.zip
│   └── OTA服务端/                      # release generator + local CORS test server
├── 预览/                               # screenshots
└── 测试/                               # local tests/screenshots (ignored by git)
```

## Build

```bash
python src/build.py                    # rebuild the original single HTML
python src/build.py --toy              # rebuild the Bilibili Toy build
python src/build.py --out=path.html    # custom output path
python src/build_intro.py              # rebuild the intro page (needs Pillow)
```

## Credits

- [Day-night-toggle-button v4.0](https://github.com/Xiumuzaidiao/Day-night-toggle-button) by Xiumuzaidiao (ISC License) — original day/night slider animation and stars/clouds. Its license text is included in `src/vendor/LICENSE`.
- Built with raw WebGL and WebAudio; no runtime libraries.

## License

[MIT](LICENSE) © 2026 huang-dev-lab. Third-party assets remain under their respective licenses (see `src/vendor/LICENSE`).
