// 전투 규칙(화면과 무관). hooks 로 소리/알림을 화면 쪽에 전달합니다.
let hooks = { sfx() {}, toast() {}, perk() {}, end() {}, change() {} };
const TAU = Math.PI * 2, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => Math.abs(((a - b) % TAU + TAU + Math.PI) % TAU - Math.PI);

const josa = (w, a, b) => (w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b; // 받침에 맞는 조사
// 스테이지마다 새로 시작하는 것: 골드(cash), 설계도, 곡괭이, 무기, 방어구, 광물. 단검 설계도와 화살탑 설계도만 가지고 시작
const newRun = i => ({ cash: 0, bp: ['dagger', 'arrow'], pick: 0, weapons: [], eq: [0, 0], armor: { helm: null, chest: null, boots: null }, ore: [20 + i * 3, 0, 0, 0, 0, 0, 0] });
// 계속 남는 것: 저금한 골드(gold), 숙련도, 타워 강화, 열린 스테이지, 별(1 클리어, 2 안 쓰러짐, 4 제한 시간)
const newSave = () => ({ v: 4, gold: 0, mast: {}, tup: {}, open: 1, stars: {}, diff: 1, mute: false, help: false, ...newRun(0) });
let S = newSave(), G = null;

function cleanSave(o) { // 저장 데이터는 숫자 범위를 확인하고 받아들임
  const s = newSave(), int = (v, a, b, d) => Number.isFinite(+v) ? clamp(Math.floor(+v), a, b) : d;
  if (!o || typeof o !== 'object') return s;
  s.gold = int(o.gold, 0, 999999, 0); const old = !(+o.v >= 3); let back = 0;
  for (const k in WEAPONS) { const v = int(o.mast?.[k], 0, 99999, 0); if (v) s.mast[k] = v; }
  for (const k in TOWERS) { const v = int(o.tup?.[k], 0, TUP.max, 0); if (v) s.tup[k] = v; }
  if (!(+o.v >= 4)) for (const id of new Set(Array.isArray(o.bp) ? o.bp : [])) { // 예전 저장: 한 번 사면 남던 설계도는 산 값만큼 골드로 돌려줌
    const [k, m] = String(id).split('-'), w = Object.hasOwn(WEAPONS, k); back += m === undefined ? (Object.hasOwn(V3_BP, k) ? V3_BP[k] : 0) : w || Object.hasOwn(ARMORS, k) ? OLD_BP[w ? 'w' : 'a'][m] || 0 : 0;
  }
  s.gold = Math.min(999999, s.gold + back);
  if (old) for (const w of Array.isArray(o.weapons) ? o.weapons.slice(0, 12) : []) if (w && Object.hasOwn(WEAPONS, w.t)) { const v = Math.max(s.mast[w.t] || 0, MAST.need(int(w.m, 0, 6, 0))); if (v) s.mast[w.t] = v; } // 만들었던 무기 → 숙련도
  s.open = int(o.open, 1, 10, 1); s.diff = int(o.diff, 0, 2, 1); s.mute = !!o.mute; s.help = !!o.help;
  for (let i = 0; i < 10; i++) for (let d = 0; d < 3; d++) { const v = int(o.stars?.[i + '-' + d], 0, 7, 0); if (v) s.stars[i + '-' + d] = old ? [0, 1, 3, 7][Math.min(3, v)] : v; }
  return s;
}

// ───────── 골드, 설계도, 방어구
const priced = n => Math.round(n * PRICE(G ? G.i : 0) / 5) * 5; // 이 스테이지의 값
function bpInfo(id) { // 'sword' 무기, 'helm' 방어구, 'ice' 타워
  if (Object.hasOwn(TOWERS, id)) return { kind: 'tower', price: priced(TOWERS[id].price) };
  return Object.hasOwn(BP, id) ? { kind: Object.hasOwn(WEAPONS, id) ? 'weapon' : 'armor', price: priced(BP[id]) } : null;
}
const mastLv = t => { let l = 0; while (l < MAST.max && (S.mast[t] || 0) >= MAST.need(l + 1)) l++; return l; };
const towerUp = k => 1 + TUP.up * (S.tup[k] || 0);
function buyTup(k) { const l = S.tup[k] || 0, c = TUP.cost(k, l); if (l >= TUP.max || S.gold < c) return false; S.gold -= c; S.tup[k] = l + 1; return true; }
const hasBp = id => S.bp.includes(id);
function buyBp(id) { const b = bpInfo(id); if (!b || hasBp(id) || S.cash < b.price) return false; S.cash -= b.price; S.bp.push(id); return true; }
const armorVal = (k, a = S.armor[k]) => a ? ARMORS[k].v[a.m] * (1 + (GRADES[a.g].m - 1) * 0.6) : 0;
const armorSet = () => { const { helm: h, chest: c, boots: b } = S.armor; return h && c && b && h.m === c.m && c.m === b.m; }; // 같은 재료 3부위
const maxHp = i => Math.round((100 + 12 * i + armorVal('helm')) * (armorSet() ? 1.15 : 1));
function refit() { if (!G) return; const P = G.P, m = maxHp(G.i) + P.bonus; P.hp = clamp(P.hp + m - P.max, 1, m); P.max = m; }
const goldOf = n => Math.max(1, Math.round(n * G.D.ore * (armorSet() ? 1.15 : 1)));
function earn(n, x, y) { S.cash += n; G.gold += n; if (x !== undefined && G.pop.length < 70) G.pop.push({ x, y, s: '+' + n, c: '#ffd84d', t: 0.9, gold: 1 }); }
function bank() { const n = S.cash; S.gold = Math.min(999999, S.gold + n); S.cash = 0; return n; } // 판이 끝나면 남은 골드를 저금
function dropGold(n, x, y, k = 1) { // 바닥에 떨어지는 동전. k = 나눠 떨어지는 개수
  const v = goldOf(n / k); for (let i = 0; i < k; i++) { const a = rnd(TAU), r = k > 1 ? rnd(20, 60) : rnd(4, 14); G.coins.push({ x, y, tx: clamp(x + Math.cos(a) * r, 16, W - 16), ty: clamp(y + Math.sin(a) * r * 0.7, 16, H - 16), t: 0, v, sp: 0 }); }
}
function updateCoins(dt) {
  const P = G.P, all = !G.en.length && !G.queue.length; // 웨이브가 끝나면 전부 끌려옴
  for (const c of G.coins) {
    c.t += dt; if (c.t < 0.35) { c.x += (c.tx - c.x) * 0.2; c.y += (c.ty - c.y) * 0.2; continue; } if (P.dead > 0) continue;
    const d = dist(c, P); if (d < 105 || all) c.fly = true; if (!c.fly) continue;
    c.sp = Math.min(900, c.sp + 1500 * dt); const v = c.sp * dt;
    if (d < v + 16) { c.dead = true; earn(c.v, P.x + rnd(-14, 14), P.y - 56); hooks.sfx('coin'); } else { c.x += (P.x - c.x) / d * v; c.y += (P.y - c.y) / d * v; }
  }
  G.coins = G.coins.filter(c => !c.dead);
}

const weaponStat = w => {
  const b = WEAPONS[w.t], t = TIERS[w.m];
  return { atk: b.atk * t.atk * GRADES[w.g].m * (1 + 0.1 * w.e) * (1 + MAST.up * mastLv(w.t)), rate: b.rate * t.spd, range: b.range, arc: b.arc * Math.PI / 180, crit: b.crit + (hasTrait(w, 4) ? 0.15 : 0) };
};
const hasTrait = (w, i) => w.m === i || w.a === i;
const weaponName = w => TIERS[w.m].n + ' ' + WEAPONS[w.t].n + (w.e ? ' +' + w.e : '');
const addOre = (t, n) => { S.ore[t] = Math.min(999, S.ore[t] + n); };
const pickWeighted = w => { let r = rnd(w.reduce((a, b) => a + b, 0)); for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return i; return w.length - 1; };

function makePath(pts) {
  const p = pts.map(([x, y]) => ({ x: (x + 0.5) * TW, y: (y + 0.5) * TW })); let len = 0; const seg = [];
  for (let i = 1; i < p.length; i++) { const l = dist(p[i - 1], p[i]); seg.push({ a: p[i - 1], b: p[i], s: len, l }); len += l; }
  return { pts: p, seg, len };
}
function pathAt(p, d) {
  const s = p.seg.find(s => d <= s.s + s.l) || p.seg[p.seg.length - 1], k = clamp((d - s.s) / s.l, 0, 1);
  return { x: s.a.x + (s.b.x - s.a.x) * k, y: s.a.y + (s.b.y - s.a.y) * k, dx: (s.b.x - s.a.x) / s.l, dy: (s.b.y - s.a.y) / s.l };
}
function pathDist(paths, x, y) {
  let m = 1e9;
  for (const p of paths) for (const { a, b, l } of p.seg) {
    const k = clamp(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / (l * l), 0, 1);
    m = Math.min(m, Math.hypot(x - a.x - (b.x - a.x) * k, y - a.y - (b.y - a.y) * k));
  }
  return m;
}

function startStage(i) {
  Object.assign(S, newRun(i));
  const st = STAGES[i], paths = st.path.map(makePath), last = paths[0].pts[paths[0].pts.length - 1];
  const hp0 = maxHp(i);
  G = {
    i, st, D: DIFFS[S.diff], paths, coreP: { x: last.x, y: last.y }, core: 20, coreMax: 20, t: 0, wave: 0, waves: st.waves, next: 25, queue: [], spawnT: 0,
    P: { x: 0, y: 0, vx: 0, vy: 0, hp: hp0, max: hp0, bonus: 0, face: 0, cd: 0, skill: 0, dash: 0, dashT: 0, inv: 0, dead: 0, swing: 0, mineT: 0, node: null, o2: 100, slot: 0, spin: 0, spinT: 0, hurt: 0, walk: 0 },
    in: { x: 0, y: 0, aim: 0, fire: false }, en: [], tw: [], nodes: [], respawn: [], shots: [], bad: [], zones: [], fx: [], pop: [], pickups: [], coins: [], pools: [], vents: [],
    pk: { atk: 1, rate: 1, crit: 0, mine: 1, yield: 1, tdmg: 1, trate: 1, trange: 1, move: 1, cd: 1, cost: 1 },
    gimT: 12, storm: 0, lucky: 35, combo: 0, comboT: 0, best: 0, kills: 0, got: [0, 0, 0, 0, 0, 0, 0], gold: 0, falls: 0, par: PAR(i), over: false, paused: false, shake: 0,
  };
  // 대장간은 기지에서 가까운 빈자리에
  let best = 1e9;
  for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
    const p = { x: (x + 0.5) * TW, y: (y + 0.5) * TW }, d = dist(p, G.coreP);
    if (d >= 118 && d < best && pathDist(paths, p.x, p.y) > 70) { best = d; G.forge = p; }
  }
  home0(G.P);
  if (st.gim === 'swamp') for (let k = 0; k < 9; k++) { const p = freeSpot(40); if (p) G.pools.push({ x: p.x, y: p.y, r: rnd(38, 58) }); }
  if (st.gim === 'oxygen') for (let k = 0; k < 4; k++) { const p = freeSpot(60, q => G.vents.every(v => dist(v, q) > 300) && dist(q, G.coreP) > 260); if (p) G.vents.push(p); }
  for (let k = 0; k < 16; k++) spawnNode();
  return G;
}

// 시작/부활 위치: 대장간 옆 빈 곳
function home0(P) { const o = [[0, 64], [62, 14], [-62, 14], [0, -64]].map(([x, y]) => ({ x: G.forge.x + x, y: G.forge.y + y })), q = o.find(p => p.y < H - 24 && p.x > 24 && p.x < W - 24 && dist(p, G.coreP) > 78 && pathDist(G.paths, p.x, p.y) > 40) || o[0]; P.x = q.x; P.y = q.y; }
function tileFree(x, y, forNode) {
  if (x < TW * (forNode ? 1 : 0.4) || y < TW * (forNode ? 1 : 0.4) || x > W - TW * (forNode ? 1 : 0.4) || y > H - TW * (forNode ? 1 : 0.4)) return false;
  const p = { x, y };
  return pathDist(G.paths, x, y) >= 46 && dist(p, G.coreP) > 60 && dist(p, G.forge) > 60 && !G.tw.some(t => dist(t, p) < 40) && !G.nodes.some(n => dist(n, p) < (forNode ? 66 : 40)) && !G.vents.some(v => dist(v, p) < 40);
}
function freeSpot(min = 0, ok) {
  for (let k = 0; k < 80; k++) {
    const p = { x: (Math.floor(rnd(1, COLS - 1)) + 0.5) * TW, y: (Math.floor(rnd(1, ROWS - 1)) + 0.5) * TW };
    if (tileFree(p.x, p.y, true) && pathDist(G.paths, p.x, p.y) > min && (!ok || ok(p))) return p;
  }
  return null;
}
// 지금 웨이브에 나오는 광물: 뒤로 갈수록 좋은 광물. 단, 지금 곡괭이와 무기로 따라갈 수 있는 단계까지만(하위 광물이 말라 갇히지 않게)
function oreNow() { const top = G.st.ore.length - 1, c = Math.min(top * Math.min(1, (G.wave + 0.6) / (G.waves * 0.72)), S.pick + 1.3, S.weapons.reduce((a, w) => Math.max(a, w.m), 0) + 1.8); return G.st.ore.map((_, t) => Math.exp(-((t - c) ** 2) / 1.3) + (t < c ? 0.16 : 0)); }
function freshOre() { // 웨이브마다 멀리 있는 낮은 광맥 일부를 새 광맥으로 바꿈
  const w = oreNow(), c = w.indexOf(Math.max(...w)), a = G.nodes.filter(n => !n.lucky && n.t < c && n.hp === n.max && dist(n, G.P) > 130).sort((x, y) => x.t - y.t).slice(0, 5);
  for (const n of a) { n.dead = true; } G.nodes = G.nodes.filter(n => !n.dead); a.forEach(() => spawnNode());
}
function spawnNode(at, tier, lucky) {
  const p = at || freeSpot(); if (!p) return null;
  let t = tier ?? pickWeighted(oreNow());
  const hp = TIERS[t].hp * (lucky ? 1.3 : 1), n = { x: p.x, y: p.y, t, hp, max: hp, hit: 0, seed: rnd(100), lucky: lucky ? 16 : 0 };
  G.nodes.push(n); return n;
}

// ───────── 웨이브
const mobHp = (i, w) => HP.a(i) * Math.pow(HP.z(i) / HP.a(i), (w - 1) / (STAGES[i].waves - 1)) * (i === 8 ? 0.58 : 1);
const earlyGold = () => goldOf(Math.max(0, G.next) * 0.5 * (1 + G.i * 0.2)); // 다음 웨이브를 일찍 부르면 받는 골드
function startWave(early) {
  if (G.over || G.wave >= G.waves || G.queue.length) return false;
  if (early && G.next > 1) { const n = Math.ceil(G.next * 0.35), t = pickWeighted(oreNow()), q = earlyGold(); gain(t, n, G.P.x, G.P.y - 40); earn(q, G.P.x, G.P.y - 62); hooks.sfx('coin'); hooks.toast('일찍 부르기 보너스! 골드 +' + q + ', ' + TIERS[t].n + ' +' + n); }
  G.wave++; freshOre();
  const w = G.wave, ms = G.st.mobs, avail = Math.min(ms.length, 1 + Math.floor(w * 0.75)), n = Math.round(6 + w * 1.7 + G.i * 0.6);
  for (let k = 0; k < n; k++) { let m = ms[Math.floor(rnd(avail))]; if (KINDS[m.k].core === 3 && rnd() < 0.45) m = ms[0]; G.queue.push(m); }
  if (w === G.waves) G.queue.splice(Math.floor(n / 2), 0, 'boss');
  G.spawnT = 0; G.next = 24; hooks.sfx('wave'); hooks.toast(w === G.waves ? '마지막 웨이브! ' + G.st.boss.n + ' 등장' : '웨이브 ' + w, w === G.waves);
  if (w > 1 && (w - 1) % 3 === 0) offerPerks();
  return true;
}
function offerPerks() {
  const a = PERKS.filter(p => p.n !== '기지 수리' || G.core < G.coreMax), c = [];
  while (c.length < 3) c.push(a.splice(Math.floor(rnd(a.length)), 1)[0]);
  G.paused = true; hooks.perk(c);
}
function spawnMob(m, d = 0, pi, scale = 1) {
  const boss = m === 'boss', b = boss ? G.st.boss : m, k = boss ? { hp: 30, spd: 0.42, core: 12, armor: 0.2 } : KINDS[m.k];
  const hp = mobHp(G.i, G.wave) * k.hp * G.D.hp * scale * (boss && G.i === 0 ? 0.65 : 1); // 첫 보스는 약하게
  const e = { m: b, k, boss, pi: pi ?? Math.floor(rnd(G.paths.length)), d, off: boss ? 0 : rnd(-14, 14), hp, max: hp, spd: 46 * k.spd * G.D.spd * (1 + G.i * 0.02), r: (boss ? 40 : b.r) * (scale < 1 ? 0.75 : 1), slow: 0, stun: 0, hit: 0, atk: 0, t: rnd(9), ab: 0, abT: 5, small: scale < 1, x: 0, y: 0, dir: 1 };
  place(e); G.en.push(e); return e;
}
function place(e) { const p = pathAt(G.paths[e.pi], e.d); e.x = p.x - p.dy * e.off; e.y = p.y + p.dx * e.off; if (Math.abs(p.dx) > 0.5) e.dir = Math.sign(p.dx); }

// ───────── 피해
function hurt(e, dmg, o = {}) {
  if (e.dead) return;
  if (o.crit) dmg *= 2;
  if (e.k.armor && !o.pierce) dmg *= 1 - e.k.armor;
  e.hp -= dmg; e.hit = 0.12;
  if (o.pop !== false && G.pop.length < 60) G.pop.push({ x: e.x + rnd(-10, 10), y: e.y - e.r - 6, s: String(Math.round(dmg)), c: o.crit ? '#ffe14d' : o.me ? '#ffffff' : '#ffd9c2', t: 0.7, big: o.crit });
  if (e.hp <= 0) {
    e.dead = true; G.kills++; burst(e.x, e.y, e.m.c, e.boss ? 40 : 9);
    if (o.me) { const t = curWeapon().t, l = mastLv(t); S.mast[t] = (S.mast[t] || 0) + (e.boss ? 15 : 1); if (mastLv(t) > l) { hooks.toast(WEAPONS[t].n + ' 숙련도 ' + (l + 1) + '단계! 공격력 +' + Math.round((l + 1) * MAST.up * 100) + '%'); hooks.sfx('perk'); }
      G.combo++; G.comboT = 3.5; G.best = Math.max(G.best, G.combo); }
    hooks.sfx(e.boss ? 'boom' : 'kill');
    dropGold((1.7 + G.i * 0.5) * (3 - 1.6 * G.wave / G.waves) * (e.boss ? 25 : e.k.core === 3 ? 2.5 : e.small ? 0.4 : 1) * (o.me ? 1.5 : 1), e.x, e.y, e.boss ? 14 : 1); // 직접 잡으면 1.5배
    if (e.boss) gain(pickWeighted(oreNow()), 12, e.x, e.y + 24);
    if (e.boss) G.shake = 0.6;
    if (e.k.split && !e.small) for (let j = 0; j < 2; j++) spawnMob(e.m, Math.max(0, e.d - j * 18), e.pi, 0.4);
  }
}
function hitByWeapon(e, mul = 1, opt = {}) {
  const w = curWeapon(), s = weaponStat(w), P = G.P;
  const crit = rnd() < s.crit + G.pk.crit, dmg = s.atk * mul * G.pk.atk * (1 + Math.min(0.3, G.combo * 0.01)) * rnd(0.92, 1.08), was = e.hp;
  hurt(e, dmg, { crit, me: true, pierce: hasTrait(w, 3) });
  if (hasTrait(w, 0) && e.dead) P.hp = Math.min(P.max, P.hp + 3);
  if (hasTrait(w, 1) || w.t === 'axe') knock(e, (w.t === 'dagger' ? 5 : 14) * (e.boss ? 0.15 : 1));
  if (hasTrait(w, 2) && rnd() < 0.2) chain(e, dmg * 0.6, 3, true);
  if (hasTrait(w, 5) && rnd() < 0.12) e.stun = Math.max(e.stun, e.boss ? 0.25 : 0.8);
  if (hasTrait(w, 6)) { P.hp = Math.min(P.max, P.hp + Math.min(was, dmg) * 0.03); if (rnd() < 0.12) blast(e.x, e.y, 70, dmg * 0.8, '#b45cff', true); }
  if (opt.stun) e.stun = Math.max(e.stun, e.boss ? opt.stun * 0.3 : opt.stun);
}
const knock = (e, n) => { e.d = Math.max(0, e.d - n); };
function chain(e, dmg, n, me) {
  const seen = new Set([e]); let cur = e;
  for (let k = 0; k < n; k++) {
    let b = null, bd = 120; for (const o of G.en) if (!o.dead && !seen.has(o)) { const d = dist(o, cur); if (d < bd) { bd = d; b = o; } }
    if (!b) break; G.fx.push({ k: 'bolt', x: cur.x, y: cur.y, x2: b.x, y2: b.y, t: 0.18, T: 0.18, c: '#fff27a' }); hurt(b, dmg, { me }); seen.add(b); cur = b; dmg *= 0.8;
  }
}
function blast(x, y, r, dmg, c, me, opt = {}) {
  G.fx.push({ k: 'ring', x, y, r, t: 0.3, T: 0.3, c });
  for (const e of G.en) if (!e.dead && !(opt.ground && e.k.fly) && dist(e, { x, y }) < r + e.r) hurt(e, dmg, { me, pierce: opt.pierce });
}
function burst(x, y, c, n) { if (G.fx.length < 220) for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(40, 160); G.fx.push({ k: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: rnd(0.3, 0.6), T: 0.6, c, r: rnd(2, 5) }); } }
function gain(t, n, x, y) {
  n = Math.max(1, Math.round(n)); addOre(t, n); G.got[t] += n; hooks.change();
  G.pop.push({ x, y, s: '+' + n, c: TIERS[t].l, t: 1, ore: t });
}
function hurtPlayer(d) {
  const P = G.P; if (P.inv > 0 || P.dead > 0) return;
  const df = armorVal('chest'); P.hp -= d * G.D.dmg * 100 / (100 + df); P.hurt = 0.25; P.calm = 0; hooks.sfx('ouch'); G.shake = Math.max(G.shake, 0.15);
  if (P.hp <= 0) { P.dead = 5; P.hp = 0; G.falls++; G.combo = 0; burst(P.x, P.y, '#ff5a36', 16); hooks.toast('쓰러졌다! 5초 뒤 부활'); }
}

// ───────── 플레이어
const curWeapon = () => S.weapons[S.eq[G.P.slot]] || S.weapons[0] || null; // 단검을 만들기 전에는 null
function noWeapon() { G.P.cd = 1.2; hooks.toast('무기가 없어요! 대장간에서 단검부터 만드세요'); }
function attack() {
  const P = G.P, w = curWeapon(); if (P.cd > 0 || P.dead > 0) return; if (!w) { noWeapon(); return; } const s = weaponStat(w);
  P.cd = 1 / (s.rate * G.pk.rate); P.face = G.in.aim; P.swing = P.swingT = Math.min(0.22, P.cd * 0.8); P.sdir = -(P.sdir || 1); hooks.sfx(w.t === 'bow' ? 'bow' : 'swing');
  if (w.t === 'bow') { G.shots.push({ k: 'arrow', x: P.x, y: P.y - 10, vx: Math.cos(P.face) * 620, vy: Math.sin(P.face) * 620, life: s.range / 620, me: true, hit: new Set(), n: 1, c: TIERS[w.m].l }); return; }
  let n = 0;
  for (const e of G.en) if (!e.dead && dist(e, P) < s.range + e.r && (angDiff(Math.atan2(e.y - P.y, e.x - P.x), P.face) < s.arc / 2 || dist(e, P) < e.r + 16)) { hitByWeapon(e); n++; }
  if (n) hooks.sfx('hit');
}
function skill() {
  const P = G.P, w = curWeapon(), a = G.in.aim; if (P.skill > 0 || P.dead > 0 || G.paused) return; if (!w) { if (P.cd <= 0) noWeapon(); return; }
  P.skill = P.skillT = 9 * G.pk.cd; P.face = a; hooks.sfx('skill');
  const line = (len, wid, mul, times) => {
    const x0 = P.x, y0 = P.y, x1 = clamp(P.x + Math.cos(a) * len, 20, W - 20), y1 = clamp(P.y + Math.sin(a) * len, 20, H - 20), l2 = (x1 - x0) ** 2 + (y1 - y0) ** 2 || 1;
    for (const e of [...G.en]) { const k = clamp(((e.x - x0) * (x1 - x0) + (e.y - y0) * (y1 - y0)) / l2, 0, 1); if (Math.hypot(e.x - x0 - (x1 - x0) * k, e.y - y0 - (y1 - y0) * k) < wid + e.r) for (let j = 0; j < times; j++) hitByWeapon(e, mul); }
    P.x = x1; P.y = y1; P.inv = 0.5; G.fx.push({ k: 'slash', x: x0, y: y0, x2: x1, y2: y1, t: 0.35, T: 0.35, c: TIERS[w.m].l, w: wid });
  };
  if (w.t === 'dagger') line(170, 60, 1, 8);
  else if (w.t === 'spear') line(250, 34, 4.5, 1);
  else if (w.t === 'sword') { P.spin = 4; P.spinT = 0; P.inv = 0.8; }
  else if (w.t === 'axe') { G.shake = 0.4; G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 150, t: 0.4, T: 0.4, c: '#ffb36b' }); for (const e of [...G.en]) if (!e.dead && dist(e, P) < 150 + e.r) hitByWeapon(e, 3, { stun: 1.4 }); }
  else { let b = null, bd = 460; for (const e of G.en) { const d = dist(e, P); if (d < bd && angDiff(Math.atan2(e.y - P.y, e.x - P.x), a) < 0.6) { bd = d; b = e; } }
    const x = b ? b.x : P.x + Math.cos(a) * 220, y = b ? b.y : P.y + Math.sin(a) * 220; G.zones.push({ k: 'rain', x, y, r: 95, t: 2.2, T: 2.2, tick: 0 }); }
}
function dash() {
  const P = G.P; if (P.dash > 0 || P.dead > 0) return;
  const m = Math.hypot(G.in.x, G.in.y), a = m > 0.1 ? Math.atan2(G.in.y, G.in.x) : P.face;
  P.dash = 1.6; P.dashT = 0.17; P.da = a; P.inv = 0.3; hooks.sfx('dash');
}
function updatePlayer(dt) {
  const P = G.P, I = G.in, gim = G.st.gim;
  for (const k of ['cd', 'skill', 'dash', 'inv', 'swing', 'hurt']) P[k] = Math.max(0, P[k] - dt);
  if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) { P.hp = P.max; home0(P); P.inv = 2; P.o2 = 100; } return; }
  let sp = 185 * G.pk.move * (1 + armorVal('boots') / 100), m = Math.hypot(I.x, I.y), ix = I.x, iy = I.y; if (m > 1) { ix /= m; iy /= m; }
  const pool = G.pools.some(p => dist(p, P) < p.r); if (pool) { sp *= 0.55; P.poi = (P.poi || 0) + dt; if (P.poi > 0.7) { P.poi = 0; hurtPlayer(7); } }
  if (P.dashT > 0) { P.dashT -= dt; P.vx = Math.cos(P.da) * 760; P.vy = Math.sin(P.da) * 760; if (P.dashT <= 0) { P.vx *= 0.25; P.vy *= 0.25; } }
  else { const k = 1 - Math.exp(-dt * (gim === 'ice' ? 3 : 16)); P.vx += (ix * sp - P.vx) * k; P.vy += (iy * sp - P.vy) * k; }
  P.x = clamp(P.x + P.vx * dt, 16, W - 16); P.y = clamp(P.y + P.vy * dt, 16, H - 16);
  if (m > 0.1) { P.walk += dt * 11; if (!I.fire && P.swing <= 0) P.face = Math.atan2(iy, ix); }
  for (const o of [...G.nodes, G.forge]) { const r = o === G.forge ? 34 : 30, d = dist(o, P); if (d < r && d > 0) { P.x = o.x + (P.x - o.x) / d * r; P.y = o.y + (P.y - o.y) / d * r; } }
  P.calm = (P.calm || 0) + dt; if (P.calm > 3) P.hp = Math.min(P.max, P.hp + P.max * 0.05 * dt);
  if (P.spin > 0) { P.spinT -= dt; if (P.spinT <= 0) { P.spinT = 0.2; P.spin--; G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 125, t: 0.22, T: 0.22, c: TIERS[curWeapon().m].l }); for (const e of [...G.en]) if (!e.dead && dist(e, P) < 125 + e.r) hitByWeapon(e, 1.6); } }
  if (I.fire) attack();
  // 광맥 옆에 서 있으면 자동 채굴
  let n = null, bd = 62; for (const o of G.nodes) { const d = dist(o, P); if (d < bd) { bd = d; n = o; } }
  P.node = n; P.mineT -= dt;
  if (n && !I.fire && P.swing <= 0 && P.dashT <= 0) {
    if (n.t > S.pick + 1 && !n.lucky) { if (P.mineT <= 0) { P.mineT = 1.6; G.pop.push({ x: n.x, y: n.y - 34, s: TIERS[n.t - 1].n + ' 곡괭이 필요', c: '#ff9c8a', t: 1.4 }); } }
    else if (P.mineT <= 0) { P.mineT = 0.4 / G.pk.mine; P.face = Math.atan2(n.y - P.y, n.x - P.x); mineHit(n, 1 + S.pick * 0.55); }
  } else if (P.mineT < 0) P.mineT = 0;
  if (gim === 'oxygen') {
    const ok = dist(P, G.coreP) < 120 || G.vents.some(v => dist(v, P) < 75); P.o2 = clamp(P.o2 + (ok ? 55 : -2.6) * dt, 0, 100);
    if (P.o2 <= 0) { P.poi = (P.poi || 0) + dt; if (P.poi > 0.8) { P.poi = 0; hurtPlayer(9); } }
  }
}
function mineHit(n, pow) {
  n.hp -= pow; n.hit = 0.15; hooks.sfx('mine'); burst(n.x, n.y - 8, TIERS[n.t].l, 3);
  if (n.hp <= 0) {
    n.dead = true; burst(n.x, n.y, TIERS[n.t].c, 10); hooks.sfx('break');
    gain(n.t, (n.lucky ? 7 : rnd(3, 5)) * G.pk.yield * G.D.ore, n.x, n.y - 16);
    if (!n.lucky && !n.extra) G.respawn.push(9);
  }
}

// ───────── 타워
const towerCost = k => Math.ceil(TOWERS[k].cost * G.pk.cost * (1 + 0.06 * G.tw.length));
const upCost = t => Math.ceil(TOWERS[t.k].cost * G.pk.cost * 0.9);
function build(k, m, x, y) {
  const tx = (Math.floor(x / TW) + 0.5) * TW, ty = (Math.floor(y / TW) + 0.5) * TW, c = towerCost(k);
  if (!tileFree(tx, ty)) return '여기에는 지을 수 없어요'; if (S.ore[m] < c) return TIERS[m].n + josa(TIERS[m].n, '이', '가') + ' ' + (c - S.ore[m]) + '개 부족해요';
  S.ore[m] -= c; G.tw.push({ k, m, x: tx, y: ty, cd: 0, stun: 0, over: 0, a: -1.57, spent: [[m, c]], heat: 0, tgt: null, pop: 0.25 }); hooks.sfx('build'); burst(tx, ty, '#e8d9c0', 8); hooks.change(); return '';
}
function upgrade(t, m) { const c = upCost(t); if (m <= t.m || S.ore[m] < c) return false; S.ore[m] -= c; t.m = m; t.spent.push([m, c]); t.pop = 0.25; hooks.sfx('build'); burst(t.x, t.y, TIERS[m].l, 14); hooks.change(); return true; }
function sell(t) { for (const [m, c] of t.spent) addOre(m, Math.floor(c * 0.6)); G.tw = G.tw.filter(o => o !== t); hooks.sfx('break'); hooks.change(); }
const towerRange = t => TOWERS[t.k].range * (1 + t.m * 0.03) * G.pk.trange * (G.storm > 0 ? 0.72 : 1);
function updateTower(t, dt) {
  const T = TOWERS[t.k]; t.cd -= dt * (t.over > 0 ? 2 : 1); t.over = Math.max(0, t.over - dt); t.pop = Math.max(0, t.pop - dt); t.fire = Math.max(0, (t.fire || 0) - dt);
  if (t.stun > 0) { t.stun -= dt; t.tgt = null; return; }
  if (t.k === 'drill') { if (t.cd <= 0) { t.cd = 1 / (T.rate * (1 + t.m * 0.22) * towerUp('drill')); if (G.wave) { const w = oreNow().map((v, i) => i <= t.m + 1 ? v : 0); gain(pickWeighted(w), 1, t.x, t.y - 26); } } return; }
  const R = towerRange(t), ok = e => e && !e.dead && !(T.ground && e.k.fly) && dist(e, t) < R + e.r * 0.5;
  if (t.k !== 'laser' || !ok(t.tgt)) { let b = null, bp = -1; for (const e of G.en) if (ok(e)) { const p = e.d / G.paths[e.pi].len + (e.boss && t.k === 'laser' ? 1 : 0); if (p > bp) { bp = p; b = e; } } if (b !== t.tgt) t.heat = 0; t.tgt = b; }
  const e = t.tgt; if (!e) return; t.a = Math.atan2(e.y - t.y, e.x - t.x); if (t.k === 'laser') t.heat = Math.min(3, t.heat + dt); if (t.cd > 0) return;
  t.cd = 1 / (T.rate * G.pk.trate); t.fire = 0.12; const dmg = T.dmg * TIERS[t.m].tw * G.pk.tdmg * towerUp(t.k), c = TIERS[t.m].l;
  if (t.k === 'zap') { G.fx.push({ k: 'bolt', x: t.x, y: t.y - 30, x2: e.x, y2: e.y, t: 0.18, T: 0.18, c }); hurt(e, dmg); chain(e, dmg * 0.8, 3); hooks.sfx('zap'); }
  else if (t.k === 'laser') hurt(e, dmg * (1 + t.heat), { pierce: true, pop: rnd() < 0.3 });
  else { G.shots.push({ k: t.k, x: t.x, y: t.y - 24, tgt: e, tx: e.x, ty: e.y, sp: t.k === 'cannon' ? 330 : 480, dmg, c, life: 3 }); hooks.sfx(t.k === 'cannon' ? 'cannon' : t.k === 'ice' ? 'ice' : 'shoot'); }
}

function updateShots(dt) {
  for (const s of G.shots) {
    s.life -= dt; if (s.life <= 0) s.dead = true;
    if (s.me) { s.x += s.vx * dt; s.y += s.vy * dt; for (const e of G.en) if (!s.dead && !e.dead && !s.hit.has(e) && dist(e, s) < e.r + 9) { s.hit.add(e); hitByWeapon(e); hooks.sfx('hit'); if (--s.n <= 0) s.dead = true; } continue; }
    if (s.tgt && !s.tgt.dead) { s.tx = s.tgt.x; s.ty = s.tgt.y; }
    const a = Math.atan2(s.ty - s.y, s.tx - s.x), d = Math.hypot(s.tx - s.x, s.ty - s.y), v = s.sp * dt; s.a = a;
    if (d > v + 6) { s.x += Math.cos(a) * v; s.y += Math.sin(a) * v; continue; }
    s.dead = true;
    if (s.k === 'arrow') { if (!s.tgt.dead) hurt(s.tgt, s.dmg); }
    else if (s.k === 'cannon') blast(s.tx, s.ty, TOWERS.cannon.splash, s.dmg, '#ff9a4a', false, { ground: 1, pierce: 1 });
    else { G.fx.push({ k: 'ring', x: s.tx, y: s.ty, r: 55, t: 0.3, T: 0.3, c: '#a8ecff' }); for (const e of G.en) if (!e.dead && dist(e, { x: s.tx, y: s.ty }) < 55 + e.r) { hurt(e, s.dmg); e.slow = 1.8; } }
  }
  for (const b of G.bad) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.life <= 0) b.dead = true; else if (dist(b, G.P) < 20 && G.P.dead <= 0) { b.dead = true; hurtPlayer(b.dmg); } }
}

function updateEnemy(e, dt) {
  e.t += dt; e.hit = Math.max(0, e.hit - dt); e.slow = Math.max(0, e.slow - dt); e.atk -= dt;
  if (e.stun > 0) e.stun -= dt; else e.d += e.spd * (e.slow > 0 ? (e.boss ? 0.75 : 0.55) : 1) * (e.boss && e.hp < e.max / 2 ? 1.25 : 1) * dt;
  place(e); const P = G.P, dmg = 8 + G.i * 2.6 * (0.35 + 0.65 * G.wave / G.waves);
  if (P.dead <= 0 && dist(e, P) < e.r + 15 && e.atk <= 0) { e.atk = 0.9; hurtPlayer(dmg * (e.boss ? 2 : e.k.core === 3 ? 1.5 : 1)); }
  if (e.k.heal) { e.ab -= dt; if (e.ab <= 0) { e.ab = 2.5; G.fx.push({ k: 'ring', x: e.x, y: e.y, r: 95, t: 0.5, T: 0.5, c: '#7dffb0' }); for (const o of G.en) if (o !== e && !o.boss && dist(o, e) < 95) o.hp = Math.min(o.max, o.hp + o.max * 0.12); } }
  if (e.boss) { e.abT -= dt; if (e.abT <= 0 && e.d > 60) { e.abT = e.hp < e.max / 2 ? 3.4 : 5; bossAct(e, e.m.ab[e.ab++ % e.m.ab.length], dmg); } }
  if (e.d >= G.paths[e.pi].len - 24) { e.dead = true; e.leak = true; G.core -= e.k.core; G.shake = 0.35; hooks.sfx('core'); burst(e.x, e.y, '#ff5a5a', 12); if (G.core <= 0) { G.core = 0; finish(false); } }
}
function bossAct(e, a, dmg) {
  const P = G.P;
  if (a === 'summon') { for (let k = 0; k < 4; k++) spawnMob(G.st.mobs[0], Math.max(0, e.d - 30 + k * 20), e.pi, 0.6); hooks.toast(e.m.n + josa(e.m.n, '이', '가') + ' 부하를 불렀다!'); }
  else if (a === 'stun') { const n = G.tw.filter(t => dist(t, e) < 210); n.forEach(t => t.stun = 3); G.fx.push({ k: 'ring', x: e.x, y: e.y, r: 210, t: 0.6, T: 0.6, c: '#ff5cc8' }); hooks.toast('포효! 주변 타워가 3초간 멈춤'); G.shake = 0.3; hooks.sfx('roar'); }
  else if (a === 'shots') { const n = 12, o = rnd(TAU); for (let k = 0; k < n; k++) G.bad.push({ x: e.x, y: e.y, vx: Math.cos(o + k * TAU / n) * 150, vy: Math.sin(o + k * TAU / n) * 150, life: 3, dmg: dmg * 1.3 }); hooks.sfx('roar'); }
  else if (P.dead <= 0) { const near = dist(P, e) < 380; G.zones.push({ k: 'slam', x: near ? P.x : e.x, y: near ? P.y : e.y, r: 85, t: 1.15, T: 1.15, dmg: dmg * 2.6 }); }
}

function updateWorld(dt) {
  const P = G.P;
  for (const z of G.zones) {
    z.t -= dt;
    if (z.k === 'rain') { z.tick -= dt; if (z.tick <= 0) { z.tick = 0.2; hooks.sfx('bow'); for (const e of [...G.en]) if (!e.dead && dist(e, z) < z.r + e.r) hitByWeapon(e, 0.75); } }
    if (z.t <= 0) {
      z.dead = true;
      if (z.k === 'slam' || z.k === 'meteor') { G.shake = 0.3; hooks.sfx('boom'); G.fx.push({ k: 'ring', x: z.x, y: z.y, r: z.r, t: 0.35, T: 0.35, c: '#ff7a3c' }); burst(z.x, z.y, '#ffb36b', 14); if (dist(P, z) < z.r + 8) hurtPlayer(z.dmg); }
      if (z.k === 'meteor') { blast(z.x, z.y, z.r, mobHp(G.i, G.wave || 1) * 0.8, '#ff7a3c'); if (tileFree(z.x, z.y, true) && G.nodes.length < 22) { const n = spawnNode({ x: z.x, y: z.y }, pickWeighted([0, 0, 0, 3, 5, 3])); if (n) n.extra = 1; } }
    }
  }
  for (const q of G.pickups) { q.t -= dt; if (q.t <= 0) q.dead = true; else if (dist(q, P) < 34 && P.dead <= 0) { q.dead = true; P.hp = Math.min(P.max, P.hp + 40); G.pop.push({ x: q.x, y: q.y - 14, s: '+40 체력', c: '#8dff9e', t: 1 }); hooks.sfx('perk'); } }
  for (const n of G.nodes) { n.hit = Math.max(0, n.hit - dt); if (n.lucky) { n.lucky -= dt; if (n.lucky <= 0) n.dead = true; } }
  G.respawn = G.respawn.map(t => t - dt); while (G.respawn.length && G.respawn[0] <= 0) { G.respawn.shift(); spawnNode(); }
  G.lucky -= dt; if (G.lucky <= 0) { G.lucky = rnd(40, 60); const top = Math.min(6, G.st.ore.length), n = spawnNode(freeSpot(60), top, true); if (n) { hooks.toast('황금 광맥 출현! ' + TIERS[top].n + ' 획득 기회 (16초)'); hooks.sfx('perk'); } }
  G.storm = Math.max(0, G.storm - dt); G.gimT -= dt;
  if (G.gimT <= 0) switch (G.st.gim) {
    case 'heal': { G.gimT = 14; const p = freeSpot(); if (p) G.pickups.push({ x: p.x, y: p.y, t: 20 }); break; }
    case 'sand': G.gimT = 34; G.storm = 10; hooks.toast('모래폭풍! 타워 사거리 감소'); break;
    case 'meteor': G.gimT = 5; for (let k = 0; k < 2; k++) { const p = k ? { x: P.x + rnd(-60, 60), y: P.y + rnd(-60, 60) } : freeSpot() || P; G.zones.push({ k: 'meteor', x: (Math.floor(p.x / TW) + 0.5) * TW, y: (Math.floor(p.y / TW) + 0.5) * TW, r: 62, t: 1.6, T: 1.6, dmg: 30 }); } break;
    case 'thunder': { G.gimT = 7; const t = G.tw.filter(t => t.k !== 'drill')[Math.floor(rnd(G.tw.length))]; if (t) { t.over = 6; G.fx.push({ k: 'bolt', x: t.x + 30, y: t.y - 420, x2: t.x, y2: t.y - 24, t: 0.35, T: 0.35, c: '#fff27a' }); hooks.sfx('zap'); } break; }
    case 'void': { G.gimT = 13; const a = G.en.filter(e => !e.boss && e.d > 50 && e.d < G.paths[e.pi].len * 0.7).slice(0, 4); for (const e of a) { G.fx.push({ k: 'ring', x: e.x, y: e.y, r: 34, t: 0.4, T: 0.4, c: '#e05cff' }); e.d += 130; place(e); G.fx.push({ k: 'ring', x: e.x, y: e.y, r: 34, t: 0.5, T: 0.5, c: '#e05cff' }); } if (a.length) hooks.toast('공허의 균열! 적이 순간이동'); break; }
    default: G.gimT = 99;
  }
}

function update(dt) {
  if (!G || G.over || G.paused) return;
  G.t += dt; G.shake = Math.max(0, G.shake - dt); G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
  if (G.queue.length) { G.spawnT -= dt; if (G.spawnT <= 0) { G.spawnT = Math.max(0.42, 1.05 - G.wave * 0.05); spawnMob(G.queue.shift()); } }
  else if (G.wave < G.waves) { if (!G.en.length && G.wave && G.next > 6) G.next = 6; G.next -= dt; if (G.next <= 0) startWave(); if (G.paused) return; }
  else if (!G.en.length && G.wave) return finish(true);
  updatePlayer(dt); for (const t of G.tw) updateTower(t, dt); updateShots(dt); for (const e of [...G.en]) if (!e.dead) updateEnemy(e, dt); updateWorld(dt);
  updateCoins(dt);
  for (const f of G.fx) { f.t -= dt; if (f.k === 'bit') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 380 * dt; } }
  for (const p of G.pop) { p.t -= dt; p.y -= 34 * dt; }
  const live = o => !o.dead, tm = o => o.t > 0;
  G.en = G.en.filter(live); G.shots = G.shots.filter(live); G.bad = G.bad.filter(live); G.zones = G.zones.filter(live); G.nodes = G.nodes.filter(live); G.pickups = G.pickups.filter(live); G.fx = G.fx.filter(tm); G.pop = G.pop.filter(tm);
}
function finish(win) {
  if (G.over) return; G.over = true; G.win = win; G.reward = null; for (const c of G.coins) earn(c.v); G.coins = [];
  if (win) {
    G.mask = 1 | (G.falls ? 0 : 2) | (G.t <= G.par ? 4 : 0); const k = G.i + '-' + S.diff, had = S.stars[k] || 0, fresh = G.mask & ~had, first = !had; S.stars[k] = had | G.mask; G.fresh = fresh;
    if (G.i + 2 > S.open) S.open = Math.min(10, G.i + 2);
    G.reward = goldOf((first ? 40 : 10) + G.i * (first ? 25 : 8) + [2, 4].filter(b => fresh & b).length * (25 + G.i * 15)); earn(G.reward);
  }
  G.saved = bank();
  hooks.sfx(win ? 'win' : 'lose'); hooks.end(win);
}

// ───────── 대장간: 한 티어씩. 새로 만드는 장비는 지금 가장 좋은 무기의 티어부터 만들 수 있음. 새 재료와 바로 아래 재료가 함께 필요
const ownOf = k => Object.hasOwn(ARMORS, k) ? S.armor[k] : S.weapons.find(w => w.t === k) || null;
const nextTier = k => { const o = ownOf(k); return o ? o.m + 1 : S.weapons.reduce((a, w) => Math.max(a, w.m), 0); };
const needs = (k, m) => { const c = (WEAPONS[k] || ARMORS[k]).cost; return m ? [[m, c], [m - 1, Math.ceil(c * 0.35)]] : [[0, c]]; };
const canMake = k => { const m = nextTier(k); return m <= 6 && hasBp(k) && S.cash >= FEE[m] && needs(k, m).every(([t, n]) => S.ore[t] >= n); };
function payMake(k) { const m = nextTier(k); S.cash -= FEE[m]; for (const [t, n] of needs(k, m)) S.ore[t] -= n; }
const gradeOf = score => { let g = 0; GRADES.forEach((x, i) => { if (score >= x.min) g = i; }); return g === 4 && rnd() < 0.15 ? 5 : g; };
function finishMake(k, score) { // 등급은 지금까지 중 가장 좋은 것을 유지
  const g = gradeOf(score), o = ownOf(k), m = nextTier(k);
  if (o) { o.m++; o.g = Math.max(o.g, g); if (o.a === o.m) { o.a = -1; addOre(o.m, 6); } }
  else if (Object.hasOwn(ARMORS, k)) S.armor[k] = { m, g };
  else { S.weapons.push({ t: k, m, g, e: 0, a: -1 }); if (S.weapons.length > 1 && S.eq[0] === S.eq[1]) S.eq[G.P.slot] = S.weapons.length - 1; }
  if (Object.hasOwn(ARMORS, k)) refit(); return g;
}
function addTrait(w, a) { if (a === w.m || a === w.a || S.ore[a] < 6) return false; S.ore[a] -= 6; w.a = a; return true; }
const enhCost = w => 4 + w.e * 2;
function enhance(w) { const c = enhCost(w); if (w.e >= 10 || S.ore[w.m] < c) return null; S.ore[w.m] -= c; const ok = rnd() < ENH[w.e]; if (ok) w.e++; return ok; }
const pickCost = () => PICK.ore(S.pick), pickGold = () => priced(PICK.gold(S.pick));
function upPick() { const t = S.pick + 1; if (t > 6 || S.ore[t] < pickCost() || S.cash < pickGold()) return false; S.ore[t] -= pickCost(); S.cash -= pickGold(); S.pick = t; return true; }
