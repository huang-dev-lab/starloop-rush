/* 星环疾驰 · 界面双语层（默认中文，可切换 English）
 * 不修改业务数据：只翻译 DOM 文本与提示属性，并把用户自定义内容排除在外。 */
(function () {
  'use strict';
  var KEY = 'starloop_lang';
  var EN = window.__STARLOOP_EN__ || {};
  var keys = Object.keys(EN).filter(function (k) { return k; }).sort(function (a, b) { return b.length - a.length; });
  var lang = 'zh';
  try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'zh'; } catch (e) {}
  var NO_TRANSLATE = /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|CODE|PRE)$/;
  var USER_IDS = { welcomeName: 1, profileHeroName: 1, profileLoginName: 1, profileBigAvatar: 1, wardrobeOwnerName: 1, saveName: 1, editPlayerName: 1, profileLogin: 1 };
  var originals = new WeakMap();
  var lastOutput = new WeakMap();
  var attrOriginals = new WeakMap();
  var attrLast = new WeakMap();
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var scheduled = false;

  function cleanup(t) {
    return t
      .replace(/，/g, ', ').replace(/。/g, '. ').replace(/！/g, '! ').replace(/？/g, '? ')
      .replace(/：/g, ': ').replace(/；/g, '; ').replace(/、/g, ', ')
      .replace(/（/g, ' (').replace(/）/g, ') ')
      .replace(/[“”「」]/g, '"')
      .replace(/ {2,}/g, ' ').replace(/\s+([,.!?;:])/g, '$1').trim();
  }

  function translateCore(core) {
    if (!/[\u4e00-\u9fff]/.test(core)) return core;
    if (Object.prototype.hasOwnProperty.call(EN, core)) return EN[core];
    var t = core.replace(/(\d[\d,]*)\s*次/g, '$1×');
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k.length < 2 && k !== '星' && k !== '或') continue;
      if (t.indexOf(k) >= 0) t = t.split(k).join(EN[k]);
    }
    return cleanup(t);
  }

  function translate(s) {
    if (lang === 'zh' || !s || !/[\u4e00-\u9fff]/.test(s)) return s;
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m) return s;
    var core = m[2];
    if (!core) return s;
    var out = translateCore(core);
    if (out === core) return s;
    return m[1] + out + m[3];
  }

  function skipNode(parent) {
    if (!parent || parent.nodeType !== 1) return true;
    if (NO_TRANSLATE.test(parent.tagName)) return true;
    if (parent.id && USER_IDS[parent.id]) return true;
    if (parent.closest && parent.closest('[data-no-i18n], .no-i18n')) return true;
    return false;
  }

  function walkNode(node) {
    if (node.nodeType === 3) {
      var parent = node.parentNode;
      if (skipNode(parent)) return;
      var cur = node.nodeValue;
      var src = originals.get(node);
      var prevOut = lastOutput.get(node);
      if (src === undefined || cur !== prevOut) { src = cur; originals.set(node, src); }
      var next = translate(src);
      if (next !== cur) node.nodeValue = next;
      lastOutput.set(node, next);
      return;
    }
    if (node.nodeType !== 1) return;
    if (skipNode(node)) return;
    for (var a = 0; a < ATTRS.length; a++) {
      var name = ATTRS[a];
      if (!node.hasAttribute(name)) continue;
      var curA = node.getAttribute(name);
      var map = attrOriginals.get(node);
      var lastMap = attrLast.get(node);
      if (!map) { map = {}; attrOriginals.set(node, map); lastMap = {}; attrLast.set(node, lastMap); }
      var srcA = map[name];
      if (srcA === undefined || curA !== lastMap[name]) { srcA = curA; map[name] = srcA; }
      var nextA = translate(srcA);
      if (nextA !== curA) node.setAttribute(name, nextA);
      lastMap[name] = nextA;
    }
    for (var c = node.firstChild; c; c = c.nextSibling) walkNode(c);
  }

  function apply() {
    scheduled = false;
    if (document.documentElement) document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    if (!document.body) return;
    walkNode(document.body);
    var titleBase = '星环疾驰 · STARLOOP RUSH';
    document.title = lang === 'zh' ? titleBase : 'STARLOOP RUSH — Single-File 3D Neon Runner';
    var btns = document.querySelectorAll('[data-lang]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-lang') === lang;
      btns[i].classList.toggle('is-on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    (window.requestAnimationFrame || window.setTimeout)(apply, 0);
  }

  function setLang(next) {
    lang = next === 'zh' ? 'zh' : 'en';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    apply();
  }

  function ready() {
    apply();
    var box = document.getElementById('langSwitch');
    if (box && !box.dataset.bound) {
      box.dataset.bound = '1';
      box.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-lang]') : null;
        if (!b) return;
        setLang(b.getAttribute('data-lang'));
      });
    }
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) walkNode(m.addedNodes[j]); }
        else if (m.type === 'characterData') walkNode(m.target);
        else if (m.type === 'attributes') walkNode(m.target);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    window.StarloopI18n = { getLang: function () { return lang; }, setLang: setLang, translate: translate, refresh: apply };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
