// 세계: 선로 구간(터널·개착·고가), 역, 도시, 한강, 산
(() => {
const { GU, mat, tex, TX, FAC, Mesher, drop, sky, FONT, C, V } = GFX;
const T3 = THREE, SNAMES = { 1: ['1', '#0052a4'], 2: ['2', '#00a84d'], 3: ['3', '#ef7c1c'], 4: ['4', '#00a4e3'], 5: ['5', '#996cac'], 6: ['6', '#cd7c2f'], 7: ['7', '#747f00'], 8: ['8', '#e6186c'], 9: ['9', '#bdb092'], K: ['경의중앙', '#77c4a3'], B: ['수인분당', '#e0a800'], D: ['신분당', '#d4003b'], A: ['공항철도', '#0090d2'], U: ['우이신설', '#b0ce18'], S: ['신림', '#6789ca'], C: ['경춘', '#0c8e72'], E: ['의정부경전철', '#fda600'], H: ['서해', '#8fc31f'], I: ['인천1호선', '#759cce'], J: ['인천2호선', '#ed8b00'], P: ['김포골드라인', '#a17800'] };
window.TRANSFER = SNAMES;
const M = { // u=지하(미리 구운 조명), o=지상(태양광)
  tun: mat({ map: TX.tun, lit: .62 }), bed: mat({ map: TX.bed, lit: .30 }), dark: mat({ map: TX.conc, lit: .22 }), steelu: mat({ lit: .35, gloss: .5 }), lamp: mat({ em: 1.6 }),
  conc: mat({ map: TX.conc, out: 1, tint: 0xd9d6d0 }), bedo: mat({ map: TX.bed, out: 1, tint: 0xbdb8b0 }), steel: mat({ out: 1, gloss: .35 }), lampo: mat({ out: 1, em: 1.2 }),
  tile: mat({ map: TX.tile, lit: .95, gloss: .22 }), wall: mat({ map: TX.wall, lit: .95, gloss: .10 }), ceil: mat({ map: TX.ceil, lit: .8 }), plain: mat({ lit: .92 }), tact: mat({ map: TX.tact, lit: 1 }), sbed: mat({ map: TX.bed, lit: .62 }), psd: mat({ lit: .9, gloss: .4 }),
  tileo: mat({ map: TX.tile, lit: .35, out: .8 }), plaino: mat({ out: 1 }), tacto: mat({ map: TX.tact, out: 1 }), roofin: mat({ map: TX.ceil, lit: .75, out: .35 }),
  glass: mat({ lit: .5, op: .16, gloss: 1, tint: 0xa8c4c8, side: T3.DoubleSide }), glasso: mat({ lit: .5, out: 1, op: .22, gloss: 1, tint: 0xa8c4c8, side: T3.DoubleSide }),
  gnd: mat({ map: TX.block, out: 1, side: T3.DoubleSide, order: -20 }), road: mat({ side: T3.DoubleSide, map: TX.road, out: 1, dw: false, po: 3, order: -17 }), park: mat({ side: T3.DoubleSide, map: TX.grass, out: 1, dw: false, po: 1, order: -19 }), water: mat({ side: T3.DoubleSide, out: 1, dw: false, po: 2, water: 1, gloss: 1, tint: 0x3c5a5e, order: -18 }),
  hill: mat({ map: TX.grass, out: 1 }), city: mat({ map: FAC.map, emap: FAC.em, out: 1, atlas: 1 }), tree: mat({ out: 1 }), car: mat({ out: 1, gloss: .35 })
};
M.far = mat({ map: TX.block, out: 1, dw: false, order: -30, side: T3.DoubleSide }); M.far.depthTest = false;
const signMat = (t, out, em = .55) => { const m = mat({ map: t, lit: .7, out: out ? .5 : 0, em }); return m; };
const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const XS = [-140, -100, -70, -45, -25, 25, 45, 70, 100, 130], hill = x => { const u = clamp((Math.abs(x) - 25) / 100, 0, 1); return 1 - u * u * (3 - 2 * u); };
const BR = 105; // 역 구조물 반길이

class World {
  constructor(track, scene) {
    this.t = track; this.root = new T3.Group(); scene.add(this.root); this.color = C(track.L.color);
    this.chunks = new Map(); this.st = new Map(); this.tiles = new Map(); this.city = new T3.Group(); this.root.add(this.city);
    this.openS = []; for (let s = 0; s < track.len; s += 50) this.openS.push(track.kind(s) !== 'tun');
    const [ox, oz] = track.origin;
    this.rivers = [['han', 480, 640], ['jungnang', 55, 120]].map(([k, w, g]) => ({ w, g, p: METRO.water[k].map(q => [q[0] - ox, -q[1] - oz]) }));
    this.ox = ox; this.oz = oz; this.statics(); this.roadCars();
  }
  riverD(x, z) { // 강 중심선까지 거리 - 강폭
    let best = 1e9; for (const r of this.rivers) for (let i = 0; i < r.p.length - 1; i++) { const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1], dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - u * dx, z - az - u * dz) - r.w; if (d < best) best = d; } return best;
  }
  statics() {
    const m = new Mesher(null), S = 14000, q = (k, y, w, p) => { for (let i = 0; i < p.length - 1; i++) { const n = j => { const a = p[Math.max(0, j - 1)], b = p[Math.min(p.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w]; }, A = p[i], B = p[i + 1], a = n(i), b = n(i + 1), u = v => v / 40; const P = [[A[0] + a[0], y, A[1] + a[1]], [A[0] - a[0], y, A[1] - a[1]], [B[0] - b[0], y, B[1] - b[1]], [B[0] + b[0], y, B[1] + b[1]]]; m.quad(k, ...P, P.flatMap(e => [u(e[0]), u(e[2])])); } };
    const c = v => v / 100, ax = -this.ox, az = -this.oz;
    m.quad('far', [-S, 0, S], [S, 0, S], [S, 0, -S], [-S, 0, -S], [c(-S), c(S), c(S), c(S), c(S), c(-S), c(-S), c(-S)]);
    // 완만하게 이어지도록 강 중심선을 부드럽게 만든다
    for (const r of this.rivers) { for (let k = 0; k < 2; k++) { const o = [r.p[0]]; for (let i = 0; i < r.p.length - 1; i++) { const [a, b] = [r.p[i], r.p[i + 1]]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(r.p[r.p.length - 1]); r.p = o; } r.p = r.p.filter(e => Math.hypot(...e) < 13000); if (r.p.length > 1) { q('park', 0, r.g, r.p); q('water', 0, r.w, r.p); } }
    // 산 (실제 위치)
    const LL = (la, lo) => [(lo - 127) * 111320 * Math.cos(37.54 * Math.PI / 180) + ax, -(la - 37.54) * 110990 + az];
    this.hills = [[37.5512, 126.9882, 243, 900], [37.6587, 126.978, 836, 3600], [37.6988, 127.0153, 739, 2300], [37.6995, 127.0815, 637, 2100], [37.6633, 127.0955, 508, 1500], [37.4452, 126.9640, 629, 3300], [37.5715, 127.1040, 295, 1300], [37.5850, 126.9580, 338, 900], [37.4270, 127.0560, 616, 3000], [37.5650, 127.0890, 348, 900], [37.4760, 127.0050, 293, 900], [37.5800, 126.9460, 296, 700]].map(([a, b, h, r]) => { const [x, z] = LL(a, b); return { x, z, h, r }; }).filter(h => Math.hypot(h.x, h.z) < 15000);
    for (const h of this.hills) { const N = 40, P = (i, j) => { const r = j / 14 * h.r, a = i / N * 6.2832, u = j / 14, f = Math.pow(Math.max(0, 1 - u * u), 1.6), n = 1 + .28 * Math.sin(a * 3 + h.x) * u + .2 * Math.sin(a * 7 + j * .8 + h.z) * u + .1 * Math.sin(a * 13 + j * 1.7); return [h.x + Math.cos(a) * r, h.h * f * (u ? n : 1) - 2, h.z + Math.sin(a) * r]; }; for (let j = 0; j < 14; j++) for (let i = 0; i < N; i++) { const K = [P(i, j + 1), P(i, j), P(i + 1, j), P(i + 1, j + 1)], hi = K[1][1] / h.h > .72 && h.h > 480; m.quad('hill', ...K, K.flatMap(e => [e[0] / 60, e[2] / 60]), hi ? '#c8c2b8' : j % 2 ? '#8fa287' : '#a0b094'); } }
    this.landmarks(m, LL);
    const g = m.build(M, true); g.traverse(e => { e.frustumCulled = false; }); this.root.add(g); this.stat = g;
  }
  landmarks(m, LL) {
    const L = METRO.landmarks, at = k => [L[k][0] + -this.ox, -L[k][1] - this.oz]; this.lmk = Object.keys(L).map(at);
    const ring = (k, x, z, pr, n, c, t) => { for (let i = 0; i < pr.length - 1; i++) for (let j = 0; j < n; j++) { const p = (q, a) => [x + Math.cos(a / n * 6.2832) * q[0], q[1], z + Math.sin(a / n * 6.2832) * q[0]], K = [p(pr[i], j + 1), p(pr[i], j), p(pr[i + 1], j), p(pr[i + 1], j + 1)]; m.quad(k, ...K, [(j + 1) * .5, pr[i][1] / 24, j * .5, pr[i][1] / 24, j * .5, pr[i + 1][1] / 24, (j + 1) * .5, pr[i + 1][1] / 24], c, t); } };
    let [x, z] = at('lotte'); ring('city', x, z, [[36, 0], [35, 150], [30, 300], [21, 440], [9, 540], [6, 555]], 20, '#dfeaf0', 3); ring('city', x - 130, z + 60, [[70, 0], [70, 50], [0, 51]], 12, '#e9eef0', 3);
    [x, z] = at('namsan'); ring('plaino', x, z, [[9, 225], [5, 250], [4.5, 360], [12, 368], [13, 385], [8, 398], [1.6, 402], [1.2, 440], [.3, 478]], 14, '#e8e4dc');
    [x, z] = at('b63'); m.cube('city', x, 0, z, 46, 249, 30, '#e8b860', 3, [0, 0, 2, 0, 2, 10, 0, 10]); m.cube('plaino', x, 249, z, 20, 8, 16, '#8a7444');
    [x, z] = at('assembly'); m.cube('plaino', x, 0, z, 122, 26, 81, '#cfccc2'); ring('plaino', x, z, [[32, 26], [30, 40], [18, 52], [0, 57]], 18, '#7fa095');
    [x, z] = at('trade'); m.cube('city', x, 0, z, 42, 228, 42, '#c8dbe6', 3, [0, 0, 2, 0, 2, 9, 0, 9]); m.cube('city', x + 60, 0, z + 20, 60, 100, 36, '#d5e2e8', 3, [0, 0, 2, 0, 2, 4, 0, 4]);
    [x, z] = at('stadium'); ring('plaino', x, z, [[105, 0], [125, 32], [118, 36], [80, 28]], 28, '#e2ded5');
  }
  // ── 선로 구간 100 m ──
  chunk(i) {
    const t = this.t, s0 = i * 100, s1 = s0 + 100, m = new Mesher(t, s0 + 50), W = s => t.sp(s), nx = s => -t.sp(s);
    const inSt = s => t.stations.find(q => Math.abs(q.s - s) < BR);
    const cuts = [s0]; for (let s = s0 + 20; s < s1; s += 20) cuts.push(s); for (const q of t.stations) for (const e of [q.s - BR, q.s + BR]) if (e > s0 + .1 && e < s1 - .1) cuts.push(e); cuts.push(s1); cuts.sort((a, b) => a - b);
    const any = this.nearOpen(s0 + 50, 350);
    for (let j = 0; j < cuts.length - 1; j++) {
      const a = cuts[j], b = cuts[j + 1], c = (a + b) / 2; if (b - a < .05) continue;
      const k = t.kind(c), st = inSt(c), out = k !== 'tun', O = { step: 10 };
      const bed = out ? 'bedo' : st ? 'sbed' : 'bed', stl = out ? 'steel' : 'steelu', cc = out ? 'conc' : 'dark';
      for (const off of [() => 0, nx]) {
        m.strip(bed, [[s => off(s) + 1.42, -.17], [s => off(s) - 1.42, -.17]], a, b, { ...O, us: 2.6, fit: 1 });
        for (const e of [.7175, -.7175]) m.strip(stl, [[s => off(s) + e + .035, -.16, '#5b4a3e'], [s => off(s) + e + .035, 0, '#c9ccd0'], [s => off(s) + e - .035, 0, '#5b4a3e'], [s => off(s) + e - .035, -.16]], a, b, O);
        m.strip(stl, [[s => off(s) + .05, 4.92], [s => off(s) + .05, 5.0], [s => off(s) - .05, 5.0], [s => off(s) - .05, 4.92], [s => off(s) + .05, 4.92]], a, b, { ...O, col: '#6f7276' });
      }
      const edge = out ? 2.9 : 2.35; // 도상 양옆과 사이
      if (!st) { m.strip(cc, [[edge, -.2], [1.42, -.2]], a, b, { ...O, col: '#a9a69e' }); m.strip(cc, [[s => nx(s) - 1.42, -.2], [s => nx(s) - edge, -.2]], a, b, { ...O, col: '#a9a69e' }); }
      m.strip(cc, [[-1.42, -.2], [s => nx(s) + 1.42, -.2]], a, b, { ...O, col: '#94918a' });
      if (st) continue;
      if (k === 'tun') {
        const w = 2.35, l = s => nx(s) - 2.35;
        m.strip('tun', [[w, 5.5], [w, -.2]], a, b, { ...O, fit: 1 }); m.strip('tun', [[l, -.2], [l, 5.5]], a, b, { ...O, vs: 5.7 });
        m.strip('dark', [[l, 5.5], [w, 5.5]], a, b, { ...O, col: '#8f8b84' });
        m.strip('dark', [[w - .45, .55], [w - .45, -.2]], a, b, { ...O, col: '#a29e95' }); m.strip('dark', [[w, .55], [w - .45, .55]], a, b, { ...O, col: '#b8b4aa' }); // 대피 통로
        for (const [y, r, q] of [[1.5, .05, '#26272a'], [1.72, .04, '#303236'], [1.92, .05, '#1f2023'], [3.9, .06, '#7a2f24']]) { m.strip('dark', [[w - .1, y + r], [w - .1 - r, y + r], [w - .1 - r, y - r], [w - .1, y - r]], a, b, { ...O, col: q }); m.strip('dark', [[s => l(s) + .1, y - r], [s => l(s) + .1 + r, y - r], [s => l(s) + .1 + r, y + r], [s => l(s) + .1, y + r]], a, b, { ...O, col: q }); }
        for (let s = Math.ceil(a / 10) * 10; s < b; s += 10) { m.box('lamp', s + 5, w - .1, 3.55, 1.1, .1, .1, '#ffe9c4'); m.box('lamp', s + 5, l(s + 5) + .1, 3.55, 1.1, .1, .1, '#ffe9c4'); }
        const wide = W(c); if (wide > 6) { m.strip('dark', [[-2.4, 5.5], [-2.4, -.2]], a, b, { ...O, col: '#a8a49a' }); m.strip('dark', [[s => nx(s) + 2.4, -.2], [s => nx(s) + 2.4, 5.5]], a, b, { ...O, col: '#a8a49a' }); }
        else for (let s = Math.ceil(a / 5) * 5; s < b; s += 5) m.box('dark', s, nx(s) / 2, -.2, .55, .34, 5.7, '#b0aca2');
        if (!inSt(b + 1) && t.kind(b + 10) !== 'tun') this.portal(m, b); if (!inSt(a - 1) && t.kind(a - 10) !== 'tun') this.portal(m, a);
      } else {
        {
          const lo = s => k === 'emb' ? -t.h(s) - .3 : -1.5; // 고가 상판
          m.strip('conc', [[4.3, 1.15], [4.05, 1.15], [4.05, -.2], [2.9, -.2]], a, b, O); m.strip('conc', [[s => nx(s) - 2.9, -.2], [s => nx(s) - 4.05, -.2], [s => nx(s) - 4.05, 1.15], [s => nx(s) - 4.3, 1.15]], a, b, O);
          m.strip('conc', [[2.6, lo], [4.3, -.75], [4.3, 1.15]], a, b, { ...O, col: '#dcdad2' }); m.strip('conc', [[s => nx(s) - 4.3, 1.15], [s => nx(s) - 4.3, -.75], [s => nx(s) - 2.6, lo], [2.6, lo]], a, b, { ...O, col: '#d0cec6' });
          m.strip('steel', [[4.24, 1.75, '#8d979c'], [4.24, 1.68], [4.18, 1.68], [4.18, 1.75], [4.24, 1.75]], a, b, O); m.strip('steel', [[s => nx(s) - 4.18, 1.75, '#8d979c'], [s => nx(s) - 4.18, 1.68], [s => nx(s) - 4.24, 1.68], [s => nx(s) - 4.24, 1.75], [s => nx(s) - 4.18, 1.75]], a, b, O);
          for (let s = Math.ceil(a / 2.5) * 2.5; s < b; s += 2.5) for (const x of [4.21, nx(s) - 4.21]) m.box('steel', s, x, 1.15, .06, .06, .6, '#8d979c');
          if (k === 'via') for (let s = Math.ceil(a / 30) * 30; s < b; s += 30) { const h = t.h(s) - 1.5, x = nx(s) / 2; const f = t.at(s), wet = this.riverD(f.x, f.z) < 0; m.box('conc', s, x, -1.5 - 1.3, 2, 8.6, 1.3, '#c9c7bf'); m.box('conc', s, x, -t.h(s) - (wet ? 1 : 0), wet ? 2.4 : 1.9, wet ? 5.4 : 2.6, h - 1.2, '#c4c2ba'); if (wet) m.box('conc', s, x, -t.h(s), 6, 11, 1.6, '#b5b3aa'); }
        }
        for (let s = Math.ceil(a / 40) * 40; s < b; s += 40) { const x = 3.75, l = nx(s) - 3.75; m.box('steel', s, x, 0, .24, .24, 6.6, '#7b858b'); m.box('steel', s, l, 0, .24, .24, 6.6, '#7b858b'); m.box('steel', s, (x + l) / 2, 6.1, .16, x - l, .2, '#7b858b'); for (const q of [0, nx(s)]) m.box('steel', s, q, 5, .06, .06, 1.1, '#7b858b'); }
      }
    }
    // 지표: 터널 구간은 선로 위로 언덕이 솟는다
    if (any) for (let s = s0; s < s1; s += 20) {
      const k = t.kind(s + 10), f = t.at(s + 10), T = k === 'tun'; if (!T && this.riverD(f.x, f.z) < 10) { if (k === 'via') this.girder(m, s); continue; }
      const e = s + 20, ga = T ? Math.max(0, t.h(s) + 7.4) : 0, gb = T ? Math.max(0, t.h(e) + 7.4) : 0, uv = P => P.flatMap(e => [(e[0] + m.o[0]) / 100, (e[2] + m.o[2]) / 100]);
      if (T && !ga && !gb && this.riverD(f.x, f.z) < 60) continue;
      for (let j = 0; j < XS.length - 1; j++) { const [x0, x1] = [XS[j], XS[j + 1]], P = [m.lp(s, x0, ga * hill(x0) - t.h(s)), m.lp(s, x1, ga * hill(x1) - t.h(s)), m.lp(e, x1, gb * hill(x1) - t.h(e)), m.lp(e, x0, gb * hill(x0) - t.h(e))]; ga + gb > 1.5 ? m.quad('hill', ...P, P.flatMap(q => [q[0] / 14, q[2] / 14]), '#b9c4a6') : m.quad('gnd', ...P, uv(P)); }
      if (!T) { const y = q => -t.h(q), E = k === 'emb' ? [[4.4, 13], [-17, -8.8]] : [[-16, 12]]; for (const [x0, x1] of E) { const P = [m.lp(s, x0, y(s)), m.lp(s, x1, y(s)), m.lp(e, x1, y(e)), m.lp(e, x0, y(e))], v = E.length > 1 ? [0, 0, 0, .5, 1, .5, 1, 0] : [0, 0, 0, 1, 1, 1, 1, 0]; m.quad('road', ...P, v); }
        for (const [x, q] of [[14.5, 0], [-19, 1]]) if (hash(s, q, 3) < .8) this.tree(m, s + 10 * hash(s, q), x, y(s + 5), hash(s, q, 9)); }
      else if (ga > 3) for (let q = 0; q < 3; q++) { const x = (hash(s, q, 41) - .5) * 150; this.tree(m, s + 20 * hash(s, q, 42), x, ga * hill(x) - t.h(s) - .4, hash(s, q, 43)); }
    }
    const g = m.build(M); this.root.add(g); return g;
  }
  girder(m, s) { const t = this.t, nx = q => -t.sp(q), c = this.t.id === '2' ? '#3f8f6a' : this.t.id === '3' ? '#d98a3a' : this.t.id === '4' ? '#d9d4c4' : this.t.id === '1' ? '#6f7f78' : '#7aa6c4';
    for (const e of [3.4, null]) { const x = q => e ?? nx(q) - 3.4; m.strip('steel', [[q => x(q) + .15, -4.1], [q => x(q) + .15, -3.7], [q => x(q) - .15, -3.7], [q => x(q) - .15, -4.1], [q => x(q) + .15, -4.1]], s, s + 20, { col: c }); m.strip('steel', [[q => x(q) + .15, -1.7], [q => x(q) + .15, -1.2], [q => x(q) - .15, -1.2], [q => x(q) - .15, -1.7]], s, s + 20, { col: c });
      for (let j = 0; j < 4; j++) { const a = s + j * 5, b = a + 5, up = j % 2, A = [a, up ? -1.6 : -3.9], B = [b, up ? -3.9 : -1.6]; for (const d of [.15, -.15]) { const P = [m.lp(A[0], x(A[0]) + d, A[1] - .18), m.lp(B[0], x(B[0]) + d, B[1] - .18), m.lp(B[0], x(B[0]) + d, B[1] + .18), m.lp(A[0], x(A[0]) + d, A[1] + .18)]; d > 0 ? m.quad('steel', ...P, null, c) : m.quad('steel', P[1], P[0], P[3], P[2], null, c); } } } }
  tree(m, s, x, y, r) { const p = m.lp(s, x, y), h = 3 + r * 2.5; m.cube('tree', p[0], p[1], p[2], .3, h, .3, '#5b4735'); for (let i = 0; i < 3; i++) { const g = new T3.IcosahedronGeometry(1.5 + r * .9 - i * .28, 1), q = g.attributes.position; for (let j = 0; j < q.count; j++) { const e = 1 + .22 * Math.sin(q.getX(j) * 5 + r * 40 + i) * Math.cos(q.getZ(j) * 6); q.setXYZ(j, q.getX(j) * e, q.getY(j) * e * .85, q.getZ(j) * e); } g.computeVertexNormals(); m.geo('tree', g, new T3.Matrix4().makeTranslation(p[0] + Math.sin(i * 2.4 + r * 9) * .9, p[1] + h + .2 + i * .75, p[2] + Math.cos(i * 2.4 + r * 9) * .9), ['#5d7a3c', '#6d8a45', '#7f9a50'][i]); } }
  portal(m, s) { // 터널 입구: 옹벽과 언덕 단면
    const t = this.t, h = t.h(s), g = h + 7.4, L = -t.sp(s) - 2.35, d = t.kind(s + 10) === 'tun' ? -1 : 1, face = (x0, x1, y0a, y0b, y1a, y1b, c) => { const P = [m.lp(s, x0, y0a), m.lp(s, x1, y0b), m.lp(s, x1, y1b), m.lp(s, x0, y1a)]; d < 0 ? m.quad('conc', ...P, [x0 / 8, 0, x1 / 8, 0, x1 / 8, 1, x0 / 8, 1], c) : m.quad('conc', P[1], P[0], P[3], P[2], [x1 / 8, 0, x0 / 8, 0, x0 / 8, 1, x1 / 8, 1], c); };
    m.box('conc', s, (2.35 + L) / 2, 5.5, 1.2, t.sp(s) + 9, 2.7, '#dedbd2'); for (const e of [3.45, L - 1.1]) m.box('conc', s, e, -h - .2, 1.2, 2.2, h + 5.8, '#d3d0c7');
    for (let j = 0; j < XS.length - 1; j++) { let a = XS[j], b = XS[j + 1]; const y = x => g * hill(x) - h; if (a < 2.35 && b > L) { if (a < L) face(a, L, -h, -h, y(a), y(L), '#c6c3ba'); if (b > 2.35) face(2.35, b, -h, -h, y(2.35), y(b), '#c6c3ba'); } else face(a, b, -h, -h, y(a), y(b), '#c6c3ba'); }
  }
  // ── 역 ──
  station(q) {
    const t = this.t, a = q.s - BR, b = q.s + BR, tun = t.kind(q.s) === 'tun', m = new Mesher(t, q.s), col = this.color.getStyle(T3.SRGBColorSpace), O = { step: 7 }, half = t.cars * 10 + 2;
    const n = s => -t.sp(s), PY = 1.1, U = (u, o) => tun ? u : o, plats = q.island ? [{ x0: s => n(s) + 1.7, x1: () => -1.7, e: 'both' }] : [{ x0: () => 1.7, x1: () => 7.4, wall: 1 }, { x0: s => n(s) - 7.4, x1: s => n(s) - 1.7, wall: -1 }];
    const base = '#e9e8e3', S = this.sign(q);
    for (const p of plats) {
      m.strip(U('tile', 'tileo'), [[p.x1, PY], [p.x0, PY]], a, b, { ...O, us: 4.8, vs: 4.8 });
      for (const [x, d] of p.e ? [[p.x1, 1], [p.x0, -1]] : p.wall > 0 ? [[p.x0, -1]] : [[p.x1, 1]]) {
        const f = o => s => x(s) + o * d; m.strip(U('dark', 'conc'), d > 0 ? [[f(-.25), -.2], [f(-.25), .8], [f(0), .8], [f(0), PY]] : [[f(0), PY], [f(0), .8], [f(-.25), .8], [f(-.25), -.2]], a, b, O);
        m.strip(U('tact', 'tacto'), d > 0 ? [[f(-.55), PY + .006], [f(-.95), PY + .006]] : [[f(-.95), PY + .006], [f(-.55), PY + .006]], a, b, { ...O, us: .4, vs: .4 });
        this.psd(m, q, s => x(s) - .12 * d, d, half, tun, S);
      }
      if (p.wall) { const w = p.wall > 0 ? p.x1 : p.x0, W1 = tun ? 'wall' : 'plaino', hh = tun ? 4.45 : 2.3, P = [[w, PY], [w, hh]], stripe = [[s => w(s) - .015 * p.wall, 2.55], [s => w(s) - .015 * p.wall, 2.85]]; if (p.wall > 0) { P.reverse(); stripe.reverse(); }
        m.strip(W1, P, a, b, { ...O, us: 4, vs: 4, col: base }); if (tun) m.strip('plain', stripe, a, b, { ...O, col });
        if (!tun) { const o = [[s => w(s) + .2 * p.wall, -1], [s => w(s) + .2 * p.wall, 2.3], [w, 2.3]]; if (p.wall < 0) o.reverse(); m.strip('plaino', o, a, b, { ...O, col: '#dcdcd6' }); const gl = [[w, 2.3], [w, 3.7]]; m.strip('glasso', gl, a, b, O); }
        for (let s = q.s - 90; s <= q.s + 90; s += 30) { if (tun) this.board(m, S.name, s, w(s) - .05 * p.wall, 1.95, 2.6, .8, -p.wall, 0); if (tun) m.box('plain', s + 15, w(s) - .06 * p.wall, 1.9, 2.4, .08, 1.5, ['#d9573f', '#2f6f9f', '#e3b23c', '#4b8f6b', '#7a5a92'][Math.floor(hash(s | 0, q.idx) * 5)]); }
      }
      // 기둥·의자·안내판
      for (let s = q.s - 92; s <= q.s + 92; s += 8) { const x = p.e ? [n(s) / 2 - (t.sp(s) > 11 ? 1.9 : 0), n(s) / 2 + (t.sp(s) > 11 ? 1.9 : 0)] : [p.wall > 0 ? p.x1(s) - 1.5 : p.x0(s) + 1.5]; for (const c of x) { m.box(U('plain', 'plaino'), s, c, PY, .55, .55, tun ? 3.35 : 3.5, '#d8d7d1'); m.box(U('plain', 'plaino'), s, c, PY + 1.45, .57, .57, .28, col); } }
      const cx = s => p.e ? n(s) / 2 : p.wall > 0 ? 6.7 : n(s) - 6.7; for (let s = q.s - 80; s <= q.s + 80; s += 32) { m.box(U('plain', 'plaino'), s + 4, cx(s), PY + .42, 2.2, .5, .07, '#b98a5a'); for (const e of [-.9, .9]) m.box(U('plain', 'plaino'), s + 4 + e, cx(s), PY, .07, .42, .42, '#6b6e72'); }
      if (p.e) for (const s of [q.s - 48, q.s + 48]) { m.box(U('wall', 'plaino'), s, n(s) / 2, PY, 13, 3.2, 1.05, base); m.box(U('dark', 'conc'), s + 1, n(s) / 2, PY + .02, 10.5, 2.5, 1.1, '#4d4d4b'); }
    }
    const R = q.island ? 2.5 : 7.4, L = s => n(s) - (q.island ? 2.5 : 7.4);
    if (tun) {
      m.strip('ceil', [[L, 4.45], [s => q.island ? n(s) - 2.5 : n(s) - 2.0, 4.45]], a, b, { ...O, vs: 2 });
      if (q.island) { m.strip('ceil', [[s => n(s) + 2.0, 4.45], [-2, 4.45]], a, b, { ...O, vs: 2 }); for (const w of [[[R, 5.5], [R, -.2]], [[L, -.2], [L, 5.5]]]) m.strip('wall', w, a, b, { ...O, us: 4, vs: 4, col: '#d5d4cf' }); for (const w of [[[R - .02, 2.7], [R - .02, 2.3]], [[s => L(s) + .02, 2.3], [s => L(s) + .02, 2.7]]]) m.strip('plain', w, a, b, { ...O, col }); for (let s = q.s - 90; s <= q.s + 90; s += 30) { this.board(m, S.name, s, R - .04, 1.35, 2.6, .8, -1, 0); this.board(m, S.name, s, L(s) + .04, 1.35, 2.6, .8, 1, 0); } }
      else m.strip('ceil', [[2, 4.45], [7.4, 4.45]], a, b, { ...O, vs: 2 });
      m.strip('dark', [[s => n(s) - 2.5, 5.5], [2.5, 5.5]], a, b, { ...O, col: '#777' });
      for (const w of q.island ? [[[-2, 4.45], [-2, 5.5]], [[s => n(s) + 2, 5.5], [s => n(s) + 2, 4.45]]] : [[[2, 5.5], [2, 4.45]], [[s => n(s) - 2, 4.45], [s => n(s) - 2, 5.5]]]) m.strip('plain', w, a, b, { ...O, col: '#a9aaa6' });
      for (const p of plats) for (const f of [.3, .7]) { const x = s => p.x0(s) + (p.x1(s) - p.x0(s)) * f; m.strip('lamp', [[s => x(s) - .11, 4.42], [s => x(s) + .11, 4.42]], a + 3, b - 3, { ...O, col: '#fffaf0' }); }
      if (!q.island) for (let s = q.s - 100; s <= q.s + 100; s += 5) m.box('plain', s, n(s) / 2, -.2, .5, .34, 5.7, '#c9c7c0');
      for (const s of [a, b]) { const h = (x0, x1) => m.box('dark', s, (x0 + x1) / 2, -.3, .4, Math.abs(x1 - x0), 6, '#8d8a83'); if (!q.island) { h(2.35, 7.6); h(n(s) - 7.6, n(s) - 2.35); } else h(-2.4, n(s) + 2.4); m.box('dark', s, n(s) / 2, 4.95 + .4, .4, t.sp(s) + 5, .4, '#777'); }
    } else {
      m.strip('conc', [[4.3, -1.5], [7.7, -.9], [7.7, 1.1], [7.4, 1.1]], a, b, O); m.strip('conc', [[s => n(s) - 7.4, 1.1], [s => n(s) - 7.7, 1.1], [s => n(s) - 7.7, -.9], [s => n(s) - 4.3, -1.5], [4.3, -1.5]], a, b, { ...O, col: '#d5d3cb' });
      if (q.island) { m.strip('conc', [[7.4, 1.1], [3, -.2], [1.4, -.2]], a, b, O); m.strip('conc', [[s => n(s) - 1.4, -.2], [s => n(s) - 3, -.2], [s => n(s) - 7.4, 1.1]], a, b, O); }
      // 지붕: 양쪽 승강장 위 + 안쪽 조명
      const rf = [[s => 8.2, 4.5, '#aeb6b8'], [s => 3, 5.5, '#c3cacb'], [s => 1.9, 5.5]], rl = [[s => n(s) - 1.9, 5.5, '#c3cacb'], [s => n(s) - 3, 5.5, '#aeb6b8'], [s => n(s) - 8.2, 4.5]];
      const all = q.island ? [[[1.2, 4.6, '#aeb6b8'], [s => n(s) / 2, 5.6, '#c3cacb'], [s => n(s) - 1.2, 4.6]]] : [rf, rl]; for (const r of all) { m.strip('plaino', r, a, b, O); m.strip('roofin', r.map(e => [e[0], e[1] - .08]).reverse(), a, b, { ...O, vs: 2 }); }
      for (const p of plats) { const x = s => (p.x0(s) + p.x1(s)) / 2 - (p.wall ? p.wall * .6 : 0); m.strip('lampo', [[s => x(s) - .09, 4.55], [s => x(s) + .09, 4.55]], a + 3, b - 3, { ...O, col: '#fff6e4' }); }
      for (let s = q.s - 96; s <= q.s + 96; s += 24) { const h = t.h(s), x = n(s) / 2; m.box('conc', s, x, -2.7, 1.8, t.sp(s) + 13, 1.2, '#c9c7bf'); if (h > 3.2) for (const e of [4.4, n(s) - 4.4]) m.box('conc', s, e, -h, 1.5, 1.5, h - 2.6, '#c4c2ba'); }
      for (let s = q.s - 80; s <= q.s + 80; s += 40) if (!q.island) { this.board(m, S.name, s, 7.3, 1.35, 2.6, .8, -1, 1); this.board(m, S.name, s, n(s) - 7.3, 1.35, 2.6, .8, 1, 1); }
    }
    // 정지위치 표지
    const F = q.s + t.cars * 10; m.box(U('plain', 'plaino'), F + 1.2, q.island ? 2.2 : -t.sp(F) / 2 + .35, 1.2, .06, .55, .75, '#f2c200'); { const x = q.island ? 2.2 : -t.sp(F) / 2 + .35, z = F + 1.16, e = .24; m.quad('stopT', m.lp(z, x - e, 1.26), m.lp(z, x + e, 1.26), m.lp(z, x + e, 1.89), m.lp(z, x - e, 1.89)); }
    const g = m.build(k => k === 'sName' ? S.mName : k === 'sPsd' ? S.mPsd : k === 'stopT' ? (this.stopM ||= signMat(tex(192, 256, (g, w, h) => { g.fillStyle = '#f2c200'; g.fillRect(0, 0, w, h); g.fillStyle = '#14181a'; g.textAlign = 'center'; g.font = `700 70px ${FONT}`; g.fillText('정지', w / 2, 82); g.font = `700 150px ${FONT}`; g.fillText(t.cars, w / 2, 224); }, false), !tun, .3)) : M[k]);
    g.traverse(e => { if (e.material === S.mName || e.material === S.mPsd) e.castShadow = false; }); this.root.add(g);
    const o = { q, g, S, doors: this.leaves(q, tun), open: 0, tun }; g.add(o.doors.L, o.doors.R); return o;
  }
  board(m, mt, s, x, y, w, h, side, out) { // side: 보이는 방향(+1 = 오른쪽을 향함)
    const f = this.t.at(s), p = (a, b) => [f.x + f.rx * x + f.fx * a - m.o[0], f.y + b, f.z + f.rz * x + f.fz * a - m.o[2]], e = w / 2 * side; m.quad('sName', p(-e, y), p(e, y), p(e, y + h), p(-e, y + h));
  }
  sign(q) {
    const t = this.t, c = t.L.color, i = t.stations.indexOf(q), pv = t.stations[i - 1]?.name || '', nx = t.stations[i + 1]?.name || '', id = t.L.no || t.id, num = (g, x, y, r, k = id) => { const [n, cc] = SNAMES[k]; g.fillStyle = cc; const w = n.length > 1 ? r * (n.length * .92 + .9) : r * 2; g.beginPath(); g.roundRect(x - w / 2, y - r, w, r * 2, r); g.fill(); g.fillStyle = '#fff'; g.font = `700 ${n.length > 1 ? r * .95 : r * 1.5}px ${FONT}`; g.textAlign = 'center'; g.fillText(n, x, y + (n.length > 1 ? r * .36 : r * .54)); return w; };
    const fit = (g, s, w, z, f = 700) => { do g.font = `${f} ${z}px ${FONT}`; while (g.measureText(s).width > w && --z > 8); };
    const a = tex(832, 256, (g, w, h) => { g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 196, w, 60); num(g, 84, 88, 46); g.textAlign = 'center'; g.fillStyle = '#15181a'; fit(g, q.name, 560, 104); g.fillText(q.name, w / 2 + 30, 112); fit(g, q.en, 560, 38, 500); g.fillStyle = '#444'; g.fillText(q.en, w / 2 + 30, 168); let x = w - 50; for (const k of q.tr) x -= num(g, x, 40, 20, k) + 6; g.fillStyle = '#fff'; g.font = `600 34px ${FONT}`; g.textAlign = 'left'; g.fillText(pv ? '‹ ' + pv : '', 24, 238); g.textAlign = 'right'; g.fillText(nx ? nx + ' ›' : '', w - 24, 238); }, false);
    const b = tex(1280, 128, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 100, w, 28); num(g, 60, 50, 32); g.fillStyle = '#15181a'; g.textAlign = 'left'; fit(g, q.name, 380, 62); g.fillText(q.name, 110, 72); const z = g.measureText(q.name).width; g.fillStyle = '#555'; fit(g, q.en, 380, 28, 500); g.fillText(q.en, 126 + z, 70); g.textAlign = 'right'; g.fillStyle = '#15181a'; fit(g, nx ? '다음 ' + nx + '  →' : '종착역', 380, 40, 600); g.fillText(nx ? '다음 ' + nx + '  →' : '종착역', w - 30, 66); }, false);
    return { a, b, mName: signMat(a), mPsd: signMat(b), name: 1 };
  }
  doorS(q) { const F = q.s + this.t.cars * 10, o = []; for (let c = 0; c < this.t.cars; c++) for (let k = 0; k < 4; k++) o.push(F - c * 20 - 2.5 - 5 * k); return o; }
  psd(m, q, x, d, half, tun, S) { // 승강장 안전문. d: 선로가 있는 쪽(+1 오른쪽)
    const G = tun ? 'glass' : 'glasso', P = tun ? 'psd' : 'steel', top = 3.35, D = this.doorS(q), fr = '#aeb4b6', bx = (y, h, w = .16) => [[s => x(s) + w / 2, y], [s => x(s) + w / 2, y + h], [s => x(s) - w / 2, y + h], [s => x(s) - w / 2, y], [s => x(s) + w / 2, y]];
    const a = q.s - half, b = q.s + half; m.strip(P, bx(top, .5, .22), a, b, { step: 5, col: '#c6cbcc' }); m.strip(P, bx(3.78, .1, .26), a, b, { step: 5, col: this.color });
    const seg = (s0, s1) => { if (s1 - s0 < .2) return; m.strip(G, [[x, 1.15], [x, top]], s0, s1, { step: 5 }); m.strip(P, bx(1.1, .22, .1), s0, s1, { step: 5, col: fr }); for (const s of [s0, (s0 + s1) / 2, s1]) m.box(P, s, x(s), 1.1, .09, .11, 2.25, fr); };
    let p = a; for (const s of D.slice().sort((e, f) => e - f)) { seg(p, s - 1.0); p = s + 1.0; } seg(p, b);
    for (const s of D) { const e = 1.6, w = -d, f = this.t.at(s), xx = x(s) + w * .13, pt = (u, y) => [f.x + f.rx * xx + f.fx * u - m.o[0], f.y + y, f.z + f.rz * xx + f.fz * u - m.o[2]]; m.quad('sPsd', pt(-e * w, top + .04), pt(e * w, top + .04), pt(e * w, top + .4), pt(-e * w, top + .4)); m.box(tun ? 'lamp' : 'lampo', s, x(s) - d * .12, top - .06, .25, .05, .05, '#ff9d3a'); }
  }
  leaves(q, tun) { // 움직이는 안전문 (현재 열차 쪽 승강장)
    const D = this.doorS(q), m = new Mesher(null); m.cube('p', 0, 0, .46, .06, 2.24, .07, '#9aa2a5'); m.cube('p', 0, 0, -.46, .06, 2.24, .07, '#9aa2a5'); m.cube('p', 0, 0, 0, .06, .5, .86, '#c9ced0'); m.cube('p', 0, 2.1, 0, .06, .14, .86, '#9aa2a5'); m.quad('g', [0, .5, .43], [0, .5, -.43], [0, 2.1, -.43], [0, 2.1, .43]);
    const mk = () => { const G = new T3.Group(); for (const k of ['p', 'g']) { const e = new T3.InstancedMesh(Mesher.geom(m.b[k]), k === 'p' ? (tun ? M.psd : M.steel) : tun ? M.glass : M.glasso, D.length); e.frustumCulled = false; G.add(e); } return G; };
    return { L: mk(), R: mk(), D, last: -1 };
  }
  setDoors(o, v) {
    if (o.doors.last === v) return; o.doors.last = v; o.open = v; const q = o.q, t = this.t, x = q.island ? -1.58 : 1.58, mm = new T3.Matrix4(), c = t.at(q.s);
    o.doors.D.forEach((s, i) => { for (const [k, d] of [['L', -1], ['R', 1]]) { const u = s + d * (.5 + v * .92), f = t.at(u); mm.makeBasis(V(f.rx, 0, f.rz), V(0, 1, 0), V(-f.fx, 0, -f.fz)); mm.setPosition(f.x + f.rx * x - c.x, f.y + 1.1, f.z + f.rz * x - c.z); for (const e of o.doors[k].children) { e.setMatrixAt(i, mm); } } });
    for (const k of ['L', 'R']) for (const e of o.doors[k].children) e.instanceMatrix.needsUpdate = true;
  }
  // ── 도시 타일 (400 m) ──
  tile(i, j) {
    const m = new Mesher(null), S = 400, x0 = i * S, z0 = j * S, t = this.t; m.o = [x0, 0, z0];
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const bx = x0 + a * 100, bz = z0 + b * 100, h = k => hash(i * 4 + a, j * 4 + b, k), cx = bx + 50, cz = bz + 50; const rd = this.riverD(cx, cz); if (rd < 50) continue;
      if (this.hills.some(q => Math.hypot(q.x - cx, q.z - cz) < q.r * .82) || this.lmk.some(q => Math.hypot(q[0] - cx, q[1] - cz) < 170)) continue;
      const zone = hash(Math.floor((bx + 9e4) / 700), Math.floor((bz + 9e4) / 700), 5), put = (x, z, w, H, d, ty, c) => { if (t.near(x, z, Math.hypot(w, d) / 2 + 17) || t.near(x, z, 118, 1)) return; const X = x - x0, Z = z - z0, u = [32, 32, 26, 24][ty], q = [0, 0, w / u, 0, w / u, H / 24, 0, H / 24], r = [0, 0, d / u, 0, d / u, H / 24, 0, H / 24], W = w / 2, D = d / 2, k = 'city'; const o = Math.floor(h(11) * 4) * .25; for (const e of [q, r]) for (let n = 0; n < 8; n += 2) e[n] += o;
        m.quad(k, [X - W, 0, Z + D], [X + W, 0, Z + D], [X + W, H, Z + D], [X - W, H, Z + D], q, c, ty); m.quad(k, [X + W, 0, Z - D], [X - W, 0, Z - D], [X - W, H, Z - D], [X + W, H, Z - D], q, c, ty); m.quad(k, [X + W, 0, Z + D], [X + W, 0, Z - D], [X + W, H, Z - D], [X + W, H, Z + D], r, c, ty); m.quad(k, [X - W, 0, Z - D], [X - W, 0, Z + D], [X - W, H, Z + D], [X - W, H, Z - D], r, c, ty);
        m.quad('plaino', [X - W, H, Z + D], [X + W, H, Z + D], [X + W, H, Z - D], [X - W, H, Z - D], null, ty === 2 ? '#5f8f72' : '#a9a79f'); if (H > 12) m.cube('plaino', X + W * .2, H, Z, Math.min(7, w * .4), 3.4, Math.min(6, d * .5), '#b9b6ad'); };
      if (rd < 700 && rd > 60 && zone > .3 || zone > .62) { const c = ['#ffffff', '#f3ead9', '#e5edf0', '#f6efe6'][Math.floor(h(1) * 4)], H = 36 + Math.floor(h(2) * 9) * 6, turn = h(3) < .35; for (let k = 0; k < 3; k++) turn ? put(bx + 22 + k * 28, cz, 12, H, 62, 0, c) : put(cx, bz + 22 + k * 28, 64, H + (k - 1) * 6 * Math.round(h(4)), 12, 0, c); }
      else if (zone > .42) { for (let k = 0; k < 4; k++) { const e = h(20 + k), ty = e < .45 ? 1 : 3, H = 20 + e * e * 110; put(bx + 30 + (k % 2) * 40, bz + 30 + (k >> 1) * 40, 24 + h(30 + k) * 8, H, 24 + h(40 + k) * 8, ty, ['#ffffff', '#dfe3e2', '#efe6d8'][Math.floor(e * 9) % 3]); } }
      else for (let k = 0; k < 9; k++) { const e = h(50 + k); if (e < .1) continue; put(bx + 22 + (k % 3) * 28, bz + 22 + Math.floor(k / 3) * 28, 15 + e * 7, 9 + Math.floor(e * 5) * 3, 14 + h(70 + k) * 8, e < .28 ? 1 : 2, ['#ffffff', '#e8cdb8', '#d9d4cc', '#f1dfc9', '#c9b0a0'][Math.floor(h(90 + k) * 5)]); }
    }
    const g = m.build(M); this.city.add(g); return g;
  }
  roadCars() {
    const m = new Mesher(null), T = 1; m.cube('c', 0, .35, 0, 1.8, .6, 4.4, '#ffffff', T); m.cube('c', 0, .95, .2, 1.6, .55, 2.4, '#26313a'); m.cube('c', 0, 1.5, .2, 1.5, .05, 2.0, '#ffffff', T); for (const [x, z] of [[.8, 1.4], [-.8, 1.4], [.8, -1.4], [-.8, -1.4]]) m.cube('c', x, 0, z, .25, .62, .62, '#1b1b1d');
    this.N = 70; const e = this.rc = new T3.InstancedMesh(Mesher.geom(m.b.c), M.car, this.N); e.frustumCulled = false; e.castShadow = true; for (let i = 0; i < this.N; i++) e.setColorAt(i, C(['#f1f1ef', '#d7d9db', '#2a2c30', '#8d9196', '#ffffff', '#f08a24', '#2f5f9e', '#7a2626'][Math.floor(hash(i, 5) * 8)])); this.root.add(e); this.cars = [...Array(this.N)].map((_, i) => ({ u: hash(i, 1) * 1400, v: 9 + hash(i, 2) * 6, l: i % 4 }));
  }
  nearOpen(s, r) { for (let i = Math.max(0, Math.floor((s - r) / 50)); i <= Math.min(this.openS.length - 1, (s + r) / 50); i++) if (this.openS[i]) return true; return false; }
  update(s, cam, dt, budget = 1) {
    const t = this.t, open = this.nearOpen(s, 900), lo = open ? 900 : 260, hi = open ? 1300 : 620, a = Math.max(0, Math.floor((s - lo) / 100)), b = Math.min(Math.floor(t.len / 100) - 1, Math.floor((s + hi) / 100));
    for (const [k, g] of this.chunks) if (k < a - 2 || k > b + 2) { drop(g); this.chunks.delete(k); }
    const need = []; for (let i = a; i <= b; i++) if (!this.chunks.has(i) && (Math.abs(i * 100 + 50 - s) < 640 || this.nearOpen(i * 100 + 50, 150))) need.push(i); need.sort((x, y) => Math.abs(x * 100 - s) - Math.abs(y * 100 - s)); for (const i of need.slice(0, budget)) this.chunks.set(i, this.chunk(i));
    for (const q of t.stations) { const d = q.s - s, h = this.st.get(q); if (d > -420 && d < 720) { if (!h && (need.length === 0 || budget > 5 || Math.abs(d) < 300)) { const o = this.station(q); this.setDoors(o, 0); this.st.set(q, o); break; } } else if (h && (d < -520 || d > 800)) { drop(h.g); h.S.a.dispose(); h.S.b.dispose(); h.S.mName.dispose(); h.S.mPsd.dispose(); this.st.delete(q); } }
    const vis = this.nearOpen(s, 750); this.city.visible = this.stat.visible = this.rc.visible = vis; this.vis = vis;
    if (this.nearOpen(s, 1300)) {
      const f = t.at(s), R = 2600, i0 = Math.floor(f.x / 400), j0 = Math.floor(f.z / 400), n = Math.ceil(R / 400), w = []; for (const [k, o] of this.tiles) if (Math.hypot(o.x - f.x, o.z - f.z) > R + 700) { drop(o.g); this.tiles.delete(k); }
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = (i0 + i) * 400 + 200, z = (j0 + j) * 400 + 200, d = Math.hypot(x - f.x, z - f.z), k = (i0 + i) + ',' + (j0 + j); if (d < R && !this.tiles.has(k)) w.push([d, k, i0 + i, j0 + j, x, z]); } w.sort((x, y) => x[0] - y[0]); for (const e of w.slice(0, budget > 5 ? 400 : 1)) this.tiles.set(e[1], { g: this.tile(e[2], e[3]), x: e[4], z: e[5] });
    }
    if (vis) { const mm = new T3.Matrix4(); this.cars.forEach((c, i) => { const d = c.l < 2 ? 1 : -1; c.u += c.v * d * dt; const q = s - 600 + ((c.u - s) % 1400 + 1400) % 1400, k = t.kind(q), f = t.at(clamp(q, 1, t.len - 1)), x = [4.6, 8.2, -8.4, -12][c.l]; if (k !== 'via' || q < 1 || q > t.len - 1 || this.riverD(f.x, f.z) < 14) mm.makeScale(0, 0, 0); else { mm.makeBasis(V(f.rx * d, 0, f.rz * d), V(0, 1, 0), V(-f.fx * d, 0, -f.fz * d)); mm.setPosition(f.x + f.rx * x, .02, f.z + f.rz * x); } this.rc.setMatrixAt(i, mm); }); this.rc.instanceMatrix.needsUpdate = true; }
    if (cam) sky.position.copy(cam.position);
  }
  dispose() { drop(this.root); }
}
window.World = World; window.WM = M; window.hash3 = hash;
})();
