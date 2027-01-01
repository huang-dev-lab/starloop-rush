/* ============================================================
   星环疾驰 · 主逻辑：账号、3D 跑酷、升级、成就、存档
   ============================================================ */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const Difficulty = window.StarloopDifficulty;
  const LANES = [-2.2, 0, 2.2];
  const GROUND_Y = 0.82;
  const GRAVITY = -27.0;
  const JUMP_V = 8.8;
  const COMBO_TIME = 3.6;
  const rand = (a,b) => a + Math.random() * (b - a);
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
  const fmt = n => Math.floor(Number(n) || 0).toLocaleString('zh-CN');
  const escHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ALL_MODALS = ['upgradeModal','saveModal','helpModal','pauseModal','confirmModal','tutorialStoryModal','tutorialDoneModal','adminLoginModal','adminModal','adminEditModal','adminPassModal','shopModal','blindBoxModal','boxPoolModal','gachaResultModal','profileModal'];
  let currentMusicMode = null;
  let activeMusicUrl = '';
  const TUT_TITLES = ['校准航道','越过路障','滑铲光门','绕开石碑','收集星能'];
  const TUT_HINTS = [
    '露娜：先用 A / D（或 ← →）先去左边航道，再去右边航道，各变一次道，熟悉一下手感。',
    '露娜：前方红色矮路障只能跳过——靠近时按 空格 / W / ↑ 起跳！',
    '露娜：紫色光门挂在半空——靠近时按 S / ↓ 贴地滑铲，从它下面穿过去！',
    '露娜：高大的暗色石碑跳不过也滑不过——看到它后按 A / D / ← → 变道躲开！',
    '露娜：最后一步，把航道上的星能碎片收集起来！保持在它所在的航道即可。'
  ];
  const TUT_RETRY = [
    '',
    '差一点点！等路障靠近时按 空格 / W / ↑ 起跳，越过红色路障再试一次。',
    '差一点点！等光门靠近时按 S / ↓ 滑铲，从紫色光门下面穿过去再试一次。',
    '石碑不能硬闯！看到它后按 A / D / ← → 变道躲开，再试一次。',
    '星能飘走了，露娜重新投放了一枚——保持在同一条航道就能自动吸取。'
  ];

  let renderer = null;
  let authMode = 'login';
  let authBusy = false;
  const G = {
    phase: 'landing',
    animTime: 0,
    scroll: 0, distance: 0, score: 0, bonusScore: 0, speed: 15,
    runStardust: 0, pickupCount: 0, combo: 0, comboTimer: 0, maxCombo: 0, blocks: 0,
    runTime: 0, shake: 0, invincible: 0, deathT: 0, pendingFinish: false,
    goFlash: 0, countdown: 3.2, lastCount: 4, trailTimer: 0, pickupTimer: 1.2,
    player: { x:0, y:GROUND_Y, z:0, vy:0, bank:0, shields:0, sliding:false, slideT:0, lane:1 },
    obstacles: [], pickups: [], particles: [], tutorial: null, skin: 'default'
  };

  /* ---------------- 通用 UI ---------------- */
  let toastTimer = null;
  function toast(msg, type){
    const wrap = $('toastWrap');
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(), 280); }, 2600);
  }
  function popup(text, color){
    const el = document.createElement('div');
    el.className = 'pop';
    el.textContent = text;
    el.style.color = color || '#7ff3ff';
    el.style.left = (50 + rand(-8, 8)).toFixed(2) + '%';
    el.style.top = (57 + rand(-4, 4)).toFixed(2) + '%';
    $('popups').appendChild(el);
    setTimeout(()=>el.remove(), 1000);
  }
  function openModal(id){ const m = $(id); if(m) m.classList.remove('hidden'); try{ syncMusicMode(); }catch(e){} }
  function closeModal(id){ const m = $(id); if(m) m.classList.add('hidden'); try{ syncMusicMode(); }catch(e){} }
  function isOpen(id){ const m = $(id); return !!m && !m.classList.contains('hidden'); }
  function anyMenuModalOpen(){
    return ALL_MODALS.some(isOpen);
  }
  function anyLandingModalOpen(){
    return ALL_MODALS.filter(id => id !== 'pauseModal' && id !== 'confirmModal').some(isOpen) || isOpen('confirmModal');
  }

  /* ---------------- 自定义确认框 ---------------- */
  let confirmResolver = null;
  function askConfirm(title, msg, yesLabel, danger){
    return new Promise(resolve=>{
      if(confirmResolver){ const old = confirmResolver; confirmResolver = null; old(false); }
      confirmResolver = resolve;
      $('confirmTitle').textContent = title;
      $('confirmMsg').textContent = msg;
      $('confirmYes').textContent = yesLabel || '确定';
      $('confirmYes').classList.toggle('danger', danger !== false);
      openModal('confirmModal');
    });
  }
  function answerConfirm(val){
    closeModal('confirmModal');
    if(confirmResolver){ const r = confirmResolver; confirmResolver = null; r(!!val); }
  }

  /* ---------------- 声音 ---------------- */
  let soundOn = true;
  try{ soundOn = localStorage.getItem(SOUND_KEY) !== '0'; }catch(e){}
  let volume = 0.8;
  try{
    const raw = localStorage.getItem(VOLUME_KEY);
    if(raw !== null && raw !== ''){ const v = parseFloat(raw); if(Number.isFinite(v)) volume = clamp(v, 0, 1); }
  }catch(e){}
  Sound.enabled = soundOn;
  if(typeof Sound.setVolume === 'function') Sound.setVolume(volume);
  function applyVolume(value, save){
    const v = clamp(Number(value) || 0, 0, 100);
    volume = v / 100;
    if(typeof Sound.setVolume === 'function') Sound.setVolume(volume);
    const a = $('volumeSlider'), b = $('pauseVolumeSlider');
    if(a && Number(a.value) !== Math.round(v)) a.value = String(Math.round(v));
    if(b && Number(b.value) !== Math.round(v)) b.value = String(Math.round(v));
    updateSoundBtn();
    if(save !== false){ try{ localStorage.setItem(VOLUME_KEY, String(volume)); }catch(e){} }
  }
  function updateSoundBtn(){
    const b = $('soundBtn');
    if(b) b.textContent = soundOn ? ('🔊 声音 ' + Math.round(volume * 100) + '%') : '🔇 静音';
  }
  function toggleSound(){
    soundOn = !soundOn;
    Sound.enabled = soundOn;
    try{ localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0'); }catch(e){}
    if(soundOn){ Sound.ensure(); Sound.setEnabled(true); Sound.sfx('click'); }
    else { Sound.setEnabled(false); }
    updateSoundBtn();
  }
  function armAudio(){
    Sound.ensure();
    if(Sound.ctx) Sound.setEnabled(soundOn);
  }

  /* ---------------- 账号界面 ---------------- */
  function setAuthMode(mode){
    authMode = mode === 'register' ? 'register' : 'login';
    const isReg = authMode === 'register';
    $('tabLogin').classList.toggle('active', !isReg);
    $('tabRegister').classList.toggle('active', isReg);
    $('tabLogin').setAttribute('aria-selected', String(!isReg));
    $('tabRegister').setAttribute('aria-selected', String(isReg));
    $('authTitle').textContent = isReg ? '创建飞行员账号' : '飞行员登录';
    $('confirmWrap').classList.toggle('hidden', !isReg);
    $('authPass').setAttribute('autocomplete', isReg ? 'new-password' : 'current-password');
    $('authSubmit').textContent = isReg ? '注册并进入星环' : '登录，进入星环';
    $('authHint').textContent = isReg
      ? '账号只保存在这台设备的浏览器里，不联网、不上传。密码仅保存加盐哈希，不会以明文保存。'
      : '第一次来？点击上方“注册”创建本地飞行员账号。账号与进度只保存在这台设备，可随时导出 JSON 备份。';
    $('authError').textContent = '';
  }
  function releaseActiveMusicUrl(){
    if(activeMusicUrl){ try{ URL.revokeObjectURL(activeMusicUrl); }catch(e){} activeMusicUrl = ''; }
  }
  async function hydrateProfileMusic(){
    const acc = getCurrentAccount();
    if(!acc){
      releaseActiveMusicUrl();
      if(typeof Sound !== 'undefined' && Sound.setCustomProfile) Sound.setCustomProfile('');
      return;
    }
    const name = acc.name;
    const save = acc.save;
    const prevUrl = activeMusicUrl;
    activeMusicUrl = '';
    let src = '';
    if(save.profile.hasMusic){
      let blob = null;
      try{ blob = await mediaGetBlob(name, 'music'); }catch(e){}
      if(currentUser !== name) return;
      if(blob){
        activeMusicUrl = URL.createObjectURL(blob);
        src = activeMusicUrl;
        save.profile.musicData = src;
      } else if(/^data:audio\/[a-z0-9.+-]+;base64,/i.test(save.profile.musicData || '')){
        src = save.profile.musicData;
      } else {
        save.profile.hasMusic = false;
        save.profile.musicData = '';
        save.profile.musicName = '';
        persistDB();
      }
    } else {
      save.profile.musicData = '';
    }
    if(prevUrl){ try{ URL.revokeObjectURL(prevUrl); }catch(e){} }
    if(typeof Sound !== 'undefined' && Sound.setCustomProfile) Sound.setCustomProfile(src);
  }
  function refreshAccountUI(){
    const acc = getCurrentAccount();
    const guest = !acc;
    $('panelGuest').classList.toggle('hidden', !guest);
    $('panelMenu').classList.toggle('hidden', guest);
    if(window.STARLOOP_TOY) window.STARLOOP_TOY.onAccountChanged();
    if(guest) return;
    const save = acc.save;
    const name = displayNameOf(acc);
    $('welcomeName').textContent = name;
    setAvatarEl($('avatar'), save);
    const toyTitle = window.STARLOOP_TOY ? window.STARLOOP_TOY.titleFor() : '';
    $('rankLine').textContent = rankFor(save.best) + ' · 累计飞行 ' + fmt(save.totalRuns) + ' 次' + (toyTitle ? ' · ' + toyTitle : '');
    $('bankVal').textContent = fmt(save.stardust);
    $('bestVal').textContent = fmt(save.best);
    $('bestDist').textContent = fmt(save.bestDistance) + 'm';
    G.skin = save.equippedSkin || 'default';
    if(typeof Sound !== 'undefined' && Sound.setCustomProfile) Sound.setCustomProfile(save.profile.musicData || '');
  }
  function resetAuthInputs(){
    $('authPass').value = '';
    $('authPass2').value = '';
    $('authError').textContent = '';
  }
  async function handleAuthSubmit(e){
    e.preventDefault();
    if(authBusy) return;
    const name = $('authUser').value.trim();
    const pass = $('authPass').value;
    const pass2 = $('authPass2').value;
    const registered = authMode === 'register';
    $('authError').textContent = '';
    authBusy = true;
    const oldLabel = $('authSubmit').textContent;
    $('authSubmit').disabled = true;
    $('authSubmit').textContent = authMode === 'register' ? '正在创建飞行员档案…' : '正在校验通行密码…';
    try{
      if(registered) await registerAccount(name, pass, pass2);
      else await loginAccount(name, pass);
      await hydrateProfileMusic();
      resetAuthInputs();
      setAuthMode('login');
      refreshAccountUI();
      resetRunState();
      G.phase = 'landing'; document.body.dataset.state = 'landing';
      Sound.sfx('import');
      toast(!registered ? '欢迎回来，' + currentUser : '注册成功，欢迎加入星环！', 'gold');
      armAudio();
      const saveNow = getCurrentSave();
      if(saveNow && !saveNow.tutorialDone && saveNow.totalRuns === 0){
        setTimeout(openTutorialStory, 320);
      }
    }catch(err){
      $('authError').textContent = err && err.message ? err.message : '操作失败，请重试';
      $('authError').style.animation = 'none'; void $('authError').offsetWidth; $('authError').style.animation = '';
    }finally{
      authBusy = false;
      $('authSubmit').disabled = false;
      $('authSubmit').textContent = authMode === 'register' ? '注册并进入星环' : '登录，进入星环';
      void oldLabel;
    }
  }

  /* ---------------- JSON 存档 / 账号管理 ---------------- */
  async function exportJSON(){
    const save = getCurrentSave();
    if(!save || !currentUser){ toast('请先登录再导出', 'danger'); return; }
    try{
      const data = await buildExportPayload();
      const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '星环疾驰-存档-' + currentUser + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 1500);
      Sound.sfx('import');
      toast('已导出 JSON 存档，含全部本地账号与进度', 'gold');
    }catch(err){
      toast('导出失败：' + (err.message || err), 'danger');
    }
  }
  async function handleImportFile(e){
    const file = e.target.files && e.target.files[0];
    if(!file) return;
    try{
      const text = await file.text();
      const res = await importSaveText(text);
      await hydrateProfileMusic();
      Sound.sfx('import');
      toast('导入成功：共 ' + res.total + ' 个账号（新增 ' + res.merged + '，覆盖 ' + res.replaced + '）', 'gold');
      refreshAccountUI();
      if(G.phase !== 'landing' && G.phase !== 'gameover'){ /* 不应发生 */ }
      if(isOpen('saveModal')) fillSaveModal();
      if(isOpen('upgradeModal')) renderUpgrades();
      if(isOpen('profileModal')) renderProfile();
    }catch(err){
      toast(err && err.message ? err.message : '导入失败', 'danger');
    }
    e.target.value = '';
  }
  function fillSaveModal(){
    const acc = getCurrentAccount(); if(!acc) return;
    const save = acc.save;
    const d = new Date(save.createdAt || Date.now());
    const created = d.getFullYear() + '/' + (d.getMonth()+1) + '/' + d.getDate();
    setAvatarEl($('saveAvatar'), save);
    $('saveName').textContent = displayNameOf(acc) + (displayNameOf(acc) !== acc.name ? '（' + acc.name + '）' : '');
    $('saveMeta').textContent = '进度自动保存中 · 档案创建于 ' + created + ' · 最高分 ' + fmt(save.best);
  }
  async function handleLogout(){
    if(!currentUser) return;
    const ok = await askConfirm('退出当前账号', '你的进度已经自动保存在这台设备。退出后可以登录其他飞行员账号，随时可以再回来。', '退出登录', false);
    if(!ok) return;
    Sound.sfx('click');
    logoutAccount();
    releaseActiveMusicUrl();
    if(typeof Sound !== 'undefined' && Sound.setCustomProfile) Sound.setCustomProfile('');
    closeAllModals();
    enterLanding();
    toast('已退出账号，进度已保存');
  }
  async function handleDeleteAccount(){
    if(!currentUser) return;
    const name = currentUser;
    const ok = await askConfirm('删除当前账号', '将永久删除飞行员「' + name + '」的密码、星尘、升级与全部飞行记录，无法恢复。建议先导出 JSON 备份！', '永久删除', true);
    if(!ok) return;
    Sound.sfx('death');
    await deleteCurrentAccount();
    releaseActiveMusicUrl();
    if(typeof Sound !== 'undefined' && Sound.setCustomProfile) Sound.setCustomProfile('');
    closeAllModals();
    enterLanding();
    toast('账号已删除', 'danger');
  }

  /* ---------------- 机库升级 ---------------- */
  function renderUpgrades(){
    const save = getCurrentSave(); if(!save) return;
    $('upgBank').textContent = '✦ ' + fmt(save.stardust) + ' 星尘';
    const box = $('upgradeList');
    box.innerHTML = '';
    UPGRADES.forEach(u=>{
      const lvl = save.upgrades[u.key] || 0;
      const maxed = lvl >= u.max;
      const cost = maxed ? 0 : u.costs[lvl];
      const can = !maxed && save.stardust >= cost;
      const row = document.createElement('div');
      row.className = 'upgrade-item';
      row.innerHTML =
        '<div class="up-icon">' + u.icon + '</div>' +
        '<div class="up-info"><h3>' + u.name + '</h3><div class="up-desc">' + u.desc(lvl) + '</div><div class="up-lv">LV ' + lvl + ' / ' + u.max + '</div></div>' +
        '<button type="button" class="up-buy' + (maxed ? ' maxed' : '') + '" data-upgrade="' + u.key + '" ' + ((maxed || !can) ? 'disabled' : '') + '>' +
        (maxed ? '已满级' : '升级') + (maxed ? '' : '<small>✦ ' + cost + '</small>') + '</button>';
      box.appendChild(row);
    });
  }
  function buyUpgrade(key){
    const save = getCurrentSave(); if(!save) return;
    const u = UPGRADES.find(x=>x.key === key); if(!u) return;
    const lvl = save.upgrades[key] || 0;
    if(lvl >= u.max){ toast('已经满级啦', 'gold'); return; }
    const cost = u.costs[lvl];
    if(save.stardust < cost){ toast('星尘不够，再飞一局赚一点吧', 'danger'); Sound.sfx('click'); return; }
    save.stardust -= cost;
    save.upgrades[key] = lvl + 1;
    persistDB();
    Sound.sfx('upgrade');
    const newly = checkAchievements(save, null);
    if(newly.length){ persistDB(); newly.forEach(a=>{ toast('🏅 解锁徽章：' + a.name, 'gold'); }); }
    renderUpgrades();
    refreshAccountUI();
    toast(u.name + ' 升到 LV ' + (lvl + 1), 'gold');
  }

  /* ---------------- 飞行档案 ---------------- */
  function fillArchive(){
    const save = getCurrentSave(); if(!save) return;
    $('archRank').textContent = rankFor(save.best);
    $('stBest').textContent = fmt(save.best);
    $('stBestDist').textContent = fmt(save.bestDistance) + 'm';
    $('stRuns').textContent = fmt(save.totalRuns) + ' 次';
    $('stTotalDist').textContent = fmt(save.totalDistance) + 'm';
    $('stPickups').textContent = fmt(save.totalPickups);
    $('stStardust').textContent = fmt(save.totalStardust);
    const box = $('achList');
    box.innerHTML = '';
    ACHIEVEMENTS.forEach(a=>{
      const got = save.achievements.includes(a.id);
      const el = document.createElement('div');
      el.className = 'ach' + (got ? ' on' : '');
      el.innerHTML = '<span class="ach-icon">' + (got ? a.icon : '🔒') + '</span><div><b>' + a.name + '</b><small>' + a.desc + '</small></div>';
      box.appendChild(el);
    });
  }
  function checkAchievements(save, run){
    const newly = [];
    ACHIEVEMENTS.forEach(a=>{
      if(save.achievements.includes(a.id)) return;
      let ok = false;
      try{ ok = !!a.check(save, run || {}); }catch(e){ ok = false; }
      if(ok){ save.achievements.push(a.id); newly.push(a); }
    });
    return newly;
  }

  /* ---------------- 游戏生命周期 ---------------- */
  function resetRunState(){
    G.scroll = 0; G.distance = 0; G.score = 0; G.bonusScore = 0; G.speed = 15;
    G.runStardust = 0; G.pickupCount = 0; G.combo = 0; G.comboTimer = 0; G.maxCombo = 0; G.blocks = 0;
    G.runTime = 0; G.shake = 0; G.invincible = 0; G.deathT = 0; G.pendingFinish = false;
    G.goFlash = 0; G.countdown = 3.2; G.lastCount = 4; G.trailTimer = 0; G.pickupTimer = 1.2;
    G.player = { x:0, y:GROUND_Y, z:0, vy:0, bank:0, shields:0, sliding:false, slideT:0, lane:1 };
    G.obstacles = []; G.pickups = []; G.particles = [];
    G.tutorial = null;
    const tb = $('tutorialBanner');
    if(tb) tb.classList.add('hidden');
  }
  function closeAllModals(){
    if(typeof clearGachaTimers === 'function') clearGachaTimers();
    gachaRevealed = true;
    const gm = $('gachaResultModal');
    if(gm) gm.classList.remove('showtime');
    const gc = $('gachaCinema'); if(gc) gc.className = 'gacha-cinema hidden';
    const gcard = $('gachaCard'); if(gcard) gcard.classList.remove('cinema-open');
    ALL_MODALS.forEach(closeModal);
    if(confirmResolver){ const r = confirmResolver; confirmResolver = null; r(false); }
  }
  function enterLanding(){
    closeAllModals();
    G.phase = 'landing';
    document.body.dataset.state = 'landing';
    $('landing').classList.remove('hidden');
    $('hud').classList.add('hidden');
    $('gameover').classList.add('hidden');
    $('countdown').classList.add('hidden');
    $('comboWrap').classList.add('hidden');
    resetRunState();
    setAuthMode('login');
    refreshAccountUI();
  }
  function startRun(opts){
    if(!getCurrentAccount()){ toast('请先登录', 'danger'); return; }
    if(G.phase === 'countdown' || G.phase === 'playing') return;
    const tutOpt = !!(opts && opts.tutorial === true);
    const toyResume = !!(opts && opts._toyResume === true);
    if(!tutOpt && !toyResume && window.STARLOOP_TOY && window.STARLOOP_TOY.isEnabled){
      const resume = { tutorial: false, rewardEligible: !!(opts && opts.rewardEligible), _toyResume: true };
      if(window.STARLOOP_TOY.interceptStart(function(){ startRun(resume); })) return;
    }
    const save = getCurrentSave();
    closeAllModals();
    Sound.ensure(); if(Sound.ctx) Sound.setEnabled(soundOn); Sound.sfx('click');
    resetRunState();
    if(tutOpt){
      G.tutorial = {
        active: true, step: 0, visited: { 0:false, 1:false, 2:false },
        usedAction: null, respawning: false, respawnT: 0,
        cleared: false, rewardEligible: !!opts.rewardEligible, readyToFinish: false
      };
    }
    G.phase = 'countdown';
    document.body.dataset.state = 'countdown';
    $('landing').classList.add('hidden');
    $('gameover').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('comboWrap').classList.add('hidden');
    $('runHint').style.opacity = '1';
    G.player.shields = tutOpt ? 0 : ((save.upgrades.shield || 0) + (window.STARLOOP_TOY ? window.STARLOOP_TOY.extraShields() : 0));
    G.skin = save.equippedSkin || 'default';
    const cd = $('countdownText');
    cd.textContent = '3';
    cd.style.animation = 'none'; void cd.offsetWidth; cd.style.animation = '';
    $('countdown').classList.remove('hidden');
    initTrack();
    updateHud();
    updateComboUI();
    $('countdown').classList.remove('hidden');
    save.lastPlayed = Date.now();
    persistDB();
  }

  /* ---------------- 新手剧情与训练 ---------------- */
  function openTutorialStory(){
    if(!getCurrentAccount()) return;
    closeAllModals();
    $('tutPilotName').textContent = currentUser || '新兵';
    openModal('tutorialStoryModal');
    Sound.sfx('click');
  }
  function startTutorial(){
    const save = getCurrentSave();
    if(!save){ toast('请先登录', 'danger'); return; }
    closeModal('tutorialStoryModal');
    closeModal('tutorialDoneModal');
    startRun({ tutorial: true, rewardEligible: !save.tutorialDone });
  }
  function skipTutorial(){
    const save = getCurrentSave();
    if(save && !save.tutorialDone){
      save.tutorialDone = true;
      save.lastPlayed = Date.now();
      persistDB();
    }
    closeModal('tutorialStoryModal');
    closeModal('tutorialDoneModal');
    refreshAccountUI();
    Sound.sfx('click');
    toast('已跳过新手训练，随时可以在「操作说明」里重看教程');
  }
  function tutorialBanner(retryText){
    const tut = G.tutorial; if(!tut) return;
    const b = $('tutorialBanner');
    if(!b) return;
    if(!tut.active || tut.step >= 5){ b.classList.add('hidden'); return; }
    b.classList.remove('hidden');
    $('tutCount').textContent = '新手训练 ' + (tut.step + 1) + ' / 5';
    $('tutTitle').textContent = (retryText ? '露娜：别慌，再来一次 · ' : '') + TUT_TITLES[tut.step];
    $('tutText').textContent = retryText || TUT_HINTS[tut.step];
    $('tutBar').style.width = (tut.step / 5 * 100).toFixed(0) + '%';
    $('tutTitle').style.color = retryText ? '#ffd479' : '';
  }
  function spawnTutorialTarget(){
    const tut = G.tutorial;
    if(!tut || !tut.active) return;
    const lane = G.player.lane;
    if(tut.step === 1){
      addObstacle('low', lane, -27);
      G.obstacles[G.obstacles.length - 1].tutorialStep = 1;
    } else if(tut.step === 2){
      addObstacle('gate', lane, -27);
      G.obstacles[G.obstacles.length - 1].tutorialStep = 2;
    } else if(tut.step === 3){
      addObstacle('tall', lane, -32);
      G.obstacles[G.obstacles.length - 1].tutorialStep = 3;
    } else if(tut.step === 4){
      addPickup('shard', lane, 1.16, -22);
      G.pickups[G.pickups.length - 1].tutorialStep = 4;
    }
  }
  function setTutorialStep(step){
    const tut = G.tutorial;
    if(!tut || !tut.active) return;
    tut.step = step;
    tut.usedAction = null;
    tut.cleared = false;
    tut.respawning = false; tut.respawnT = 0;
    G.obstacles = []; G.pickups = [];
    tutorialBanner(null);
    if(step >= 1 && step <= 4) spawnTutorialTarget();
  }
  function tutorialStepSuccess(){
    const tut = G.tutorial;
    if(!tut || !tut.active) return;
    const finished = tut.step;
    if(finished >= 5) return;
    toast('✓ ' + TUT_TITLES[finished] + ' 完成！', 'gold');
    Sound.sfx('upgrade');
    if(finished + 1 >= 5){
      tut.step = 5; tut.readyToFinish = true;
      const b = $('tutorialBanner');
      if(b) b.classList.add('hidden');
      return;
    }
    setTutorialStep(finished + 1);
  }
  function tutorialRetry(reason){
    const tut = G.tutorial;
    if(!tut || !tut.active) return;
    if(tut.respawning) return;
    tut.respawning = true; tut.respawnT = 1.25; tut.usedAction = null;
    tut.cleared = false;
    for(const o of G.obstacles){ if(o.tutorialStep) o.dead = true; }
    for(const pk of G.pickups){ if(pk.tutorialStep) pk.dead = true; }
    G.shake = Math.max(G.shake, 0.22);
    Sound.sfx('shieldhit');
    tutorialBanner(reason || TUT_RETRY[tut.step] || '露娜拉住了你，我们再试一次！');
  }
  function tutorialHit(o){
    if(o) o.dead = true;
    tutorialRetry(TUT_RETRY[G.tutorial ? G.tutorial.step : 1]);
  }
  function updateTutorial(dt){
    const tut = G.tutorial;
    if(!tut || !tut.active) return;
    if(tut.readyToFinish){ completeTutorial(); return; }
    if(tut.step === 0){
      const lane = G.player.lane;
      if(lane === 0) tut.visited[0] = true;
      if(lane === 2) tut.visited[2] = true;
      if(tut.visited[0] && tut.visited[2]) tutorialStepSuccess();
      return;
    }
    if(tut.respawning){
      tut.respawnT -= dt;
      if(tut.respawnT <= 0){
        tut.respawnT = 0; tut.respawning = false;
        tutorialBanner(null);
        spawnTutorialTarget();
      }
    }
  }
  function completeTutorial(){
    const tut = G.tutorial;
    if(!tut || !tut.active) return;
    tut.active = false;
    const save = getCurrentSave();
    let reward = 0;
    if(save){
      if(!save.tutorialDone){
        save.tutorialDone = true;
        if(tut.rewardEligible){ reward = 50; save.stardust += reward; save.totalStardust += reward; }
      }
      save.lastPlayed = Date.now();
      persistDB();
    }
    Sound.sfx(reward > 0 ? 'record' : 'achieve');
    enterLanding();
    $('tutorialReward').textContent = reward > 0 ? '✦ 训练奖励 +50 星尘' : '本次为复训，不再重复发放星尘奖励';
    openModal('tutorialDoneModal');
    if(reward > 0) toast('🎓 新手训练完成！奖励 +50 星尘', 'gold');
  }
  function finishRun(){
    const save = getCurrentSave();
    if(!save){ enterLanding(); return; }
    const score = Math.floor(G.score);
    const dist = Math.floor(G.distance);
    let earned = G.runStardust + Math.floor(dist / 12) + Math.floor(score / 400);
    if(window.STARLOOP_TOY) earned = window.STARLOOP_TOY.modifyEarned(earned);
    const prevBest = save.best;
    const isRecord = score > prevBest && score > 0;
    const run = { dist, pickups: G.pickupCount, maxCombo: G.maxCombo, blocks: G.blocks };
    save.totalRuns += 1;
    save.totalDistance += dist;
    save.totalPickups += G.pickupCount;
    save.totalStardust += earned;
    save.stardust += earned;
    save.best = Math.max(save.best, score);
    save.bestDistance = Math.max(save.bestDistance, dist);
    save.maxCombo = Math.max(save.maxCombo, G.maxCombo);
    save.lastPlayed = Date.now();
    const newly = checkAchievements(save, run);
    persistDB();
    G.phase = 'gameover';
    G.pendingFinish = false;
    document.body.dataset.state = 'gameover';
    $('hud').classList.add('hidden');
    $('comboWrap').classList.add('hidden');
    $('gameover').classList.remove('hidden');
    $('goSub').textContent = isRecord
      ? '新纪录！星环为你亮起了更亮的灯。'
      : (prevBest > 0 && score >= prevBest * 0.8 ? '离你的历史最佳只差一点点，再冲一次！' : '星环还在等你再次出发。');
    $('goRecord').classList.toggle('hidden', !isRecord);
    $('goScore').textContent = fmt(score);
    $('goEarned').innerHTML = '本局获得 <b>✦ ' + fmt(earned) + '</b> 星尘 · 账户余额 <b>✦ ' + fmt(save.stardust) + '</b>';
    $('goDist').textContent = fmt(dist) + 'm';
    $('goPickups').textContent = fmt(G.pickupCount);
    $('goCombo').textContent = fmt(G.maxCombo);
    $('goBlocks').textContent = fmt(G.blocks);
    $('goUnlocks').textContent = newly.length ? '🏅 解锁新徽章：' + newly.map(a=>a.name).join('、') : '';
    if(isRecord) Sound.sfx('record');
    else if(newly.length) Sound.sfx('achieve');
    newly.forEach(a=>{ setTimeout(()=>toast('🏅 解锁徽章：' + a.name, 'gold'), 180); });
    refreshAccountUI();
  }
  function pauseGame(){
    if(G.phase !== 'playing') return;
    G.phase = 'paused';
    document.body.dataset.state = 'paused';
    Sound.sfx('click');
    openModal('pauseModal');
  }
  function resumeGame(){
    if(G.phase !== 'paused') return;
    closeModal('pauseModal');
    G.phase = 'playing';
    document.body.dataset.state = 'playing';
    Sound.sfx('click');
  }

  /* ---------------- 玩家操作 ---------------- */
  function moveLane(dir){
    if(G.phase !== 'playing') return;
    const p = G.player;
    const next = clamp(p.lane + dir, 0, 2);
    if(next !== p.lane){
      p.lane = next;
      if(G.tutorial && G.tutorial.active && G.tutorial.step === 3) G.tutorial.usedAction = 'move';
      Sound.sfx('click');
      spawnBurst(p.x, p.y - 0.15, 0.3, [0.3,0.85,1.0], 4, 1.2, 0.09);
    }
  }
  function doJump(){
    if(G.phase !== 'playing') return;
    const p = G.player;
    if(p.y <= GROUND_Y + 0.025){
      p.vy = JUMP_V;
      p.sliding = false; p.slideT = 0;
      if(G.tutorial && G.tutorial.active && G.tutorial.step === 1) G.tutorial.usedAction = 'jump';
      Sound.sfx('jump');
      spawnBurst(p.x, GROUND_Y - 0.1, 0.35, [0.3,0.8,1.0], 8, 1.8, 0.12);
    }
  }
  function doSlide(){
    if(G.phase !== 'playing') return;
    const p = G.player;
    if(!p.sliding){
      Sound.sfx('slide');
      spawnBurst(p.x, p.y - 0.15, 0.25, [0.75,0.45,1.0], 8, 1.6, 0.11);
    }
    p.sliding = true; p.slideT = 0.82;
    if(G.tutorial && G.tutorial.active && G.tutorial.step === 2) G.tutorial.usedAction = 'slide';
    if(p.y > GROUND_Y + 0.025) p.vy = Math.min(p.vy, -19);
  }

  /* ---------------- 粒子 ---------------- */
  function spawnBurst(x, y, z, color, count, speed, size){
    for(let i=0;i<count;i++){
      const a = Math.random() * Math.PI * 2;
      const c = Math.acos(Math.random() * 2 - 1);
      const v = speed * (0.3 + Math.random() * 0.85);
      const life = 0.42 + Math.random() * 0.45;
      const col = Array.isArray(color[0]) ? color[Math.floor(Math.random()*color.length)] : color;
      G.particles.push({
        x, y, z,
        vx: Math.sin(c) * Math.cos(a) * v,
        vy: Math.cos(c) * v * 0.75 + 0.6,
        vz: Math.sin(c) * Math.sin(a) * v * 0.6,
        life, max: life, size: size * (0.55 + Math.random() * 0.8),
        color: col
      });
    }
    if(G.particles.length > 580) G.particles.splice(0, G.particles.length - 580);
  }
  function updateParticles(dt, drift){
    for(let i=0;i<G.particles.length;i++){
      const p = G.particles[i];
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + drift) * dt;
      p.vy -= 4.2 * dt;
      p.vx *= (1 - 1.3 * dt);
    }
    if(G.particles.length) G.particles = G.particles.filter(p=>p.life > 0);
  }

  /* ---------------- 赛道生成 ---------------- */
  function randomObstacleType(){
    const r = Math.random();
    return r < 0.36 ? 'low' : (r < 0.67 ? 'gate' : 'tall');
  }
  function addObstacle(type, lane, z){
    G.obstacles.push({ type, lane, x: LANES[lane], z, phase: Math.random() * 6.28, dead: false });
  }
  function spawnObstacleRow(z, initial){
    if(initial){
      const types = ['low', 'gate', 'tall'];
      addObstacle(types[initial-1] || randomObstacleType(), 1, z);
      return;
    }
    const dist = G.distance;
    const r = Math.random();
    if(dist > 320 && r < Difficulty.doubleLaneChance(dist)){
      const safe = Math.floor(Math.random() * 3);
      const lanes = [0,1,2].filter(l=>l !== safe);
      lanes.forEach(l=> addObstacle(randomObstacleType(), l, z + rand(-0.6, 0.6)));
    } else {
      addObstacle(randomObstacleType(), Math.floor(Math.random() * 3), z);
    }
  }
  function clearSpot(lane, z, margin){
    for(const o of G.obstacles){
      if(o.dead) continue;
      if(o.lane === lane && Math.abs(o.z - z) < margin) return false;
    }
    return true;
  }
  function addPickup(type, lane, y, z){
    G.pickups.push({ type, lane, x: LANES[lane], y, z, phase: Math.random() * 6.28, dead: false });
  }
  function addPickupIfClear(type, lane, y, z){
    if(!clearSpot(lane, z, 2.4)) return false;
    addPickup(type, lane, y, z);
    return true;
  }
  function spawnPickupPattern(z, forced){
    const pattern = forced || (function(){
      const r = Math.random();
      if(r < 0.11) return 'shield';
      if(r < 0.31) return 'crystal';
      if(r < 0.55) return 'zigzag';
      if(r < 0.78) return 'arc';
      return 'trail';
    })();
    if(pattern === 'shield'){
      const lane = Math.floor(Math.random() * 3);
      addPickupIfClear('shield', lane, 1.15, z);
    } else if(pattern === 'crystal'){
      const lane = Math.floor(Math.random() * 3);
      for(let i=0;i<2;i++) addPickupIfClear('crystal', lane, 1.26, z - i * 3.2);
    } else if(pattern === 'zigzag'){
      const seq = Math.random() < 0.5 ? [0,1,2,2,1,0] : [2,1,0,0,1,2];
      for(let i=0;i<seq.length;i++) addPickupIfClear('shard', seq[i], 1.12, z - i * 2.4);
    } else if(pattern === 'arc'){
      const lane = Math.floor(Math.random() * 3);
      const ys = [1.15, 1.65, 2.15, 2.38, 2.0, 1.45, 1.12];
      for(let i=0;i<ys.length;i++) addPickupIfClear('shard', lane, ys[i], z - i * 2.4);
    } else {
      const lane = forced ? 1 : Math.floor(Math.random() * 3);
      const count = 5 + Math.floor(Math.random() * 2);
      for(let i=0;i<count;i++) addPickupIfClear('shard', lane, 1.12, z - i * 2.35);
    }
  }
  function initTrack(){
    G.obstacles = []; G.pickups = []; G.particles = [];
    if(G.tutorial && G.tutorial.active){
      const tut = G.tutorial;
      tut.step = 0; tut.visited = { 0:false, 1:false, 2:false };
      tut.usedAction = null; tut.cleared = false; tut.respawning = false; tut.respawnT = 0;
      tutorialBanner(null);
      return;
    }
    // 前三关一样的教学障碍：红路障（跳）、紫光门（滑铲）、暗色石碑（变道）
    spawnObstacleRow(-32, 1);
    spawnObstacleRow(-56, 2);
    spawnObstacleRow(-80, 3);
    spawnObstacleRow(-106, 0);
    spawnObstacleRow(-129, 0);
    // 开场就能吃到的星屑
    for(let i=0;i<5;i++) addPickupIfClear('shard', 1, 1.12, -10 - i * 2.3);
    spawnPickupPattern(-42, 'arc');
    spawnPickupPattern(-66, 'zigzag');
    spawnPickupPattern(-92, 'crystal');
    spawnPickupPattern(-112, 'trail');
    G.pickupTimer = 1.25;
  }

  /* ---------------- 拾取 ---------------- */
  function collectPickup(pk){
    pk.dead = true;
    G.pickupCount++;
    const p = G.player;
    if(pk.type === 'shield'){
      const save = getCurrentSave();
      const cap = Math.max(1, (save && save.upgrades.shield) || 1);
      if(p.shields < cap){
        p.shields++;
        popup('🛡️ 护盾 +1', '#8bffbe');
      } else {
        G.bonusScore += 80;
        popup('护盾已满 +80', '#bdffd9');
      }
      Sound.sfx('shieldup');
      spawnBurst(pk.x, pk.y, pk.z, PALETTE.green, 18, 2.4, 0.14);
      updateComboUI();
      return;
    }
    G.combo++;
    if(G.combo > G.maxCombo) G.maxCombo = G.combo;
    G.comboTimer = COMBO_TIME;
    let base, dust, color, sound, prefix;
    if(pk.type === 'crystal'){
      base = 250; dust = 8; color = PALETTE.gold; sound = 'crystal'; prefix = '💎 +';
    } else {
      base = 100; dust = 2; color = PALETTE.cyan; sound = 'shard'; prefix = '✦ +';
    }
    const mult = 1 + Math.min(G.combo - 1, 20) * 0.05;
    const pts = Math.round(base * mult);
    G.bonusScore += pts;
    G.runStardust += dust;
    popup(prefix + pts + (mult > 1.01 ? ' ×' + mult.toFixed(2) : ''), pk.type === 'crystal' ? '#ffd66b' : '#7ff3ff');
    Sound.sfx(sound);
    spawnBurst(pk.x, pk.y, pk.z, color, pk.type === 'crystal' ? 22 : 11, 2.3, 0.13);
    if(G.tutorial && G.tutorial.active && pk.tutorialStep === 4) G.tutorial.readyToFinish = true;
    updateComboUI();
  }

  /* ---------------- 死亡与碰撞 ---------------- */
  function die(){
    if(G.phase !== 'playing') return;
    G.phase = 'dead';
    G.deathT = 0;
    G.pendingFinish = true;
    G.shake = 0.6;
    G.player.sliding = false;
    document.body.dataset.state = 'dead';
    $('countdown').classList.add('hidden');
    $('comboWrap').classList.add('hidden');
    Sound.sfx('death');
    const p = G.player;
    spawnBurst(p.x, p.y, 0, [PALETTE.cyan, PALETTE.pink, PALETTE.gold, PALETTE.violet], 80, 7.2, 0.22);
    spawnBurst(p.x, p.y, 0, [1.0,0.9,0.7], 20, 10, 0.3);
  }

  /* ---------------- HUD ---------------- */
  function updateHud(){
    const p = G.player;
    $('scoreVal').textContent = fmt(G.score);
    $('distVal').textContent = fmt(Math.floor(G.distance));
    const save = getCurrentSave();
    const bestNow = save ? Math.max(save.best, Math.floor(G.score)) : Math.floor(G.score);
    $('bestHud').textContent = fmt(bestNow);
    $('speedVal').textContent = String(Math.round(G.speed * 3.6));
    $('speedFill').style.width = clamp(8 + (G.speed - 15) / (38 - 15) * 92, 8, 100).toFixed(1) + '%';
    const pips = p.shields > 0 ? '🛡'.repeat(Math.min(4, p.shields)) : '—';
    if($('shieldPips').textContent !== pips) $('shieldPips').textContent = pips;
    $('stardustVal').textContent = fmt(G.runStardust);
  }
  function updateComboUI(){
    const show = G.combo >= 2;
    $('comboWrap').classList.toggle('hidden', !show);
    if(show){
      $('comboText').textContent = '连击 ×' + G.combo;
      $('comboBar').style.transform = 'scaleX(' + clamp(G.comboTimer / COMBO_TIME, 0, 1).toFixed(3) + ')';
    }
  }

  /* ---------------- 每帧更新 ---------------- */
  function updateCountdown(dt){
    G.countdown -= dt;
    const el = $('countdownText');
    if(G.countdown > 0){
      const n = Math.ceil(G.countdown);
      if(n !== G.lastCount){
        G.lastCount = n;
        el.textContent = String(n);
        el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
        Sound.sfx('tick');
      }
    } else {
      G.phase = 'playing';
      document.body.dataset.state = 'playing';
      el.textContent = 'GO!';
      el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
      Sound.sfx('go');
      G.goFlash = 0.65;
      updateHud();
    }
  }
  function updatePlaying(dt){
    if(G.goFlash > 0){ G.goFlash -= dt; if(G.goFlash <= 0) $('countdown').classList.add('hidden'); }
    const save = getCurrentSave(); if(!save) return;
    const p = G.player;
    G.runTime += dt;
    G.speed = Difficulty.speedForDistance(G.scroll);
    G.scroll += G.speed * dt;
    G.distance = G.scroll;
    const engLv = save.upgrades.engine || 0;
    G.score = Math.floor(G.distance * (1 + engLv * 0.08) + G.bonusScore);
    if(G.shake > 0) G.shake = Math.max(0, G.shake - dt * 1.8);
    if(G.invincible > 0) G.invincible -= dt;

    // 横向变道
    const targetX = LANES[p.lane];
    p.x += (targetX - p.x) * Math.min(1, dt * 13);
    p.bank = clamp((targetX - p.x) / 2.2 * 1.15, -1, 1);

    // 滑铲计时
    if(p.slideT > 0){ p.slideT -= dt; if(p.slideT <= 0) p.sliding = false; if(p.slideT < 0) p.slideT = 0; }

    // 跳跃重力
    if(p.y > GROUND_Y + 0.0005 || p.vy !== 0){
      p.vy += GRAVITY * dt;
      p.y += p.vy * dt;
      if(p.y <= GROUND_Y){
        p.y = GROUND_Y; p.vy = 0;
        if(!p.sliding) spawnBurst(p.x, GROUND_Y - 0.12, 0.25, [0.25,0.65,1.0], 6, 1.3, 0.09);
      }
    }

    // 连击计时
    if(G.combo > 0){
      G.comboTimer -= dt;
      if(G.comboTimer <= 0){ G.combo = 0; G.comboTimer = 0; }
    }
    if(G.runTime > 6) $('runHint').style.opacity = '0';
    if(G.tutorial && G.tutorial.active){
      updateTutorial(dt);
      if(G.phase !== 'playing') return;
    }

    // 障碍移动与碰撞
    for(let i=0;i<G.obstacles.length;i++){
      const o = G.obstacles[i];
      if(o.dead) continue;
      const prevZ = o.z;
      o.z += G.speed * dt;
      // 用整段位移做扫掠判定：高速或低帧率时也不会一帧跨过碰撞窗口。
      if(Math.abs(o.x - p.x) < 1.15 && Difficulty.sweptCrosses(prevZ, o.z, 0.95)){
        let pass = false;
        if(o.type === 'low') pass = (p.y - GROUND_Y) > 0.6;
        else if(o.type === 'gate') pass = !!p.sliding;
        if(pass){
          if(G.tutorial && G.tutorial.active && o.tutorialStep === G.tutorial.step) G.tutorial.cleared = true;
        } else {
          if(G.invincible > 0) continue;
          if(G.tutorial && G.tutorial.active && o.tutorialStep){ tutorialHit(o); continue; }
          o.dead = true;
          if(p.shields > 0){
            p.shields--;
            G.blocks++;
            G.invincible = 0.8;
            G.shake = 0.34;
            G.combo = 0; G.comboTimer = 0;
            Sound.sfx('shieldhit');
            spawnBurst(p.x, p.y, o.z, [PALETTE.green, PALETTE.cyan], 34, 4.2, 0.17);
            popup('🛡️ 护盾抵挡', '#8bffbe');
            updateComboUI();
          } else {
            die();
            return;
          }
        }
      }
      if(G.tutorial && G.tutorial.active && o.tutorialStep && !o.dead && o.z > 1.05){
        o.dead = true;
        if((o.tutorialStep === 1 || o.tutorialStep === 2) && !G.tutorial.cleared){
          tutorialRetry(o.tutorialStep === 1
            ? '跳得不错！不过要跳得更准一点——等红色路障靠近再起跳，从它正上方越过去。'
            : '滑铲动作对了！不过要滑得更准一点——等紫色光门靠近再按 S / ↓ 滑铲穿过。');
          continue;
        }
        tutorialStepSuccess();
        return;
      }
    }
    if(G.obstacles.length) G.obstacles = G.obstacles.filter(o=>!o.dead && o.z < 7.5);

    // 拾取物移动、磁吸、拾取
    const magLv = save.upgrades.magnet || 0;
    const toyMag = window.STARLOOP_TOY ? window.STARLOOP_TOY.magnetBonus() : 0;
    const magR = 0.8 + magLv * 2.4 + toyMag;
    for(let i=0;i<G.pickups.length;i++){
      const pk = G.pickups[i];
      if(pk.dead) continue;
      const prevZ = pk.z;
      pk.z += G.speed * dt;
      if((magLv > 0 || toyMag > 0) && !pk.dead && pk.z < 1.2){
        const dx = p.x - pk.x, dy = (p.y + 0.1) - pk.y, dz = 0 - pk.z;
        const dist = Math.hypot(dx, dy, dz);
        if(dist < magR && Math.abs(pk.z) < 3.5){
          const k = Math.min(1, dt * 15);
          pk.x += dx * k; pk.y += dy * k * 0.9;
          pk.z += dz * Math.min(1, dt * 5);
        }
      }
      const dx = pk.x - p.x, dy = pk.y - p.y;
      if(Difficulty.sweptCrosses(prevZ, pk.z, 1.05) && Math.abs(dx) < 1.0 && Math.abs(dy) < 1.12){
        collectPickup(pk);
      }
      if(G.tutorial && G.tutorial.active && pk.tutorialStep === 4 && !pk.dead && pk.z > 1.3){
        pk.dead = true;
        tutorialRetry(TUT_RETRY[4]);
      }
    }
    if(G.tutorial && G.tutorial.active && G.tutorial.readyToFinish){
      updateTutorial(0);
      return;
    }
    if(G.pickups.length) G.pickups = G.pickups.filter(pk=>!pk.dead && pk.z < 8);

    if(!G.tutorial || !G.tutorial.active){
      // 持续推进障碍波次
      let minObstacleZ = Infinity;
      for(const o of G.obstacles){ if(!o.dead && o.z < minObstacleZ) minObstacleZ = o.z; }
      if(minObstacleZ > -106) spawnObstacleRow(G.obstacles.length ? -128 : -118, 0);

      // 星能新波次
      G.pickupTimer -= dt;
      if(G.pickupTimer <= 0){
        spawnPickupPattern(-120);
        G.pickupTimer = rand(1.15, 1.95);
      }
    }

    // 引擎尾焰粒子
    G.trailTimer -= dt;
    while(G.trailTimer <= 0){
      G.trailTimer += 0.028;
      for(const sx of [-0.27, 0.27]){
        const life = 0.25 + Math.random() * 0.2;
        G.particles.push({
          x: p.x + sx + rand(-0.04,0.04), y: p.y - 0.05 + rand(-0.04,0.04), z: 0.52,
          vx: rand(-0.3,0.3), vy: rand(-0.5,-0.1), vz: 1.2 + Math.random(),
          life, max: life, size: 0.15 + Math.random() * 0.1,
          color: Math.random() < 0.35 ? [0.35,0.75,1.0] : [1.0,0.45,0.2]
        });
      }
    }
    updateParticles(dt, G.speed * 0.75);
    updateHud();
    updateComboUI();
  }

  /* ---------------- 渲染主循环 ---------------- */
  let lastTs = 0;
  function frame(ts){
    requestAnimationFrame(frame);
    let dt = lastTs ? (ts - lastTs) / 1000 : 0.016;
    lastTs = ts;
    if(!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.05);
    if(G.phase !== 'paused') G.animTime += dt;
    const orientationLocked = document.body.classList.contains('portrait-lock');
    if(G.phase === 'countdown'){ if(!orientationLocked) updateCountdown(dt); }
    else if(G.phase === 'playing'){ if(!orientationLocked) updatePlaying(dt); }
    else if(G.phase === 'dead'){
      G.deathT += dt;
      G.shake *= Math.max(0, 1 - dt * 3.2);
      updateParticles(dt, G.speed * 0.45);
      if(G.pendingFinish && G.deathT >= 0.95) finishRun();
    } else if(G.phase === 'landing'){
      updateParticles(dt, 0);
    }
    if(renderer && renderer.ok){
      try{ renderer.render(G, G.animTime); }
      catch(err){
        console.error('render error', err);
        renderer.ok = false;
        openModal('webglError');
      }
    }
    try{ renderSkinPreviews(ts); }catch(e){}
    try{ syncMusicMode(); }catch(e){}
  }

  /* ---------------- 管理员后台 ---------------- */
  let adminImportMode = null;
  let adminEditName = null;
  function openAdminLogin(){
    Sound.sfx('click');
    $('adminError').textContent = '';
    $('adminPass').value = '';
    openModal('adminLoginModal');
    setTimeout(()=>{ try{ $('adminPass').focus(); }catch(e){} }, 60);
  }
  async function submitAdminLogin(){
    const pw = $('adminPass').value;
    $('adminError').textContent = '';
    let ok = false;
    try{ ok = await adminLogin(pw); }catch(e){ ok = false; }
    if(!ok){
      $('adminError').textContent = '管理员密码不正确，请再试一次';
      $('adminPass').select();
      Sound.sfx('click');
      return;
    }
    $('adminPass').value = '';
    closeModal('adminLoginModal');
    openAdminPanel();
  }
  function openAdminPanel(){
    Sound.sfx('import');
    renderAdminPlayers();
    openModal('adminModal');
  }
  function renderAdminPlayers(){
    const names = Object.keys(db.accounts);
    let dust = 0, best = 0, runs = 0, lv = 0, badges = 0;
    for(const n of names){
      const s = db.accounts[n].save;
      dust += s.stardust; best = Math.max(best, s.best); runs += s.totalRuns;
      lv += (s.upgrades.engine || 0) + (s.upgrades.shield || 0) + (s.upgrades.magnet || 0);
      badges += (s.achievements || []).length;
    }
    $('adminStats').innerHTML =
      '<div class="admin-stat"><small>玩家总数</small><b>' + fmt(names.length) + ' 位</b></div>' +
      '<div class="admin-stat"><small>当前登录</small><b>' + (currentUser ? escHtml(currentUser) : '无') + '</b></div>' +
      '<div class="admin-stat"><small>星尘总量</small><b>✦ ' + fmt(dust) + '</b></div>' +
      '<div class="admin-stat"><small>全场最高分</small><b>' + fmt(best) + '</b></div>' +
      '<div class="admin-stat"><small>累计飞行 / 徽章</small><b>' + fmt(runs) + ' 次 / ' + fmt(badges) + '</b></div>' +
      '<div class="admin-stat"><small>机库升级总等级</small><b>' + fmt(lv) + '</b></div>';
    $('adminCount').textContent = '（' + names.length + ' 位）';
    const box = $('adminPlayerList');
    if(!names.length){
      box.innerHTML = '<div class="admin-empty">还没有玩家数据。可以点上方「新增玩家数据」创建一位，也可以从 JSON 导入。</div>';
      return;
    }
    box.innerHTML = names.map(n=>{
      const acc = db.accounts[n], s = acc.save;
      const d = new Date(acc.createdAt || Date.now());
      const created = d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
      const isMe = n === currentUser;
      return '<div class="admin-player' + (isMe ? ' current' : '') + '">' +
        '<div class="admin-player-info"><div class="admin-player-name">' + escHtml(n) + (isMe ? '<span class="me-tag">当前登录</span>' : '') + '</div>' +
        '<div class="admin-player-meta">✦ 星尘 ' + fmt(s.stardust) + ' · 最高分 ' + fmt(s.best) + ' · 最远 ' + fmt(s.bestDistance) + 'm · 飞行 ' + fmt(s.totalRuns) + ' 次<br>' +
        '引擎 Lv' + s.upgrades.engine + ' · 护盾 Lv' + s.upgrades.shield + ' · 磁吸 Lv' + s.upgrades.magnet + ' · 徽章 ' + (s.achievements || []).length + '/' + ACHIEVEMENTS.length + ' · 创建于 ' + created + '</div></div>' +
        '<div class="admin-player-actions">' +
        '<button type="button" class="soft-btn" data-admin-action="edit" data-name="' + encodeURIComponent(n) + '">✏️ 修改</button>' +
        '<button type="button" class="soft-btn danger" data-admin-action="delete" data-name="' + encodeURIComponent(n) + '">🗑️ 删除</button>' +
        '</div></div>';
    }).join('');
  }
  async function refreshAfterAdminChange(){
    await hydrateProfileMusic();
    refreshAccountUI();
    if(G.phase === 'landing'){
      resetAuthInputs();
      setAuthMode('login');
    }
    renderAdminPlayers();
  }
  function downloadTextFile(filename, text){
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 1500);
  }
  function fileStamp(){
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }
  async function adminExportAll(){
    const names = Object.keys(db.accounts);
    if(!names.length){ toast('现在没有玩家数据可以导出', 'danger'); return; }
    const ok = await askConfirm('导出所有玩家数据？', '将导出全部 ' + names.length + ' 位玩家的账号（含密码哈希与存档）为 JSON 文件，不包含管理员密码。请妥善保管导出的文件。', '确认导出', false);
    if(!ok) return;
    try{
      downloadTextFile('星环疾驰-全部玩家数据-' + fileStamp() + '.json', await adminExportAllText());
      Sound.sfx('import');
      toast('已导出全部 ' + names.length + ' 位玩家的数据', 'gold');
    }catch(err){ toast('导出失败：' + (err.message || err), 'danger'); }
  }
  async function handleAdminImportFile(e){
    const file = e.target.files && e.target.files[0];
    const mode = adminImportMode;
    adminImportMode = null;
    if(!file) return;
    let text = '';
    try{ text = await file.text(); }
    catch(err){ toast('读取文件失败：' + (err.message || err), 'danger'); e.target.value = ''; return; }
    e.target.value = '';
    let incoming;
    try{ incoming = parseSaveFile(text); }
    catch(err){ toast('读取失败：' + (err.message || err), 'danger'); return; }
    const names = Object.keys(incoming.accounts);
    if(!mode) return;
    if(mode === 'add'){
      const ok = await askConfirm('追加导入玩家数据？', '文件「' + file.name + '」里有 ' + names.length + ' 位玩家。\n只新增当前不存在的玩家；已存在的玩家会被跳过，不会删除或改动任何现有玩家。', '确认追加导入', false);
      if(!ok) return;
      try{
        const r = await adminImportAdd(text);
        await refreshAfterAdminChange();
        Sound.sfx('import');
        toast('追加导入完成：新增 ' + r.added + ' 位，跳过 ' + r.skipped + ' 位已存在玩家', 'gold');
      }catch(err){ toast('追加导入失败：' + (err.message || err), 'danger'); }
    } else if(mode === 'replace'){
      const existing = Object.keys(db.accounts).length;
      const ok = await askConfirm('覆盖导入玩家数据？', '⚠️ 将先删除现有全部 ' + existing + ' 位玩家的账号与进度，再用文件里的 ' + names.length + ' 位玩家替换。此操作无法恢复！建议先导出备份。', '清空现有并覆盖导入', true);
      if(!ok) return;
      try{
        const r = await adminImportReplace(text);
        await refreshAfterAdminChange();
        Sound.sfx('import');
        toast('覆盖导入完成：已清空原有 ' + r.removed + ' 位，导入 ' + r.imported + ' 位玩家', 'gold');
      }catch(err){ toast('覆盖导入失败：' + (err.message || err), 'danger'); }
    }
  }
  function openAdminEditPlayer(name){
    const acc = db.accounts[name];
    if(!acc){ toast('找不到这个玩家', 'danger'); return; }
    adminEditName = name;
    const s = acc.save;
    $('editPlayerName').textContent = name;
    $('editBest').value = s.best; $('editBestDistance').value = s.bestDistance;
    $('editTotalRuns').value = s.totalRuns; $('editTotalDistance').value = s.totalDistance;
    $('editTotalPickups').value = s.totalPickups; $('editTotalStardust').value = s.totalStardust;
    $('editStardust').value = s.stardust; $('editMaxCombo').value = s.maxCombo;
    $('editEngine').value = s.upgrades.engine || 0; $('editShield').value = s.upgrades.shield || 0; $('editMagnet').value = s.upgrades.magnet || 0;
    const got = (s.achievements || []).map(id => (ACHIEVEMENTS.find(a=>a.id===id) || {}).name || id);
    $('editAchievements').textContent = '已解锁徽章：' + (got.length ? got.join('、') : '无');
    openModal('adminEditModal');
  }
  async function handleAdminEditSave(){
    const name = adminEditName;
    if(!name || !db.accounts[name]){ toast('找不到这个玩家', 'danger'); return; }
    const num = (id, min, max) => clamp(Math.floor(Number($(id).value) || 0), min, max);
    const patch = {
      best: num('editBest', 0, 1e12), bestDistance: num('editBestDistance', 0, 1e12),
      totalRuns: num('editTotalRuns', 0, 1e12), totalDistance: num('editTotalDistance', 0, 1e15),
      totalPickups: num('editTotalPickups', 0, 1e12), totalStardust: num('editTotalStardust', 0, 1e15),
      stardust: num('editStardust', 0, 1e15), maxCombo: num('editMaxCombo', 0, 1e12),
      upgrades: { engine: num('editEngine', 0, 8), shield: num('editShield', 0, 3), magnet: num('editMagnet', 0, 4) }
    };
    const ok = await askConfirm('确认修改玩家「' + name + '」的数据？', '将修改：最高分 ' + fmt(patch.best) + '、星尘余额 ' + fmt(patch.stardust) + '、引擎 Lv' + patch.upgrades.engine + '、护盾 Lv' + patch.upgrades.shield + '、磁吸 Lv' + patch.upgrades.magnet + ' 等数据。修改立即生效。', '确认保存修改', false);
    if(!ok) return;
    try{
      adminUpdatePlayerSave(name, patch);
      closeModal('adminEditModal');
      await refreshAfterAdminChange();
      Sound.sfx('upgrade');
      toast('已修改玩家「' + name + '」的数据', 'gold');
    }catch(err){ toast('修改失败：' + (err.message || err), 'danger'); }
  }
  async function handleAdminDeletePlayer(name){
    if(!Object.prototype.hasOwnProperty.call(db.accounts, name)) return;
    const ok = await askConfirm('删除玩家「' + name + '」？', '将永久删除该玩家的账号、密码、星尘、升级、徽章和全部飞行记录，无法恢复！', '永久删除玩家', true);
    if(!ok) return;
    try{
      await adminDeletePlayer(name);
      await refreshAfterAdminChange();
      Sound.sfx('death');
      toast('已删除玩家「' + name + '」', 'gold');
    }catch(err){ toast('删除失败：' + (err.message || err), 'danger'); }
  }
  async function handleAdminClearItems(){
    const count = Object.keys(db.accounts).length;
    if(!count){ toast('没有玩家数据可以清除', 'danger'); return; }
    const ok = await askConfirm('清除所有玩家道具？', '将把所有 ' + count + ' 位玩家的机库升级（引擎 / 护盾 / 磁吸等级）重置为 Lv0。\n星尘余额、最高分、飞行记录、徽章和账号密码都会保留。', '确认清除所有道具', true);
    if(!ok) return;
    try{
      const r = adminClearAllUpgrades();
      await refreshAfterAdminChange();
      Sound.sfx('shieldhit');
      toast('已重置 ' + r.cleared + ' 位玩家的机库升级（星尘与记录保留）', 'gold');
    }catch(err){ toast('清除失败：' + (err.message || err), 'danger'); }
  }
  async function handleAdminDeleteAll(){
    const count = Object.keys(db.accounts).length;
    if(!count){ toast('现在没有任何玩家数据', 'danger'); return; }
    const ok = await askConfirm('删除所有玩家数据？', '⚠️ 将永久删除全部 ' + count + ' 位玩家的账号、密码、星尘、升级、徽章和飞行记录，无法恢复！\n建议先使用「导出所有玩家数据」备份。', '删除所有玩家', true);
    if(!ok) return;
    try{
      const r = await adminDeleteAllPlayers();
      await refreshAfterAdminChange();
      Sound.sfx('death');
      toast('已删除全部 ' + r.removed + ' 位玩家的数据', 'danger');
    }catch(err){ toast('删除失败：' + (err.message || err), 'danger'); }
  }
  function openAdminPassModal(){
    closeModal('adminModal');
    $('newAdminPass').value = ''; $('newAdminPass2').value = ''; $('adminPassError').textContent = '';
    openModal('adminPassModal');
    setTimeout(()=>{ try{ $('newAdminPass').focus(); }catch(e){} }, 60);
  }
  async function handleAdminPassSave(){
    const p1 = $('newAdminPass').value, p2 = $('newAdminPass2').value;
    $('adminPassError').textContent = '';
    if(!p1 || p1.length < 4){ $('adminPassError').textContent = '新密码至少需要 4 位'; return; }
    if(p1 !== p2){ $('adminPassError').textContent = '两次输入的新密码不一致'; return; }
    const ok = await askConfirm('修改管理员密码？', '新密码将立即生效，请牢记新密码。默认密码 123456 会失效。', '确认修改管理员密码', false);
    if(!ok) return;
    try{
      await adminSetPassword(p1);
      closeModal('adminPassModal');
      openModal('adminModal');
      toast('管理员密码已修改', 'gold');
      Sound.sfx('upgrade');
    }catch(err){ $('adminPassError').textContent = err && err.message ? err.message : '修改失败'; }
  }

  /* ---------------- 皮肤商城 / 星环盲盒 / 个人主页 / 主题 ---------------- */
  function displayNameOf(acc){
    if(!acc) return '';
    const nick = acc.save && acc.save.profile && acc.save.profile.nickname;
    return (nick && String(nick).trim()) || acc.name || '';
  }
  function avatarMarkup(save){
    const p = (save && save.profile) || {};
    if(p.avatarImage) return '<img class="avatar-img" alt="自定义头像" src="' + p.avatarImage + '">';
    return escHtml(p.avatar || '🚀');
  }
  function setAvatarEl(el, save){
    if(!el) return;
    const custom = !!(save && save.profile && save.profile.avatarImage);
    el.innerHTML = avatarMarkup(save);
    el.classList.toggle('has-photo', custom);
  }
  function rarityName(r){ return (SKIN_RARITY[r] && SKIN_RARITY[r].name) || '普通'; }
  function rarityClass(r){ return r === 'hidden' ? 'secret' : (SKIN_RARITY[r] ? r : 'common'); }
  function pickWeighted(pool){
    let total = 0;
    for(const p of pool) total += p.weight;
    let r = Math.random() * total;
    for(const p of pool){ r -= p.weight; if(r <= 0) return p; }
    return pool[pool.length - 1];
  }

  /* ---------- 3D 皮肤预览 ---------- */
  const PREVIEW_IDS = { shop:'shopPreviewCanvas', box:'boxPreviewCanvas', wardrobe:'wardrobePreviewCanvas' };
  const PREVIEW_SKINS = { shop:'default', box:'seaking', wardrobe:'default' };
  const previewStates = {};
  function initSkinPreviews(){
    for(const kind of Object.keys(PREVIEW_IDS)){
      const canvas = $(PREVIEW_IDS[kind]);
      if(!canvas) continue;
      const st = { kind, canvas, renderer:null, yaw:-0.55, pitch:-0.08, dragging:false, lastX:0, lastY:0, skin:PREVIEW_SKINS[kind] };
      try{ st.renderer = new Renderer(canvas); }catch(e){ st.renderer = null; }
      canvas.addEventListener('pointerdown', e=>{
        st.dragging = true; st.lastX = e.clientX; st.lastY = e.clientY;
        try{ canvas.setPointerCapture(e.pointerId); }catch(_){}
      });
      canvas.addEventListener('pointermove', e=>{
        if(!st.dragging) return;
        const dx = e.clientX - st.lastX, dy = e.clientY - st.lastY;
        st.lastX = e.clientX; st.lastY = e.clientY;
        st.yaw += dx * 0.012;
        st.pitch = clamp(st.pitch + dy * 0.009, -0.72, 0.72);
      });
      const stop = e=>{
        st.dragging = false;
        try{ if(canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); }catch(_){}
      };
      canvas.addEventListener('pointerup', stop);
      canvas.addEventListener('pointercancel', stop);
      canvas.addEventListener('pointerleave', stop);
      previewStates[kind] = st;
    }
  }
  function renderSkinPreviews(ts){
    const t = (ts || 0) / 1000;
    for(const kind of Object.keys(previewStates)){
      const st = previewStates[kind];
      if(!st || !st.renderer || !st.renderer.ok || !st.canvas || !st.canvas.getClientRects().length) continue;
      if(!st.dragging) st.yaw += 0.0045;
      try{ st.renderer.renderPreview({ skin: st.skin || 'default', preview:{ yaw: st.yaw, pitch: st.pitch, scale: 1.08 } }, t); }catch(e){}
    }
  }

  /* ---------- 主题（深色 / 浅色） ---------- */
  const THEME_KEY = 'starloop_rush_theme';
  let themeMode = 'dark';
  try{ const tv = localStorage.getItem(THEME_KEY); if(tv === 'light' || tv === 'dark') themeMode = tv; }catch(e){}
  function setThemeState(mode, persist){
    themeMode = mode === 'light' ? 'light' : 'dark';
    document.body.dataset.theme = themeMode;
    const hb = $('hudThemeBtn');
    if(hb){ hb.textContent = themeMode === 'light' ? '☾' : '☀'; hb.title = themeMode === 'light' ? '切换到夜间模式' : '切换到日间模式'; }
    if(persist){ try{ localStorage.setItem(THEME_KEY, themeMode); }catch(err){} }
  }
  function mountThemeControl(){
    const dock = $('themeDock');
    if(!dock) return;
    dock.innerHTML = '<theme-button value="' + themeMode + '" size="2"></theme-button>';
    const tb = dock.querySelector('theme-button');
    if(tb) tb.addEventListener('change', (e)=>{
      const d = e && e.detail;
      if(d === 'light' || d === 'dark'){
        // 只更新页面状态，绝不重建正在播放动画的原版开关节点
        setThemeState(d, true);
        Sound.sfx('click');
      }
    });
  }
  function applyTheme(mode){
    setThemeState(mode, false);
    mountThemeControl();
  }
  function toggleTheme(){
    const next = themeMode === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try{ localStorage.setItem(THEME_KEY, themeMode); }catch(e){}
    Sound.sfx('click');
  }

  /* ---------- 场景音乐联动 ---------- */
  function syncMusicMode(){
    if(typeof Sound === 'undefined' || typeof Sound.setMusicMode !== 'function') return;
    let target = 'home';
    if(isOpen('gachaResultModal') || isOpen('blindBoxModal') || isOpen('boxPoolModal')) target = 'box';
    else if(isOpen('shopModal')) target = 'shop';
    else if(isOpen('profileModal')) target = 'profile';
    else if(['countdown','playing','dead','gameover','paused'].includes(G.phase)) target = 'game';
    if(currentMusicMode !== target){
      currentMusicMode = target;
      Sound.setMusicMode(target);
    }
  }

  /* ---------- 皮肤商城 ---------- */
  let shopSelected = 'default';
  function openShop(skinId){
    const save = getCurrentSave(); if(!save) return;
    closeAllModals();
    if(skinId && SKIN_MAP[skinId]) shopSelected = skinId;
    if(!SKIN_MAP[shopSelected]) shopSelected = save.equippedSkin || 'default';
    renderShop();
    openModal('shopModal');
    syncMusicMode();
  }
  function selectShopSkin(id){
    if(!SKIN_MAP[id]) return;
    const save = getCurrentSave();
    if(SKIN_MAP[id].rarity === 'hidden' && !(save && save.ownedSkins.includes(id))){
      toast('隐藏款要抽中后才会揭晓真容哦，去盲盒里碰碰运气吧', 'gold');
      return;
    }
    shopSelected = id;
    Sound.sfx('select');
    renderShop();
  }
  function renderShop(){
    const save = getCurrentSave(); if(!save) return;
    const sel = getSkinById(shopSelected);
    const ps = previewStates.shop; if(ps) ps.skin = sel.id;
    if($('shopBank')) $('shopBank').textContent = '✦ ' + fmt(save.stardust) + ' 星尘';
    if($('shopPreviewName')) $('shopPreviewName').textContent = sel.name;
    if($('shopPreviewTag')){ $('shopPreviewTag').textContent = sel.source === 'box' ? '盲盒限定' : (sel.source === 'toy' ? 'B站应援限定' : '商城皮肤'); }
    if($('shopPreviewRarity')){
      $('shopPreviewRarity').textContent = rarityName(sel.rarity);
      $('shopPreviewRarity').className = 'rarity-pill ' + rarityClass(sel.rarity);
    }
    if($('shopPreviewDesc')) $('shopPreviewDesc').textContent = sel.desc;
    if($('shopPreviewStatus')){
      const __owned = save.ownedSkins.includes(sel.id);
      const __equipped = save.equippedSkin === sel.id;
      $('shopPreviewStatus').textContent = __owned ? (__equipped ? '✅ 当前正在使用' : '✅ 已拥有') : (sel.source === 'shop' ? '售价 ✦' + fmt(sel.price) : (sel.source === 'toy' ? 'B站应援限定 · 完成应援任务解锁' : '盲盒限定 · 去盲盒获取'));
    }
    if($('shopPriceRow')){
      const owned = save.ownedSkins.includes(sel.id);
      const equipped = save.equippedSkin === sel.id;
      if(owned){
        $('shopPriceRow').innerHTML = '<span class="owned-pill">' + (equipped ? '✅ 当前正在使用' : '✅ 已拥有') + '</span>';
      } else if(sel.source === 'shop'){
        const enough = save.stardust >= sel.price;
        $('shopPriceRow').innerHTML = '<span class="price-tag">✦ ' + fmt(sel.price) + '</span><button id="shopBuyPreviewBtn" type="button" class="cta-btn shop' + (enough ? '' : ' poor') + '" data-shop-buy="' + sel.id + '">' + (enough ? '🛍️ 立即购买' : '星尘不足 · 还差 ✦' + fmt(sel.price - save.stardust)) + '</button>';
      } else if(sel.source === 'toy'){
        $('shopPriceRow').innerHTML = '<span class="price-tag toy">B站应援限定</span><button id="shopBuyPreviewBtn" type="button" class="cta-btn box" data-shop-toy-open="1">💖 去做B站应援任务</button>';
      } else {
        $('shopPriceRow').innerHTML = '<span class="price-tag box">盲盒限定</span><button id="shopBuyPreviewBtn" type="button" class="cta-btn box" data-shop-goto-box="' + (sel.box || 'dream') + '">🎁 去「' + ((BOX_MAP[sel.box] || BLIND_BOXES[0]).name) + '」抽</button>';
      }
    }
    if($('shopList')){
      $('shopList').innerHTML = SKINS.map(s=>{
        const owned = save.ownedSkins.includes(s.id);
        const lockedHidden = s.rarity === 'hidden' && !owned;
        if(lockedHidden){
          return '<div class="skin-item secret locked" data-secret-box="' + (s.box || 'dream') + '" role="button" tabindex="0">' +
            '<div class="skin-thumb secret-thumb">?</div>' +
            '<div class="skin-item-body"><div class="skin-item-name">？？？<span class="rarity-pill secret">隐藏款</span></div>' +
            '<div class="skin-item-meta">盲盒限定 · 抽中后才会揭晓真面目</div>' +
            '<button type="button" class="skin-btn boxlink" data-shop-goto-box="' + (s.box || 'dream') + '">前往「' + ((BOX_MAP[s.box] || BLIND_BOXES[0]).name) + '」</button></div></div>';
        }
        let action;
        if(owned){
          const eq = save.equippedSkin === s.id;
          action = '<button type="button" class="skin-btn ' + (eq ? 'equipped' : 'owned') + '" data-shop-equip="' + s.id + '" ' + (eq ? 'disabled' : '') + '>' + (eq ? '✅ 已装备' : '穿上') + '</button>';
        } else if(s.source === 'shop'){
          const enough = save.stardust >= s.price;
          action = '<button type="button" class="skin-btn buy' + (enough ? '' : ' poor') + '" data-shop-buy="' + s.id + '">购买 ✦' + fmt(s.price) + '</button>';
        } else if(s.source === 'toy'){
          action = '<button type="button" class="skin-btn boxlink" data-shop-toy-open="1">💖 去做应援任务</button>';
        } else {
          action = '<button type="button" class="skin-btn boxlink" data-shop-goto-box="' + (s.box || 'dream') + '">盲盒获取</button>';
        }
        const meta = owned ? (save.equippedSkin === s.id ? '当前座驾 · 战斗中效果已生效' : '已拥有 · 可以随时穿上') : (s.rarity === 'hidden' ? '超级稀有 · 隐藏款登场！' : (s.source === 'toy' ? 'B站应援限定 · 关注作者解锁' : (s.source === 'box' ? '盲盒限定 · 去星环盲盒碰碰运气' : '商城售价 ✦' + fmt(s.price))));
        return '<div class="skin-item ' + rarityClass(s.rarity) + (s.id === sel.id ? ' selected' : '') + (owned ? '' : ' unowned') + '" data-shop-skin="' + s.id + '" role="button" tabindex="0">' +
          skinThumbHTML(s) +
          '<div class="skin-item-body"><div class="skin-item-name">' + s.name + '<span class="rarity-pill ' + rarityClass(s.rarity) + '">' + rarityName(s.rarity) + '</span>' + (owned ? '<span class="owned-tag">已拥有</span>' : '') + '</div>' +
          '<div class="skin-item-meta">' + meta + '</div>' + action + '</div></div>';
      }).join('');
    }
  }
  async function buySkin(id){
    const skin = SKIN_MAP[id];
    let save = getCurrentSave();
    if(!skin || !save) return;
    if(skin.source !== 'shop' || !skin.price){ toast('这款皮肤来自盲盒，去星环盲盒看看运气吧', 'gold'); return; }
    if(save.ownedSkins.includes(id)){ toast('已经拥有这款皮肤啦', 'gold'); return; }
    if(save.stardust < skin.price){
      toast('星尘不够，还差 ✦' + fmt(skin.price - save.stardust) + '。多飞几局，或者去盲盒碰碰运气吧', 'danger');
      Sound.sfx('click');
      return;
    }
    const ok = await askConfirm('购买皮肤「' + skin.name + '」？',
      '将花费 ✦ ' + fmt(skin.price) + ' 星尘（当前余额 ✦ ' + fmt(save.stardust) + '）。购买后永久拥有，可以在个人主页的「衣架」里随时换上。',
      '确认购买', false);
    if(!ok) return;
    save = getCurrentSave(); if(!save) return;
    if(save.stardust < skin.price || save.ownedSkins.includes(id)){ toast('余额或拥有状态已变化，请重试', 'danger'); return; }
    save.stardust -= skin.price;
    save.ownedSkins.push(id);
    save.lastPlayed = Date.now();
    persistDB();
    Sound.sfx('buy');
    refreshAccountUI();
    renderShop();
    toast('🎉 已购买皮肤「' + skin.name + '」！去个人主页的衣架里换上吧', 'gold');
  }
  function equipSkin(id){
    const save = getCurrentSave(); if(!save) return;
    const skin = SKIN_MAP[id]; if(!skin) return;
    if(!save.ownedSkins.includes(id)){ toast('还没有这款皮肤，先去商城或盲盒获取吧', 'danger'); return; }
    if(save.equippedSkin === id){ toast('已经在使用「' + skin.name + '」啦', 'gold'); return; }
    save.equippedSkin = id;
    save.lastPlayed = Date.now();
    persistDB();
    G.skin = id;
    Sound.sfx('equip');
    refreshAccountUI();
    if(isOpen('shopModal')){ renderShop(); }
    if(isOpen('profileModal')){ renderWardrobe(); if(isOpen('profileModal')) renderProfile(); }
    toast('👗 已装备「' + skin.name + '」', 'gold');
  }

  /* ---------- 星环盲盒 ---------- */
  let boxSelected = 'dream';
  function openBlindBox(boxId){
    const save = getCurrentSave(); if(!save) return;
    closeAllModals();
    if(boxId && BOX_MAP[boxId]) boxSelected = boxId;
    if(!BOX_MAP[boxSelected]) boxSelected = 'dream';
    renderBox();
    openModal('blindBoxModal');
    syncMusicMode();
  }
  function renderBox(){
    const save = getCurrentSave(); if(!save) return;
    const box = BOX_MAP[boxSelected] || BLIND_BOXES[0];
    if($('boxBank')) $('boxBank').textContent = '✦ ' + fmt(save.stardust) + ' 星尘';
    if($('boxTabs')){
      $('boxTabs').innerHTML = BLIND_BOXES.map(b=>
        '<button type="button" class="box-tab ' + (b.id === box.id ? 'active' : '') + '" data-box-tab="' + b.id + '" style="--ba:' + b.accent + '"><span>' + b.icon + ' ' + b.name + '</span></button>'
      ).join('');
    }
    const hero = getSkinById(box.hero || 'seaking');
    const ps = previewStates.box; if(ps) ps.skin = hero.id;
    if($('boxPreviewName')) $('boxPreviewName').textContent = hero.name;
    if($('boxPreviewRarity')){
      $('boxPreviewRarity').textContent = rarityName(hero.rarity);
      $('boxPreviewRarity').className = 'rarity-pill ' + rarityClass(hero.rarity);
    }
    if($('boxIcon')) $('boxIcon').textContent = box.icon;
    if($('boxName')) $('boxName').textContent = box.name;
    if($('boxTagline')) $('boxTagline').textContent = box.tagline;
    if($('boxDesc')) $('boxDesc').textContent = box.desc;
    if($('boxPrice1')) $('boxPrice1').textContent = '✦ ' + fmt(box.price);
    if($('boxPrice10')) $('boxPrice10').textContent = '✦ ' + fmt(box.tenPrice);
    if($('boxGuarantee')) $('boxGuarantee').textContent = '🎯 10 连必出史诗或以上 · 重复皮肤自动返还星尘 · 隐藏款抽中即揭晓';
    if($('boxDraw1Btn')) $('boxDraw1Btn').textContent = '🎁 单抽 ✦' + fmt(box.price);
    if($('boxDraw10Btn')) $('boxDraw10Btn').textContent = '🎁 十连抽 ✦' + fmt(box.tenPrice) + ' · 必出史诗+';
    if($('boxPoolList')){
      const total = box.pool.reduce((a,p)=>a+p.weight,0);
      const pctOf = (w) => { const v = w / total * 100; return v < 0.1 ? v.toFixed(3) : v.toFixed(1); };
      const sorted = box.pool.slice().sort((a,b)=>b.weight-a.weight);
      $('boxPoolList').innerHTML = sorted.map(p=>{
        if(p.miss !== undefined){
          const m = BOX_MISSES[p.miss];
          return '<div class="pool-row miss-row"><div class="skin-thumb miss-thumb">' + m.icon + '</div><div class="pool-body"><div class="pool-name">' + m.name + ' <span class="rarity-pill miss">下次一定</span></div><div class="pool-meta">概率 ' + pctOf(p.weight) + '% · ' + m.desc + '（安慰奖 ✦' + m.dust + ' 星尘）</div></div></div>';
        }
        const s = getSkinById(p.skin);
        const owned = save.ownedSkins.includes(s.id);
        const lockedSecret = s.rarity === 'hidden' && !owned;
        if(lockedSecret){
          return '<div class="pool-row secret-row"><div class="skin-thumb secret-thumb">?</div><div class="pool-body"><div class="pool-name">？？？ <span class="rarity-pill secret">隐藏款</span></div><div class="pool-meta">概率 ' + pctOf(p.weight) + '% · 抽中后才会揭晓它的真面目（不参与十连保底）</div></div></div>';
        }
        return '<div class="pool-row ' + rarityClass(s.rarity) + '">' + skinThumbHTML(s) + '<div class="pool-body"><div class="pool-name">' + s.name + ' <span class="rarity-pill ' + rarityClass(s.rarity) + '">' + rarityName(s.rarity) + '</span>' + (owned ? ' <span class="owned-tag">已拥有</span>' : '') + '</div><div class="pool-meta">概率 ' + pctOf(p.weight) + '% · ' + s.desc + '</div></div></div>';
      }).join('');
    }
  }
  function renderBoxPool(){
    renderBox();
    openModal('boxPoolModal');
    syncMusicMode();
  }
  async function openBlindBoxDraw(count){
    let save = getCurrentSave(); if(!save) return;
    const box = BOX_MAP[boxSelected] || BLIND_BOXES[0];
    const n = count === 10 ? 10 : 1;
    const cost = n === 10 ? box.tenPrice : box.price;
    if(save.stardust < cost){
      toast('星尘不够，还差 ✦' + fmt(cost - save.stardust) + '。去跑几局收集更多星尘吧', 'danger');
      Sound.sfx('click');
      return;
    }
    const ok = await askConfirm(n === 10 ? '十连抽「' + box.name + '」？' : '单抽「' + box.name + '」？',
      '将花费 ✦ ' + fmt(cost) + ' 星尘（当前余额 ✦ ' + fmt(save.stardust) + '）。' + (n === 10 ? '十连必出史诗或以上皮肤；' : '') + '重复皮肤自动返还星尘；也可能抽到“下次一定”安慰奖；隐藏款单次概率 2%（平均 50 抽出一个）。',
      n === 10 ? '开启十连' : '开启盲盒', false);
    if(!ok) return;
    save = getCurrentSave(); if(!save) return;
    if(save.stardust < cost){ toast('星尘余额不足', 'danger'); return; }
    save.stardust -= cost;
    const results = [];
    let refunded = 0;
    for(let i=0;i<n;i++){
      let entry = pickWeighted(box.pool);
      if(n === 10 && i === n - 1 && !results.some(r=>r.skin && (r.skin.rarity === 'epic' || r.skin.rarity === 'legend' || r.skin.rarity === 'hidden'))){
        const hi = box.pool.filter(p=>{ const rr = getSkinById(p.skin).rarity; return rr === 'epic' || rr === 'legend'; });
        if(hi.length) entry = pickWeighted(hi);
      }
      if(entry.miss !== undefined){
        const miss = BOX_MISSES[entry.miss];
        save.stardust += miss.dust;
        refunded += miss.dust;
        results.push({ miss, dust: miss.dust });
        continue;
      }
      const skin = getSkinById(entry.skin);
      if(save.ownedSkins.includes(skin.id)){
        const refund = (SKIN_RARITY[skin.rarity] && SKIN_RARITY[skin.rarity].refund) || 15;
        save.stardust += refund;
        refunded += refund;
        results.push({ skin, isNew:false, refund });
      } else {
        save.ownedSkins.push(skin.id);
        results.push({ skin, isNew:true, refund:0 });
      }
    }
    save.lastPlayed = Date.now();
    persistDB();
    renderGacha(box, results, cost, refunded, n);
    openModal('gachaResultModal');
    playGachaShow(box, results);
    const hasSecret = results.some(r=>r.skin && r.skin.rarity === 'hidden');
    const hasLegend = results.some(r=>r.skin && r.skin.rarity === 'legend');
    const hasEpic = results.some(r=>r.skin && r.skin.rarity === 'epic');
    Sound.sfx(hasSecret ? 'gachaSecret' : hasLegend ? 'record' : hasEpic ? 'achieve' : 'crystal');
    refreshAccountUI();
    if(isOpen('blindBoxModal')) renderBox();
  }
  function rarityPalette(tier){
    return ({ common:['#f4fbff','#7fc8ff'], rare:['#a7f4ff','#2f8cff'], epic:['#f5bdff','#8f4dff'], legend:['#fff6bd','#ffaf2e'], hidden:['#fffbe8','#ff6fd8'] })[tier] || ['#f4fbff','#7fc8ff'];
  }
  function gachaBestTier(results){
    const order = ['common','rare','epic','legend','hidden'];
    let best = -1;
    for(const r of results){ if(!r.skin) continue; const idx = order.indexOf(r.skin.rarity); if(idx > best) best = idx; }
    return best < 0 ? 'common' : order[best];
  }
  let gachaTimers = [];
  let gachaRevealed = true;
  function clearGachaTimers(){ gachaTimers.forEach(t=>clearTimeout(t)); gachaTimers = []; }
  function finishGachaReveal(){
    if(gachaRevealed) return;
    gachaRevealed = true;
    clearGachaTimers();
    const m = $('gachaResultModal'); if(!m) return;
    m.classList.remove('showtime');
    const c = $('gachaCinema'); if(c) c.className = 'gacha-cinema hidden';
    const btn = $('gachaCloseBtn'); if(btn){ btn.style.display = ''; btn.disabled = false; }
    const card = $('gachaCard'); if(card) card.classList.remove('cinema-open');
  }
  function playGachaShow(box, results){
    clearGachaTimers();
    gachaRevealed = false;
    const m = $('gachaResultModal'), cinema = $('gachaCinema'), orbWrap = $('gachaOrbs');
    if(!m || !cinema || !orbWrap){ gachaRevealed = true; return; }
    const tier = gachaBestTier(results);
    const DURATION = { common:1700, rare:2100, epic:2600, legend:3400, hidden:5200 }[tier];
    m.classList.add('showtime');
    const card = $('gachaCard'); if(card){ card.dataset.rarity = tier; card.classList.add('cinema-open'); }
    cinema.className = 'gacha-cinema tier-' + tier;
    if(results.length === 1){
      const r = results[0];
      const rt = r.skin ? r.skin.rarity : 'common';
      const pal = rarityPalette(rt);
      orbWrap.innerHTML = '<div class="gc-orb single tier-' + rt + '" style="--c1:' + pal[0] + ';--c2:' + pal[1] + '"><span class="gc-spark"></span></div>';
    } else {
      orbWrap.innerHTML = results.map((r,i)=>{
        const rt = r.skin ? r.skin.rarity : 'common';
        const pal = rarityPalette(rt);
        return '<div class="gc-orb small tier-' + rt + '" style="--c1:' + pal[0] + ';--c2:' + pal[1] + ';--i:' + i + '"><span class="gc-spark"></span></div>';
      }).join('');
    }
    const hint = $('gachaHint'); if(hint) hint.textContent = '流星划过星海……';
    const mark = $('gachaSecretMark'); if(mark) mark.classList.remove('show');
    gachaTimers.push(setTimeout(()=>{
      cinema.classList.add('charge');
      Sound.sfx(tier === 'hidden' || tier === 'legend' ? 'gachaGold' : 'gachaRoll');
      if(tier === 'hidden'){ cinema.classList.add('secret'); if(mark) mark.classList.add('show'); if(hint) hint.textContent = '✨ 星海屏住了呼吸……有不同寻常的气息！'; }
      else if(hint){
        hint.textContent = ({ common:'蓝白色的微光……是普通款或者“下次一定”？', rare:'亮蓝色的流光！稀有款的气息！', epic:'紫色的星芒正在旋转——史诗！', legend:'金色的光柱冲天而起——传说降临！' })[tier];
      }
    }, 140));
    gachaTimers.push(setTimeout(()=>{
      cinema.classList.add('burst','reveal');
      Sound.sfx(tier === 'hidden' ? 'gachaSecret' : tier === 'legend' ? 'gachaGold' : 'gachaReveal');
      if(tier === 'hidden' && hint) hint.textContent = '🌈 七彩星环炸裂！隐藏款降临！';
    }, Math.round(DURATION * 0.6)));
    gachaTimers.push(setTimeout(finishGachaReveal, DURATION));
  }
  function renderGacha(box, results, cost, refunded, count){
    if(!results) return;
    const best = gachaBestTier(results);
    if($('gachaTitle')) $('gachaTitle').textContent = best === 'hidden' ? '🌈 隐藏款降临！！✨' : best === 'legend' ? '✨ 传说降临！✨' : best === 'epic' ? '💫 史诗出货！' : (results.every(r=>r.miss) ? '🌧️ 下次一定……' : '🎁 开盒成功！');
    if($('gachaSub')) $('gachaSub').textContent = box.icon + ' ' + box.name + ' · ' + (count === 10 ? '十连抽' : '单抽') + ' · 花费 ✦' + fmt(cost) + (refunded ? ' · 星尘返还/安慰奖 +✦' + fmt(refunded) : '');
    if($('gachaResults')){
      $('gachaResults').innerHTML = results.map(r=>{
        if(r.miss){
          const m = r.miss;
          return '<div class="gacha-item miss"><div class="gacha-tag miss">下次一定</div><div class="gacha-miss-icon">' + m.icon + '</div><div class="gacha-name">' + m.name + '</div><div class="rarity-pill miss">安慰奖 +✦' + fmt(r.dust) + '</div></div>';
        }
        const s = r.skin;
        return '<div class="gacha-item ' + rarityClass(s.rarity) + (r.isNew ? ' new' : ' dup') + '">' +
          '<div class="gacha-tag ' + (r.isNew ? 'new' : 'dup') + '">' + (r.isNew ? 'NEW' : '重复 +✦' + fmt(r.refund)) + '</div>' +
          skinThumbHTML(s) +
          '<div class="gacha-name">' + s.name + '</div>' +
          '<div class="rarity-pill ' + rarityClass(s.rarity) + '">' + rarityName(s.rarity) + '</div>' +
          '</div>';
      }).join('');
    }
  }

  /* ---------- 个人主页 / 衣架 / 飞行档案 ---------- */
  let profileTab = 'info';
  let profileDraftAvatar = '🚀';
  let profileDraftTags = [];
  let wardrobeSelected = 'default';
  function openProfile(){
    const save = getCurrentSave(); if(!save) return;
    closeAllModals();
    profileTab = 'info';
    renderProfile();
    openModal('profileModal');
    Sound.sfx('click');
  }
  function renderAvatarChoices(){
    if(!$('avatarChoices')) return;
    $('avatarChoices').innerHTML = AVATARS.map(a=>'<button type="button" class="avatar-choice ' + (a === profileDraftAvatar ? 'active' : '') + '" data-avatar="' + a + '" title="选择头像 ' + a + '">' + a + '</button>').join('');
  }
  function renderTagChoices(){
    if(!$('tagChoices')) return;
    $('tagChoices').innerHTML = PROFILE_TAGS.map(t=>'<button type="button" class="tag-choice ' + (profileDraftTags.includes(t) ? 'active' : '') + '" data-tag="' + t + '">' + t + '</button>').join('');
    if($('tagCount')) $('tagCount').textContent = profileDraftTags.length + ' / 3';
  }
  function applyProfileTab(){
    document.querySelectorAll('[data-ptab]').forEach(b=>b.classList.toggle('active', b.getAttribute('data-ptab') === profileTab));
    if($('profileInfoPane')) $('profileInfoPane').classList.toggle('hidden', profileTab !== 'info');
    if($('wardrobePane')) $('wardrobePane').classList.toggle('hidden', profileTab !== 'wardrobe');
    if($('profileArchivePane')) $('profileArchivePane').classList.toggle('hidden', profileTab !== 'archive');
    if(profileTab === 'wardrobe') renderWardrobe();
    if(profileTab === 'archive') fillArchive();
  }
  function switchProfileTab(tab){
    if(!['info','wardrobe','archive'].includes(tab)) return;
    profileTab = tab;
    applyProfileTab();
  }
  function renderProfile(){
    const acc = getCurrentAccount(); if(!acc) return;
    const save = acc.save;
    profileDraftAvatar = save.profile.avatar || '🚀';
    profileDraftTags = (save.profile.tags || []).slice(0,3);
    const rank = rankFor(save.best);
    const totalOwned = save.ownedSkins.length;
    if($('profileRankBadge')) $('profileRankBadge').textContent = rank;
    setAvatarEl($('profileBigAvatar'), save);
    setAvatarEl($('profileMiniAvatar'), save);
    if($('profileMiniName')) $('profileMiniName').textContent = displayNameOf(acc);
    if($('profileMiniRank')) $('profileMiniRank').textContent = rank + ' · 皮肤 ' + totalOwned + '/' + SKINS.length;
    if($('profileHeroName')) $('profileHeroName').textContent = displayNameOf(acc);
    if($('profileHeroRank')) $('profileHeroRank').textContent = '🏅 ' + rank + ' · 皮肤收藏 ' + totalOwned + ' / ' + SKINS.length;
    if($('profileLoginName')) $('profileLoginName').textContent = acc.name;
    if($('profNickname')) $('profNickname').value = save.profile.nickname || '';
    if($('profBio')) $('profBio').value = save.profile.bio || '';
    if($('profileMusicName')) $('profileMusicName').textContent = save.profile.hasMusic ? ('自定义 · ' + (save.profile.musicName || '我的音乐')) : '默认 · 星河衣橱';
    if($('profileMusicIcon')) $('profileMusicIcon').textContent = save.profile.hasMusic ? '🎧' : '🎵';
    if($('profileMusicRemoveBtn')) $('profileMusicRemoveBtn').style.display = save.profile.hasMusic ? '' : 'none';
    if($('avatarResetBtn')) $('avatarResetBtn').style.display = save.profile.avatarImage ? '' : 'none';
    if(typeof Sound !== 'undefined' && Sound.setCustomProfile) Sound.setCustomProfile(save.profile.musicData || '');
    renderAvatarChoices();
    renderTagChoices();
    applyProfileTab();
  }
  function handleProfileSave(){
    const save = getCurrentSave(); if(!save) return;
    const nick = ($('profNickname').value || '').trim().slice(0,12);
    const bio = ($('profBio').value || '').replace(/[\r\n]+/g,' ').trim().slice(0,80);
    save.profile.nickname = nick;
    save.profile.bio = bio;
    save.profile.avatar = profileDraftAvatar;
    save.profile.tags = profileDraftTags.slice(0,3);
    save.lastPlayed = Date.now();
    persistDB();
    refreshAccountUI();
    renderProfile();
    toast('✨ 个人资料已保存', 'gold');
    Sound.sfx('upgrade');
  }
  async function compressAvatarFile(file){
    if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error('头像仅支持 PNG / JPG / WebP / GIF 图片');
    if(file.size > 8 * 1024 * 1024) throw new Error('头像原图太大了，请选择 8MB 以内的图片');
    const url = URL.createObjectURL(file);
    try{
      const img = await new Promise((resolve, reject)=>{
        const im = new Image();
        im.onload = ()=> resolve(im);
        im.onerror = ()=> reject(new Error('图片解码失败，请换一张图片试试'));
        im.src = url;
      });
      const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
      if(!nw || !nh) throw new Error('图片尺寸无效');
      const side = 512;
      const c = document.createElement('canvas'); c.width = side; c.height = side;
      const ctx = c.getContext('2d');
      if(!ctx) throw new Error('浏览器不支持图片压缩');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, side, side);
      const s = Math.min(nw, nh);
      ctx.drawImage(img, (nw - s) / 2, (nh - s) / 2, s, s, 0, 0, side, side);
      const dataUrl = c.toDataURL('image/jpeg', 0.86);
      if(!/^data:image\/jpeg;base64,/.test(dataUrl)) throw new Error('头像压缩失败');
      return dataUrl;
    } finally {
      try{ URL.revokeObjectURL(url); }catch(e){}
    }
  }
  async function handleAvatarFile(e){
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if(!f) return;
    let dataUrl = '';
    try{ dataUrl = await compressAvatarFile(f); }
    catch(err){ toast(err.message || '头像处理失败', 'danger'); return; }
    const acc = getCurrentAccount(); if(!acc) return;
    const save = acc.save;
    const old = save.profile.avatarImage;
    save.profile.avatarImage = dataUrl;
    save.lastPlayed = Date.now();
    if(!persistDB()){ save.profile.avatarImage = old; toast('浏览器存储空间不足，头像保存失败', 'danger'); return; }
    refreshAccountUI(); renderProfile(); toast('📷 自定义头像已换好！（已自动压缩到 512×512）', 'gold'); Sound.sfx('equip');
  }
  async function handleMusicFile(e){
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if(!f) return;
    const okType = /^audio\//.test(f.type) || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name || '');
    if(!okType){ toast('请选择音频文件（MP3 / WAV / OGG / M4A / FLAC）', 'danger'); return; }
    if(f.size > 32 * 1024 * 1024){ toast('音乐文件太大了，请选择 32MB 以内的音乐', 'danger'); return; }
    const acc = getCurrentAccount(); if(!acc) return;
    const save = acc.save;
    const oldName = save.profile.musicName, oldHas = save.profile.hasMusic, oldUrl = save.profile.musicData || '';
    const mime = f.type || (/\.(mp3)$/i.test(f.name||'') ? 'audio/mpeg' : /\.(wav)$/i.test(f.name||'') ? 'audio/wav' : /\.(ogg)$/i.test(f.name||'') ? 'audio/ogg' : /\.(flac)$/i.test(f.name||'') ? 'audio/flac' : 'audio/mp4');
    const blob = (f.type && /^audio\//.test(f.type)) ? f : new Blob([f], { type: mime });
    try{ await mediaPutBlob(acc.name, 'music', blob); }
    catch(err){ toast('音乐保存失败：' + (err.message || err), 'danger'); return; }
    if(currentUser !== acc.name) return;
    const newUrl = URL.createObjectURL(blob);
    if(activeMusicUrl) { try{ URL.revokeObjectURL(activeMusicUrl); }catch(e){} }
    activeMusicUrl = newUrl;
    save.profile.hasMusic = true;
    save.profile.musicData = newUrl;
    save.profile.musicName = String(f.name || '我的音乐').slice(0, 60);
    save.lastPlayed = Date.now();
    if(!persistDB()){
      save.profile.hasMusic = oldHas; save.profile.musicName = oldName; save.profile.musicData = oldUrl;
      try{ URL.revokeObjectURL(newUrl); }catch(e){}
      activeMusicUrl = '';
      toast('浏览器本地存储写入失败，音乐保存失败', 'danger'); return;
    }
    Sound.ensure();
    Sound.setCustomProfile(newUrl);
    renderProfile();
    toast('🎧 已换上你的专属音乐，打开个人主页就会循环播放', 'gold');
  }
  function resetProfileAvatar(){
    const save = getCurrentSave(); if(!save) return;
    save.profile.avatarImage = ''; save.lastPlayed = Date.now(); persistDB();
    refreshAccountUI(); renderProfile(); toast('已切换回 emoji 头像', 'gold'); Sound.sfx('click');
  }
  async function removeProfileMusic(){
    const acc = getCurrentAccount(); if(!acc) return;
    const save = acc.save;
    try{ await mediaDeleteKey(acc.name, 'music'); }catch(e){}
    save.profile.hasMusic = false;
    save.profile.musicData = ''; save.profile.musicName = ''; save.lastPlayed = Date.now(); persistDB();
    releaseActiveMusicUrl();
    Sound.setCustomProfile(''); renderProfile(); toast('已恢复默认的「星河衣橱」背景音乐', 'gold'); Sound.sfx('click');
  }
  function renderWardrobe(){
    const save = getCurrentSave(); if(!save) return;
    const owned = SKINS.filter(s=>save.ownedSkins.includes(s.id));
    if(!owned.some(s=>s.id === wardrobeSelected)) wardrobeSelected = save.equippedSkin || 'default';
    const sel = getSkinById(wardrobeSelected);
    const ps = previewStates.wardrobe; if(ps) ps.skin = sel.id;
    setAvatarEl($('wardrobeOwnerAvatar'), save);
    if($('wardrobeOwnerName')) $('wardrobeOwnerName').textContent = displayNameOf(getCurrentAccount());
    if($('wardrobeOwnerRank')) $('wardrobeOwnerRank').textContent = rankFor(save.best);
    if($('wardrobePreviewRarity')){
      $('wardrobePreviewRarity').textContent = rarityName(sel.rarity);
      $('wardrobePreviewRarity').className = 'rarity-pill ' + rarityClass(sel.rarity);
    }
    if($('wardrobePreviewName')) $('wardrobePreviewName').textContent = sel.name;
    if($('wardrobePreviewDesc')) $('wardrobePreviewDesc').textContent = sel.desc;
    const eq = wardrobeSelected === save.equippedSkin;
    if($('wardrobeEquipState')){
      $('wardrobeEquipState').textContent = eq ? '✅ 正在使用这艘座驾' : '已拥有 · 可以穿上它去星环里飞一圈';
      $('wardrobeEquipState').classList.toggle('equipped', eq);
    }
    if($('wardrobeEquipBtn')){
      $('wardrobeEquipBtn').disabled = eq;
      $('wardrobeEquipBtn').textContent = eq ? '✅ 已装备中' : '👗 穿上这件皮肤';
    }
    if($('wardrobeOwnedCount')) $('wardrobeOwnedCount').textContent = '（' + owned.length + ' / ' + SKINS.length + '）';
    if($('wardrobeGrid')){
      $('wardrobeGrid').innerHTML = owned.map(s=>
        '<div class="skin-item ' + rarityClass(s.rarity) + (s.id === wardrobeSelected ? ' selected' : '') + '" data-wardrobe-pick="' + s.id + '" role="button" tabindex="0">' +
        skinThumbHTML(s) +
        '<div class="skin-item-body"><div class="skin-item-name">' + s.name + '<span class="rarity-pill ' + rarityClass(s.rarity) + '">' + rarityName(s.rarity) + '</span>' + (s.id === save.equippedSkin ? '<span class="owned-tag equipped">已装备</span>' : '') + '</div>' +
        '<div class="skin-item-meta">' + s.desc + '</div></div></div>'
      ).join('');
    }
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindEvents(){
    window.addEventListener('pointerdown', armAudio, { passive: true });
    window.addEventListener('keydown', armAudio, { passive: true });

    $('soundBtn').addEventListener('click', toggleSound);
    $('hudThemeBtn').addEventListener('click', toggleTheme);
    $('tabLogin').addEventListener('click', ()=>{ Sound.sfx('click'); setAuthMode('login'); });
    $('tabRegister').addEventListener('click', ()=>{ Sound.sfx('click'); setAuthMode('register'); });
    $('authForm').addEventListener('submit', handleAuthSubmit);
    ['authUser','authPass','authPass2'].forEach(id=>{
      $(id).addEventListener('input', ()=>{ $('authError').textContent = ''; });
    });

    $('startBtn').addEventListener('click', startRun);
    window.addEventListener('starloop-save-external', ()=>{ refreshAccountUI(); });
    $('shopBtn').addEventListener('click', ()=>{ Sound.sfx('click'); openShop(); });
    $('boxBtn').addEventListener('click', ()=>{ Sound.sfx('click'); openBlindBox(); });
    $('profileBtn').addEventListener('click', openProfile);
    $('upgradeBtn').addEventListener('click', ()=>{ Sound.sfx('click'); renderUpgrades(); openModal('upgradeModal'); });
    $('saveBtn').addEventListener('click', ()=>{ Sound.sfx('click'); fillSaveModal(); openModal('saveModal'); });
    $('helpBtn').addEventListener('click', ()=>{ Sound.sfx('click'); openModal('helpModal'); });
    $('replayTutorialBtn').addEventListener('click', ()=>{ closeModal('helpModal'); openTutorialStory(); });

    const onVol = (e)=>{ applyVolume(Number(e.target.value), true); };
    $('volumeSlider').addEventListener('input', onVol);
    $('pauseVolumeSlider').addEventListener('input', onVol);

    $('tutorialStartBtn').addEventListener('click', startTutorial);
    $('tutorialSkipBtn').addEventListener('click', skipTutorial);
    $('tutorialDonePlayBtn').addEventListener('click', ()=>{ closeModal('tutorialDoneModal'); startRun(); });
    $('tutorialDoneHomeBtn').addEventListener('click', ()=>{ Sound.sfx('click'); closeModal('tutorialDoneModal'); });

    $('adminBtn').addEventListener('click', openAdminLogin);
    $('adminLoginBtn').addEventListener('click', submitAdminLogin);
    $('adminPass').addEventListener('keydown', (e)=>{ if(e.key === 'Enter'){ e.preventDefault(); submitAdminLogin(); } });
    $('adminPass').addEventListener('input', ()=>{ $('adminError').textContent = ''; });
    $('adminRefreshBtn').addEventListener('click', ()=>{ Sound.sfx('click'); renderAdminPlayers(); toast('玩家列表已刷新', 'gold'); });
    $('adminExportAllBtn').addEventListener('click', adminExportAll);
    $('adminImportAddBtn').addEventListener('click', ()=>{ adminImportMode = 'add'; Sound.sfx('click'); $('adminImportFile').click(); });
    $('adminImportReplaceBtn').addEventListener('click', ()=>{ adminImportMode = 'replace'; Sound.sfx('click'); $('adminImportFile').click(); });
    $('adminImportFile').addEventListener('change', handleAdminImportFile);
    $('adminEditSaveBtn').addEventListener('click', handleAdminEditSave);
    $('adminClearItemsBtn').addEventListener('click', handleAdminClearItems);
    $('adminDeleteAllBtn').addEventListener('click', handleAdminDeleteAll);
    $('adminChangePassBtn').addEventListener('click', openAdminPassModal);
    $('adminPassSaveBtn').addEventListener('click', handleAdminPassSave);
    $('adminPlayerList').addEventListener('click', (e)=>{
      const btn = e.target.closest('[data-admin-action]');
      if(!btn) return;
      const name = decodeURIComponent(btn.getAttribute('data-name'));
      const act = btn.getAttribute('data-admin-action');
      Sound.sfx('click');
      if(act === 'edit') openAdminEditPlayer(name);
      else if(act === 'delete') handleAdminDeletePlayer(name);
    });

    /* 皮肤商城 */
    $('shopList').addEventListener('click', (e)=>{
      const toyOpen = e.target.closest('[data-shop-toy-open]');
      if(toyOpen){ e.stopPropagation(); closeModal('shopModal'); if(window.STARLOOP_TOY) window.STARLOOP_TOY.openGate(); return; }
      const buy = e.target.closest('[data-shop-buy]');
      if(buy){ e.stopPropagation(); buySkin(buy.getAttribute('data-shop-buy')); return; }
      const equip = e.target.closest('[data-shop-equip]');
      if(equip){ e.stopPropagation(); if(!equip.disabled) equipSkin(equip.getAttribute('data-shop-equip')); return; }
      const gotoBox = e.target.closest('[data-shop-goto-box]');
      if(gotoBox){ e.stopPropagation(); openBlindBox(gotoBox.getAttribute('data-shop-goto-box')); return; }
      const secret = e.target.closest('.skin-item.secret.locked');
      if(secret){ openBlindBox(secret.getAttribute('data-secret-box') || 'dream'); return; }
      const row = e.target.closest('[data-shop-skin]');
      if(row) selectShopSkin(row.getAttribute('data-shop-skin'));
    });
    $('shopList').addEventListener('keydown', (e)=>{
      if(e.key !== 'Enter' && e.key !== ' ') return;
      const row = e.target.closest('[data-shop-skin]');
      if(row && e.target === row){ e.preventDefault(); selectShopSkin(row.getAttribute('data-shop-skin')); }
    });
    if($('shopBuyClose')){
      $('shopBuyClose').addEventListener('click', ()=>{ Sound.sfx('click'); closeModal('shopModal'); });
    }
    document.addEventListener('click', (e)=>{
      const b = e.target.closest('#shopBuyPreviewBtn');
      if(!b) return;
      if(b.hasAttribute('data-shop-toy-open')){ closeModal('shopModal'); if(window.STARLOOP_TOY) window.STARLOOP_TOY.openGate(); }
      if(b.hasAttribute('data-shop-buy')) buySkin(b.getAttribute('data-shop-buy'));
      else if(b.hasAttribute('data-shop-goto-box')) openBlindBox(b.getAttribute('data-shop-goto-box'));
    });

    /* 星环盲盒 */
    $('boxTabs').addEventListener('click', (e)=>{
      const b = e.target.closest('[data-box-tab]');
      if(!b) return;
      boxSelected = b.getAttribute('data-box-tab');
      Sound.sfx('select');
      renderBox();
    });
    $('boxDraw1Btn').addEventListener('click', ()=> openBlindBoxDraw(1));
    $('boxDraw10Btn').addEventListener('click', ()=> openBlindBoxDraw(10));
    $('boxPoolBtn').addEventListener('click', renderBoxPool);
    $('boxPoolCloseBtn').addEventListener('click', ()=>{ Sound.sfx('click'); closeModal('boxPoolModal'); });
    $('boxPoolBackBtn').addEventListener('click', ()=>{ Sound.sfx('click'); closeModal('boxPoolModal'); });
    $('gachaCloseBtn').addEventListener('click', ()=>{ Sound.sfx('click'); finishGachaReveal(); closeModal('gachaResultModal'); if(isOpen('blindBoxModal')) renderBox(); });
    if($('gachaSkipBtn')){
      $('gachaSkipBtn').addEventListener('click', (e)=>{ e.stopPropagation(); Sound.sfx('click'); finishGachaReveal(); });
    }
    if($('avatarUploadBtn') && $('avatarFile')) $('avatarUploadBtn').addEventListener('click', ()=>{ Sound.sfx('click'); $('avatarFile').click(); });
    if($('avatarFile')) $('avatarFile').addEventListener('change', handleAvatarFile);
    if($('avatarResetBtn')) $('avatarResetBtn').addEventListener('click', resetProfileAvatar);
    if($('profileMusicUploadBtn') && $('profileMusicFile')) $('profileMusicUploadBtn').addEventListener('click', ()=>{ Sound.sfx('click'); $('profileMusicFile').click(); });
    if($('profileMusicFile')) $('profileMusicFile').addEventListener('change', handleMusicFile);
    if($('profileMusicRemoveBtn')) $('profileMusicRemoveBtn').addEventListener('click', removeProfileMusic);

    /* 个人主页 / 衣架 / 档案 */
    document.querySelectorAll('[data-ptab]').forEach(btn=>{
      btn.addEventListener('click', ()=>{ Sound.sfx('click'); switchProfileTab(btn.getAttribute('data-ptab')); });
    });
    $('avatarChoices').addEventListener('click', (e)=>{
      const b = e.target.closest('[data-avatar]');
      if(!b) return;
      profileDraftAvatar = b.getAttribute('data-avatar');
      const s = getCurrentSave();
      if(s && s.profile.avatarImage){ s.profile.avatarImage = ''; s.lastPlayed = Date.now(); persistDB(); refreshAccountUI(); if($('avatarResetBtn')) $('avatarResetBtn').style.display = 'none'; }
      if($('profileBigAvatar')) $('profileBigAvatar').textContent = profileDraftAvatar;
      renderAvatarChoices();
      Sound.sfx('select');
    });
    $('tagChoices').addEventListener('click', (e)=>{
      const b = e.target.closest('[data-tag]');
      if(!b) return;
      const tag = b.getAttribute('data-tag');
      const idx = profileDraftTags.indexOf(tag);
      if(idx >= 0) profileDraftTags.splice(idx,1);
      else if(profileDraftTags.length >= 3){ toast('最多可以选择 3 个个性标签', 'danger'); Sound.sfx('click'); return; }
      else profileDraftTags.push(tag);
      renderTagChoices();
      Sound.sfx('select');
    });
    $('profileSaveBtn').addEventListener('click', handleProfileSave);
    $('wardrobeGrid').addEventListener('click', (e)=>{
      const b = e.target.closest('[data-wardrobe-pick]');
      if(!b) return;
      wardrobeSelected = b.getAttribute('data-wardrobe-pick');
      Sound.sfx('select');
      renderWardrobe();
    });
    $('wardrobeGrid').addEventListener('keydown', (e)=>{
      if(e.key !== 'Enter' && e.key !== ' ') return;
      const b = e.target.closest('[data-wardrobe-pick]');
      if(b && e.target === b){ e.preventDefault(); wardrobeSelected = b.getAttribute('data-wardrobe-pick'); renderWardrobe(); }
    });
    $('wardrobeEquipBtn').addEventListener('click', ()=>{ equipSkin(wardrobeSelected); renderWardrobe(); });

    $('upgradeList').addEventListener('click', (e)=>{
      const btn = e.target.closest('[data-upgrade]');
      if(!btn || btn.disabled) return;
      buyUpgrade(btn.getAttribute('data-upgrade'));
    });
    $('exportBtn').addEventListener('click', exportJSON);
    $('importBtn').addEventListener('click', ()=>{ Sound.sfx('click'); $('importFile').click(); });
    $('importFile').addEventListener('change', handleImportFile);
    $('logoutBtn').addEventListener('click', handleLogout);
    $('deleteBtn').addEventListener('click', handleDeleteAccount);

    $('pauseBtn').addEventListener('click', pauseGame);
    $('resumeBtn').addEventListener('click', resumeGame);
    $('restartPauseBtn').addEventListener('click', ()=>{ closeAllModals(); G.phase = 'gameover'; startRun(); });
    $('quitBtn').addEventListener('click', ()=>{ closeAllModals(); enterLanding(); });
    $('retryBtn').addEventListener('click', startRun);
    $('homeBtn').addEventListener('click', enterLanding);
    $('confirmNo').addEventListener('click', ()=>{ Sound.sfx('click'); answerConfirm(false); });
    $('confirmYes').addEventListener('click', ()=>{ answerConfirm(true); });

    document.querySelectorAll('[data-close]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        Sound.sfx('click');
        const id = btn.getAttribute('data-close');
        closeModal(id);
      });
    });
    ['upgradeModal','saveModal','helpModal'].forEach(id=>{
      $(id).addEventListener('pointerdown', (e)=>{
        if(e.target === $(id)){ Sound.sfx('click'); closeModal(id); }
      });
    });

    document.querySelectorAll('[data-touch]').forEach(btn=>{
      btn.addEventListener('pointerdown', (e)=>{
        e.preventDefault();
        const a = btn.getAttribute('data-touch');
        if(a === 'left') moveLane(-1);
        else if(a === 'right') moveLane(1);
        else if(a === 'jump') doJump();
        else if(a === 'slide') doSlide();
      });
      btn.addEventListener('contextmenu', e=>e.preventDefault());
    });

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', ()=>{
      if(document.hidden && G.phase === 'playing') pauseGame();
    });
  }

  function onKeyDown(e){
    const t = e.target;
    const tag = (t && t.tagName ? t.tagName : '').toLowerCase();
    const editing = tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable);
    if(editing) return;
    if(e.code === 'KeyM' || e.key === 'm' || e.key === 'M'){ toggleSound(); return; }
    if(isOpen('confirmModal')){
      if(e.key === 'Escape'){ e.preventDefault(); answerConfirm(false); }
      return;
    }
    if(e.key === 'Escape'){
      if(G.phase === 'playing'){ e.preventDefault(); pauseGame(); return; }
      if(G.phase === 'paused'){ e.preventDefault(); resumeGame(); return; }
      const ids = ['helpModal','saveModal','upgradeModal','adminPassModal','adminEditModal','adminModal','adminLoginModal','tutorialStoryModal','tutorialDoneModal','shopModal','blindBoxModal','boxPoolModal','gachaResultModal','profileModal'].filter(isOpen);
      if(ids.length){ e.preventDefault(); closeModal(ids[ids.length - 1]); return; }
      if(G.phase === 'gameover'){ enterLanding(); return; }
      return;
    }
    if(e.repeat){
      if((e.code === 'Space') && (G.phase === 'playing' || G.phase === 'landing' || G.phase === 'gameover')) e.preventDefault();
      return;
    }
    const onControl = tag === 'button' || tag === 'a' || tag === 'summary';
    if(G.phase === 'landing'){
      if((e.code === 'Space' || e.code === 'Enter') && !onControl && currentUser && !anyLandingModalOpen()){
        e.preventDefault(); startRun();
      }
      return;
    }
    if(G.phase === 'playing'){
      if(e.code === 'ArrowLeft' || e.code === 'KeyA'){ e.preventDefault(); moveLane(-1); }
      else if(e.code === 'ArrowRight' || e.code === 'KeyD'){ e.preventDefault(); moveLane(1); }
      else if(e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW'){ e.preventDefault(); doJump(); }
      else if(e.code === 'ArrowDown' || e.code === 'KeyS'){ e.preventDefault(); doSlide(); }
      else if(e.code === 'KeyP'){ e.preventDefault(); pauseGame(); }
      return;
    }
    if(G.phase === 'paused'){
      if(e.code === 'KeyP'){ e.preventDefault(); resumeGame(); }
      return;
    }
    if(G.phase === 'gameover'){
      if(e.code === 'KeyR' || (!onControl && (e.code === 'Enter' || e.code === 'Space'))){ e.preventDefault(); startRun(); }
      return;
    }
  }

  /* ---------------- 手机端：横屏锁定 / 竖屏引导 ---------------- */
  let mobCoarse = false;
  let orientationBusy = false;
  try{
    mobCoarse = !!(window.matchMedia && (
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(hover: none)').matches ||
      ((navigator.maxTouchPoints || 0) > 0 && /Android|iPhone|iPad|iPod|Mobile|HarmonyOS|MiuiBrowser/i.test(navigator.userAgent || ''))
    ));
  }catch(e){ mobCoarse = false; }

  function isPortraitPhone(){
    return mobCoarse && window.innerHeight > window.innerWidth;
  }
  function syncOrientationGate(){
    const shouldLock = isPortraitPhone();
    if(shouldLock === document.body.classList.contains('portrait-lock')) return;
    document.body.classList.toggle('portrait-lock', shouldLock);
    if(shouldLock && G.phase === 'playing') pauseGame();
  }
  async function enterLandscapeMode(){
    if(!mobCoarse || orientationBusy) return false;
    orientationBusy = true;
    let locked = false;
    try{
      if(!document.fullscreenElement && document.documentElement.requestFullscreen){
        try{ await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); }catch(e){}
      }
      if(screen.orientation && typeof screen.orientation.lock === 'function'){
        try{ await screen.orientation.lock('landscape'); locked = true; }catch(e){}
      }
    }catch(e){}
    orientationBusy = false;
    syncOrientationGate();
    return locked;
  }
  function bindMobileOrientation(){
    if(!mobCoarse) return;
    document.body.classList.add('touch-ui');
    // 首次触摸后尝试进入横屏全屏（浏览器要求必须由用户手势触发）
    window.addEventListener('pointerup', function firstTouch(){
      if(!document.fullscreenElement) enterLandscapeMode();
    }, { capture: true, once: true, passive: true });
    const btn = $('rotateLockBtn');
    if(btn) btn.addEventListener('click', function(e){ e.preventDefault(); enterLandscapeMode(); });
    window.addEventListener('resize', syncOrientationGate, { passive: true });
    window.addEventListener('orientationchange', function(){ setTimeout(syncOrientationGate, 120); }, { passive: true });
    if(screen.orientation && screen.orientation.addEventListener){
      screen.orientation.addEventListener('change', syncOrientationGate);
    }
    syncOrientationGate();
  }

  /* ---------------- 启动 ---------------- */
  async function init(){
    try{ await migrateInlineMusicToIDB(); }catch(e){ console.warn('旧内联音乐迁移失败', e); }
    currentUser = db.session || null;
    await hydrateProfileMusic();
    applyVolume(volume * 100, false);
    updateSoundBtn();
    setAuthMode('login');
    G.phase = 'landing';
    document.body.dataset.state = 'landing';
    renderer = new Renderer($('gl'));
    if(!renderer.ok) openModal('webglError');
    initSkinPreviews();
    applyTheme(themeMode);
    bindEvents();
    bindMobileOrientation();
    refreshAccountUI();
    updateHud();
    syncMusicMode();
    requestAnimationFrame(frame);
  }

  // 供调试/教学查看的状态钩子（不影响正常游戏）
  window.__STARLOOP__ = {
    G,
    get phase(){ return G.phase; },
    get account(){ return getCurrentAccount(); },
    startRun, die, pauseGame, resumeGame, enterLanding,
    addObstacle, addPickup, spawnBurst,
    openTutorialStory, startTutorial, skipTutorial, completeTutorial,
    openAdminLogin, openAdminPanel, renderAdminPlayers, applyVolume,
    openShop, renderShop, buySkin, equipSkin, selectShopSkin,
    openBlindBox, renderBox, openBlindBoxDraw, renderBoxPool,
    openProfile, renderProfile, switchProfileTab, renderWardrobe,
    toggleTheme, applyTheme, syncMusicMode, previewStates, hydrateProfileMusic,
    syncOrientationGate, enterLandscapeMode,
    tick: updatePlaying
  };

  init().catch(err=>{ console.error('初始化失败', err); });
})();
