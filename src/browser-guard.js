/* 星环疾驰 · 微信 / QQ 内置浏览器提示
 * 只在检测到 QQ、微信内置 WebView 时显示可跳过的提示层，方便用户切到系统浏览器。
 * 普通浏览器、原生 APK WebView 与其他内置浏览器不受影响。 */
(function () {
  'use strict';
  var ua = navigator.userAgent || '';
  var vendor = '';
  if (/MicroMessenger/i.test(ua)) vendor = '微信';
  else if (/(\bQQ\/|V1_AND_SQ_|V1_IPH_SQ_)/i.test(ua)) vendor = 'QQ';
  window.StarloopBrowserGuard = { vendor: vendor || null, version: '1.0.0' };
  if (!vendor) return;

  function boot() {
    if (document.getElementById('starloopBrowserGuard')) return;
    var gate = document.createElement('div');
    gate.id = 'starloopBrowserGuard';
    gate.className = 'bg-gate no-i18n';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-label', '请在浏览器中打开');
    gate.innerHTML =
      '<div class="bg-card">' +
        '<div class="bg-brand"><span class="bg-starlogo" aria-hidden="true">✦</span>STARLOOP RUSH</div>' +
        '<div class="bg-arrow" aria-hidden="true">↗</div>' +
        '<h2>请在浏览器中打开</h2>' +
        '<p class="bg-msg">检测到你正在 <b>' + vendor + '</b> 的内置浏览器里打开。</p>' +
        '<p class="bg-tip">内置浏览器可能会拦截 3D 渲染、本地存档和自动更新。切换到系统浏览器后，所有功能都能正常使用。</p>' +
        '<div class="bg-steps">' +
          '<div><i>1</i><span>点右上角 <b>···</b></span></div>' +
          '<div><i>2</i><span>选「在浏览器打开」或「用默认浏览器打开」</span></div>' +
        '</div>' +
        '<div class="bg-actions">' +
          '<button id="bgCopy" type="button">📋 复制本页链接</button>' +
          '<button id="bgContinue" type="button">仍然尝试进入</button>' +
        '</div>' +
        '<p class="bg-small">本提示只会在 ' + vendor + ' / QQ 的内置浏览器中出现</p>' +
      '</div>';
    (document.body || document.documentElement).appendChild(gate);
    document.documentElement.classList.add('bg-locked');
    requestAnimationFrame(function () { gate.classList.add('show'); });
    var copyBtn = document.getElementById('bgCopy');
    copyBtn.addEventListener('click', function () {
      var link = location.href;
      function done(ok) {
        copyBtn.textContent = ok ? '✓ 已复制，去浏览器粘贴打开' : '请长按地址栏复制链接';
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () { done(true); }, function () { fallback(); });
      } else fallback();
      function fallback() {
        try {
          var ta = document.createElement('textarea');
          ta.value = link; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          var ok = document.execCommand('copy'); document.body.removeChild(ta); done(ok);
        } catch (e) { done(false); }
      }
    });
    document.getElementById('bgContinue').addEventListener('click', function () {
      gate.classList.remove('show');
      document.documentElement.classList.remove('bg-locked');
      setTimeout(function () { if (gate.parentNode) gate.parentNode.removeChild(gate); }, 220);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
