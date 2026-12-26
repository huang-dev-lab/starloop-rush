/* 星环疾驰 · OTA 更新中心（仅原版网页构建使用；由 build.py 内联）。
   更新包是一份新的单 HTML；经 SHA-256 校验后缓存在 localStorage，由 head 中的 ota-boot.js
   在下次打开时无感替换旧页面。失败、离线、缓存损坏都不会阻止旧版本继续离线游玩。 */
(function () {
  'use strict';
  var VERSION = String(window.__STARLOOP_VERSION__ || '0.0.0');
  var cfg = Object.assign({ manifestUrl: '', autoDownload: true, checkOnStart: true }, window.__STARLOOP_OTA_CONFIG__ || {});
  var K = {
    html: 'starloop_rush_ota_html_v1',
    meta: 'starloop_rush_ota_meta_v1',
    loaded: 'starloop_rush_ota_loaded_v1',
    attempt: 'starloop_rush_ota_attempt_v1',
    bad: 'starloop_rush_ota_bad_v1',
    booted: 'starloop_rush_ota_booted_v1',
    just: 'starloop_rush_ota_just_booted_v1',
    seen: 'starloop_rush_ota_seen_v1'
  };
  var MAX_HTML_BYTES = 32 * 1024 * 1024;
  var $ = function (id) { return document.getElementById(id); };
  var state = {
    status: 'idle', latestVersion: '', notes: [], detail: '', progress: 0,
    retryDownload: false, manifestUrl: String(cfg.manifestUrl || '')
  };
  var updateInfo = null;
  var checking = false;
  var downloading = false;
  var bootedFromCache = false;
  var bannerMode = null;
  var bannerUntil = 0;
  var lastPercentDrawn = -1;

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { localStorage.setItem(k, v); }
  function parse(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function cmp(a, b) {
    var pa = String(a || '').replace(/^v/i, '').split('-')[0].split('.').map(function (x) { var n = parseInt(x, 10); return isNaN(n) ? 0 : n; });
    var pb = String(b || '').replace(/^v/i, '').split('-')[0].split('.').map(function (x) { var n = parseInt(x, 10); return isNaN(n) ? 0 : n; });
    for (var i = 0; i < 3; i++) { var d = (pa[i] || 0) - (pb[i] || 0); if (d) return d > 0 ? 1 : -1; }
    return 0;
  }
  function formatBytes(n) {
    if (!isFinite(n) || n <= 0) return '—';
    if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MB';
    return Math.round(n / 1024) + ' KB';
  }
  function userError(msg) { var e = new Error(msg); e.userMessage = msg; return e; }
  function friendlyError(err) {
    if (!err) return '未知错误';
    if (err.userMessage) return err.userMessage;
    if (err.name === 'AbortError') return '请求超时了，检查一下网络再试试。';
    if (err && /Failed to fetch|NetworkError|Load failed/i.test(String(err.message || ''))) return '连不上更新服务器（网络不可用，或者服务器没有允许跨域访问）。';
    return String(err.message || err);
  }
  function validMetaShape(m) {
    return !!(m && typeof m === 'object' && typeof m.version === 'string' && /^\d+\.\d+\.\d+$/.test(m.version)
      && typeof m.sha256 === 'string' && /^[0-9a-f]{64}$/i.test(m.sha256)
      && Number.isInteger(m.size) && m.size > 10000 && m.size <= MAX_HTML_BYTES);
  }
  function clearCache() {
    try {
      localStorage.removeItem(K.html); localStorage.removeItem(K.meta);
      localStorage.removeItem(K.attempt); localStorage.removeItem(K.booted);
      try { sessionStorage.removeItem(K.just); } catch (_) {}
    } catch (e) {}
  }
  function readCacheMeta() {
    var m = parse(read(K.meta));
    return validMetaShape(m) ? m : null;
  }

  /* ---------- 构建 OTA DOM（不依赖游戏内部函数，独立运行） ---------- */
  function buildUI() {
    if ($('otaModal')) return;
    document.body.insertAdjacentHTML('beforeend', [
      '<button id="otaBanner" class="ota-banner hidden" type="button" aria-live="polite">',
      '  <span class="ota-banner-icon" id="otaBannerIcon">⬆</span>',
      '  <span class="ota-banner-text" id="otaBannerText"></span>',
      '  <span class="ota-banner-cta" id="otaBannerCta"></span>',
      '</button>',
      '<div id="otaModal" class="modal-layer ota-layer hidden" role="dialog" aria-modal="true" aria-labelledby="otaTitle">',
      '  <div class="modal-card ota-card">',
      '    <button class="modal-close" id="otaCloseBtn" type="button" aria-label="关闭">✕</button>',
      '    <div class="modal-head"><h2 id="otaTitle">🛰️ 更新中心</h2><span class="balance-pill" id="otaPackBadge">单文件升级</span></div>',
      '    <p class="ota-desc">星环疾驰会自动检查新版本。下载并校验通过后，下次打开游戏就会自动用上新版。</p>',
      '    <div class="ota-version-row">',
      '      <div class="ota-vbox"><small>当前版本</small><b id="otaCurrentVer">v' + VERSION + '</b></div>',
      '      <div class="ota-arrow">→</div>',
      '      <div class="ota-vbox new" id="otaLatestBox"><small>最新版本</small><b id="otaLatestVer">—</b></div>',
      '    </div>',
      '    <div class="ota-status" id="otaStatusBox"><span class="ota-status-icon" id="otaStatusIcon">🛰️</span><div class="ota-status-main"><b class="ota-status-title" id="otaStatusTitle">更新中心</b><p class="ota-status-detail" id="otaStatusDetail"></p></div></div>',
      '    <div id="otaProgressWrap" class="ota-progress-wrap hidden"><div class="ota-progress-bar"><i id="otaProgressFill" class="ota-progress-fill"></i></div><span id="otaProgressText" class="ota-progress-text">0%</span></div>',
      '    <div id="otaNotesBox" class="ota-notes hidden"><div class="subhead">✨ 本次更新内容</div><ul id="otaNotesList"></ul></div>',
      '    <div class="ota-actions">',
      '      <button id="otaCheckBtn" class="soft-btn" type="button">🔄 检查更新</button>',
      '      <button id="otaDownloadBtn" class="soft-btn primary hidden" type="button">⬇️ 立即下载</button>',
      '      <button id="otaApplyBtn" class="cta-btn hidden" type="button">🚀 立即重启并更新</button>',
      '      <button id="otaLaterBtn" class="soft-btn" type="button">关闭</button>',
      '    </div>',
      '    <p class="ota-hint">更新只会替换游戏本体，账号、存档、皮肤和本地音乐会保留。离线时旧版照样能玩；请只填写你信任的 HTTPS 更新源。</p>',
      '  </div>',
      '</div>'
    ].join('\n'));
  }

  function setBanner(mode, icon, text, cta, timeoutMs) {
    bannerMode = mode;
    bannerUntil = timeoutMs ? Date.now() + timeoutMs : 0;
    var b = $('otaBanner'); if (!b) return;
    $('otaBannerIcon').textContent = icon;
    $('otaBannerText').textContent = text;
    $('otaBannerCta').textContent = cta || '';
    b.classList.toggle('updated', mode === 'success');
    b.classList.remove('hidden');
    b.dataset.mode = mode;
  }
  function syncBanner() {
    var b = $('otaBanner'); if (!b) return;
    if (bannerMode === 'success' && bannerUntil && Date.now() > bannerUntil) bannerMode = null;
    if (bannerMode === 'ready') {
      if (state.status !== 'ready') bannerMode = null;
      else if (state.latestVersion) {
        $('otaBannerText').textContent = '新版本 v' + state.latestVersion + ' 已就绪';
        $('otaBannerCta').textContent = '点此重启更新';
      }
    }
    if (!bannerMode) { b.classList.add('hidden'); return; }
    var modalOpen = $('otaModal') && !$('otaModal').classList.contains('hidden');
    var landing = (document.body.dataset.state === 'landing' || !document.body.dataset.state);
    if (modalOpen || !landing) { b.classList.add('hidden'); return; }
    b.classList.remove('hidden');
  }

  function updateFooter() {
    var btn = $('otaFootBtn'); if (!btn) return;
    var ready = state.status === 'ready';
    var text = '⟳ 检查更新';
    if (state.status === 'checking') text = '⏳ 检查更新中…';
    else if (state.status === 'downloading') text = '⬇️ 正在下载 v' + state.latestVersion + ' · ' + Math.round(state.progress * 100) + '%';
    else if (ready) text = '✨ 新版本 v' + state.latestVersion + ' 已就绪';
    else if (state.status === 'bad') text = '⟳ 检查更新';
    btn.textContent = text;
    btn.classList.toggle('ready', ready);
    btn.title = '当前版本 v' + VERSION + ' · 点击打开更新中心';
  }

  function statusDisplay() {
    var status = state.status;
    if (status === 'checking') return ['info', '⏳', '正在检查更新…', state.detail || '正在连接更新服务器…'];
    if (status === 'unconfigured') return ['warn', '⚙️', '还没有配置更新源', '开发者还没有填写版本清单地址（src/ota-config.json 里的 manifest_url）。配置并重新打包后，游戏就会自动检查更新；现在的离线功能一切正常。'];
    if (status === 'uptodate') return ['success', '✅', '已经是最新版本', state.detail || ('当前 v' + VERSION + ' 就是最新发布，放心玩吧！')];
    if (status === 'available') return ['info', '✨', '发现新版本 v' + state.latestVersion, state.detail || ('新版本大小 ' + formatBytes(updateInfo ? updateInfo.size : 0) + '，正在准备下载…')];
    if (status === 'downloading') return ['info', '⬇️', '正在下载新版本 v' + state.latestVersion + '…', '下载很快完成，别关掉页面哦。'];
    if (status === 'ready') return ['success', '🎉', '新版本 v' + state.latestVersion + ' 已就绪', state.detail || '新版本已经下载并通过校验。下次打开游戏会自动用上新版，也可以现在点「立即重启并更新」。'];
    if (status === 'error') return ['error', '⚠️', state.latestVersion && cmp(state.latestVersion, VERSION) > 0 ? ('新版本 v' + state.latestVersion + ' 没有下载成功') : '这次没有检查成功', state.detail || '请稍后再试。'];
    if (status === 'bad') return ['error', '🩹', '已自动跳过有问题的版本', state.detail || '上次的新版没有正常启动，已经自动回到当前版本。等开发者发布更新版本号即可。'];
    return ['info', '🛰️', '自动更新已就绪', '当前版本 v' + VERSION + '。' + (hasManifest() ? '点「检查更新」看看有没有新版本。' : '更新源尚未配置。')];
  }

  function renderProgress() {
    var pct = Math.max(0, Math.min(100, Math.round(state.progress * 100)));
    if ($('otaProgressFill')) $('otaProgressFill').style.width = pct + '%';
    if ($('otaProgressText')) $('otaProgressText').textContent = pct + '%';
    if (state.status === 'downloading' && lastPercentDrawn !== pct) { lastPercentDrawn = pct; updateFooter(); }
  }

  function render() {
    if (!$('otaModal')) return;
    var d = statusDisplay();
    $('otaCurrentVer').textContent = 'v' + VERSION;
    $('otaLatestVer').textContent = state.latestVersion ? 'v' + state.latestVersion : '—';
    $('otaLatestBox').classList.toggle('has-new', !!state.latestVersion && cmp(state.latestVersion, VERSION) > 0);
    $('otaStatusBox').className = 'ota-status ' + d[0];
    $('otaStatusIcon').textContent = d[1];
    $('otaStatusTitle').textContent = d[2];
    $('otaStatusDetail').textContent = d[3];
    var busy = checking || downloading;
    $('otaProgressWrap').classList.toggle('hidden', state.status !== 'downloading');
    if (state.status === 'downloading') renderProgress();
    var showNotes = !!(state.notes && state.notes.length && ['available', 'downloading', 'ready'].indexOf(state.status) !== -1);
    $('otaNotesBox').classList.toggle('hidden', !showNotes);
    if (showNotes) {
      var ul = $('otaNotesList'); ul.textContent = '';
      state.notes.forEach(function (line) { var li = document.createElement('li'); li.textContent = line; ul.appendChild(li); });
    }
    var canDownload = !!updateInfo && (state.status === 'available' || (state.status === 'error' && state.retryDownload));
    $('otaDownloadBtn').classList.toggle('hidden', !canDownload);
    $('otaDownloadBtn').textContent = state.retryDownload ? '⬇️ 重新下载' : '⬇️ 立即下载';
    $('otaDownloadBtn').disabled = busy;
    $('otaApplyBtn').classList.toggle('hidden', state.status !== 'ready');
    $('otaApplyBtn').disabled = busy;
    $('otaCheckBtn').disabled = busy || !hasManifest();
    $('otaCheckBtn').textContent = checking ? '⏳ 检查中…' : '🔄 检查更新';
    $('otaLaterBtn').textContent = state.status === 'ready' ? '稍后更新' : '关闭';
    updateFooter();
    syncBanner();
  }

  function hasManifest() { return /^https?:\/\//i.test(state.manifestUrl || ''); }
  function openModal(autoCheck) {
    var m = $('otaModal'); if (!m) return;
    m.classList.remove('hidden');
    if (!hasManifest() && state.status === 'idle') { state.status = 'unconfigured'; state.detail = ''; }
    render();
    if (autoCheck !== false && hasManifest() && !checking && !downloading && state.status !== 'ready') checkForUpdate(false);
  }
  function closeModal() { if ($('otaModal')) $('otaModal').classList.add('hidden'); syncBanner(); }

  function validateManifest(m, baseUrl) {
    if (!m || typeof m !== 'object') throw userError('版本清单不是合法的 JSON 对象。');
    if (m.schema !== 1) throw userError('版本清单的 schema 不受支持（需要 1）。');
    if (typeof m.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(m.version)) throw userError('版本清单里的 version 格式不对（应该像 1.1.1）。');
    if (typeof m.sha256 !== 'string' || !/^[a-fA-F0-9]{64}$/.test(m.sha256)) throw userError('版本清单缺少正确的 sha256 校验值。');
    var size = Number(m.size);
    if (!Number.isInteger(size) || size < 10000 || size > MAX_HTML_BYTES) throw userError('版本清单里的文件大小不对。');
    var target;
    try { target = new URL(String(m.url || ''), baseUrl).href; } catch (e) { throw userError('版本清单里的下载地址不对。'); }
    if (!/^https?:\/\//i.test(target)) throw userError('更新下载地址必须是 http(s) 链接。');
    if (target.length > 2048) throw userError('更新下载地址太长了。');
    var notes = [];
    if (Array.isArray(m.notes)) {
      notes = m.notes.filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 20).map(function (x) { return x.slice(0, 300); });
    } else if (typeof m.notes === 'string' && m.notes.trim()) notes = [m.notes.slice(0, 500)];
    return { version: m.version, url: target, sha256: m.sha256.toLowerCase(), size: size, notes: notes };
  }
  function withCacheBust(url) {
    try { var u = new URL(url, location.href); u.searchParams.set('_ota', String(Date.now())); return u.href; } catch (e) { return url + (url.indexOf('?') === -1 ? '?' : '&') + '_ota=' + Date.now(); }
  }
  async function fetchWithTimeout(url, opts, ms) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, ms);
    try {
      opts = Object.assign({ cache: 'no-store', credentials: 'omit', signal: ctrl.signal }, opts || {});
      return await fetch(url, opts);
    } finally { clearTimeout(timer); }
  }

  async function checkForUpdate(manual) {
    if (checking || downloading) return false;
    if (!hasManifest()) {
      state.status = 'unconfigured'; state.detail = ''; render(); return false;
    }
    checking = true; state.retryDownload = false; state.status = 'checking'; state.detail = '正在连接更新服务器…'; render();
    try {
      var res = await fetchWithTimeout(withCacheBust(state.manifestUrl), { headers: { 'Accept': 'application/json' } }, 12000);
      if (!res.ok) throw userError('更新服务器返回了 HTTP ' + res.status + '。');
      var raw;
      try { raw = await res.json(); } catch (e) { throw userError('版本清单不是合法的 JSON。'); }
      var info = validateManifest(raw, state.manifestUrl);
      if (read(K.bad) === info.version) {
        state.latestVersion = info.version; state.notes = info.notes; state.status = 'bad'; state.detail = '新版本 v' + info.version + ' 上次启动失败，已自动跳过。请等开发者发布更高版本号。'; render(); return false;
      }
      if (cmp(info.version, VERSION) <= 0) {
        state.status = 'uptodate'; state.latestVersion = info.version; state.notes = []; state.detail = '当前 v' + VERSION + ' 就是最新发布，放心玩吧！'; render(); return true;
      }
      if (state.status === 'ready' && state.latestVersion === info.version && read(K.html)) {
        state.notes = info.notes;
        state.detail = '新版本已经下载并通过 SHA-256 校验，下次打开会自动用上新版，也可以现在点「立即重启并更新」。';
        render(); return true;
      }
      updateInfo = info;
      state.latestVersion = info.version; state.notes = info.notes; state.status = 'available';
      state.detail = '新版本大小 ' + formatBytes(info.size) + '，正在准备下载…'; render();
      if (cfg.autoDownload) {
        checking = false;
        var ok = await downloadUpdate();
        return ok;
      }
      return true;
    } catch (err) {
      state.status = 'error'; state.detail = '检查更新失败：' + friendlyError(err); state.retryDownload = false; render(); return false;
    } finally {
      checking = false; render();
    }
  }

  async function downloadUpdate() {
    if (downloading) return false;
    if (!updateInfo || cmp(updateInfo.version, VERSION) <= 0) {
      state.status = 'error'; state.detail = '还没有可用的版本信息，请先点「检查更新」。'; state.retryDownload = false; render(); return false;
    }
    var info = updateInfo;
    downloading = true; state.status = 'downloading'; state.progress = 0; state.retryDownload = false; lastPercentDrawn = 0; state.detail = '正在下载新版本 v' + info.version + '…'; render();
    try {
      var res = await fetchWithTimeout(info.url, {}, 45000);
      if (!res.ok) throw userError('下载服务器返回了 HTTP ' + res.status + '。');
      var expected = info.size;
      var buf;
      if (res.body && res.body.getReader) {
        var reader = res.body.getReader();
        var chunks = []; var received = 0;
        while (true) {
          var part = await reader.read();
          if (part.done) break;
          if (part.value && part.value.length) {
            chunks.push(part.value); received += part.value.length;
            if (received > MAX_HTML_BYTES) { try { reader.cancel(); } catch (e) {} throw userError('更新包比预期大很多，已停止下载。'); }
            state.progress = Math.min(0.995, received / expected);
            if ((Math.round(state.progress * 100)) !== lastPercentDrawn) render();
          }
        }
        buf = new Uint8Array(received); var off = 0;
        for (var i = 0; i < chunks.length; i++) { buf.set(chunks[i], off); off += chunks[i].length; }
      } else {
        var ab = await res.arrayBuffer(); buf = new Uint8Array(ab);
        state.progress = Math.min(0.995, buf.byteLength / expected); render();
      }
      if (buf.byteLength !== expected) throw userError('文件大小不匹配（收到 ' + buf.byteLength + ' 字节，清单写着 ' + expected + ' 字节），更新包可能被截断了。');
      if (!window.crypto || !window.crypto.subtle || !window.crypto.subtle.digest) throw userError('当前浏览器不支持 SHA-256 本地校验，请换新版 Chrome 或 Edge 再试。');
      var digest = await window.crypto.subtle.digest('SHA-256', buf);
      var hex = Array.prototype.map.call(new Uint8Array(digest), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      if (hex !== info.sha256) throw userError('SHA-256 校验失败，更新包可能损坏了，已丢弃。');
      var html;
      try { html = new TextDecoder('utf-8').decode(buf); } catch (e) { html = ''; }
      if (html.indexOf('<!DOCTYPE html>') !== 0 || html.indexOf('name="starloop-ota-boot"') === -1 || html.indexOf('name="starloop-version" content="' + info.version + '"') === -1) {
        throw userError('下载到的不是有效的星环疾驰更新包。');
      }
      var meta = { version: info.version, sha256: info.sha256, size: expected, notes: info.notes, savedAt: Date.now() };
      try {
        localStorage.removeItem(K.attempt);
        write(K.html, html);
        write(K.meta, JSON.stringify(meta));
      } catch (e) {
        try { localStorage.removeItem(K.html); } catch (_) {}
        throw userError('浏览器本地存储空间不足，更新包没能保存（可以清理一下浏览器数据再试）。');
      }
      state.progress = 1; state.status = 'ready'; state.retryDownload = false;
      state.detail = '新版本已经下载并通过 SHA-256 校验，下次打开会自动用上它，或者现在就点「立即重启并更新」。';
      setBanner('ready', '⬆', '新版本 v' + info.version + ' 已就绪', '点此重启更新');
      downloading = false; render(); return true;
    } catch (err) {
      state.status = 'error'; state.retryDownload = true; state.detail = '下载更新失败：' + friendlyError(err); downloading = false; render(); return false;
    }
  }

  function applyNow() {
    var meta = readCacheMeta();
    if (!meta || cmp(meta.version, VERSION) <= 0 || !read(K.html)) {
      state.status = 'error'; state.retryDownload = false; state.detail = '新版本缓存不存在，请重新检查更新。'; render(); return false;
    }
    location.reload();
    return true;
  }

  function bindUI() {
    var foot = $('otaFootBtn');
    if (foot) foot.addEventListener('click', function (e) { e.preventDefault(); openModal(true); });
    $('otaCloseBtn').addEventListener('click', closeModal);
    $('otaLaterBtn').addEventListener('click', closeModal);
    $('otaModal').addEventListener('click', function (e) { if (e.target === $('otaModal')) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('otaModal').classList.contains('hidden')) closeModal(); });
    $('otaCheckBtn').addEventListener('click', function () { checkForUpdate(true); });
    $('otaDownloadBtn').addEventListener('click', function () { downloadUpdate(); });
    $('otaApplyBtn').addEventListener('click', applyNow);
    $('otaBanner').addEventListener('click', function () { openModal(false); });
  }

  function init() {
    buildUI();
    // 记录“新版脚本已经跑到这里”的健康标记，并清掉启动器留下的 attempt。
    try {
      write(K.loaded, JSON.stringify({ version: VERSION, at: Date.now() }));
      var att = parse(read(K.attempt)); if (att && att.version === VERSION) localStorage.removeItem(K.attempt);
      var bad = read(K.bad); if (bad && cmp(VERSION, bad) >= 0) localStorage.removeItem(K.bad);
    } catch (e) {}
    try {
      var just = parse(sessionStorage.getItem(K.just));
      if (just) { sessionStorage.removeItem(K.just); if (just.version === VERSION) bootedFromCache = true; }
    } catch (e) {}
    try { var b = window.__STARLOOP_OTA_BOOT__; if (b && b.fromCache && b.version === VERSION) bootedFromCache = true; } catch (e) {}
    try {
      var booted = parse(read(K.booted));
      if (booted) { localStorage.removeItem(K.booted); if (booted.version === VERSION) bootedFromCache = true; }
    } catch (e) {}
    if (bootedFromCache) { try { window.__STARLOOP_OTA_FROM_CACHE__ = true; } catch (e) {} }

    var meta = readCacheMeta();
    if (meta) {
      var rel = cmp(meta.version, VERSION);
      if (rel < 0 || (rel === 0 && !bootedFromCache)) {
        // 磁盘上的版本已经不低于缓存（或缓存只是旧数据）→ 清掉无用缓存；若正从缓存启动则必须保留。
        clearCache(); meta = null;
      } else if (rel === 0 && bootedFromCache) {
        // 当前运行的正是缓存版本：保留它，否则下一次打开会退回旧磁盘文件。
      } else if (rel > 0) {
        if (read(K.bad) === meta.version) {
          state.status = 'bad'; state.latestVersion = meta.version; state.detail = '新版本 v' + meta.version + ' 上次启动失败，已自动跳过并回到当前版本 v' + VERSION + '。请等开发者发布更高版本号。';
        } else if (read(K.html)) {
          state.status = 'ready'; state.latestVersion = meta.version; state.notes = meta.notes || []; state.detail = '新版本已经下载并通过校验。下次打开游戏会自动用上新版，也可以现在点「立即重启并更新」。';
        }
      }
    }
    bindUI();
    if (state.status === 'ready') setBanner('ready', '⬆', '新版本 v' + state.latestVersion + ' 已就绪', '点此重启更新');
    else if (bootedFromCache) {
      var seen = read(K.seen);
      if (seen !== VERSION) {
        try { write(K.seen, VERSION); } catch (e) {}
        setBanner('success', '✨', '已自动更新到 v' + VERSION, '查看', 5000);
      }
    }
    if (!hasManifest()) { state.status = 'unconfigured'; state.detail = ''; }
    render();
    if (cfg.checkOnStart && hasManifest()) setTimeout(function () { if (state.status !== 'ready') checkForUpdate(false); }, 1400);
    setInterval(syncBanner, 400);
  }

  window.StarloopOTA = {
    version: VERSION,
    keys: K,
    config: cfg,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    isBusy: function () { return checking || downloading; },
    checkForUpdate: checkForUpdate,
    downloadUpdate: downloadUpdate,
    applyNow: applyNow,
    openModal: openModal,
    closeModal: closeModal,
    clearCache: clearCache,
    compareVersion: cmp
  };
  try { init(); } catch (e) { try { console.warn('[星环 OTA] 初始化失败：', e); } catch (_) {} }
})();
