<div align="center">

<img src="previews/StarloopRush-icon.png" width="112" height="112" alt="星环疾驰图标">

# 星环疾驰 · STARLOOP RUSH

**手写 WebGL 的单文件 3D 霓虹太空跑酷 · 离线可玩 · 自动更新**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Single File HTML](https://img.shields.io/badge/Single%20File-HTML-E34F26?logo=html5&logoColor=white)
![WebGL](https://img.shields.io/badge/Renderer-WebGL%202.0-990000)
![Dependencies](https://img.shields.io/badge/Dependencies-Zero-00c853)
![OTA](https://img.shields.io/badge/OTA-Auto%20Update-8A2BE2)
![Bilibili Toy](https://img.shields.io/badge/Bilibili%20Toy-Optional-fb7299?logo=bilibili&logoColor=white)

[中文](README.cn.md) · [English README](README.md) · [MIT License](LICENSE) · [在线游玩](https://huang-dev-lab.github.io/starloop-rush/) · [Releases](https://github.com/huang-dev-lab/starloop-rush/releases/latest)

</div>

一个纯离线、单 HTML 文件的 3D 霓虹太空跑酷游戏。直接双击 `StarloopRush.html` 用现代浏览器打开即可玩，不需要联网、不需要安装依赖、不需要本地服务器。整个游戏引擎是手写的原生 WebGL，没有使用 Three.js 或其它第三方库；所有代码、样式、脚本、字体与网页图标都内联在同一个文件里，按钮与音乐也完全离线。公版默认**简体中文**，右上角 `E / 中` 可切换 English；内置 OTA 自动更新，更新后会保留你的语言选择。

第一次拿到文件夹先看根目录的 [`使用说明.txt`](使用说明.txt)：用几句话说清网页、Windows 单脚本和 Android 怎么用、独立存档在哪里。

给同学看介绍和上手指南用 `StarloopRush-Intro.html`：同样是单文件离线网页，内嵌了原版图标与高清实机截图，写着玩法、电脑 / 网页 / Android 各端入口和微信/QQ 内置浏览器提示。只是自己留着开发参考的 `README.cn.md` / `README.md` 可以不用发给同学。

右上角的日月切换开关使用了开源项目 [Day-night-toggle-button v4.0](https://github.com/Xiumuzaidiao/Day-night-toggle-button)（作者 Xiumuzaidiao，ISC 协议），保留了原版的日夜滑动与小星星/云朵动画；其协议全文已内联在 `StarloopRush.html` 与 `src/vendor/LICENSE` 中。

## 电脑、网页和手机

**公版只有一个**：`StarloopRush.html`（默认中文、带 OTA），所有入口都用它或它的构建产物，不再分叉“中文特供版”。把整个文件夹放在 D 盘或 E 盘后：

- **网页公版（`StarloopRush.html` / GitHub Pages）**：直接用浏览器打开，最轻量；数据保存在当前浏览器里，支持导出 JSON。GitHub Pages 上的在线版和本地 `StarloopRush.html` 是同一份中文默认公版，手机浏览器也能直接玩。
- **Windows 单脚本 + 网页（`StarloopRush-Portable.bat`）**：一个 `.bat` 内含启动与磁盘更新逻辑，不需要 `.ps1` 或 exe。启动前先从更新源下载新版公版 `StarloopRush.html` 到磁盘，校验 SHA-256、备份 `.bak` 后替换，再用独立 Edge 配置 `StarloopEdgeProfile` 打开同一个网页文件；断网就用当前文件。这样即使浏览器缓存被清、机房还原 C 盘，游戏文件和存档都留在 D/E 盘。首次使用独立配置时是空存档，可先在网页版导出 JSON 再导入。
- **Android APK（`StarloopRush.apk`）**：Flutter WebView 离线壳，内置同一份 `StarloopRush.html`，无需服务器，横屏全屏；只支持 Android，iOS 不在本版范围内。也可以不装 APK，直接用手机浏览器打开 `StarloopRush.html`。如从微信/QQ 内置浏览器打开，会提示“请在浏览器中打开”（这两个 App 的 WebView 通常不支持本地 HTML 的完整能力/本地存储，复制链接去系统浏览器打开即可）。

> 说明：浏览器安全的限制使纯 `.html` 无法自己指定 Edge 的用户数据目录，所以独立存档由单脚本 `StarloopRush-Portable.bat` 启动；网页版与独立存档版的浏览器存储互相隔离，请一直用同一个入口，或通过 JSON 导出/导入迁移。电脑端只需这个脚本 + 公版网页，不需要 exe，也不再需要另一个 `.ps1` 文件。

## 自动更新（OTA）

公版自带轻量自动更新器（Toy 版不包含）。它只替换游戏 HTML 本体，**账号、存档、皮肤、星尘、本地音乐、管理员数据不会丢**——这些在浏览器的 localStorage / IndexedDB 里，不在被替换的文件里。

> **⚠️ 机房会清理浏览器缓存时**：单 HTML 浏览器的 OTA 缓存在 `localStorage` 里，可能被清理。请用 **`StarloopRush-Portable.bat`**：启动前它会从更新源下载新版到磁盘、校验大小/SHA-256/版本标记，备份 `.bak` 并替换同目录 `StarloopRush.html`，然后用独立 `StarloopEdgeProfile` 打开。游戏与存档留在放脚本的 D/E 盘目录。前提是该目录**可写且不被还原**。

- **首次接入**：以前发出去的旧文件没有更新器，必须把带 OTA 的新版重新发给同学**一次**；以后脚本和网页都会自动更新。
- **工作方式**：打开原版网页后约 1.4 秒自动检查（也可点 `StarloopRush.html` 首页底部的「⟳ 检查更新」或查看「更新中心」）；发现更高版本时自动下载，用 SHA-256 校验，校验通过后提示「新版本已就绪 · 点此重启更新」，点击后 `ota-boot.js` 用缓存的新版 HTML 替换当前页；就算不点，下次打开也会自动用新版。离线/网络失败/清单损坏/校验不过都不会影响旧版运行。新版若启动中途失败会被记成坏版本并自动回退旧文件。
- **更新说明**：每次发布在 `manifest.json` 里可写 `notes`，更新中心会显示这次新增/调整了什么。
- **更新源（已配置）**：本仓库的 `src/ota-config.json` 已指向 GitHub Pages：`https://huang-dev-lab.github.io/starloop-rush/ota/manifest.json`。每次构建出的 `StarloopRush.html` 都会自动联网检查这个清单。若把 `manifest_url` 清空，游戏就完全离线，只在「更新中心」显示「还没有配置更新源」，不发任何网络请求。
- **以后发新版**：改版本号，用发布脚本生成新版 HTML 和清单，再上传同目录的 `manifest.json` 与 `game.html` 即可（服务器上覆盖同名文件，旧客户端下次打开就会检测到）：

```bat
cd 星环疾驰
python release\ota-server\build_release.py --version 1.1.1 --manifest-url https://huang-dev-lab.github.io/starloop-rush/ota/manifest.json
```

  生成结果在 `release\ota-server\site\`：`manifest.json` + `game.html`。把这个 `site` 目录里的内容推送到仓库的 `gh-pages` 分支的 `ota/` 目录（同时 `python src/build.py` 重新构建根目录下的 `StarloopRush.html` 并推送 `main`），旧客户端下次打开就会自动升级。`--note "更新说明"` 可追加说明；也可以编辑 `src/ota-config.json`（`version` 必须是 `X.Y.Z` 且每次递增、`manifest_url` 清单地址、`auto_download` 是否自动下载、`check_on_start` 是否启动检查、`notes` 默认更新说明）。
- **清单格式**（`manifest.json`）：`{ "schema": 1, "version": "1.1.1", "url": "game.html", "sha256": "...", "size": 720333, "notes": ["..."] }`；`url` 可以是相对清单地址的路径。托管静态站点需要允许跨域读取（GitHub Pages、对象存储/CDN 的静态站一般默认带 `Access-Control-Allow-Origin: *`；本地测试用 `release\ota-server\local_test_server.py`）。
- **本地模拟/验证**：`tests\ota_e2e\` 与 `file_ota_test.mjs` 记录了完整本地回归（1.1.0→1.1.1→1.1.2，SHA-256 失败提示与回退，HTTP 和 `file://` 两种入口，更新后存档保留）。它只是开发测试，不参与正式游戏。

## 操作

| 操作 | 按键 |
| --- | --- |
| 向左 / 向右变道 | `A` / `D` 或 `←` / `→` |
| 跳跃（越过红色路障） | `W` / `↑` / `空格` |
| 滑铲（冲过紫色光门） | `S` / `↓` |
| 暂停 / 继续 | `P` / `Esc` 或暂停按钮 |
| 静音 / 恢复 | `M` 或右上角「声音」按钮 |
| 切换深色 / 浅色主题 | 右上角原版日月开关，游戏中 HUD 右上角的小开关也可切换 |
- 浅色模式下，首页的「星环疾驰」标题使用明亮的蓝/粉渐变且去掉了黑色描边与投影；深色模式页面背景是深色遮罩，浅色模式页面背景是朦胧的白色日间遮罩。

- 游玩时左下角有常驻按键提示（变道 / 跳跃 / 滑铲），右上角也有暂停、主题与护盾/星尘显示。
- 窄屏设备会显示触控按钮；建议在电脑上用键盘游玩。

## 新用户新手教程（带剧情）

新注册并登录的账号会自动弹出「新兵训练计划」故事：星环失控，新注册的飞行员成为离发射台最近的人，导航 AI「露娜」带你完成 5 项基础训练：

1. 校准航道：左右变道各一次；
2. 越过残骸：跳过红色路障；
3. 穿过光门：滑铲通过紫色光门；
4. 闪避石碑：躲开暗色石碑；
5. 收集星能：吃到星屑/水晶。

完成训练奖励 **50 星尘** 并获得航行许可，随后可直接开始第一局正式游戏。训练中不会真的坠毁，失败可原地重试；也可以点击「先跳过教程，直接进基地」。新手剧情只在首次注册/首次登录且从未飞过时自动出现；之后想重看，可去「操作说明 → 重看新手教程」（奖励只发一次）。

## 游戏内容

- **跑酷**：自动前进，速度渐增；躲避石块/路障/光门，吃星屑和水晶，连击加分，绿色护盾可抵挡撞击，拾取磁铁吸星能。
- **皮肤商城**：20 款飞船皮肤（含 3 款隐藏款），3D 实时预览可拖动旋转、查看价格与详情；用星尘购买后永久拥有。隐藏款在未获得时只显示 `???` 与问号图标，抽到后才会露出真面目。
- **星环盲盒**：3 个主题盲盒（梦幻星海 / 深空幻想 / 霓虹夜市），每个主题含 4 款主题皮肤 + 1 款隐藏款，另会抽到「下次一定」星光安慰奖（50% 左右概率，返还少量星尘）。单抽 60 星尘、十连 540 星尘且保底史诗以上；每盒每次抽中隐藏款概率为 2%（平均 50 抽出一个，纯概率非保底）；重复皮肤自动返还星尘，可查看奖池与概率。
- **抽盒动画**：抽盒时会先出现星环光门，蓝白→普通/安慰奖、亮蓝→稀有、紫→史诗、金→传说、虹彩→隐藏款（预告颜色）；隐藏款有彩虹星环、专属光束和金色揭晓动画，点击「继续」才会出现结果。
- **星尘与机库**：每局结算星尘；「机库升级」提升引擎、护盾、磁吸等级，最高分别为 8/3/4 级。
- **个人主页**：可修改昵称、头像（11 款 emoji 或上传自己的图片，原图 ≤ 8MB，自动居中裁剪并压缩到 512×512；上传后不再垫蓝粉渐变底）、80 字以内的个性签名、最多 3 个个性标签；左侧有「个人信息 / 衣架 / 飞行档案」三个标签页，其中「衣架」是皮肤衣柜。
- **个人背景音乐**：在个人信息里可以上传自己的音乐（MP3/WAV/OGG/M4A/FLAC 等，≤ 32MB），打开个人主页时循环播放；可一键恢复默认歌曲「星河衣橱」。上传的音乐保存在浏览器 IndexedDB 媒体库 `starloop_rush_media_v1` 中，随账号导出的 JSON 一起备份。
- **衣架**：展示已拥有皮肤，3D 预览并一键装备；当前装备的皮肤会立刻应用到游戏中。
- **飞行档案**：已从首页移入个人主页，查看称号/军衔、最高得分、最远距离、累计飞行、累计里程、收集星能、累计星尘与 8 项成就（已解锁/未解锁）。
- **账号与存档**：本地注册/登录，密码加盐哈希；每次游玩自动保存。
- **深色 / 浅色主题**：右上角是官方开源原版动画开关，浅色主题有完整的浅蓝日间配色（首页、登录、弹窗、商城、盲盒、个人主页等），选择会记住。
- **音乐与音效**：WebAudio 实时合成的 5 首场景配乐（首页轻快的 C 大调「晴空漫游」/ 游戏极速脉冲 / 商城霓虹橱窗 / 盲盒开盒惊喜 / 个人主页星河衣橱），打开相应界面会自动切歌；音效比旧版更响、做了限幅保护；音量可在右上角或暂停面板用滑块调节（0~100%），设置会保存。

## 音量与音乐说明

- 右上角有音量滑块与静音按钮，默认 80%，拖动实时生效。
- 音效在旧版基础上提高了约 1.55 倍增益并带软限幅；音乐各声部与主增益也整体调高。
- 浏览器自动播放策略要求先点击页面或按一次键后才会有声音。
- 场景音乐在打开商城/盲盒/个人主页/进入游戏时自动切换，关闭弹窗或返回首页恢复。
- 个人主页支持上传自己的背景音乐（≤ 32MB，存在 IndexedDB 中）；上传头像支持 ≤ 8MB 的原图并自动压缩，不再受旧版 250KB / 1.5MB 的小限制。导出账号 JSON 时会把头像与音乐一并嵌入，换浏览器也能带走。

## 账号与 JSON 存档

- 账号、进度、设置保存在当前浏览器的 `localStorage` 中（键名 `starloop_rush_db_v1`），不会上传到任何地方。上传的个人主页音乐会存入 IndexedDB `starloop_rush_media_v1`，导出 JSON 时会把媒体转成 data URL 一起写入，确保备份完整。
- 密码只保存为本机加盐哈希；这是本地离线小游戏的防误操作，**不要使用你的真实密码**。
- 「账号与存档」面板可以：注册 / 登录 / 退出，导出 JSON 备份，导入 JSON 存档。
- 清除浏览器站点数据会清掉本地账号，请先导出备份。
- 所有账号和进度也可由管理员在管理后台统一导出 / 导入为 JSON 文件。

## 管理员后台

入口：首页或登录界面右上角「🛡️ 管理」。默认管理员：

- 账号：`admin`（固定，不需要输入账号）
- 默认密码：`123456`（首次使用后可在后台内修改，修改后默认密码失效）

进入后可以：

- 查看所有玩家数据与总体统计（玩家数、当前登录、星尘总量、全场最高分、累计飞行/徽章、机库升级总等级）；
- 修改任意玩家的星尘、最高分、最远距离、飞行次数、三项升级等数据；
- 删除单个玩家；
- 清除所有玩家的机库升级/道具（保留账号、星尘、记录、徽章）；
- 导出所有玩家数据为 JSON（不包含管理员密码）；
- 追加导入（只加入不存在的玩家，已有玩家数据不动，避免误覆盖）；
- 覆盖导入（先清空现有全部玩家，再导入文件中的玩家）；
- 删除所有玩家数据；
- 修改管理员密码。

所有修改、删除、导入、清除类操作都会弹出二次确认（删除全部有进度条倒计时确认），覆盖导入会先显示玩家数量变化再由你确认。**重要操作前建议先导出备份。** 为了降低误操作，管理后台已不再提供“新增玩家数据”，首页的飞行档案入口也已移到个人主页。

> 本地版管理员没有服务器鉴权；它只是本机数据管理工具，请保护好你设备上的浏览器数据。换电脑/换浏览器不会同步账号或管理员密码，请通过 JSON 导出迁移。

## B站 Toy 专用版（应援任务）

`release/bilibili-toy/index.html` 是专门给 B站 Toy 投递用的版本（`发布/StarloopRush-bilibili-toy.zip` 是打包好的 zip）。它和离线版共用全部玩法和存档格式，只额外多了一套「应援任务」桥接；原版离线 HTML 不包含这部分代码，也不加载任何外部脚本。

- **打开即见**：在 B站 Toy 环境里打开游戏，会自动全屏显示「星环应援计划」大厅（不用先登录本地账号）。左半上半是本次应援视频的封面，下半是视频标题和 UP 主头像、昵称、签名；右半是四项应援任务。可以点「进入游戏，稍后再应援」先玩一局，或点 × 关闭；之后随时点首页的「💖 B站应援任务」按钮再打开。已经完成的应援状态会保留，不会重复弹打扰。
- **四项应援任务**（图标取自 B站官方视频页的关注/点赞/投币/收藏内联 SVG；只读取你真实的 B站 互动状态，不会替你自动点赞/投币/收藏）：
  1. **关注作者**：解锁 Toy 限定飞船「应援领航」（粉蓝星形舰体，出现在皮肤商城里，可预览、可装备）；
  2. **点赞视频**：永久开局护盾 +1；
  3. **投币支持**：永久结算星尘收益 +20%；
  4. **收藏视频**：永久磁吸范围 +1.2；
  5. 四项全部达成：称号「星环应援舰长」并额外奖励 ✦200 星尘。
- **怎么应援**：全屏大厅左下角点「▶ 去视频应援」会通过 Toy SDK 打开你的应援视频页；去关注作者、点赞、投币、收藏后，回到 Toy 点「🔄 检查应援进度」即可自动发奖。也可以先完成应援、注册/登录本地账号，奖励会自动补发到账号。也可以手动在 B站 操作后回来检查。
- **视频与作者信息**：通过官方 SDK 的 `getAuthorVideoRange` 取视频、`getAuthorProfile` 取 UP 主头像/昵称/签名。`src/toy.js` 顶部 `TARGET_BVID` 留空时会自动取作者最新的公开视频作为应援视频；也可以填成固定视频 BV 号（例如 `BV1xxxxxxxxx`）。请确保账号下至少有一条公开视频，否则显示占位封面并提示暂无可应援视频（仍可进入游戏）。
- **奖励和进度**只保存在当前浏览器：应援记录在 localStorage 的 `starloop_rush_toy_v1`，皮肤/护盾/星尘加到本机该账号的存档里，不会上传到 B站 服务器；换设备/清浏览器数据后会重新开始。Toy 版不调用云存储接口。
- **横屏**：Toy 版沿用之前的手机适配：竖屏时显示“请横过来”的提示，手动横屏后即可游玩，保留触控方向键与跳跃/滑铲键。
- **本地预览**：直接双击 `release/bilibili-toy/index.html` 时没有 `window.toy`，不会弹应援窗口，可以当普通离线版试玩（但打包时 HTML 里引用了 B站 官方 SDK 地址）。`tests/toy_mock.html` 是带模拟 SDK 的开发测试页，不随发布包上传。
- **隐藏管理入口**：Toy 版隐藏了本地「管理」按钮，避免在公开环境里露出本机管理后台。

重新构建 Toy 版：`python src/build.py --toy`，然后压缩 `release/bilibili-toy/index.html` 为 `发布/StarloopRush-bilibili-toy.zip`（zip 顶层就是 index.html）。Toy 版实际与 B站 交互时加载官方 SDK：`https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js`；离线原版不需要这个文件。发布到 B站 Toy 前请先在 Toy 后台确认已通过发布权限审核。

## 文件结构

```
星环疾驰/
├── StarloopRush.html          ← 公版网页（默认中文 + OTA），全部 CSS/JS/图标都内联，双击开玩
├── StarloopRush-Portable.bat  ← Windows 单脚本：内嵌磁盘更新 + 独立 Edge 配置启动（无需 .ps1 / exe）
├── StarloopRush.apk           ← Android APK（Flutter WebView 离线壳，内置同一份公版 HTML）
├── StarloopRush-Intro.html    ← 给同学看的单文件图文介绍（玩法、截图、电脑/网页/手机入口、上手指南）
├── 使用说明.txt               ← 上手指南（公版网页、Windows exe、Android APK）
├── StarloopRush.ico      ← Windows 图标（桌面也放了一份）
├── README.md        ← 开发与完整说明（同学不用打开，看上面的介绍 HTML 即可）
├── src/
│   ├── style.css / body.html / audio.js / i18n.js / browser-guard.js / skins.js / data.js / gl.js / game.js
│   ├── toy.css / toy.js ← B站 Toy 应援任务层（仅 --toy 构建注入）
│   ├── ota.js / ota-boot.js / ota.css / ota-config.json ← 原版单文件 OTA 客户端（Toy 版不注入）
│   ├── vendor/day-night-toggle-4.0.js、LICENSE + day.png、night.png ← 开源昼夜切换按钮
│   ├── build.py      ← 合并构建：默认公版；`--toy` 输出 release/bilibili-toy/index.html
│   ├── intro_template.html / build_intro.py ← 生成 StarloopRush-Intro.html（无损嵌入原分辨率截图与原版图标）
│   ├── icon.svg / make_icon.py ← 图标绘制与 ICO 生成
├── android_app/      ← Flutter Android WebView 壳源码（pubspec、lib/main.dart、android/、assets/），flutter build apk --release
├── share/            ← 发给同学的电脑端 / 手机端文件夹与 zip（全平台同步构建）
├── release/bilibili-toy/index.html ← B站 Toy 版（含应援任务）；同目录压缩包为待上传 zip
├── release/ota-server/ ← build_release.py（生成版本清单+game.html）、local_test_server.py（带CORS）；GitHub Pages 的 gh-pages 分支托管 `ota/manifest.json` 与 `ota/game.html`
├── tests/             ← 自测截图、mock SDK 测试页（不随发布包上传）
└── previews/             ← 界面截图
```

修改源码后重新构建：在项目目录执行 `python src/build.py`。
修改介绍页模板或截图后重新生成：`python src/build_intro.py`（需要 Pillow）。

## 隐私与安全提醒

- 离线游玩不依赖网络、无第三方 CDN、不加载远程脚本。原版仅在 `src/ota-config.json` 配置了 `manifest_url` 时请求该更新源（获取版本清单和 HTTPS 更新包）；Toy 版不含 OTA 代码。更新源请只填写你信任的 HTTPS 地址。
- 账号数据、管理员密码都只保存在当前浏览器的 localStorage，上传的个人音乐在 IndexedDB，导出的 JSON 文件由你自己保管。
- 网页标签栏图标（favicon）是内联的 PNG；Windows 桌面上的 `StarloopRush.ico` 可用作快捷方式图标。

## 开源协议

本项目以 [MIT License](LICENSE) 开源，© 2026 黄帅钧（huang-dev-lab）· 星环疾驰 STARLOOP RUSH。`src/vendor/` 中的昼夜切换按钮来自 [Xiumuzaidiao/Day-night-toggle-button](https://github.com/Xiumuzaidiao/Day-night-toggle-button)，遵循其自带的 ISC 协议（见 `src/vendor/LICENSE`）。网页、Windows 单脚本、Android APK、介绍页、GitHub Pages 门户和 README 均统一保留“© 2026 黄帅钧（huang-dev-lab）· 星环疾驰 STARLOOP RUSH”署名。
