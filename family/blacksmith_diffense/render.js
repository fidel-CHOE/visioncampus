// 게임 화면 그리기
const cv = document.getElementById('cv'), cx = cv.getContext('2d'); let VW = 0, VH = 0, DPR = 1, cam = { x: 0, y: 0, s: 1 }, bg = null, darkCv = null, time = 0, ghost = { x: 0, y: 0, on: false };
function resize() { DPR = Math.min(2, devicePixelRatio || 1); VW = innerWidth; VH = innerHeight; cv.width = VW * DPR; cv.height = VH * DPR; }
function camera(snap) {
  const s = Math.max(Math.sqrt(VW * VH / (1080 * 640)), VH / (H + 300), VW / (W + 240)); cam.s = s;
  const vw = VW / s, vh = VH / s, ax = (v, view, full, a, b) => view >= full + a + b ? (full + b - a) / 2 - view / 2 : clamp(v - view / 2, -a, full + b - view);
  const tx = ax(G.P.x, vw, W, 30, 30), ty = ax(G.P.y, vh, H, 95 / s, 150 / s), k = snap ? 1 : 0.14; cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
}
const toWorld = (x, y) => ({ x: x / cam.s + cam.x, y: y / cam.s + cam.y });
function bar(c, x, y, w, k, col, h = 5) { rr(c, x - w / 2 - 1, y - 1, w + 2, h + 2, 3, '#1b1020'); if (k > 0) rr(c, x - w / 2, y, w * clamp(k, 0, 1), h, 2, col); }

function render(dt) {
  if (!G) return; time += dt; camera(); const c = cx, s = cam.s * DPR, P = G.P, st = G.st, t = time;
  const sh = G.shake * 14, ox = rnd(-sh, sh), oy = rnd(-sh, sh);
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = st.g[1]; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(s, 0, 0, s, (-cam.x + ox) * s, (-cam.y + oy) * s);
  c.drawImage(bg, -BGM, -BGM, W + BGM * 2, H + BGM * 2);

  for (const p of G.pools) { el(c, p.x, p.y, p.r, p.r * 0.72, '#3f5a14'); el(c, p.x, p.y, p.r - 5, p.r * 0.72 - 5, '#86b523'); for (let k = 0; k < 3; k++) { const q = (t * 0.6 + k / 3 + p.r) % 1; ci(c, p.x + Math.sin(k * 9 + p.r) * p.r * 0.5, p.y + Math.cos(k * 7) * p.r * 0.35, q * 7, `rgba(214,240,110,${1 - q})`); } }
  for (const v of [...G.vents, ...(st.gim === 'oxygen' ? [G.coreP] : [])]) { const r = v === G.coreP ? 120 : 75; c.globalAlpha = 0.2; ci(c, v.x, v.y, r, '#bff3ff'); c.globalAlpha = 0.8; c.strokeStyle = '#d8fbff'; c.lineWidth = 2.5; c.beginPath(); c.arc(v.x, v.y, r, 0, TAU); c.stroke(); for (let k = 0; k < 6; k++) { const q = (t * 0.5 + k / 6) % 1; ci(c, v.x + Math.sin(k * 5 + t) * 18, v.y - q * 60, 3 + k % 3 * 2, `rgba(255,255,255,${1 - q})`); } c.globalAlpha = 1; }
  // 길 방향 화살표 (첫 웨이브 전)
  if (!G.wave) for (const p of G.paths) for (let d = (t * 60) % 90; d < p.len - 40; d += 90) { const q = pathAt(p, d); c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.dy, q.dx)); c.globalAlpha = 0.6; po(c, [-8, -10, 8, 0, -8, 10, -3, 0], '#fff'); c.restore(); }
  for (const z of G.zones) { const k = 1 - z.t / z.T; if (z.k === 'rain') { c.globalAlpha = 0.18; ci(c, z.x, z.y, z.r, '#fff'); c.globalAlpha = 1; for (let i = 0; i < 9; i++) { const a = (i * 2.4 + Math.floor(t * 9)) % TAU, r = (i * 37 % 100) / 100 * z.r, x = z.x + Math.cos(a) * r, y = z.y + Math.sin(a) * r; ln(c, [x + 8, y - 36, x, y], 2.5, '#fff1c9'); } } else { c.globalAlpha = 0.25; ci(c, z.x, z.y, z.r, '#ff2a2a'); c.globalAlpha = 0.45; ci(c, z.x, z.y, z.r * k, '#ff2a2a'); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.stroke(); if (z.k === 'meteor') { ci(c, z.x + z.t * 190, z.y - z.t * 420, 20, '#ff7a2c'); ci(c, z.x + z.t * 190, z.y - z.t * 420, 13, '#5b2c20'); } } }
  if (UI.build) { // 설치 가능한 칸 표시
    const x0 = Math.max(0, Math.floor(cam.x / TW)), y0 = Math.max(0, Math.floor(cam.y / TW)); for (let x = x0; x < Math.min(COLS, x0 + VW / cam.s / TW + 2); x++) for (let y = y0; y < Math.min(ROWS, y0 + VH / cam.s / TW + 2); y++) if (tileFree((x + 0.5) * TW, (y + 0.5) * TW)) { c.globalAlpha = 0.16; rr(c, x * TW + 3, y * TW + 3, TW - 6, TW - 6, 6, '#fff'); } c.globalAlpha = 1;
    if (ghost.on) { const x = (Math.floor(ghost.x / TW) + 0.5) * TW, y = (Math.floor(ghost.y / TW) + 0.5) * TW, ok = tileFree(x, y), T = TOWERS[UI.build], r = T.range * (1 + UI.mat * 0.03) * G.pk.trange; if (r) { c.globalAlpha = 0.16; ci(c, x, y, r, ok ? '#fff' : '#ff3030'); } c.globalAlpha = 0.7; c.save(); c.translate(x, y); drawTower(c, UI.build, UI.mat, { t }); c.restore(); c.globalAlpha = 1; }
  }
  if (UI.sel) { const r = towerRange(UI.sel); if (r) { c.globalAlpha = 0.16; ci(c, UI.sel.x, UI.sel.y, r, '#fff'); c.globalAlpha = 1; } c.strokeStyle = '#6df5d2'; c.lineWidth = 3; c.strokeRect(UI.sel.x - 23, UI.sel.y - 23, 46, 46); }
  const L = [];
  L.push([G.coreP.y + 20, () => { c.translate(G.coreP.x, G.coreP.y); drawCore(c, t, G.core / G.coreMax); }], [G.forge.y + 20, () => { c.translate(G.forge.x, G.forge.y); drawForge(c, t); }]);
  for (const n of G.nodes) L.push([n.y + 12, () => { c.translate(n.x + (n.hit ? rnd(-2, 2) : 0), n.y); if (n.lucky) { c.globalAlpha = 0.35; for (let k = 0; k < 8; k++) { const a = t + k * TAU / 8; po(c, [0, 0, Math.cos(a) * 52, Math.sin(a) * 52, Math.cos(a + 0.25) * 52, Math.sin(a + 0.25) * 52], '#ffe14d'); } c.globalAlpha = 1; } drawOre(c, n.t, n.lucky ? 24 : 19); if (n.hp < n.max) bar(c, 0, -30, 34, n.hp / n.max, TIERS[n.t].l); if (n === P.node && P.dead <= 0) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.stroke(); c.setLineDash([]); } }]);
  for (const w of G.tw) L.push([w.y + 10, () => { c.translate(w.x, w.y); if (w.pop) c.scale(1 + w.pop * 0.7, 1 - w.pop * 0.5); if (w.over) { c.globalAlpha = 0.4; ci(c, 0, -14, 34, '#fff27a'); c.globalAlpha = 1; } drawTower(c, w.k, w.m, { a: w.a, fire: w.fire, t: t + w.x, on: G.wave }); if (w.stun > 0) { c.globalAlpha = 0.5; rr(c, -20, -44, 40, 58, 6, '#3a1030'); c.globalAlpha = 1; } }]);
  for (const q of G.pickups) L.push([q.y, () => { c.translate(q.x, q.y + Math.sin(t * 4) * 3); rr(c, -5, -4, 10, 14, 4, '#fff3dc'); c.fillStyle = '#4fd06a'; c.beginPath(); c.arc(0, -3, 14, Math.PI, 0); c.fill(); rr(c, -1.8, -14, 3.6, 9, 1, '#fff'); rr(c, -4.5, -11.4, 9, 3.6, 1, '#fff'); }]);
  for (const q of G.coins) L.push([q.y, () => { c.translate(q.x, q.y - (q.fly ? 6 : Math.abs(Math.sin(t * 3 + q.tx)) * 4)); el(c, 0, 8, 7, 2.5, 'rgba(0,0,0,.25)'); c.scale(q.fly ? 1 : 0.35 + 0.65 * Math.abs(Math.cos(t * 2.6 + q.ty)), 1); drawCoin(c, 8); }]);
  for (const e of G.en) L.push([e.y + 8 + (e.k.fly ? 30 : 0), () => { c.translate(e.x, e.y); if (e.hit) c.filter = 'none'; drawMob(c, e.m, e.r, e.t, e.dir); if (e.hit) { c.globalAlpha = 0.45; el(c, 0, -e.r * 0.4, e.r, e.r, '#fff'); c.globalAlpha = 1; } if (e.slow) { c.globalAlpha = 0.35; el(c, 0, -e.r * 0.3, e.r * 1.1, e.r, '#7fdcff'); c.globalAlpha = 1; } if (e.stun > 0) for (let k = 0; k < 3; k++) ci(c, Math.cos(t * 6 + k * 2.1) * 13, -e.r * 1.9 + Math.sin(t * 6 + k * 2.1) * 4, 3, '#ffe14d'); if (e.hp < e.max && !e.boss) bar(c, 0, -e.r * 2.1, 30, e.hp / e.max, e.k.armor ? '#b9c6d6' : '#ff5a5a', 4); }]);
  L.push([P.y + 10, () => { if (P.dead > 0) { c.translate(P.x, P.y); rr(c, -13, -20, 26, 34, 9, '#8b8494'); rr(c, -13, -20, 10, 34, 8, '#aaa3b3'); label(c, Math.ceil(P.dead), 0, -30, 20, '#fff'); return; } c.translate(P.x, P.y); if (P.inv > 0.3 && Math.sin(t * 30) > 0) c.globalAlpha = 0.5; const w = curWeapon(); if (P.spin > 0) c.rotate(0); drawHero(c, { walk: P.walk, face: P.spin > 0 ? (t * 22) % TAU - Math.PI : P.face, swing: P.swing / (P.swingT || 1), sdir: P.sdir, weapon: w, armor: S.armor, pick: S.pick, mining: P.node && !G.in.fire && P.swing <= 0 && (P.node.t <= S.pick + 1 || P.node.lucky), t, hurt: P.hurt }); }]);
  L.sort((a, b) => a[0] - b[0]); for (const [, f] of L) { c.save(); f(); c.restore(); }
  // 근접 무기 궤적
  if (P.swing > 0 && curWeapon().t !== 'bow') { const w = weaponStat(curWeapon()), k = P.swing / P.swingT; c.globalAlpha = k * 0.55; c.fillStyle = TIERS[curWeapon().m].l; c.beginPath(); c.arc(P.x, P.y, w.range + 6, P.face - w.arc / 2, P.face + w.arc / 2); c.arc(P.x, P.y, w.range * (0.55 + 0.35 * (1 - k)), P.face + w.arc / 2, P.face - w.arc / 2, true); c.fill(); c.globalAlpha = 1; }
  for (const w of G.tw) if (w.k === 'laser' && w.tgt && !w.tgt.dead && w.stun <= 0) { ln(c, [w.x, w.y - 40, w.tgt.x, w.tgt.y - 4], 4 + w.heat * 2.2, TIERS[w.m].c); ln(c, [w.x, w.y - 40, w.tgt.x, w.tgt.y - 4], 1.5 + w.heat, '#fff'); }
  for (const q of G.shots) { if (q.k === 'cannon') { ci(c, q.x, q.y, 7, '#2b2430'); ci(c, q.x - 2, q.y - 2, 2.5, '#8b8494'); } else if (q.k === 'ice') { ci(c, q.x, q.y, 6, '#8fe6ff'); ci(c, q.x, q.y, 3, '#fff'); } else { c.save(); c.translate(q.x, q.y); c.rotate(q.me ? Math.atan2(q.vy, q.vx) : q.a || 0); ln(c, [-13, 0, 6, 0], q.me ? 3.5 : 2.5, q.c); po(c, [4, -4, 12, 0, 4, 4], '#fff'); c.restore(); } }
  for (const b of G.bad) { ci(c, b.x, b.y, 9, '#ff2f5e'); ci(c, b.x, b.y, 5, '#ffe1e6'); }
  for (const f of G.fx) { const k = f.t / f.T; c.globalAlpha = Math.min(1, k * 1.4); if (f.k === 'bit') rr(c, f.x - f.r / 2, f.y - f.r / 2, f.r, f.r, 1, f.c); else if (f.k === 'ring') { c.strokeStyle = f.c; c.lineWidth = 2 + k * 9; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - k * 0.65), 0, TAU); c.stroke(); } else if (f.k === 'slash') { ln(c, [f.x, f.y, f.x2, f.y2], f.w * 0.9 * k, f.c); ln(c, [f.x, f.y, f.x2, f.y2], f.w * 0.3 * k, '#fff'); } else { const p = [f.x, f.y]; for (let i = 1; i < 6; i++) p.push(f.x + (f.x2 - f.x) * i / 6 + rnd(-9, 9), f.y + (f.y2 - f.y) * i / 6 + rnd(-9, 9)); p.push(f.x2, f.y2); ln(c, p, 5, f.c); ln(c, p, 2, '#fff'); } c.globalAlpha = 1; }
  if (st.gim === 'dark') darkness(c); if (G.storm > 0) { c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.globalAlpha = Math.min(0.42, G.storm * 0.2); c.fillStyle = '#d99a45'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 0.5; for (let k = 0; k < 40; k++) { const x = VW - (t * 900 + k * 173) % (VW + 200), y = (k * 97) % VH; ln(c, [x, y, x + 70, y - 6], 2, '#ffe6b0'); } c.restore(); }
  for (const p of G.pop) { c.globalAlpha = Math.min(1, p.t * 3); label(c, p.s, p.x, p.y, p.big ? 25 : p.ore !== undefined ? 18 : p.gold ? 16 : 15, p.c); if (p.ore !== undefined) { c.save(); c.translate(p.x - 24, p.y - 5); drawOre(c, p.ore, 9); c.restore(); } if (p.gold) { c.save(); c.translate(p.x - 11 - p.s.length * 4, p.y - 5); drawCoin(c, 6); c.restore(); } c.globalAlpha = 1; }
  if (P.dead <= 0) { bar(c, P.x, P.y - 49, 40, P.hp / P.max, '#5ee07a', 5); if (st.gim === 'oxygen') bar(c, P.x, P.y - 57, 40, P.o2 / 100, P.o2 < 25 && Math.sin(t * 12) > 0 ? '#fff' : '#6fd8ff', 4); }
  if (!S.weapons.length && !G.over) label(c, UI.touch ? '여기서 단검 만들기' : 'E  여기서 단검 만들기', G.forge.x, G.forge.y - 76, 17, '#ffe14d');
  else if (dist(P, G.forge) < 85 && !G.over) label(c, UI.touch ? '대장간 · 상점' : 'E  대장간 · 상점', G.forge.x, G.forge.y - 76, 17, '#fff');
}
function label(c, s, x, y, size, col) { c.font = `${size}px "Black Han Sans", "Malgun Gothic", sans-serif`; c.textAlign = 'center'; c.lineWidth = size / 4.5; c.lineJoin = 'round'; c.strokeStyle = '#1b1020'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
function darkness(c) {
  const q = 5, w = Math.ceil(VW / q), h = Math.ceil(VH / q); if (!darkCv || darkCv.width !== w || darkCv.height !== h) darkCv = mkCanvas(w, h);
  const d = darkCv.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, h); d.fillStyle = 'rgba(14,8,28,.8)'; d.fillRect(0, 0, w, h); d.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => { const X = (x - cam.x) * cam.s / q, Y = (y - cam.y) * cam.s / q, R = r * cam.s / q, g = d.createRadialGradient(X, Y, R * 0.3, X, Y, R); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent'); d.fillStyle = g; d.beginPath(); d.arc(X, Y, R, 0, TAU); d.fill(); };
  hole(G.P.x, G.P.y, 250); hole(G.coreP.x, G.coreP.y, 210); hole(G.forge.x, G.forge.y, 150); for (const t of G.tw) hole(t.x, t.y, 140); for (const e of G.en) if (e.boss) hole(e.x, e.y, 130); for (const n of G.nodes) if (n.lucky || n.t > 2) hole(n.x, n.y, 70);
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.drawImage(darkCv, 0, 0, VW, VH); c.restore();
}

// 첫 화면 그림
function drawPoster() {
  const p = document.getElementById('poster'), w = p.clientWidth, h = p.clientHeight; if (!w) return; const d = Math.min(2, devicePixelRatio || 1); p.width = w * d; p.height = h * d; const c = p.getContext('2d'); c.scale(d, d);
  let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a1430'); g.addColorStop(0.6, '#e8443a'); g.addColorStop(1, '#ff9a4a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const s = h / 400, X = w / s; c.scale(s, s); ci(c, X * 0.62, 235, 92, '#ffc56b'); ci(c, X * 0.62, 235, 74, '#ffe2a0');
  const ridge = (y, a, col, sd) => { const R = seeded(sd); c.fillStyle = col; c.beginPath(); c.moveTo(0, 400); for (let x = 0; x <= X + 60; x += 60) c.lineTo(x, y - R() * a); c.lineTo(X + 60, 400); c.fill(); }; ridge(270, 110, '#b8304a', 3); ridge(300, 80, '#8a2142', 9);
  c.fillStyle = '#4c1433'; c.beginPath(); c.moveTo(0, 325); c.quadraticCurveTo(X * 0.5, 285, X, 330); c.lineTo(X, 400); c.lineTo(0, 400); c.fill(); c.fillStyle = '#2c0d22'; c.fillRect(0, 372, X, 28);
  const at = (x, y, k, f) => { c.save(); c.translate(x, y); c.scale(k, k); f(); c.restore(); }, r = X > 640, hx = r ? X * 0.56 : X * 0.3;
  if (r) { at(X * 0.44, 322, 1.7, () => drawTower(c, 'cannon', 2, { a: -0.2 })); at(X * 0.72, 330, 1.7, () => drawTower(c, 'laser', 6, { a: 0 })); }
  at(r ? X * 0.95 : X * 0.86, r ? 285 : 292, r ? 3.2 : 2.3, () => drawMob(c, STAGES[6].boss, 24, 1, -1)); at(r ? X * 0.8 : X * 0.62, 352, 1.7, () => drawMob(c, STAGES[0].mobs[2], 17, 0.4, -1)); at(r ? X * 0.86 : X * 0.72, 372, 1.5, () => drawMob(c, STAGES[0].mobs[0], 17, 1, -1));
  at(hx, 324, r ? 3.7 : 3, () => drawHero(c, { walk: 0.6, face: -0.5, swing: 0, weapon: { t: 'sword', m: 4 } })); at(hx - 88, 366, 1.8, () => drawOre(c, 2, 20)); at(hx + 92, 374, 1.6, () => drawOre(c, 4, 20)); at(hx - 140, 380, 1.4, () => drawOre(c, 6, 20));
  const R = seeded(44); for (let k = 0; k < 40; k++) rr(c, R() * X, R() * 330, 2 + R() * 4, 2 + R() * 4, 1, R() < 0.5 ? '#ffe2a0' : '#ffb067');
}
