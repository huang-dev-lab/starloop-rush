/* 星环疾驰 · OTA 启动器（由 build.py 内联到 <head>）。
   只做一件事：如果 localStorage 里有一份校验通过、版本更高、且不是已知坏版本的缓存 HTML，
   就在旧页面开始渲染前用它替换当前文档。失败时静默回到原本地文件，绝不影响离线游玩。 */
(function () {
  'use strict';
  try {
    var KEY = {
      html: 'starloop_rush_ota_html_v1',
      meta: 'starloop_rush_ota_meta_v1',
      loaded: 'starloop_rush_ota_loaded_v1',
      attempt: 'starloop_rush_ota_attempt_v1',
      bad: 'starloop_rush_ota_bad_v1',
      booted: 'starloop_rush_ota_booted_v1',
      just: 'starloop_rush_ota_just_booted_v1'
    };
    var current = String(window.__STARLOOP_VERSION__ || '');
    function read(k) { return localStorage.getItem(k); }
    function parse(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }
    function parts(v) { return String(v || '').replace(/^v/i, '').split('-')[0].split('.').map(function (x) { var n = parseInt(x, 10); return isNaN(n) ? 0 : n; }); }
    function cmp(a, b) {
      var x = parts(a), y = parts(b);
      for (var i = 0; i < 3; i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
      return 0;
    }
    var meta = parse(read(KEY.meta));
    if (!meta || typeof meta.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(meta.version)) return;
    if (cmp(meta.version, current) <= 0) return;
    if (read(KEY.bad) === meta.version) return;
    var html = read(KEY.html);
    if (typeof html !== 'string' || html.length < 10000) return;
    if (html.indexOf('name="starloop-ota-boot"') === -1) return;
    if (html.indexOf('name="starloop-version" content="' + meta.version + '"') === -1) return;

    // 崩溃保护：启动前写入 attempt，新版脚本成功执行到 ota.js 时会清除它。
    // 若这里仍看到同一版本的 attempt，说明上一次缓存启动中途失败，把该版本标为坏版本，
    // 本次继续运行磁盘上的旧版，避免无限白屏。
    var attempt = parse(read(KEY.attempt));
    if (attempt && attempt.version === meta.version) {
      localStorage.setItem(KEY.bad, meta.version);
      return;
    }
    localStorage.setItem(KEY.attempt, JSON.stringify({ version: meta.version, at: Date.now() }));
    localStorage.setItem(KEY.booted, JSON.stringify({ version: meta.version, previous: current, at: Date.now() }));
    try { sessionStorage.setItem(KEY.just, JSON.stringify({ version: meta.version, previous: current })); } catch (e) {}
    window.__STARLOOP_OTA_BOOT__ = { fromCache: true, version: meta.version, previousVersion: current };
    document.open();
    document.write(html);
    document.close();
    // document.close() 后新文档的样式与脚本已经解析执行；此时停掉旧文档残余的解析器，
    // 否则旧 body 会被继续追加到新文档后面，造成 landing/authUser 等重复元素（实测 Edge）。
    // 注意不能放在 document.open() 之前，否则会把新文档的解析一起停掉导致白屏。
    try { window.stop(); } catch (e) {}
  } catch (err) {
    try { console.warn('[星环 OTA] 启动缓存更新失败，继续使用当前版本：', err); } catch (e) {}
  }
})();
