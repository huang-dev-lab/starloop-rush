/* ============================================================
   星环疾驰 · 皮肤 / 商城 / 盲盒数据
   ============================================================ */
const SKIN_RARITY = {
  common: { name:'普通', color:'#a9badd', refund:15 },
  rare:   { name:'稀有', color:'#5ee7ff', refund:30 },
  epic:   { name:'史诗', color:'#c58cff', refund:60 },
  legend: { name:'传说', color:'#ffd166', refund:150 },
  hidden: { name:'隐藏款', color:'#fff2b0', refund:300 }
};
const AVATARS = ['🚀','🐱','🦊','🐼','🐳','🦄','🌟','🤖','👾','🐙','🦖'];
const PROFILE_TAGS = ['星舰船长','编程小达人','游戏高手','夜猫子','星际探险家','友爱同学','安静思考者','好奇宝宝','二次元','摸鱼中'];
const SKINS = [
  {id:'default', name:'深空初号', rarity:'common', source:'starter', hull:'classic', accent:'#5ee7ff', accent2:'#ff6cd8',
   desc:'新手训练营配发的第一艘星舰。', pal:{body:'#5ee7ff',body2:'#2447e8',wing:'#3d33f2',cockpit:'#b8f5ff',tipL:'#ff52d6',tipR:'#5ee7ff',tail:'#ff5cdb',flame:'#ff7540',glow:'#66ddff'}},
  {id:'mint', name:'薄荷汽水', rarity:'common', source:'shop', price:88, hull:'bubble', accent:'#7bf7c8', accent2:'#3ad0b0',
   desc:'咕噜咕噜冒泡的薄荷味小飞船，圆滚滚的特别可爱。', pal:{body:'#7bf7c8',body2:'#1fa88a',wing:'#e9fff6',cockpit:'#ffffff',tipL:'#ffd7a8',tipR:'#a8f0ff',tail:'#ff9dcf',flame:'#7bffd0',glow:'#8cf7d0'}},
  {id:'sakura', name:'樱花信笺', rarity:'rare', source:'shop', price:288, hull:'arrow', accent:'#ff9ccf', accent2:'#ffd6ea',
   desc:'把春天的第一封情书折成飞船，划过粉色星轨。', pal:{body:'#ff9ccf',body2:'#d14c8c',wing:'#ffe3f0',cockpit:'#fff5fb',tipL:'#ffe9a8',tipR:'#b6f2ff',tail:'#ff6fb5',flame:'#ff8ac4',glow:'#ffb3da'}},
  {id:'gold', name:'黄金时代', rarity:'epic', source:'shop', price:688, hull:'star', accent:'#ffd166', accent2:'#ff9f43',
   desc:'纯金铸造的六芒旗舰，象征着永不熄灭的开拓精神。', pal:{body:'#ffd166',body2:'#d17a14',wing:'#fff3c4',cockpit:'#fffbe6',tipL:'#fff7d6',tipR:'#ffb347',tail:'#ff8a3d',flame:'#ffe08a',glow:'#ffd166'}},
  {id:'shadow', name:'暗夜伯爵', rarity:'rare', source:'shop', price:388, hull:'phantom', accent:'#9b7bff', accent2:'#ff4d6d',
   desc:'只在星夜现身的优雅夜行者，红眸像两点跳动的火。', pal:{body:'#3b2a66',body2:'#1a1238',wing:'#4d3c8e',cockpit:'#ff5d8f',tipL:'#ff4d6d',tipR:'#a78bff',tail:'#ff4d6d',flame:'#b14bff',glow:'#9b7bff'}},

  {id:'bubblegum', name:'甜梦泡泡', rarity:'common', source:'box', box:'dream', hull:'bubble', accent:'#ff9ecb', accent2:'#ffe1f0',
   desc:'吹一个粉色的泡泡，里面装着软乎乎的梦。', pal:{body:'#ff9ecb',body2:'#e0529b',wing:'#ffe2f1',cockpit:'#fff8fc',tipL:'#fff0a8',tipR:'#a8e8ff',tail:'#ff6fb5',flame:'#ffb3dd',glow:'#ff9ecb'}},
  {id:'aurora', name:'极光信使', rarity:'rare', source:'box', box:'dream', hull:'arrow', accent:'#59ffd0', accent2:'#57c7ff',
   desc:'把极光的颜色披在机翼上，为迷路的星舰送信。', pal:{body:'#59ffd0',body2:'#1a8c98',wing:'#8ef2ff',cockpit:'#eaffff',tipL:'#c6ff6b',tipR:'#ff7ad9',tail:'#7c5cff',flame:'#62ffd5',glow:'#59ffd0'}},
  {id:'nova', name:'赤焰新星', rarity:'epic', source:'box', box:'dream', hull:'classic', accent:'#ff7043', accent2:'#ffd166',
   desc:'燃烧的小恒星化作飞船，尾焰里藏着金色的星屑。', pal:{body:'#ff7043',body2:'#a01010',wing:'#ffb35c',cockpit:'#fff1c2',tipL:'#ffd166',tipR:'#ff3d3d',tail:'#ff3d3d',flame:'#ffb347',glow:'#ff7043'}},
  {id:'seaking', name:'星海之王', rarity:'legend', source:'box', box:'dream', hull:'star', accent:'#ffd166', accent2:'#40a9ff',
   desc:'传说中统御星海的金色王座，六道星芒照亮整片航道。', pal:{body:'#ffd166',body2:'#1c3d9e',wing:'#2d7dff',cockpit:'#d6f4ff',tipL:'#ffd166',tipR:'#5ee7ff',tail:'#ff7ad9',flame:'#ffe08a',glow:'#ffd166'}},

  {id:'cyber', name:'赛博幽灵', rarity:'common', source:'box', box:'deep', hull:'phantom', accent:'#5ee7ff', accent2:'#ff4fd8',
   desc:'在数据流里时隐时现的幽灵，没人追得上它的尾灯。', pal:{body:'#28304a',body2:'#0b1020',wing:'#3c4a6e',cockpit:'#ff4fd8',tipL:'#5ee7ff',tipR:'#ff4fd8',tail:'#5ee7ff',flame:'#5ee7ff',glow:'#5ee7ff'}},
  {id:'moonfalcon', name:'月影游隼', rarity:'rare', source:'box', box:'deep', hull:'arrow', accent:'#b8c6ff', accent2:'#7f8cff',
   desc:'月光凝成的银羽游隼，俯冲时只留下一道银线。', pal:{body:'#b8c6ff',body2:'#3f4fb3',wing:'#e2e8ff',cockpit:'#ffffff',tipL:'#ffe08a',tipR:'#8fe9ff',tail:'#6c7cff',flame:'#c0ccff',glow:'#b8c6ff'}},
  {id:'nebulaWhale', name:'星云鲸歌', rarity:'epic', source:'box', box:'deep', hull:'manta', accent:'#4da8ff', accent2:'#a86bff',
   desc:'一只在星云里遨游的蓝鲸，歌声能让陨石安静下来。', pal:{body:'#4da8ff',body2:'#1b3d99',wing:'#7bd6ff',cockpit:'#d8f6ff',tipL:'#ff9ed8',tipR:'#9effe3',tail:'#a86bff',flame:'#63c7ff',glow:'#4da8ff'}},
  {id:'galaxyQueen', name:'银河女皇', rarity:'legend', source:'box', box:'deep', hull:'star', accent:'#ff7ad9', accent2:'#c6a0ff',
   desc:'银河尽头的女皇，她的王冠由紫色星云和玫瑰星尘织成。', pal:{body:'#ff7ad9',body2:'#5b1eb8',wing:'#c6a0ff',cockpit:'#fff4ff',tipL:'#ffd166',tipR:'#7ff3ff',tail:'#ffd166',flame:'#ff9ee8',glow:'#ff7ad9'}},

  {id:'graffiti', name:'涂鸦小将', rarity:'common', source:'box', box:'neon', hull:'bubble', accent:'#ffe14d', accent2:'#ff5c8a',
   desc:'把整条街涂成自己的颜色，快乐就要张扬一点！', pal:{body:'#ffe14d',body2:'#f2632a',wing:'#4ee1ff',cockpit:'#fff7d6',tipL:'#ff5c8a',tipR:'#50e3ff',tail:'#ff5c8a',flame:'#ffe14d',glow:'#40e0ff'}},
  {id:'neonKnight', name:'霓虹骑士', rarity:'rare', source:'box', box:'neon', hull:'arrow', accent:'#39ff14', accent2:'#00e5ff',
   desc:'霓虹灯牌下穿行的绿色骑士，快得像一道闪电。', pal:{body:'#39ff14',body2:'#0d7a3a',wing:'#00e5ff',cockpit:'#eaffd8',tipL:'#ff2bd6',tipR:'#39ff14',tail:'#ff2bd6',flame:'#62ff6a',glow:'#39ff14'}},
  {id:'efox', name:'电子灵狐', rarity:'epic', source:'box', box:'neon', hull:'phantom', accent:'#ff8a3d', accent2:'#ff2bd6',
   desc:'赛博街区的橙色小狐狸，尾巴是两条会发光的电路。', pal:{body:'#ff8a3d',body2:'#7a2f1c',wing:'#ffcc7a',cockpit:'#fff4e6',tipL:'#ff2bd6',tipR:'#ffe08a',tail:'#ff2bd6',flame:'#ff8a3d',glow:'#ff8a3d'}},
  {id:'unicorn', name:'彩虹独角兽', rarity:'legend', source:'box', box:'neon', hull:'manta', accent:'#ff9ef0', accent2:'#6ee7ff',
   desc:'糖果色的梦幻独角兽，飞过的地方会留下一道小彩虹。', pal:{body:'#ff9ef0',body2:'#7b5cff',wing:'#6ee7ff',cockpit:'#ffffff',tipL:'#ffd166',tipR:'#8cffb3',tail:'#ffd166',flame:'#ffb3ff',glow:'#ff9ef0'}},

  /* 三大盲盒的隐藏款：抽中前只显示问号，抽中后才会揭晓真容 */
  {id:'nightDream', name:'永夜星梦', rarity:'hidden', source:'box', box:'dream', hull:'manta', accent:'#ffe08a', accent2:'#ff9ef0',
   desc:'只在最深沉的梦里出现。传说见过它的人，会得到一整年的好运。', pal:{body:'#fff7fb',body2:'#c77dff',wing:'#ffe3fa',cockpit:'#ffffff',tipL:'#ffe08a',tipR:'#8ff7ff',tail:'#ff9ef0',flame:'#ffe7ff',glow:'#ffd6e8'}},
  {id:'abyssCrown', name:'深渊星冕', rarity:'hidden', source:'box', box:'deep', hull:'bubble', accent:'#ffd166', accent2:'#5ee7ff',
   desc:'从宇宙最深的黑里浮上来的星冕，一睁眼就让整片星海安静。', pal:{body:'#1a2452',body2:'#050814',wing:'#33479e',cockpit:'#ffd166',tipL:'#ffe08a',tipR:'#5ee7ff',tail:'#7b5cff',flame:'#5ee7ff',glow:'#ffd166'}},
  {id:'prismDeity', name:'虹光幻神', rarity:'hidden', source:'box', box:'neon', hull:'star', accent:'#ffe08a', accent2:'#ff7ad9',
   desc:'霓虹灯海最深处诞生的七彩神明，所有颜色同时为它亮起。', pal:{body:'#fff6c9',body2:'#ff8ad1',wing:'#8ff7ff',cockpit:'#ffffff',tipL:'#ffe08a',tipR:'#8cffb3',tail:'#ffd166',flame:'#ffe7ff',glow:'#ffd166'}}
];
const SKIN_MAP = Object.fromEntries(SKINS.map(s => [s.id, s]));
const BOX_MISSES = [
  {id:'miss1', name:'下次一定·差一点点', icon:'🌫️', dust:15, desc:'那束光只是路过……收下一点星尘，下次一定！'},
  {id:'miss2', name:'下次一定·再来一发', icon:'🍃', dust:10, desc:'星环今天眨了个眼，欧气正在加载中……'},
  {id:'miss3', name:'下次一定·好运在路上', icon:'🪐', dust:6,  desc:'这次什么都没抽到，但好运正在赶来的星轨上。'}
];
const BLIND_BOXES = [
  {id:'dream', name:'梦幻星海', icon:'🌙', accent:'#ff8ad1', price:60, tenPrice:540,
   tagline:'把整片星海装进梦里', desc:'软萌梦幻系的星空主题。普通奖励很爱说“下次一定”，但 10 连必出史诗或以上皮肤；还有极低概率遇见隐藏款。',
   hero:'seaking', secret:'nightDream',
   pool:[{skin:'bubblegum',weight:31},{skin:'aurora',weight:13},{skin:'nova',weight:5},{skin:'seaking',weight:2},{skin:'nightDream',weight:2},{miss:0,weight:25},{miss:1,weight:14},{miss:2,weight:8}]},
  {id:'deep', name:'深空幻想', icon:'🛸', accent:'#6dd5ff', price:80, tenPrice:720,
   tagline:'向宇宙最深处出发', desc:'冷色调的深空幻想主题。抽奖先看光色：蓝白、蓝、紫、金，分别暗示不同品质；隐藏款会降下七彩星雨，10 连必出史诗或以上。',
   hero:'galaxyQueen', secret:'abyssCrown',
   pool:[{skin:'cyber',weight:20},{skin:'moonfalcon',weight:11},{skin:'nebulaWhale',weight:4},{skin:'galaxyQueen',weight:1.4},{skin:'abyssCrown',weight:2},{miss:0,weight:35.6},{miss:1,weight:16},{miss:2,weight:10}]},
  {id:'neon', name:'霓虹夜市', icon:'🌃', accent:'#ffe14d', price:70, tenPrice:630,
   tagline:'今夜整条街都在发光', desc:'热热闹闹的赛博霓虹主题。抽奖时留意流星的颜色，金光和虹彩可不多见；10 连必出史诗或以上。',
   hero:'unicorn', secret:'prismDeity',
   pool:[{skin:'graffiti',weight:28},{skin:'neonKnight',weight:12},{skin:'efox',weight:5},{skin:'unicorn',weight:1.5},{skin:'prismDeity',weight:2},{miss:0,weight:29.5},{miss:1,weight:14},{miss:2,weight:8}]}
];
const BOX_MAP = Object.fromEntries(BLIND_BOXES.map(b => [b.id, b]));
function getSkinById(id){ return SKIN_MAP[id] || SKIN_MAP.default; }
function skinRgb(hex){
  let h = String(hex || '#ffffff').replace('#','');
  if(h.length === 3) h = h.split('').map(c=>c+c).join('');
  const n = parseInt(h,16) || 0xffffff;
  return [((n>>16)&255)/255, ((n>>8)&255)/255, (n&255)/255];
}
function skinThumbHTML(skin, extraClass){
  const s = typeof skin === 'string' ? getSkinById(skin) : skin;
  return '<div class="skin-thumb ' + (extraClass || '') + '" style="--sa:'+s.accent+';--sb:'+s.accent2+'">' +
    '<svg viewBox="0 0 120 86" aria-hidden="true"><defs><radialGradient id="sg-'+s.id+'" cx="50%" cy="42%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".38" stop-color="'+s.accent+'" stop-opacity=".65"/><stop offset="1" stop-color="'+s.accent+'" stop-opacity="0"/></radialGradient></defs>' +
    '<ellipse cx="60" cy="46" rx="49" ry="36" fill="url(#sg-'+s.id+')" opacity=".65"/>' +
    '<path d="M17 53 Q58 28 103 42 L99 55 Q66 66 22 62 Z" fill="'+s.accent2+'" opacity=".95"/>' +
    '<path d="M60 13 L76 42 L106 54 L73 54 L60 72 L48 54 L16 55 L44 41 Z" fill="'+s.accent+'"/>' +
    '<path d="M60 22 L67 43 L60 55 L53 43 Z" fill="'+s.pal.cockpit+'" opacity=".95"/>' +
    '<circle cx="60" cy="42" r="4" fill="'+s.pal.tail+'"/></svg></div>';
}
