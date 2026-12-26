/* ============================================================
   星环疾驰 × B站 Toy 应援桥
   - 只在 Toy 专用构建里启用；没有 window.toy 时完全不拦截游戏。
   - 应援进度按“本机存档账号名”分别记录在 localStorage 的
     starloop_rush_toy_v1 里；B站 四个互动用官方 SDK 实时查询。
   - 可选：把 TARGET_BVID 填成你的视频 BV 号；留空时自动取作者最新视频。
   ============================================================ */
(function(){
  'use strict';

  const TARGET_BVID = ''; // 例：'BV1xxxxxxxxx'（留空 = 自动取作者最新公开视频）
  const STORE_KEY = 'starloop_rush_toy_v1';
  const SKIN_ID = 'toyEnvoy';

  const TASKS = [
    { id:'follow', icon:'💖', title:'关注作者', reward:'解锁限定飞船「应援领航」', hint:'在 B站 关注我，回来就能领到粉蓝应援舰。' },
    { id:'like',   icon:'👍', title:'点赞视频', reward:'永久开局护盾 +1', hint:'给应援视频点个赞，每局开局多一层护盾。' },
    { id:'coin',   icon:'💰', title:'投币支持', reward:'永久星尘收益 +20%', hint:'给视频投币，每局结算的星尘增加 20%。' },
    { id:'fav',    icon:'⭐', title:'收藏视频', reward:'永久磁吸范围 +1.2', hint:'把视频收进收藏夹，星屑和水晶吸得更远。' }
  ];
  const TASK_LABELS = {
    follow:'关注作者 → 限定飞船「应援领航」',
    like:'点赞视频 → 永久开局护盾 +1',
    coin:'投币支持 → 永久星尘收益 +20%',
    fav:'收藏视频 → 永久磁吸范围 +1.2'
  };
  // B站官方图标：抓取自 B站官网视频页的内联 SVG（关注 / 点赞 / 投币 / 收藏），只在 Toy 版使用。
  const ICON_SVG = {
    follow:'<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M7.25098 8.75V13.25C7.25098 13.6642 7.58676 14 8.00098 14C8.41519 14 8.75098 13.6642 8.75098 13.25V8.75H13.251C13.6652 8.75 14.001 8.41421 14.001 8C14.001 7.58579 13.6652 7.25 13.251 7.25H8.75098V2.75C8.75098 2.33579 8.41519 2 8.00098 2C7.58676 2 7.25098 2.33579 7.25098 2.75V7.25H2.75098C2.33676 7.25 2.00098 7.58579 2.00098 8C2.00098 8.41421 2.33676 8.75 2.75098 8.75H7.25098Z" fill="currentColor"/></svg>',
    like:'<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M9.77234 30.8573V11.7471H7.54573C5.50932 11.7471 3.85742 13.3931 3.85742 15.425V27.1794C3.85742 29.2112 5.50932 30.8573 7.54573 30.8573H9.77234ZM11.9902 30.8573V11.7054C14.9897 10.627 16.6942 7.8853 17.1055 3.33591C17.2666 1.55463 18.9633 0.814421 20.5803 1.59505C22.1847 2.36964 23.243 4.32583 23.243 6.93947C23.243 8.50265 23.0478 10.1054 22.6582 11.7471H29.7324C31.7739 11.7471 33.4289 13.402 33.4289 15.4435C33.4289 15.7416 33.3928 16.0386 33.3215 16.328L30.9883 25.7957C30.2558 28.7683 27.5894 30.8573 24.528 30.8573H11.9911H11.9902Z" fill="currentColor"/></svg>',
    coin:'<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M14.045 25.5454C7.69377 25.5454 2.54504 20.3967 2.54504 14.0454C2.54504 7.69413 7.69377 2.54541 14.045 2.54541C20.3963 2.54541 25.545 7.69413 25.545 14.0454C25.545 17.0954 24.3334 20.0205 22.1768 22.1771C20.0201 24.3338 17.095 25.5454 14.045 25.5454ZM9.66202 6.81624H18.2761C18.825 6.81624 19.27 7.22183 19.27 7.72216C19.27 8.22248 18.825 8.62807 18.2761 8.62807H14.95V10.2903C17.989 10.4444 20.3766 12.9487 20.3855 15.9916V17.1995C20.3854 17.6997 19.9799 18.1052 19.4796 18.1052C18.9793 18.1052 18.5738 17.6997 18.5737 17.1995V15.9916C18.5667 13.9478 16.9882 12.2535 14.95 12.1022V20.5574C14.95 21.0577 14.5444 21.4633 14.0441 21.4633C13.5437 21.4633 13.1382 21.0577 13.1382 20.5574V12.1022C11.1 12.2535 9.52148 13.9478 9.51448 15.9916V17.1995C9.5144 17.6997 9.10883 18.1052 8.60856 18.1052C8.1083 18.1052 7.70273 17.6997 7.70265 17.1995V15.9916C7.71158 12.9487 10.0992 10.4444 13.1382 10.2903V8.62807H9.66202C9.11309 8.62807 8.66809 8.22248 8.66809 7.72216C8.66809 7.22183 9.11309 6.81624 9.66202 6.81624Z" fill="currentColor"/></svg>',
    fav:'<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M19.8071 9.26152C18.7438 9.09915 17.7624 8.36846 17.3534 7.39421L15.4723 3.4972C14.8998 2.1982 13.1004 2.1982 12.4461 3.4972L10.6468 7.39421C10.1561 8.36846 9.25639 9.09915 8.19315 9.26152L3.94016 9.91102C2.63155 10.0734 2.05904 11.6972 3.04049 12.6714L6.23023 15.9189C6.96632 16.6496 7.29348 17.705 7.1299 18.7605L6.39381 23.307C6.14844 24.6872 7.62063 25.6614 8.84745 25.0119L12.4461 23.0634C13.4276 22.4951 14.6544 22.4951 15.6359 23.0634L19.2345 25.0119C20.4614 25.6614 21.8518 24.6872 21.6882 23.307L20.8703 18.7605C20.7051 17.705 21.0339 16.6496 21.77 15.9189L24.9597 12.6714C25.9412 11.6972 25.3687 10.0734 24.06 9.91102L19.8071 9.26152Z" fill="currentColor"/></svg>'
  };

  // 应援限定飞船：粉蓝双色 + 星形舰体，只在 Toy 构建中出现
  if(typeof SKINS !== 'undefined' && typeof SKIN_MAP !== 'undefined' && SKIN_MAP && !SKIN_MAP[SKIN_ID]){
    const toySkin = {
      id: SKIN_ID, name: '应援领航', rarity: 'legend', source: 'toy', price: 0,
      hull: 'star', accent: '#ff8fe6', accent2: '#6fe8ff',
      desc: 'B站应援限定 · 关注作者解锁的星环应援舰，粉蓝双色补给尾焰。',
      pal: { body:'#ff9be8', body2:'#4f8cff', wing:'#8de9ff', cockpit:'#fff8ff', tipL:'#ffd36b', tipR:'#62e9ff', tail:'#ff7bd9', flame:'#ffd1f4', glow:'#ff9be8' }
    };
    SKINS.push(toySkin);
    SKIN_MAP[SKIN_ID] = toySkin;
  }

  const isToyEnv = !!(window.toy && typeof window.toy.getAuthorRelation === 'function');
  const state = {
    profile: null,
    flags: { follow:false, like:false, coin:false, fav:false },
    video: null, checking:false, error:'', message:'', checkedOnce:false, autoShown:false
  };
  let pendingContinue = null;

  function sdk(){ return isToyEnv ? window.toy : null; }
  function sfx(name){ try{ if(typeof Sound !== 'undefined' && Sound && typeof Sound.sfx === 'function') Sound.sfx(name || 'click'); }catch(e){} }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
  function fmt(n){ return Number(n || 0).toLocaleString('zh-CN'); }
  function safeUrl(u){
    u = String(u || '').trim();
    if(u.indexOf('//') === 0) u = 'https:' + u;
    if(/^http:\/\//i.test(u)) u = 'https://' + u.slice(7);
    return /^(https:\/\/|data:image\/)/i.test(u) ? u : '';
  }

  function loadStore(){
    try{ const raw = localStorage.getItem(STORE_KEY); const o = raw ? JSON.parse(raw) : {}; return (o && typeof o === 'object') ? o : {}; }
    catch(e){ return {}; }
  }
  let store = loadStore();
  function saveStore(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(store)); }catch(e){} }
  function keyOf(name){ return 'u:' + encodeURIComponent(String(name || '')); }
  function getRecord(name){
    if(!name) return null;
    const r = store[keyOf(name)];
    return (r && typeof r === 'object') ? r : null;
  }
  function ensureRecord(name){
    const k = keyOf(name);
    if(!store[k] || typeof store[k] !== 'object') store[k] = {};
    return store[k];
  }
  function hasTask(id){ const r = getRecord(currentUser); return !!(r && r[id]); }
  function doneCount(){ return TASKS.filter(t => hasTask(t.id)).length; }
  function allDone(){ return doneCount() === TASKS.length; }
  function titleFor(){ return (isToyEnv && currentUser && allDone()) ? '💖 星环应援舰长' : ''; }
  function extraShields(){ return (isToyEnv && hasTask('like')) ? 1 : 0; }
  function magnetBonus(){ return (isToyEnv && hasTask('fav')) ? 1.2 : 0; }
  function modifyEarned(earned){
    const n = Number(earned) || 0;
    return (isToyEnv && hasTask('coin')) ? Math.round(n * 1.2) : n;
  }

  /* -------- B站 SDK 读取 -------- */
  async function pickTargetVideo(t){
    if(TARGET_BVID) return { bvid: TARGET_BVID, title: '' };
    if(typeof t.getAuthorVideoRange !== 'function') return null;
    let res;
    try{ res = await t.getAuthorVideoRange(); }catch(e){ return null; }
    const items = (res && Array.isArray(res.items)) ? res.items : [];
    if(!items.length) return null;
    let best = items[items.length - 1], bestTime = Number(best && best.publishTime) || 0;
    items.forEach(v => { const pt = Number(v && v.publishTime) || 0; if(pt > bestTime){ best = v; bestTime = pt; } });
    return best;
  }
  async function loadAuthor(t){
    if(!t || typeof t.getAuthorProfile !== 'function') return;
    try{
      const res = await t.getAuthorProfile();
      if(res && res.status === 'ok' && res.data){
        const d = res.data;
        state.profile = { nickname: d.nickname || '', avatar: d.avatar || '', sign: d.sign || '' };
      }
    }catch(e){ /* 作者资料拿不到时仍显示备用标题/头像 */ }
  }
  async function readProgress(t){
    const out = { flags: { follow:false, like:false, coin:false, fav:false }, errors: [], video: state.video };
    try{
      const rel = await t.getAuthorRelation();
      if(rel && rel.status === 'ok' && rel.data){
        out.flags.follow = !!(rel.data.isFollowing || rel.data.isAuthor);
      } else if(rel && rel.status){
        out.errors.push('关注状态：' + (rel.message || rel.status));
      }
    }catch(e){ out.errors.push('关注状态读取失败'); }

    if(!out.video){ try{ out.video = await pickTargetVideo(t); }catch(e){ out.video = null; } }
    if(out.video && out.video.bvid){
      try{
        const res = await t.getVideoUserActions({ videos: [{ bvid: out.video.bvid }] });
        if(res && res.status === 'ok' && Array.isArray(res.items)){
          let act = res.items.find(x => x && x.bvid === out.video.bvid) || res.items[0];
          if(act && (act.status === undefined || act.status === 'ok')){
            out.flags.like = act.liked === true;
            out.flags.coin = Number(act.coinCount) > 0;
            out.flags.fav = act.favorited === true;
          } else if(act && act.status){
            out.errors.push('视频互动：' + (act.message || act.status));
          }
        } else if(res && res.status && res.status !== 'ok'){
          out.errors.push('视频互动：' + (res.message || res.status));
        }
      }catch(e){ out.errors.push('视频互动读取失败'); }
    }
    return out;
  }

  /* -------- 发奖 -------- */
  function grantVerified(flags){
    const ret = { newly: [], bonus: false };
    if(!currentUser) return ret;
    const r = ensureRecord(currentUser);
    TASKS.forEach(t => { if(flags[t.id] && !r[t.id]){ r[t.id] = true; ret.newly.push(t.id); } });
    const all = TASKS.every(t => !!r[t.id]);
    if(all && !r.allBonus){ r.allBonus = true; ret.bonus = true; }
    const save = (typeof getCurrentSave === 'function') ? getCurrentSave() : null;
    let changed = false;
    if(save){
      if(r.follow && Array.isArray(save.ownedSkins) && !save.ownedSkins.includes(SKIN_ID)){
        save.ownedSkins.push(SKIN_ID); changed = true;
      }
      if(ret.bonus){
        save.stardust = (Number(save.stardust) || 0) + 200;
        save.totalStardust = (Number(save.totalStardust) || 0) + 200;
        changed = true;
      }
      if(changed){ try{ persistDB(); }catch(e){} }
    }
    saveStore();
    if(ret.newly.length || ret.bonus){
      try{ window.dispatchEvent(new CustomEvent('starloop-save-external')); }catch(e){}
    }
    return ret;
  }

  /* -------- 界面 -------- */
  function ensureSticker(){
    let b = document.getElementById('toySupportBtn');
    if(b) return b;
    const start = document.getElementById('startBtn');
    if(!start || !start.parentNode) return null;
    b = document.createElement('button');
    b.type = 'button'; b.id = 'toySupportBtn'; b.className = 'toy-support-btn hidden';
    b.innerHTML = '<span>💖 B站应援任务</span><span id="toySupportCount">0 / 4</span>';
    start.parentNode.insertBefore(b, start.nextSibling);
    b.addEventListener('click', () => { sfx('click'); openGate(); });
    return b;
  }
  function renderSticker(){
    if(!isToyEnv) return;
    const b = ensureSticker(); if(!b) return;
    const show = !!currentUser;
    b.classList.toggle('hidden', !show);
    if(!show) return;
    const c = doneCount();
    b.classList.toggle('done', c === TASKS.length);
    b.firstElementChild.textContent = c === TASKS.length ? '💖 B站应援已全部达成' : '💖 B站应援任务';
    const cnt = document.getElementById('toySupportCount'); if(cnt) cnt.textContent = c + ' / ' + TASKS.length;
  }

  function ensureGate(){
    let g = document.getElementById('toyGate');
    if(g) return g;
    g = document.createElement('div');
    g.id = 'toyGate'; g.className = 'toy-gate hidden';
    g.innerHTML =
      '<div class="toy-screen" role="dialog" aria-modal="true" aria-labelledby="toyGateTitle">' +
        '<section class="toy-left">' +
          '<div class="toy-left-head"><div class="toy-kicker">✦ 星环疾驰 · STARLOOP RUSH</div><div class="toy-left-tag">本次应援视频</div></div>' +
          '<div id="toyCoverBox" class="toy-cover">' +
            '<div class="toy-cover-fallback"><span class="toy-cover-logo">✦</span><span>星环疾驰</span></div>' +
            '<img id="toyCover" alt="" decoding="async" referrerpolicy="no-referrer">' +
          '</div>' +
          '<h1 id="toyVideoTitle" class="toy-video-title">正在读取本次应援视频…</h1>' +
          '<div class="toy-author-row">' +
            '<div id="toyAvatarWrap" class="toy-avatar-wrap no-avatar"><img id="toyAvatar" alt="" referrerpolicy="no-referrer"><span id="toyAvatarFallback" class="toy-avatar-fallback">星</span></div>' +
            '<div class="toy-author-main"><div id="toyAuthorName" class="toy-author-name">星环疾驰 UP主</div><div id="toyAuthorSign" class="toy-author-sign">关注、点赞、投币、收藏，都是对创作者最好的应援</div></div>' +
            '<button id="toyGoVideo" class="toy-link-btn" type="button" hidden>▶ 去视频应援</button>' +
          '</div>' +
        '</section>' +
        '<section class="toy-right">' +
          '<button class="toy-close" id="toyGateClose" type="button" aria-label="关闭应援任务">✕</button>' +
          '<div class="toy-kicker toy-kicker-right">✧ BILIBILI TOY · 星环应援计划</div>' +
          '<h2 id="toyGateTitle">玩之前，先给作者一点星光吧</h2>' +
          '<p class="toy-sub">关注、点赞、投币、收藏——你的每一份支持，都会变成飞船的永久强化。</p>' +
          '<div class="toy-progress-head"><span id="toyProgressText">应援进度 0 / 4</span><span class="toy-sdk-tag">B站 Toy 专属</span></div>' +
          '<div class="toy-progress"><i id="toyProgressBar"></i></div>' +
          '<div class="toy-tasks" id="toyTasks"></div>' +
          '<div id="toyMsg" class="toy-msg" role="status" aria-live="polite"></div>' +
          '<div class="toy-actions"><button id="toyGateCheckBtn" class="toy-btn primary" type="button">🔄 检查应援进度</button><button id="toyGateSkipBtn" class="toy-btn ghost" type="button">进入游戏，稍后再应援 →</button></div>' +
          '<div class="toy-foot" id="toyFoot">应援奖励只在本 Toy 中生效，不会影响你在 B站 的正常使用。</div>' +
        '</section>' +
      '</div>';
    document.body.appendChild(g);
    g.querySelector('#toyGateClose').addEventListener('click', () => { sfx('click'); closeGate(); });
    g.querySelector('#toyGateSkipBtn').addEventListener('click', () => { sfx('click'); continueFlight(); });
    g.querySelector('#toyGateCheckBtn').addEventListener('click', () => {
      sfx('click');
      if(state.checking) return;
      if(allDone()){ continueFlight(); return; }
      runCheck(true);
    });
    g.querySelector('#toyGoVideo').addEventListener('click', async () => {
      const t = sdk(); if(!t || !state.video || !state.video.bvid) return;
      sfx('click');
      if(typeof t.navigate === 'function'){
        try{ await t.navigate({ type:'video', id: state.video.bvid }); }
        catch(e){ state.error = '跳转没成功：请手动打开作者的视频，完成应援后回来点检查。'; renderGate(); }
      } else {
        state.error = '当前环境不支持站内跳转，请手动打开作者的视频。'; renderGate();
      }
    });
    document.addEventListener('keydown', (e) => {
      if(e.key === 'Escape' && !g.classList.contains('hidden')){
        e.preventDefault(); e.stopPropagation(); closeGate();
      }
    }, true);
    return g;
  }

  function renderGate(){
    const g = document.getElementById('toyGate'); if(!g) return;
    const count = doneCount();
    g.querySelector('#toyProgressText').textContent = '应援进度 ' + count + ' / ' + TASKS.length;
    g.querySelector('#toyProgressBar').style.width = Math.round(count / TASKS.length * 100) + '%';
    g.querySelector('#toyTasks').innerHTML = TASKS.map(t => {
      // 已领取的奖励以本地应援记录为准；实时 SDK 状态只用于判断还要不要发新奖励。
      // 否则重新打开页面后、SDK 尚未返回或临时读取失败时，已完成的卡片会闪回“待完成”。
      const done = hasTask(t.id);
      return '<div class="toy-task' + (done ? ' done' : '') + ' toy-task--' + t.id + '">' +
        '<div class="toy-task-icon">' + (ICON_SVG[t.id] || t.icon) + '</div>' +
        '<div class="toy-task-main">' +
          '<div class="toy-task-top"><b>' + t.title + '</b><span class="toy-task-state">' + (done ? '已达成 ✓' : '待完成') + '</span></div>' +
          '<div class="toy-task-reward">' + t.reward + '</div>' +
          '<div class="toy-task-hint">' + t.hint + '</div>' +
        '</div></div>';
    }).join('');

    // 左半：本次应援视频的封面、标题、作者头像/昵称（来自官方 SDK）
    let videoTitle = '正在读取本次应援视频…';
    if(state.video && state.video.bvid) videoTitle = state.video.title || ('B站视频 ' + state.video.bvid);
    else if(!state.checking) videoTitle = isToyEnv ? '还没找到可应援的公开视频' : '星环疾驰 · STARLOOP RUSH';
    const titleEl = g.querySelector('#toyVideoTitle');
    titleEl.textContent = videoTitle;
    const coverImg = g.querySelector('#toyCover'), coverBox = g.querySelector('#toyCoverBox');
    coverImg.alt = videoTitle;
    const coverUrl = safeUrl(state.video && state.video.cover ? state.video.cover : '');
    if(coverUrl){
      if(coverImg.dataset.src !== coverUrl){
        coverImg.dataset.src = coverUrl;
        coverBox.classList.remove('has-cover');
        coverImg.onload = function(){ if(coverImg.dataset.src === coverUrl) coverBox.classList.add('has-cover'); };
        coverImg.onerror = function(){ if(coverImg.dataset.src === coverUrl) coverBox.classList.remove('has-cover'); };
        coverImg.src = coverUrl;
      }
    } else {
      coverImg.dataset.src = ''; coverImg.removeAttribute('src'); coverBox.classList.remove('has-cover');
    }
    const prof = state.profile || {};
    const authorName = prof.nickname || '星环疾驰 UP主';
    const authorSign = prof.sign || '关注、点赞、投币、收藏，都是对创作者最好的应援';
    g.querySelector('#toyAuthorName').textContent = authorName;
    g.querySelector('#toyAuthorSign').textContent = authorSign;
    g.querySelector('#toyAuthorName').title = authorName;
    g.querySelector('#toyAuthorSign').title = authorSign;
    const avImg = g.querySelector('#toyAvatar'), avWrap = g.querySelector('#toyAvatarWrap');
    g.querySelector('#toyAvatarFallback').textContent = authorName.trim().slice(0, 1) || '星';
    avImg.alt = authorName + ' 的头像';
    const avUrl = safeUrl(prof.avatar);
    if(avUrl){
      if(avImg.dataset.src !== avUrl){
        avImg.dataset.src = avUrl; avWrap.classList.add('no-avatar');
        avImg.onload = function(){ if(avImg.dataset.src === avUrl) avWrap.classList.remove('no-avatar'); };
        avImg.onerror = function(){ if(avImg.dataset.src === avUrl) avWrap.classList.add('no-avatar'); };
        avImg.src = avUrl;
      }
    } else {
      avImg.dataset.src = ''; avImg.removeAttribute('src'); avWrap.classList.add('no-avatar');
    }
    g.querySelector('#toyGoVideo').hidden = !(state.video && state.video.bvid);

    const msgEl = g.querySelector('#toyMsg');
    msgEl.textContent = state.error || state.message || '';
    msgEl.className = 'toy-msg' + (state.error ? ' err' : (state.message ? ' ok' : ''));

    const checkBtn = g.querySelector('#toyGateCheckBtn');
    const skipBtn = g.querySelector('#toyGateSkipBtn');
    if(allDone()){
      checkBtn.textContent = pendingContinue ? '🚀 已全部解锁，起飞！' : '✅ 已全部达成，关闭';
      checkBtn.disabled = state.checking;
      skipBtn.classList.add('hidden');
      g.querySelector('#toyFoot').textContent = '全部应援奖励已发放 · 感谢你为「星环疾驰」点亮星光！';
    } else {
      checkBtn.textContent = state.checking ? '正在读取应援进度…' : '🔄 检查应援进度';
      checkBtn.disabled = state.checking;
      skipBtn.textContent = pendingContinue ? '先玩一局，稍后应援 →' : '进入游戏，稍后再应援 →';
      skipBtn.disabled = state.checking;
      skipBtn.classList.remove('hidden');
      g.querySelector('#toyFoot').textContent = '应援奖励只在本 Toy 中生效，不会影响你在 B站 的正常使用。';
    }
  }

  async function runCheck(manual){
    if(!isToyEnv) return;
    if(state.checking) return;
    state.checking = true;
    state.error = '';
    if(manual) state.message = '正在读取你的应援进度…';
    renderGate();
    try{
      const t = sdk();
      await loadAuthor(t);
      const out = await readProgress(t);
      state.flags = out.flags;
      if(out.video) state.video = out.video;
      const grant = grantVerified(out.flags);
      state.checkedOnce = true;
      const msgs = [];
      if(allDone() && !grant.newly.length && !grant.bonus){
        msgs.push('应援奖励已全部发放，继续飞行吧！');
      } else if(grant.newly.length || grant.bonus){
        grant.newly.forEach(id => msgs.push(TASK_LABELS[id] || id));
        if(grant.bonus) msgs.push('四项全部达成 → 称号「星环应援舰长」+ ✦200 星尘');
        msgs.push('奖励已自动发放');
        sfx(grant.bonus ? 'gachaGold' : 'achieve');
      } else if(out.errors.length && !Object.values(state.flags).some(Boolean)){
        state.error = '读取失败：' + out.errors.join('；') + '。请确认已从 B站 登录，稍后再试。';
      } else if(!currentUser && Object.values(state.flags).some(Boolean)){
        msgs.push('已读取到你的应援进度～ 登录/注册本地账号后点「检查应援进度」就能领取奖励。');
      } else if(!currentUser){
        msgs.push('登录/注册本地账号后完成应援，即可领取专属奖励。');
      } else if(Object.values(state.flags).some(Boolean)){
        msgs.push('已读取到你的应援进度，继续加油！');
      } else {
        msgs.push('还没有检测到应援记录。去视频页点个关注/点赞/投币/收藏，再回来检查吧。');
      }
      if(out.errors.length && msgs.length) msgs.push('部分数据未读到：' + out.errors.join('；'));
      if(!state.error) state.message = msgs.join(' · ');
      renderSticker();
    }catch(e){
      state.error = '检测失败：' + (e && e.message ? e.message : '请稍后再试');
    }finally{
      state.checking = false;
      renderGate();
    }
  }

  function openGate(pending){
    if(!isToyEnv) return false;
    pendingContinue = (typeof pending === 'function') ? pending : null;
    const g = ensureGate();
    state.error = ''; state.message = '';
    g.classList.remove('hidden');
    document.body.classList.add('toy-gate-open');
    renderGate();
    runCheck(false);
    return true;
  }
  function closeGate(){
    const g = document.getElementById('toyGate');
    if(g) g.classList.add('hidden');
    document.body.classList.remove('toy-gate-open');
    pendingContinue = null;
  }
  function continueFlight(){
    const g = document.getElementById('toyGate');
    if(g) g.classList.add('hidden');
    document.body.classList.remove('toy-gate-open');
    const cb = pendingContinue; pendingContinue = null;
    if(cb) setTimeout(() => { try{ cb(); }catch(e){ console.error(e); } }, 40);
  }

  /* -------- 给 game.js 的钩子 -------- */
  function interceptStart(next){
    if(!isToyEnv) return false;
    if(allDone()) return false;
    if(state.autoShown) return false;
    state.autoShown = true;
    return openGate(next);
  }
  function onAccountChanged(){
    if(!isToyEnv) return;
    renderSticker();
    const save = (typeof getCurrentSave === 'function') ? getCurrentSave() : null;
    if(!save || !currentUser){ renderGate(); return; }
    const r = getRecord(currentUser);
    if(r && r.follow && Array.isArray(save.ownedSkins) && !save.ownedSkins.includes(SKIN_ID)){
      save.ownedSkins.push(SKIN_ID);
      try{ persistDB(); }catch(e){}
    }
    // 玩家可能先看应援任务、再登录/注册本地账号：登录后立刻结算一次已经检测到的应援。
    if(Object.values(state.flags).some(Boolean)){
      const gres = grantVerified(state.flags);
      if(gres.newly.length || gres.bonus){
        state.message = '应援奖励已到账，欢迎回来！';
        try{ sfx(gres.bonus ? 'gachaGold' : 'achieve'); }catch(e){}
      }
    }
    renderGate();
  }

  function autoOpenGate(){
    if(!isToyEnv || state.autoShown) return;
    state.autoShown = true;
    setTimeout(function(){
      const g = document.getElementById('toyGate');
      if(g && !g.classList.contains('hidden')) return;
      openGate();
    }, 350);
  }
  if(document.readyState === 'complete') autoOpenGate();
  else window.addEventListener('load', autoOpenGate, { once:true });

  try{ document.body.classList.add('toy-mode'); }catch(e){}
  try{
    const shopCount = document.querySelector('.shop-count');
    if(shopCount) shopCount.textContent = '共 ' + SKINS.length + ' 款（含 3 款隐藏）';
  }catch(e){}

  window.STARLOOP_TOY = {
    SKIN_ID, TASKS, isEnabled: isToyEnv,
    openGate, closeGate, onAccountChanged, interceptStart,
    extraShields, magnetBonus, modifyEarned, titleFor, hasTask, allDone, doneCount,
    getState(){ return { profile: state.profile, flags: Object.assign({}, state.flags), video: state.video, checking: state.checking, error: state.error, message: state.message, checkedOnce: state.checkedOnce, autoShown: state.autoShown, pending: !!pendingContinue }; }
  };
})();
