// 게임: 운전 물리, 신호(ATC), 시각표, 승하차, 시점, 화면 표시
(() => {
const T3 = THREE, { GU, sky, C, V, FONT, tex } = GFX, $ = i => document.getElementById(i), KM = 3.6;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const canvas = $('view'), R = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R.outputColorSpace = T3.SRGBColorSpace; R.toneMapping = T3.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFShadowMap;
const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(62, 1, .06, 12000); scene.add(sky);
const sun = new T3.DirectionalLight(0xffffff, 1); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 420 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun, sun.target);
const TIMES = {
  morning: { n: '아침', clk: 7 * 3600 + 40 * 60, d: [.86, .34, .38], sun: [2.5, 2.0, 1.45], sky: [.62, .72, .92], gr: [.36, .34, .30], top: '#4b86c8', hor: '#e6d9c8', night: 0, ex: .8 },
  noon: { n: '낮', clk: 13 * 3600 + 10 * 60, d: [.42, .78, .46], sun: [2.35, 2.2, 1.95], sky: [.70, .82, 1.02], gr: [.40, .39, .36], top: '#2f72bd', hor: '#c9dcea', night: 0, ex: .72 },
  dusk: { n: '해질녘', clk: 18 * 3600 + 20 * 60, d: [-.90, .16, .30], sun: [2.7, 1.35, .62], sky: [.50, .47, .62], gr: [.27, .22, .21], top: '#34507f', hor: '#eda678', night: .55, ex: .98 },
  night: { n: '밤', clk: 22 * 3600 + 15 * 60, d: [-.4, .6, -.5], sun: [.10, .13, .20], sky: [.10, .13, .21], gr: [.09, .075, .06], top: '#050a18', hor: '#1c2438', night: 1, ex: 1.25 }
};
const Q = { low: [.7, 0], mid: [1, 1024], high: [1.75, 2048] };
const VIEWS = [['cab', '운전실'], ['cabin', '객실'], ['chase', '열차 추적'], ['side', '선로변'], ['platform', '승강장']];
let opt = { line: '2', from: 35, n: 4, dir: 1, time: 'dusk', snow: 0, q: 'mid', exp: 0 }; // exp: 0 = 모든 역 정차, 1부터 L.exp의 급행
try { Object.assign(opt, JSON.parse(localStorage.getItem('seoulmetro') || '{}')); } catch { }
if (!METRO.lines[opt.line] || !METRO.lines[opt.line].st[opt.from]) Object.assign(opt, { line: '2', from: 35, n: 4, dir: 1 }); if (!METRO.lines[opt.line].exp[opt.exp - 1]) opt.exp = 0;
const pplU = GFX.mat({ lit: .95 }), pplO = GFX.mat({ out: 1 });
let G = null, view = 'cab', yaw = 0, pitch = 0, zoom = 1, paused = true, menu = true, speed = 1, last = 0, uiT = 0, expo = 1;
const fmt = t => { t = Math.max(0, Math.round(t)); return `${String(Math.floor(t / 3600) % 24).padStart(2, '0')}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }, ms = t => `${t < 0 ? '−' : ''}${Math.floor(Math.abs(t) / 60)}:${String(Math.floor(Math.abs(t)) % 60).padStart(2, '0')}`;
const stName = q => q.name.endsWith('역') ? q.name : q.name + '역';

function setTime() {
  const t = TIMES[opt.time]; GU.uSunD.value.set(...t.d).normalize(); GU.uSunC.value.setRGB(...t.sun); GU.uSky.value.setRGB(...t.sky); GU.uGr.value.setRGB(...t.gr); GU.uTop.value.set(t.top); GU.uHor.value.set(t.hor); GU.uNight.value = t.night; GU.uSnow.value = opt.snow ? 1 : 0; GU.uFog.value = opt.snow ? 1 / 1500 : opt.time === 'morning' ? 1 / 4600 : 1 / 6500;
  if (opt.snow) { GU.uSunC.value.multiplyScalar(.28); GU.uTop.value.lerp(C(opt.time === 'night' ? '#1a2233' : '#aeb9c4'), .85); GU.uHor.value.lerp(C(opt.time === 'night' ? '#232b3b' : '#c9d1d8'), .8); GU.uSky.value.multiplyScalar(1.15); }
}
function setQ() { const [p, s] = Q[opt.q]; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * p > 2 ? 2 : opt.q === 'high' ? Math.min(window.devicePixelRatio, 2) : Math.min(window.devicePixelRatio, 1.25) * p); sun.castShadow = !!s; if (s && sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } size(); }
function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', size);
// 눈
const snow = (() => { const n = 5000, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * 60; const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3)); const o = new T3.Points(g, new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uO: { value: V(0, 0, 0) }, uB: { value: 1 } }, vertexShader: 'uniform float uT;uniform vec3 uO;void main(){vec3 p=position;p.y-=uT*2.2;p.x+=sin(uT*.7+position.z)*.8;p=mod(p-uO,60.)-30.;vec4 m=viewMatrix*vec4(p+cameraPosition,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(70./-m.z,1.,7.);}', fragmentShader: 'uniform float uB;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(uB),smoothstep(.5,.1,d)*.8);}' })); o.frustumCulled = false; o.visible = false; scene.add(o); return o; })();

class Game {
  constructor(o, demo) {
    const t = this.t = new Track(o.line, o.from, o.n, o.dir), ex = t.exp = t.L.exp[(o.exp || 0) - 1], halt = q => !ex || ex[2].includes(q.idx); this.demo = demo; this.w = new World(t, scene); this.train = new Train(t, true); scene.add(this.train.root);
    this.ops = [new Train(t, false), new Train(t, false)]; this.ops.forEach((e, i) => { e.fs = 1500 + i * 1700; e.v = 15; e.wait = 0; scene.add(e.root); });
    this.half = t.cars * 10; this.len = t.cars * 20; this.run = t.stations.filter(q => q.k >= 0 && q.k <= o.n && halt(q)); this.halts = t.stations.filter(q => q.k >= 0 && (halt(q) || q.k > o.n)); this.pass = t.stations.filter(q => q.k > 0 && q.k < o.n && !halt(q)); this.i = 0; this.s = this.run[0].s + this.half; this.v = 0; this.a = 0; this.notch = -4; this.gear = 1; this.auto = demo; this.phase = 'dwell'; this.door = demo ? 0 : 1; this.doorCmd = demo ? 0 : 1; this.dwell = 0; this.clock = this.clk0 = TIMES[o.time].clk; this.score = 0; this.log = []; this.over = 0; this.pen = 0; this.jerk = 0; this.load = .45 + .5 * Math.random(); this.lead = { s: 1e9 }; this.held = 0; this.time = 0;
    this.profile(); this.table(); const L = this.run[1]; this.lead = { s: L.s + this.half, v: 0, i: 1, wait: 6 }; this.train.load(this.load); this.nextWarn = 0; this.ann = {}; this.sig = 0; if (demo) { this.s = this.run[0].s + this.half + 160; this.i = 1; this.phase = 'run'; this.v = 14; }
    this.train.doors(this.side(), this.door);
  }
  side() { return this.run[this.i].island ? 0 : 1; }
  profile() { const t = this.t, n = Math.ceil(t.len / 10); this.P = new Float32Array(n + 1); for (let i = n; i >= 0; i--) { const v = t.lim(i * 10) / KM; this.P[i] = i === n ? v : Math.min(v, Math.sqrt(this.P[i + 1] ** 2 + 2 * .6 * 10)); } }
  vmax(s) { const x = clamp(s / 10, 0, this.P.length - 1.01), i = Math.floor(x); return Math.min(this.P[i], this.P[i + 1]); }
  autoV(s, stop) { const d = stop - s; return Math.min(this.vmax(s) - .9, d > 0 ? Math.sqrt(2 * .68 * d) : 0); }
  table() { let c = this.clk0 + 28; this.run.forEach((q, i) => { if (!i) { q.arr = this.clk0; q.dep = c; return; } let s = this.run[i - 1].s + this.half, e = q.s + this.half, v = 0, t = 0; while (s < e - .3 && t < 900) { const w = this.autoV(s, e); v = v < w ? Math.min(w, v + .75 * (v > 10 ? 10 / v : 1) * .25) : w; v = Math.max(v, .25); s += v * .25; t += .25; } c += t + 7; q.arr = c; c += 30; q.dep = c; }); }
  get target() { return this.run[this.i].s + this.half; }
  get dist() { return this.target - this.s; }
  toast(m, k) { if (!this.demo) toast(m, k); }
  key(n) { // 노치 한 단
    if (this.auto || this.phase === 'end') return; this.notch = clamp(this.notch + n, -8, 4); if (this.notch > 0 && this.doorCmd) { this.notch = 0; this.toast('출입문이 열려 있어 출발할 수 없습니다'); } SND.click(); if (this.notch === 0) SND.hiss(.35, .10);
  }
  toggleDoor() {
    if (this.phase === 'end') return; if (this.doorCmd) {
      if (this.i === this.run.length - 1) return; const m = 12 - this.dwell; if (m > 0 && !this.auto) { const n = Math.ceil(m * 3); this.score -= n; this.pen += n; this.toast(`승하차가 끝나기 전에 닫았습니다 −${n}점`, 'bad'); } SND.depart(); this.say('출입문 닫겠습니다.'); this.doorCmd = 0; return;
    }
    if (Math.abs(this.v) > .02) return this.toast('정차 후에 열 수 있습니다'); const d = this.dist; if (this.phase !== 'run') return void (this.doorCmd = 1);
    if (Math.abs(d) > .45) return this.toast(d > 0 ? `정지위치까지 ${d.toFixed(1)} m 남았습니다. 조금 더 가세요` : `${(-d).toFixed(1)} m 지나쳤습니다. R 키로 후진하세요`, 'bad'); this.arrived(d);
  }
  arrived(d) {
    const q = this.run[this.i], e = Math.abs(d) * 100, late = this.clock - q.arr; const p = e <= 5 ? 100 : e <= 15 ? 85 : e <= 30 ? 65 : 40, tp = this.auto ? 0 : Math.round(clamp(40 - Math.max(0, Math.abs(late) - 8) * 1.2, 0, 40)), c = Math.max(0, 30 - Math.round(this.jerk * 10)); const sum = this.auto ? 0 : p + tp + c; this.score += sum; this.log.push({ n: q.name, e: d * 100, late, sum, auto: this.auto, pen: this.pen }); this.pen = 0; this.jerk = 0; this.phase = 'dwell'; this.dwell = 0; this.doorCmd = 1; this.notch = -4; this.gear = 1; SND.arrive(); SND.hiss(.7);
    if (!this.auto) { toast(`${e <= 5 ? '완벽한 정차' : e <= 15 ? '정확한 정차' : e <= 30 ? '좋은 정차' : '허용 범위 정차'} · ${e.toFixed(0)} cm · +${sum}점`, 'good'); if (e <= 15) SND.good(); }
    this.oldLoad = this.load; const mid = q.tr.length > 1 ? 1.05 : .7; this.load = clamp(this.load * .55 + mid * (.3 + Math.random() * .5), .12, 1.4); if (this.i === this.run.length - 1) { this.load = 0; this.endT = 7; }
  }
  say(m) { if (!this.demo) SND.say(m, s => { $('cap').textContent = s; $('cap').classList.add('on'); clearTimeout(this.ct); this.ct = setTimeout(() => $('cap').classList.remove('on'), 2200 + s.length * 110); }); }
  atc() { // 선행 열차와의 간격으로 정해지는 신호 속도
    const d = this.lead.s - this.len - 60 - this.s, v = d <= 0 ? 0 : Math.sqrt(2 * .62 * d) * KM; const g = v >= 80 ? 80 : v >= 70 ? 70 : v >= 60 ? 60 : v >= 45 ? 45 : v >= 25 ? 25 : 0; return g;
  }
  step(dt) {
    this.clock += dt; this.time += dt; const t = this.t; this.leadStep(dt); this.opStep(dt);
    const dg = this.doorCmd - this.door; if (dg) { const pv = this.door; this.door = clamp(this.door + Math.sign(dg) * dt / 1.9, 0, 1); if (this.phase === 'dwell' && pv > 0 && this.door === 0) this.closed(); }
    this.sig = this.atc(); const lim = this.lim = Math.min(t.lim(this.s), this.sig);
    if (this.phase === 'dwell') { this.dwell += dt; if (this.auto && !this.demo) { if (this.doorCmd && this.dwell > 14 && this.clock > this.run[this.i].dep - 4 && this.i < this.run.length - 1) this.toggleDoor(); } if (this.endT) { this.endT -= dt; if (this.endT <= 0) { this.endT = 0; this.phase = 'end'; if (this.demo) boot(true); else results(this); } } this.v = 0; this.a = 0; return; }
    if (this.phase === 'end') return;
    let ac; const d = this.dist, k = Math.abs(this.v) * KM;
    if (this.auto) {
      const vs = Math.sqrt(2 * .62 * Math.max(0, this.lead.s - this.len - 90 - this.s)), stop = this.target + (this.off || 0), dd = stop - this.s, w = Math.min(this.autoV(this.s, stop), vs);
      if (dd < .04 && this.v < .6 || dd < -1) { this.v = 0; this.a = 0; this.notch = -4; if (this.demo) { this.i++; if (this.i >= this.run.length) { this.i = this.run.length - 1; boot(true); } return; } if (Math.abs(this.dist) <= .45) { if ((this.hold = (this.hold || 0) + dt) > .8) { this.hold = 0; this.arrived(this.dist); } } else if (this.dist < 0) this.v = -.4, this.s -= .4 * dt; else this.s += .3 * dt; return; }
      const bd = this.v * this.v / 2 / .68; if (dd < bd + 1.5) ac = -this.v * this.v / 2 / Math.max(.02, dd); else ac = clamp((w - this.v) * .9, -1, .85 * (this.v > 10 ? 10 / this.v : 1)); this.a += clamp(ac - this.a, -1.6 * dt, 1.1 * dt); if (dd < 8) this.a = ac; this.notch = ac > .08 ? clamp(Math.ceil(ac / .22), 1, 4) : ac < -.08 ? -clamp(Math.ceil(-ac / .14), 1, 7) : 0; this.v = Math.max(this.v < .3 && dd > .04 && vs > .5 ? .22 : 0, this.v + this.a * dt); this.s += this.v * dt;
    } else {
      let n = this.notch; if (this.sig === 0 && this.gear > 0) n = Math.min(n, -5); if (this.over > 1.6) n = Math.min(n, -5); if (this.held > 0) { this.held -= dt; n = Math.min(n, -5); }
      const res = .012 + .00028 * this.v * this.v, gr = 9.81 * t.grade(this.s - this.half); ac = n > 0 ? .9 * n / 4 * (k > 36 ? 36 / k : 1) : n < 0 ? 0 : 0; const br = n < 0 ? (n === -8 ? 1.3 : -n * .14) : 0; if (this.gear < 0 && k > 5) ac = 0;
      const cmd = n > 0 ? ac : -br; this.am = (this.am || 0) + clamp(cmd - (this.am || 0), -(n === -8 ? 3 : 1.15) * dt, 1.3 * dt); const drive = Math.max(0, this.am), brake = Math.max(0, -this.am), sg = Math.sign(this.v) || 0; let v = this.v + (drive * this.gear - gr) * dt; const f = (brake + res) * dt; if (Math.abs(v) <= f && n <= 0) v = 0; else v -= Math.sign(v) * Math.min(f, Math.abs(v)); if (!sg && n <= 0) v = 0; if (sg && Math.sign(v) === -sg) v = 0; if (this.gear > 0 && v < 0) v = 0; if (this.gear < 0 && v > 0) v = 0; this.a = (v - this.v) / dt; this.v = v; this.s += v * dt; if (Math.abs(this.a) > 1.08) this.jerk += dt * .8;
      if (k > lim + 2.5 && this.v > 0) { this.over += dt; if (this.over > 1.6 && !this.pened) { this.pened = 1; this.score -= 20; this.pen += 20; SND.warn(); this.toast(lim === 0 ? '정지 신호입니다. ATC가 제동합니다 −20점' : `제한속도 ${lim} 초과. ATC가 제동합니다 −20점`, 'bad'); } else if (this.over > .3 && this.time > this.nextWarn) { this.nextWarn = this.time + 1.2; SND.warn(); } } else if (k <= lim) { this.over = 0; this.pened = 0; }
      if (d < -120) { this.score -= 100; this.log.push({ n: this.run[this.i].name, miss: 1, sum: -100, late: 0, e: 0 }); this.toast(`${stName(this.run[this.i])}을 지나쳤습니다 −100점`, 'bad'); if (this.i < this.run.length - 1) { this.i++; this.ann = {}; } else { this.phase = 'end'; results(this); } }
    }
    const q = this.run[this.i], D = this.dist; if (this.pass.length && this.s > this.pass[0].s - 160) this.toast(`${stName(this.pass.shift())} 통과`); if (this.v > 0) { const gap = q.s - (this.run[this.i - 1]?.s || 0); if (!this.ann.n && gap > 950 && D < gap - 180) { this.ann.n = 1; this.say(`${this.t.exp && this.i === 1 ? `이 열차는 ${stName(this.run[this.run.length - 1])}까지 가는 ${this.t.exp[0].replace('가상 ', '')}열차입니다. ` : ''}다음 역은 ${stName(q)}입니다.`); } if (!this.ann.a && D < 430) { this.ann.a = 1; SND.ding(); setTimeout(() => { if (G === this) this.say(this.annText(q)); }, 900); this.off = (Math.random() - .5) * .14; } }
  }
  annText(q) { const tr = [...q.tr].map(k => TRANSFER[k][0]).map(n => /^\d$/.test(n) ? n + '호선' : /(철도|전철|선|라인)$/.test(n) ? n : n + '선'); return `이번 역은 ${stName(q)}입니다. 내리실 문은 ${q.island ? '왼쪽' : '오른쪽'}입니다.${tr.length ? ` ${tr.join(', ')}으로 갈아타실 분은 이번 역에서 내리시기 바랍니다.` : ''}${this.i === this.run.length - 1 ? ' 이번 역에서 운행을 마칩니다.' : ''}`; }
  closed() { this.phase = 'run'; this.i++; this.ann = {}; this.am = 0; this.off = 0; SND.hiss(.6); this.toast(this.auto ? '자동 운전으로 출발합니다' : '출발하세요 · ↑ 키로 역행'); if (this.clock < this.run[this.i - 1].dep - 12 && !this.auto) this.toast('시각표보다 이른 출발입니다'); }
  leadStep(dt) { const L = this.lead, q = this.halts[L.i]; if (!q) { L.s += 15 * dt; return; } if (L.wait > 0) { L.wait -= dt; if (L.wait <= 0) L.i++; return; } const e = q.s + this.half, w = this.autoV(L.s, e); L.v = L.v < w ? Math.min(w, L.v + .7 * (L.v > 10 ? 10 / L.v : 1) * dt) : w; L.s += Math.max(.25, L.v) * dt; if (e - L.s < .3) { L.s = e; L.v = 0; L.wait = 26 + Math.random() * 8 + (Math.random() < .12 ? 30 : 0); } }
  opStep(dt) { for (const o of this.ops) { if (o.wait > 0) { o.wait -= dt; } else { const q = this.t.stations.filter(q => q.s - this.half < o.fs - .2).pop(), d = q ? o.fs - (q.s - this.half) : 1e9, w = Math.min(16.5, Math.sqrt(2 * .65 * d)); o.v = o.v < w ? Math.min(w, o.v + .7 * dt) : w; o.fs -= Math.max(.25, o.v) * dt; if (d < .4) { o.wait = 25; o.fs -= .5; o.v = 0; } } if (o.fs + this.len < this.s - 500) { o.fs = this.s + 1500 + Math.random() * 900; o.v = 15; o.wait = 0; } } }
  // ── 그리기 준비 ──
  env(s) { const t = this.t, st = t.stations.some(q => Math.abs(q.s - s) < 108); return t.kind(s) === 'tun' ? [0, st ? .95 : .30] : [1, 1]; }
  draw(dt, budget) {
    const t = this.t; this.w.update(this.s, cam, dt, budget); this.train.place(this.s); for (const o of this.ops) { const vis = o.fs > 5 && o.fs + this.len < t.len - 5 && Math.abs(o.fs - this.s) < (this.w.vis ? 1500 : 640); o.root.visible = vis; if (vis) { o.place(o.fs, s => -t.sp(s), -1); const [a, b] = this.env(o.fs + 40); o.light(a, b); } }
    const [a, b] = this.env(this.s - (view === 'cab' ? 0 : 60)), k = Math.min(1, dt * 3.5); this.lo = this.lo === undefined ? a : this.lo + (a - this.lo) * k; this.ll = this.ll === undefined ? b : this.ll + (b - this.ll) * k; this.train.light(this.lo, this.ll);
    const f = t.at(this.s), night = GU.uNight.value; GU.uHP.value.set(f.x + f.fx * 1.5, f.y + 1.6, f.z + f.fz * 1.5); GU.uHD.value.set(f.fx, -.035, f.fz).normalize(); GU.uHI.value = this.lo > .5 ? night * .9 : this.ll > .7 ? .12 : 1.35;
    this.train.doors(this.side2 ?? this.side(), this.door); const at = this.phase === 'dwell' || this.phase === 'end' ? this.run[this.i] : this.door > 0 ? this.run[this.i - 1] : null;
    for (const [q, o] of this.w.st) { if (!o.ppl) this.crowd(o); if (q === at) { this.w.setDoors(o, this.door); this.walk(o, dt); } else if (o.open) this.w.setDoors(o, 0); }
    if (at) { const p = clamp((this.dwell - 3) / 8, 0, 1); this.train.load(this.oldLoad === undefined ? this.load : this.oldLoad + (this.load - this.oldLoad) * p); }
  }
  crowd(o) {
    const q = o.q, D = o.doors.D, W = 80, A = 50, n = W + A + 60, m = o.ppl = new T3.InstancedMesh(PEOPLE.stand, o.tun ? pplU : pplO, n), c = this.t.at(q.s); m.frustumCulled = false; m.castShadow = !o.tun; o.pl = []; const h = (i, j) => hash3(q.idx * 131 + i, j, 9), sg = q.island ? -1 : 1; for (let i = 0; i < n; i++) { const opp = i >= W + A, di = Math.floor(h(i, 1) * D.length); o.pl.push({ s: D[di] + (h(i, 2) < .5 ? -1 : 1) * (.7 + h(i, 3) * .5), ds: D[di] + (h(i, 8) - .5) * .5, x: (opp ? 0 : sg) * (2.9 + Math.floor(h(i, 4) * 3) * .65), opp, al: i >= W && !opp, t: 1.5 + h(i, 5) * 6, h: .92 + h(i, 6) * .14, ox: 2.9 + h(i, 4) * 2, r: h(i, 9) }); m.setColorAt(i, coat(h(i, 7))); }
    o.c = c; o.sg = sg; o.g.add(m); this.walk(o, 0, true);
  }
  walk(o, dt, init) {
    if (!init && this.dwell > 14 && o.done) return; const mm = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(), t = this.t, T = init ? 0 : this.dwell, gone = init && this.run[0] === o.q && false; o.done = T > 14;
    o.pl.forEach((p, i) => { let s = p.s, x = p.x, sc = p.h, turn = 0; const f0 = t.at(s); if (p.opp) { x = -t.sp(s) - o.sg * -1 * 0; x = o.sg > 0 ? -t.sp(s) - p.ox : -t.sp(s) + p.ox; turn = o.sg > 0 ? Math.PI / 2 : -Math.PI / 2; turn = o.sg > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else if (p.al) { const u = clamp((T - p.t * .55 - 1.6) / 9, 0, 1); if (u <= 0 || u >= 1) sc = 0; const a = Math.min(1, u * 4), b = Math.max(0, u - .25) / .75; s = p.ds + b * (p.r < .5 ? -9 : 9); x = o.sg * (.9 + a * 3 + p.r); turn = b > 0 ? (p.r < .5 ? Math.PI : 0) : o.sg > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else { const u = clamp((T - p.t - 3) / 2.6, 0, 1); s = p.s + (p.ds - p.s) * Math.min(1, u * 2); x = p.x + (o.sg * .5 - p.x) * u; if (u >= 1) sc = 0; turn = o.sg > 0 ? Math.PI / 2 : -Math.PI / 2; }
      const f = p.s === s ? f0 : t.at(s), hd = Math.atan2(-f.fx, -f.fz); e.set(0, hd + turn, 0); mm.compose(V(f.x + f.rx * x - o.c.x, f.y + 1.1, f.z + f.rz * x - o.c.z), q.setFromEuler(e), V(sc, sc, sc)); o.ppl.setMatrixAt(i, mm); }); o.ppl.instanceMatrix.needsUpdate = true;
  }
  camera(dt) {
    const t = this.t, tr = this.train, s = this.s, sp = this.v * KM / 80, tun = t.kind(s) === 'tun', w = performance.now() / 1000, sh = (view === 'cab' || view === 'cabin') && !RM ? sp * .006 : 0, c0 = tr.cars[0], cab = view === 'cab'; tr.cabG.visible = cab; c0.ends[0].visible = !cab; for (const m of c0.g.children) if (m.isMesh && (m.material === tr.M.in || m.material === tr.M.lamp || m.material === tr.M.floor || m.material === tr.M.led || m.material === tr.M.ad)) m.visible = !cab; c0.sit.visible = c0.std.visible = !cab;
    let fov = 62; const eul = new T3.Euler(0, 0, 0, 'YXZ'); const inCar = (g, x, y, z, yw, pt) => { g.updateMatrixWorld(true); cam.position.set(x + Math.sin(w * 9) * sh, y + Math.sin(w * 13.7) * sh, z).applyMatrix4(g.matrixWorld); eul.set(pt, yw, 0); cam.quaternion.copy(g.quaternion).multiply(new T3.Quaternion().setFromEuler(eul)); };
    if (cab) inCar(c0.g, -.1, 2.74, -8.3, yaw, pitch - .10), fov = innerWidth < innerHeight ? 78 : 66;
    else if (view === 'cabin') { const g = tr.cars[Math.min(4, tr.n - 1)].g; inCar(g, .15, 2.62, .4, yaw + .62, pitch - .08); fov = 72; }
    else if (view === 'chase' && !tun) { const f = t.at(s - 12), h = Math.atan2(f.fx, -f.fz) + yaw + 2.55, d = 30 * zoom, p = clamp(.24 + pitch, .03, 1.4); cam.position.set(f.x + Math.sin(h) * Math.cos(p) * d, f.y + 2 + Math.sin(p) * d, f.z - Math.cos(h) * Math.cos(p) * d); cam.lookAt(f.x, f.y + 2.2, f.z); fov = 50; }
    else if (view === 'chase') { const P = t.pt(s + 13 * zoom + 1, .55, 2.75), L = t.pt(s - 4, 0, 2); cam.position.set(...P); cam.lookAt(...L); fov = 58; }
    else if (view === 'side') { if (this.sa === undefined || s - this.sa > this.len + 30 || this.sa - s > 260) this.sa = s + 110; const T = t.kind(this.sa) === 'tun', a = T ? -t.sp(this.sa) - .6 : t.kind(this.sa) === 'emb' ? 9.5 : 15; const P = t.pt(this.sa, a, T ? 2.5 : 4 + 9 * pitch), L = t.pt(clamp(this.sa - 6, s - this.len, s - 2), 0, 2); cam.position.set(...P); cam.lookAt(...L); fov = 52; }
    else { let q = this.run[this.i]; if (this.phase === 'run' && this.i && s - this.len < this.run[this.i - 1].s + this.half + 30) q = this.run[this.i - 1]; const sg = q.island ? -1 : 1, P = t.pt(q.s + 34, sg * 5.3, 2.85), L = t.pt(clamp(s - 4, q.s - 60, q.s + 30), 0, 2.2); cam.position.set(...P); cam.lookAt(...L); cam.rotateY(yaw * .6); fov = 60; }
    if (Math.abs(cam.fov - fov) > .1) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (view !== 'cab' && view !== 'cabin') { const near = tun ? .1 : .3; if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); } } else if (cam.near !== .06) { cam.near = .06; cam.updateProjectionMatrix(); }
  }
  dispose() { this.w.st.forEach(o => { }); this.w.dispose(); this.train.root.parent?.remove(this.train.root); this.train.dispose(); this.ops.forEach(o => { scene.remove(o.root); o.dispose(); }); }
}
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
// ── 화면 표시 ──
let tt = []; function toast(m, k = '') { const e = document.createElement('p'); e.className = k; e.textContent = m; $('toast').append(e); tt.push(e); while (tt.length > 2) tt.shift().remove(); setTimeout(() => { e.remove(); tt = tt.filter(x => x !== e); }, 4200); }
function hud() {
  const g = G, t = g.t, k = Math.abs(g.v) * KM, q = g.run[g.i], pv = g.run[g.i - 1], nx = g.run[g.i + 1], D = g.dist, lim = g.lim ?? 80, late = g.phase === 'dwell' ? g.clock - q.dep : g.clock - q.arr; const dw = g.phase === 'dwell';
  $('now').textContent = q.name; $('nowen').textContent = q.en; $('prev').textContent = pv ? pv.name : ''; $('next').textContent = nx ? nx.name : '종착'; $('state').textContent = (g.t.exp ? g.t.exp[0].replace('가상 ', '') + ' · ' : '') + (dw ? '정차 중' : D < 430 ? '이번 역' : '다음 역'); $('tr').innerHTML = [...q.tr].map(e => `<i style="background:${TRANSFER[e][1]}">${esc(TRANSFER[e][0])}</i>`).join('');
  const tot = g.run[g.run.length - 1].s - g.run[0].s; $('bar').style.width = clamp((g.s - g.half - g.run[0].s) / tot * 100, 0, 100) + '%';
  $('clock').textContent = fmt(g.clock); $('late').textContent = dw ? (late < 0 ? `출발까지 ${ms(-late)}` : `출발 지연 ${ms(late)}`) : late < 0 ? `도착 예정까지 ${ms(-late)}` : `${ms(late)} 늦음`; $('late').className = late > 10 ? 'bad' : ''; $('score').textContent = g.score;
  $('v').textContent = Math.round(k); $('lim').textContent = lim; $('lim').className = k > lim ? 'bad' : ''; let na = null; for (let d = 20; d < 500; d += 20) { const l = t.lim(g.s + d); if (l < t.lim(g.s)) { na = [l, d]; break; } } $('ahead').textContent = na ? `${na[1]} m 앞 ${na[0]}` : g.sig < 70 ? '앞 열차 접근' : '';
  const n = g.notch; $('nt').textContent = (g.gear < 0 ? '후진 · ' : '') + (n > 0 ? `역행 ${n}` : n === 0 ? '타행' : n === -8 ? '비상제동' : `제동 ${-n}`); [...$('steps').children].forEach((e, i) => { const l = 4 - i; e.className = (l > 0 ? 'p' : l === 0 ? 'z' : l === -8 ? 'e' : 'b') + (n > 0 && l > 0 && l <= n || n < 0 && l < 0 && l >= n || n === l ? ' on' : ''); });
  const ad = Math.abs(D); $('dist').textContent = dw ? '0' : ad >= 1000 ? (D / 1000).toFixed(2) : ad >= 10 ? Math.round(D) : ad >= 1 ? D.toFixed(1) : Math.round(D * 100); $('unit').textContent = dw ? 'cm' : ad >= 1000 ? 'km' : ad >= 1 ? 'm' : 'cm'; $('gauge').hidden = dw || ad > 60; if (!$('gauge').hidden) { $('mark').style.left = clamp(85 - D / 60 * 85, 0, 100) + '%'; $('gauge').className = ad <= .45 ? 'ok' : ''; }
  const S = $('sig'); S.textContent = dw && g.doorCmd ? '승하차 중' : g.sig === 0 ? '정지 신호' : g.sig < 60 ? `주의 ${g.sig}` : '진행 신호'; S.className = g.sig === 0 ? 'r' : g.sig < 60 ? 'y' : 'g';
  $('hint').textContent = g.phase === 'end' ? '' : g.auto ? '자동 운전 중 · A 키로 직접 운전' : dw ? (g.i === g.run.length - 1 ? '운행을 마쳤습니다' : g.dwell < 12 ? '승하차를 기다리세요' : 'D 키로 출입문 닫기') : g.v === 0 && ad <= .45 ? 'D 키로 출입문 열기' : g.v === 0 && D < -.45 ? 'R 키로 후진 전환 후 ↑' : g.v === 0 ? '↑ 키로 역행' : D < g.v * g.v / 1.2 + 40 ? '↓ 키로 제동해 정지위치에 맞추세요' : k < lim - 12 && n <= 0 && D > 300 ? '↑ 키로 역행' : '';
  $('bA').classList.toggle('on', g.auto); $('bT').textContent = `${speed}배속`; $('cv').textContent = VIEWS.find(e => e[0] === view)[1]; map();
  g.train.text(dw ? `${q.name}  ${q.en}` : D < 430 ? `이번 역은 ${stName(q)}  내리실 문 ${q.island ? '왼쪽' : '오른쪽'}` : `다음 역  ${q.name}  ${q.en}`);
  if (view === 'cab') g.train.screens({ v: k, lim, over: k > lim, nt: n > 0 ? 'P' + n : n === 0 ? 'N' : n === -8 ? 'EB' : 'B' + -n, nc: n > 0 ? '#4fd18a' : n === 0 ? '#fff' : n === -8 ? '#ff5a43' : '#ffb347', auto: g.auto, door: g.door > 0, clock: fmt(g.clock), rows: g.run.slice(g.i, g.i + 5).map((e, i) => [e.name, i === 0 && dw ? fmt(e.dep) + ' 발' : fmt(e.arr)]) }); g.train.lever.rotation.x = -n * .11;
}
function map() { // 주변 지도: 위쪽이 진행 방향이 아니라 북쪽
  const c = $('map'), g = c.getContext('2d'), W = c.width, H = c.height, t = G.t, f = t.at(G.s), k = W / 3600, X = x => W / 2 + (x - f.x) * k, Y = z => H / 2 + (z - f.z) * k; g.fillStyle = '#e9e7df'; g.fillRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round';
  for (const h of G.w.hills) { g.fillStyle = '#c3d3ab'; g.beginPath(); g.arc(X(h.x), Y(h.z), h.r * .8 * k, 0, 7); g.fill(); } for (const r of G.w.rivers) { g.strokeStyle = '#9cc7e0'; g.lineWidth = r.w * 2 * k; g.beginPath(); r.p.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); }
  for (const id in METRO.lines) { const L = lineGeometry(id); g.strokeStyle = L.color; g.globalAlpha = id === t.id ? 1 : .35; g.lineWidth = id === t.id ? 7 : 3; g.beginPath(); for (let i = 0; i < L.X.length; i += 3) { const x = X(L.X[i] - t.origin[0]), y = Y(L.Z[i] - t.origin[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.globalAlpha = 1;
  g.font = `600 21px ${FONT}`; g.textAlign = 'left'; for (const q of t.stations) { const p = t.at(q.s), x = X(p.x), y = Y(p.z); if (x < -50 || x > W + 50 || y < -20 || y > H + 20) continue; g.fillStyle = '#fff'; g.strokeStyle = t.L.color; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.stroke(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(q.name, x + 13, y + 7); g.fillStyle = '#1a2023'; g.fillText(q.name, x + 13, y + 7); }
  g.save(); g.translate(W / 2, H / 2); g.rotate(Math.atan2(f.fx, -f.fz)); g.fillStyle = '#14191c'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
}
function results(g) {
  const n = g.log.length, man = g.log.filter(e => !e.auto && !e.miss), max = man.length * 170, r = max ? g.score / max : 0, gr = !man.length ? '자동' : r > .88 ? 'S' : r > .74 ? 'A' : r > .58 ? 'B' : r > .4 ? 'C' : 'D'; $('rs').innerHTML = `<h2>운행 완료</h2><div class="tot"><b>${gr}</b><p><strong>${g.score}점</strong>${esc(g.run[0].name)} → ${esc(g.run[g.run.length - 1].name)} · 평균 오차 ${man.length ? (man.reduce((a, e) => a + Math.abs(e.e), 0) / man.length).toFixed(0) + ' cm' : '없음'}</p></div><table><thead><tr><th>역</th><th>정차 오차</th><th>시각</th><th>점수</th></tr></thead><tbody>${g.log.map(e => `<tr><td>${esc(e.n)}</td><td>${e.miss ? '통과' : Math.round(Math.abs(e.e)) + ' cm'}</td><td>${e.miss ? '' : Math.abs(e.late) < 10 ? '정시' : e.late > 0 ? ms(e.late) + ' 늦음' : ms(-e.late) + ' 빠름'}</td><td>${e.auto ? '자동' : e.sum - (e.pen || 0)}${e.pen ? `<br><span class="bad">감점 ${e.pen}</span>` : ''}</td></tr>`).join('')}</tbody></table><div class="row"><button class="go" id="again">다시 운행</button><button id="toMenu">노선 고르기</button></div>`; show('rs'); $('again').onclick = () => start(); $('toMenu').onclick = () => openMenu();
}
const show = id => { for (const e of ['menu', 'pause', 'rs']) $(e).hidden = e !== id; document.body.classList.toggle('playing', !id); };
// ── 메뉴 ──
const PRE = [['2', 35, 4, 1, '당산철교', '영등포구청 → 신촌'], ['2', 8, 7, 1, '성수·잠실 고가', '한양대 → 잠실'], ['3', 15, 6, 1, '동호대교', '동대입구 → 신사'], ['4', 19, 5, 1, '동작대교', '삼각지 → 사당'], ['7', 17, 5, 1, '청담대교', '어린이대공원 → 학동'], ['4', 0, 4, 1, '노원 고가', '불암산 → 쌍문'], ['1', 0, 1, 1, '한강철교', '용산 → 영등포'], ['5', 0, 1, 1, '한강 밑 터널', '여의도 → 공덕'], ['5m', 0, 1, 1, '마천 지선', '강동 → 마천'], ['1', 0, 1, 1, '경인 급행', '용산 → 동인천', 1]];
function fixPre() { const f = (l, n) => METRO.lines[l].st.findIndex(e => e[0] === n); const E = { '영등포구청 → 신촌': 0, '한양대 → 잠실': 0, '동대입구 → 신사': 0, '삼각지 → 사당': 0, '어린이대공원 → 학동': 0, '불암산 → 쌍문': 0 }; for (const p of PRE) { const [a, b] = p[5].split(' → '); p[1] = f(p[0], a); p[2] = f(p[0], b) - p[1]; if (p[1] < 0 || p[2] <= 0) throw Error('추천 구간 오류 ' + p[5]); } }
function maxN() { const L = METRO.lines[opt.line], N = L.st.length; return L.loop ? N : opt.dir > 0 ? N - 1 - opt.from : opt.from; }
function dests() { // 고를 수 있는 도착역까지의 역 수 (급행은 정차역만)
  const L = METRO.lines[opt.line], N = L.st.length, E = L.exp[opt.exp - 1], o = []; for (let i = 1; i <= maxN(); i++) if (!E || E[2].includes(((opt.from + opt.dir * i) % N + N) % N)) o.push(i); return o;
}
const near1 = (a, v) => a.reduce((p, q) => Math.abs(q - v) < Math.abs(p - v) ? q : p);
function menuUI() {
  const L = METRO.lines[opt.line], N = L.st.length, E = L.exp[opt.exp - 1], F = E ? E[2] : L.st.map((_, i) => i); if (!E) opt.exp = 0; opt.from = near1(F, opt.from); if (!dests().length) opt.from = opt.dir > 0 ? F[0] : F[F.length - 1]; const T = dests(); opt.n = near1(T, opt.n); document.documentElement.style.setProperty('--line', L.color);
  $('lines').innerHTML = Object.entries(METRO.lines).sort((a, b) => (a[1].no || a[0]) - (b[1].no || b[0])).map(([k, e]) => `<button data-l="${k}" style="--c:${e.color}" aria-pressed="${k === opt.line}"><b>${e.no || k}</b><span>${e.branch ? `<strong>${e.branch}</strong><br>` : ''}${(e.len / 1000).toFixed(1)} km<br>${e.st.length}개 역</span></button>`).join('');
  $('pre').innerHTML = PRE.map((p, i) => `<button data-p="${i}" style="--c:${METRO.lines[p[0]].color}" aria-pressed="${p[0] === opt.line && p[1] === opt.from && p[2] === opt.n && p[3] === opt.dir && (p[6] || 0) === opt.exp}"><b>${p[4]}</b><span>${p[5]}</span></button>`).join('');
  const dn = L.loop ? ['내선순환', '외선순환'] : [L.st[N - 1][0] + ' 방면', L.st[0][0] + ' 방면']; $('dir').innerHTML = `<option value="1">${dn[0]}</option><option value="-1">${dn[1]}</option>`; $('dir').value = opt.dir; $('from').innerHTML = F.map(i => `<option value="${i}">${L.st[i][0]}</option>`).join(''); $('exp').innerHTML = [['일반 (모든 역 정차)'], ...L.exp].map((e, i) => `<option value="${i}">${e[0]}</option>`).join(''); $('exp').value = opt.exp; $('expn').hidden = !E; $('expn').textContent = E ? (E[1] ? `실제 ${E[0]} 정차역입니다. 운행 구간: ${L.st[F[0]][0]}~${L.st[F[F.length - 1]][0]}` : '실제로는 없는 급행입니다. 주요 역만 서도록 꾸몄습니다.') : ''; $('from').value = opt.from;
  let h = ''; for (const i of T) { const j = ((opt.from + opt.dir * i) % N + N) % N; h += `<option value="${i}">${L.st[j][0]}${i === N ? ' (한 바퀴)' : ''} · ${T.indexOf(i) + 1}개 역</option>`; } $('to').innerHTML = h; $('to').value = opt.n; $('time').value = opt.time; $('snow').value = opt.snow; $('qual').value = opt.q;
  const a = L.st[opt.from][2], b = L.st[((opt.from + opt.dir * opt.n) % N + N) % N][2]; let d = opt.dir * (b - a); if (L.loop) d = opt.n === N ? L.len : ((d % L.len) + L.len) % L.len; $('sum').textContent = `${(d / 1000).toFixed(1)} km · 약 ${Math.max(1, Math.round((d / (E ? 15.5 : 11.5) + (T.indexOf(opt.n) + 1) * 34) / 60))}분 · ${L.cars}칸 열차`;
  try { localStorage.setItem('seoulmetro', JSON.stringify(opt)); } catch { }
}
function boot(demo) { G?.dispose(); tt = []; $('toast').textContent = ''; $('cap').classList.remove('on'); setTime(); setQ(); const o = demo ? { line: '2', from: METRO.lines[2].st.findIndex(e => e[0] === '영등포구청'), n: 3, dir: 1, time: opt.time, exp: 0 } : opt; G = new Game(o, demo); if (demo) { G.s = G.run[1].s + G.half + 520; G.i = 2; G.lead.s = 1e6; view = 'chase'; yaw = .15; pitch = -.05; zoom = 1.5; } G.w.update(G.s, cam, 0, 999); G.w.update(G.s, cam, 0, 999); G.w.update(G.s, cam, 0, 999); G.w.update(G.s, cam, 0, 999); document.documentElement.style.setProperty('--line', demo ? METRO.lines[opt.line].color : G.t.L.color); }
function openMenu() { SND.quiet(); menu = true; speed = 1; $('load').hidden = false; setTimeout(() => { boot(true); paused = false; menuUI(); show('menu'); $('load').hidden = true; }, 30); }
function start() { SND.init(); SND.quiet(); $('load').hidden = false; show('none'); setTimeout(() => { boot(false); menu = false; paused = false; speed = 1; view = 'cab'; yaw = pitch = 0; zoom = 1; show(null); $('load').hidden = true; toast(`${G.t.L.name} ${G.t.exp ? G.t.exp[0] + ' · ' : ''}${stName(G.run[0])}에서 출발합니다`); canvas.focus(); }, 40); }
function pause(v) { if (menu || G.phase === 'end') return; paused = v; if (v) { SND.quiet(); show('pause'); $('resume').focus(); } else show(null); }
const act = {
  up: () => G.key(1), down: () => G.key(-1), eb: () => { if (!G.auto) { G.notch = -8; SND.hiss(.9, .25); } }, door: () => G.auto ? toast('자동 운전이 출입문을 다룹니다') : G.toggleDoor(), horn: () => SND.horn(),
  auto: () => { G.auto = !G.auto; if (!G.auto) { G.am = G.a; G.notch = G.v > 0 ? 0 : -4; } else G.gear = 1; toast(G.auto ? '자동 운전을 켰습니다' : '직접 운전합니다'); }, view: () => { view = VIEWS[(VIEWS.findIndex(e => e[0] === view) + 1) % VIEWS.length][0]; yaw = pitch = 0; zoom = 1; G.sa = undefined; },
  speed: () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; }, rev: () => { if (Math.abs(G.v) > .02) return toast('정차 후에 전환할 수 있습니다'); if (G.auto || G.phase !== 'run') return; if (G.gear > 0 && G.dist > 0) return toast('정지위치를 지나쳤을 때만 후진할 수 있습니다'); G.gear *= -1; toast(G.gear < 0 ? '후진 · 시속 5 km까지' : '전진'); }, mute: () => { SND.mute(!SND.muted); $('bM').textContent = SND.muted ? '소리 켜기' : '소리 끄기'; }, pause: () => pause(!paused)
};
const KEY = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'eb', KeyD: 'door', KeyH: 'horn', KeyA: 'auto', KeyC: 'view', KeyT: 'speed', KeyR: 'rev', KeyM: 'mute', Escape: 'pause', KeyP: 'pause' };
addEventListener('keydown', e => { const k = KEY[e.code]; if (!k || menu || e.ctrlKey || e.metaKey || e.altKey || (paused && k !== 'pause')) return; if (G.phase === 'end') return; e.preventDefault(); if (e.repeat && k !== 'up' && k !== 'down') return; act[k](); });
document.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { if (!menu && G.phase !== 'end' && (!paused || b.dataset.a === 'pause' || b.dataset.a === 'mute')) act[b.dataset.a](); b.blur(); }));
let dr = null; canvas.addEventListener('pointerdown', e => { dr = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', e => { if (!dr || menu) return; yaw -= (e.clientX - dr[0]) * .004 * (view === 'chase' ? -1 : -1); pitch = clamp(pitch + (e.clientY - dr[1]) * .003, -.9, 1); dr = [e.clientX, e.clientY]; }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => dr = null); canvas.addEventListener('wheel', e => { if (!menu) zoom = clamp(zoom * (1 + e.deltaY * .001), .5, 5); }, { passive: true });
$('steps').innerHTML = '<i></i>'.repeat(13);
$('lines').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { opt.line = b.dataset.l; opt.from = 0; opt.n = 5; opt.exp = opt.exp ? 1 : 0; menuUI(); $('lines').querySelector(`[data-l="${opt.line}"]`).focus(); } }; $('pre').onclick = e => { const b = e.target.closest('[data-p]'); if (b) { const p = PRE[b.dataset.p]; Object.assign(opt, { line: p[0], from: p[1], n: p[2], dir: p[3], exp: p[6] || 0 }); menuUI(); $('pre').querySelector(`[data-p="${b.dataset.p}"]`).focus(); } };
$('dir').onchange = e => { opt.dir = +e.target.value; menuUI(); }; $('from').onchange = e => { opt.from = +e.target.value; if (!dests().length) opt.dir *= -1; menuUI(); }; $('exp').onchange = e => { opt.exp = +e.target.value; menuUI(); }; $('to').onchange = e => { opt.n = +e.target.value; menuUI(); }; $('time').onchange = e => { opt.time = e.target.value; menuUI(); setTime(); }; $('snow').onchange = e => { opt.snow = +e.target.value; menuUI(); setTime(); }; $('qual').onchange = e => { opt.q = e.target.value; menuUI(); setQ(); }; $('voice').onchange = e => SND.voice(e.target.value === '1');
$('go').onclick = start; $('resume').onclick = () => pause(false); $('restart').onclick = start; $('quit').onclick = openMenu; document.addEventListener('visibilitychange', () => { if (document.hidden && !menu && !paused) pause(true); });
const cdir = V(0, 0, 0);
function render(dt) {
  const g = G; g.draw(dt, 1); g.camera(dt); sky.position.copy(cam.position); const cs = view === 'side' && g.sa !== undefined ? g.sa : g.s, under = g.t.kind(cs) === 'tun', T = TIMES[menu ? opt.time : opt.time]; const e = under ? 1.12 : T.ex; expo += (e - expo) * Math.min(1, dt * 1.8); R.toneMappingExposure = expo; sky.visible = g.w.vis;
  g.train.cull(cam, view === 'cab'); const fw = cam.getWorldDirection(cdir); for (const [, o] of g.w.st) if (o.ppl) { const dx = o.c.x - cam.position.x, dz = o.c.z - cam.position.z, d = Math.hypot(dx, dz), k = d < 125 ? 'md' : 'lo'; o.ppl.visible = d < 420 && dx * fw.x + dz * fw.z > -115; if (o.lod !== k) { o.lod = k; o.ppl.geometry = PEOPLE[k].stand; } }
  R.shadowMap.autoUpdate = g.w.vis && !under; if (R.shadowMap.autoUpdate) { const f = g.t.at(view === 'cab' ? g.s + 35 : cs - 10); sun.target.position.set(f.x, f.y, f.z); sun.position.copy(sun.target.position).addScaledVector(GU.uSunD.value, 200); }
  snow.visible = !!opt.snow && !under && view !== 'cabin' && view !== 'cab'; if (snow.visible) { const u = snow.material.uniforms; u.uT.value += dt; u.uO.value.copy(cam.position).multiplyScalar(1); u.uB.value = opt.time === 'night' ? .5 : .95; } R.render(scene, cam);
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!G || !$('load').hidden && !menu) return; GU.uTime.value += dt;
  if (!paused) { const n = menu ? 1 : speed; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) G.step(dt / 2); if (!menu) { const t = G.t; SND.motor(G.v, G.a, t.kind(G.s) === 'tun', view === 'cab' || view === 'cabin', Math.abs(t.curv(G.s))); } }
  render(dt); if (!menu && !paused && (uiT += dt) > .08) { uiT = 0; hud(); }
}
fixPre(); GFX.setAniso(Math.min(8, R.capabilities.getMaxAnisotropy())); size();
window.SIM = { get G() { return G; }, set view(v) { view = v; yaw = pitch = 0; zoom = 1; }, look(a, b, z = 1) { yaw = a; pitch = b; zoom = z; }, opt, start, openMenu, render, hud, R, cam, ff(sec) { for (let i = 0; i < sec * 20; i++) G.step(.05); G.w.update(G.s, cam, 0, 999); G.w.update(G.s, cam, 0, 999); G.w.update(G.s, cam, 0, 999); }, set paused(v) { paused = v; } };
(document.fonts?.load ? Promise.race([Promise.all(['700 40px "IBM Plex Sans KR"', '500 20px "IBM Plex Sans KR"'].map(f => document.fonts.load(f, '서울 지하철'))), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).catch(() => { }).then(() => { openMenu(); requestAnimationFrame(frame); });
})();
