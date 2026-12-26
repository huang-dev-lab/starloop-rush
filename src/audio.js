/* ============================================================
   星环疾驰 · WebAudio 合成器（无任何外部音频文件）
   五个场景各有一首原创合成音乐：主页 / 游戏 / 商城 / 盲盒 / 个人信息
   ============================================================ */
const Sound = {
  ctx:null, master:null, musicGain:null, sfxGain:null,
  timer:null, step:0, nextTime:0, enabled:true, noiseBuf:null,
  volume:0.8, sfxBoost:1.55, mode:'home',
  customProfile:'', customAudio:null,
  TRACKS:{
    home:    { name:'晴空漫游', bpm:104, len:64 },
    game:    { name:'极速脉冲', bpm:152, len:64 },
    shop:    { name:'霓虹橱窗', bpm:116, len:64 },
    box:     { name:'开盒惊喜', bpm:126, len:64 },
    profile: { name:'星河衣橱', bpm:82,  len:64 }
  },
  init(){
    if(this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    try{
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? this.volume : 0;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 1.0;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 1.0;
      this.sfxGain.connect(this.master);
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for(let i=0;i<len;i++) d[i] = Math.random()*2-1;
      this.noiseBuf = buf;
      this.nextTime = this.ctx.currentTime + 0.08;
    }catch(e){ this.ctx = null; }
  },
  ensure(){
    this.init();
    if(!this.ctx) return;
    if(this.ctx.state === 'suspended'){ this.ctx.resume().catch(()=>{}); }
    if(!this.timer){
      this.timer = setInterval(()=>this.scheduler(), 25);
    }
  },
  setEnabled(v){
    this.enabled = !!v;
    if(this.master){ this.master.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.03); }
    this._syncCustom();
  },
  setVolume(v){
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    if(this.master){ this.master.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.03); }
    this._syncCustom();
  },
  /* 个人信息可以上传自己的背景音乐（覆盖默认的合成曲） */
  setCustomProfile(src){
    src = typeof src === 'string' ? src : '';
    if(this.customProfile === src){ this._syncCustom(); return; }
    this.customProfile = src;
    if(this.customAudio){ try{ this.customAudio.pause(); }catch(e){} this.customAudio = null; }
    if(src){
      try{ const a = new Audio(src); a.loop = true; a.preload = 'auto'; this.customAudio = a; }catch(e){ this.customAudio = null; }
    }
    this._syncCustom();
  },
  _syncCustom(){
    const a = this.customAudio;
    if(!a) return;
    const on = !!(this.customProfile && this.mode === 'profile' && this.enabled && this.volume > 0);
    try{ a.volume = Math.max(0, Math.min(1, this.volume)); }catch(e){}
    if(on){ if(a.paused){ try{ const p = a.play(); if(p && p.catch) p.catch(()=>{}); }catch(e){} } }
    else { try{ a.pause(); }catch(e){} }
  },
  /* 切换场景音乐 */
  setMusicMode(m){
    if(!this.TRACKS[m] || this.mode === m) return;
    this.mode = m;
    this.step = 0;
    if(this.ctx) this.nextTime = this.ctx.currentTime + 0.14;
    this._syncCustom();
  },
  currentTrackName(){ return (this.TRACKS[this.mode] || this.TRACKS.home).name; },
  /* 通用音高换算 */
  mtof(m){ return 440 * Math.pow(2, (m - 69) / 12); },
  /* ---------- 音效（sfx 通道，带增益提升） ---------- */
  tone(f0, f1, dur, type, vol, when, dest){
    if(!this.ctx || !this.enabled) return;
    try{
      vol = Math.min(1, vol * this.sfxBoost);
      const t = (when === undefined ? this.ctx.currentTime : when);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(Math.max(20, f0), t);
      if(f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.012, dur*0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(dest || this.sfxGain || this.master);
      o.start(t); o.stop(t + dur + 0.03);
    }catch(e){}
  },
  noise(dur, vol, type, freq, when, q){
    if(!this.ctx || !this.enabled || !this.noiseBuf) return;
    try{
      vol = Math.min(1, vol * this.sfxBoost);
      const t = (when === undefined ? this.ctx.currentTime : when);
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const flt = this.ctx.createBiquadFilter(); flt.type = type || 'highpass'; flt.frequency.value = freq || 1200; if(q) flt.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt).connect(g).connect(this.sfxGain || this.master);
      src.start(t); src.stop(t + dur + 0.03);
    }catch(e){}
  },
  /* ---------- 背景音乐底层乐器件（全部走 musicGain） ---------- */
  _mTone(freq, t, dur, vol, type, attack, release, detune){
    try{
      const ctx=this.ctx, o=ctx.createOscillator(), g=ctx.createGain();
      o.type=type||'sine'; o.frequency.value=freq; if(detune) o.detune.value=detune;
      const a=Math.max(0.005, attack===undefined?0.015:attack), r=Math.max(0.02, release===undefined?0.12:release);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t+a);
      g.gain.setValueAtTime(Math.max(0.0002, vol), Math.max(t+a, t+dur-r));
      g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
      o.connect(g).connect(this.musicGain); o.start(t); o.stop(t+dur+0.04);
    }catch(e){}
  },
  _mBass(freq, t, dur, vol, type, cutoff, q){
    try{
      const ctx=this.ctx, o=ctx.createOscillator(), g=ctx.createGain(), f=ctx.createBiquadFilter();
      o.type=type||'sawtooth'; o.frequency.value=freq;
      f.type='lowpass'; f.frequency.setValueAtTime(cutoff||420,t); f.Q.value=q||1.1;
      g.gain.setValueAtTime(0.0001,t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol), t+0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
      o.connect(f).connect(g).connect(this.musicGain); o.start(t); o.stop(t+dur+0.05);
    }catch(e){}
  },
  _mPluck(freq, t, dur, vol, type, cutoff, detune){
    try{
      const ctx = this.ctx;
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = type || 'triangle'; o.frequency.value = freq; if(detune) o.detune.value = detune;
      f.type='lowpass'; f.frequency.setValueAtTime(cutoff||2200, t); f.frequency.exponentialRampToValueAtTime(Math.max(300, (cutoff||2200)*0.35), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f).connect(g).connect(this.musicGain); o.start(t); o.stop(t + dur + 0.03);
    }catch(e){}
  },
  _mBell(freq, t, dur, vol, type){
    this._mTone(freq, t, dur, vol, type||'sine', 0.004, dur*0.7);
    this._mTone(freq*2.01, t, dur*0.55, vol*0.28, 'sine', 0.004, dur*0.5);
  },
  _mPad(freqs, t, dur, vol, cutoff, type){
    try{
      const ctx=this.ctx, f=ctx.createBiquadFilter(), g=ctx.createGain();
      f.type='lowpass'; f.frequency.value=cutoff||700; f.Q.value=0.6;
      g.gain.setValueAtTime(0.0001,t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol), t+Math.min(0.5,dur*0.25));
      g.gain.setValueAtTime(Math.max(0.0002,vol), t+Math.max(0.05, dur-0.45));
      g.gain.exponentialRampToValueAtTime(0.0001, t+dur+0.3);
      f.connect(g).connect(this.musicGain);
      freqs.forEach((fq,i)=>{
        const o=ctx.createOscillator(); o.type=type||'triangle'; o.frequency.value=fq; o.detune.value=(i-1.5)*3.5;
        o.connect(f); o.start(t); o.stop(t+dur+0.35);
      });
    }catch(e){}
  },
  _mKick(t, vol, dur){
    try{
      const ctx=this.ctx, o=ctx.createOscillator(), g=ctx.createGain();
      o.type='sine'; o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(42,t+(dur||0.17));
      g.gain.setValueAtTime(Math.max(0.0002,vol||0.32),t);
      g.gain.exponentialRampToValueAtTime(0.0001,t+(dur||0.17)+0.04);
      o.connect(g).connect(this.musicGain); o.start(t); o.stop(t+(dur||0.17)+0.07);
    }catch(e){}
  },
  _mNoise(t, dur, vol, type, freq, q, attack){
    try{
      const ctx=this.ctx, src=ctx.createBufferSource(), f=ctx.createBiquadFilter(), g=ctx.createGain();
      src.buffer=this.noiseBuf; src.loop=true; f.type=type||'highpass'; f.frequency.value=freq||1500; f.Q.value=q||0.7;
      const a=attack===undefined?0.006:attack;
      g.gain.setValueAtTime(0.0001,t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol),t+a);
      g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
      src.connect(f).connect(g).connect(this.musicGain); src.start(t); src.stop(t+dur+0.04);
    }catch(e){}
  },
  /* ---------- 五首场景音乐 ---------- */
  scheduler(){
    if(!this.ctx || this.ctx.state !== 'running' || !this.enabled) return;
    const tr = this.TRACKS[this.mode] || this.TRACKS.home;
    const STEP = 60 / tr.bpm / 4;
    if(this.nextTime < this.ctx.currentTime - 0.4) this.nextTime = this.ctx.currentTime + 0.05;
    while(this.nextTime < this.ctx.currentTime + 0.16){
      this.scheduleStep(this.step % tr.len, this.nextTime, STEP);
      this.step = (this.step + 1) % tr.len;
      this.nextTime += STEP;
    }
  },
  scheduleStep(step, t, STEP){
    try{
      if(this.mode === 'profile' && this.customProfile) return;
      if(this.mode === 'game') this._schedGame(step,t,STEP);
      else if(this.mode === 'shop') this._schedShop(step,t,STEP);
      else if(this.mode === 'box') this._schedBox(step,t,STEP);
      else if(this.mode === 'profile') this._schedProfile(step,t,STEP);
      else this._schedHome(step,t,STEP);
    }catch(e){}
  },
  /* 主页 · 晴空漫游：104 BPM，只有明亮大调与五声音阶的轻松小曲，像放学后的晴天 */
  _schedHome(step,t,STEP){
    const s=step%16, bar=Math.floor(step/16);
    const chords=[[60,64,67,72],[57,60,65,69],[55,59,62,67],[60,64,67,72]]; // C · F · G · C（全是大三和弦，暖洋洋）
    const ch=chords[bar%4], root=this.mtof(ch[0]-24);
    if(s===0){
      this._mPad(ch.map(n=>this.mtof(n-12)), t, STEP*15.5, 0.052, 1500, 'triangle');
      this._mPad(ch.map(n=>this.mtof(n)), t, STEP*15.5, 0.018, 2600, 'sine');
    }
    if(s===0||s===8) this._mKick(t, 0.085, 0.09);
    if(s===4||s===12) this._mNoise(t, 0.035, 0.014, 'highpass', 5600, 0.5, 0.006);
    if(s%4===0){
      const bf=this.mtof(ch[0]-12);
      this._mBass(bf, t, STEP*3.3, 0.052, 'triangle', 1000, 0.8);
      this._mTone(bf*2, t, STEP*2.4, 0.022, 'sine', 0.03, 0.3);
    }
    if(s%2===0){
      const pat=[0,2,1,2,3,2,1,2]; const idx=pat[(s/2)%8];
      const f=this.mtof(ch[idx]+12);
      this._mPluck(f, t, STEP*2.4, 0.034, 'triangle', 3400, 0);
      this._mTone(f, t+STEP*0.5, STEP*1.6, 0.012, 'sine', 0.02, 0.25);
    }
    const melodies=[
      [[0,76],[4,79],[8,84],[12,79]],
      [[0,77],[4,81],[8,84],[12,81]],
      [[0,79],[4,83],[8,86],[12,83]],
      [[0,84],[4,79],[8,76],[12,72]]
    ];
    for(const [st,note] of melodies[bar%4]) if(s===st) this._mBell(this.mtof(note), t, STEP*3.2, 0.042, 'sine');
    if(s===10||s===14) this._mBell(this.mtof(ch[2]+24), t, STEP*2.0, 0.014, 'triangle');
  },
  /* 游戏 · 极速脉冲：152 BPM，紧张带感的合成波 */
  _schedGame(step,t,STEP){
    const s=step%16, bar=Math.floor(step/16);
    const roots=[45,41,48,43]; // A2 F2 C3 G2
    const root=this.mtof(roots[bar%4]);
    if(s%4===0) this._mKick(t, 0.42, 0.16);
    if(s===14 && bar%2===1) this._mKick(t, 0.23, 0.11);
    if(s===4||s===12) this._mNoise(t, 0.14, 0.13, 'bandpass', 1750, 0.8, 0.004);
    if(s%2===1) this._mNoise(t, 0.045, 0.038, 'highpass', 7600, 0.5, 0.002);
    if(s%4===0||s===6||s===10||s===13){
      const f=(s===6||s===13)?root*1.5:root;
      this._mBass(f, t, STEP*1.9, 0.105, 'sawtooth', 520, 1.2);
    }
    const patterns=[[0,12,7,12,3,10,7,12,0,12,7,15,12,7,3,7],[0,7,12,15,12,7,3,7,0,12,15,19,15,12,7,3],[0,12,15,12,7,3,7,10,0,12,15,12,10,7,3,7],[0,7,3,10,12,15,12,7,0,7,10,12,15,12,7,3]];
    const seq=patterns[bar%4], semi=seq[s];
    const f=this.mtof(roots[bar%4]+24+semi);
    if(s%2===0){
      this._mPluck(f, t, STEP*1.7, 0.06, 'triangle', 3000, 0);
      this._mPluck(f*1.005, t+0.01, STEP*1.3, 0.022, 'sawtooth', 1900, 0);
    } else {
      this._mPluck(f, t, STEP*1.1, 0.025, 'triangle', 2400, 0);
    }
    if(s===0) this._mPad([root*2, root*3, root*3.56], t, STEP*15, 0.035, 700, 'sawtooth');
    if(s===0||s===8) this._mBell(this.mtof(roots[bar%4]+36+seq[s]), t, STEP*2.2, 0.028, 'triangle');
  },
  /* 商城 · 霓虹橱窗：116 BPM，活泼带一点放克味的逛街曲 */
  _schedShop(step,t,STEP){
    const s=step%16, bar=Math.floor(step/16);
    const chords=[[53,57,60,65],[55,59,62,67],[60,64,67,72],[58,62,65,70]]; // F G C Bb
    const ch=chords[bar%4], root=this.mtof(ch[0]-12);
    if(s%4===0) this._mKick(t, 0.33, 0.14);
    if(s===4||s===12) this._mNoise(t, 0.13, 0.105, 'bandpass', 1550, 0.8, 0.004);
    if(s%2===0) this._mNoise(t, 0.04, s%4===2?0.03:0.018, 'highpass', 6800, 0.5, 0.002);
    if(s===2||s===6||s===10||s===14){
      const bf=(s===6||s===14)?root*1.5:root*2;
      this._mBass(bf, t, STEP*1.6, 0.10, 'triangle', 600, 1.4);
      ch.forEach((n,i)=> this._mPluck(this.mtof(n+(s===10?12:0)), t+i*0.008, STEP*1.5, 0.027, 'sawtooth', 1800, 0));
    }
    if(s%4===0) this._mTone(root, t, STEP*3.5, 0.075, 'sine', 0.02, 0.2);
    const melody=[12,0,7,12, 15,12,7,10, 12,0,7,12, 10,7,3,7];
    if(s%2===0){
      const f=this.mtof(ch[0]+24+melody[(s/2)%16]);
      this._mBell(f, t, STEP*2.0, 0.04, 'triangle');
    }
    if(s===0) this._mPad(ch.map(n=>this.mtof(n)), t, STEP*15, 0.025, 1400, 'triangle');
  },
  /* 盲盒 · 开盒惊喜：126 BPM，俏皮木琴和弹跳低音 */
  _schedBox(step,t,STEP){
    const s=step%16, bar=Math.floor(step/16);
    const roots=[48,45,41,43]; // C3 A2 F2 G2
    const root=this.mtof(roots[bar%4]);
    const melodies=[
      [72,0,76,79, 0,76,74,0, 72,74,76,0, 79,0,76,0],
      [69,0,72,76, 0,74,72,0, 69,72,74,0, 76,0,72,0],
      [65,0,69,72, 0,72,74,0, 76,79,76,0, 74,0,69,0],
      [67,0,71,74, 0,74,76,0, 79,0,76,74, 72,0,74,0]
    ];
    if(s%4===0) this._mKick(t, 0.2, 0.11);
    if(s===4||s===12) this._mTone(1150, 900, 0.06, 0.035, 'triangle', 0.003, 0.04);
    if(s%2===1) this._mNoise(t, 0.035, 0.02, 'highpass', 6200, 0.5, 0.002);
    if(s%2===0){
      const bf=(s%4===2)?root*1.5:root;
      this._mBass(bf, t, STEP*1.2, 0.09, 'triangle', 950, 1.0);
    }
    const note=melodies[bar%4][s];
    if(note){
      const f=this.mtof(note);
      this._mBell(f, t, STEP*1.6, 0.068, 'triangle');
      if(s%4===0) this._mPluck(this.mtof(note+12), t, STEP*1.8, 0.024, 'sine', 3800, 0);
    }
    if(s===10||s===14) this._mBell(this.mtof(84+((bar+s)%5)*2), t, STEP*1.2, 0.016, 'sine');
  },
  /* 个人主页 · 星河衣橱：82 BPM，暖洋洋的 lo-fi 换装间 */
  _schedProfile(step,t,STEP){
    const s=step%16, bar=Math.floor(step/16);
    const chords=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]]; // Fmaj7 Em7 Dm7 Cmaj7
    const ch=chords[bar%4], root=this.mtof(ch[0]-24);
    if(s===0){
      this._mPad(ch.map(n=>this.mtof(n-12)), t, STEP*15.4, 0.055, 600, 'triangle');
      this._mTone(root, t, STEP*10, 0.085, 'sine', 0.05, 0.6);
    }
    if(s===8) this._mTone(root*1.5, t, STEP*6, 0.05, 'triangle', 0.04, 0.4);
    if(s%4===0){
      ch.forEach((n,i)=> this._mPluck(this.mtof(n+12), t+i*STEP*0.45, STEP*5.0, 0.032, 'triangle', 1450, 0));
    }
    if(s===4||s===12) this._mNoise(t, 0.11, 0.026, 'bandpass', 1500, 0.8, 0.02);
    if(s%2===1) this._mNoise(t, 0.03, 0.008, 'highpass', 5200, 0.5, 0.003);
    const mel=[0,0,12,0, 7,0,12,0, 10,0,7,0, 12,0,7,0];
    if(s%2===0 && mel[(s/2)%16]){
      const f=this.mtof(ch[0]+24+mel[(s/2)%16]);
      this._mBell(f, t, STEP*3.2, 0.034, 'sine');
    }
  },
  /* ---------- 音效 ---------- */
  sfx(name){
    if(!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    switch(name){
      case 'click': this.tone(660, 900, .06, 'triangle', .06, t); break;
      case 'jump': this.tone(230, 680, .16, 'sine', .13, t); this.noise(.09, .025, 'highpass', 2500, t); break;
      case 'slide': this.noise(.2, .06, 'bandpass', 650, t, 1.2); this.tone(190, 85, .18, 'sawtooth', .05, t); break;
      case 'shard': this.tone(930, 1420, .085, 'sine', .09, t); this.tone(1420, 1860, .1, 'triangle', .04, t + .05); break;
      case 'crystal': [880, 1174.7, 1568, 2093].forEach((f,i)=>this.tone(f, f*1.02, .12, 'triangle', .07, t + i*.045)); break;
      case 'shieldup': [660, 990, 1320].forEach((f,i)=>this.tone(f, f, .12, 'sine', .08, t + i*.06)); break;
      case 'shieldhit': this.tone(620, 150, .28, 'sawtooth', .12, t); this.noise(.22, .08, 'highpass', 900, t); break;
      case 'death': this.tone(260, 42, .62, 'sawtooth', .16, t); this.noise(.55, .12, 'lowpass', 700, t); this.tone(520, 80, .4, 'square', .05, t + .05); break;
      case 'tick': this.tone(440, 440, .09, 'triangle', .09, t); break;
      case 'go': this.tone(660, 1320, .3, 'triangle', .12, t); this.tone(990, 1980, .25, 'sine', .06, t + .05); break;
      case 'upgrade': [523.3, 659.3, 784, 1046.5].forEach((f,i)=>this.tone(f, f, .16, 'triangle', .09, t + i*.07)); break;
      case 'achieve': [784, 988, 1175, 1568].forEach((f,i)=>this.tone(f, f, .2, 'sine', .08, t + i*.09)); break;
      case 'select': this.tone(700, 1050, .07, 'sine', .06, t); break;
      case 'import': [523, 659, 784].forEach((f,i)=>this.tone(f, f, .12, 'sine', .07, t + i*.06)); break;
      case 'record': [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f,i)=>this.tone(f, f, .22, 'triangle', .09, t + i*.09)); break;
      case 'equip': [660, 880, 1320].forEach((f,i)=>this.tone(f, f, .16, 'triangle', .08, t + i*.06)); break;
      case 'buy': [784, 988, 1318].forEach((f,i)=>this.tone(f, f, .18, 'sine', .08, t + i*.06)); break;
      case 'gachaRoll': [392, 523.3, 659.3, 784, 1046.5].forEach((f,i)=>this.tone(f, f*1.02, .13, 'triangle', .055, t + i*.085)); break;
      case 'gachaReveal': [659.3, 880, 1174.7].forEach((f,i)=>this.tone(f, f, .22, 'sine', .08, t + i*.05)); break;
      case 'gachaGold': [523.3, 659.3, 784, 1046.5, 1318.5, 1568].forEach((f,i)=>this.tone(f, f, .26, 'triangle', .09, t + i*.085)); this.noise(.55, .035, 'highpass', 5200, t); break;
      case 'gachaSecret': [392,523.3,659.3,784, 1046.5,1318.5,1568,2093].forEach((f,i)=>this.tone(f, f*1.01, .42, 'sine', .10, t + i*.12)); this.noise(.9, .05, 'highpass', 6200, t); break;
    }
  }
};
