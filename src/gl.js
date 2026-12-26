/* ============================================================
   星环疾驰 · 纯手写 WebGL 1 渲染器（零第三方库）
   ============================================================ */
const M4 = {
  identity(){ return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); },
  multiply(a, b){
    const out = new Float32Array(16);
    for(let c=0;c<4;c++){
      const b0=b[c*4], b1=b[c*4+1], b2=b[c*4+2], b3=b[c*4+3];
      out[c*4]   = a[0]*b0 + a[4]*b1 + a[8]*b2  + a[12]*b3;
      out[c*4+1] = a[1]*b0 + a[5]*b1 + a[9]*b2  + a[13]*b3;
      out[c*4+2] = a[2]*b0 + a[6]*b1 + a[10]*b2 + a[14]*b3;
      out[c*4+3] = a[3]*b0 + a[7]*b1 + a[11]*b2 + a[15]*b3;
    }
    return out;
  },
  translation(x,y,z){ return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]); },
  scaling(x,y,z){ return new Float32Array([x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]); },
  rotationX(a){ const c=Math.cos(a), s=Math.sin(a); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); },
  rotationY(a){ const c=Math.cos(a), s=Math.sin(a); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); },
  rotationZ(a){ const c=Math.cos(a), s=Math.sin(a); return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]); },
  compose(x,y,z, rx,ry,rz, sx,sy,sz){
    let m = M4.translation(x,y,z);
    if(rz) m = M4.multiply(m, M4.rotationZ(rz));
    if(ry) m = M4.multiply(m, M4.rotationY(ry));
    if(rx) m = M4.multiply(m, M4.rotationX(rx));
    m = M4.multiply(m, M4.scaling(sx, sy, sz));
    return m;
  },
  perspective(fovy, aspect, near, far){
    const f = 1 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f/aspect,0,0,0,
      0,f,0,0,
      0,0,(far+near)*nf,-1,
      0,0,2*far*near*nf,0
    ]);
  },
  lookAt(eye, target, up){
    let zx = eye[0]-target[0], zy = eye[1]-target[1], zz = eye[2]-target[2];
    let zl = Math.hypot(zx,zy,zz) || 1; zx/=zl; zy/=zl; zz/=zl;
    let xx = up[1]*zz - up[2]*zy, xy = up[2]*zx - up[0]*zz, xz = up[0]*zy - up[1]*zx;
    let xl = Math.hypot(xx,xy,xz) || 1; xx/=xl; xy/=xl; xz/=xl;
    const yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx*eye[0]+xy*eye[1]+xz*eye[2]),
      -(yx*eye[0]+yy*eye[1]+yz*eye[2]),
      -(zx*eye[0]+zy*eye[1]+zz*eye[2]),
      1
    ]);
  },
  normal3(m){
    return new Float32Array([m[0],m[1],m[2], m[4],m[5],m[6], m[8],m[9],m[10]]);
  }
};

/* ---------------- 几何体生成 ---------------- */
function buildBox(){
  const faces = [
    { n:[1,0,0],  v:[[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5]] },
    { n:[-1,0,0], v:[[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-.5,-.5,-.5]] },
    { n:[0,1,0],  v:[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]] },
    { n:[0,-1,0], v:[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]] },
    { n:[0,0,1],  v:[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]] },
    { n:[0,0,-1], v:[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]] }
  ];
  const pos=[], nor=[], idx=[];
  faces.forEach((f,fi)=>{
    f.v.forEach(v=>{ pos.push(v[0],v[1],v[2]); nor.push(f.n[0],f.n[1],f.n[2]); });
    const o=fi*4; idx.push(o,o+1,o+2, o,o+2,o+3);
  });
  return { pos, nor, idx };
}
function buildOctahedron(){
  const v = [[0,1,0],[0,-1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]];
  const pos=[], nor=[];
  v.forEach(p=>{ pos.push(p[0],p[1],p[2]); nor.push(p[0],p[1],p[2]); });
  const idx = [0,2,3, 0,3,4, 0,4,5, 0,5,2, 1,2,3, 1,3,4, 1,4,5, 1,5,2];
  return { pos, nor, idx };
}
function buildIcosahedron(wireOnly){
  const t = (1 + Math.sqrt(5)) / 2;
  const raw = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
  const verts = raw.map(v=>{ const l=Math.hypot(v[0],v[1],v[2]); return [v[0]/l,v[1]/l,v[2]/l]; });
  const faces = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  const pos=[], nor=[];
  if(wireOnly){
    const edges = new Set(), idx=[];
    faces.forEach(f=>{
      for(let i=0;i<3;i++){
        const a=f[i], b=f[(i+1)%3];
        const k = a<b ? a+'_'+b : b+'_'+a;
        if(!edges.has(k)){ edges.add(k); const p1=verts[a], p2=verts[b]; pos.push(p1[0],p1[1],p1[2], p2[0],p2[1],p2[2]); idx.push(pos.length/3-2, pos.length/3-1); }
      }
    });
    return { pos, nor:null, idx };
  }
  verts.forEach(v=>{ pos.push(v[0],v[1],v[2]); nor.push(v[0],v[1],v[2]); });
  const idx=[]; faces.forEach(f=>idx.push(f[0],f[1],f[2]));
  return { pos, nor, idx };
}
function buildTorus(R, r, seg, tube){
  const pos=[], nor=[], idx=[];
  for(let i=0;i<=seg;i++){
    const u = i/seg*Math.PI*2, cu=Math.cos(u), su=Math.sin(u);
    for(let j=0;j<=tube;j++){
      const v = j/tube*Math.PI*2, cv=Math.cos(v), sv=Math.sin(v);
      const nx=cv*cu, ny=cv*su, nz=sv;
      pos.push((R+r*cv)*cu, (R+r*cv)*su, r*sv);
      nor.push(nx,ny,nz);
    }
  }
  for(let i=0;i<seg;i++){
    for(let j=0;j<tube;j++){
      const a=i*(tube+1)+j, b=(i+1)*(tube+1)+j, c=(i+1)*(tube+1)+j+1, d=i*(tube+1)+j+1;
      idx.push(a,b,d, b,c,d);
    }
  }
  return { pos, nor, idx };
}

/* ---------------- 着色器 ---------------- */
const SH_SKY_VS = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv = aPos*0.5 + 0.5; gl_Position = vec4(aPos, 0.999, 1.0); }`;

const SH_SKY_FS = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uAspect;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  float a = hash(i), b = hash(i+vec2(1.0,0.0)), c = hash(i+vec2(0.0,1.0)), d = hash(i+vec2(1.0,1.0));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
vec3 stars(vec2 uv, float scale, float thresh){
  vec2 g = uv * scale;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash(id);
  if(h < thresh) return vec3(0.0);
  vec2 off = vec2(hash(id+vec2(3.1,7.7)), hash(id+vec2(9.2,1.3))) - 0.5;
  float d = length(f - off*0.7);
  float tw = 0.55 + 0.45 * sin(uTime * (1.2 + h*4.0) + h*60.0);
  vec3 tint = mix(vec3(0.7,0.85,1.0), vec3(1.0,0.8,0.9), hash(id+vec2(5.0,2.0)));
  return tint * smoothstep(0.075, 0.0, d) * tw;
}
void main(){
  vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y);
  vec2 uv = vUv;
  float horizon = 0.40 + 0.018 * sin(uv.x * 5.0 + 0.6);
  vec3 deep = vec3(0.008, 0.012, 0.055);
  vec3 violet = vec3(0.065, 0.055, 0.24);
  vec3 magenta = vec3(0.66, 0.22, 0.58);
  vec3 top = vec3(0.015, 0.03, 0.13);
  float t = clamp((uv.y - horizon) / (1.0 - horizon), 0.0, 1.0);
  vec3 col = mix(magenta * 0.62, violet, smoothstep(0.0, 0.34, t));
  col = mix(col, deep, smoothstep(0.28, 1.0, t));
  float n1 = noise(vec2(p.x * 2.4 + uTime * 0.008, p.y * 3.2));
  float n2 = noise(vec2(p.x * 5.6 - uTime * 0.012, p.y * 7.5 + 4.0));
  col += mix(vec3(0.09, 0.04, 0.19), vec3(0.02, 0.10, 0.17), n2) * (n1 * 0.9);
  if(uv.y < horizon){
    float b = (horizon - uv.y) / horizon;
    col = mix(vec3(0.18, 0.08, 0.20), vec3(0.012, 0.015, 0.06), smoothstep(0.0, 0.45, b));
  }
  // 远处带环行星
  vec2 sp = vec2((uv.x - 0.765) * uAspect, uv.y - 0.685);
  float sr = 0.112;
  float r = length(sp);
  float disc = smoothstep(sr, sr - 0.004, r);
  vec3 sunA = vec3(1.0, 0.90, 0.55), sunB = vec3(1.0, 0.32, 0.62);
  vec3 sunCol = mix(sunA, sunB, smoothstep(sr * 0.35, -sr, sp.y));
  float band = 1.0;
  if(sp.y < sr * 0.1){
    float k = fract((sr * 0.1 - sp.y) * 46.0);
    float depthT = clamp((sr * 0.1 - sp.y) / (sr * 1.1), 0.0, 1.0);
    band = smoothstep(0.18 + depthT * 0.35, 0.25 + depthT * 0.35, k);
  }
  col = mix(col, sunCol * 1.2, disc * band);
  col += vec3(1.0, 0.42, 0.55) * exp(-r * 13.0) * 0.38;
  float ringLen = length(vec2(sp.x, sp.y * 3.4));
  float ring = smoothstep(0.010, 0.0, abs(ringLen - 0.235)) * (1.0 - disc * 0.85);
  col += vec3(0.55, 0.82, 1.0) * ring * 0.55;
  float ring2 = smoothstep(0.006, 0.0, abs(length(vec2(sp.x, sp.y * 3.4)) - 0.26));
  col += vec3(1.0, 0.55, 0.85) * ring2 * 0.35 * (1.0 - disc * 0.85);
  // 星星
  float starMask = smoothstep(horizon - 0.02, horizon + 0.10, uv.y);
  vec2 suv = vec2(uv.x * uAspect, uv.y);
  col += (stars(suv, 52.0, 0.955) + stars(suv + vec2(0.37,0.21), 88.0, 0.965) + stars(suv * 1.7 + vec2(0.11,0.63), 34.0, 0.968)) * starMask * 0.9;
  col += vec3(0.75, 0.25, 0.55) * exp(-abs(uv.y - horizon) * 42.0) * 0.22;
  // 暗角
  float vig = smoothstep(1.05, 0.25, length(vec2((uv.x-0.5)*uAspect, uv.y-0.5)));
  col *= 0.72 + 0.28 * vig;
  gl_FragColor = vec4(col, 1.0);
}`;

const SH_BASIC_VS = `
attribute vec3 aPos;
attribute vec3 aNormal;
uniform mat4 uModel;
uniform mat4 uViewProj;
uniform mat3 uNormalMat;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vFog;
void main(){
  vec4 world = uModel * vec4(aPos, 1.0);
  vWorld = world.xyz;
  vNormal = uNormalMat * aNormal;
  gl_Position = uViewProj * world;
  vFog = clamp((-world.z - 55.0) / 220.0, 0.0, 0.95);
}`;

const SH_BASIC_FS = `
precision mediump float;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vFog;
uniform vec3 uColor;
uniform float uEmissive;
uniform vec3 uCamPos;
uniform vec3 uLightDir;
void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float diff = max(dot(N, uLightDir), 0.0);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.3);
  vec3 col = uColor * (0.34 + 0.66 * diff + uEmissive);
  col += uColor * rim * (0.35 + uEmissive * 0.5);
  col += vec3(0.16, 0.36, 0.62) * rim * 0.18;
  col = mix(col, vec3(0.012, 0.02, 0.075), vFog);
  gl_FragColor = vec4(col, 1.0);
}`;

const SH_ADD_VS = `
attribute vec3 aPos;
uniform mat4 uModel;
uniform mat4 uViewProj;
void main(){ gl_Position = uViewProj * uModel * vec4(aPos, 1.0); }`;

const SH_ADD_FS = `
precision mediump float;
uniform vec3 uColor;
uniform float uAlpha;
void main(){ gl_FragColor = vec4(uColor, uAlpha); }`;

const SH_PART_VS = `
attribute vec3 aPos;
attribute vec4 aColor;
attribute float aSize;
uniform mat4 uViewProj;
uniform float uPixelScale;
varying vec4 vColor;
void main(){
  gl_Position = uViewProj * vec4(aPos, 1.0);
  gl_PointSize = clamp(aSize * uPixelScale / max(2.0, 7.2 - aPos.z), 1.0, 64.0);
  vColor = aColor;
}`;
const SH_PART_FS = `
precision mediump float;
varying vec4 vColor;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vColor.rgb, vColor.a * a);
}`;

const PALETTE = {
  cyan:[0.35,0.92,1.0], white:[0.82,0.95,1.0], pink:[1.0,0.32,0.84], magenta:[0.92,0.25,1.0],
  violet:[0.56,0.35,1.0], blue:[0.16,0.38,0.98], deep:[0.05,0.08,0.22], orange:[1.0,0.42,0.16],
  gold:[1.0,0.78,0.24], green:[0.28,1.0,0.66], red:[1.0,0.20,0.20], road:[0.035,0.045,0.14], ground:[0.022,0.026,0.075]
};

class Renderer {
  constructor(canvas){
    this.canvas = canvas;
    this.gl = null;
    this.ok = false;
    this.particles = new Float32Array(600 * 8);
    this.maxParticles = 600;
    this.init();
  }
  init(){
    const canvas = this.canvas;
    let gl = null;
    try{
      const opts = { antialias:true, alpha:false, depth:true, stencil:false, premultipliedAlpha:false, powerPreference:'high-performance' };
      gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    }catch(e){ gl = null; }
    if(!gl){ this.ok = false; return; }
    this.gl = gl;
    try{
      this.pSky = this.makeProgram(SH_SKY_VS, SH_SKY_FS, ['aPos']);
      this.pBasic = this.makeProgram(SH_BASIC_VS, SH_BASIC_FS, ['aPos','aNormal']);
      this.pAdd = this.makeProgram(SH_ADD_VS, SH_ADD_FS, ['aPos']);
      this.pPart = this.makeProgram(SH_PART_VS, SH_PART_FS, ['aPos','aColor','aSize']);

      this.quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

      const box = this.makeMesh(buildBox());
      this.mBox = box;
      this.mOcta = this.makeMesh(buildOctahedron());
      this.mIco = this.makeMesh(buildIcosahedron(false));
      const wire = buildIcosahedron(true);
      this.mIcoWire = this.makeLineMesh(wire.pos, wire.idx);
      this.mTorus = this.makeMesh(buildTorus(1, 0.075, 44, 9));
      this.mTorusThin = this.makeMesh(buildTorus(1, 0.035, 44, 8));

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);
      gl.clearColor(0.008,0.012,0.06,1);

      this.uSky = {
        time: gl.getUniformLocation(this.pSky, 'uTime'),
        aspect: gl.getUniformLocation(this.pSky, 'uAspect'),
        pos: gl.getAttribLocation(this.pSky, 'aPos')
      };
      this.uBasic = {
        model: gl.getUniformLocation(this.pBasic,'uModel'),
        viewProj: gl.getUniformLocation(this.pBasic,'uViewProj'),
        normalMat: gl.getUniformLocation(this.pBasic,'uNormalMat'),
        color: gl.getUniformLocation(this.pBasic,'uColor'),
        emissive: gl.getUniformLocation(this.pBasic,'uEmissive'),
        camPos: gl.getUniformLocation(this.pBasic,'uCamPos'),
        lightDir: gl.getUniformLocation(this.pBasic,'uLightDir')
      };
      this.uAdd = {
        model: gl.getUniformLocation(this.pAdd,'uModel'),
        viewProj: gl.getUniformLocation(this.pAdd,'uViewProj'),
        color: gl.getUniformLocation(this.pAdd,'uColor'),
        alpha: gl.getUniformLocation(this.pAdd,'uAlpha')
      };
      this.uPart = {
        viewProj: gl.getUniformLocation(this.pPart,'uViewProj'),
        pixelScale: gl.getUniformLocation(this.pPart,'uPixelScale')
      };
      this.partBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.particles.byteLength, gl.DYNAMIC_DRAW);

      this.ok = true;
      this.resize();
    }catch(err){
      console.error('WebGL init failed', err);
      this.ok = false;
    }
  }
  makeProgram(vsSrc, fsSrc, attribs){
    const gl = this.gl;
    const compile = (type, src)=>{
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if(!gl.getShaderParameter(sh, gl.COMPILE_STATUS)){
        const log = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error('shader compile failed: ' + log);
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs);
    attribs.forEach((name, i)=> gl.bindAttribLocation(prog, i, name));
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog, gl.LINK_STATUS)){
      const log = gl.getProgramInfoLog(prog);
      throw new Error('program link failed: ' + log);
    }
    gl.deleteShader(vs); gl.deleteShader(fs);
    return prog;
  }
  makeMesh(geo){
    const gl = this.gl;
    const inter = [];
    for(let i=0;i<geo.pos.length/3;i++){
      inter.push(geo.pos[i*3],geo.pos[i*3+1],geo.pos[i*3+2], geo.nor[i*3],geo.nor[i*3+1],geo.nor[i*3+2]);
    }
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inter), gl.STATIC_DRAW);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(geo.idx), gl.STATIC_DRAW);
    return { vbo, ibo, count: geo.idx.length };
  }
  makeLineMesh(pos, idx){
    const gl = this.gl;
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { vbo, ibo, count: idx.length };
  }
  resize(){
    const gl = this.gl, canvas = this.canvas;
    if(!gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(1, Math.floor((canvas.clientWidth || window.innerWidth || 960) * dpr));
    const h = Math.max(1, Math.floor((canvas.clientHeight || window.innerHeight || 540) * dpr));
    if(canvas.width !== w || canvas.height !== h){
      canvas.width = w; canvas.height = h;
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    this.aspect = canvas.width / canvas.height;
    this.dpr = dpr;
  }
  /* ---------------- 基础绘制 ---------------- */
  drawBasic(mesh, model, color, emissive){
    const gl = this.gl, u = this.uBasic;
    gl.uniformMatrix4fv(u.model, false, model);
    gl.uniformMatrix3fv(u.normalMat, false, M4.normal3(model));
    gl.uniform3fv(u.color, color);
    gl.uniform1f(u.emissive, emissive || 0);
    this.bindBasic(mesh);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }
  bindBasic(mesh){
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo);
  }
  drawAdd(mesh, model, color, alpha, lines){
    const gl = this.gl, u = this.uAdd;
    gl.uniformMatrix4fv(u.model, false, model);
    gl.uniform3fv(u.color, color);
    gl.uniform1f(u.alpha, alpha);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
    if(mesh.ibo){ gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo); gl.drawElements(lines ? gl.LINES : gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0); }
    else gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }
  /* ---------------- 天空 ---------------- */
  drawSky(time){
    const gl = this.gl, u = this.uSky;
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.BLEND);
    gl.useProgram(this.pSky);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.aspect, this.aspect);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(u.pos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
  }
  /* ---------------- 主渲染 ---------------- */
  render(state, time){
    if(!this.ok) return;
    this.resize();
    const gl = this.gl;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.drawSky(time);

    const phase = state.phase || 'landing';
    const p = state.player || { x:0, y:0, bank:0 };
    const scroll = state.scroll || 0;
    let camX = p.x * 0.52 + Math.sin(time * 1.1) * 0.02;
    let camY = 3.0 + (p.y || 0) * 0.10;
    let camZ = 6.9;
    let lookX = p.x * 0.34, lookY = 1.25 + (p.y || 0) * 0.2, lookZ = -10;
    if(phase === 'landing' || phase === 'auth'){
      camX = Math.sin(time * 0.16) * 1.9;
      camY = 3.35 + Math.sin(time * 0.3) * 0.15;
      camZ = 8.4;
      lookX = 0; lookY = 1.55; lookZ = -10;
    } else if(phase === 'dead' || phase === 'gameover'){
      const d = state.deathT || 0;
      const k = Math.min(1, d * 0.8);
      camX = p.x * 0.3 + Math.sin(d * 1.1) * 1.6 * k;
      camY = 3.0 + 1.8 * k;
      camZ = 6.9 + 3.0 * k;
      lookX = p.x * 0.3; lookY = 1.2; lookZ = -8;
    }
    if(state.shake > 0 && (phase === 'playing' || phase === 'countdown')){
      camX += (Math.random() * 2 - 1) * state.shake;
      camY += (Math.random() * 2 - 1) * state.shake * 0.7;
    }
    const proj = M4.perspective(58 * Math.PI/180, this.aspect, 0.1, 320);
    const view = M4.lookAt([camX,camY,camZ], [lookX,lookY,lookZ], [0,1,0]);
    const vp = M4.multiply(proj, view);

    /* ===== 不透明物体 ===== */
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.useProgram(this.pBasic);
    gl.uniformMatrix4fv(this.uBasic.viewProj, false, vp);
    gl.uniform3fv(this.uBasic.camPos, [camX,camY,camZ]);
    const ll = Math.hypot(0.42,0.82,0.38);
    gl.uniform3fv(this.uBasic.lightDir, [0.42/ll,0.82/ll,0.38/ll]);

    // 地面 / 路面
    this.drawBasic(this.mBox, M4.compose(0,-0.28,-85, 0,0,0, 120,0.5,220), PALETTE.ground, 0.02);
    this.drawBasic(this.mBox, M4.compose(0,-0.10,-85, 0,0,0, 7.3,0.2,220), PALETTE.road, 0.03);
    // 路面边线
    this.drawBasic(this.mBox, M4.compose(-3.58,0.02,-84, 0,0,0, 0.075,0.04,200), [0.25,0.75,1.0], 0.55);
    this.drawBasic(this.mBox, M4.compose(3.58,0.02,-84, 0,0,0, 0.075,0.04,200), [1.0,0.35,0.85], 0.55);
    // 车道虚线
    for(let side of [-1,1]){
      for(let i=0;i<25;i++){
        const z = -148 + ((scroll + i*6.3) % 157.5);
        this.drawBasic(this.mBox, M4.compose(side*1.2,0.025,z, 0,0,0, 0.055,0.025,2.6), side < 0 ? [0.22,0.65,0.95] : [0.85,0.35,0.95], 0.42);
      }
    }
    // 横向减速线
    for(let i=0;i<22;i++){
      const z = -132 + ((scroll*0.96 + i*6.4) % 140.8);
      this.drawBasic(this.mBox, M4.compose(0,0.018,z, 0,0,0, 7.0,0.02,0.075), [0.16,0.45,0.72], 0.22);
    }
    // 两侧护栏灯柱
    for(let side of [-1,1]){
      for(let i=0;i<8;i++){
        const z = -158 + ((scroll + i*22) % 176);
        const h = 4.2 + ((i*7 + (side>0?3:0)) % 5) * 0.85;
        const col = (i % 2 === 0) ? [0.25,0.85,1.0] : [1.0,0.32,0.82];
        this.drawBasic(this.mBox, M4.compose(side*5.0, h/2, z, 0,0,0, 0.26, h, 0.26), [0.06,0.08,0.22], 0.12);
        this.drawBasic(this.mBox, M4.compose(side*5.0, h+0.12, z, 0,0,0, 0.48, 0.16, 0.48), col, 0.95);
        this.drawBasic(this.mBox, M4.compose(side*4.84, h*0.62, z, 0,0,0, 0.055, h*0.42, 0.1), col, 0.75);
      }
    }
    // 漂浮星环门（从远处迎面而来）
    for(let i=0;i<3;i++){
      const z = -165 + ((scroll*0.42 + i*56) % 178);
      const sc = 21 + i*5.5;
      const col = i % 3 === 0 ? [0.95,0.3,0.85] : (i % 3 === 1 ? [0.25,0.8,1.0] : [0.64,0.42,1.0]);
      const m = M4.multiply(M4.translation(0, 9.0, z), M4.multiply(M4.rotationZ(time*0.06 + i*1.7), M4.scaling(sc,sc,sc)));
      this.drawBasic(this.mTorusThin, m, col, 0.62);
    }

    // 障碍物
    if(state.obstacles){
      for(const o of state.obstacles) this.drawObstacle(o, time);
    }
    // 拾取物
    if(state.pickups){
      for(const pk of state.pickups) this.drawPickupCore(pk, time);
    }
    // 飞船
    this.drawShip(vp, state, time, camX, camY, camZ);

    /* ===== 叠加混合（光晕、护盾、尾焰、粒子） ===== */
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    gl.useProgram(this.pAdd);
    gl.uniformMatrix4fv(this.uAdd.viewProj, false, vp);
    if(state.pickups){
      for(const pk of state.pickups) this.drawPickupHalo(pk, time);
    }
    this.drawShipGlow(state, time);
    this.drawParticles(vp, state, time);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  /* 商城 / 盲盒 / 衣架里的可旋转 3D 展示台（独立小画布） */
  renderPreview(state, time){
    if(!this.ok) return;
    this.resize();
    const gl = this.gl;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.drawSky(time);
    const proj = M4.perspective(36 * Math.PI/180, this.aspect, 0.1, 80);
    const camY = 1.62 + (state.preview && state.preview.pitch ? state.preview.pitch * 0.8 : 0);
    const view = M4.lookAt([0, camY, 5.2], [0, 1.12, 0], [0,1,0]);
    const vp = M4.multiply(proj, view);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.useProgram(this.pBasic);
    gl.uniformMatrix4fv(this.uBasic.viewProj, false, vp);
    gl.uniform3fv(this.uBasic.camPos, [0, camY, 5.2]);
    const ll = Math.hypot(0.42,0.82,0.38);
    gl.uniform3fv(this.uBasic.lightDir, [0.42/ll,0.82/ll,0.38/ll]);
    // 展示台底座
    this.drawBasic(this.mTorusThin, M4.multiply(M4.translation(0,0.42,0), M4.multiply(M4.rotationX(Math.PI/2), M4.scaling(1.75,1.75,1.75))), [0.25,0.52,0.95], 0.7);
    this.drawBasic(this.mTorus, M4.multiply(M4.translation(0,0.42,0), M4.multiply(M4.rotationX(Math.PI/2), M4.scaling(1.5,1.5,1.5))), [0.95,0.32,0.84], 0.45);
    this.drawShip(vp, state, time, 0, camY, 5.2);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
    gl.useProgram(this.pAdd); gl.uniformMatrix4fv(this.uAdd.viewProj, false, vp);
    this.drawShipGlow(state, time);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }

  drawObstacle(o, time){
    const x = o.x, z = o.z;
    if(o.type === 'low'){
      this.drawBasic(this.mBox, M4.compose(x,0.24,z, 0,0,0, 1.78,0.48,0.46), [0.95,0.22,0.14], 0.48);
      this.drawBasic(this.mBox, M4.compose(x,0.55,z, 0,0,0, 1.86,0.11,0.52), [1.0,0.74,0.20], 0.95);
      for(const sx of [-0.78, 0.78]){
        this.drawBasic(this.mBox, M4.compose(x+sx,0.52,z, 0,0,0, 0.12,0.9,0.5), [1.0,0.36,0.2], 0.65);
      }
      this.drawBasic(this.mBox, M4.compose(x,0.62,z, 0,0,0, 1.2,0.045,0.56), [1.0,0.92,0.65], 0.95);
    } else if(o.type === 'gate'){
      // 紫色激光门：低处的光束挡在身前，只能滑铲从光束下方钻过
      this.drawBasic(this.mBox, M4.compose(x,0.86,z, 0,0,0, 1.92,0.26,0.34), [0.62,0.28,1.0], 0.92);
      this.drawBasic(this.mBox, M4.compose(x,2.7,z, 0,0,0, 1.92,0.2,0.34), [0.36,0.2,0.78], 0.48);
      for(const sx of [-0.9, 0.9]){
        this.drawBasic(this.mBox, M4.compose(x+sx,1.78,z, 0,0,0, 0.14,1.84,0.34), [0.42,0.24,0.88], 0.5);
        this.drawBasic(this.mBox, M4.compose(x+sx,0.72,z, 0,0,0, 0.18,0.14,0.42), [0.98,0.5,1.0], 0.95);
      }
      for(const sx of [-0.42, 0, 0.42]){
        this.drawBasic(this.mBox, M4.compose(x+sx,0.86,z+0.19, 0,0,0, 0.1,0.1,0.03), [1.0,0.78,1.0], 1.0);
      }
    } else {
      // 高大石碑：必须变道
      this.drawBasic(this.mBox, M4.compose(x,1.75,z, 0,0,0, 1.78,3.5,0.58), [0.095,0.075,0.22], 0.06);
      for(const sx of [-0.87, 0.87]){
        this.drawBasic(this.mBox, M4.compose(x+sx,1.75,z, 0,0,0, 0.085,3.6,0.64), [1.0,0.24,0.82], 0.9);
      }
      this.drawBasic(this.mBox, M4.compose(x,3.56,z, 0,0,0, 1.86,0.1,0.66), [0.25,0.85,1.0], 0.85);
      this.drawBasic(this.mOcta, M4.multiply(M4.translation(x,2.15,z-0.42), M4.multiply(M4.rotationY(time*1.6), M4.scaling(0.34,0.52,0.12))), [0.95,0.32,0.85], 0.8);
      for(let k=0;k<3;k++){
        this.drawBasic(this.mBox, M4.compose(x,0.7+k*0.85,z+0.31, 0,0,0, 0.9-k*0.16,0.05,0.05), [0.7,0.45,1.0], 0.6);
      }
    }
  }
  pickupPos(pk, time){
    const bob = Math.sin(time * 2.4 + (pk.phase || 0)) * 0.09;
    return [pk.x, pk.y + bob, pk.z];
  }
  drawPickupCore(pk, time){
    const [x,y,z] = this.pickupPos(pk, time);
    if(pk.type === 'crystal'){
      const m = M4.multiply(M4.translation(x,y,z), M4.multiply(M4.rotationY(time*1.8 + pk.phase), M4.rotationZ(0.35 + Math.sin(time*1.3+pk.phase)*0.15)));
      this.drawBasic(this.mOcta, M4.multiply(m, M4.scaling(0.34,0.5,0.34)), [1.0,0.78,0.22], 1.05);
    } else if(pk.type === 'shield'){
      const m = M4.multiply(M4.translation(x,y,z), M4.multiply(M4.rotationY(time*2.0 + pk.phase), M4.scaling(0.36,0.36,0.36)));
      this.drawBasic(this.mTorus, m, [0.3,1.0,0.62], 0.95);
      this.drawBasic(this.mOcta, M4.multiply(M4.translation(x,y,z), M4.scaling(0.17,0.17,0.17)), [0.55,1.0,0.85], 1.0);
    } else {
      const m = M4.multiply(M4.translation(x,y,z), M4.multiply(M4.rotationY(time*2.6 + pk.phase), M4.scaling(0.22,0.34,0.22)));
      this.drawBasic(this.mOcta, m, [0.25,0.9,1.0], 1.15);
    }
  }
  drawPickupHalo(pk, time){
    const [x,y,z] = this.pickupPos(pk, time);
    const pulse = 1 + Math.sin(time*3.2 + pk.phase)*0.08;
    if(pk.type === 'crystal'){
      this.drawAdd(this.mOcta, M4.multiply(M4.translation(x,y,z), M4.multiply(M4.rotationY(-time*1.1), M4.scaling(0.62*pulse,0.78*pulse,0.62*pulse))), [1.0,0.68,0.2], 0.16);
    } else if(pk.type === 'shield'){
      this.drawAdd(this.mIco, M4.multiply(M4.translation(x,y,z), M4.scaling(0.42*pulse,0.42*pulse,0.42*pulse)), [0.3,1.0,0.62], 0.15);
    } else {
      this.drawAdd(this.mOcta, M4.multiply(M4.translation(x,y,z), M4.scaling(0.38*pulse,0.5*pulse,0.38*pulse)), [0.25,0.85,1.0], 0.13);
    }
  }
  shipBase(state, time){
    if(state.preview){
      const pv = state.preview;
      const sc = pv.scale || 1.08;
      const base = M4.multiply(M4.translation(0, 1.2, 0), M4.multiply(M4.rotationY(pv.yaw || 0), M4.multiply(M4.rotationX(pv.pitch || 0), M4.scaling(sc, sc, sc))));
      return { base, x:0, y:1.2, z:0, bank:0, phase:'preview', slide:0 };
    }
    const phase = state.phase || 'landing';
    const p = state.player || { x:0, y:0, bank:0 };
    let x = p.x, y = p.y, z = p.z || 0;
    let bank = p.bank || 0;
    if(phase === 'landing' || phase === 'auth'){
      x = 0; y = 1.25 + Math.sin(time*1.4)*0.12; z = -0.5; bank = Math.sin(time*0.7)*0.06;
    }
    const slide = (p.sliding && phase !== 'dead' && phase !== 'gameover') ? 1 : 0;
    const tilt = slide ? 0.35 : 0;
    let base = M4.multiply(M4.translation(x, y - (slide ? 0.27 : 0), z), M4.rotationZ(-bank*0.38));
    if(slide){ base = M4.multiply(base, M4.multiply(M4.rotationX(-0.12), M4.scaling(1.0, 0.52, 1.15))); }
    return { base, x, y, z, bank, phase, slide };
  }
  drawShip(vp, state, time, camX, camY, camZ){
    const sb = this.shipBase(state, time);
    const base = sb.base;
    const skin = getSkinById(state.skin);
    const C = k => skinRgb(skin.pal[k] || '#ffffff');
    const part = (mesh, tx,ty,tz, rx,ry,rz, sx,sy,sz, color, em)=>{
      const m = M4.multiply(base, M4.compose(tx,ty,tz, rx,ry,rz, sx,sy,sz));
      this.drawBasic(mesh, m, color, em);
    };
    const hull = skin.hull || 'classic';
    if(hull === 'bubble'){
      part(this.mIco, 0, 0.05, 0, 0,0,0, 0.62, 0.50, 0.66, C('body'), 0.45);
      part(this.mIco, 0, -0.08, 0.05, 0,0,0, 0.48, 0.30, 0.52, C('body2'), 0.25);
      part(this.mOcta, 0, 0.36, -0.12, 0,0,0, 0.34, 0.24, 0.40, C('cockpit'), 0.95);
      part(this.mBox, -0.64, -0.02, 0.08, 0, -0.12, 0.10, 0.74, 0.09, 0.34, C('wing'), 0.35);
      part(this.mBox, 0.64, -0.02, 0.08, 0, 0.12, -0.10, 0.74, 0.09, 0.34, C('wing'), 0.35);
      part(this.mBox, -0.99, 0.01, 0.13, 0,0,0, 0.16, 0.07, 0.20, C('tipL'), 0.95);
      part(this.mBox, 0.99, 0.01, 0.13, 0,0,0, 0.16, 0.07, 0.20, C('tipR'), 0.95);
      part(this.mBox, 0, 0.26, 0.50, -0.2,0,0, 0.07, 0.28, 0.30, C('body2'), 0.45);
      part(this.mOcta, 0, 0.63, -0.10, 0,0,0, 0.09, 0.16, 0.09, C('tail'), 1.0);
      part(this.mOcta, -0.34, -0.04, 0.42, 0,0,0, 0.18, 0.16, 0.36, C('body2'), 0.4);
      part(this.mOcta, 0.34, -0.04, 0.42, 0,0,0, 0.18, 0.16, 0.36, C('body2'), 0.4);
    } else if(hull === 'arrow'){
      part(this.mOcta, 0, 0.02, -0.15, 0,0,0, 0.25, 0.14, 1.14, C('body'), 0.5);
      part(this.mOcta, 0, -0.04, 0.02, 0,0,0, 0.20, 0.10, 0.94, C('body2'), 0.35);
      part(this.mOcta, 0, 0.13, -0.38, 0,0,0, 0.15, 0.11, 0.38, C('cockpit'), 0.95);
      part(this.mBox, -0.56, -0.02, 0.22, 0, -0.55, 0.12, 1.05, 0.06, 0.30, C('wing'), 0.35);
      part(this.mBox, 0.56, -0.02, 0.22, 0, 0.55, -0.12, 1.05, 0.06, 0.30, C('wing'), 0.35);
      part(this.mBox, -0.42, -0.02, 0.40, 0, -0.35, 0.10, 0.64, 0.055, 0.22, C('body2'), 0.3);
      part(this.mBox, 0.42, -0.02, 0.40, 0, 0.35, -0.10, 0.64, 0.055, 0.22, C('body2'), 0.3);
      part(this.mBox, -0.23, 0.25, 0.47, -0.32,0,-0.10, 0.055, 0.32, 0.34, C('body2'), 0.5);
      part(this.mBox, 0.23, 0.25, 0.47, -0.32,0,0.10, 0.055, 0.32, 0.34, C('body2'), 0.5);
      part(this.mOcta, -0.24, -0.03, 0.55, 0,0,0, 0.15, 0.11, 0.40, C('body2'), 0.4);
      part(this.mOcta, 0.24, -0.03, 0.55, 0,0,0, 0.15, 0.11, 0.40, C('body2'), 0.4);
      part(this.mBox, -0.98, 0.03, 0.47, 0, -0.55, 0.12, 0.16, 0.05, 0.12, C('tipL'), 0.95);
      part(this.mBox, 0.98, 0.03, 0.47, 0, 0.55, -0.12, 0.16, 0.05, 0.12, C('tipR'), 0.95);
      part(this.mOcta, 0, 0.02, -1.24, 0,0,0, 0.055, 0.055, 0.12, C('tipR'), 1.0);
    } else if(hull === 'star'){
      part(this.mOcta, 0, 0.02, -0.10, 0,0,0, 0.32, 0.21, 0.86, C('body'), 0.5);
      part(this.mOcta, 0, -0.05, 0.02, 0,0,0, 0.26, 0.15, 0.72, C('body2'), 0.35);
      part(this.mOcta, 0, 0.16, -0.30, 0,0,0, 0.19, 0.13, 0.36, C('cockpit'), 0.95);
      part(this.mOcta, -0.68, -0.01, 0.10, 0,0,0.10, 0.92, 0.085, 0.30, C('wing'), 0.4);
      part(this.mOcta, 0.68, -0.01, 0.10, 0,0,-0.10, 0.92, 0.085, 0.30, C('wing'), 0.4);
      part(this.mOcta, -0.46, 0.24, 0.16, 0,0,0.55, 0.62, 0.07, 0.22, C('wing'), 0.4);
      part(this.mOcta, 0.46, 0.24, 0.16, 0,0,-0.55, 0.62, 0.07, 0.22, C('wing'), 0.4);
      part(this.mOcta, -0.45, -0.21, 0.20, 0,0,-0.55, 0.56, 0.065, 0.21, C('body2'), 0.35);
      part(this.mOcta, 0.45, -0.21, 0.20, 0,0,0.55, 0.56, 0.065, 0.21, C('body2'), 0.35);
      part(this.mBox, 0, 0.26, 0.48, -0.25,0,0, 0.065, 0.36, 0.36, C('tail'), 0.65);
      part(this.mOcta, -0.23, -0.03, 0.5, 0,0,0, 0.14, 0.11, 0.38, C('body2'), 0.4);
      part(this.mOcta, 0.23, -0.03, 0.5, 0,0,0, 0.14, 0.11, 0.38, C('body2'), 0.4);
      part(this.mOcta, -1.12, -0.01, 0.10, 0,0,0.10, 0.11, 0.07, 0.12, C('tipL'), 0.95);
      part(this.mOcta, 1.12, -0.01, 0.10, 0,0,-0.10, 0.11, 0.07, 0.12, C('tipR'), 0.95);
      part(this.mOcta, 0, 0.02, -0.97, 0,0,0, 0.07, 0.07, 0.14, C('tipL'), 1.0);
    } else if(hull === 'phantom'){
      part(this.mOcta, 0, 0.02, -0.15, 0,0,0, 0.26, 0.14, 0.98, C('body'), 0.4);
      part(this.mOcta, 0, -0.04, -0.02, 0,0,0, 0.20, 0.10, 0.84, C('body2'), 0.3);
      part(this.mOcta, 0, 0.13, -0.36, 0,0,0, 0.16, 0.10, 0.34, C('cockpit'), 0.95);
      part(this.mBox, -0.58, -0.02, 0.20, 0, -0.48, 0.10, 1.14, 0.065, 0.33, C('wing'), 0.3);
      part(this.mBox, 0.58, -0.02, 0.20, 0, 0.48, -0.10, 1.14, 0.065, 0.33, C('wing'), 0.3);
      part(this.mBox, -0.42, -0.02, 0.42, 0, -0.55, 0.06, 0.70, 0.055, 0.22, C('body2'), 0.25);
      part(this.mBox, 0.42, -0.02, 0.42, 0, 0.55, -0.06, 0.70, 0.055, 0.22, C('body2'), 0.25);
      part(this.mBox, -0.26, 0.23, 0.48, -0.32,0,-0.12, 0.055, 0.38, 0.34, C('tail'), 0.65);
      part(this.mBox, 0.26, 0.23, 0.48, -0.32,0,0.12, 0.055, 0.38, 0.34, C('tail'), 0.65);
      part(this.mOcta, -0.22, -0.03, 0.55, 0,0,0, 0.14, 0.11, 0.40, C('body2'), 0.4);
      part(this.mOcta, 0.22, -0.03, 0.55, 0,0,0, 0.14, 0.11, 0.40, C('body2'), 0.4);
      part(this.mBox, -1.02, 0.05, 0.42, 0, -0.48, 0.10, 0.15, 0.05, 0.12, C('tipL'), 0.95);
      part(this.mBox, 1.02, 0.05, 0.42, 0, 0.48, -0.10, 0.15, 0.05, 0.12, C('tipR'), 0.95);
      part(this.mOcta, 0, 0.02, -1.04, 0,0,0, 0.055, 0.055, 0.12, C('tipR'), 1.0);
    } else if(hull === 'manta'){
      part(this.mIco, 0, 0.02, -0.05, 0,0,0, 0.58, 0.24, 0.72, C('body'), 0.45);
      part(this.mOcta, 0, -0.08, 0.05, 0,0,0, 0.42, 0.16, 0.68, C('body2'), 0.3);
      part(this.mOcta, -0.82, -0.03, 0.08, 0,0,-0.06, 1.15, 0.075, 0.46, C('wing'), 0.4);
      part(this.mOcta, 0.82, -0.03, 0.08, 0,0,0.06, 1.15, 0.075, 0.46, C('wing'), 0.4);
      part(this.mOcta, -1.38, -0.02, 0.20, 0,0,0.08, 0.22, 0.06, 0.25, C('tipL'), 0.95);
      part(this.mOcta, 1.38, -0.02, 0.20, 0,0,-0.08, 0.22, 0.06, 0.25, C('tipR'), 0.95);
      part(this.mBox, 0, 0.03, 0.74, 0,0,0, 0.075, 0.06, 0.70, C('body2'), 0.4);
      part(this.mOcta, 0, 0.03, 1.14, 0,0,0, 0.14, 0.05, 0.10, C('tail'), 0.9);
      part(this.mOcta, 0, 0.21, -0.26, 0,0,0, 0.31, 0.16, 0.34, C('cockpit'), 0.95);
      part(this.mOcta, -0.34, -0.04, 0.38, 0,0,0, 0.17, 0.12, 0.34, C('body2'), 0.4);
      part(this.mOcta, 0.34, -0.04, 0.38, 0,0,0, 0.17, 0.12, 0.34, C('body2'), 0.4);
      part(this.mBox, -0.62, 0.10, 0.44, 0, -0.28, 0.12, 0.62, 0.06, 0.28, C('body2'), 0.35);
      part(this.mBox, 0.62, 0.10, 0.44, 0, 0.28, -0.12, 0.62, 0.06, 0.28, C('body2'), 0.35);
    } else {
      // 经典机体
      part(this.mOcta, 0, 0.02, -0.15, 0,0,0, 0.36, 0.17, 0.92, C('body'), 0.5);
      part(this.mOcta, 0, -0.05, -0.05, 0,0,0, 0.30, 0.13, 0.78, C('body2'), 0.35);
      part(this.mOcta, 0, 0.14, -0.34, 0,0,0, 0.19, 0.12, 0.36, C('cockpit'), 0.95);
      part(this.mBox, -0.58, -0.03, 0.12, 0, -0.28, 0.16, 0.98, 0.07, 0.36, C('wing'), 0.32);
      part(this.mBox, 0.58, -0.03, 0.12, 0, 0.28, -0.16, 0.98, 0.07, 0.36, C('wing'), 0.32);
      part(this.mBox, -1.02, 0.005, 0.25, 0,0,0, 0.16, 0.06, 0.2, C('tipL'), 0.95);
      part(this.mBox, 1.02, 0.005, 0.25, 0,0,0, 0.16, 0.06, 0.2, C('tipR'), 0.95);
      part(this.mBox, 0, 0.21, 0.42, -0.22, 0, 0, 0.06, 0.34, 0.38, C('tail'), 0.6);
      part(this.mOcta, -0.28, -0.03, 0.45, 0,0,0, 0.17, 0.13, 0.42, C('body2'), 0.35);
      part(this.mOcta, 0.28, -0.03, 0.45, 0,0,0, 0.17, 0.13, 0.42, C('body2'), 0.35);
      part(this.mOcta, -0.33, 0.04, -0.1, 0,0,0, 0.06, 0.06, 0.16, C('body'), 1.0);
      part(this.mOcta, 0.33, 0.04, -0.1, 0,0,0, 0.06, 0.06, 0.16, C('body'), 1.0);
    }
  }
  drawShipGlow(state, time){
    const sb = this.shipBase(state, time);
    const base = sb.base;
    const skin = getSkinById(state.skin);
    // 尾焰
    const flick = 0.78 + Math.sin(time*37) * 0.12 + Math.sin(time*23.7) * 0.08;
    const flameColor = skinRgb(skin.pal.flame || '#ff7540');
    const innerColor = skinRgb(skin.pal.cockpit || '#b8f5ff');
    for(const sx of [-0.28, 0.28]){
      const f = M4.multiply(base, M4.compose(sx, -0.03, 0.88, 0,0,0, 0.12, 0.12, 0.62 * flick, flameColor, 0));
      this.drawAdd(this.mOcta, f, flameColor, 0.7);
      const f2 = M4.multiply(base, M4.compose(sx, -0.03, 0.82, 0,0,0, 0.055, 0.055, 0.32, flameColor, 0));
      this.drawAdd(this.mOcta, f2, innerColor, 0.75);
    }
    // 护盾光环
    const sh = (state.player && state.player.shields) || 0;
    if(sh > 0 && sb.phase !== 'landing' && sb.phase !== 'auth'){
      const pulse = 1.15 + 0.06 * Math.sin(time*4);
      const m = M4.multiply(base, M4.scaling(pulse, pulse, pulse));
      this.drawAdd(this.mIcoWire, m, [0.28,1.0,0.72], 0.55, true);
    }
  }
  drawParticles(vp, state, time){
    const gl = this.gl, list = state.particles;
    if(!list || list.length === 0) return;
    const arr = this.particles;
    let n = 0;
    const max = Math.min(list.length, this.maxParticles);
    for(let i=0;i<max;i++){
      const p = list[i];
      const lifeK = Math.max(0, Math.min(1, p.life / p.max));
      arr[n++] = p.x; arr[n++] = p.y; arr[n++] = p.z;
      arr[n++] = p.color[0]; arr[n++] = p.color[1]; arr[n++] = p.color[2]; arr[n++] = lifeK;
      arr[n++] = p.size * (0.55 + 0.45 * lifeK);
    }
    gl.useProgram(this.pPart);
    gl.uniformMatrix4fv(this.uPart.viewProj, false, vp);
    const pixelScale = (this.canvas.height * 0.5) / Math.tan(29 * Math.PI/180) * 0.55;
    gl.uniform1f(this.uPart.pixelScale, pixelScale);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr.subarray(0, n));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
    gl.drawArrays(gl.POINTS, 0, max);
    // 恢复基本程序的 attrib 状态由下次 bind 重置
  }
}
window.M4 = M4;
window.Renderer = Renderer;
