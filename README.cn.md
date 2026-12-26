<div align="center">

<img src="previews/StarloopRush-icon.png" width="112" height="112" alt="星环疾驰图标">

# 星环疾驰 · STARLOOP RUSH

**塞进一个 HTML 文件里的迷你 3D 霓虹太空跑酷。**

手写 WebGL · 实时合成 Synthwave 配乐 · 本地账号与存档 · 20 款飞船涂装 · 电影感盲盒 · 可选在线自动更新

[![许可证: MIT](https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF%E8%AF%81-MIT-22c55e?style=for-the-badge)](LICENSE)
[![单文件 HTML](https://img.shields.io/badge/%E5%8D%95%E6%96%87%E4%BB%B6-HTML%20%C2%B7%20%E9%9B%B6%E4%BE%9D%E8%B5%96-06b6d4?style=for-the-badge)](StarloopRush.html)
[![WebGL](https://img.shields.io/badge/%E6%B8%B2%E6%9F%93-%E6%89%8B%E5%86%99%20WebGL-8b5cf6?style=for-the-badge)](src/)
[![OTA](https://img.shields.io/badge/%E6%9B%B4%E6%96%B0-GitHub%20Pages%20OTA-f472b6?style=for-the-badge)](https://huang-dev-lab.github.io/starloop-rush/)
[![界面语言](https://img.shields.io/badge/%E7%95%8C%E9%9D%A2%E8%AF%AD%E8%A8%80-%E4%B8%AD%E6%96%87%20%2F%20English-f59e0b?style=for-the-badge)](#-语言--languages)
[![B站 Toy](https://img.shields.io/badge/%E5%BD%A9%E8%9B%8B-B%E7%AB%99%20Toy%20%E7%89%88%E6%9C%AC-fb7299?style=for-the-badge)](release/StarloopRush-bilibili-toy.zip)

[![在线游玩](https://img.shields.io/badge/%E2%96%B6%20%E5%9C%A8%E7%BA%BF%E7%8E%A9%E6%B8%B8-42e8ff?style=for-the-badge&logoColor=0b1020)](https://huang-dev-lab.github.io/starloop-rush/)
[![下载](https://img.shields.io/badge/%E2%AC%87%20%E4%B8%8B%E8%BD%BD-v1.2.0%20Release-22c55e?style=for-the-badge)](https://github.com/huang-dev-lab/starloop-rush/releases/latest)
[![GitHub](https://img.shields.io/badge/%E2%98%85%20%E6%BA%90%E7%A0%81-GitHub-181717?style=for-the-badge&logo=github)](https://github.com/huang-dev-lab/starloop-rush)

[中文](README.cn.md) · [English README](README.md) · [MIT 许可证](LICENSE) · [在线游玩](https://huang-dev-lab.github.io/starloop-rush/) · [Releases](https://github.com/huang-dev-lab/starloop-rush/releases/latest)

</div>

---

![星环疾驰游戏画面](previews/gameplay.png)

## ✨ 星环疾驰是什么？

**星环疾驰（Starloop Rush）** 是一款完整 3D 霓虹无尽跑酷游戏，整个游戏装进**一个离线 HTML 文件**里。用现代浏览器双击打开就能玩——不用安装、不用服务器、不用构建，原版离线游玩完全不需要联网。所有模型、代码、样式、脚本、图标和特效全部内联。

底层**没有 Three.js、没有游戏引擎、没有任何运行时依赖**。渲染器、物理、粒子系统、程序化合成器配乐、音效、界面和持久化层全部用原生 JavaScript + 原生 WebGL + Web Audio 从零写出。

<p align="center">
  <img src="previews/login-dark.png" width="49%" alt="深色霓虹首页">
  <img src="previews/shop-all.png" width="49%" alt="3D 飞船皮肤商城">
</p>

## 🎮 游戏特色

| | |
|---|---|
| 🚀 **快节奏街机跑酷** | 3 车道霓虹太空高速，速度越来越快，飞船、星环门与拾取物。 |
| 🧊 **零依赖** | 单文件构建、程序化几何体，无 CDN、无外部字体或图片。 |
| 🎨 **20 款飞船涂装** | 17 款常规 + 3 款隐藏；商城购买或盲盒抽取。 |
| 🎁 **星环盲盒** | 普通 / 稀有 / 史诗 / 传说 / 隐藏品质光效，多连抽与保底规则。 |
| 🎧 **实时配乐** | 首页、战斗、商城、盲盒、个人主页各有不同程序化 Synthwave 音乐；音量滑条 + 自定义本地音乐。 |
| 👤 **本地个人主页** | 本地账号系统、JSON 导出/导入备份、自定义头像、成就、飞行档案与衣架。 |
| 🏆 **管理员后台** | `admin / 123456` 演示面板，管理玩家、导出/导入存档、编辑数据。 |
| 📱 **手机适配** | 横屏优先全屏游玩、放大触控按键、矮屏安全布局。 |
| 🌗 **主题与语言** | 日夜开关（参考 Day-night-toggle-button）、完整 English / 中文 界面切换。 |
| 🔄 **可选 OTA** | 内置单文件更新器，SHA-256 校验；账号、存档与设置全部保留。 |
| 🎀 **B站 Toy 版** | 可选 Toy 构建，带 B站互动平台的应援任务。 |

## 🚀 快速开始

### 直接在线玩

打开 [**GitHub Pages 门户**](https://huang-dev-lab.github.io/starloop-rush/) → 点 **立即游玩 / Play Now**。

### 在电脑上离线玩

1. 下载 [`StarloopRush.html`](StarloopRush.html)（或从 [Releases](https://github.com/huang-dev-lab/starloop-rush/releases/latest) 获取）。
2. 双击 → 用 Edge / Chrome / Firefox 打开。
3. 就这么简单。原版已经内置 OTA 客户端，并指向 GitHub Pages 更新源。

> **独立存档模式：** Windows 上运行 [`StarloopRush-Portable.bat`](StarloopRush-Portable.bat)。它用游戏目录下的独立配置启动 Edge，存档存在游戏文件夹里，浏览器重置也不会丢。

### 操作方式

| 操作 | 键盘 | 触屏 |
|---|---|---|
| 移动 | `←` `→` / `A` `D` | 屏幕 ◀ ▶ 按钮 |
| 跳跃 / 加速 | `↑` / `W` / `Space` | ▲ 按钮 |
| 滑铲 / 减速 | `↓` / `S` | ▼ 按钮 |
| 暂停 | `P` / `Esc` | 暂停按钮 |

## 🔄 自动更新（OTA）

原版启动时会自动检查新版本，也可以点页面底部 **检查更新** 或打开 **更新中心**。

- 有新版本 → 后台下载 → **SHA-256 校验** → 安全缓存 → **重启并更新**。
- 只替换游戏 HTML；账号、存档、皮肤、星尘、自定义音乐和管理员数据留在浏览器里。
- 离线、网络失败、清单损坏或哈希不符都不影响当前版本。
- 坏版本会被标记并自动回退到上一个版本。
- B站 Toy 版不含 OTA 代码，作为独立版本发布。

**给手拿旧版的同学：** 把这一版发给他们一次即可，以后就能自动更新。

### 发布新版本

1. 修改 [`src/ota-config.json`](src/ota-config.json) 里的 `version` 和 `notes`——`X.Y.Z` 语义版本，必须递增。
2. 重新构建离线游戏：
   ```powershell
   python -X utf8 src/build.py
   ```
3. 生成 OTA 发布物：
   ```powershell
   python -X utf8 release\ota-server\build_release.py --version 1.2.0 --manifest-url https://huang-dev-lab.github.io/starloop-rush/ota/manifest.json
   ```
4. 把 `release/ota-server/site/{manifest.json,game.html}` 推到 `gh-pages` 分支的 `ota/` 目录，在 `main` 分支提交重建好的 `StarloopRush.html` 和配置，并创建 GitHub Release。

线上更新源：[`ota/manifest.json`](https://huang-dev-lab.github.io/starloop-rush/ota/manifest.json) · 门户：[huang-dev-lab.github.io/starloop-rush](https://huang-dev-lab.github.io/starloop-rush/)

## 🌐 语言 / Languages

语言按浏览器记住。默认体验是**英文**；随时点击顶部的浮动 **`E · 中`** 胶囊或按 **`L`** 键切换。所有主菜单、登录注册、商城、盲盒、升级、个人主页、对话框、提示与游戏 HUD 都会即时切换——无需刷新。

English documentation: [README.md](README.md). 网页端可随时在右上角切换 English / 中文。

## 📁 项目结构

```text
星环疾驰/
├── StarloopRush.html              # ⭐ 即开即玩的单文件游戏（默认英文，已启用 OTA）
├── StarloopRush-Portable.bat      # Windows 独立存档启动器
├── StarloopRush-Intro.html        # 带截图的独立图文介绍页
├── StarloopRush.ico               # 应用图标
├── release/
│   ├── StarloopRush-bilibili-toy.zip   # B站 Toy 发行包
│   ├── bilibili-toy/              # Toy 构建输出
│   └── ota-server/                # portal.html、build_release.py、local_test_server.py
├── previews/                      # README / 介绍页截图（PNG）
├── src/                           # 模块化源码：game.js、gl.js、skins.js、i18n.js、ota.js 等
├── tests/                         # 浏览器 E2E 脚本与截图（不入库）
├── README.md                      # 英文 README
├── README.cn.md                   # 中文 README（本文件）
└── LICENSE                        # MIT
```

单文件构建命令是 `python -X utf8 src/build.py`，会把 `src/` 里的 CSS/JS/数据 URL 全部内联进 `StarloopRush.html`。`--toy` 构建 B站 Toy 变体；`--out=...` 可覆盖输出路径（必须用等号）。

## 🛠️ 技术说明

- **渲染：** 原生 WebGL 自定义场景图、发光精灵、霓虹几何体、着色器星空/行星环、DPR 自适应画布。
- **音频：** Web Audio 按场景实时合成（贝斯、铺底、琶音、鼓、音效）——没有外部音频文件。
- **持久化：** 浏览器 `localStorage` + `IndexedDB`；支持 JSON 备份/恢复。
- **国际化：** `src/i18n.js` + `src/i18n-en.json`；翻译 DOM 文本节点和属性，支持动态内容和复数。
- **OTA：** `src/ota.js` + `src/ota-boot.js` + `src/ota.css`；清单 + SHA-256 + localStorage 缓存 + 安全回退。
- **构建：** 纯 Python 标准库（`src/build.py`）；只有生成介绍页时才可选依赖 Pillow。

## 🙏 致谢与许可证

- 游戏设计、引擎、美术、音乐、界面与源码：**huang-dev-lab**。
- 日夜切换开关参考 [Day-night-toggle-button v4.0](https://github.com/Xiumuzaidiao/Day-night-toggle-button)（Xiumuzaidiao，ISC），许可证声明保留在 `src/vendor/LICENSE`。
- 基于 [MIT 许可证](LICENSE) 分发与二次创作。

<div align="center">

**握紧引擎，再快一点。** —— [在线游玩星环疾驰](https://huang-dev-lab.github.io/starloop-rush/) 🚀

</div>
