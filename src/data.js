/* ============================================================
   星环疾驰 · 数据层：本地账号 / JSON 存档 / 升级 / 成就
   全部保存在 localStorage，可导出、导入 JSON 文件
   ============================================================ */
const SAVE_KEY = 'starloop_rush_db_v1';
const SOUND_KEY = 'starloop_rush_sound';
const VOLUME_KEY = 'starloop_rush_volume';
const SAVE_VERSION = 1;
const ADMIN_DEFAULT_PASSWORD = '123456';
const ADMIN_DEFAULT_SALT = 'starloop-admin-default-v1';
const AVATAR_IMAGE_MAX_CHARS = 2200000;
const MUSIC_INLINE_MAX_CHARS = 50000000;

/* ---------- 浏览器本地媒体库（IndexedDB）：自定义音乐 ---------- */
const MEDIA_DB_NAME = 'starloop_rush_media_v1';
const MEDIA_STORE = 'media';
let _mediaDbPromise = null;
function openMediaDB(){
  if(!('indexedDB' in window)) return Promise.reject(new Error('当前浏览器不支持 IndexedDB'));
  if(_mediaDbPromise) return _mediaDbPromise;
  _mediaDbPromise = new Promise((resolve, reject)=>{
    let req;
    try{ req = indexedDB.open(MEDIA_DB_NAME, 1); }catch(e){ _mediaDbPromise = null; reject(e); return; }
    req.onupgradeneeded = ()=>{ const d = req.result; if(!d.objectStoreNames.contains(MEDIA_STORE)) d.createObjectStore(MEDIA_STORE); };
    req.onsuccess = ()=> resolve(req.result);
    req.onerror = ()=>{ _mediaDbPromise = null; reject(req.error || new Error('无法打开本地媒体库')); };
  });
  return _mediaDbPromise;
}
function mediaKey(name, kind){ return name + ':' + kind; }
async function mediaPutBlob(name, kind, blob){
  const d = await openMediaDB();
  return new Promise((resolve, reject)=>{
    let tx;
    try{ tx = d.transaction(MEDIA_STORE, 'readwrite'); }catch(e){ reject(e); return; }
    try{ tx.objectStore(MEDIA_STORE).put(blob, mediaKey(name, kind)); }
    catch(e){ reject(e); return; }
    tx.oncomplete = ()=> resolve(true);
    tx.onerror = ()=> reject(tx.error || new Error('本地媒体库写入失败'));
    tx.onabort = ()=> reject(tx.error || new Error('本地媒体库空间不足或被中止'));
  });
}
async function mediaGetBlob(name, kind){
  const d = await openMediaDB();
  return new Promise((resolve, reject)=>{
    let tx;
    try{ tx = d.transaction(MEDIA_STORE, 'readonly'); }catch(e){ reject(e); return; }
    const req = tx.objectStore(MEDIA_STORE).get(mediaKey(name, kind));
    req.onsuccess = ()=> resolve(req.result || null);
    req.onerror = ()=> reject(req.error || new Error('读取本地媒体失败'));
  });
}
async function mediaDeleteKey(name, kind){
  const d = await openMediaDB();
  return new Promise((resolve, reject)=>{
    let tx;
    try{ tx = d.transaction(MEDIA_STORE, 'readwrite'); }catch(e){ reject(e); return; }
    tx.objectStore(MEDIA_STORE).delete(mediaKey(name, kind));
    tx.oncomplete = ()=> resolve(true);
    tx.onerror = ()=> reject(tx.error || new Error('删除本地媒体失败'));
    tx.onabort = ()=> reject(tx.error || new Error('删除本地媒体被中止'));
  });
}
async function mediaClearAll(){
  const d = await openMediaDB();
  return new Promise((resolve, reject)=>{
    let tx;
    try{ tx = d.transaction(MEDIA_STORE, 'readwrite'); }catch(e){ reject(e); return; }
    tx.objectStore(MEDIA_STORE).clear();
    tx.oncomplete = ()=> resolve(true);
    tx.onerror = ()=> reject(tx.error || new Error('清空本地媒体失败'));
    tx.onabort = ()=> reject(tx.error || new Error('清空本地媒体被中止'));
  });
}
function blobToDataURL(blob){
  return new Promise((resolve, reject)=>{
    const fr = new FileReader();
    fr.onload = ()=> resolve(String(fr.result || ''));
    fr.onerror = ()=> reject(fr.error || new Error('读取音乐数据失败'));
    fr.readAsDataURL(blob);
  });
}
async function dataURLToBlob(dataUrl){
  const res = await fetch(dataUrl);
  return await res.blob();
}
async function migrateInlineMusicToIDB(){
  let changed = false;
  for(const name of Object.keys(db.accounts)){
    const p = db.accounts[name].save.profile;
    const m = p.musicData || '';
    if(/^data:audio\/[a-z0-9.+-]+;base64,/i.test(m)){
      try{
        const blob = await dataURLToBlob(m);
        await mediaPutBlob(name, 'music', blob);
        p.hasMusic = true;
        p.musicData = '';
        p.musicName = p.musicName || '自定义音乐';
        changed = true;
      }catch(err){ console.warn('旧版内联音乐迁移到媒体库失败', err); }
    }
  }
  if(changed) persistDB();
}

const UPGRADES = [
  {
    key:'engine', name:'引擎校准', icon:'⚡', max:8,
    costs:[100,180,300,480,720,1000,1350,1800],
    desc(l){ return `每级得分加成 +8%（当前 +${l*8}%）`; }
  },
  {
    key:'shield', name:'护盾核心', icon:'🛡️', max:3,
    costs:[120,320,700],
    desc(l){ return l === 0 ? '开局无护盾；可拾取绿色护盾抵挡 1 次撞击' : `开局自带 ${l} 层护盾，上限 ${l} 层；每层抵挡 1 次撞击`; }
  },
  {
    key:'magnet', name:'磁吸线圈', icon:'🧲', max:4,
    costs:[70,150,300,520],
    desc(l){ return l === 0 ? '尚未装配磁吸，需要贴近星能拾取' : `吸附半径约 ${(0.8 + l*2.4).toFixed(1)} m，靠近星能会自动吸过来`; }
  }
];

const ACHIEVEMENTS = [
  { id:'first',   icon:'🚀', name:'初次跃迁',     desc:'完成第一次飞行',            check:(s,r)=> s.totalRuns >= 1 },
  { id:'d500',    icon:'🌠', name:'星环旅人',     desc:'单局飞行 500 米',            check:(s,r)=> r && r.dist >= 500 },
  { id:'d1200',   icon:'💫', name:'极速传说',     desc:'单局飞行 1200 米',           check:(s,r)=> r && r.dist >= 1200 },
  { id:'p30',     icon:'🔮', name:'星屑收藏家',   desc:'单局拾取 30 个星能',         check:(s,r)=> r && r.pickups >= 30 },
  { id:'c15',     icon:'🔥', name:'连击大师',     desc:'单局达成 15 连击',           check:(s,r)=> r && r.maxCombo >= 15 },
  { id:'b3',      icon:'🧱', name:'铜墙铁壁',     desc:'单局用护盾抵挡 3 次撞击',    check:(s,r)=> r && r.blocks >= 3 },
  { id:'rich',    icon:'💰', name:'星尘小富翁',   desc:'累计获得 300 星尘',          check:(s)=> s.totalStardust >= 300 },
  { id:'tuner',   icon:'🔧', name:'改装达人',     desc:'机库升级累计 5 级',          check:(s)=> totalUpgradeLevels(s) >= 5 }
];

function totalUpgradeLevels(save){
  const u = save.upgrades || {};
  return (u.engine||0) + (u.shield||0) + (u.magnet||0);
}
function rankFor(best){
  if(best >= 30000) return '星环传说';
  if(best >= 15000) return '曲率领航员';
  if(best >= 7000) return '环带骑手';
  if(best >= 2500) return '星际跃迁者';
  if(best >= 600) return '见习飞行员';
  return '新手机长';
}
function defaultUpgrades(){ return { engine:0, shield:0, magnet:0 }; }
function defaultSave(){
  return {
    version: SAVE_VERSION,
    best: 0,
    bestDistance: 0,
    totalRuns: 0,
    totalDistance: 0,
    totalPickups: 0,
    totalStardust: 0,
    stardust: 0,
    maxCombo: 0,
    tutorialDone: false,
    equippedSkin: 'default',
    ownedSkins: ['default'],
    profile: { avatar: '🚀', avatarImage: '', nickname: '', bio: '', tags: [], hasMusic: false, musicData: '', musicName: '' },
    upgrades: defaultUpgrades(),
    achievements: [],
    createdAt: Date.now(),
    lastPlayed: 0
  };
}
function toSafeInt(v, def, max){
  v = Number(v);
  if(!Number.isFinite(v)) return def;
  v = Math.max(0, Math.floor(v));
  if(max !== undefined) v = Math.min(max, v);
  return v;
}
function normalizeSave(raw){
  const d = defaultSave();
  if(!raw || typeof raw !== 'object') return d;
  const r = raw;
  d.best = toSafeInt(r.best, 0);
  d.bestDistance = toSafeInt(r.bestDistance, 0);
  d.totalRuns = toSafeInt(r.totalRuns, 0);
  d.totalDistance = toSafeInt(r.totalDistance, 0);
  d.totalPickups = toSafeInt(r.totalPickups, 0);
  d.totalStardust = toSafeInt(r.totalStardust, 0);
  d.stardust = toSafeInt(r.stardust, 0);
  d.maxCombo = toSafeInt(r.maxCombo, 0);
  d.tutorialDone = !!r.tutorialDone;
  d.createdAt = Number.isFinite(Number(r.createdAt)) ? Number(r.createdAt) : Date.now();
  d.lastPlayed = Number.isFinite(Number(r.lastPlayed)) ? Number(r.lastPlayed) : 0;
  if(r.upgrades && typeof r.upgrades === 'object'){
    d.upgrades.engine = toSafeInt(r.upgrades.engine, 0, 8);
    d.upgrades.shield = toSafeInt(r.upgrades.shield, 0, 3);
    d.upgrades.magnet = toSafeInt(r.upgrades.magnet, 0, 4);
  }
  if(Array.isArray(r.achievements)){
    const validIds = new Set(ACHIEVEMENTS.map(a=>a.id));
    d.achievements = Array.from(new Set(r.achievements.filter(x=> typeof x === 'string' && validIds.has(x))));
  }
  if(Array.isArray(r.ownedSkins)){
    const owned = new Set(['default']);
    r.ownedSkins.forEach(id=>{ if(typeof id === 'string' && SKIN_MAP[id]) owned.add(id); });
    d.ownedSkins = Array.from(owned);
  }
  if(typeof r.equippedSkin === 'string' && d.ownedSkins.includes(r.equippedSkin)) d.equippedSkin = r.equippedSkin;
  if(r.profile && typeof r.profile === 'object'){
    d.profile.avatar = AVATARS.includes(r.profile.avatar) ? r.profile.avatar : '🚀';
    const img = typeof r.profile.avatarImage === 'string' ? r.profile.avatarImage : '';
    d.profile.avatarImage = (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(img) && img.length <= AVATAR_IMAGE_MAX_CHARS) ? img : '';
    d.profile.nickname = String(r.profile.nickname || '').trim().slice(0, 12);
    d.profile.bio = String(r.profile.bio || '').replace(/[\r\n]+/g, ' ').slice(0, 80);
    const music = typeof r.profile.musicData === 'string' ? r.profile.musicData : '';
    d.profile.musicData = (/^data:audio\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/i.test(music) && music.length <= MUSIC_INLINE_MAX_CHARS) ? music : '';
    d.profile.hasMusic = !!(r.profile.hasMusic || d.profile.musicData);
    d.profile.musicName = d.profile.hasMusic ? String(r.profile.musicName || '自定义音乐').slice(0, 60) : '';
    if(Array.isArray(r.profile.tags)){
      d.profile.tags = Array.from(new Set(r.profile.tags.filter(t => typeof t === 'string' && PROFILE_TAGS.includes(t)))).slice(0, 3);
    }
  }
  return d;
}
function defaultDB(){ return { version: SAVE_VERSION, session: null, accounts: {} }; }
let db = loadDB();
let currentUser = null;

function loadDB(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return defaultDB();
    const parsed = JSON.parse(raw);
    return normalizeDB(parsed);
  }catch(e){ return defaultDB(); }
}
function normalizeDB(parsed){
  const out = defaultDB();
  if(!parsed || typeof parsed !== 'object') return out;
  if(parsed.accounts && typeof parsed.accounts === 'object'){
    for(const name of Object.keys(parsed.accounts)){
      if(name === '__proto__' || name === 'prototype' || name === 'constructor') continue;
      if(!/^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$/.test(name)) continue;
      const acc = parsed.accounts[name];
      if(!acc || typeof acc !== 'object' || !acc.auth || typeof acc.auth.salt !== 'string' || typeof acc.auth.hash !== 'string') continue;
      out.accounts[name] = {
        name,
        createdAt: Number.isFinite(Number(acc.createdAt)) ? Number(acc.createdAt) : Date.now(),
        auth: { salt: acc.auth.salt, hash: acc.auth.hash },
        save: normalizeSave(acc.save)
      };
    }
  }
  out.session = (typeof parsed.session === 'string' && Object.prototype.hasOwnProperty.call(out.accounts, parsed.session)) ? parsed.session : null;
  if(parsed.admin && typeof parsed.admin === 'object' && typeof parsed.admin.salt === 'string' && typeof parsed.admin.hash === 'string'){
    out.admin = { salt: parsed.admin.salt, hash: parsed.admin.hash };
  }
  return out;
}
function persistDB(){
  try{
    localStorage.setItem(SAVE_KEY, JSON.stringify(db, (k, v)=> (k === 'musicData' && typeof v === 'string' && v.startsWith('blob:')) ? '' : v));
    return true;
  }catch(e){
    return false;
  }
}
function getCurrentAccount(){
  if(!currentUser) return null;
  return Object.prototype.hasOwnProperty.call(db.accounts, currentUser) ? db.accounts[currentUser] : null;
}
function getCurrentSave(){ const a = getCurrentAccount(); return a ? a.save : null; }

/* ---------- 密码与账号 ---------- */
function randomSalt(){
  try{
    const a = new Uint8Array(16);
    crypto.getRandomValues(a);
    return Array.from(a).map(b=>b.toString(16).padStart(2,'0')).join('');
  }catch(e){
    let s = '';
    for(let i=0;i<32;i++) s += Math.floor(Math.random()*16).toString(16);
    return s;
  }
}
function fallbackHash(str){
  let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
  for(let i=0;i<str.length;i++){
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 2246822519) >>> 0;
  }
  return (h1>>>0).toString(16).padStart(8,'0') + (h2>>>0).toString(16).padStart(8,'0') + 'fb';
}
async function hashPassword(password, salt){
  const text = salt + ':' + password;
  try{
    if(window.crypto && crypto.subtle){
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
    }
  }catch(e){}
  return fallbackHash(text);
}
const RESERVED_NAMES = ['__proto__','prototype','constructor'];
function validateUsername(name){
  const n = (name || '').trim();
  if(!n) return '请输入飞行员代号';
  if(!/^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$/.test(n)) return '代号只能包含 2-12 位中文、字母、数字或下划线';
  if(RESERVED_NAMES.includes(n)) return '这个代号不可用，换一个吧';
  return '';
}
function validatePassword(pw){
  if(!pw) return '请输入通行密码';
  if(pw.length < 4) return '密码至少需要 4 位';
  if(pw.length > 40) return '密码太长了（最多 40 位）';
  return '';
}
async function registerAccount(name, password, password2){
  const n = (name || '').trim();
  let err = validateUsername(n); if(err) throw new Error(err);
  err = validatePassword(password); if(err) throw new Error(err);
  if(password !== password2) throw new Error('两次输入的密码不一样');
  if(Object.prototype.hasOwnProperty.call(db.accounts, n)) throw new Error('这个代号已被注册，换一个吧');
  const salt = randomSalt();
  const hash = await hashPassword(password, salt);
  const prevUser = currentUser;
  db.accounts[n] = {
    name: n,
    createdAt: Date.now(),
    auth: { salt, hash },
    save: defaultSave()
  };
  currentUser = n;
  db.session = n;
  if(!persistDB()){
    delete db.accounts[n];
    currentUser = prevUser;
    db.session = prevUser;
    throw new Error('无法写入浏览器本地存储，请检查隐私模式或存储空间');
  }
  return db.accounts[n];
}
async function loginAccount(name, password){
  const n = (name || '').trim();
  if(!n) throw new Error('请输入飞行员代号');
  if(!Object.prototype.hasOwnProperty.call(db.accounts, n)) throw new Error('没有找到这个飞行员账号');
  const acc = db.accounts[n];
  const hash = await hashPassword(password, acc.auth.salt);
  if(hash !== acc.auth.hash) throw new Error('通行密码不对，再试一次');
  const prevUser = currentUser;
  currentUser = n;
  db.session = n;
  if(!persistDB()){
    currentUser = prevUser;
    db.session = prevUser;
    throw new Error('无法写入浏览器本地存储，请检查隐私模式或存储空间');
  }
  return acc;
}
function logoutAccount(){
  currentUser = null;
  db.session = null;
  persistDB();
}
async function deleteCurrentAccount(){
  if(!currentUser) return false;
  const n = currentUser;
  delete db.accounts[n];
  currentUser = null;
  db.session = null;
  const ok = persistDB();
  if(ok){ try{ await mediaDeleteKey(n, 'music'); }catch(e){} }
  return ok;
}

/* ---------- 导出 / 导入 ---------- */
async function buildExportPayload(){
  const copy = {
    version: SAVE_VERSION,
    session: null,
    accounts: {}
  };
  for(const n of Object.keys(db.accounts)){
    const acc = db.accounts[n];
    const saveClone = JSON.parse(JSON.stringify(acc.save));
    const p = saveClone.profile;
    const runtimeUrl = acc.save.profile.musicData || '';
    p.musicData = '';
    if(p.hasMusic){
      let blob = null;
      try{ blob = await mediaGetBlob(n, 'music'); }catch(e){}
      if(blob){
        try{
          const dataUrl = await blobToDataURL(blob);
          if(/^data:audio\/[a-z0-9.+-]+;base64,/i.test(dataUrl)) p.musicData = dataUrl;
        }catch(e){}
      }
      if(!p.musicData && /^data:audio\/[a-z0-9.+-]+;base64,/i.test(runtimeUrl)) p.musicData = runtimeUrl;
      if(!p.musicData){ p.hasMusic = false; p.musicName = ''; }
    } else {
      p.musicData = '';
      p.musicName = '';
    }
    copy.accounts[n] = Object.assign({}, acc, { save: saveClone });
  }
  return JSON.stringify({
    app: '星环疾驰',
    type: 'starloop-rush-save',
    version: SAVE_VERSION,
    exportedAt: new Date().toISOString(),
    data: copy
  }, null, 2);
}
function parseSaveFile(text){
  let obj;
  try{ obj = JSON.parse(text); }
  catch(e){ throw new Error('这不是有效的 JSON 文件'); }
  if(!obj || obj.type !== 'starloop-rush-save' || obj.app !== '星环疾驰' || !obj.data || typeof obj.data !== 'object'){
    throw new Error('这不是《星环疾驰》的存档文件');
  }
  const incoming = normalizeDB(obj.data);
  const names = Object.keys(incoming.accounts);
  if(names.length === 0) throw new Error('存档里没有任何账号');
  return incoming;
}
async function stageIncomingMusic(incoming, names, onlyNew){
  for(const n of names){
    if(onlyNew && Object.prototype.hasOwnProperty.call(db.accounts, n)) continue;
    const p = incoming.accounts[n].save.profile;
    if(p.hasMusic && /^data:audio\/[a-z0-9.+-]+;base64,/i.test(p.musicData || '')){
      let blob;
      try{ blob = await dataURLToBlob(p.musicData); }
      catch(e){ throw new Error('导入的音乐数据无法解析：' + n); }
      try{ await mediaPutBlob(n, 'music', blob); }
      catch(e){ throw new Error('音乐写入本地媒体库失败（' + n + '）：' + (e.message || e)); }
      p.musicData = '';
    } else if(p.hasMusic && !p.musicData){
      p.hasMusic = false; p.musicName = '';
    } else {
      // 覆盖同名账号但没有带音乐：清掉旧音乐，避免串到新档案
      try{ await mediaDeleteKey(n, 'music'); }catch(e){}
    }
  }
}
async function importSaveText(text){
  const incoming = parseSaveFile(text);
  const names = Object.keys(incoming.accounts);
  await stageIncomingMusic(incoming, names, false);
  const before = JSON.stringify(db);
  const prevUser = currentUser;
  let merged = 0, replaced = 0;
  for(const n of names){
    if(Object.prototype.hasOwnProperty.call(db.accounts, n)) replaced++; else merged++;
    db.accounts[n] = incoming.accounts[n];
  }
  if(currentUser && !Object.prototype.hasOwnProperty.call(db.accounts, currentUser)){
    currentUser = null; db.session = null;
  }
  if(!persistDB()){
    db = JSON.parse(before);
    currentUser = prevUser;
    throw new Error('浏览器拒绝写入本地存储，导入已取消，请检查隐私模式或存储空间');
  }
  return { merged, replaced, total: names.length };
}

/* ---------- 管理员后台（本地） ---------- */
async function adminLogin(password){
  if(!password) return false;
  const hasCustom = db.admin && typeof db.admin.salt === 'string' && typeof db.admin.hash === 'string';
  const salt = hasCustom ? db.admin.salt : ADMIN_DEFAULT_SALT;
  const expected = hasCustom ? db.admin.hash : await hashPassword(ADMIN_DEFAULT_PASSWORD, ADMIN_DEFAULT_SALT);
  const got = await hashPassword(password, salt);
  return got === expected;
}
async function adminSetPassword(newPassword){
  if(!newPassword || newPassword.length < 4) throw new Error('管理员密码至少需要 4 位');
  if(newPassword.length > 40) throw new Error('管理员密码最多 40 位');
  const prev = db.admin ? { salt: db.admin.salt, hash: db.admin.hash } : null;
  const had = Object.prototype.hasOwnProperty.call(db, 'admin');
  const salt = randomSalt();
  const hash = await hashPassword(newPassword, salt);
  db.admin = { salt, hash };
  if(!persistDB()){
    if(had) db.admin = prev; else delete db.admin;
    throw new Error('无法写入浏览器本地存储');
  }
  return true;
}
function adminExportAllText(){
  return buildExportPayload();
}
async function adminImportAdd(text){
  const incoming = parseSaveFile(text);
  const names = Object.keys(incoming.accounts);
  await stageIncomingMusic(incoming, names, true);
  const before = JSON.stringify(db);
  const prevUser = currentUser;
  let added = 0, skipped = 0;
  for(const n of names){
    if(Object.prototype.hasOwnProperty.call(db.accounts, n)){ skipped++; continue; }
    db.accounts[n] = incoming.accounts[n];
    added++;
  }
  if(!persistDB()){
    db = JSON.parse(before); currentUser = prevUser;
    throw new Error('写入本地存储失败，追加导入已取消');
  }
  return { added, skipped };
}
async function adminImportReplace(text){
  const incoming = parseSaveFile(text);
  const names = Object.keys(incoming.accounts);
  await stageIncomingMusic(incoming, names, false);
  const before = JSON.stringify(db);
  const prevUser = currentUser;
  const oldNames = Object.keys(db.accounts);
  const removed = oldNames.length;
  db.accounts = incoming.accounts;
  if(currentUser && !Object.prototype.hasOwnProperty.call(db.accounts, currentUser)) currentUser = null;
  db.session = currentUser;
  if(!persistDB()){
    db = JSON.parse(before); currentUser = prevUser;
    throw new Error('写入本地存储失败，覆盖导入已取消');
  }
  for(const n of oldNames){ if(!names.includes(n)){ try{ await mediaDeleteKey(n, 'music'); }catch(e){} } }
  return { imported: names.length, removed };
}
async function adminAddPlayer(name, password, initial){
  const n = (name || '').trim();
  let err = validateUsername(n); if(err) throw new Error(err);
  err = validatePassword(password); if(err) throw new Error(err);
  if(Object.prototype.hasOwnProperty.call(db.accounts, n)) throw new Error('这个代号已经存在');
  const salt = randomSalt();
  const hash = await hashPassword(password, salt);
  if(Object.prototype.hasOwnProperty.call(db.accounts, n)) throw new Error('这个代号已经存在');
  const acc = {
    name: n,
    createdAt: Date.now(),
    auth: { salt, hash },
    save: normalizeSave(initial || {})
  };
  acc.save.createdAt = acc.createdAt;
  const before = JSON.stringify(db);
  db.accounts[n] = acc;
  if(!persistDB()){
    db = JSON.parse(before);
    throw new Error('写入本地存储失败，新增玩家已取消');
  }
  return acc;
}
function adminUpdatePlayerSave(name, patch){
  const acc = db.accounts[name];
  if(!acc) throw new Error('找不到这个玩家');
  const before = JSON.stringify(db);
  const merged = Object.assign({}, acc.save, patch || {});
  merged.createdAt = acc.save.createdAt;
  acc.save = normalizeSave(merged);
  if(!persistDB()){
    db = JSON.parse(before);
    throw new Error('写入本地存储失败，修改已取消');
  }
  return acc;
}
async function adminDeletePlayer(name){
  if(!Object.prototype.hasOwnProperty.call(db.accounts, name)) throw new Error('找不到这个玩家');
  const before = JSON.stringify(db);
  const prevUser = currentUser;
  delete db.accounts[name];
  if(currentUser === name) currentUser = null;
  db.session = currentUser;
  if(!persistDB()){
    db = JSON.parse(before); currentUser = prevUser;
    throw new Error('写入本地存储失败，删除已取消');
  }
  try{ await mediaDeleteKey(name, 'music'); }catch(e){}
  return true;
}
async function adminDeleteAllPlayers(){
  const before = JSON.stringify(db);
  const prevUser = currentUser;
  const removed = Object.keys(db.accounts).length;
  db.accounts = {};
  currentUser = null;
  db.session = null;
  if(!persistDB()){
    db = JSON.parse(before); currentUser = prevUser;
    throw new Error('写入本地存储失败，删除已取消');
  }
  try{ await mediaClearAll(); }catch(e){}
  return { removed };
}
function adminClearAllUpgrades(){
  const before = JSON.stringify(db);
  const names = Object.keys(db.accounts);
  for(const n of names){
    db.accounts[n].save.upgrades = defaultUpgrades();
  }
  if(!persistDB()){
    db = JSON.parse(before);
    throw new Error('写入本地存储失败，清除已取消');
  }
  return { cleared: names.length };
}
