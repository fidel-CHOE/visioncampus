// 모든 그림은 코드로 그립니다(이미지 파일 없음)
const rr = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const ci = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const el = (c, x, y, a, b, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
const po = (c, pts, f) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
const ln = (c, pts, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); };
const seeded = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

function drawOre(c, t, r = 18) { // 광맥 하나 (중심 0,0)
  const o = TIERS[t], s = r / 18; c.save(); c.scale(s, s);
  el(c, 0, 13, 21, 7, 'rgba(0,0,0,.25)');
  if (t === 0) { rr(c, -15, -2, 30, 16, 5, o.d); el(c, 0, -2, 15, 8, o.l); c.strokeStyle = o.c; c.lineWidth = 2; for (const k of [4, 8.5]) { c.beginPath(); c.ellipse(0, -2, k * 1.4, k * 0.7, 0, 0, TAU); c.stroke(); } po(c, [10, 2, 22, -9, 24, -5, 15, 7], o.c); el(c, 23, -9, 6, 4, '#6fbf4a', -0.5); }
  else if (t < 4) {
    po(c, [-20, 13, -17, -5, -6, -16, 8, -14, 19, -2, 20, 13], t === 1 ? o.d : '#5d5560'); po(c, [-17, -5, -6, -16, 8, -14, 2, -2, -10, 2], t === 1 ? o.c : '#7c7480'); po(c, [-6, -16, 8, -14, 2, -8], t === 1 ? o.l : '#9a92a0');
    if (t > 1) for (const [x, y, q] of [[-9, 4, 5], [6, -5, 5.5], [11, 6, 4.5], [0, 9, 3.5]]) { po(c, [x - q, y, x, y - q, x + q, y - 1, x + q * 0.4, y + q], o.c); po(c, [x - q, y, x, y - q, x + q * 0.3, y - 1], o.l); }
  } else {
    po(c, [-20, 13, -13, 4, 13, 4, 20, 13], '#4a4356');
    for (const [x, y, w, h, k] of [[-10, 10, 6, 20, -4], [10, 10, 6, 22, 5], [0, 12, 8, 32, 0]]) { po(c, [x - w, y, x - w + k, y - h * 0.65, x + k, y - h, x + w + k, y - h * 0.6, x + w, y], o.d); po(c, [x - w, y, x - w + k, y - h * 0.65, x + k, y - h, x + k * 0.5, y], o.c); po(c, [x - w + k, y - h * 0.65, x + k, y - h, x + k, y - h * 0.5], o.l); }
  }
  c.restore();
}
function drawWeapon(c, w, m, L = 1) { // 손잡이가 (0,0), 오른쪽(+x)을 향함
  const o = TIERS[m]; c.save(); c.scale(L, L); const hd = '#5a3420';
  if (w === 'dagger') { rr(c, -6, -2, 9, 4, 2, hd); rr(c, 2, -5, 3, 10, 1, o.d); po(c, [5, -3.5, 18, -3, 24, 0, 18, 3, 5, 3.5], o.c); po(c, [5, -3.5, 18, -3, 24, 0, 5, 0], o.l); }
  if (w === 'sword') { rr(c, -8, -2, 11, 4, 2, hd); rr(c, 2, -8, 4, 16, 2, o.d); po(c, [6, -4.5, 34, -4, 42, 0, 34, 4, 6, 4.5], o.c); po(c, [6, -4.5, 34, -4, 42, 0, 6, 0], o.l); }
  if (w === 'spear') { rr(c, -22, -1.8, 62, 3.6, 2, hd); rr(c, 34, -4, 5, 8, 2, o.d); po(c, [39, -6, 60, 0, 39, 6, 43, 0], o.c); po(c, [39, -6, 60, 0, 43, 0], o.l); }
  if (w === 'axe') { rr(c, -8, -2, 38, 4, 2, hd); po(c, [20, -3, 17, -17, 33, -15, 36, -2, 33, 3, 24, 3], o.c); po(c, [17, -17, 33, -15, 36, -2, 31, -8], o.l); po(c, [22, 3, 20, 11, 31, 10, 33, 2], o.d); }
  if (w === 'bow') { c.strokeStyle = o.d; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(-6, 0, 21, -1.15, 1.15); c.stroke(); c.strokeStyle = o.c; c.lineWidth = 2.5; c.stroke(); ln(c, [2.6, -19, -3, 0, 2.6, 19], 1.2, '#f5efe4'); ln(c, [-3, 0, 22, 0], 2, hd); po(c, [20, -4, 29, 0, 20, 4], o.l); }
  c.restore();
}
function drawPick(c, m) { const o = TIERS[m]; rr(c, -8, -2, 34, 4, 2, '#5a3420'); c.strokeStyle = o.d; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(8, 0, 19, -0.95, 0.95); c.stroke(); c.strokeStyle = o.c; c.lineWidth = 4; c.stroke(); }

// 주인공: 네모난 머리의 대장장이 소년
function drawHero(c, o) { // o: walk, face, swing(0~1), weapon, pick, mining, t, hurt
  const right = Math.cos(o.face) >= 0, f = right ? 1 : -1, bob = Math.sin(o.walk || 0) * 1.6, st = Math.sin(o.walk || 0) * 5;
  el(c, 0, 17, 15, 5, 'rgba(0,0,0,.28)'); c.save(); c.scale(f, 1); c.translate(0, bob * 0.5);
  const A = o.armor || {}, T = k => A[k] && TIERS[A[k].m];
  rr(c, -8, 6 + Math.min(0, st) * 0.4, 7, 11, 2, '#2d3a5e'); rr(c, 1, 6 - Math.max(0, st) * 0.4, 7, 11, 2, '#24304f');
  if (T('boots')) { const b = T('boots'); rr(c, -10, 11 + Math.min(0, st) * 0.4, 10, 7, 2, b.c); rr(c, 0, 11 - Math.max(0, st) * 0.4, 11, 7, 2, b.c); rr(c, 0, 11 - Math.max(0, st) * 0.4, 11, 2.5, 1, b.l); }
  rr(c, -10, -8, 20, 17, 4, '#e9dcc8'); rr(c, -7, -6, 15, 15, 3, '#7a4326'); rr(c, -7, 1, 15, 2.5, 0, '#4f2914'); rr(c, -13, -6, 6, 13, 3, '#f0b98d');
  if (T('chest')) { const b = T('chest'); rr(c, -10, -8, 20, 15, 4, b.d); rr(c, -7, -8, 16, 12, 3, b.c); po(c, [-7, -8, 9, -8, 1, -1], b.l); rr(c, -15, -9, 9, 7, 3, b.c); }
  rr(c, -12, -29, 24, 22, 5, '#f7c79c'); rr(c, -12, -29, 7, 22, 4, '#e8ae82');
  po(c, [-14, -20, -14, -31, -8, -35, -3, -32, 3, -37, 8, -32, 14, -33, 13, -25, 8, -27, 0, -25, -8, -26, -10, -17], '#3a2024');
  rr(c, -13, -26, 26, 5, 2, '#ff4d3d'); po(c, [-12, -25, -21, -28 + bob, -20, -20 + bob], '#d8322a');
  if (T('helm')) { const b = T('helm'); po(c, [-15, -18, -15, -30, -9, -37, 4, -39, 13, -33, 15, -22, 4, -24, -7, -23, -8, -14], b.c); po(c, [-9, -37, 4, -39, 13, -33, 14, -29, -6, -31], b.l); rr(c, -16, -25, 30, 4, 1.5, b.d); po(c, [-4, -37, -14, -47, -1, -44, 4, -38], '#ff4d3d'); }
  rr(c, 0, -19, 3.4, 6, 1.5, '#23151a'); rr(c, 7, -19, 3.4, 6, 1.5, '#23151a'); ln(c, [2, -10.5, 5, -9.4, 8, -10.8], 1.6, '#9c4a38'); if (o.hurt) { c.globalAlpha = 0.55; rr(c, -13, -36, 26, 50, 5, '#ff3030'); c.globalAlpha = 1; }
  c.restore();
  // 무기는 바라보는 방향으로
  c.save(); c.translate(f * 6, -1); let a = o.face; const k = o.swing || 0;
  if (o.mining) { c.scale(f, 1); c.rotate(-0.9 + Math.abs(Math.sin((o.t || 0) * 8)) * 1.3); c.translate(6, 0); drawPick(c, o.pick || 0); }
  else if (o.weapon) { if (o.weapon.t === 'bow') { c.rotate(a); c.translate(12 - k * 4, 0); } else if (o.weapon.t === 'spear' || o.weapon.t === 'dagger') { c.rotate(a); c.translate(6 + Math.sin(k * Math.PI) * (o.weapon.t === 'spear' ? 46 : 26), 0); } else { c.rotate(a + (k ? (k - 0.5) * 2.4 * (o.sdir || 1) : f * 0.5)); c.translate(9, 0); if (a > Math.PI / 2 || a < -Math.PI / 2) c.scale(1, -1); } drawWeapon(c, o.weapon.t, o.weapon.m, 0.95); }
  ci(c, 0, 0, 4.2, '#f7c79c'); c.restore();
}

function eyes(c, x, y, s, mad = 1) { for (const k of [-1, 1]) { el(c, x + k * 5 * s, y, 3.6 * s, 4.4 * s, '#fff'); ci(c, x + k * 5 * s + 1.2 * s, y + 0.6 * s, 2.1 * s, '#1b1020'); } if (mad) { ln(c, [x - 9 * s, y - 6 * s, x - 2 * s, y - 3.6 * s], 1.8 * s, '#1b1020'); ln(c, [x + 9 * s, y - 6 * s, x + 2 * s, y - 3.6 * s], 1.8 * s, '#1b1020'); } }
const crown = (c, y, s = 1) => { po(c, [-12 * s, y, -14 * s, y - 13 * s, -6 * s, y - 6 * s, 0, y - 16 * s, 6 * s, y - 6 * s, 14 * s, y - 13 * s, 12 * s, y], '#ffcf3f'); rr(c, -12 * s, y - 3 * s, 24 * s, 4 * s, 1, '#e09a1c'); ci(c, 0, y - 6 * s, 2.2 * s, '#ff4d5e'); };
const hornsF = (c, y, x, col = '#f2e6cf') => { for (const k of [-1, 1]) po(c, [k * x, y, k * (x + 9), y - 6, k * (x + 8), y - 17, k * (x + 1), y - 9, k * (x - 5), y - 4], col); };
const SHAPES = { // 반지름 20 기준
  blob(c, m, t) { const q = 1 + Math.sin(t * 6) * 0.07; c.save(); c.translate(0, 14); c.scale(1 / q, q); if (m.tent) for (let i = -3; i <= 3; i++) ln(c, [i * 5, -6, i * 9, 2 + Math.sin(t * 4 + i) * 4, i * 11, -4 + Math.cos(t * 4 + i) * 6], 5, i % 2 ? m.d : m.c); c.fillStyle = m.d; c.beginPath(); c.moveTo(-20, 0); c.bezierCurveTo(-22, -40, 22, -40, 20, 0); c.quadraticCurveTo(0, 6, -20, 0); c.fill(); c.fillStyle = m.c; c.beginPath(); c.moveTo(-17, -4); c.bezierCurveTo(-19, -37, 18, -38, 16, -5); c.quadraticCurveTo(0, 0, -17, -4); c.fill(); el(c, -7, -22, 5, 3, 'rgba(255,255,255,.55)', -0.6); eyes(c, 3, -14, 1); ln(c, [-1, -6, 3, -4.6, 7, -6], 1.8, '#1b1020'); c.restore(); },
  biped(c, m, t) { const s = Math.sin(t * 9) * 5; rr(c, -8, 6 + Math.min(0, s) * 0.5, 7, 11, 2, m.d); rr(c, 1, 6 - Math.max(0, s) * 0.5, 7, 11, 2, m.d); rr(c, -11, -8, 22, 17, 4, m.d); rr(c, -8, -6, 17, 11, 3, m.c); rr(c, 9, -5 + s * 0.4, 6, 12, 3, m.c); rr(c, -15, -5 - s * 0.4, 6, 12, 3, m.c); rr(c, -13, -28, 26, 21, 6, m.c); po(c, [-13, -22, -21, -26, -13, -15], m.c); po(c, [13, -22, 21, -26, 13, -15], m.c); eyes(c, 2, -18, 0.95); rr(c, -2, -11.5, 9, 2.6, 1, '#1b1020'); },
  beast(c, m, t) { const s = Math.sin(t * 13) * 5; if (m.wings) for (const k of [-1, 1]) po(c, [-3, -8, -22 - k * 4, -30 + k * 5 + Math.sin(t * 5) * 7, -30, -12 + k * 4, -18, -6, -14, 0], k < 0 ? m.d : m.c); for (const [x, k] of [[-13, 1], [-6, -1], [6, 1], [12, -1]]) rr(c, x - 2.5 + s * k * 0.5, 4, 5, 12, 2, m.d); ln(c, [-15, -3, -23, -9 + s * 0.6, -26, -6], 5, m.d); el(c, -1, -1, 17, 10, m.c); el(c, -2, 4, 13, 4, m.d); rr(c, 6, -17, 19, 16, 6, m.c); rr(c, 20, -10, 10, 8, 3, m.c); ci(c, 29, -8, 2, '#1b1020'); po(c, [8, -15, 9, -26, 15, -16], m.d); po(c, [16, -16, 20, -25, 22, -14], m.d); ci(c, 18, -11, 2.6, '#fff'); ci(c, 18.8, -10.8, 1.5, '#c01525'); po(c, [22, -2, 24, 3, 26, -2], '#fff'); },
  bug(c, m, t) { for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const w = Math.sin(t * 14 + i * 1.7) * 3; ln(c, [k * 6, 2, k * (15 + i), -8 + i * 6 + w, k * (20 + i), 4 + i * 4 + w], 2.6, m.d); } if (m.tail) { ln(c, [-10, 0, -27, -10, -25, -28, -12, -34], 7, m.d); po(c, [-14, -40, 0, -33, -13, -29], '#ffd35a'); } el(c, -5, 1, 15, 12, m.d); el(c, -5, -1, 13, 10, m.c); el(c, -8, -4, 5, 3, 'rgba(255,255,255,.35)', -0.4); ci(c, 10, 0, 9, m.c); ci(c, 9, -3, 2.6, '#fff'); ci(c, 14, -3, 2.6, '#fff'); ci(c, 10, -2.6, 1.4, '#a00'); ci(c, 15, -2.6, 1.4, '#a00'); po(c, [10, 6, 12, 13, 14, 6], '#fff'); po(c, [15, 5, 18, 11, 18, 4], '#fff'); },
  golem(c, m, t) { const s = Math.sin(t * 5) * 3; rr(c, -13, 5 + s * 0.4, 11, 12, 3, m.d); rr(c, 3, 5 - s * 0.4, 11, 12, 3, m.d); rr(c, -26, -14 + s, 12, 25, 5, m.d); rr(c, 14, -14 - s, 12, 25, 5, m.d); rr(c, -25, -14 + s, 9, 20, 4, m.c); rr(c, 15, -14 - s, 9, 20, 4, m.c); rr(c, -18, -19, 36, 27, 7, m.d); rr(c, -16, -19, 31, 23, 6, m.c); po(c, [-9, -9, -4, -3, -8, 3, -11, -2], m.d); po(c, [7, -2, 12, -8, 11, 1], m.d); rr(c, -11, -33, 22, 18, 5, m.c); rr(c, -11, -33, 22, 5, 3, m.d); rr(c, -5, -25, 5, 4, 1, '#ffef8a'); rr(c, 4, -25, 5, 4, 1, '#ffef8a'); },
  bat(c, m, t) { const f = Math.sin(t * 15) * 9; c.translate(0, -14 + Math.sin(t * 4) * 3); for (const k of [-1, 1]) po(c, [k * 5, -3, k * 17, -14 - f, k * 30, -4 - f, k * 23, 0 - f * 0.3, k * 18, 7 - f * 0.4, k * 12, 3, k * 6, 8], m.d); el(c, 0, 0, 11, 12, m.c); po(c, [-9, -7, -9, -20, -2, -10], m.c); po(c, [9, -7, 9, -20, 2, -10], m.c); eyes(c, 1, -2, 0.85); po(c, [-3, 5, -1.5, 10, 0, 5], '#fff'); po(c, [3, 5, 4.5, 10, 6, 5], '#fff'); },
  ghost(c, m, t) { c.translate(0, -7 + Math.sin(t * 3) * 3); c.fillStyle = m.d; c.beginPath(); c.moveTo(-17, 14); c.bezierCurveTo(-20, -34, 20, -34, 17, 14); for (let i = 2; i >= -3; i--) c.quadraticCurveTo(i * 6 + 5, 16 + Math.sin(t * 6 + i) * 5 + (i % 2 ? 7 : 0), i * 5.6, 13); c.fill(); c.fillStyle = m.c; c.beginPath(); c.moveTo(-14, 6); c.bezierCurveTo(-16, -30, 15, -30, 13, 6); c.quadraticCurveTo(0, 12, -14, 6); c.fill(); eyes(c, 2, -9, 1); el(c, 2, 1, 3, 4, '#1b1020'); },
  fish(c, m, t) { const s = Math.sin(t * 14) * 5; c.translate(0, -4); po(c, [-12, 0, -25, -11 + s, -21, 0, -25, 11 + s], m.d); po(c, [-6, -9, 2, -19, 8, -8], m.d); el(c, 0, 0, 17, 12, m.c); el(c, 1, 5, 13, 6, '#ffd9b8'); ci(c, 9, -4, 4, '#fff'); ci(c, 10, -3.5, 2.2, '#1b1020'); po(c, [6, 4, 18, 1, 17, 8, 14, 5, 12, 9, 10, 5, 8, 8], '#fff'); },
  shroom(c, m, t) { const s = Math.sin(t * 9) * 3; rr(c, -8, 8 + Math.min(0, s), 7, 8, 3, '#8c6a4a'); rr(c, 1, 8 - Math.max(0, s), 7, 8, 3, '#8c6a4a'); rr(c, -10, -10, 20, 21, 8, m.d); eyes(c, 2, -2, 0.85); c.fillStyle = m.c; c.beginPath(); c.moveTo(-22, -7); c.bezierCurveTo(-22, -36, 22, -36, 22, -7); c.quadraticCurveTo(0, -13, -22, -7); c.fill(); ci(c, -9, -18, 4.5, '#fff'); ci(c, 6, -23, 3.6, '#fff'); ci(c, 14, -14, 3, '#fff'); },
  eye(c, m, t) { c.translate(0, -13 + Math.sin(t * 3) * 4); for (let i = -2; i <= 2; i++) ln(c, [i * 5, 10, i * 7 + Math.sin(t * 5 + i) * 4, 24], 3, m.d); ci(c, 0, 0, 17, m.d); ci(c, 0, 0, 15, m.c); ci(c, 4, 0, 8, m.d); ci(c, 5, 0, 4, '#1b1020'); ci(c, 2, -4, 2.4, '#fff'); },
  hydra(c, m, t) { ln(c, [-10, 6, -24, 2, -30, 10], 8, m.d); for (const [i, x, y] of [[0, -14, -28], [1, 24, -24], [2, 6, -40]]) { const w = Math.sin(t * 3 + i * 2) * 4; ln(c, [0, 0, x * 0.4 - 4, y * 0.6, x + w, y], 9, i === 2 ? m.c : m.d); c.save(); c.translate(x + w, y); rr(c, -7, -8, 20, 13, 5, m.c); ci(c, 3, -4, 2.8, '#ffe14d'); ci(c, 4, -4, 1.4, '#1b1020'); po(c, [6, 5, 8, 10, 10, 5], '#fff'); c.restore(); } el(c, 0, 5, 18, 12, m.d); el(c, 0, 2, 16, 10, m.c); rr(c, -13, 10, 8, 8, 3, m.d); rr(c, 5, 10, 8, 8, 3, m.d); },
};
function drawMob(c, m, r, t, dir = 1, o = {}) {
  const s = r / 18; c.save(); c.scale(s, s); el(c, 0, 16, 17, 5, 'rgba(0,0,0,.25)'); c.scale(dir < 0 ? -1 : 1, 1);
  if (m.horns && m.shape !== 'beast') hornsF(c, -26, 9, m.shape === 'ghost' ? m.d : undefined); SHAPES[m.shape](c, m, t);
  if (m.shape === 'beast' && m.horns) po(c, [10, -16, 4, -30, 16, -17], '#f2e6cf'); if (m.crown) { c.save(); if (m.shape === 'beast') { c.translate(15, -17); crown(c, 0, 0.7); } else if (m.shape === 'bug') { c.translate(10, -7); crown(c, 0, 0.65); } else crown(c, m.shape === 'blob' ? -13 : -21); c.restore(); }
  c.restore();
}

function drawTower(c, k, m, o = {}) { // 바닥 중심 (0,0)
  const T = TIERS[m], a = o.a ?? -0.6, fi = o.fire || 0, t = o.t || 0;
  el(c, 0, 12, 23, 9, 'rgba(0,0,0,.28)'); rr(c, -19, 0, 38, 14, 5, '#4b424d'); rr(c, -19, -3, 38, 12, 5, '#716676');
  const body = (w, h) => { rr(c, -w, -h, w * 2, h + 3, 4, T.d); rr(c, -w, -h, w * 1.35, h + 3, 4, T.c); rr(c, -w, -h, 4, h + 3, 2, T.l); };
  if (k === 'arrow') { body(12, 26); for (const x of [-16, -5, 6]) rr(c, x, -33, 9, 9, 2, T.c); c.save(); c.translate(0, -36); c.rotate(a); drawWeapon(c, 'bow', m, 0.75); c.restore(); }
  if (k === 'cannon') { body(15, 13); c.save(); c.translate(-Math.cos(a) * fi * 40, -18); c.rotate(a); rr(c, -9, -9, 34, 18, 6, T.d); rr(c, -9, -9, 34, 9, 5, T.c); rr(c, 20, -11, 8, 22, 3, T.l); ci(c, -6, 0, 9, T.d); c.restore(); if (fi) ci(c, Math.cos(a) * 32, -18 + Math.sin(a) * 32, 9, '#ffd36b'); }
  if (k === 'ice') { body(13, 14); const y = -33 + Math.sin(t * 2.5) * 2; po(c, [0, y - 17, 11, y - 3, 7, y + 12, -7, y + 12, -11, y - 3], '#5cc4ee'); po(c, [0, y - 17, -11, y - 3, -7, y + 12, 0, y + 4], '#c9f4ff'); for (const k of [-1, 1]) po(c, [k * 9, y + 14, k * 17, y + 3, k * 15, y + 16], '#9be4fb'); }
  if (k === 'drill') { body(14, 17); c.save(); c.translate(0, -18); c.rotate(o.on ? Math.sin(t * 40) * 0.05 : 0); rr(c, -10, -9, 20, 12, 4, '#f0b33e'); po(c, [-9, 3, 9, 3, 5, 14, 0, 26, -5, 14], T.l); ln(c, [-6, 9, 6, 6], 2, T.d); ln(c, [-4, 15, 4, 12], 2, T.d); c.restore(); rr(c, -4, -36, 8, 11, 2, T.d); ci(c, Math.sin(t * 2) * 3, -41 - (t * 9) % 9, 4, 'rgba(230,220,235,.55)'); }
  if (k === 'zap') { body(11, 16); for (let i = 0; i < 3; i++) rr(c, -10 + i * 2, -22 - i * 6, 20 - i * 4, 4, 2, i % 2 ? T.d : T.l); ci(c, 0, -42, 9, T.d); ci(c, 0, -42, 7, '#fff27a'); ci(c, -2, -44, 2.6, '#fff'); if (Math.sin(t * 9) > 0.4 || fi) ln(c, [-12, -50, -6, -45, -10, -40, -4, -38], 1.8, '#fff9c0'); }
  if (k === 'laser') { body(14, 10); for (const s of [-1, 1]) po(c, [s * 13, -8, s * 19, -30, s * 11, -24, s * 7, -8], T.d); const y = -34 + Math.sin(t * 2) * 1.5; po(c, [0, y - 19, 10, y, 0, y + 17, -10, y], T.d); po(c, [0, y - 19, -10, y, 0, y + 17, 0, y], T.c); po(c, [0, y - 19, -10, y, 0, y - 4], T.l); }
}
function drawForge(c, t) { el(c, 0, 26, 42, 10, 'rgba(0,0,0,.28)'); rr(c, -34, -12, 68, 38, 5, '#5b4a4f'); rr(c, -34, -12, 50, 38, 5, '#7b666b'); po(c, [-42, -10, -28, -38, 28, -38, 42, -10], '#c8402f'); po(c, [-42, -10, -28, -38, -4, -38, -10, -10], '#e65a42'); rr(c, 14, -58, 14, 26, 3, '#5b4a4f'); for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; c.globalAlpha = (1 - k) * 0.5; ci(c, 21 + k * 10, -62 - k * 32, 5 + k * 9, '#efe6ea'); } c.globalAlpha = 1; rr(c, -22, 0, 28, 26, 12, '#2b1a1e'); el(c, -8, 21, 11, 8 + Math.sin(t * 9) * 2, '#ff7a2c'); el(c, -8, 23, 6, 5 + Math.sin(t * 12) * 1.5, '#ffe07a'); po(c, [12, 10, 38, 10, 33, 16, 29, 17, 31, 26, 17, 26, 20, 17, 14, 15], '#39424f'); rr(c, 11, 8, 28, 4, 1, '#8593a5'); }
function drawCore(c, t, hp) { el(c, 0, 24, 46, 13, 'rgba(0,0,0,.3)'); po(c, [-42, 22, -34, 2, 34, 2, 42, 22], '#6a5c70'); po(c, [-34, 2, -24, -9, 24, -9, 34, 2], '#97879d'); const y = -40 + Math.sin(t * 2) * 4, g = hp > 0.5 ? ['#1fae9a', '#6df5d2', '#dcfff4'] : hp > 0.25 ? ['#c98016', '#ffc64a', '#fff2c4'] : ['#a81f33', '#ff5a5a', '#ffd2cc']; c.globalAlpha = 0.22; ci(c, 0, y, 42 + Math.sin(t * 3) * 3, g[1]); c.globalAlpha = 1; po(c, [0, y - 34, 19, y - 6, 11, y + 24, -11, y + 24, -19, y - 6], g[0]); po(c, [0, y - 34, -19, y - 6, -11, y + 24, 0, y + 8], g[1]); po(c, [0, y - 34, -19, y - 6, 0, y - 8], g[2]); }

// 스테이지 배경: 한 번만 그려 두고 재사용
const BGM = 220;
function buildBg(i, scale, margin = BGM) {
  const st = STAGES[i], cv = mkCanvas((W + margin * 2) * scale, (H + margin * 2) * scale), c = cv.getContext('2d'), R = seeded(i * 977 + 5), paths = st.path.map(makePath);
  c.scale(scale, scale); c.fillStyle = st.g[0]; c.fillRect(0, 0, W + margin * 2, H + margin * 2); c.translate(margin, margin);
  const rx = () => -margin + R() * (W + margin * 2), ry = () => -margin + R() * (H + margin * 2);
  for (let k = 0; k < 70; k++) el(c, rx(), ry(), 40 + R() * 90, 22 + R() * 40, st.g[k % 2 ? 1 : 2]);
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if ((x + y) % 2) { c.globalAlpha = 0.05; rr(c, x * TW, y * TW, TW, TW, 0, '#000'); } c.globalAlpha = 1;
  const small = { meadow: () => R() < 0.6 ? ['tuft', '#5aa33a'] : ['flower', ['#fff', '#ffd84d', '#ff8fb0'][R() * 3 | 0]], forest: () => ['tuft', '#2c6a38'], cave: () => ['pebble', '#7b7492'], desert: () => R() < 0.7 ? ['wave', '#d3a146'] : ['pebble', '#c9954a'], snow: () => ['wave', '#b4cede'], sea: () => R() < 0.5 ? ['wave', '#3b8fb0'] : ['weed', '#2fae8a'], lava: () => R() < 0.4 ? ['crack', '#ff6a2c'] : ['pebble', '#3a2329'], swamp: () => R() < 0.6 ? ['weed', '#7f9a3c'] : ['pebble', '#434d28'], sky: () => R() < 0.6 ? ['tuft', '#64ad79'] : ['flower', '#fff'], void: () => R() < 0.5 ? ['star', '#e9b8ff'] : ['crack', '#6c3fb0'] }[st.th];
  for (let k = 0; k < 330; k++) { const x = rx(), y = ry(), [d, col] = small(); if (pathDist(paths, x, y) < 38) continue;
    if (d === 'tuft') { po(c, [x - 5, y, x - 7, y - 8, x - 2, y], col); po(c, [x - 2, y, x, y - 12, x + 2, y], col); po(c, [x + 2, y, x + 7, y - 8, x + 5, y], col); } else if (d === 'flower') { for (let a = 0; a < 5; a++) ci(c, x + Math.cos(a * 1.257) * 3.4, y + Math.sin(a * 1.257) * 3.4, 2.4, col); ci(c, x, y, 2, '#f0a020'); } else if (d === 'pebble') el(c, x, y, 4 + R() * 5, 3 + R() * 2, col); else if (d === 'wave') { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y + 14, 20, -2.2, -0.9); c.stroke(); } else if (d === 'weed') ln(c, [x, y, x - 4, y - 9, x + 3, y - 17, x, y - 25], 3.5, col); else if (d === 'crack') ln(c, [x, y, x + 9, y + 5, x + 13, y - 3, x + 25, y + 2], 2.5, col); else { ci(c, x, y, 1 + R() * 2, col); } }
  const road = (w, s) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; for (const p of paths) { c.beginPath(); const q = p.pts, d = q[0], n = q[1], l = dist(d, n); c.moveTo(d.x - (n.x - d.x) / l * 260, d.y - (n.y - d.y) / l * 260); for (const z of q) c.lineTo(z.x, z.y); c.stroke(); } };
  road(66, st.p[1]); road(56, st.p[0]); c.save(); c.globalAlpha = 0.35; for (const p of paths) for (let d = 0; d < p.len; d += 22) { const q = pathAt(p, d); el(c, q.x + (R() - 0.5) * 40, q.y + (R() - 0.5) * 40, 4 + R() * 4, 3, st.p[1]); } c.restore();
  // 가장자리의 큰 장식 (경기장 밖)
  const big = []; for (let k = 0; k < 170; k++) { const x = rx(), y = ry(); if ((x < 6 || x > W - 6 || y < 0 || y > H + 26) && !paths.some(p => { const a = p.pts[0]; return Math.abs(a.x < 0 || a.x > W ? y - a.y : x - a.x) < 70; })) big.push([x, y, 0.8 + R() * 0.7]); } big.sort((a, b) => a[1] - b[1]);
  for (const [x, y, s] of big) { c.save(); c.translate(x, y); c.scale(s, s); bigDeco(c, st.th, R); c.restore(); }
  return cv;
}
function bigDeco(c, th, R) {
  el(c, 0, 2, 26, 8, 'rgba(0,0,0,.22)'); const q = R();
  if (th === 'meadow' || th === 'sky') { rr(c, -5, -22, 10, 24, 3, '#8a5a34'); ci(c, 0, -42, 25, th === 'sky' ? '#f0a8c4' : '#3f8f3a'); ci(c, -5, -47, 19, th === 'sky' ? '#ffc9dc' : '#62b44a'); }
  else if (th === 'forest') { rr(c, -5, -14, 10, 16, 2, '#5a3a20'); for (const [w, y] of [[28, -10], [23, -32], [16, -52]]) { po(c, [-w, y, 0, y - 36, w, y], '#1f5a34'); po(c, [-w, y, 0, y - 36, 2, y], '#2f7a45'); } }
  else if (th === 'cave') { po(c, [-24, 4, -14, -34, -2, -58, 10, -28, 24, 4], '#3a344e'); po(c, [-24, 4, -14, -34, -2, -58, -2, 4], '#6b6386'); if (q < 0.4) { po(c, [8, 4, 13, -24, 20, -30, 25, 4], '#9f7bff'); po(c, [8, 4, 13, -24, 16, 4], '#d9c8ff'); } }
  else if (th === 'desert') { if (q < 0.6) { rr(c, -8, -58, 16, 60, 8, '#4f8f45'); rr(c, -8, -58, 7, 60, 6, '#74b45c'); rr(c, -26, -40, 10, 20, 5, '#4f8f45'); rr(c, -24, -28, 20, 9, 4, '#4f8f45'); rr(c, 14, -48, 10, 22, 5, '#4f8f45'); rr(c, 4, -34, 18, 9, 4, '#4f8f45'); } else { po(c, [-30, 4, -20, -24, 6, -34, 28, -10, 32, 4], '#b57a3c'); po(c, [-30, 4, -20, -24, 6, -34, 0, 4], '#d69a54'); } }
  else if (th === 'snow') { rr(c, -5, -12, 10, 14, 2, '#6b4a35'); for (const [w, y] of [[28, -8], [22, -30], [15, -50]]) { po(c, [-w, y, 0, y - 34, w, y], '#5f8f9f'); po(c, [-w * 0.75, y - 8, 0, y - 34, w * 0.7, y - 9, w * 0.2, y - 14, -w * 0.2, y - 7], '#fff'); } }
  else if (th === 'sea') { const col = ['#ff7f8f', '#ffb04d', '#c77dff'][q * 3 | 0]; ln(c, [0, 0, 0, -26, -14, -44], 9, col); ln(c, [0, -18, 14, -34, 12, -52], 8, col); ln(c, [0, -8, -18, -20], 7, col); ci(c, -14, -44, 6, '#fff3'); }
  else if (th === 'lava') { po(c, [-32, 4, -12, -50, 10, -50, 32, 4], '#2f1b21'); po(c, [-32, 4, -12, -50, 0, -50, -6, 4], '#5b363c'); po(c, [-12, -50, 10, -50, 5, -30, 0, -38, -5, -22], '#ff7a2c'); }
  else if (th === 'swamp') { ln(c, [0, 0, -2, -26, -16, -46], 8, '#3b3020'); ln(c, [-1, -22, 14, -44, 24, -48], 6, '#3b3020'); ln(c, [-10, -38, -24, -40], 4, '#3b3020'); ci(c, -16, -48, 9, '#75863a'); ci(c, 22, -50, 10, '#8a9c48'); }
  else { po(c, [-18, 0, -12, -40, 2, -62, 14, -34, 18, 0], '#1b0d33'); po(c, [-18, 0, -12, -40, 2, -62, 0, 0], '#5a34a0'); po(c, [-12, -40, 2, -62, 0, -34], '#d58cff'); }
}

function drawArmor(c, k, m) { // 투구, 갑옷, 신발 아이콘
  const o = TIERS[m];
  if (k === 'helm') { po(c, [-19, 14, -20, -6, -11, -19, 6, -21, 18, -10, 20, 5, 6, 3, 3, 14], o.c); po(c, [-11, -19, 6, -21, 18, -10, 19, -5, -17, -8], o.l); rr(c, -21, -4, 41, 6, 2, o.d); po(c, [-3, -19, -15, -30, 2, -28, 8, -20], '#ff4d3d'); }
  if (k === 'chest') { po(c, [-22, -14, -10, -20, 0, -13, 10, -20, 22, -14, 18, 0, 14, 0, 13, 20, -13, 20, -14, 0, -18, 0], o.d); po(c, [-19, -12, -9, -17, 0, -9, 9, -17, 19, -12, 15, -3, 10, -3, 9, 16, -9, 16, -10, -3, -15, -3], o.c); po(c, [-9, -17, 0, -9, 0, 6, -9, -2], o.l); }
  if (k === 'boots') for (const [x, y] of [[-13, -5], [4, 2]]) { rr(c, x - 6, y - 14, 13, 24, 3, o.c); rr(c, x - 6, y + 2, 23, 11, 4, o.c); rr(c, x - 6, y + 9, 24, 5, 2, o.d); rr(c, x - 6, y - 14, 13, 6, 2, o.l); }
}
function drawCoin(c, r) { ci(c, 0, 1.5, r, '#a8690e'); ci(c, 0, 0, r, '#ffcf3a'); ci(c, 0, 0, r * 0.72, '#f0a81e'); rr(c, -r * 0.22, -r * 0.45, r * 0.44, r * 0.9, r * 0.12, '#fff0a8'); }

const iconCache = {};
function icon(kind, a, b, size = 64) { // 메뉴에 쓰는 아이콘 → dataURL
  const key = [kind, a, b].join('|'); if (iconCache[key]) return iconCache[key];
  const cv = mkCanvas(size * 2, size * 2), c = cv.getContext('2d'); c.scale(size / 32, size / 32); c.translate(32, 32);
  if (kind === 'ore') { c.translate(0, 3); drawOre(c, a, 24); }
  if (kind === 'weapon') { c.rotate(-0.78); c.translate({ dagger: -16, sword: -24, spear: -17, axe: -19, bow: -3 }[a], a === 'axe' ? 4 : 0); drawWeapon(c, a, b, { dagger: 1.7, sword: 1.35, spear: 0.85, axe: 1.45, bow: 1.25 }[a]); }
  if (kind === 'pick') { c.rotate(-0.78); c.translate(-14, 0); drawPick(c, a); }
  if (kind === 'tower') { c.translate(0, 20); c.scale(0.9, 0.9); drawTower(c, a, b); }
  if (kind === 'armor') drawArmor(c, a, b);
  if (kind === 'coin') drawCoin(c, 24);
  if (kind === 'mob') { c.translate(0, 8); drawMob(c, a, a.crown || a.horns || a.wings ? 15 : 17, 1); }
  return iconCache[key] = cv.toDataURL();
}
