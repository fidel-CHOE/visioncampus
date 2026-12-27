// 열차: 차체·객실·운전실·승객 모델 (모두 직접 만든 도형과 캔버스 그림)
(() => {
const { mat, tex, TX, Mesher, FONT, C, V, drop } = GFX; const T3 = THREE;
const HL = 9.75, DZ = [-7.5, -2.5, 2.5, 7.5]; // 차체 반길이, 출입문 중심
const people = (() => { // 사람: 천 부분(aT=1)은 인스턴스 색을 받는다
  const skin = '#d9a988', hair = '#1d1917', M4 = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => new T3.Matrix4().compose(V(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, 0, 0)), V(sx, sy, sz));
  const make = (N, S) => { // N: 원기둥 각 수, S: 머리 구 분할. 작은 부위는 더 성기게
  const cyl = (a, b, h) => new T3.CylinderGeometry(a, b, h, N), sp = r => { const k = r > .1 ? S : Math.max(5, S >> 1); return new T3.SphereGeometry(r, k, Math.max(3, Math.round(k * .7))); };
  const head = (m, y, z) => { m.geo('b', sp(.105), M4(0, y, z, .92, 1.16, 1), skin); m.geo('b', sp(.115), M4(0, y + .042, z + .034, 1.0, 1.06, 1.02), hair); m.geo('b', cyl(.05, .055, .1), M4(0, y - .14, z), skin); };
  const stand = new Mesher(null); head(stand, 1.6, 0); stand.geo('b', cyl(.172, .16, .5), M4(0, 1.19, 0, 1.12, 1, .68), '#ffffff', 1); stand.geo('b', sp(.18), M4(0, 1.42, 0, 1.14, .46, .72), '#ffffff', 1); stand.geo('b', cyl(.17, .185, .22), M4(0, .88, 0, 1.05, 1, .72), '#3c4252', .25);
  for (const s of [-1, 1]) { stand.geo('b', cyl(.085, .06, .82), M4(s * .09, .45, 0), '#3c4252', .25); stand.geo('b', new T3.BoxGeometry(.1, .08, .25), M4(s * .09, .04, -.04), '#1c1c1e'); stand.geo('b', cyl(.052, .042, .56), M4(s * .245, 1.15, -.02, 1, 1, 1, .08), '#ffffff', 1); stand.geo('b', sp(.062), M4(s * .243, 1.42, 0), '#ffffff', 1); stand.geo('b', sp(.045), M4(s * .245, .85, -.05), skin); }
  const sit = new Mesher(null); head(sit, 1.2, .04); sit.geo('b', cyl(.172, .17, .52), M4(0, .78, .05, 1.12, 1, .7), '#ffffff', 1); sit.geo('b', sp(.18), M4(0, 1.02, .05, 1.14, .46, .74), '#ffffff', 1);
  for (const s of [-1, 1]) { sit.geo('b', cyl(.085, .08, .46), M4(s * .1, .5, -.18, 1, 1, 1, Math.PI / 2), '#3c4252', .25); sit.geo('b', cyl(.07, .055, .46), M4(s * .1, .24, -.4), '#3c4252', .25); sit.geo('b', new T3.BoxGeometry(.1, .08, .25), M4(s * .1, .04, -.46), '#1c1c1e'); sit.geo('b', cyl(.05, .042, .4), M4(s * .235, .78, -.08, 1, 1, 1, .75), '#ffffff', 1); sit.geo('b', sp(.062), M4(s * .235, .95, .06), '#ffffff', 1); }
  sit.geo('b', new T3.BoxGeometry(.075, .14, .012), M4(0, .7, -.3, 1, 1, 1, -.6), '#0f1114');
  return { stand: Mesher.geom(stand.b.b), sit: Mesher.geom(sit.b.b) }; };
  const hi = make(12, 16), md = make(8, 10), lo = make(5, 6); return { ...hi, hi, md, lo };
})();
const COATS = ['#1f2430', '#3a3f4b', '#7a2f35', '#c9b79a', '#4c5d4a', '#23456b', '#8c8f94', '#d8d4cc', '#5a4636', '#14161a', '#94593a', '#6c5577'];
const coat = r => C(COATS[Math.floor(r * COATS.length) % COATS.length]);

function sideTex(L) {
  return tex(2048, 256, (g, w, h) => { // 옆면: u=길이, v=높이 0.95~3.15 m. 창과 문 자리는 비운다
    const X = z => (z + 10) / 20 * w, Y = y => h - (y - .95) / 2.2 * h; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#e3e6e8'); q.addColorStop(.6, '#cfd4d7'); q.addColorStop(1, '#a9afb3'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 5; i++) g.fillRect(0, Y(1.15 + i * .09), w, 1); g.fillStyle = L.color; g.fillRect(0, Y(3.12), w, 18); g.fillRect(0, Y(1.78), w, 12); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(0, Y(1.78) + 14, w, 3);
    const win = (a, b) => { g.fillStyle = '#23292d'; g.beginPath(); g.roundRect(X(a) - 5, Y(2.86) - 5, X(b) - X(a) + 10, Y(1.96) - Y(2.86) + 10, 14); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.roundRect(X(a), Y(2.86), X(b) - X(a), Y(1.96) - Y(2.86), 10); g.fill(); g.globalCompositeOperation = 'source-over'; };
    for (const z of [-5, 0, 5]) win(z - 1.25, z + 1.25); for (const z of [-9.05, 9.05]) win(z - .4, z + .4);
    g.globalCompositeOperation = 'destination-out'; for (const z of DZ) g.fillRect(X(z - .66), Y(2.98), X(.66) - X(-.66), Y(1.1) - Y(2.98)); g.globalCompositeOperation = 'source-over';
  }, false);
}
const doorTex = L => tex(128, 256, (g, w, h) => { g.fillStyle = '#d3d8da'; g.fillRect(0, 0, w, h); g.fillStyle = L.color; g.fillRect(0, 0, w, 9); g.fillRect(0, 158, w, 12); g.fillStyle = '#23292d'; g.beginPath(); g.roundRect(18, 20, 92, 118, 20); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.roundRect(24, 26, 80, 106, 16); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#3a4145'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); }, false);
function frontTex(L, dest) {
  return tex(1024, 896, (g, w, h) => {
    g.fillStyle = '#d9dddf'; g.fillRect(0, 0, w, h); g.fillStyle = L.color; g.fillRect(0, 560, w, 120); g.beginPath(); g.moveTo(0, 0); g.lineTo(110, 0); g.lineTo(60, 560); g.lineTo(0, 560); g.fill(); g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 110, 0); g.lineTo(w - 60, 560); g.lineTo(w, 560); g.fill();
    g.fillStyle = '#14181b'; g.beginPath(); g.roundRect(92, 26, w - 184, 540, 70); g.fill(); const q = g.createLinearGradient(0, 170, w, 540); q.addColorStop(0, '#39505c'); q.addColorStop(.45, '#1c282f'); q.addColorStop(1, '#2c3d47'); g.fillStyle = q; g.beginPath(); g.roundRect(122, 172, w - 244, 368, 44); g.fill(); g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(250, 172); g.lineTo(420, 172); g.lineTo(290, 540); g.lineTo(130, 540); g.fill();
    g.fillStyle = '#060706'; g.fillRect(292, 58, 440, 92); g.fillStyle = '#ffae2b'; g.textAlign = 'center'; let z = 66; do g.font = `700 ${z}px ${FONT}`; while (g.measureText(dest).width > 410 && --z); g.fillText(dest, w / 2, 126); g.fillStyle = L.color; g.beginPath(); g.arc(205, 104, 42, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `700 58px ${FONT}`; g.fillText(L.name.replace(/\D/g, ''), 205, 125); g.fillStyle = '#ffae2b'; g.font = `700 46px ${FONT}`; g.fillText('K' + L.name.replace(/\D/g, '') + '04', 815, 122);
    g.strokeStyle = '#0a0c0d'; g.lineWidth = 9; g.beginPath(); g.moveTo(400, 540); g.lineTo(560, 300); g.stroke(); g.fillStyle = '#2b3135'; g.fillRect(0, 700, w, 14); g.fillRect(330, 740, 364, 156); g.fillStyle = '#15181a'; for (const x of [150, w - 150]) { g.beginPath(); g.roundRect(x - 92, 578, 184, 84, 34); g.fill(); }
  }, false);
}
class Train {
  constructor(track, lead) {
    const L = track.L; this.t = track; this.n = track.cars; this.L = L; this.root = new T3.Group(); this.player = lead; this.open = [0, 0]; this.lum = [];
    const mk = (o, i) => { const m = mat(o); m.base = { lit: o.lit ?? 1, em: o.em || 0, inside: i }; this.lum.push(m); return m; }, st = this.st = sideTex(L), dt = doorTex(L), dest = track.L.loop && !track.exp ? (track.dir > 0 ? '내선순환' : '외선순환') : track.exp ? track.exp[0].replace('가상 ', '') + ' ' + track.stations.find(q => q.k === track.n).name : track.stations[track.stations.length - 1].name;
    this.M = { side: mk({ map: st, cut: 1, gloss: .35, lit: .5 }), door: mk({ map: dt, cut: 1, gloss: .35, lit: .5, side: T3.DoubleSide }), body: mk({ gloss: .3, lit: .5 }), glass: mk({ op: lead ? .12 : .45, gloss: .8, tint: lead ? 0x8ba0a4 : 0x31393d, side: T3.DoubleSide }), front: mk({ map: frontTex(L, dest), gloss: .55, lit: .5 }), hl: mk({ em: 3 }, 1), tl: mk({ em: 1.6 }, 1), in: mk({ lit: .92 }, 1), floor: mk({ map: TX.conc, lit: .62, gloss: .12 }, 1), lamp: mk({ em: 1 }, 1), ppl: mk({ lit: .9 }, 1) };
    this.adT = tex(1024, 128, g => { const c = ['#dfe9ee', '#f3d9a2', '#c8dfcb', '#eac7bd']; ['책 읽는 지하철', '한강공원 자전거길', '오늘도 안전 승차', '남산 둘레길 걷기'].forEach((s, i) => { g.fillStyle = c[i]; g.fillRect(i * 256, 0, 252, 128); g.fillStyle = 'rgba(0,0,0,.10)'; g.beginPath(); g.arc(i * 256 + 210, 104, 52, 0, 7); g.fill(); g.fillStyle = '#1d2529'; g.font = `700 25px ${FONT}`; g.fillText(s, i * 256 + 16, 58); g.font = `500 15px ${FONT}`; g.fillText('가상 광고', i * 256 + 16, 92); }); }); this.M.ad = mk({ map: this.adT, lit: .9 }, 1);
    this.led = tex(768, 96, (g, w, h) => { g.fillStyle = '#050605'; g.fillRect(0, 0, w, h); }, false); this.M.led = mk({ map: this.led, em: .9, lit: .2 }, 1);
    const G = this.shared = this.carGeo(lead), E = this.endGeo(); this.cars = [];
    for (let i = 0; i < this.n; i++) {
      const g = new T3.Group(), add = (geo, k, cast) => { const e = new T3.Mesh(geo, this.M[k]); e.castShadow = !!cast; e.receiveShadow = cast; g.add(e); return e; }; for (const k in G.fix) add(G.fix[k], k, k === 'side' || k === 'body');
      const d = [0, 1].map(s => [0, 1].map(l => { const u = new T3.Group(); for (const k in G.door[s][l]) { const e = new T3.Mesh(G.door[s][l][k], this.M[k]); u.add(e); } g.add(u); return u; }));
      const c = { g, d, ends: [] }; for (const e of [0, 1]) if ((i === 0 && e === 0) || (i === this.n - 1 && e === 1)) { const q = new T3.Group(); for (const k in E) if (k !== (e ? 'hl' : 'tl')) q.add(new T3.Mesh(E[k], this.M[k])); if (e) q.rotation.y = Math.PI; g.add(q); c.ends.push(q); }
      if (lead) { c.sit = new T3.InstancedMesh(people.sit, this.M.ppl, 42); c.std = new T3.InstancedMesh(people.stand, this.M.ppl, 60); this.fill(c, i); g.add(c.sit, c.std); }
      this.root.add(g); this.cars.push(c);
    }
    if (lead) this.cab();
  }
  carGeo(inner) {
    const m = new Mesher(null), L = this.L, w = 1.55, y0 = .95, y1 = 3.15, S = '#ffffff';
    for (const s of [1, -1]) { const x = w * s, a = HL * s; m.quad('side', [x, y0, a], [x, y0, -a], [x, y1, -a], [x, y1, a], s > 0 ? [.9875, 0, .0125, 0, .0125, 1, .9875, 1] : [.0125, 0, .9875, 0, .9875, 1, .0125, 1]); const v = [[1.55, y1], [1.5, 3.4], [1.3, 3.58], [.7, 3.69], [0, 3.72]]; for (let i = 0; i < 4; i++) { const [p, q] = [v[i], v[i + 1]]; m.quad('body', [p[0] * s, p[1], a], [p[0] * s, p[1], -a], [q[0] * s, q[1], -a], [q[0] * s, q[1], a], null, i ? '#b9bfc2' : '#d5d9db'); }
      m.quad('body', [1.5 * s, .62, a], [1.5 * s, .62, -a], [x, y0, -a], [x, y0, a], null, '#6e757a'); for (const z of [-5, 0, 5]) m.quad('glass', [x - .02 * s, 1.94, z + 1.27 * s], [x - .02 * s, 1.94, z - 1.27 * s], [x - .02 * s, 2.88, z - 1.27 * s], [x - .02 * s, 2.88, z + 1.27 * s]); for (const z of [-9.05, 9.05]) m.quad('glass', [x - .02 * s, 1.94, z + .42 * s], [x - .02 * s, 1.94, z - .42 * s], [x - .02 * s, 2.88, z - .42 * s], [x - .02 * s, 2.88, z + .42 * s]); }
    m.cube('body', 0, .55, 0, 2.7, .4, 19.3, '#3b4044'); for (const z of [-6.9, 6.9]) { m.cube('body', 0, .28, z, 2.1, .34, 3, '#2a2d30'); for (const e of [-1.05, 1.05]) for (const x of [-.75, .75]) { const g = new T3.CylinderGeometry(.42, .42, .12, 18); m.geo('body', g, new T3.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x, .42, z + e), '#55595c'); } } for (const z of [-2.5, 1.5]) m.cube('body', 0, .3, z, 2.3, .3, 2.6, '#33383b'); m.cube('body', 0, 3.72, 0, 1.7, .22, 5, '#a4abae'); for (const z of [-7, 7]) m.cube('body', 0, 3.72, z, 1.6, .18, 2.8, '#979ea1');
    if (inner) { // 객실
      const x = 1.46, F = 1.13, T = 3.32, wc = '#eceae4'; m.quad('floor', [-x, F, HL], [x, F, HL], [x, F, -HL], [-x, F, -HL], [0, 0, 1, 0, 1, 6, 0, 6], '#a3a6a6');
      m.quad('in', [-x, T, -HL], [x, T, -HL], [x, T, HL], [-x, T, HL], null, '#e6e5e0'); for (const s of [1, -1]) {
        const q = (k, y, z0, z1, h, c, dx = 0, uv) => { const X = (x - dx) * s, a = s > 0 ? z0 : z1, b = s > 0 ? z1 : z0; m.quad(k, [X, y, a], [X, y, b], [X, y + h, b], [X, y + h, a], uv, c); };
        const Z = [-HL, -8.16, -6.84, -3.16, -1.84, 1.84, 3.16, 6.84, 8.16, HL]; for (let i = 0; i < 9; i += 2) { q('in', F, Z[i], Z[i + 1], .83, wc); q('in', 2.88, Z[i], Z[i + 1], .44, wc); const mid = (Z[i] + Z[i + 1]) / 2, hw = i % 8 ? 1.27 : .42, c0 = i === 0 ? -9.05 : i === 8 ? 9.05 : mid; q('in', 1.96, Z[i], c0 - hw, .92, wc); q('in', 1.96, c0 + hw, Z[i + 1], .92, wc); }
        for (const z of DZ) { q('in', 3.0, z - .66, z + .66, .32, '#d8d7d2'); q('led', 3.06, z - .5, z + .5, .16, S, .03); }
        for (const z of [-5, 0, 5]) { q('ad', 2.93, z - 1.6, z + 1.6, .32, S, .02, s > 0 ? [0, 0, 1, 0, 1, 1, 0, 1] : [0, 0, 1, 0, 1, 1, 0, 1]); m.cube('in', (x - .24) * s, F + .3, z, .46, .13, 3.3, L.color); m.cube('in', (x - .05) * s, F + .45, z, .08, .42, 3.3, L.color); m.cube('in', (x - .2) * s, F, z, .3, .3, 3.2, '#8b9093'); for (let k = -3; k < 3; k++) m.cube('in', (x - .24) * s, F + .431, z + (k + .5) * .5 + .25 * 0, .4, .004, .012, '#20303a');
          for (const e of [-1.68, 1.68]) { m.cube('in', (x - .25) * s, F, z + e, .5, 1.25, .035, '#c9d2d4'); m.cube('in', (x - .5) * s, F, z + e, .035, 2.19, .035, '#d7dbdd'); }
          m.cube('in', .72 * s, 2.98, z, .03, .03, 3.4, '#d7dbdd'); for (let k = -3; k <= 3; k++) { const zz = z + k * .5; m.cube('in', .72 * s, 2.72, zz, .012, .27, .03, '#55585a'); m.cube('in', .72 * s, 2.58, zz, .02, .025, .16, '#e9b93a'); m.cube('in', .72 * s, 2.72, zz, .02, .025, .16, '#e9b93a'); for (const f of [-.07, .07]) m.cube('in', .72 * s, 2.58, zz + f, .02, .16, .025, '#e9b93a'); } }
        m.cube('lamp', .55 * s, T - .03, 0, .22, .022, 18.9, '#fff8ec');
      }
      for (const z of DZ) m.cube('in', 0, F, z, .035, 2.19, .035, '#d7dbdd');
      for (const e of [-HL, HL]) for (const s of [-1, 1]) m.cube('in', 1.0 * s, F, e, .95, 2.19, .06, '#dcdad3'), m.cube('in', 0, 3.1, e, 1.1, .22, .06, '#dcdad3');
      m.cube('body', 0, 1.05, HL + .25, 1.2, .08, .5, '#555'); for (const s of [-1, 1]) m.cube('body', .58 * s, 1.1, HL + .25, .06, 2.0, .5, '#3a3d3f'); m.cube('body', 0, 3.08, HL + .25, 1.2, .06, .5, '#3a3d3f'); m.cube('body', 0, 3.36, HL + .25, 2.5, .1, .5, '#3a3d3f'); for (const q of [-1.2, 1.2]) m.cube('body', q, 1.0, HL + .25, .1, 2.4, .5, '#33373a'); for (const e of [-1, 1]) m.cube('body', 0, 3.3, (HL - .03) * e, 2.7, .3, .05, '#8b9194');
    } else { m.quad('in', [-1.45, 1.6, HL], [1.45, 1.6, HL], [1.45, 1.6, -HL], [-1.45, 1.6, -HL], null, '#8d8b85'); m.quad('lamp', [-1.4, 3.1, -HL], [1.4, 3.1, -HL], [1.4, 3.1, HL], [-1.4, 3.1, HL], null, '#8c8a80'); }
    for (const e of [-1, 1]) if (!inner) m.cube('body', 0, .95, HL * e, 3.08, 2.6, .05, '#5b6165');
    const door = [0, 1].map(s => [0, 1].map(l => { const d = new Mesher(null), sg = s ? 1 : -1, X = 1.53 * sg; for (const z of DZ) { const a = l ? z : z - .66, b = a + .66, A = sg > 0 ? b : a, B = sg > 0 ? a : b; d.quad('door', [X, 1.1, A], [X, 1.1, B], [X, 2.98, B], [X, 2.98, A]); d.quad('glass', [X - .01 * sg, 2.0, A], [X - .01 * sg, 2.0, B], [X - .01 * sg, 2.8, B], [X - .01 * sg, 2.8, A]); } return Object.fromEntries(Object.entries(d.b).map(([k, v]) => [k, Mesher.geom(v)])); }));
    return { fix: Object.fromEntries(Object.entries(m.b).map(([k, v]) => [k, Mesher.geom(v)])), door };
  }
  endGeo() { // 앞면: 살짝 둥근 전면
    const m = new Mesher(null), N = 12, K = 10, P = (i, j) => { const u = i / N * 2 - 1, v = j / K, y = .62 + v * 3.1, w = v > .82 ? 1.55 - (v - .82) * 2.6 : 1.55, top = Math.max(0, v - .35); return [u * w, y - (v > .9 ? u * u * .12 : 0), -HL - .42 * (1 - Math.pow(Math.abs(u), 2.6)) - .12 + top * top * .75]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const U = (a, b) => [1 - a / N, b / K]; m.quad('front', P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1), [...U(i + 1, j), ...U(i, j), ...U(i, j + 1), ...U(i + 1, j + 1)]); }
    for (const s of [-1, 1]) { const g = new T3.CircleGeometry(.085, 18); for (const [k, x, c] of [['hl', 1.17, '#fff6df'], ['hl', .97, '#fff6df'], ['tl', 1.07, '#ff2412']]) m.geo(k, g.clone(), new T3.Matrix4().makeRotationY(Math.PI - .22 * s).setPosition(x * s, 1.56, -HL - .36), c); } m.cube('front', 0, .55, -HL - .55, .5, .3, .5, '#22262a');
    return Object.fromEntries(Object.entries(m.b).map(([k, v]) => [k, Mesher.geom(v)]));
  }
  fill(c, i) {
    const mm = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(), h = (a, b) => hash3(i * 97 + a, b, 77); let n = 0; const seats = [];
    for (const s of [1, -1]) for (const z of [-5, 0, 5]) for (let k = 0; k < 7; k++) seats.push([s * 1.24, z - 1.44 + k * .48, s]);
    seats.map((v, k) => [h(k, 1), v]).sort((a, b) => a[0] - b[0]).forEach(([r, v]) => { e.set(0, v[2] > 0 ? Math.PI / 2 : -Math.PI / 2, 0); mm.compose(V(v[0], 1.13, v[1]), q.setFromEuler(e), V(1, .95 + r * .1, 1)); c.sit.setMatrixAt(n, mm); c.sit.setColorAt(n++, coat(h(n, 2))); });
    for (let k = 0; k < 60; k++) { let z = -9 + h(k, 3) * 18, x = (h(k, 4) - .5) * 1.5; if (i === 4 && Math.abs(z) < 1.5) z += z < 0 ? -1.8 : 1.8; e.set(0, h(k, 5) * 6.28, 0); mm.compose(V(x, 1.13, z), q.setFromEuler(e), V(1, .94 + h(k, 6) * .12, 1)); c.std.setMatrixAt(k, mm); c.std.setColorAt(k, coat(h(k, 7))); }
    c.sit.count = 0; c.std.count = 0; c.sit.frustumCulled = c.std.frustumCulled = false;
  }
  load(f) { this.cars.forEach((c, i) => { const v = clamp(f * (.8 + .4 * hash3(i, 3)), 0, 1.6); c.sit.count = Math.round(42 * Math.min(1, v * 1.5)); c.std.count = Math.round(60 * clamp(v - .3, 0, 1)); }); }
  cull(cam, cab) { // 운전실에서는 객실 승객을 그리지 않고, 멀거나 등 뒤인 칸은 줄인다
    const f = cam.getWorldDirection(this.cd ||= V(0, 0, 0)); for (const c of this.cars) { if (!c.sit) continue; const p = c.g.position, dx = p.x - cam.position.x, dy = p.y - cam.position.y, dz = p.z - cam.position.z, d = Math.hypot(dx, dy, dz), on = !cab && d < 160 && dx * f.x + dy * f.y + dz * f.z > -13, k = d < 14 ? 'hi' : d < 40 ? 'md' : 'lo'; c.sit.visible = c.std.visible = on; if (on && c.lod !== k) { c.lod = k; c.sit.geometry = people[k].sit; c.std.geometry = people[k].stand; } }
  }
  text(s) { if (this.lt === s) return; this.lt = s; const g = this.led.g, w = 768, h = 96; g.fillStyle = '#050605'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb02e'; g.textAlign = 'center'; let z = 58; do g.font = `700 ${z}px ${FONT}`; while (g.measureText(s).width > 740 && --z > 12); g.fillText(s, w / 2, 68); this.led.needsUpdate = true; }
  cab() { // 운전실
    const m = new Mesher(null), g = this.cabG = new T3.Group(); const K = '#59636a', D = '#434b50', z = -HL;
    for (const s of [-1, 1]) { m.cube('cab', 1.44 * s, 1.1, z + 1.1, .1, 2.4, 2.4, '#6b757b'); m.hex('cab', [[1.24 * s - .1, 1.9, z + .12], [1.24 * s + .16, 1.9, z + .12], [1.24 * s + .16, 1.9, z - .05], [1.24 * s - .1, 1.9, z - .05], [1.2 * s - .1, 3.3, z + .32], [1.2 * s + .16, 3.3, z + .32], [1.2 * s + .16, 3.3, z + .15], [1.2 * s - .1, 3.3, z + .15]], D); }
    m.cube('cab', 0, 3.12, z + .5, 2.9, .3, 1.0, '#59636a'); m.cube('cab', 0, 3.3, z + 1.3, 2.9, .06, 1.8, '#565d60');
    m.hex('cab', [[-1.4, 1.1, z + 1.0], [1.4, 1.1, z + 1.0], [1.4, 1.1, z + .05], [-1.4, 1.1, z + .05], [-1.4, 1.86, z + .98], [1.4, 1.86, z + .98], [1.4, 1.98, z + .05], [-1.4, 1.98, z + .05]], K);
    m.hex('cab', [[-1.36, 1.92, z + .36], [1.36, 1.92, z + .36], [1.36, 1.92, z + .08], [-1.36, 1.92, z + .08], [-1.36, 2.02, z + .32], [1.36, 2.02, z + .32], [1.36, 2.02, z + .08], [-1.36, 2.02, z + .08]], D);
    const scr = (x, w, h, k) => { const a = [x - w / 2, 1.93, z + .62], b = [x + w / 2, 1.93, z + .62], c = [x + w / 2, 1.93 + h * .82, z + .42], d = [x - w / 2, 1.93 + h * .82, z + .42]; m.hex('cab', [[a[0] - .025, 1.88, a[2] + .0], [b[0] + .025, 1.88, b[2] + .0], [b[0] + .025, 1.88, z + .4], [a[0] - .025, 1.88, z + .4], [d[0] - .025, d[1] + .02, d[2] - .012], [c[0] + .025, c[1] + .02, c[2] - .012], [c[0] + .025, c[1] + .02, z + .38], [d[0] - .025, d[1] + .02, z + .38]], '#15191b'); const e = .012; m.quad(k, [a[0], a[1], a[2] + e], [b[0], b[1], b[2] + e], [c[0], c[1], c[2] + e], [d[0], d[1], d[2] + e]); };
    scr(-.33, .46, .267, 'scr1'); scr(.33, .39, .269, 'scr2');
    for (let i = 0; i < 10; i++) m.cube('cab', -1.16 + (i % 5) * .075, 1.885 - .0 + (i > 4 ? .012 : 0), z + .82 - (i > 4 ? .1 : 0), .045, .03, .045, ['#c23a2c', '#d8a92a', '#3f8a55', '#d9dcdc', '#3b6ea3'][i % 5]); m.cube('cab', 1.05, 1.86, z + .78, .13, .05, .13, '#c4281b'); m.cube('cab', .86, 1.86, z + .66, .06, .05, .2, '#dadada'); m.cube('cab', 1.2, 1.9, z + .55, .24, .16, .1, '#1b1f21');
    m.cube('cab', .0, 1.875, z + .8, .34, .006, .2, '#f0ede2'); m.hex('cab', [[-.46, 1.985, z + .03], [-.42, 1.985, z + .03], [-.42, 1.985, z + .0], [-.46, 1.985, z + .0], [-1.02, 2.3, z + .1], [-1.0, 2.28, z + .1], [-1.0, 2.28, z + .08], [-1.02, 2.3, z + .08]], '#0c0e0f');
    this.s1 = tex(640, 372, () => {}, false); this.s2 = tex(540, 372, () => {}, false); const mk = o => { const e = mat(o); e.base = { lit: o.lit, em: o.em || 0, inside: 1 }; this.lum.push(e); return e; }; this.cabM = mk({ lit: .5 }); this.cabM.base.cab = 1; const ms = { cab: this.cabM, scr1: mk({ map: this.s1, lit: .1, em: .85 }), scr2: mk({ map: this.s2, lit: .1, em: .85 }) };
    for (const k in m.b) g.add(new T3.Mesh(Mesher.geom(m.b[k]), ms[k]));
    const h = new Mesher(null); h.cube('cab', 0, 0, 0, .05, .2, .05, '#8b9295'); h.cube('cab', 0, .19, 0, .22, .055, .06, '#111416'); h.cube('cab', 0, .22, 0, .05, .05, .07, '#b43324'); this.lever = new T3.Mesh(Mesher.geom(h.b.cab), this.cabM); this.lever.position.set(.72, 1.87, z + .76); g.add(this.lever); this.cars[0].g.add(g); g.visible = false;
  }
  screens(o) { // 운전대 화면
    const g = this.s1.g, W = 640, H = 372, A = v => (Math.PI * .8) + v / 100 * Math.PI * 1.4; g.fillStyle = '#0a0f12'; g.fillRect(0, 0, W, H); g.lineWidth = 14; g.strokeStyle = '#28343a'; g.beginPath(); g.arc(215, 200, 150, A(0), A(100)); g.stroke(); g.strokeStyle = '#2fc26b'; g.beginPath(); g.arc(215, 200, 150, A(0), A(Math.min(o.lim, 100))); g.stroke(); g.strokeStyle = '#e5482f'; g.beginPath(); g.arc(215, 200, 150, A(Math.min(o.lim, 98)), A(100)); g.stroke();
    g.fillStyle = '#dfe7ea'; g.textAlign = 'center'; g.font = `500 21px ${FONT}`; for (let v = 0; v <= 100; v += 20) g.fillText(v, 215 + Math.cos(A(v)) * 118, 207 + Math.sin(A(v)) * 118); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(215, 200); g.lineTo(215 + Math.cos(A(o.v)) * 130, 200 + Math.sin(A(o.v)) * 130); g.stroke(); g.font = `700 60px ${FONT}`; g.fillText(Math.round(o.v), 215, 300); g.font = `500 20px ${FONT}`; g.fillText('km/h', 215, 328);
    g.fillStyle = o.over ? '#e5482f' : '#1c3f2c'; g.fillRect(410, 30, 205, 92); g.fillStyle = '#fff'; g.fillText('ATC 제한', 512, 58); g.font = `700 48px ${FONT}`; g.fillText(o.lim, 512, 108); g.fillStyle = '#18242a'; g.fillRect(410, 136, 205, 92); g.fillStyle = o.nc; g.font = `700 50px ${FONT}`; g.fillText(o.nt, 512, 200); g.fillStyle = o.auto ? '#2fc26b' : '#33424a'; g.fillRect(410, 242, 205, 50); g.fillStyle = '#fff'; g.font = `600 25px ${FONT}`; g.fillText(o.auto ? '자동 ATO' : '수동', 512, 276); g.fillStyle = o.door ? '#d99b14' : '#33424a'; g.fillRect(410, 304, 205, 50); g.fillStyle = '#fff'; g.fillText(o.door ? '출입문 열림' : '출입문 닫힘', 512, 338); this.s1.needsUpdate = true;
    const q = this.s2.g; q.fillStyle = '#0a0f12'; q.fillRect(0, 0, 540, 372); q.fillStyle = this.L.color; q.fillRect(0, 0, 540, 48); q.fillStyle = '#fff'; q.font = `700 26px ${FONT}`; q.textAlign = 'left'; q.fillText('운행 시각표', 18, 34); q.textAlign = 'right'; q.fillText(o.clock, 522, 34); o.rows.forEach((r, i) => { const y = 92 + i * 56; q.fillStyle = i === 0 ? '#fff' : '#8fa0a8'; q.font = `${i ? 500 : 700} 29px ${FONT}`; q.textAlign = 'left'; q.fillText(r[0], 18, y, 330); q.textAlign = 'right'; q.fillText(r[1], 522, y); }); this.s2.needsUpdate = true;
  }
  doors(side, v) { if (this.open[side] === v) return; this.open[side] = v; for (const c of this.cars) for (const l of [0, 1]) { c.d[side][l].position.z = (l ? 1 : -1) * .62 * v; c.d[side][l].position.x = -(side ? 1 : -1) * .012 * (v > 0 ? 1 : 0); } }
  place(s, x = 0, flip = 1) { // s: 앞머리 위치, flip=-1: 반대 방향 열차
    const t = this.t; this.cars.forEach((c, i) => { const cs = s - flip * (10 + 20 * i), xx = q => typeof x === 'function' ? x(q) : x, a = cs + 7 * flip, b = cs - 7 * flip; const P = t.pt(clamp(a, 0, t.len), xx(a), 0), Q = t.pt(clamp(b, 0, t.len), xx(b), 0); const f = V(P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]).normalize(), r = V(-f.z, 0, f.x).normalize(), u = r.clone().cross(f); c.g.position.set((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, (P[2] + Q[2]) / 2); c.g.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(r, u, f.clone().negate())); c.s = cs; });
  }
  light(out, lit) { for (const m of this.lum) { const u = m.uniforms, b = m.base; if (b.inside) { u.uOut.value = b.cab ? out * .45 : 0; u.uLit.value = b.cab ? .30 + .3 * lit : b.lit; } else { u.uOut.value = out; u.uLit.value = b.lit * lit; } } }
  dispose() { drop(this.root); this.lum.forEach(m => m.dispose()); [this.st, this.adT, this.led, this.s1, this.s2].forEach(e => e?.dispose()); }
}
window.Train = Train; window.PEOPLE = people; window.coat = coat;
})();
