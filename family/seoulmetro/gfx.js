// 그래픽 기반: 공용 셰이더, 캔버스 텍스처, 메시 조립기
(() => {
const T3 = THREE;
const V = (x, y, z) => new T3.Vector3(x, y, z), C = h => new T3.Color(h);
const GU = {
  uSunD: { value: V(.4, .7, .3).normalize() }, uSunC: { value: C(0xffffff) }, uSky: { value: C(0x88aaff) }, uGr: { value: C(0x555544) },
  uTop: { value: C(0x3b78c4) }, uHor: { value: C(0xcfe0ee) }, uFog: { value: 1 / 6500 }, uNight: { value: 0 }, uSnow: { value: 0 },
  uHP: { value: V(0, 0, 0) }, uHD: { value: V(0, 0, -1) }, uHI: { value: 1 }, uTime: { value: 0 }
};
const SKY = `
uniform vec3 uSunD,uSunC,uTop,uHor;uniform float uNight;
vec3 skyCol(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(y,.45));float s=max(dot(d,uSunD),0.);
c+=uSunC*(.10*pow(s,6.)+.16*pow(s,60.));return c;}`;
const VS = `
#include <common>
#include <shadowmap_pars_vertex>
attribute float aT;varying vec3 vC,vNw,vW;varying vec2 vUv2;varying float vA;
void main(){
vUv2=uv;vA=aT;vC=color;
#ifdef USE_INSTANCING_COLOR
vC*=mix(vec3(1.),instanceColor,aT);
#endif
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
vec4 wp=vec4(position,1.);vec3 nn=normal;
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;nn=mat3(instanceMatrix)*nn;
#endif
vW=(modelMatrix*wp).xyz;vNw=mat3(modelMatrix)*nn;
}`;
const FS = `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${SKY}
uniform sampler2D map,eMap;uniform float uOut,uLit,uEm,uGloss,uOp,uFog,uHI,uSnow,uTime;uniform vec3 uTint,uSky,uGr,uHP,uHD;
varying vec3 vC,vNw,vW;varying vec2 vUv2;varying float vA;
void main(){
vec2 uv=vUv2;
#ifdef ATLAS
vec2 k=vec2(.25,1.);vec2 g=fract(uv);vec2 q=g*k*vec2(.98,1.)+vec2(.0025+floor(vA+.5)*.25,0.);
vec4 t=textureGrad(map,q,dFdx(uv)*k,dFdy(uv)*k);vec3 em=textureGrad(eMap,q,dFdx(uv)*k,dFdy(uv)*k).rgb*uNight*1.5;
#else
vec4 t=texture2D(map,uv);vec3 em=vec3(0.);
#endif
#ifdef CUT
if(t.a<.5)discard;
#endif
vec3 n=normalize(vNw);if(!gl_FrontFacing)n=-n;
#ifdef WATER
vec2 q=vW.xz;float dw=1./(1.+length(vW-cameraPosition)*.028);
float w1=sin(q.x*.9+q.y*.35+uTime*1.5)+sin(q.y*1.35-uTime*1.8+q.x*.5)+.7*sin(q.x*2.9-q.y*1.7+uTime*2.6),w2=sin(q.y*.8-q.x*.45+uTime*1.3)+sin((q.x+q.y)*1.2+uTime*2.1)+.7*sin(q.y*3.1+q.x*1.3-uTime*2.3);
n=normalize(vec3(w1*.035*dw,1.,w2*.035*dw));
#endif
vec3 a=t.rgb*vC*uTint;
a=mix(a,vec3(.86,.89,.93),uSnow*uOut*smoothstep(.45,.9,n.y));
vec3 e=vW-cameraPosition;float D=length(e);e/=D;
vec3 lo=mix(uGr,uSky,n.y*.5+.5);float nl=max(dot(n,uSunD),0.);
if(uOut>.01&&nl>0.)lo+=uSunC*nl*getShadowMask();
vec3 li=vec3(uLit)*(.74+.26*n.y+.06*n.x);
vec3 L=mix(li,lo,uOut);
vec3 hd=vW-uHP;float hl=length(hd);hd/=max(hl,.01);
L+=vec3(1.,.95,.86)*uHI*smoothstep(.86,.995,dot(hd,uHD))*(.3+.7*max(dot(n,-hd),0.))/(.35+hl*hl*.0011);
vec3 c=a*L+a*uEm+em;
#ifdef GLOSS
vec3 r=reflect(e,n);float f=pow(1.-max(dot(-e,n),0.),4.);
vec3 rc=mix(vec3(.10)*uLit,skyCol(vec3(r.x,abs(r.y),r.z)),uOut);
rc+=uSunC*pow(max(dot(r,uSunD),0.),220.)*2.5*uOut;
c=mix(c,rc,clamp(uGloss*(.12+.88*f),0.,1.));
#endif
float fo=1.-exp(-pow(D*uFog,1.25));vec3 fc=skyCol(normalize(vec3(e.x,.02,e.z)));
c=mix(c,fc,fo*step(.5,uOut)*smoothstep(0.,1.,uOut));
float fi=1.-exp(-D*.0052);c=mix(c,vec3(.006,.007,.008),fi*(1.-uOut)*(1.-min(uEm,.75)));
gl_FragColor=vec4(c,t.a*uOp);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const mats = [];
function mat(o = {}) {
  const d = {}; if (o.cut) d.CUT = 1; if (o.gloss) d.GLOSS = 1; if (o.water) d.WATER = 1; if (o.atlas) d.ATLAS = 1;
  const m = new T3.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, defines: d, lights: true, vertexColors: true, side: o.side ?? T3.FrontSide, transparent: !!o.op,
    depthWrite: o.dw ?? !o.op, depthTest: true, polygonOffset: !!o.po, polygonOffsetFactor: -(o.po || 0), polygonOffsetUnits: -(o.po || 0) * 4,
    uniforms: Object.assign(T3.UniformsUtils.clone(T3.UniformsLib.lights), {
      map: { value: o.map || white }, eMap: { value: o.emap || white }, uOut: { value: o.out ?? 0 }, uLit: { value: o.lit ?? 1 }, uEm: { value: o.em || 0 },
      uGloss: { value: o.gloss || 0 }, uOp: { value: o.op || 1 }, uTint: { value: C(o.tint ?? 0xffffff) }
    }, GU)
  });
  m.order = o.order || 0; mats.push(m); return m;
}
// ── 캔버스 텍스처 ──
let aniso = 8;
function tex(w, h, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = aniso; if (rep) t.wrapS = t.wrapT = T3.RepeatWrapping; t.g = g; return t;
}
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const noise = (g, w, h, n, a, sz = 3) => { for (let i = 0; i < n; i++) { const v = R() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * R()})`; g.fillRect(R() * w, R() * h, 1 + R() * sz, 1 + R() * sz); } };
const white = tex(4, 4, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); });
const FONT = '"IBM Plex Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
const TX = {
  white,
  conc: tex(512, 512, (g, w, h) => { g.fillStyle = '#b9b7b0'; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, .07); for (let i = 0; i < 26; i++) { const x = R() * w, l = 60 + R() * 300, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(60,55,48,.16)'); q.addColorStop(1, 'rgba(60,55,48,0)'); g.fillStyle = q; g.fillRect(x, 0, 4 + R() * 16, l); } g.fillStyle = 'rgba(40,40,40,.25)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }),
  // 터널 벽: 10 m 간격 조명의 빛 웅덩이를 미리 구워 둔다
  tun: tex(512, 512, (g, w, h) => {
    g.fillStyle = '#8d8a82'; g.fillRect(0, 0, w, h); noise(g, w, h, 11000, .10); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(35,30,24,${.05 + R() * .16})`; g.fillRect(R() * w, 0, 3 + R() * 12, h * (.3 + R() * .7)); }
    for (let x = 0; x < w; x += 128) { g.fillStyle = 'rgba(20,18,15,.5)'; g.fillRect(x, 0, 2, h); }
    g.globalCompositeOperation = 'multiply'; const q = g.createRadialGradient(256, 150, 10, 256, 190, 330); q.addColorStop(0, '#fff6e2'); q.addColorStop(.35, '#a79c88'); q.addColorStop(1, '#2c2b2c'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  }),
  bed: tex(256, 256, (g, w, h) => { // u: 진행 방향 2.6 m(침목 4개), v: 폭
    g.fillStyle = '#6d6963'; g.fillRect(0, 0, w, h); noise(g, w, h, 5200, .33, 5); for (let i = 0; i < 4; i++) { g.fillStyle = '#a09c93'; g.fillRect(i * 64 + 18, 38, 27, 180); g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(i * 64 + 45, 38, 5, 180); g.fillStyle = '#3f3b38'; for (const y of [68, 182]) g.fillRect(i * 64 + 22, y, 19, 9); }
  }),
  tile: tex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 176 + R() * 16; g.fillStyle = `rgb(${v},${v - 1},${v - 5})`; g.fillRect(i * 64, j * 64, 63, 63); } noise(g, w, h, 9000, .09, 2); }),
  wall: tex(512, 512, (g, w, h) => { g.fillStyle = '#c9c8c3'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const v = 226 + R() * 16; g.fillStyle = `rgb(${v},${v},${v - 4})`; g.fillRect(i * 128 + 1, j * 64 + 1, 126, 62); } }),
  ceil: tex(256, 256, (g, w, h) => { g.fillStyle = '#d9dad8'; g.fillRect(0, 0, w, h); g.fillStyle = '#a9aaa8'; for (let i = 0; i < 8; i++) g.fillRect(0, i * 32, w, 3); }),
  tact: tex(64, 64, (g, w, h) => { g.fillStyle = '#e8b90c'; g.fillRect(0, 0, w, h); g.fillStyle = '#c99c05'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(8 + i * 16, 8 + j * 16, 5, 0, 7); g.fill(); } }),
  grass: tex(512, 512, (g, w, h) => { g.fillStyle = '#6f8650'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = `hsla(${70 + R() * 45},${25 + R() * 25}%,${25 + R() * 25}%,.35)`; g.fillRect(R() * w, R() * h, 2 + R() * 7, 2 + R() * 7); } }),
  road: tex(512, 256, (g, w, h) => { // u: 20 m, v: 28 m
    g.fillStyle = '#5a5b5e'; g.fillRect(0, 0, w, h); noise(g, w, h, 7000, .12, 2); g.fillStyle = '#b4b1a8'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26); g.fillStyle = '#e6e6e0'; for (const y of [58, 90, 164, 196]) for (const x of [0, 256]) g.fillRect(x, y, 110, 3); g.fillStyle = '#d9a514'; g.fillRect(0, 124, w, 3); g.fillRect(0, 130, w, 3);
  }),
  // 도시 블록 바닥: 100 m 격자 도로
  block: tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#a5a49b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `hsla(${40 + R() * 40},${3 + R() * 7}%,${52 + R() * 18}%,.55)`; g.fillRect(90 + R() * 760, 90 + R() * 760, 30 + R() * 160, 30 + R() * 160); }
    noise(g, w, h, 9000, .08, 3); g.fillStyle = '#c0bdb4'; g.fillRect(0, 0, w, 82); g.fillRect(0, 942, w, 82); g.fillRect(0, 0, 82, h); g.fillRect(942, 0, 82, h);
    g.fillStyle = '#5d5e61'; g.fillRect(0, 0, w, 60); g.fillRect(0, 964, w, 60); g.fillRect(0, 0, 60, h); g.fillRect(964, 0, 60, h);
    g.fillStyle = '#d8d8d0'; for (let i = 100; i < 940; i += 50) { g.fillRect(i, 30, 26, 2); g.fillRect(i, 992, 26, 2); g.fillRect(30, i, 2, 26); g.fillRect(992, i, 2, 26); }
  })
};
// 건물 외벽 아틀라스 4종 (8층 × 24 m) + 야간 창문
const FAC = (() => {
  const W = 2048, H = 512, e = document.createElement('canvas'); e.width = W; e.height = H; const q = e.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, W, H);
  const lit = (x, y, w, h, p) => { if (R() < p) { q.fillStyle = `hsl(${32 + R() * 20},${50 + R() * 35}%,${42 + R() * 32}%)`; q.fillRect(x, y, w, h); } };
  const map = tex(W, H, g => {
    g.fillStyle = '#e4e0d8'; g.fillRect(0, 0, 512, H); // 아파트
    for (let f = 0; f < 8; f++) for (let b = 0; b < 4; b++) { const x = b * 128, y = f * 64; g.fillStyle = '#c9c4ba'; g.fillRect(x, y + 58, 128, 6); g.fillStyle = '#5c6e7c'; g.fillRect(x + 12, y + 12, 70, 38); g.fillStyle = '#87a0b2'; g.fillRect(x + 14, y + 14, 32, 18); g.fillStyle = '#e9e7e1'; g.fillRect(x + 45, y + 12, 3, 38); g.fillStyle = '#6d7b86'; g.fillRect(x + 94, y + 18, 22, 24); lit(x + 12, y + 12, 70, 38, .5); lit(x + 94, y + 18, 22, 24, .25); }
    g.fillStyle = '#b9b4aa'; g.fillRect(512, 0, 512, H); // 사무실
    for (let f = 0; f < 8; f++) { g.fillStyle = '#485966'; g.fillRect(512, f * 64 + 14, 512, 36); for (let b = 0; b < 10; b++) { g.fillStyle = `rgba(150,180,200,${R() * .35})`; g.fillRect(512 + b * 51, f * 64 + 14, 47, 36); g.fillStyle = '#d2cec5'; g.fillRect(512 + b * 51 + 47, f * 64 + 14, 4, 36); lit(512 + b * 51, f * 64 + 14, 47, 36, .42); } }
    g.fillStyle = '#a87a66'; g.fillRect(1024, 0, 512, H); // 벽돌 상가·빌라
    for (let y = 0; y < H; y += 6) { g.fillStyle = `rgba(60,25,15,${.10 + R() * .12})`; g.fillRect(1024, y, 512, 1.5); }
    for (let f = 0; f < 8; f++) for (let b = 0; b < 5; b++) { const x = 1024 + b * 102 + 20, y = f * 64 + 14; g.fillStyle = '#e8e2d6'; g.fillRect(x - 4, y - 4, 66, 42); g.fillStyle = '#50606c'; g.fillRect(x, y, 58, 34); g.fillStyle = '#e8e2d6'; g.fillRect(x + 27, y, 3, 34); lit(x, y, 58, 34, .45); }
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#7fa3b8'); gr.addColorStop(1, '#5d8096'); g.fillStyle = gr; g.fillRect(1536, 0, 512, H); // 유리 고층
    for (let f = 0; f < 16; f++) for (let b = 0; b < 12; b++) { g.fillStyle = `rgba(${R() < .5 ? '230,245,255' : '20,45,65'},${R() * .22})`; g.fillRect(1536 + b * 42.7, f * 32, 41, 30); lit(1537 + b * 42.7, f * 32 + 4, 40, 22, .38); }
    g.fillStyle = 'rgba(35,55,70,.7)'; for (let f = 0; f < 16; f++) g.fillRect(1536, f * 32 + 29, 512, 3); for (let b = 0; b < 12; b++) g.fillRect(1536 + b * 42.7, 0, 2, H);
  });
  const em = new T3.CanvasTexture(e); em.colorSpace = T3.SRGBColorSpace; em.wrapS = em.wrapT = T3.RepeatWrapping; em.anisotropy = 4;
  return { map, em };
})();
// ── 메시 조립기 ──
const col = c => c.isColor ? c : C(c);
class Mesher {
  constructor(track, s) { this.t = track; const o = track ? track.at(s) : { x: 0, y: 0, z: 0 }; this.o = [o.x, 0, o.z]; this.b = {}; this.fr = new Map(); }
  buf(k) { return this.b[k] || (this.b[k] = { p: [], n: [], c: [], u: [], a: [] }); }
  f(s) { let f = this.fr.get(s); if (!f) this.fr.set(s, f = this.t.at(s)); return f; }
  lp(s, x, y) { const f = this.f(s); return [f.x + f.rx * x - this.o[0], f.y + y, f.z + f.rz * x - this.o[2]]; }
  quad(k, A, B, D2, D, uv, c = 0xffffff, t = 0) {
    const q = this.buf(k), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const cs = Array.isArray(c) ? c.map(col) : [col(c), col(c), col(c), col(c)], P = [A, B, D2, D]; uv = uv || [0, 0, 1, 0, 1, 1, 0, 1];
    for (const i of [0, 1, 2, 0, 2, 3]) { q.p.push(P[i][0], P[i][1], P[i][2]); q.n.push(nx, ny, nz); q.c.push(cs[i].r, cs[i].g, cs[i].b); q.u.push(uv[i * 2], uv[i * 2 + 1]); q.a.push(t); }
  }
  // 단면을 선로를 따라 밀어낸다. 단면을 진행 방향에서 볼 때 반시계로 돌면 바깥면
  strip(k, prof, s0, s1, o = {}) {
    const step = o.step || 10, us = o.us || 10, vs = o.vs || 5, n = Math.max(1, Math.ceil((s1 - s0) / step - .01)), g = (v, s) => typeof v === 'function' ? v(s) : v;
    let v0 = 0;
    for (let e = 0; e < prof.length - 1; e++) {
      const P = prof[e], Q = prof[e + 1], m = (s0 + s1) / 2, l = Math.hypot(g(Q[0], m) - g(P[0], m), g(Q[1], m) - g(P[1], m)), a = o.fit ? 1 : v0 / vs, b = o.fit ? 0 : (v0 + l) / vs, c = P[2] ?? o.col ?? 0xffffff;
      for (let i = 0; i < n; i++) {
        const a0 = s0 + (s1 - s0) * i / n, a1 = s0 + (s1 - s0) * (i + 1) / n;
        this.quad(k, this.lp(a0, g(P[0], a0), g(P[1], a0)), this.lp(a1, g(P[0], a1), g(P[1], a1)), this.lp(a1, g(Q[0], a1), g(Q[1], a1)), this.lp(a0, g(Q[0], a0), g(Q[1], a0)), [a0 / us, a, a1 / us, a, a1 / us, b, a0 / us, b], c);
      }
      v0 += l;
    }
  }
  hex(k, P, c, uv, t) { // P: 아래 4 + 위 4 (뒤왼, 뒤오른, 앞오른, 앞왼)
    const [a, b, d, e, f, g, h, i] = P, U = uv || [0, 0, 1, 0, 1, 1, 0, 1];
    this.quad(k, a, b, g, f, U, c, t); this.quad(k, b, d, h, g, U, c, t); this.quad(k, d, e, i, h, U, c, t); this.quad(k, e, a, f, i, U, c, t); this.quad(k, f, g, h, i, U, c, t); this.quad(k, e, d, b, a, U, c, t);
  }
  box(k, s, x, y, ls, lx, ly, c, uv) {
    const f = this.f(s), h = ls / 2, w = lx / 2, p = (a, b, d) => [f.x + f.rx * (x + b) + f.fx * a - this.o[0], f.y + y + d, f.z + f.rz * (x + b) + f.fz * a - this.o[2]];
    this.hex(k, [p(-h, -w, 0), p(-h, w, 0), p(h, w, 0), p(h, -w, 0), p(-h, -w, ly), p(-h, w, ly), p(h, w, ly), p(h, -w, ly)], c, uv);
  }
  cube(k, x, y, z, lx, ly, lz, c, t, uv) { // 자유 좌표 상자 (y: 바닥)
    const w = lx / 2, h = lz / 2; this.hex(k, [[x - w, y, z + h], [x + w, y, z + h], [x + w, y, z - h], [x - w, y, z - h], [x - w, y + ly, z + h], [x + w, y + ly, z + h], [x + w, y + ly, z - h], [x - w, y + ly, z - h]], c, uv, t);
  }
  geo(k, g, m4, c, t = 0) { // three 지오메트리 병합
    g = g.index ? g.toNonIndexed() : g; if (m4) g.applyMatrix4(m4); const q = this.buf(k), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, cc = col(c);
    for (let i = 0; i < p.count; i++) { q.p.push(p.getX(i), p.getY(i), p.getZ(i)); q.n.push(n.getX(i), n.getY(i), n.getZ(i)); q.c.push(cc.r, cc.g, cc.b); q.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); q.a.push(t); }
  }
  static geom(q) {
    const g = new T3.BufferGeometry(); for (const [n, a, z] of [['position', q.p, 3], ['normal', q.n, 3], ['color', q.c, 3], ['uv', q.u, 2], ['aT', q.a, 1]]) g.setAttribute(n, new T3.Float32BufferAttribute(a, z)); g.computeBoundingSphere(); return g;
  }
  build(M, noShadow) {
    const G = new T3.Group(); G.position.set(...this.o);
    for (const k in this.b) { const m = typeof M === 'function' ? M(k) : M[k]; if (!m) throw Error('재질 없음: ' + k); const e = new T3.Mesh(Mesher.geom(this.b[k]), m); e.renderOrder = m.order; e.receiveShadow = true; e.castShadow = !noShadow && !m.transparent && m.uniforms.uOut.value > .3 && !m.order; G.add(e); }
    return G;
  }
}
const drop = o => { o.parent?.remove(o); o.traverse(m => { m.geometry?.dispose(); if (m.ownTex) { m.material.uniforms.map.value.dispose(); m.material.dispose(); } }); };
// 하늘
const sky = new T3.Mesh(new T3.SphereGeometry(9000, 32, 16), new T3.ShaderMaterial({
  side: T3.BackSide, depthWrite: false, depthTest: false, uniforms: GU,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `#include <common>
${SKY}uniform float uTime,uSnow;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.;a*=.5;}return s;}
void main(){vec3 v=normalize(d);vec3 c=skyCol(v);
float s=max(dot(v,uSunD),0.);c+=uSunC*smoothstep(.9994,.9998,s)*3.*(1.-uSnow);
if(v.y>.01){vec2 p=v.xz/(v.y+.12)*1.5+uTime*.004;float q=smoothstep(.50-.25*uSnow,.80,fb(p));float l=fb(p+uSunD.xz*.25);
vec3 cc=mix(uHor*1.02+uSunC*.13,uHor*.55,l*.8);c=mix(c,cc,q*smoothstep(.01,.18,v.y)*(.85-.5*uNight));
vec2 st=floor(v.xz/(v.y+.3)*260.);c+=uNight*step(.9975,h(st))*(1.-q)*.55;}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
sky.renderOrder = -100; sky.frustumCulled = false;
window.GFX = { GU, mat, mats, tex, TX, FAC, Mesher, drop, sky, FONT, C, V, rand: R, setAniso: a => aniso = a };
})();
