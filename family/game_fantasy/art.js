// 모든 그림은 코드로 그린 도트 그래픽입니다. 나중에 이미지로 바꿀 때는 Art.* 함수만 교체하면 됩니다.

const Art = (() => {
  const INK = '#22161f';
  function pen(g) {
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const e = (cx, cy, rx, ry, c) => {
      g.fillStyle = c;
      for (let y = Math.ceil(-ry); y <= ry; y++) {
        const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + .01))));
        if (w > 0) g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1);
      }
    };
    const l = (x0, y0, x1, y1, c, t = 1) => {
      const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1));
      for (let i = 0; i <= n; i++) r(x0 + (x1 - x0) * i / n - (t - 1) / 2, y0 + (y1 - y0) * i / n - (t - 1) / 2, t, t, c);
    };
    const p = (pts, c) => {
      g.fillStyle = c;
      const ys = pts.map(q => q[1]);
      for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
        const xs = [];
        pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], m = y + .5; if ((a[1] <= m) !== (b[1] <= m)) xs.push(a[0] + (m - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); });
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) { const x0 = Math.round(xs[i]); g.fillRect(x0, y, Math.round(xs[i + 1]) - x0, 1); }
      }
    };
    return { g, r, e, l, p };
  }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  // 그린 뒤 바깥에 1px 외곽선을 두른다
  function mk(w, h, fn, line = INK) {
    const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
    fn(pen(g));
    if (line) {
      const d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 120;
      g.fillStyle = line;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
    }
    return c;
  }
  const cache = new Map();
  const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))).toString(16).padStart(2, '0')).join(''); };

  /* ---------- 사람 ---------- */
  const TIER = ['#a9764a', '#a9764a', '#8fa0ad', '#cfd8df', '#e9b93a', '#9fd8ee', '#fff0c0'];
  const BLADE = ['#b9bcc4', '#b9bcc4', '#d6e2ea', '#9fd0ea', '#ffd75e', '#a8ecff', '#fff3c4'];
  const POSE = {
    stand0: { arm: 35 }, stand1: { arm: 38, bob: 1 },
    walk0: { legs: [-4, 4], arm: 30 }, walk1: { legs: [-1, 1], arm: 40, bob: 1 }, walk2: { legs: [4, -4], arm: 50 }, walk3: { legs: [1, -1], arm: 40, bob: 1 },
    jump: { legs: [-4, 5], arm: -20, lift: 2 },
    atk0: { legs: [-3, 3], arm: -130, pull: 1 }, atk1: { legs: [-5, 5], arm: -25, lean: 2 }, atk2: { legs: [-5, 5], arm: 40, lean: 2 },
    climb0: { back: 1, legs: [-2, 2], climb: 0 }, climb1: { back: 1, legs: [-2, 2], climb: 1 },
  };
  // look: {cls, body, hair, w, helm, armor, boots, beard, robe, long, apron}
  function person(look, pose) {
    const key = 'P' + JSON.stringify(look) + pose;
    return memo(key, () => mk(72, 64, ({ r, e, l, p }) => {
      const s = POSE[pose], cx = 34 + (s.lean || 0), by = s.bob || 0, F = 60;
      const skin = '#f3c79d', skinD = '#d99e74', body = look.body, bodyD = shade(body, -.3), bodyL = shade(body, .22);
      const metal = look.armor ? TIER[look.armor] : null, hair = look.hair, hairL = shade(hair, .25), hairD = shade(hair, -.3);
      const [la, lb] = s.legs || [-1, 1];
      // 망토
      if (look.cls && !s.back) p([[cx - 6, 34 + by], [cx + 2, 34 + by], [cx - 6, 54], [cx - 15 - Math.abs(la), 52 + (la % 3)]], shade(body, -.4));
      // 다리
      const boot = look.boots ? shade(TIER[look.boots], -.25) : '#5a3b2a';
      if (look.robe) p([[cx - 7, 42 + by], [cx + 7, 42 + by], [cx + 9 + lb / 2, F - 2], [cx - 9 + la / 2, F - 2]], bodyD);
      for (const [dx, up] of [[la, la > 3 ? 2 : 0], [lb, lb > 3 ? 2 : 0]]) {
        const fx = cx + dx + (dx < 0 ? -3 : 1);
        if (!look.robe) l(cx + (dx < 0 ? -2 : 2), 46, fx + 1, F - 5 - up, '#4a3d52', 4);
        r(fx - 2, F - 5 - up, 6, 4, boot); r(fx - 2, F - 5 - up, 6, 1, shade(boot, .25));
      }
      // 몸통
      r(cx - 7, 34 + by, 14, 13, body); r(cx - 7, 34 + by, 3, 13, bodyD); r(cx + 3, 35 + by, 2, 8, bodyL);
      if (look.apron) r(cx - 3, 37 + by, 9, 13, '#d9c7a5');
      if (metal && look.armor > 1) { r(cx - 5, 35 + by, 11, 7, metal); r(cx - 5, 35 + by, 3, 7, shade(metal, -.3)); r(cx + 3, 35 + by, 2, 3, shade(metal, .5)); }
      r(cx - 7, 44 + by, 14, 2, '#4a2f22'); r(cx + 1, 44 + by, 3, 2, '#e9c04a');
      // 뒤로 늘어진 머리
      if (look.long && !s.back) e(cx - 7, 30 + by, 5, 10, hairD);
      // 머리
      const hy = 22 + by;
      e(cx, hy, 12, 11, hairD);
      if (!s.back) {
        e(cx + 2, hy + 2, 10, 8.5, skin); r(cx - 6, hy + 8, 13, 2, skinD);
        r(cx + 2, hy + 1, 2, 5, INK); r(cx + 8, hy + 1, 2, 5, INK); r(cx + 2, hy + 1, 1, 2, '#fff'); r(cx + 8, hy + 1, 1, 2, '#fff');
        r(cx - 1, hy + 6, 2, 1, '#ef9f8a'); r(cx + 10, hy + 6, 1, 1, '#ef9f8a'); r(cx + 5, hy + 7, 3, 1, '#a35a4a');
        p([[cx - 12, hy + 3], [cx - 11, hy - 7], [cx - 3, hy - 12], [cx + 7, hy - 11], [cx + 13, hy - 3], [cx + 9, hy - 1], [cx + 7, hy - 4], [cx + 3, hy], [cx, hy - 4], [cx - 4, hy + 2], [cx - 7, hy + 5]], hair);
        l(cx - 5, hy - 8, cx + 3, hy - 10, hairL, 2);
        if (look.beard) { p([[cx - 4, hy + 5], [cx + 11, hy + 5], [cx + 7, hy + 18], [cx + 1, hy + 16]], hair); r(cx + 4, hy + 7, 4, 1, '#a35a4a'); }
      } else { e(cx, hy, 12, 11, hair); l(cx - 6, hy - 6, cx + 2, hy - 9, hairL, 2); }
      // 투구와 모자
      const h = look.helm;
      if (look.cls === 'mag' && h !== undefined) {
        const m = shade(body, -.1); p([[cx - 11, hy - 5], [cx + 11, hy - 5], [cx + 4, hy - 14], [cx - 6, hy - 21], [cx - 10, hy - 20], [cx - 5, hy - 14]], m);
        r(cx - 16, hy - 6, 32, 3, bodyL); r(cx - 9, hy - 8, 19, 2, TIER[h || 1]);
      } else if (look.cls === 'arc' && h !== undefined) {
        p([[cx - 13, hy + 7], [cx - 13, hy - 5], [cx - 4, hy - 13], [cx + 8, hy - 11], [cx + 13, hy - 4], [cx + 5, hy - 6], [cx - 4, hy - 2], [cx - 8, hy + 8]], body);
        l(cx - 5, hy - 10, cx + 6, hy - 9, bodyL, 1); r(cx - 9, hy + 5, 3, 3, TIER[h || 1]); l(cx - 6, hy - 9, cx - 14, hy - 18, '#e8e3d6', 2);
      } else if (h) {
        const m = TIER[h]; p([[cx - 13, hy + 1], [cx - 12, hy - 7], [cx - 4, hy - 13], [cx + 5, hy - 13], [cx + 12, hy - 7], [cx + 13, hy - 2]], m);
        r(cx - 13, hy - 3, 27, 2, shade(m, -.35)); l(cx, hy - 11, cx + 6, hy - 9, shade(m, .5), 2);
        if (h > 2) { r(cx + 5, hy - 2, 2, 6, m); p([[cx - 3, hy - 13], [cx + 2, hy - 13], [cx - 5, hy - 20], [cx - 12, hy - 16]], look.cls ? '#c4262f' : '#e9e6df'); }
      }
      // 무기와 팔
      if (s.back) {
        for (const d of [-1, 1]) { const u = (d > 0) === !!s.climb ? 6 : 0; l(cx + d * 7, 37, cx + d * 4, 30 - u, body, 4); r(cx + d * 4 - 2, 27 - u, 4, 4, skin); }
        return;
      }
      const a = s.arm * Math.PI / 180, sx = cx - 1, sy = 38 + by, hx = sx + Math.cos(a) * 9 + 2, hyy = sy + Math.sin(a) * 8;
      const T = look.w || 0, bl = BLADE[T];
      const at = (d, off = 0, k = a - .5) => [hx + Math.cos(k) * d - Math.sin(k) * off, hyy + Math.sin(k) * d + Math.cos(k) * off];
      if (look.cls === 'war') {
        const k = s.arm > 0 && !s.lean ? -.95 : a, L = 20 + T * 1.5, W = T > 2 ? 5 : 4;
        l(...at(3, 0, k), ...at(L, 0, k), bl, W); l(...at(4, -1, k), ...at(L - 2, -1, k), shade(bl, .6), 1); l(...at(L, 0, k), ...at(L + 3, 0, k), bl, 2);
        l(...at(3, -4, k), ...at(3, 4, k), T > 3 ? '#c4262f' : '#8a5a2c', 2); l(...at(-3, 0, k), ...at(2, 0, k), '#5a3322', 2);
      } else if (look.cls === 'mag') {
        const k = s.lean ? -.5 : -1.35, orb = ['#7fd6f0', '#7fd6f0', '#8df0d0', '#c9a2ff', '#ffe07a', '#c8f6ff', '#ffb0c8'][T];
        l(...at(-15, 0, k), ...at(15, 0, k), '#7a4e2c', 2); const [ox, oy] = at(18, 0, k); e(ox, oy, 5, 5, shade(orb, -.35)); e(ox, oy, 3.6, 3.6, orb); r(ox - 2, oy - 2, 2, 2, '#fff');
      } else if (look.cls === 'arc') {
        const bx = hx + (s.lean || s.pull ? 5 : 2), oy = s.pull || s.lean ? sy - 1 : hyy, wd = ['#8a5a2c', '#8a5a2c', '#b5803e', '#9fb2c2', '#e9b93a', '#8fd4ec', '#ffe9a8'][T];
        l(bx, oy - 13, bx + 5, oy - 6, wd, 2); l(bx + 5, oy - 6, bx + 5, oy + 6, wd, 2); l(bx + 5, oy + 6, bx, oy + 13, wd, 2);
        const q = s.pull ? bx - 8 : bx; l(bx, oy - 13, q, oy, '#f2ecdf'); l(q, oy, bx, oy + 13, '#f2ecdf');
        if (s.pull) { l(q, oy, bx + 11, oy, '#e8e3d6'); r(bx + 10, oy - 1, 3, 3, '#b9bcc4'); }
      }
      l(sx, sy, hx, hyy, bodyD, 5); l(sx, sy - 1, hx, hyy - 1, body, 3); e(hx, hyy, 2.6, 2.6, skin);
      if (metal && look.armor > 1) { e(sx, sy - 1, 4, 3.5, metal); r(sx - 1, sy - 3, 2, 1, shade(metal, .6)); }
    }));
  }

  /* ---------- 몬스터 ---------- */
  const mobArt = {
    blob: f => mk(40, 34, ({ r, e, l }) => {
      const q = f ? 2 : 0; e(20, 23 + q / 2, 14 + q, 10 - q, '#3f8a4c'); e(19, 21 + q, 12 + q, 8 - q, '#69b85a'); e(14, 17 + q, 4, 2.5, '#b5e08a');
      r(9, 29, 22, 2, '#2f6a45'); l(21, 13 + q, 23, 6 + q, '#2f6a45', 2); e(27, 6 + q, 5, 2.5, '#8fd05a'); e(19, 5 + q, 3.5, 2, '#b5e08a');
      r(17, 20 + q, 3, 5, INK); r(26, 20 + q, 3, 5, INK); r(17, 20 + q, 1, 2, '#fff'); r(26, 20 + q, 1, 2, '#fff'); r(21, 26, 4, 1, INK); r(8, 25, 4, 2, '#4f9a4c'); r(12, 27, 3, 2, '#8fd05a');
    }),
    rabbit: f => mk(42, 44, ({ r, e, l, p }) => {
      const j = f ? 2 : 0; p([[15, 16], [10, 3 + j], [14, 2 + j], [20, 14]], '#c9a27a'); p([[21, 14], [19, 1 + j], [23, 1 + j], [26, 14]], '#e2c19a'); l(21, 4 + j, 23, 12, '#e79a94', 1);
      e(17, 32, 11, 9, '#c9a27a'); e(16, 30, 9, 6, '#e2c19a'); e(6, 32, 4, 4, '#fff4e2'); e(24, 20, 10, 9, '#e2c19a'); e(27, 24, 7, 4.5, '#fff4e2');
      p([[25, 13], [30, 13], [33, 2]], '#f2e6a8'); l(28, 10, 31, 9, '#c79d3e'); r(26, 18, 3, 4, INK); r(26, 18, 1, 2, '#fff'); r(33, 22, 2, 2, '#d4606a');
      l(18, 38, 26 + j, 41 - j, '#c9a27a', 4); l(12, 38, 6 - j, 41 - j, '#a88058', 4);
    }),
    goblin: f => mk(50, 50, ({ r, e, l, p }) => {
      const d = f ? 3 : 0; l(21, 38, 18 - d, 46, '#4c5a2a', 5); l(27, 38, 30 + d, 46, '#5f7034', 5); r(14 - d, 45, 7, 3, '#5a3b2a'); r(28 + d, 45, 7, 3, '#5a3b2a');
      r(17, 28, 14, 13, '#8a4a2c'); r(17, 28, 4, 13, '#6a3620'); r(17, 38, 14, 2, '#3a2418');
      p([[14, 20], [2, 14], [13, 25]], '#6f9a3a'); p([[34, 20], [46, 14], [35, 25]], '#8fbf4a'); e(25, 20, 11, 9.5, '#8fbf4a'); e(20, 23, 6, 5, '#7aa840');
      p([[13, 17], [16, 8], [27, 6], [36, 12], [37, 18], [25, 15]], '#a3322c'); l(18, 10, 27, 8, '#cf5a48', 2);
      r(24, 18, 4, 4, '#ffe87a'); r(31, 18, 4, 4, '#ffe87a'); r(26, 19, 2, 3, INK); r(33, 19, 2, 3, INK); r(23, 26, 10, 2, INK); r(24, 25, 2, 2, '#fff'); r(30, 25, 2, 2, '#fff');
      l(33, 33, 39, 28 - d, '#6b4426', 3); l(39, 28 - d, 43, 17 - d, '#7a5030', 5); e(43, 15 - d, 4, 5, '#93643c'); r(41, 12 - d, 2, 2, '#d8dde0'); r(44, 16 - d, 2, 2, '#d8dde0'); e(38, 30 - d, 3, 3, '#8fbf4a');
    }),
    bat: f => mk(54, 40, ({ r, e, p }) => {
      const y = f ? 14 : 0, W = '#5a3f78', D = '#3f2b58';
      for (const s of [-1, 1]) p([[27 + s * 4, 18], [27 + s * 14, 6 + y], [27 + s * 25, 10 + y * 1.3], [27 + s * 21, 20 + y * .6], [27 + s * 15, 17 + y * .7], [27 + s * 10, 25 + y * .3], [27 + s * 4, 25]], s < 0 ? D : W);
      e(27, 21, 8, 9, '#7a5aa0'); e(27, 24, 5, 5, '#a88ac8'); p([[20, 14], [19, 5], [26, 12]], '#7a5aa0'); p([[34, 14], [35, 5], [28, 12]], '#7a5aa0');
      r(23, 17, 3, 3, '#ffdf5a'); r(29, 17, 3, 3, '#ffdf5a'); r(24, 23, 2, 3, '#fff'); r(29, 23, 2, 3, '#fff');
    }),
    skel: f => mk(56, 56, ({ r, e, l }) => {
      const B = '#e6dfcb', D = '#b3a88e', d = f ? 4 : 0; l(24, 38, 20 - d, 51, D, 3); l(29, 38, 33 + d, 51, B, 3); r(17 - d, 51, 7, 2, B); r(31 + d, 51, 7, 2, B);
      r(25, 26, 3, 13, D); for (const y of [27, 31, 35]) { r(20, y, 14, 2, B); r(20, y, 4, 2, D); } r(21, 38, 11, 3, B); r(20, 25, 13, 2, '#7a4a35');
      e(27, 15, 10, 9, B); r(21, 21, 13, 5, B); e(21, 15, 4, 7, D); r(24, 13, 4, 5, INK); r(31, 13, 4, 5, INK); r(25, 15, 2, 2, '#ff6a4a'); r(32, 15, 2, 2, '#ff6a4a'); for (const x of [25, 28, 31]) r(x, 22, 1, 3, INK);
      e(26, 8, 11, 4, '#7d6a58'); r(15, 9, 23, 2, '#5c4a3c'); l(33, 28, 40, 31 - d / 2, B, 2); l(40, 34 - d, 47, 13 - d, '#a58f7c', 3); l(41, 33 - d, 47, 14 - d, '#d2c4b2', 1); l(36, 30 - d, 45, 33 - d, '#6a4630', 2); l(20, 28, 14, 35, D, 2);
    }),
    knight: f => mk(60, 60, ({ r, e, l, p }) => {
      const j = f ? 2 : 0; p([[20, 34], [40, 34], [38, 46], [32, 52 + j], [28, 47], [21, 56 - j], [16, 49]], '#4fb7b0'); p([[23, 34], [36, 34], [33, 45], [25, 48]], '#9ff0e0');
      p([[17, 24], [43, 24], [40, 40], [20, 40]], '#56657a'); p([[29, 24], [41, 24], [38, 39], [30, 39]], '#8294a8'); r(29, 25, 2, 14, '#d5b34a'); e(17, 26, 6, 5, '#56657a'); e(43, 26, 6, 5, '#93a6ba');
      e(30, 14, 10, 11, '#6d7f94'); e(33, 12, 6, 8, '#93a6ba'); r(23, 14, 18, 3, '#122a30'); r(32, 14, 3, 3, '#9ffff0'); r(37, 14, 3, 3, '#9ffff0'); r(30, 17, 2, 7, '#3c4858'); p([[28, 4], [32, 3], [22, 0], [12, 8], [14, 14]], '#2f8f8a');
      l(46, 30, 50, 34 - j, '#93a6ba', 4); l(50, 48 - j, 50, 10 - j, '#6a5a4a', 2); p([[47, 13 - j], [54, 13 - j], [50, 1 - j]], '#c8f5ee');
    }),
    boss: f => mk(150, 124, ({ r, e, l, p }) => {
      // f: 0 대기, 1 걷기, 2 들어올리기, 3 내려치기
      const R = '#8a4a2c', RD = '#5c2f22', RL = '#c07a44', S = '#6f6a72', d = f === 1 ? 5 : 0;
      p([[42, 40], [66, 36], [58, 108], [40, 116], [28, 112], [24, 90]], '#5a1722'); p([[48, 44], [60, 40], [52, 104], [42, 110]], '#7d2230');
      for (const [x, k] of [[56 - d, RD], [78 + d, R]]) { l(x + 4, 86, x + 4, 114, S, 9); p([[x - 4, 90], [x + 13, 90], [x + 10, 108], [x - 2, 108]], k); r(x - 6, 112, 22, 7, k); r(x - 6, 112, 22, 2, RL); }
      p([[44, 46], [98, 46], [90, 80], [94, 92], [48, 92], [52, 80]], RD); p([[64, 46], [97, 46], [89, 80], [92, 91], [66, 91]], R); p([[84, 48], [95, 48], [87, 76], [82, 76]], RL);
      r(50, 78, 42, 5, '#3a2020'); e(71, 80, 5, 5, '#d8a83a'); e(71, 80, 2.5, 2.5, '#ff5a2a'); for (const [x, y] of [[60, 60], [76, 66], [82, 56], [57, 70]]) r(x, y, 4, 2, '#b86a2a');
      e(44, 48, 14, 11, RD); e(46, 46, 11, 8, R); e(99, 48, 14, 11, R); e(101, 45, 10, 6, RL); p([[34, 40], [44, 38], [36, 26]], S); p([[98, 38], [110, 40], [108, 26]], '#8f8a94');
      p([[58, 16], [88, 16], [90, 34], [80, 46], [64, 46], [56, 34]], S); p([[74, 16], [88, 16], [90, 34], [80, 45], [75, 45]], '#97929c'); r(60, 26, 28, 5, '#160c10'); r(68, 27, 5, 3, '#ff6a2a'); r(79, 27, 5, 3, '#ff6a2a'); r(75, 31, 2, 13, '#3c3840'); for (const x of [66, 70, 80, 84]) r(x, 36, 2, 6, '#3c3840');
      p([[56, 18], [54, 2], [62, 10], [67, -1], [73, 9], [80, -1], [84, 10], [92, 2], [90, 18]], '#d8a83a'); r(56, 15, 34, 4, '#a87420'); r(71, 11, 4, 4, '#c4262f'); l(58, 6, 60, 13, '#ffe08a', 1);
      const [hx, hy, a] = f === 2 ? [108, 22, -1.9] : f === 3 ? [118, 82, .35] : [114, 76 + d / 2, -1.15];
      l(101, 50, hx, hy, RD, 10); l(101, 49, hx, hy - 1, R, 6);
      const q = (t, o = 0) => [hx + Math.cos(a) * t - Math.sin(a) * o, hy + Math.sin(a) * t + Math.cos(a) * o], L = f === 3 ? 30 : 62;
      l(...q(-10), ...q(6), '#3a2020', 4); l(...q(8), ...q(L), '#8d7f78', 10); l(...q(8, -2), ...q(L - 2, -2), '#c9bdb2', 4); l(...q(7, -10), ...q(7, 10), '#d8a83a', 4); for (const t of [18, 27]) r(...q(t, 2), 4, 3, '#a35a2c'); e(hx, hy, 6, 6, S);
      l(42, 52, 36, 74, RD, 9); e(36, 76, 6, 6, S);
    }),
  };
  Object.assign(mobArt, {
    toad: f => mk(52, 40, ({ r, e, l }) => { const q = f ? 3 : 0; e(12, 32, 8, 5, '#4a6a3a'); e(39, 32, 8, 5, '#5f8648'); e(25, 25 + q / 2, 18, 11 - q / 2, '#6f9450'); e(24, 21 + q, 14, 7, '#8fb562'); e(28, 30, 13, 5, '#dcd9a0'); for (const [x, y] of [[13, 20], [19, 17], [16, 26], [38, 24]]) e(x, y + q / 2, 2.5, 2, '#a5583e'); e(22, 12 + q, 5, 5, '#8fb562'); e(36, 12 + q, 5, 5, '#8fb562'); e(23, 12 + q, 3, 3, '#ffd84a'); e(37, 12 + q, 3, 3, '#ffd84a'); r(23, 11 + q, 2, 3, INK); r(37, 11 + q, 2, 3, INK); l(20, 26, 42, 25, '#3a4a2a'); r(8, 36, 9, 2, '#4a6a3a'); r(35, 36, 11, 2, '#5f8648'); }),
    wisp: f => mk(36, 46, ({ r, e, l, p }) => { const j = f ? 2 : 0; p([[18 - j, 1], [27, 18], [18, 22], [8, 17]], '#3fae9a'); e(18, 24, 12, 12, '#3fae9a'); e(18, 26, 9, 9, '#8ff0c8'); e(18, 28, 6, 6, '#f2ffd8'); r(13, 23, 3, 5, INK); r(21, 23, 3, 5, INK); r(17, 31, 3, 2, INK); r(10, 37, 16, 3, '#6a4a2c'); r(12, 40, 12, 2, '#4a3220'); l(9, 38, 6, 30, '#6a4a2c'); l(27, 38, 30, 30, '#6a4a2c'); }),
    wolf: f => mk(62, 44, ({ r, e, l, p }) => { const d = f ? 5 : -2; p([[12, 20], [1, 12 + (f ? 3 : 0)], [3, 24], [14, 28]], '#8fa6bd'); for (const [x, k, c] of [[17, d, '#7188a2'], [23, -d, '#a9bdd0'], [37, d, '#7188a2'], [42, -d, '#c4d4e2']]) { l(x, 28, x + k, 39, c, 4); r(x + k - 2, 38, 6, 3, '#e8f1f8'); } e(26, 23, 16, 8, '#8fa6bd'); e(28, 20, 14, 5, '#c4d4e2'); e(39, 21, 8, 9, '#c4d4e2'); p([[38, 8], [40, 0], [46, 7]], '#8fa6bd'); p([[45, 8], [50, 1], [52, 10]], '#c4d4e2'); e(46, 14, 8, 7, '#c4d4e2'); p([[50, 12], [60, 16], [59, 20], [48, 20]], '#e8f1f8'); r(58, 15, 3, 3, INK); r(48, 11, 4, 3, '#ff5a4a'); r(52, 20, 2, 3, '#fff'); r(56, 20, 2, 2, '#fff'); }),
    frost: f => mk(50, 54, ({ r, e, l, p }) => { const j = f ? 2 : 0; p([[25, 1 + j], [33, 12], [30, 20], [20, 20], [16, 11]], '#8fd4f0'); p([[25, 1 + j], [33, 12], [30, 20], [25, 19]], '#c8f0ff'); p([[12, 20], [38, 20], [34, 40], [25, 51], [16, 40]], '#5aa6d0'); p([[26, 20], [38, 20], [34, 40], [26, 48]], '#9fdcf5'); p([[7, 18 + j], [13, 24], [9, 38], [2, 30 + j]], '#5aa6d0'); p([[42, 18 - j], [48, 30 - j], [42, 40], [37, 25]], '#c8f0ff'); e(25, 30, 4, 4, '#fff'); r(20, 11, 3, 4, '#173a52'); r(27, 11, 3, 4, '#173a52'); l(16, 24, 22, 30, '#c8f0ff'); }),
    rust: f => mk(58, 58, ({ r, e, l, p }) => { const d = f ? 4 : 0; for (const [x, c] of [[23 - d, '#5c2f22'], [31 + d, '#8a4a2c']]) { l(27, 38, x + 1, 51, c, 6); r(x - 3, 52, 9, 3, c); } p([[17, 24], [39, 24], [36, 42], [20, 42]], '#8a4a2c'); p([[29, 24], [39, 24], [36, 42], [30, 42]], '#b56a3c'); r(22, 30, 4, 2, '#d98a4a'); r(31, 35, 3, 2, '#5c2f22'); e(17, 26, 6, 5, '#5c2f22'); e(39, 26, 6, 5, '#b56a3c'); e(28, 14, 10, 11, '#8a4a2c'); e(31, 12, 7, 8, '#b56a3c'); r(22, 14, 17, 4, '#1b0d10'); r(30, 15, 3, 2, '#ff8a3a'); r(35, 15, 3, 2, '#ff8a3a'); p([[25, 4], [29, 4], [18, 0], [9, 7], [13, 10]], '#7d2230'); l(41, 30, 46, 34 - d, '#b56a3c', 4); l(46, 40 - d, 50, 8 - d, '#8d7f78', 4); l(47, 38 - d, 51, 9 - d, '#d9cdc2'); l(41, 34 - d, 50, 36 - d, '#5a3322', 2); p([[8, 26], [20, 26], [19, 40], [14, 45], [9, 40]], '#6f6a72'); p([[14, 28], [18, 28], [17, 39], [14, 42]], '#a35a2c'); }),
    imp: f => mk(48, 42, ({ r, e, l, p }) => { const y = f ? 7 : 0; p([[18, 20], [4, 8 + y], [3, 20 + y], [10, 24]], '#7a1f1a'); p([[29, 20], [44, 8 + y], [45, 20 + y], [37, 24]], '#a8322a'); e(24, 27, 8, 9, '#c9452a'); e(25, 29, 5, 6, '#ff9a3a'); l(20, 34, 17, 40, '#7a1f1a', 3); l(28, 34, 31, 40, '#c9452a', 3); e(25, 14, 10, 9, '#c9452a'); e(28, 16, 6, 5, '#ec6a35'); p([[17, 9], [14, 0], [22, 6]], '#3a1a1c'); p([[29, 6], [36, 0], [34, 10]], '#3a1a1c'); r(24, 12, 4, 4, '#ffe87a'); r(30, 12, 4, 4, '#ffe87a'); r(26, 13, 2, 3, INK); r(32, 13, 2, 3, INK); r(25, 19, 8, 2, INK); r(26, 19, 2, 2, '#fff'); r(30, 19, 2, 2, '#fff'); }),
    belian: f => mk(120, 124, ({ r, e, l, p }) => {
      const j = f === 1 ? 3 : 0, up = f >= 2; p([[38, 44], [74, 44], [90, 116 - j], [74, 110], [62, 121], [48, 111], [32, 120 - j], [22, 112]], '#1d1828'); p([[56, 44], [74, 44], [90, 116 - j], [74, 110], [62, 118]], '#33294a'); p([[58, 46], [66, 46], [70, 108], [58, 112]], '#5a3f86');
      for (const [x, y] of [[62, 60], [64, 76], [65, 92]]) e(x, y, 2, 2, '#c58aff'); p([[28, 52], [44, 38], [58, 46], [72, 38], [88, 52], [74, 58], [58, 54], [42, 58]], '#2a2138'); p([[60, 46], [72, 38], [88, 52], [74, 58]], '#463764');
      e(58, 26, 15, 17, '#15111e'); e(61, 28, 10, 12, '#d8cfe0'); e(57, 30, 6, 9, '#a99cb8'); r(58, 27, 4, 3, '#b04aff'); r(66, 27, 4, 3, '#b04aff'); l(60, 36, 69, 35, '#5a2a4a', 1); p([[44, 28], [46, 12], [58, 5], [72, 10], [76, 24], [68, 18], [58, 16], [50, 24], [48, 40]], '#20182c'); p([[48, 10], [42, -2], [55, 6]], '#5a3f86'); p([[62, 6], [74, -3], [71, 10]], '#5a3f86');
      const [hx, hy] = up ? [96, 32] : [94, 66]; l(80, 52, hx, hy, '#33294a', 9); e(hx, hy, 4, 4, '#d8cfe0'); const ty = up ? 6 : 30; l(hx, hy + 38, hx, ty + 8, '#6a5a4a', 3); e(hx, ty + 2, 9, 9, '#5a1f9a'); e(hx, ty + 2, 6, 6, '#b04aff'); e(hx - 2, ty, 2.5, 2.5, '#f4dcff'); l(36, 54, 26, 76, '#1d1828', 8); e(25, 78, 4, 4, '#a99cb8'); e(20, 88, 5, 5, up ? '#ff6ad0' : '#7ae0ff'); e(14, 74, 4, 4, '#8fd0ff'); e(28, 96, 4, 4, '#d8f6ff');
    }),
  });
  const ALIAS = { chief: 'goblin', toadking: 'toad', keeper: 'knight', giant: 'frost' };
  const stone = () => memo('stone', () => mk(44, 60, ({ r, e, l, p }) => { r(6, 52, 32, 6, '#6f6a78'); p([[10, 53], [8, 20], [16, 4], [28, 3], [36, 18], [35, 53]], '#8f8b98'); p([[24, 3], [28, 3], [36, 18], [35, 53], [27, 53]], '#6f6a78'); p([[10, 53], [8, 20], [16, 4], [18, 5], [13, 21], [14, 53]], '#bdb9c6'); e(22, 24, 7, 7, '#2f8fd0'); e(22, 24, 4, 4, '#a8f0ff'); l(22, 34, 22, 46, '#6fd0ff', 2); l(17, 40, 27, 40, '#6fd0ff', 2); }));
  const mob = (id0, f, id = ALIAS[id0] || id0) => memo('M' + id + f, () => mobArt[id](f));
  const white = c => { if (!c._w) { const n = canvas(c.width, c.height), g = n.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, n.width, n.height); c._w = n; } return c._w; };

  /* ---------- 아이콘 ---------- */
  function icon(id) {
    return memo('I' + id, () => mk(24, 24, ({ r, e, l, p }) => {
      const t = +id.slice(-1) || 1, m = TIER[t], b = id.replace(/\d$/, '');
      const pot = (c, big) => { r(10, 3, 5, 3, '#a9764a'); r(10, 6, 5, 4, '#dfeaf0'); e(12, 15, big ? 8 : 6, big ? 7 : 6, '#dfeaf0'); e(12, 16, big ? 7 : 5, big ? 5 : 4, c); r(8, 13, 2, 3, '#fff'); };
      const D = {
        hp: () => pot('#d8323c', t > 1), mp: () => pot('#3a6fe0', t > 1),
        scroll: () => { r(5, 6, 14, 12, '#f0e2b8'); r(3, 4, 18, 3, '#cdb27a'); r(3, 17, 18, 3, '#cdb27a'); for (const y of [9, 12, 15]) r(8, y, 8, 1, '#8a5a3c'); },
        moss: () => { e(12, 14, 8, 5, '#4f8a3c'); e(10, 12, 4, 3, '#8fc05a'); e(16, 13, 3, 2, '#8fc05a'); }, fang: () => p([[7, 4], [16, 4], [13, 20]], '#f4efe2'),
        badge: () => { e(12, 12, 8, 8, '#a3322c'); p([[12, 6], [17, 15], [7, 15]], '#8fbf4a'); }, horn: () => { p([[6, 19], [14, 19], [18, 3]], '#f2e6a8'); l(9, 15, 15, 14, '#c79d3e'); l(12, 10, 17, 9, '#c79d3e'); },
        bone: () => { l(7, 17, 17, 7, '#e6dfcb', 4); e(6, 16, 3, 3, '#e6dfcb'); e(8, 19, 3, 3, '#e6dfcb'); e(16, 5, 3, 3, '#e6dfcb'); e(18, 8, 3, 3, '#e6dfcb'); },
        sap: () => { p([[12, 2], [18, 13], [12, 21], [6, 13]], '#c98a1e'); e(12, 15, 5, 5, '#ffcf4a'); r(10, 12, 2, 3, '#fff'); }, page: () => { p([[5, 3], [17, 2], [20, 19], [7, 21]], '#ece4c8'); for (const y of [7, 11, 15]) l(8, y, 16, y - 1, '#6a7a9a'); },
        mail: () => { for (const [x, y] of [[7, 7], [15, 7], [11, 13], [19, 13], [7, 18], [15, 19]]) { e(x, y, 4, 4, '#8fd8d0'); e(x, y, 2, 2, '#1f3a44'); } }, pelt: () => { p([[4, 4], [9, 7], [15, 7], [20, 4], [18, 12], [21, 20], [12, 17], [3, 20], [6, 12]], '#a9bdd0'); l(12, 8, 12, 16, '#e8f1f8', 3); },
        ice: () => { p([[12, 1], [19, 9], [16, 21], [8, 21], [5, 9]], '#7fcdf0'); p([[12, 1], [19, 9], [16, 21], [12, 20]], '#d8f6ff'); }, letter: () => { r(3, 6, 18, 13, '#f0e6d0'); l(3, 6, 12, 13, '#a99a80'); l(21, 6, 12, 13, '#a99a80'); e(12, 13, 3, 3, '#a35a2c'); }, ember: () => { e(12, 15, 7, 6, '#7a1f1a'); e(12, 14, 5, 4, '#ff7a2a'); p([[8, 12], [12, 1], [16, 12]], '#ffb04a'); e(12, 14, 2, 2, '#fff2a0'); },
        quake: () => { p([[1, 19], [8, 13], [11, 17], [15, 9], [22, 20], [22, 23], [1, 23]], '#8a5a3c'); p([[12, 1], [16, 1], [14, 12]], '#ffe45a'); l(4, 10, 7, 5, '#ff9a4a', 2); l(20, 10, 18, 4, '#ff9a4a', 2); }, meteor: () => { l(3, 2, 12, 12, '#ffcf6a', 4); l(8, 1, 15, 10, '#ff8a3a', 3); e(15, 16, 6, 6, '#8a3a2a'); e(14, 15, 3, 3, '#ff9a4a'); }, phoenix: () => { p([[1, 5], [11, 10], [16, 2], [16, 10], [23, 12], [16, 14], [16, 22], [11, 14], [1, 19], [6, 12]], '#ff6a2a'); p([[8, 11], [20, 12], [8, 14]], '#ffe27a'); r(18, 11, 2, 2, INK); },
        key: () => { e(7, 8, 5, 5, '#e9b93a'); e(7, 8, 2, 2, INK); l(10, 11, 19, 20, '#e9b93a', 3); l(16, 20, 19, 17, '#e9b93a', 2); },
        sword: () => { l(9, 15, 19, 4, BLADE[t], 4); l(9, 14, 19, 3, '#fff', 1); l(5, 12, 12, 19, '#8a5a2c', 2); l(3, 21, 8, 16, '#5a3322', 3); },
        staff: () => { l(5, 20, 15, 8, '#7a4e2c', 3); e(17, 6, 5, 5, ['', '#7fd6f0', '#8df0d0', '#c9a2ff', '#ffe07a', '#c8f6ff', '#ffb0c8'][t]); r(15, 4, 2, 2, '#fff'); },
        bow: () => { const w = ['', '#8a5a2c', '#b5803e', '#9fb2c2', '#e9b93a', '#8fd4ec', '#ffe9a8'][t]; l(6, 3, 17, 7, w, 3); l(17, 7, 20, 18, w, 3); l(6, 3, 20, 19, '#f2ecdf'); l(5, 18, 17, 8, '#c9a27a', 1); },
        helm: () => { p([[4, 16], [5, 9], [10, 4], [15, 4], [19, 9], [20, 16]], m); r(3, 15, 18, 3, shade(m, -.35)); l(8, 8, 12, 6, shade(m, .6), 2); },
        armor: () => { p([[3, 5], [8, 3], [12, 6], [16, 3], [21, 5], [20, 11], [17, 11], [17, 21], [7, 21], [7, 11], [4, 11]], m); r(7, 15, 10, 2, '#4a2f22'); l(9, 8, 9, 13, shade(m, .6), 2); },
        boots: () => { p([[6, 3], [13, 3], [13, 13], [20, 16], [20, 20], [6, 20]], shade(m, -.15)); r(6, 18, 14, 2, '#4a2f22'); r(6, 4, 7, 2, shade(m, .4)); },
        ring: () => { e(12, 15, 7, 7, m); e(12, 15, 4, 4, '#4a2f3a'); p([[8, 6], [12, 2], [16, 6], [12, 10]], ['', '#d8323c', '#5ac8d8', '#7fd68a', '#ff6a2a'][t]); },
        gold: () => { e(12, 13, 7, 7, '#c98a1e'); e(11, 12, 6, 6, '#f7cf4a'); r(10, 9, 2, 6, '#c98a1e'); },
        bash: () => { p([[4, 20], [18, 3], [21, 8], [9, 21]], '#ff8a5a'); l(6, 19, 19, 5, '#fff', 2); }, whirl: () => { e(12, 12, 9, 9, '#e9e6df'); e(13, 13, 6, 6, '#b3262e'); r(12, 2, 10, 5, '#7d2230'); },
        charge: () => { for (const y of [6, 12, 18]) l(2, y, 12, y, '#ffb27a', 2); p([[11, 3], [21, 12], [11, 21]], '#f2ecdf'); }, shout: () => { p([[3, 9], [9, 9], [16, 3], [16, 21], [9, 15], [3, 15]], '#f2c230'); l(19, 7, 21, 5, '#fff', 2); l(19, 12, 22, 12, '#fff', 2); l(19, 17, 21, 19, '#fff', 2); },
        fire: () => { e(14, 13, 7, 7, '#e0401f'); e(15, 13, 5, 5, '#ff9a2a'); e(16, 13, 2.5, 2.5, '#fff2a0'); l(2, 9, 9, 11, '#e0401f', 3); l(2, 17, 9, 15, '#ff9a2a', 2); },
        frost: () => { for (const [a, b] of [[12, 2], [3, 7], [3, 17]]) l(a, b, 24 - a, 24 - b, '#bdf0ff', 2); e(12, 12, 3, 3, '#fff'); }, blink: () => { e(7, 12, 5, 9, '#5a78e0'); e(17, 12, 5, 9, '#cfe0ff'); l(9, 12, 15, 12, '#fff', 2); },
        storm: () => { e(12, 7, 9, 4, '#8a94b8'); p([[13, 8], [7, 15], [11, 15], [8, 22], [17, 13], [13, 13], [16, 8]], '#ffe65a'); },
        double: () => { for (const y of [8, 16]) { l(3, y, 18, y, '#c9a27a', 2); p([[16, y - 4], [22, y], [16, y + 4]], '#e6eef2'); } }, pierce: () => { l(1, 12, 18, 12, '#8fe07a', 4); p([[14, 5], [23, 12], [14, 19]], '#f4fff0'); },
        rain: () => { for (const [x, y] of [[6, 4], [13, 1], [19, 5]]) { l(x + 2, y, x, y + 12, '#c9a27a', 2); p([[x - 3, y + 11], [x + 3, y + 11], [x - 1, y + 17]], '#e6eef2'); } }, wind: () => { l(3, 8, 16, 8, '#bff0c0', 2); l(16, 8, 18, 4, '#bff0c0', 2); l(3, 13, 21, 13, '#fff', 2); l(5, 18, 14, 18, '#bff0c0', 2); },
      };
      (D[b] || D.moss)();
    }));
  }
  const iconURL = id => memo('U' + id, () => icon(id).toDataURL());

  /* ---------- 배경 ---------- */
  function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  const THEME = {
    town: { sky: ['#6fb9dc', '#a9d8e4', '#e4efcf', '#f7e3b0'], top: '#7dbb4a', topL: '#b2dc6a', topD: '#4c8a3a', dirt: '#9a6a44', dirtD: '#6e4630', dirtL: '#bd8c5c' },
    forest: { sky: ['#3f8f8c', '#74b79a', '#b9d9a0', '#e2ecb4'], top: '#4f9a4c', topL: '#94cf62', topD: '#2c6b45', dirt: '#71563f', dirtD: '#4b382f', dirtL: '#92704f' },
    tomb: { sky: ['#1d1730', '#2b2145', '#3d2d5c', '#51406e'], top: '#8a84a0', topL: '#bdb8d0', topD: '#5c5674', dirt: '#4c4562', dirtD: '#332d48', dirtL: '#665e80', stone: 1 },
    keep: { sky: ['#3a0f1c', '#701c24', '#b8402a', '#ec8a3c'], top: '#8b6f68', topL: '#c0a090', topD: '#5c4444', dirt: '#5a4044', dirtD: '#3c272d', dirtL: '#78585a', stone: 1 },
  };
  THEME.swamp = { sky: ['#2f4a4a', '#4f6e5e', '#7f9470', '#b3b888'], top: '#6a7a3a', topL: '#a3ad58', topD: '#434f2c', dirt: '#4f4436', dirtD: '#332d28', dirtL: '#6a5c48' };
  THEME.snow = { sky: ['#5a86b8', '#8fb4d6', '#c0d8ea', '#eef3f5'], top: '#e4eef5', topL: '#ffffff', topD: '#a9c2d6', dirt: '#6c7a90', dirtD: '#4d5a70', dirtL: '#8d9cb2' };
  THEME.void = { sky: ['#0e0818', '#22103a', '#43185e', '#7a2a7e'], top: '#6a5a8a', topL: '#b08ad8', topD: '#3f3160', dirt: '#2f2446', dirtD: '#1c142e', dirtL: '#4a3a6a', stone: 1 };
  function sky(g, theme, w, h) { const c = THEME[theme].sky, n = 18; for (let i = 0; i < n; i++) { const t = i / (n - 1) * (c.length - 1), k = Math.min(c.length - 2, Math.floor(t)), f = t - k; const A = parseInt(c[k].slice(1), 16), B = parseInt(c[k + 1].slice(1), 16), m = s => Math.round((A >> s & 255) * (1 - f) + (B >> s & 255) * f); g.fillStyle = `rgb(${m(16)},${m(8)},${m(0)})`; g.fillRect(0, Math.floor(h * i / n), w, Math.ceil(h / n) + 1); } }
  // 반복되는 원경. LW 폭으로 이어지도록 가장자리에 걸친 것은 두 번 그린다.
  const LW = 960, LH = 420;
  const layer = (draw, seed) => { const c = canvas(LW, LH), P = pen(c.getContext('2d')), R = rng(seed); const twice = fn => { for (const o of [-LW, 0, LW]) { P.g.save(); P.g.translate(o, 0); fn(); P.g.restore(); } }; draw(P, R, twice); return c; };
  const ridge = (P, base, amp, seed, col, lit) => { for (let x = 0; x < LW; x += 2) { const a = x / LW * Math.PI * 2, f = t => Math.sin(a * 2 + seed + t) * .5 + Math.sin(a * 5 + seed * 2 + t) * .3 + Math.sin(a * 11 + seed) * .12, y = Math.round(base - f(0) * amp); P.r(x, y, 2, LH - y, col); if (lit) P.r(x, y, 2, 3 + (x % 6), lit); } };
  function castle(P, x, y, c, d, li) {
    const tower = (tx, w, h, roof) => { P.r(tx, y - h, w, h, c); P.r(tx + w * .6, y - h, w * .4, h, d); if (roof) P.p([[tx - 4, y - h], [tx + w + 4, y - h], [tx + w / 2, y - h - w * 1.3]], roof); else for (let i = 0; i < w; i += 8) P.r(tx + i, y - h - 5, 5, 5, c); P.r(tx + w * .35, y - h + 14, 4, 8, li); };
    P.r(x, y - 55, 150, 60, c); P.r(x, y - 55, 150, 4, li); for (let i = 0; i < 150; i += 10) P.r(x + i, y - 60, 6, 5, c);
    tower(x - 14, 30, 95, '#b0524a'); tower(x + 50, 42, 140, '#b0524a'); tower(x + 130, 30, 85, '#b0524a'); P.e(x + 71, y - 8, 11, 18, d);
    P.r(x + 70, y - 215, 2, 24, d); P.p([[x + 72, y - 215], [x + 92, y - 209], [x + 72, y - 203]], '#d8323c');
  }
  const layers = th => memo('L' + th, () => ({
    town: () => [
      [.08, layer((P, R, tw) => tw(() => { for (const [x, y, s] of [[120, 90, 1], [420, 50, 1.3], [760, 110, .9]]) { P.e(x, y, 46 * s, 9 * s, '#f3f7ea'); P.e(x - 16, y - 8 * s, 18 * s, 12 * s, '#fbfdf4'); P.e(x + 12, y - 11 * s, 22 * s, 15 * s, '#fffff8'); } }), 1)],
      [.15, layer(P => { ridge(P, 250, 50, 1, '#93bfc4', '#c4dfd8'); }, 2)],
      [.25, layer(P => { ridge(P, 310, 24, 4, '#7fb08a', '#a9cf96'); castle(P, 430, 305, '#c3cfc6', '#93a8a6', '#e8efdf'); }, 3)],
      [.45, layer((P, R, tw) => { ridge(P, 355, 14, 2, '#5f9a5a', '#8cc068'); const t = [...Array(16)].map(() => [R() * LW, 340 + R() * 24, 10 + R() * 10]); tw(() => t.forEach(([x, y, s]) => { P.e(x, y - s, s, s * 1.2, '#417d4a'); P.e(x - 3, y - s - 3, s * .6, s * .7, '#6aa856'); })); }, 7)]],
    forest: () => [
      [.1, layer((P, R, tw) => { ridge(P, 230, 30, 3, '#8fc3a0'); const t = [...Array(26)].map((_, i) => [i * 37 + R() * 20, 90 + R() * 70]); tw(() => t.forEach(([x, h]) => { for (let k = 0; k < 4; k++) P.p([[x, 260 - h + k * 18 - 30], [x + 16 + k * 4, 260 - h + k * 24 + 10], [x - 16 - k * 4, 260 - h + k * 24 + 10]], '#7ab592'); })); }, 11)],
      [.25, layer((P, R, tw) => { const t = [...Array(13)].map((_, i) => [i * 74 + R() * 30, 9 + R() * 8]); tw(() => t.forEach(([x, w]) => { P.r(x, 0, w, LH, '#5b9a80'); P.r(x, 0, w * .35, LH, '#79b592'); })); ridge(P, 340, 18, 5, '#4e8f74'); }, 5)],
      [.5, layer((P, R, tw) => { const t = [...Array(7)].map((_, i) => [i * 137 + R() * 40, 20 + R() * 12]); tw(() => t.forEach(([x, w]) => { P.p([[x, 0], [x + w, 0], [x + w + 14, LH], [x - 14, LH]], '#33705f'); P.r(x + 2, 0, w * .25, LH - 50, '#4a8c70'); P.e(x + w * .65, 200, 5, 9, '#27594f'); P.l(x + w, 120, x + w + 40, 80, '#33705f', 7); })); for (const [x, y, s] of [[60, 0, 60], [220, 10, 70], [400, 0, 60], [560, 14, 74], [740, 0, 64], [900, 10, 70]]) tw(() => { P.e(x, y, s * 1.5, s * .8, '#2f6f58'); P.e(x - 14, y - 12, s, s * .6, '#458a62'); }); ridge(P, 375, 12, 9, '#2f6a55', '#4a8c5c'); }, 8)]],
    tomb: () => [
      [.1, layer((P, R, tw) => { for (let x = 0; x < LW; x += 120) { P.r(x, 0, 26, LH, '#3a2f58'); P.r(x, 0, 7, LH, '#4d4070'); P.e(x + 73, 130, 47, 60, '#4d4070'); P.e(x + 73, 134, 41, 56, '#241c3a'); P.r(x + 32, 134, 82, LH, '#241c3a'); } P.e(550, 70, 26, 26, '#cfd4f0'); P.e(558, 66, 22, 22, '#241c3a'); }, 3)],
      [.3, layer((P, R, tw) => { for (let x = 40; x < LW; x += 240) { P.r(x, 0, 44, LH, '#4a3f68'); P.r(x, 0, 11, LH, '#665a8a'); P.r(x + 34, 0, 10, LH, '#382f52'); P.r(x - 8, 330, 60, 14, '#665a8a'); P.r(x - 8, 60, 60, 12, '#665a8a'); for (let y = 90; y < 330; y += 34) P.r(x, y, 44, 2, '#382f52'); P.r(x + 120, 340, 34, 60, '#554a76'); P.e(x + 137, 340, 17, 16, '#554a76'); P.r(x + 135, 342, 5, 26, '#7a6ea0'); P.r(x + 129, 349, 17, 5, '#7a6ea0'); P.r(x + 180, 300, 4, 80, '#2a2340'); P.e(x + 182, 292, 4, 7, '#ff9a3a'); P.e(x + 182, 294, 2, 4, '#fff0a0'); } ridge(P, 385, 8, 3, '#3d3458', '#544a76'); }, 4)]],
    keep: () => [
      [.08, layer(P => { P.e(480, 230, 74, 74, '#ffcf6a'); P.e(480, 230, 64, 64, '#ffe59a'); ridge(P, 280, 40, 2, '#8a2c2a', '#b8482f'); }, 1)],
      [.2, layer((P, R, tw) => { for (let x = 0; x < LW; x += 160) { const h = 120 + (x * 7 % 90); P.r(x, 330 - h, 60, h + 90, '#5a1e28'); P.r(x, 330 - h, 12, h + 90, '#7d2c2e'); for (let i = 0; i < 60; i += 14) P.r(x + i, 320 - h - (i * 3 % 9), 9, 12, '#5a1e28'); P.e(x + 34, 350 - h + 20, 7, 14, '#ec8a3c'); P.r(x + 60, 300, 100, 120, '#4c1822'); for (let i = 0; i < 100; i += 16) P.r(x + 60 + i, 292, 10, 9, '#4c1822'); } }, 2)],
      [.45, layer((P, R, tw) => { for (let x = 60; x < LW; x += 300) { P.r(x, 90 + x % 70, 40, 340, '#3f141f'); P.r(x, 90 + x % 70, 9, 340, '#6a2730'); P.p([[x + 40, 90 + x % 70], [x + 40, 130], [x + 150, 60], [x + 130, 40]], '#3f141f'); P.r(x + 90, 180, 34, 110, '#7d1f2c'); P.p([[x + 90, 290], [x + 124, 290], [x + 124, 310], [x + 107, 296], [x + 90, 312]], '#7d1f2c'); P.p([[x + 107, 205], [x + 118, 220], [x + 107, 238], [x + 96, 220]], '#d8a83a'); } ridge(P, 390, 7, 6, '#35111a', '#5a2028'); }, 6)]],
    swamp: () => [
      [.1, layer((P, R, tw) => { P.e(700, 90, 30, 30, '#e6e2b4'); ridge(P, 250, 26, 3, '#7d9474'); }, 3)],
      [.25, layer((P, R, tw) => { const t = [...Array(9)].map((_, i) => [i * 107 + R() * 40, 120 + R() * 80, 7 + R() * 6]); tw(() => t.forEach(([x, y, w]) => { P.p([[x, y], [x + w, y], [x + w * 1.8, LH], [x - w * .8, LH]], '#5d7860'); P.l(x + w / 2, y + 20, x + 46, y - 26, '#5d7860', 4); P.l(x + w / 2, y + 44, x - 38, y + 6, '#5d7860', 4); P.l(x + 30, y - 8, x + 50, y - 2, '#5d7860', 2); })); ridge(P, 335, 10, 5, '#56705a'); P.r(0, 352, LW, 26, '#8fa88a'); for (let i = 0; i < 40; i++) P.r(R() * LW, 354 + R() * 20, 20 + R() * 30, 1, '#b3c4a4'); }, 21)],
      [.5, layer((P, R, tw) => { const t = [...Array(5)].map((_, i) => [i * 192 + R() * 50, 18 + R() * 10]); tw(() => t.forEach(([x, w]) => { P.p([[x, 0], [x + w, 0], [x + w + 22, LH], [x - 22, LH]], '#334a42'); P.r(x + 3, 0, w * .25, LH - 40, '#47604f'); P.l(x + w, 90, x + w + 60, 40, '#334a42', 8); for (let k = 0; k < 4; k++) P.l(x + w + 14 + k * 13, 80 - k * 10, x + w + 14 + k * 13, 120 + k * 9 % 40, '#5f7a4c', 2); })); ridge(P, 382, 7, 9, '#2f423a', '#4a5f42'); for (let i = 0; i < 90; i++) { const x = R() * LW; P.l(x, 384, x + 3, 350 + R() * 20, '#4a5f42', 1); } }, 13)]],
    snow: () => [
      [.08, layer((P, R, tw) => { const m = [[100, 120, 190], [330, 70, 230], [610, 110, 200], [850, 60, 220]]; tw(() => m.forEach(([x, y, w]) => { P.p([[x, y], [x + w, 420], [x - w, 420]], '#9ab8d4'); P.p([[x, y], [x + w, 420], [x + w * .2, 420], [x + 12, y + 120]], '#7c9cbe'); P.p([[x, y], [x + 38, y + 62], [x + 18, y + 54], [x + 6, y + 76], [x - 14, y + 56], [x - 36, y + 66]], '#fbfdff'); })); }, 2)],
      [.2, layer((P, R, tw) => { ridge(P, 320, 26, 2, '#a8c3da', '#eaf3fa'); P.r(500, 210, 34, 100, '#7f93ac'); P.r(500, 210, 10, 100, '#a3b6cc'); P.p([[492, 212], [542, 212], [517, 176]], '#5f7a9a'); P.p([[499, 200], [517, 176], [535, 200], [517, 194]], '#f6fbff'); P.e(517, 236, 9, 13, '#3d4f68'); P.e(517, 238, 5, 6, '#e0b050'); }, 6)],
      [.45, layer((P, R, tw) => { const t = [...Array(17)].map((_, i) => [i * 56 + R() * 24, 50 + R() * 46]); tw(() => t.forEach(([x, h]) => { for (let k = 0; k < 4; k++) { const y = 380 - h * 1.5 + k * h * .32, w = 9 + k * 6; P.p([[x, y - 14], [x + w, y + h * .3], [x - w, y + h * .3]], '#4f7590'); P.p([[x, y - 14], [x + w * .5, y + 4], [x - w * .8, y + h * .22]], '#e4eff7'); } })); ridge(P, 380, 9, 5, '#c4d8e8', '#ffffff'); }, 19)]],
  })[th === 'void' ? 'tomb' : th]());

  /* ---------- 지형과 장식 ---------- */
  function tree(P, x, y, s, pal) { const [a, b, c] = pal; P.p([[x - 6 * s, y], [x - 3 * s, y - 40 * s], [x + 3 * s, y - 40 * s], [x + 8 * s, y]], '#6a4630'); P.r(x - 3 * s, y - 40 * s, 2 * s, 36 * s, '#93643c'); for (const [dx, dy, r] of [[-20, -52, 20], [20, -54, 20], [0, -72, 25]]) P.e(x + dx * s, y + dy * s, r * s, r * .85 * s, a); for (const [dx, dy, r] of [[-22, -57, 15], [14, -60, 14], [-3, -78, 19]]) P.e(x + dx * s, y + dy * s, r * s, r * .75 * s, b); for (const [dx, dy, r] of [[-26, -62, 6], [-9, -86, 8]]) P.e(x + dx * s, y + dy * s, r * s, r * .6 * s, c); }
  function house(P, x, y, w, h, roof, wall = '#ead9b8') {
    const rd = shade(roof, -.3), rl = shade(roof, .25), wd = '#6b4229';
    P.r(x, y - h, w, h, wall); P.r(x + w * .8, y - h, w * .2, h, shade(wall, -.15)); P.r(x, y - 12, w, 12, '#8f8b8c'); for (let i = 0; i < w; i += 14) P.r(x + i, y - 12 + (i / 14 % 2) * 6, 12, 5, '#a9a5a4');
    P.r(x, y - h, 5, h, wd); P.r(x + w - 5, y - h, 5, h, wd); P.r(x + w * .5 - 2, y - h, 4, h, wd); P.r(x, y - h * .55, w, 4, wd); P.l(x + 4, y - h * .55, x + w * .25, y - h, wd, 3); P.l(x + w - 4, y - h * .55, x + w * .75, y - h, wd, 3);
    P.p([[x - 14, y - h + 6], [x + w * .22, y - h - 48], [x + w * .78, y - h - 48], [x + w + 14, y - h + 6]], roof); P.p([[x + w * .6, y - h - 48], [x + w * .78, y - h - 48], [x + w + 14, y - h + 6], [x + w * .7, y - h + 6]], rd);
    for (let k = 0; k < 5; k++) for (let i = -10 + k * 9; i < w + 6 - k * 9; i += 13) P.r(x + i + (k % 2) * 6, y - h - 2 - k * 10, 7, 2, i < w * .6 ? rl : roof); P.r(x - 14, y - h + 5, w + 28, 3, rd);
    P.r(x + w * .16, y - 40, 24, 40, wd); P.r(x + w * .16 + 3, y - 37, 18, 37, '#8a5a36'); P.r(x + w * .16 + 17, y - 20, 2, 3, '#e9c04a');
    P.r(x + w * .64, y - 42, 24, 20, wd); P.r(x + w * .64 + 3, y - 39, 18, 14, '#ffd98a'); P.r(x + w * .64 + 11, y - 39, 2, 14, wd); P.r(x + w * .64 - 2, y - 22, 28, 5, '#7a4e2c'); for (const i of [2, 9, 17]) P.r(x + w * .64 + i, y - 26, 5, 5, i === 9 ? '#f2c230' : '#d8485a');
    P.r(x + w * .7, y - h - 62, 14, 26, '#8f8b8c'); P.r(x + w * .7, y - h - 62, 5, 26, '#b5b1b0');
  }
  function terrain(map) {
    return memo('T' + map.name, () => {
      const H = 640, c = canvas(map.w, H), P = pen(c.getContext('2d')), R = rng(map.w + map.name.length * 97), t = THEME[map.theme], G = map.plats[0][1];
      if (map.theme === 'swamp') { for (let x = 130; x < map.w - 120; x += 150 + R() * 130) { const h = 90 + R() * 60; P.p([[x - 9, G], [x - 4, G - h], [x + 4, G - h], [x + 12, G]], '#4a3a34'); P.r(x - 3, G - h, 3, h - 6, '#7a6354'); P.l(x, G - h * .7, x + 40, G - h - 14, '#4a3a34', 5); P.l(x, G - h * .55, x - 34, G - h * .9, '#4a3a34', 4); P.l(x + 24, G - h * .88, x + 44, G - h * .7, '#4a3a34', 2); P.e(x + 62, G - 1, 34, 4, '#7fa08c'); P.e(x + 56, G - 2, 20, 2, '#b8ccae'); } }
      if (map.theme === 'snow') for (let x = 170; x < map.w - 130; x += 130 + R() * 110) { const s = 1 + R() * .6; P.r(x - 4, G - 16, 8, 16, '#5a4438'); for (let k = 0; k < 4; k++) { const y = G - 100 * s + k * 22 * s, w = (13 + k * 8) * s; P.p([[x, y - 12], [x + w, y + 24 * s], [x - w, y + 24 * s]], '#2f5f6a'); P.p([[x, y - 12], [x + w * .45, y + 6], [x, y + 8], [x - w * .8, y + 18 * s]], '#f4faff'); } }
      if (map.name === '서리봉 산장') { house(P, 660, G, 190, 84, '#6a4a4a', '#b98a5c'); P.p([[646, G - 78], [702, G - 133], [808, G - 133], [864, G - 78], [840, G - 84], [800, G - 122], [712, G - 122], [670, G - 84]], '#fbfdff'); }
      const pals = { town: ['#3f7d42', '#69a84c', '#a6d468'], forest: ['#1f5f4a', '#37845a', '#74b768'] };
      if (map.theme === 'town') {
        tree(P, 60, G, 1.4, pals.town); house(P, 130, G, 150, 88, '#b0524a'); tree(P, 455, G, 1.1, pals.town); house(P, 560, G, 150, 74, '#4f7f86'); house(P, 880, G, 160, 84, '#7a5a86', '#d9cbb8'); tree(P, 1115, G, 1.3, pals.town);
        // 우물, 모루, 성문
        P.r(400, G - 22, 40, 22, '#8f8b8c'); P.r(400, G - 22, 40, 4, '#c5c1be'); P.r(403, G - 56, 4, 36, '#6b4229'); P.r(433, G - 56, 4, 36, '#6b4229'); P.p([[394, G - 54], [420, G - 72], [446, G - 54]], '#b0524a');
        P.p([[1050, G - 20], [1090, G - 20], [1080, G - 12], [1074, G - 12], [1078, G], [1058, G], [1062, G - 12], [1050, G - 14]], '#4b4a55'); P.r(1050, G - 21, 40, 2, '#8a8894');
        P.r(1330, G - 150, 40, 150, '#8f8b90'); P.r(1330, G - 150, 11, 150, '#b7b3b6'); P.r(1480, G - 150, 20, 150, '#8f8b90'); P.r(1330, G - 176, 170, 30, '#a19da2'); for (let i = 0; i < 170; i += 20) P.r(1330 + i, G - 188, 13, 13, '#a19da2'); P.r(1330, G - 148, 170, 3, '#6a666e'); P.r(1346, G - 130, 16, 50, '#b3262e'); P.p([[1346, G - 80], [1362, G - 80], [1354, G - 70]], '#b3262e'); P.e(1354, G - 108, 5, 5, '#f2c230');
      } else if (map.theme === 'forest') for (let x = 150; x < map.w - 120; x += 170 + R() * 120) tree(P, x, G, 1.2 + R() * .7, pals.forest);
      else if (/tomb|void/.test(map.theme)) {
        for (let x = 170; x < map.w - 160; x += 110 + R() * 90) { const h = 26 + R() * 14; P.r(x, G - h, 24, h, '#6f6888'); P.e(x + 12, G - h, 12, 10, '#6f6888'); P.r(x, G - h, 5, h, '#948cae'); P.r(x + 11, G - h, 3, 16, '#48405e'); P.r(x + 7, G - h + 4, 11, 3, '#48405e'); }
        if (map.gate) { P.r(2160, G - 140, 24, 140, '#6f6888'); P.r(2276, G - 140, 24, 140, '#6f6888'); P.r(2160, G - 160, 140, 26, '#837ba0'); P.r(2160, G - 140, 7, 140, '#a49cc0'); P.p([[2205, G - 160], [2230, G - 190], [2255, G - 160]], '#837ba0'); P.e(2230, G - 168, 6, 6, '#ff6a2a'); }
      } else if (map.theme === 'keep') for (let x = 130; x < map.w - 100; x += 290) { P.r(x, G - 100, 26, 100, '#6a4c4e'); P.r(x, G - 100, 7, 100, '#947070'); P.p([[x, G - 99], [x + 5, G - 112], [x + 14, G - 104], [x + 20, G - 116], [x + 26, G - 99]], '#6a4c4e'); P.r(x - 4, G - 8, 34, 8, '#947070'); }
      for (const [x, y0, y1] of map.ropes) { for (let y = y0 - 6; y < y1; y++) P.r(x - 2, y, 4, 1, y % 6 < 3 ? '#c99b5a' : '#8f6636'); for (let y = y0 + 14; y < y1; y += 24) P.r(x - 3, y, 6, 4, '#e2bd7c'); }
      map.plats.forEach(([x, y, w], i) => {
        const th = i ? 20 : H - y;
        if (i) { P.r(x + 3, y, w - 6, th, t.dirt); P.r(x + 6, y + th, w - 12, 3, t.dirtD); P.r(x, y + 2, 3, th - 6, t.dirt); P.r(x + w - 3, y + 2, 3, th - 6, t.dirtD); } else P.r(x, y, w, th, t.dirt);
        for (let k = 0; k < w * th / 160; k++) { const a = x + 6 + R() * (w - 18), b = y + 9 + R() * (th - 13); P.r(a, b, 3 + R() * 6, 2, R() < .5 ? t.dirtD : t.dirtL); }
        if (t.stone) { for (let k = 0; k < w; k += 32) { P.r(x + k, y, Math.min(31, w - k), 8, t.top); P.r(x + k, y, Math.min(31, w - k), 2, t.topL); P.r(x + k, y + 8, Math.min(32, w - k), 2, t.topD); P.r(x + k + 31, y, 1, 8, t.topD); } }
        else { P.r(x, y, w, 7, t.top); P.r(x, y, w, 2, t.topL); for (let k = 0; k < w; k += 5) P.r(x + k, y + 7, 3, 1 + R() * 5, R() < .4 ? t.topD : t.top); for (let k = 8; k < w - 8; k += 14 + R() * 26) { const h = 3 + R() * 5; P.l(x + k, y, x + k - 2, y - h, t.top); P.l(x + k + 2, y, x + k + 4, y - h, t.topL); if (R() < .22) { P.r(x + k + 1, y - 7, 1, 7, t.topD); P.r(x + k, y - 10, 4, 4, ['#f4e6f0', '#f2c230', '#e0607a'][R() * 3 | 0]); } } }
      });
      return c;
    });
  }
  const look = (S, ITEMS) => { const t = s => S.eq[s] ? ITEMS[S.eq[s].id].tier : 0; return { cls: S.cls, body: CLASSES[S.cls].color, hair: { war: '#6a3a22', mag: '#d9b45a', arc: '#9c4a24' }[S.cls], w: t('weapon') || 1, helm: t('helm'), armor: t('armor'), boots: t('boots') }; };
  return { person, stone, mob, white, icon, iconURL, sky, layers, terrain, look, LW, LH, pen, canvas };
})();
