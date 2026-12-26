// 게임 엔진: 저장, 능력치, 물리, 전투, 보스, 그리기
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };

const Game = (() => {
  let S = null, slot = 0;                 // S: 저장되는 값
  let map, mobs = [], drops = [], shots = [], fx = [], nums = [], zones = [], P, spawnQ = [], raid = null, allies = [];
  let banner = null, cam = { x: 0, y: 0 }, time = 0, shake = 0, saveT = 0, fade = 0;
  const keys = new Set(), pressed = new Set();

  /* ---------- 저장 ---------- */
  const KEY = 'brandel-save-v1', mem = {};
  const store = {
    all() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return mem; } },
    put(i, d) { const a = store.all(); if (d) a[i] = d; else delete a[i]; if (d) mem[i] = d; else delete mem[i]; try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch { return false; } },
  };
  function save() { if (S) { saveT = 0; S.at = Date.now(); return store.put(slot, S); } }
  function valid(d) { return !!(d && d.v === 1 && CLASSES[d.cls] && MAPS[d.map] && Array.isArray(d.inv) && d.st && d.eq && d.bag && d.q && d.sk && [d.lv, d.exp, d.gold].every(Number.isFinite)); }
  function create(i, name, cls) { P = null;
    const w = CLASSES[cls].weapon;
    S = { v: 1, name, cls, lv: 1, exp: 0, gold: 50, hp: 1, mp: 1, st: { str: 4, dex: 4, int: 4, vit: 4 }, ap: 0, sp: 0, sk: { [CLASSES[cls].skills[0]]: 1 }, inv: [], eq: { weapon: { id: w + 1, r: 0, b: {} }, armor: { id: 'armor1', r: 0, b: {} } }, bag: { hp1: 5, mp1: 5 }, q: {}, qk: {}, map: 'town', seen: { town: 1 }, adv: 0, time: 0, kills: 0, deaths: 0, raid: { w: {}, n: 0 } };
    S.st[CLASSES[cls].main] = 10; slot = i; const t = stats(); S.hp = t.hp; S.mp = t.mp; enter('town', 440, 560); save();
  }
  function load(i) { const d = store.all()[i]; if (!valid(d)) return false; S = JSON.parse(JSON.stringify(d)); slot = i; P = null; // 앞 캐릭터의 강화 효과를 넘기지 않는다
    for (const k in S.bag) if (!ITEMS[k]) delete S.bag[k]; // 옛 저장에만 있는 물건
    if (S.hp <= 0) S.hp = 1; S.seen ||= { town: 1 }; S.raid ||= { w: {}, n: 0 }; const M = MAPS[S.map]; if (M.back) enter(...M.back); else enter(S.map, M.safe || 90, 560); return true; }
  function quit() { save(); S = null; map = null; }

  /* ---------- 능력치 ---------- */
  const isEquip = id => ITEMS[id].type === 'equip';
  function eqStat(e) { const o = { atk: 0, def: 0, hp: 0, spd: 0, str: 0, dex: 0, int: 0, vit: 0 }, it = ITEMS[e.id]; for (const k in o) o[k] = (it[k] || 0) + (e.b[k] || 0) + (it.all && STATS[k] ? it.all : 0); return o; }
  let stC = null;
  function stats(eqOverride) {
    if (!eqOverride && stC) return stC;
    const c = CLASSES[S.cls], s = { ...S.st }, x = { atk: 0, def: 0, hp: 0, spd: 0 }, eq = eqOverride || S.eq;
    for (const k in eq) if (eq[k]) { const e = eqStat(eq[k]); for (const t in STATS) s[t] += e[t]; for (const t in x) x[t] += e[t]; }
    const L = S.lv - 1, sh = P?.buff?.shout ? 1 + SKILLS.shout.pow(S.sk.shout) / 100 : 1, wi = P?.buff?.wind ? SKILLS.wind.pow(S.sk.wind) : 0;
    const r = {
      ...s, atk: Math.round((x.atk + s[c.main] * .8) * sh * (S.adv ? 1.1 : 1)), def: Math.round((x.def + s.vit * .5 + (S.cls === 'war' ? 0 : s.str * .3)) * sh),
      hp: c.hp + c.hpLv * L + s.vit * 6 + x.hp - 24, mp: Math.round(c.mp + c.mpLv * L + (s.int - 4) * (S.cls === 'mag' ? 1.2 : 3)), crit: Math.min(60, 5 + s.dex * (S.cls === 'arc' ? .15 : .25) + wi), spd: Math.round((132 + x.spd) * (1 + wi / 100)),
    };
    if (!eqOverride) stC = r; return r;
  }
  function dirty() { stC = null; const t = stats(); S.hp = Math.min(S.hp, t.hp); S.mp = Math.min(S.mp, t.mp); UI.refresh(); }
  function makeEquip(id, minR = 0) {
    const it = ITEMS[id], x = Math.random(), r = Math.max(minR, x < .06 ? 2 : x < .28 ? 1 : 0), b = {}, k = RARITY[r].bonus;
    if (k) { const v = Math.max(1, Math.round(k * (it.tier + rnd(0, 1.5)))); b[CLASSES[S.cls].main] = v; if (it.slot === 'weapon') b.atk = Math.round(k * it.tier * 1.3); else b.def = Math.round(k * it.tier * .8); if (r > 1) b.hp = 12 * it.tier; }
    return { id, r, b };
  }
  function randomEquip(tier, minR = 0) { const s = ['weapon', 'helm', 'armor', 'boots'][Math.random() * 4 | 0]; return makeEquip((s === 'weapon' ? CLASSES[S.cls].weapon : s) + tier, minR); }
  const INV_MAX = 30;
  function give(id, n = 1, eq) {
    if (id.startsWith('WEAPON')) { id = CLASSES[S.cls].weapon + id.slice(6); eq = makeEquip(id, 1); }
    if (isEquip(id)) { for (let i = 0; i < n; i++) S.inv.push(eq || makeEquip(id)); } else S.bag[id] = (S.bag[id] || 0) + n;
    UI.toast(`${josa(ITEMS[id].name, '을', '를')} 얻었습니다${n > 1 ? ` (${n}개)` : ''}`); UI.refresh();
  }
  function equip(i) {
    const e = S.inv[i], it = ITEMS[e.id]; if (it.cls && it.cls !== S.cls) return UI.toast('다른 직업의 무기입니다', 'bad'); if (S.lv < it.lv) return UI.toast(`레벨 ${it.lv}부터 착용할 수 있습니다`, 'bad');
    const old = S.eq[it.slot]; S.inv.splice(i, 1); if (old) S.inv.push(old); S.eq[it.slot] = e; Sound.play('item'); dirty(); save();
  }
  function unequip(s) { if (!S.eq[s]) return; if (S.inv.length >= INV_MAX) return UI.toast('가방이 가득 찼습니다', 'bad'); S.inv.push(S.eq[s]); delete S.eq[s]; dirty(); }
  function use(id) {
    if (!S.bag[id] || P.dead) return UI.toast(`${josa(ITEMS[id].name, '이', '가')} 없습니다`, 'bad'); const it = ITEMS[id], t = stats();
    if (it.hp) { if (S.hp >= t.hp) return UI.toast('HP가 가득 찼습니다'); const v = Math.min(it.hp, t.hp - S.hp); S.hp += v; num(P.x, P.y - 50, '+' + Math.round(v), '#7dea7a'); }
    if (it.mp) { if (S.mp >= t.mp) return UI.toast('MP가 가득 찼습니다'); const v = Math.min(it.mp, t.mp - S.mp); S.mp += v; num(P.x, P.y - 50, '+' + Math.round(v), '#8fc4ff'); }
    if (id === 'scroll') { if (S.map === 'town') return UI.toast('이미 마을에 있습니다'); enter('town', 440, 560); Sound.play('portal'); }
    if (!--S.bag[id]) delete S.bag[id]; Sound.play('drink'); UI.refresh();
  }
  function quick(k) { const miss = stats()[k] - S[k], own = [4, 3, 2, 1].map(i => k + i).filter(i => S.bag[i]); use(own.find(i => miss >= ITEMS[i][k] * .6) || own.at(-1) || k + '1'); }
  function addExp(n) {
    if (S.lv >= MAX_LV) return; S.exp += n;
    while (S.exp >= needExp(S.lv) && S.lv < MAX_LV) {
      S.exp -= needExp(S.lv); S.lv++; S.ap += 5; S.sp++; stC = null; const t = stats(); S.hp = t.hp; S.mp = t.mp; Sound.play('level'); num(P.x, P.y - 74, '레벨 업!', '#ffe45a', 20);
      for (let i = 0; i < 36; i++) spark(P.x + rnd(-14, 14), P.y - rnd(0, 50), ['#ffe45a', '#fff6c0', '#ff9a4a'][i % 3], rnd(-70, 70), rnd(-170, -30), .9);
      fx.push({ k: 'pillar', x: P.x, y: P.y, t: 0, d: .8 }); UI.toast(`레벨 ${S.lv} 달성! 능력치 5점과 스킬 1점을 받았습니다`, 'good');
      for (const s of CLASSES[S.cls].skills) if (SKILLS[s].lv === S.lv && !SKILLS[s].adv) UI.toast(`${josa(SKILLS[s].name, '을', '를')} 배울 수 있습니다 (K)`, 'good');
    }
    dirty();
  }
  function addStat(k, n = 1) { n = Math.min(n, S.ap); if (n > 0) { S.ap -= n; S.st[k] += n; Sound.play('ui'); dirty(); } }
  function autoStat() { const m = CLASSES[S.cls].main, v = Math.floor(S.ap / 5); addStat(m, S.ap - v); addStat('vit', S.ap); }
  function addSkill(id) { const l = S.sk[id] || 0; if (S.sp < 1 || l >= SKILL_MAX || S.lv < SKILLS[id].lv || (SKILLS[id].adv && !S.adv)) return; S.sp--; S.sk[id] = l + 1; Sound.play('ui'); dirty(); }

  /* ---------- 퀘스트 ---------- */
  const qAvail = q => !S.q[q.id] && (!q.need || S.q[q.need] === 2);
  const qTotal = q => (q.kill || q.collect || q.raid || [0, 1])[1];
  const qCount = q => q.raid ? Math.min(q.raid[1], S.qk[q.id] || 0) : q.kill ? Math.min(q.kill[1], S.qk[q.id] || 0) : q.collect ? Math.min(q.collect[1], S.bag[q.collect[0]] || 0) : 1;
  const qEnd = q => q.end || q.npc;
  const qGoal = q => q.raid ? `${q.raid[0] ? MOBS[q.raid[0]].name + ' ' : ''}레이드 승리` : q.kill ? `${MOBS[q.kill[0]].name} 처치` : q.collect ? `${ITEMS[q.collect[0]].name} 수집` : `${NPCS[qEnd(q)].name}에게 가기`;
  const qReady = q => S.q[q.id] === 1 && qCount(q) >= qTotal(q);
  const npcMark = id => QUESTS.some(q => qEnd(q) === id && qReady(q)) ? '?' : QUESTS.some(q => q.npc === id && qAvail(q)) ? '!' : '';
  function qAccept(q) { S.q[q.id] = 1; S.qk[q.id] = 0; Sound.play('quest'); UI.toast(`퀘스트 시작: ${q.name}`, 'good'); if (q.ch && !QUESTS.some(o => o !== q && o.ch === q.ch && S.q[o.id])) banner = { a: q.ch + '장', b: CHAPTERS[q.ch], t: 0 }; UI.refresh(); save(); }
  function qFinish(q) {
    if (!qReady(q)) return; S.q[q.id] = 2; if (q.collect && !(S.bag[q.collect[0]] -= q.collect[1])) delete S.bag[q.collect[0]];
    S.gold += q.gold; UI.toast(`퀘스트 완료: ${q.name}`, 'good'); for (const [id, n] of q.items) give(id, n); if (q.adv) { S.adv = 1; S.sk[CLASSES[S.cls].skills[4]] = 1; banner = { a: '2차 전직', b: CLASSES[S.cls].up, t: 0 }; UI.toast(`${josa(SKILLS[CLASSES[S.cls].skills[4]].name, '을', '를')} 익혔습니다 (V)`, 'good'); } addExp(q.exp); Sound.play('quest'); save(); if (q.id === 's29' || q.id === 's42') setTimeout(() => S && UI.open('ending', q.id), 900);
  }
  const curQuest = () => QUESTS.find(q => S.q[q.id] === 1) || QUESTS.find(q => !q.side && qAvail(q)) || QUESTS.find(qAvail);
  const npcsHere = () => map.npcs.filter(([, , f, u]) => (!f || S.q[f] >= 1) && !(u && S.q[u] >= 1));
  const ports = () => map.portals.filter(p => !p.hide || !shut(p));
  const shut = p => (p.lv && S.lv < p.lv) || (p.q && !S.q[p.q]);

  /* ---------- 맵 ---------- */
  function enter(id, x, y) {
    S.map = id; map = MAPS[id]; S.seen[id] = 1; drops = []; shots = []; fx = []; nums = []; zones = []; spawnQ = []; mobs = []; fade = 1; raid = null; allies = [];
    P = { x, y, vx: 0, vy: 0, face: 1, plat: 0, rope: null, act: null, inv: 1, buff: P && !P.dead ? P.buff : {}, cd: {}, anim: 0, drop: -1, dropT: 0, still: 0, dead: 0, dash: 0 }; stC = null;
    for (const [m, pl, n, a, b] of map.spawns) for (let i = 0; i < n; i++) spawn({ m, pl, a, b });
    cam.x = x - view.w / 2; cam.y = 640; Sound.bgm(map.song || map.theme); UI.mapName(map.name); UI.refresh();
  }

  /* ---------- 레이드 ---------- */
  const raidOpen = r => S.q[r.need] === 2, raidLv = (r, d) => r.lv + DIFF[d].lv;
  const raidTier = (r, d) => { let t = r.tier; while (ITEMS['armor' + (t + 1)]?.lv <= raidLv(r, d)) t++; return t; };
  const raidPay = (r, d) => ({ exp: Math.round(1.6 * raidLv(r, d) ** 2.5 * DIFF[d].exp), gold: Math.round(raidLv(r, d) ** 2 * DIFF[d].gold) });
  function raidStart(i, d, picks) {
    const r = RAIDS[i], lv = raidLv(r, d), D = DIFF[d], cost = picks.reduce((n, k) => n + hireCost(k, lv), 0); if (!raidOpen(r) || picks.length > HIRE_MAX || S.gold < cost) return false;
    S.gold -= cost; S.raid.hire = picks; enter('raid_' + r.id, 90, 560); raid = { r, i, d, lv, t: 0 }; const t = stats(), pay = raidPay(r, d); S.hp = t.hp; S.mp = t.mp;
    spawn({ m: r.id, pl: 0, a: 760, b: 780 }); const m = mobs[0]; m.d = { ...MOBS[r.id], lv, hp: Math.round(33 * lv ** 2.4 * D.hp), atk: Math.round(4.65 * lv * (1 + lv / 40) * D.atk), exp: pay.exp, drops: [] }; m.hp = m.d.hp;
    const seen = {}; allies = picks.map((k, n) => { const h = HIRE[k], q = seen[k] = (seen[k] ?? -1) + 1, hp = Math.round(t.hp * h.hp); return { k, h, name: h.names[q], x: 130 + n * 34, y: 560, vy: 0, hp, max: hp, face: 1, t: n, cd: 1 + n * .3, act: 0, hit: 0, inv: 0, down: 0, go: 0, hc: 3, off: n * 26 - 20, dg: new WeakMap() }; });
    banner = { a: `레이드 · ${D.name}`, b: r.place, t: 0 }; UI.refresh(); save(); return true;
  }
  function raidWin() {
    const { r, i, d } = raid, w = S.raid.w[r.id] ||= [0, 0, 0], first = !w[d], T = raidTier(r, d), pay = raidPay(r, d); w[d]++; S.raid.n++; raid.won = 1;
    const loot = [[1], [1, 2], [3, 2]][d].map(q => randomEquip(T, q)); if (first || Math.random() < .35) loot.push(makeEquip('charm' + i, DIFF[d].r)); S.inv.push(...loot); S.gold += pay.gold; raid.loot = loot; raid.pay = pay; raid.first = first;
    for (const q of QUESTS) if (S.q[q.id] === 1 && q.raid && (!q.raid[0] || q.raid[0] === r.id) && qCount(q) < q.raid[1]) { S.qk[q.id]++; if (qReady(q)) UI.toast(`${josa(NPCS[qEnd(q)].name, '을', '를')} 찾아가세요: ${q.name} 완료`, 'good'); }
    const me = raid; setTimeout(() => { if (S && raid === me && !P.dead) { Sound.play('quest'); UI.open('raidwin'); } }, 1500);
  }
  const alive = () => allies.filter(a => !a.down);
  function hurtAlly(a, atk, from) {
    if (a.down || a.inv > 0) return; const t = stats(), v = Math.max(1, Math.round(atk * rnd(.88, 1.12) * (1 - t.def / (t.def + 70)) * a.h.take)); a.hp -= v; a.inv = .8; a.hit = .15; num(a.x, a.y - 54, v, '#ffb0a0', 12);
    if (a.hp <= 0) { a.hp = 0; a.down = 20; a.y = 560; a.vy = 0; UI.toast(`${a.h.name} ${josa(a.name, '이', '가')} 쓰러졌습니다. 20초 뒤에 일어납니다`, 'bad'); }
  }
  function allyStep(a, dt) {
    a.t += dt; a.cd -= dt; a.hit -= dt; a.inv -= dt; a.act -= dt; a.go = 0; if (a.down) { a.down -= dt; if (a.down <= 0) { a.down = 0; a.hp = a.max * .5; a.inv = 1.5; fx.push({ k: 'ring', x: a.x, y: a.y - 24, t: 0, d: .4, r: 40, c: '#ffe45a' }); } return; }
    if (a.y < 560 || a.vy < 0) { a.vy += 1400 * dt; a.y = Math.min(560, a.y + a.vy * dt); if (a.y >= 560) a.vy = 0; }
    const ground = a.y >= 560, hop = () => { if (ground) a.vy = -470; }, dodge = z => { if (!a.dg.has(z)) a.dg.set(z, Math.random() < a.h.dodge); return a.dg.get(z); }, move = d => { a.face = d; a.go = 1; a.x = clamp(a.x + d * 165 * dt, 20, map.w - 20); };
    if (shots.some(s => s.foe && s.thru && Math.abs(s.x - a.x) < 62 && (s.vx > 0) === (s.x < a.x) && dodge(s))) hop();
    const z = zones.find(z => Math.abs(a.x - z.x) < z.w / 2 + 12 && dodge(z)); if (z) { if (z.k === 'stomp' || z.k === 'breath') { if (z.t < .33) hop(); } else return move(a.x < 60 ? 1 : a.x > map.w - 60 ? -1 : Math.sign(a.x - z.x) || 1); }
    if (a.k === 'healer' && (a.hc -= dt) <= 0) { const t = stats(), low = !P.dead && S.hp < t.hp * .8, L = alive().filter(o => o.hp < o.max * .8); if (low || L.length) { a.hc = 6; a.act = .5; Sound.play('drink'); if (!P.dead) { const v = Math.min(t.hp * .14, t.hp - S.hp); S.hp += v; if (v > 1) num(P.x, P.y - 50, '+' + Math.round(v), '#7dea7a'); fx.push({ k: 'ring', x: P.x, y: P.y - 24, t: 0, d: .4, r: 36, c: '#9ff0a8' }); UI.refresh(); } for (const o of alive()) { o.hp = Math.min(o.max, o.hp + o.max * .14); fx.push({ k: 'ring', x: o.x, y: o.y - 24, t: 0, d: .4, r: 30, c: '#9ff0a8' }); } } }
    const L = mobs.filter(m => !m.dead), T = L.filter(m => !m.d.boss && Math.abs(m.x - a.x) < 190).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0] || L.find(m => m.d.boss); if (!T) { const d = P.x - a.x; if (Math.abs(d) > 70 + a.off) move(Math.sign(d)); return; }
    const dx = T.x - a.x, reach = a.h.range + T.d.w / 2, side = Math.sign(-dx) || -1, want = clamp(T.x + side * (reach - 14 + (a.h.range > 60 ? a.off : a.off * .3)), 30, map.w - 30), gap = want - a.x;
    if (a.act <= 0 && Math.abs(gap) > 16 && (Math.abs(dx) > reach || Math.abs(dx) < reach - 70)) move(Math.sign(gap)); else a.face = Math.sign(dx) || 1;
    if (a.cd <= 0 && Math.abs(dx) <= reach + 30) {
      a.cd = a.h.cd * rnd(.9, 1.1); a.act = .4; a.face = Math.sign(dx) || 1; const b = box(T), y = a.y - 24, vy = clamp(((b.y1 + b.y2) / 2 - y) / Math.max(40, Math.abs(dx)) * 430, -200, 200);
      if (a.k === 'shield') { fx.push({ k: 'slash', x: a.x, y: a.y - 24, f: a.face, r: 40, t: 0, d: .16, c: '#cfe0ff' }); hurtMob(T, a.h.pct, { by: a }); }
      else shots.push({ t: 0, hit: new Set(), x: a.x + a.face * 6, y, vx: a.face * 430, vy: Math.abs((b.y1 + b.y2) / 2 - y) > 14 ? vy : 0, max: 1, life: .8, pct: a.h.pct, by: a, k: { archer: 'arrow', healer: 'bolt', wizard: 'fire' }[a.k], aoe: a.k === 'wizard' ? 60 : 0 });
    }
  }
  function drawAlly(a) {
    if (a.down) { g.save(); g.globalAlpha = .75; g.translate(Math.round(a.x), 556); g.rotate(-Math.PI / 2 * a.face); g.drawImage(Art.person(a.h.look, 'stand0'), -36, -40); g.restore(); tag(`${a.name} ${Math.ceil(a.down)}초`, a.x, 566, '#ffb0a0'); return; }
    shadow(a.x, 560, 13); const p = a.act > 0 ? (a.act > .25 ? 'atk0' : 'atk1') : a.y < 560 ? 'jump' : a.go ? 'walk' + Math.floor(a.t * 9) % 4 : Math.sin(a.t * 3) > 0 ? 'stand0' : 'stand1'; let c = Art.person(a.h.look, p); if (a.hit > 0) c = Art.white(c); spr(c, a.x, a.y + 3, a.face, 2);
    const y = Math.round(a.y - 58); g.fillStyle = '#22161f'; g.fillRect(Math.round(a.x - 15), y, 30, 5); g.fillStyle = '#6fd06a'; g.fillRect(Math.round(a.x - 14), y + 1, Math.ceil(28 * a.hp / a.max), 3); tag(a.name, a.x, 566, '#bfe3ff');
  }
  function spawn(s) {
    const d = MOBS[s.m], [px, py, pw] = map.plats[s.pl], a = s.a ?? px + 14, b = s.b ?? px + pw - 14;
    mobs.push({ id: s.m, d, s, a: d.boss ? 60 : a, b: d.boss ? map.w - 60 : b, x: rnd(a, b), y: py, gy: py, hp: d.hp, dir: Math.random() < .5 ? -1 : 1, walk: rnd(0, 2), t: rnd(0, 9), hit: 0, mad: 0, slow: 0, kb: 0, cd: 1.5, born: 0, phase: 0, st: 'idle', stT: 1.5 });
  }
  function respawn() { P.dead = 0; S.hp = Math.round(stats().hp * .6); P.buff = {}; enter('town', 440, 560); save(); }
  const onPlat = (x, i) => { const p = map.plats[i]; return x >= p[0] - 3 && x <= p[0] + p[2] + 3; };
  const floorAt = (x, y) => map.plats.reduce((m, p) => x >= p[0] && x <= p[0] + p[2] && p[1] >= y - 2 && p[1] < m ? p[1] : m, 560);

  /* ---------- 전투 ---------- */
  const spark = (x, y, c, vx = rnd(-60, 60), vy = rnd(-90, 0), d = .45, s = 2) => fx.push({ k: 'dot', x, y, c, vx, vy, t: 0, d, s });
  const num = (x, y, s, c, z = 14) => nums.push({ x, y, s: String(s), c, z, t: 0 });
  const box = m => ({ x1: m.x - m.d.w / 2, x2: m.x + m.d.w / 2, y1: m.y - (m.d.fly || 0) - m.d.h, y2: m.y - (m.d.fly || 0) + 2 });
  const inBox = (x1, y1, x2, y2) => mobs.filter(m => { const b = box(m); return !m.dead && b.x2 > x1 && b.x1 < x2 && b.y2 > y1 && b.y1 < y2; }).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x));
  function hurtMob(m, pct, o = {}) {
    if (m.dead) return; const t = stats(), by = o.by, crit = !by && Math.random() * 100 < t.crit, v = Math.max(1, Math.round(t.atk * pct / 100 * rnd(.88, 1.12) * (crit ? 1.6 : 1)));
    m.hp -= v; if (!by) m.hit = .18; m.mad = 8; const b = box(m); num(m.x + rnd(-6, 6), b.y1 - 6 - (o.i || 0) * 13, v, crit ? '#ffb02a' : by ? '#bfe3ff' : '#fff', crit ? 18 : by ? 12 : 14); if (!by) Sound.play(crit ? 'crit' : 'hit');
    for (let i = 0; i < 5; i++) spark(m.x, (b.y1 + b.y2) / 2, crit ? '#ffd24a' : '#fff');
    if (!m.d.boss) { m.kb = (o.kb ?? 90) * Math.sign(m.x - (by || P).x || (by || P).face); if (o.slow) m.slow = 4; }
    if (m.hp <= 0) kill(m);
  }
  const melee = (x0, x1, y0, y1, pct, max, o) => { const a = P.x + P.face * x0, b = P.x + P.face * x1, l = inBox(Math.min(a, b), P.y + y0, Math.max(a, b), P.y + y1).slice(0, max); l.forEach(m => hurtMob(m, pct, o)); return l; };
  function kill(m) {
    m.dead = .001; m.hp = 0; Sound.play('die'); const d = m.d; S.kills++; for (let i = 0; i < (d.boss ? 60 : 12); i++) spark(m.x + rnd(-d.w / 2, d.w / 2), m.y - rnd(0, d.h) - (d.fly || 0), ['#fff', '#d9d0e8', '#ffcf6a'][i % 3], rnd(-90, 90), rnd(-160, 0), .7);
    for (const q of QUESTS) if (S.q[q.id] === 1) {
      if (q.kill?.[0] === m.id && qCount(q) < q.kill[1]) { S.qk[q.id]++; if (qReady(q)) { Sound.play('quest'); UI.toast(`${josa(NPCS[qEnd(q)].name, '을', '를')} 찾아가세요: ${q.name} 완료`, 'good'); } }
      if (q.collect?.[2] === m.id && qCount(q) + drops.filter(d => d.id === q.collect[0] && !d.gone).length < q.collect[1] && Math.random() < q.collect[3]) dropItem(m, q.collect[0]);
    }
    if (!(raid && d.boss)) dropItem(m, 'gold', Math.round(rnd(...d.gold)));
    for (const [id, p] of d.drops) if (Math.random() < p) { if (id[0] === '$') { const e = randomEquip(+id[1]); dropItem(m, e.id, 1, e); } else dropItem(m, id, 1, isEquip(id) ? makeEquip(id) : null); }
    addExp(d.exp); if (d.boss) { shake = 1; zones = []; shots = []; mobs.forEach(o => { if (o !== m && !o.dead) o.dead = .001; }); UI.toast(`${josa(d.name, '을', '를')} 물리쳤습니다!`, 'good'); if (raid) raidWin(); save(); } else if (map.spawns.length && !m.add) spawnQ.push({ s: m.s, t: 7 });
  }
  function dropItem(m, id, n = 1, eq) { drops.push({ id, n, eq, x: clamp(m.x + rnd(-22, 22), 12, map.w - 12), y: m.y - 20, vy: -190, fl: floorAt(m.x, m.y - 4), t: 0 }); }
  function hurt(atk, from) {
    if (P.inv > 0 || P.dead) return; const t = stats(), v = Math.max(1, Math.round(atk * rnd(.88, 1.12) * (1 - t.def / (t.def + 70)))); S.hp -= v; P.inv = 1.3; P.still = -4; num(P.x, P.y - 54, v, '#ff6a78', 16); Sound.play('hurt'); shake = Math.max(shake, .18);
    P.rope = null; P.vx = Math.sign(P.x - from || -P.face) * 130; if (P.plat >= 0) { P.vy = -170; P.plat = -1; } P.kb = .22;
    if (S.hp <= 0) { S.hp = 0; P.dead = .001; P.act = null; const loss = S.lv >= MAX_LV || raid ? 0 : Math.min(S.exp, Math.round(needExp(S.lv) * .05)); S.exp -= loss; S.deaths++; save(); setTimeout(() => S && P.dead && UI.open('dead', loss), 900); } UI.refresh();
  }
  function shoot(o) { shots.push({ t: 0, hit: new Set(), y: P.y - 24, x: P.x + P.face * 4, vx: P.face * 430, max: 1, life: .6, ...o }); }
  // 활과 마법은 가까운 높이의 적을 향해 살짝 휘어진다
  function aim(range) {
    const c = inBox(P.face > 0 ? P.x : P.x - range, P.y - 78, P.face > 0 ? P.x + range : P.x, P.y + 8).map(m => { const b = box(m); return { dx: Math.abs(m.x - P.x), dy: (b.y1 + b.y2) / 2 - (P.y - 24) }; }).filter(o => Math.abs(o.dy) < 20 || o.dx > Math.abs(o.dy) * 1.2);
    const l = c.find(o => Math.abs(o.dy) < 20) || c[0]; return l && Math.abs(l.dy) > 8 ? l.dy / Math.max(40, l.dx) * 430 : 0;
  }
  function attack() {
    if (S.cls === 'war') act(.36, .13, () => { fx.push({ k: 'slash', x: P.x, y: P.y - 24, f: P.face, r: 46, t: 0, d: .16, c: '#fff' }); melee(-8, 62, -52, 6, 100, 1); }, 'swing');
    else if (S.cls === 'mag') act(.46, .16, () => shoot({ k: 'bolt', pct: 95, life: .5, vy: aim(210) }), 'magic');
    else act(.42, .16, () => shoot({ k: 'arrow', pct: 92, life: .68, vy: aim(290) }), 'shoot');
  }
  function act(d, at, fn, snd, n = 1) { P.act = { t: 0, d, at, fn, n, i: 0 }; if (snd) Sound.play(snd); }
  function cast(id) {
    const l = S.sk[id], k = SKILLS[id]; if (!l) return UI.toast(k.adv && !S.adv ? `${josa(k.name, '은', '는')} 2차 전직을 하면 배웁니다` : S.lv < k.lv ? `${josa(k.name, '은', '는')} 레벨 ${k.lv}부터 배울 수 있습니다` : `스킬 창(K)에서 ${josa(k.name, '을', '를')} 먼저 배우세요`, 'bad');
    if (P.cd[id] > 0 || P.rope || P.act) return; if (S.mp < k.mp) { UI.toast('MP가 부족합니다', 'bad'); Sound.play('no'); return; }
    S.mp -= k.mp; P.cd[id] = k.cd; const v = k.pow(l), ring = (c, r) => fx.push({ k: 'ring', x: P.x, y: P.y - 24, t: 0, d: .35, r, c });
    ({
      bash: () => act(.42, .16, () => { fx.push({ k: 'slash', x: P.x, y: P.y - 24, f: P.face, r: 60, t: 0, d: .22, c: '#ff9a4a' }); shake = .1; melee(-8, 74, -58, 8, v, 2, { kb: 170 }); }, 'swing'),
      whirl: () => act(.44, .14, () => { for (const f of [1, -1]) fx.push({ k: 'slash', x: P.x, y: P.y - 24, f, r: 72, t: 0, d: .26, c: '#ffe0b0' }); inBox(P.x - 84, P.y - 66, P.x + 84, P.y + 10).slice(0, 6).forEach(m => hurtMob(m, v, { kb: 150 })); }, 'swing'),
      charge: () => { P.dash = .26; P.dashHit = new Set(); P.dashV = v; P.inv = Math.max(P.inv, .4); act(.3, 9, () => {}, 'swing'); },
      shout: () => { P.buff.shout = 40; act(.4, 9, () => {}, 'quest'); ring('#ffd24a', 70); dirty(); },
      fire: () => act(.46, .18, () => shoot({ k: 'fire', pct: v, life: .7, vy: aim(300), aoe: 48 }), 'magic'),
      frost: () => act(.46, .16, () => { for (let i = 0; i < 26; i++) { const q = rnd(10, 150); spark(P.x + P.face * q, P.y - rnd(0, 50), ['#dff7ff', '#8fdcff', '#fff'][i % 3], P.face * rnd(40, 160), rnd(-40, 10), .5, 3); } fx.push({ k: 'ice', x: P.x, y: P.y, f: P.face, t: 0, d: .45 }); melee(0, 155, -60, 8, v, 5, { slow: 1, kb: 50 }); }, 'magic'),
      blink: () => { ring('#9ab8ff', 30); for (let i = 0; i < 12; i++) spark(P.x, P.y - rnd(0, 46), '#bcd0ff'); P.x = clamp(P.x + P.face * v, 16, map.w - 16); P.inv = Math.max(P.inv, .35); ring('#9ab8ff', 30); Sound.play('portal'); },
      storm: () => act(.6, .25, () => { const l = inBox(P.x - 210, P.y - 190, P.x + 210, P.y + 60).slice(0, 6); shake = .25; Sound.play('boom'); l.forEach(m => { fx.push({ k: 'bolt', x: m.x, y: m.y - (m.d.fly || 0), t: 0, d: .3, s: Math.random() * 99 }); hurtMob(m, v, { kb: 60 }); }); if (!l.length) for (const q of [-90, 0, 90]) fx.push({ k: 'bolt', x: P.x + q, y: P.y, t: 0, d: .3, s: q + 100 }); }, 'magic'),
      double: () => act(.42, .13, () => shoot({ k: 'arrow', pct: v, life: .7, vy: aim(300) }), 'shoot', 2),
      pierce: () => act(.46, .2, () => shoot({ k: 'pierce', pct: v, life: .75, vx: P.face * 520, max: 99, vy: 0 }), 'shoot'),
      rain: () => { const cx = P.x + P.face * 130; act(.6, .18, () => { for (let i = 0; i < 8; i++) fx.push({ k: 'rain', x: cx + rnd(-85, 85), y: P.y, t: -rnd(0, .12), d: .2 }); inBox(cx - 95, P.y - 100, cx + 95, P.y + 10).slice(0, 6).forEach(m => hurtMob(m, v, { kb: 20 })); }, 'shoot', 3); },
      quake: () => act(.62, .26, () => { shake = .5; Sound.play('boom'); for (const q of [60, 130, 200]) fx.push({ k: 'burst', x: P.x + P.face * q, y: P.y, w: 74, t: 0, d: .4 }); melee(-20, 245, -84, 14, v, 8, { kb: 200 }); }, 'swing'),
      meteor: () => { const cx = P.x + P.face * 120; act(.8, .28, () => { shake = .3; Sound.play('boom'); for (let i = 0; i < 4; i++) fx.push({ k: 'meteor', x: cx + rnd(-140, 140), y: P.y + rnd(-8, 4), t: -rnd(0, .1), d: .28 }); inBox(cx - 160, P.y - 130, cx + 160, P.y + 20).slice(0, 8).forEach(m => hurtMob(m, v, { kb: 40 })); }, 'magic', 3); },
      phoenix: () => act(.55, .24, () => { Sound.play('boom'); shoot({ k: 'phoenix', pct: v, life: .95, vx: P.face * 460, max: 99, vy: 0, big: 22 }); }, 'shoot'),
      wind: () => { P.buff.wind = 40; act(.35, 9, () => {}, 'quest'); ring('#9ff0a8', 60); dirty(); },
    })[id](); UI.refresh();
  }

  /* ---------- 업데이트 ---------- */
  const K = { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp', 'JoyUp'], down: ['ArrowDown'], jump: ['AltLeft', 'AltRight', 'Lang1', 'Space', 'KeyC'], atk: ['ControlLeft', 'ControlRight', 'KeyX'], pick: ['KeyZ'] };
  const held = k => K[k].some(c => keys.has(c)), tap = k => K[k].some(c => pressed.has(c));
  function step(dt) {
    if (!S || !map) { time += dt; pressed.clear(); return; }
    if (UI.isOpen()) { pressed.clear(); return; }
    time += dt; S.time += dt; saveT += dt; if (saveT > 10) save(); shake = Math.max(0, shake - dt); if (banner && (banner.t += dt) > 3.6) banner = null; fade = Math.max(0, fade - dt * 3);
    if (P.dead) P.dead += dt; else player(dt);
    if (!S || !map) return; const m0 = map;
    mobs.forEach(m => mobStep(m, dt)); if (map !== m0) return; if (raid) { raid.t += dt; allies.forEach(a => allyStep(a, dt)); } mobs = mobs.filter(m => !(m.dead > .5));
    spawnQ = spawnQ.filter(q => (q.t -= dt) > 0 || (spawn(q.s), false)); shotStep(dt); zoneStep(dt);
    for (const d of drops) { d.t += dt; if (d.y < d.fl || d.vy < 0) { d.vy += 700 * dt; d.y = Math.min(d.fl, d.y + d.vy * dt); } if (d.id === 'gold' && d.t > .5 && Math.abs(d.x - P.x) < 34 && Math.abs(d.y - P.y) < 40 && !P.dead) pick(d); }
    if (held('pick') && !P.dead) { const d = drops.find(d => !d.gone && d.t > .3 && Math.abs(d.x - P.x) < 36 && Math.abs(d.y - P.y) < 44); if (d && time - (P.pt || 0) > .12) { P.pt = time; pick(d); } }
    drops = drops.filter(d => !d.gone && d.t < 90);
    fx = fx.filter(f => { f.t += dt; if (f.k === 'dot') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 260 * dt; } return f.t < f.d; }); nums = nums.filter(n => (n.t += dt) < .85); pressed.clear();
  }
  function pick(d) {
    if (d.id === 'gold') { S.gold += d.n; Sound.play('coin'); num(P.x, P.y - 58, `+${d.n} 골드`, '#ffd75e', 12); UI.refresh(); } else { if (d.eq && S.inv.length >= INV_MAX) { if (tap('pick')) UI.toast('가방이 가득 찼습니다', 'bad'); return; } give(d.id, d.n, d.eq); Sound.play('item'); } d.gone = 1;
  }
  // 바로 앞의 문이나 사람
  const near = () => !P || P.dead || P.rope || P.plat < 0 ? {} : { po: ports().find(p => Math.abs(p.x - P.x) < 26 && Math.abs(p.y - P.y) < 8), n: npcsHere().find(([, x]) => Math.abs(x - P.x) < 44 && P.plat === 0) };
  const useLabel = () => { const { po, n } = near(); return po ? raid ? '나가기' : '들어가기' : n ? (NPCS[n[0]].look ? '대화' : '보기') : ''; };
  function player(dt) {
    const t = stats(); P.inv -= dt; P.kb = Math.max(0, (P.kb || 0) - dt); P.dropT -= dt; P.anim += dt; for (const k in P.cd) P.cd[k] -= dt;
    for (const k in P.buff) if ((P.buff[k] -= dt) <= 0) { delete P.buff[k]; dirty(); }
    P.still = P.vx || P.act ? Math.min(P.still, 0) : P.still + dt; S.mp = Math.min(t.mp, S.mp + (1 + t.mp * .012) * dt); if (P.still > 1.5) S.hp = Math.min(t.hp, S.hp + t.hp * .025 * dt);
    const dir = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
    // 대화와 포탈
    if ((pressed.has('ArrowUp') || pressed.has('Use')) && !P.act) {
      const { po, n } = near();
      if (po) { if (po.lv && S.lv < po.lv) return UI.toast(`위험한 곳입니다. 레벨 ${po.lv}부터 들어갈 수 있습니다`, 'bad'); if (shut(po)) return UI.toast('아직 길이 막혀 있습니다. 이야기를 더 진행하면 열립니다', 'bad'); Sound.play('portal'); enter(po.to, po.tx, po.ty); save(); return; }
      if (n) { UI.open(NPCS[n[0]].open || (n[0] === 'stone' ? 'travel' : 'npc'), n[0]); return; }
    }
    // 줄타기
    if (P.rope) {
      const r = P.rope; P.x = r[0]; const v = (held('down') ? 1 : 0) - (held('up') ? 1 : 0); P.y += v * 95 * dt; P.climb = v !== 0; P.vx = P.vy = 0;
      if (P.y <= r[1]) { P.y = r[1]; P.plat = map.plats.findIndex((p, i) => p[1] === r[1] && onPlat(P.x, i)); P.rope = null; }
      else if (P.y >= r[2] + 6) { P.rope = null; P.vy = 0; } else if (tap('jump') && dir) { P.rope = null; P.vy = -300; P.vx = dir * t.spd; P.face = dir; Sound.play('jump'); } return;
    }
    if (!P.act && !P.kb && (held('up') || held('down'))) {
      const r = map.ropes.find(r => Math.abs(r[0] - P.x) < 11 && (held('up') ? P.y > r[1] + 2 && P.y - 40 < r[2] : P.plat >= 0 && P.y === r[1])); if (r) { P.rope = r; P.plat = -1; if (held('down')) P.y += 5; else if (P.y > r[2]) P.y = r[2]; return; }
    }
    // 이동
    const air = P.plat < 0;
    if (P.dash > 0) {
      P.dash -= dt; P.vx = P.face * 620; P.vy = 0; spark(P.x - P.face * 10, P.y - rnd(4, 44), '#ffcf9a', 0, 0, .25, 3); for (const m of inBox(P.x - 30, P.y - 50, P.x + 30, P.y + 4)) if (!P.dashHit.has(m)) { P.dashHit.add(m); hurtMob(m, P.dashV, { kb: 160 }); } if (P.dash <= 0) P.vx = 0;
    } else if (!P.kb) { if (P.act && !air) P.vx = 0; else if (!air) { P.vx = dir * t.spd; } else if (dir) P.vx = clamp(P.vx + dir * 600 * dt, -t.spd, t.spd); if (dir && !P.act) P.face = dir; }
    if (tap('jump') && !air && !P.act) { if (held('down') && P.plat > 0) { P.drop = P.plat; P.dropT = .3; P.plat = -1; P.vy = 40; } else { P.vy = -470; P.plat = -1; Sound.play('jump'); } }
    P.x = clamp(P.x + P.vx * dt, 14, map.w - 14);
    if (P.plat >= 0) { if (!onPlat(P.x, P.plat)) P.plat = -1; else P.y = map.plats[P.plat][1]; }
    if (P.plat < 0 && !(P.dash > 0)) { const y0 = P.y; P.vy = Math.min(560, P.vy + 1400 * dt); P.y += P.vy * dt; if (P.vy >= 0) { const i = map.plats.findIndex((p, i) => y0 <= p[1] + .5 && P.y >= p[1] && onPlat(P.x, i) && !(i === P.drop && P.dropT > 0)); if (i >= 0) { P.y = map.plats[i][1]; P.plat = i; P.vy = 0; } } }
    // 행동
    if (P.act) { const a = P.act; a.t += dt; while (a.i < a.n && a.t >= a.at + a.i * .11) { a.i++; a.fn(); } if (a.t >= a.d) P.act = null; }
    else if (!P.kb) { const sk = CLASSES[S.cls].skills, i = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyV'].findIndex(c => keys.has(c) && (pressed.has(c) || S.sk[sk[['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyV'].indexOf(c)]])); if (i >= 0 && !(P.cd[sk[i]] > 0) && (pressed.size || S.mp >= SKILLS[sk[i]].mp)) cast(sk[i]); if (!P.act && held('atk')) attack(); }
    if (pressed.has('KeyG')) quick('hp'); if (pressed.has('KeyH')) quick('mp');
  }
  function mobStep(m, dt) {
    m.t += dt; m.born += dt; if (m.dead) { m.dead += dt; return; } m.hit -= dt; m.mad -= dt; m.slow -= dt; m.cd -= dt; const d = m.d, dx = P.x - m.x;
    if (d.boss) bossStep(m, dt, dx);
    else {
      if (d.aggro && Math.abs(dx) < d.aggro && Math.abs(P.y - m.y) < 70 && !P.dead) m.mad = Math.max(m.mad, 1);
      if (m.kb) { m.x += m.kb * dt; m.kb *= Math.pow(.002, dt); if (Math.abs(m.kb) < 12) m.kb = 0; }
      else {
        m.walk -= dt; if (m.mad > 0 && Math.abs(P.y - m.y) < 110) { if (Math.abs(dx) > 8) m.dir = Math.sign(dx); m.go = !(d.shoot && Math.abs(dx) < 120); } else if (m.walk < 0) { m.walk = rnd(1, 3.4); m.go = Math.random() < .7; if (Math.random() < .5) m.dir *= -1; }
        if (m.go) m.x += m.dir * d.spd * (m.mad > 0 ? 1.35 : 1) * (m.slow > 0 ? .4 : 1) * dt; if (m.x < m.a) { m.x = m.a; m.dir = 1; } if (m.x > m.b) { m.x = m.b; m.dir = -1; }
        if (d.shoot && m.mad > 0 && m.cd <= 0 && Math.abs(dx) < 260 && Math.abs(P.y - m.y) < 60) { m.cd = d.shoot; m.dir = Math.sign(dx) || 1; shots.push({ foe: 1, k: 'ghost', x: m.x + m.dir * 18, y: m.y - 24, vx: m.dir * 170, vy: 0, t: 0, life: 1.9, atk: d.atk * .9 }); }
      }
      m.x = clamp(m.x, m.a, m.b);
    }
    if (m.born > .6 && P.inv <= 0 && !P.dead && !(P.dash > 0)) { const b = box(m); if (b.x2 - 4 > P.x - 9 && b.x1 + 4 < P.x + 9 && b.y2 > P.y - 42 && b.y1 + 5 < P.y) hurt(d.atk, m.x); }
  }

  /* ---------- 보스 ---------- */
  function bossStep(m, dt, dx) {
    const T = m.tg && !m.tg.down ? m.tg : P; dx = T.x - m.x; const r = m.hp / m.d.hp, rage = r < .35, wait = (rage ? .95 : 1.6) * (raid ? DIFF[raid.d].wait : 1); m.stT -= dt; const near = Math.abs(dx);
    if (!m.said) { m.said = 1; UI.toast(m.d.say); }
    if ((r < .66 && m.phase < 1) || (r < .33 && m.phase < 2)) { m.phase++; shake = .5; Sound.play('boom'); UI.toast(m.phase > 1 ? m.d.rageSay : `${josa(MOBS[m.d.adds].name, '이', '가')} 몰려옵니다`, 'bad'); for (const x of [180, 920]) { mobs.push(bossAdd(m.d.adds, x)); } }
    if (m.st === 'idle') {
      if (near > 70) { m.dir = Math.sign(dx); m.x = clamp(m.x + m.dir * m.d.spd * (rage ? 1.6 : 1) * dt, m.a, m.b); m.go = 1; } else m.go = 0;
      if (m.stT <= 0 && !P.dead) {
        m.dir = Math.sign(dx) || 1; const L = alive(), sh = L.filter(a => a.k === 'shield'); m.next = sh.length && Math.random() < .55 ? sh[0] : L.length && Math.random() < .2 ? L[Math.random() * L.length | 0] : P; const o = near < 150 ? m.d.near : m.d.far; let n; do n = o[Math.random() * o.length | 0]; while (n === m.last && Math.random() < .7); m.last = n; m.st = n; m.stT = { slam: .75, wave: .65, rain: .5, leap: .85, orbs: .6, blink: .55, stomp: 1.05, breath: .95 }[n] * (rage ? .8 : 1); m.done = 0;
        if (n === 'slam') zones.push({ x: m.x + m.dir * 85, w: 170, h: 70, t: m.stT, a: m.d.atk * 1.25, k: 'slam' });
        if (n === 'stomp') zones.push({ x: map.w / 2, w: map.w, h: 26, t: m.stT, a: m.d.atk * 1.1, k: 'stomp' });
        if (n === 'breath') { const e = m.x + m.dir * 30, f = clamp(e + m.dir * 400, 0, map.w); zones.push({ x: (e + f) / 2, w: Math.abs(f - e), h: 60, t: m.stT, a: m.d.atk * 1.2, k: 'breath' }); }
        if (n === 'blink') { fx.push({ k: 'ring', x: m.x, y: m.y - 40, t: 0, d: .4, r: 60, c: '#b04aff' }); m.x = clamp(T.x - T.face * 95, m.a, m.b); m.dir = Math.sign(T.x - m.x) || 1; fx.push({ k: 'ring', x: m.x, y: m.y - 40, t: 0, d: .4, r: 60, c: '#b04aff' }); Sound.play('portal'); zones.push({ x: m.x + m.dir * 75, w: 170, h: 70, t: m.stT + .15, a: m.d.atk * 1.2, k: 'slam' }); }
        if (n === 'leap') { m.x0 = m.x; m.tx = clamp(T.x, 90, map.w - 90); m.lt = m.stT; zones.push({ x: m.tx, w: 170, h: 60, t: m.stT, a: m.d.atk * 1.25, k: 'slam' }); }
        if (n === 'rain') { const c = rage ? 8 : 6; for (let i = 0; i < c; i++) zones.push({ x: i ? clamp(T.x + rnd(-330, 330), 30, map.w - 30) : T.x, w: 44, h: 420, t: .95 + i * .13, a: m.d.atk, k: 'sword' }); }
      }
    } else if (m.st === 'leap') { const k = 1 - Math.max(0, m.stT) / m.lt; m.x = m.x0 + (m.tx - m.x0) * k; m.y = m.gy - Math.sin(k * Math.PI) * 130; if (m.stT <= 0) { m.y = m.gy; m.st = 'rest'; m.stT = wait * .6; } }
    else if (m.stT <= 0) {
      if (m.st === 'orbs') { Sound.play('magic'); const y = m.gy - 40, a0 = Math.atan2(T.y - 24 - y, dx); for (const o of rage ? [-.5, -.25, 0, .25, .5] : [-.32, 0, .32]) shots.push({ foe: 1, k: 'ghost', x: m.x + m.dir * 24, y, vx: Math.cos(a0 + o) * 205, vy: Math.sin(a0 + o) * 205, t: 0, life: 3.2, atk: m.d.atk * .8 }); }
      if (m.st === 'rest') { m.st = 'idle'; m.stT = wait; m.tg = m.next === P ? null : m.next; } else { if (m.st === 'wave') { shake = .3; Sound.play('boom'); for (const v of rage ? [1, -1, .6, -.6] : [1, -1]) shots.push({ foe: 1, k: 'wave', x: m.x + v * 40, y: m.gy - 12, vx: v * 250, vy: 0, t: 0, life: 3.4, atk: m.d.atk * .95, thru: 1 }); } m.last2 = m.st; m.st = 'rest'; m.stT = .55; }
    }
  }
  const bossAdd = (id, x) => { const d = raid ? { ...MOBS[id], lv: raid.lv, hp: Math.round(2.2 * raid.lv ** 2), atk: Math.round(3 * raid.lv * (1 + raid.lv / 40) * DIFF[raid.d].atk), drops: [] } : MOBS[id]; fx.push({ k: 'pillar', x, y: 560, t: 0, d: .6 }); return { id, d, add: 1, a: 40, b: map.w - 40, x, y: 560, gy: 560, hp: d.hp, dir: 1, walk: 1, t: 0, hit: 0, mad: 99, slow: 0, kb: 0, cd: 1, born: 0, go: 1 }; };
  function zoneStep(dt) {
    zones = zones.filter(z => { if ((z.t -= dt) > 0) return true; Sound.play(z.k === 'sword' ? 'swing' : 'boom'); if (z.k !== 'sword') shake = .35;
      if (z.k === 'sword' || z.k === 'slam') fx.push({ k: z.k === 'slam' ? 'burst' : 'sword', x: z.x, y: 560, w: z.w, t: 0, d: .3 }); else for (let x = z.x - z.w / 2 + 45; x < z.x + z.w / 2; x += 90) { fx.push({ k: 'burst', x, y: 560, w: 88, t: 0, d: z.k === 'stomp' ? .22 : .4 }); if (z.k === 'breath') for (let i = 0; i < 6; i++) spark(x + rnd(-45, 45), 560 - rnd(0, 60), ['#ff6a2a', '#ffd24a', '#fff2a0'][i % 3], rnd(-60, 60), rnd(-120, 0), .5, 4); }
      for (const a of allies) if (Math.abs(a.x - z.x) < z.w / 2 + 6 && a.y > 560 - z.h) hurtAlly(a, z.a, z.x);
      if (Math.abs(P.x - z.x) < z.w / 2 + 6 && P.y > 560 - z.h && !P.dead) hurt(z.a, z.x); return false; });
  }
  function shotStep(dt) {
    shots = shots.filter(s => {
      s.t += dt; s.x += s.vx * dt; s.y += (s.vy || 0) * dt; if (s.t > s.life || s.x < 0 || s.x > map.w) return false;
      if (s.foe) { const h = s.k === 'wave' ? 22 : 10; if (Math.abs(s.x - P.x) < 16 && s.y + h > P.y - 42 && s.y - h < P.y && P.inv <= 0 && !P.dead) { hurt(s.atk, s.x - s.vx); return !!s.thru; } for (const a of allies) if (!a.down && a.inv <= 0 && Math.abs(s.x - a.x) < 16 && s.y + h > a.y - 42 && s.y - h < a.y) { hurtAlly(a, s.atk, s.x); if (!s.thru) return false; } return true; }
      if (s.k === 'fire' || s.k === 'phoenix') spark(s.x, s.y, ['#ff9a2a', '#ffdf6a'][Math.random() * 2 | 0], rnd(-20, 20), rnd(-20, 20), .3, 3); else if (s.k === 'bolt') spark(s.x, s.y, '#9fe6ff', 0, 0, .2);
      const near = s.t < .06 ? 36 : 0; // 바로 앞에 떠 있는 적도 맞도록 쏜 직후에는 위아래로 넓게 본다
      for (const m of inBox(s.x - 9, s.y - Math.max(near, s.big || 9), s.x + 9, s.y + (s.big || 9))) if (!s.hit.has(m)) {
        s.hit.add(m); if (s.aoe) { fx.push({ k: 'ring', x: s.x, y: s.y, t: 0, d: .3, r: s.aoe, c: '#ff8a2a' }); for (let i = 0; i < 16; i++) spark(s.x, s.y, ['#ff6a2a', '#ffd24a'][i % 2], rnd(-150, 150), rnd(-150, 90), .4, 3); Sound.play('boom'); inBox(s.x - s.aoe, s.y - s.aoe, s.x + s.aoe, s.y + s.aoe).slice(0, 4).forEach(o => hurtMob(o, s.pct, { by: s.by })); return false; }
        hurtMob(m, s.pct, { by: s.by, kb: 70, i: nums.filter(n => n.t < .15 && Math.abs(n.x - m.x) < 20).length }); if (--s.max <= 0) return false;
      }
      return true;
    });
  }

  /* ---------- 그리기 ---------- */
  const view = { w: 640, h: 360, s: 2 }; let cv, g, quality = 1, slowT = 0;
  function resize() {
    const b = cv.parentElement, dpr = (window.devicePixelRatio || 1) * quality, W = Math.max(1, b.clientWidth * dpr), H = Math.max(1, b.clientHeight * dpr);
    view.s = Math.max(1, Math.round(Math.max(W / 860, H / 400))); cv.width = Math.round(W); cv.height = Math.round(H); view.w = W / view.s; view.h = H / view.s;
  }
  const spr = (c, x, y, f = 1, o = 0) => { g.save(); g.translate(Math.round(x), Math.round(y)); if (f < 0) g.scale(-1, 1); g.drawImage(c, -Math.round(c.width / 2) + o, -c.height); g.restore(); };
  function text(s, x, y, c, z = 12, line = '#22161f') { g.font = `${z >= 14 ? 'bold ' : ''}${z}px Galmuri11, sans-serif`; g.textAlign = 'center'; if (line) { g.strokeStyle = line; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); }
  function tag(s, x, y, c = '#fff', bg = '#22161fd0') { g.font = '10px Galmuri9, sans-serif'; const w = g.measureText(s).width + 6; g.fillStyle = bg; g.fillRect(Math.round(x - w / 2), y, Math.round(w), 13); g.textAlign = 'center'; g.fillStyle = c; g.fillText(s, Math.round(x), y + 10); }
  function backdrop(theme, cx, cy) {
    Art.sky(g, theme, Math.ceil(view.w), Math.ceil(view.h)); const LW = Art.LW;
    for (const [f, c] of Art.layers(theme)) { const y = Math.round(view.h - Art.LH + cy * f * .8), o = -(((cx * f) % LW) + LW) % LW; for (let x = Math.round(o); x < view.w; x += LW) g.drawImage(c, x, y); }
  }
  function draw() {
    if (!cv) return; g.setTransform(view.s, 0, 0, view.s, 0, 0); g.imageSmoothingEnabled = false;
    if (!S || !map) { title(); return; }
    const tx = map.w < view.w ? (map.w - view.w) / 2 : clamp(P.x - view.w / 2 + P.face * 20, 0, map.w - view.w), ty = clamp(P.y - view.h * .66, 0, Math.max(0, 640 - view.h)); cam.x += (tx - cam.x) * .12; cam.y += (ty - cam.y) * .12; if (map.w < view.w) cam.x = tx; else cam.x = clamp(cam.x, 0, map.w - view.w); cam.y = view.h > 640 ? 640 - view.h : clamp(cam.y, 0, 640 - view.h);
    const sx = shake > 0 ? rnd(-4, 4) * Math.min(1, shake * 3) : 0, cx = Math.round(cam.x + sx), cy = Math.round(cam.y + sx / 2); backdrop(map.theme, cx, 640 - view.h - cam.y); g.save(); g.translate(-cx, -cy); g.drawImage(Art.terrain(map), 0, 0);
    if (map.w < view.w) { g.fillStyle = '#1a0a10'; g.fillRect(-900, 0, 900, 640); g.fillRect(map.w, 0, 900, 640); }
    for (const p of ports()) portal(p);
    for (const [id, x] of npcsHere()) { const n = NPCS[id]; shadow(x, 560, 14); if (n.stone) spr(Art.stone(), x, 562); else if (n.board) spr(Art.board(), x, 562); else spr(Art.person(n.look, Math.sin(time * 2 + x) > 0 ? 'stand0' : 'stand1'), x, 563, P.x < x ? -1 : 1, 2); tag(n.name, x, 566, '#ffe9a0'); const mk = npcMark(id); if (mk) { const y = 492 + Math.round(Math.sin(time * 4) * 3); text(mk, x, y, mk === '?' ? '#ffe45a' : '#ff8a3a', 24); } }
    for (const d of drops) { const y = d.y - 9 + (d.y >= d.fl ? Math.sin(time * 4 + d.x) * 2 : 0); if (d.t > 80 && time * 8 % 2 < 1) continue; const c = Art.icon(d.id); if (d.eq?.r) { g.globalAlpha = .45; g.fillStyle = d.eq.r > 1 ? '#ff8af0' : '#8ac8ff'; g.beginPath(); g.arc(d.x, y, 13, 0, 7); g.fill(); g.globalAlpha = 1; } g.drawImage(c, Math.round(d.x - 12), Math.round(y - 14)); }
    for (const z of zones) { g.globalAlpha = .28 + .2 * Math.sin(time * 26); g.fillStyle = '#ff2a2a'; g.fillRect(z.x - z.w / 2, 560 - z.h, z.w, z.h); g.globalAlpha = 1; g.fillStyle = '#ffdf5a'; g.fillRect(z.x - z.w / 2, 557, z.w, 3); }
    mobs.forEach(drawMob); allies.forEach(drawAlly); drawPlayer(); shots.forEach(drawShot); fx.forEach(drawFx); for (const n of nums) { g.globalAlpha = clamp((.85 - n.t) * 4, 0, 1); text(n.s, Math.round(n.x), Math.round(n.y - 26 * Math.sqrt(n.t)), n.c, n.z); g.globalAlpha = 1; }
    hint(); g.restore(); weather(); minimap(); if (fade > 0) { g.globalAlpha = Math.min(1, fade); g.fillStyle = '#1b0d14'; g.fillRect(0, 0, view.w, view.h); g.globalAlpha = 1; }
    const b = mobs.find(m => m.d.boss && !m.dead); if (b) bossBar(b);
    if (banner) { const k = banner.t, a = clamp(Math.min(k * 3, (3.6 - k) * 2), 0, 1), y = Math.round(view.h * .4); g.globalAlpha = a; g.fillStyle = '#3d0f1ee8'; g.fillRect(0, y - 38, view.w, 62); g.fillStyle = '#f2c230'; g.fillRect(0, y - 38, view.w, 2); g.fillRect(0, y + 22, view.w, 2); text(banner.a, view.w / 2, y - 18, '#f2c230', 12, null); text(banner.b, view.w / 2, y + 8, '#fff', 24, null); g.globalAlpha = 1; }
  }
  const shadow = (x, y, w) => { g.fillStyle = '#1b0d1455'; g.beginPath(); g.ellipse(x, y + 1, w, 3, 0, 0, 7); g.fill(); };
  function portal(p) {
    const x = p.x, y = p.y, locked = shut(p), c = locked ? ['#6a6474', '#8d8798', '#b9b4c2'] : ['#2f8fd0', '#6fd0ff', '#e2fbff']; g.fillStyle = '#6f6a78'; g.beginPath(); g.ellipse(x, y, 30, 6, 0, 0, 7); g.fill(); g.fillStyle = '#a9a4b2'; g.beginPath(); g.ellipse(x, y - 2, 27, 5, 0, 0, 7); g.fill();
    c.forEach((k, i) => { g.globalAlpha = .5 + i * .15; g.fillStyle = k; g.beginPath(); g.ellipse(x, y - 32, 20 - i * 6 + Math.sin(time * 3 + i) * 1.5, 31 - i * 8, 0, 0, 7); g.fill(); }); g.globalAlpha = 1; if (!locked) for (let i = 0; i < 5; i++) { const a = (time * .6 + i / 5) % 1; g.fillStyle = '#fff'; g.fillRect(Math.round(x + Math.sin(i * 9 + time * 2) * 16), Math.round(y - a * 62), 2, 2); } tag(MAPS[p.to].name + (locked ? p.lv && S.lv < p.lv ? ` (레벨 ${p.lv})` : ' (잠김)' : ''), x, y - 84);
  }
  function hint() {
    if (P.dead || P.rope || P.plat < 0) return; const u = useLabel(); if (u) tag(UI.isTouch() ? u : '↑ ' + u, P.x, P.y - 66, '#22161f', '#ffe45a');
    else if (drops.some(d => d.id !== 'gold' && Math.abs(d.x - P.x) < 36 && Math.abs(d.y - P.y) < 44)) tag(UI.isTouch() ? '줍기' : 'Z 줍기', P.x, P.y - 66, '#22161f', '#ffe45a');
  }
  function drawMob(m) {
    const d = m.d, spd = d.boss ? 4 : 5; let f = Math.floor(m.t * spd) % 2, dy = 0, x = m.x; if (d.hop && m.go) dy = Math.abs(Math.sin(m.t * 6)) * d.hop; if (d.fly) dy = d.fly - (d.fly > 40 ? 10 : 4) + Math.sin(m.t * 3) * 5;
    if (d.boss) { f = m.st === 'idle' ? (m.go ? f : 0) : m.st === 'rest' ? (/slam|stomp|breath/.test(m.last2) || m.last === 'leap' ? 3 : 0) : 2; if (m.st === 'wave' && m.stT < .1) f = 3; if (d.sc) f = f > 1 ? Math.floor(m.t * 14) % 2 : f; }
    let c = Art.mob(m.id, f); if (m.hit > .08) c = Art.white(c); shadow(m.x, m.gy, d.w * .5); if (m.dead) g.globalAlpha = Math.max(0, 1 - m.dead * 2); else if (m.born < .5) g.globalAlpha = m.born * 2; if (m.id === 'knight') g.globalAlpha *= .88;
    if (d.boss) { const k = d.sc || 1; g.save(); g.translate(Math.round(x), Math.round(m.y + (d.sc ? 2 : 4))); g.scale(m.dir * k, k); g.drawImage(c, m.id === 'boss' ? -72 : -c.width / 2, -c.height); g.restore(); } else spr(c, x, m.y + 2 - dy, m.dir); g.globalAlpha = 1;
    if (m.slow > 0) { g.fillStyle = '#9fe6ff'; for (let i = 0; i < 3; i++) g.fillRect(Math.round(m.x - 12 + i * 11), Math.round(m.y - 6 - (m.t * 20 + i * 9) % 20), 2, 2); }
    if (!d.boss && !m.dead && (m.mad > 0 || Math.abs(m.x - P.x) < 90)) { const y = Math.round(m.y + 4); if (m.hp < d.hp) { const w = 32, by = Math.round(m.y - d.h - (d.fly || 0) - 12); g.fillStyle = '#22161f'; g.fillRect(Math.round(x - w / 2 - 1), by - 1, w + 2, 6); g.fillStyle = '#ef4a4a'; g.fillRect(Math.round(x - w / 2), by, Math.ceil(w * m.hp / d.hp), 4); } tag(`${d.name} ${d.lv}`, x, y, S.lv + 3 < d.lv ? '#ff9a8a' : '#fff'); }
  }
  function pose() { if (P.rope) return P.climb && time * 6 % 2 < 1 ? 'climb1' : 'climb0'; if (P.act) { const a = P.act; if (a.at > 5) return 'atk1'; if (S.cls === 'arc') return a.t < a.at + (a.n - 1) * .11 ? 'atk0' : 'atk1'; return a.t < a.at * .8 ? 'atk0' : a.t < a.at + .07 ? 'atk1' : 'atk2'; } if (P.plat < 0) return 'jump'; if (Math.abs(P.vx) > 5) return 'walk' + Math.floor(P.anim * 9) % 4; return Math.sin(P.anim * 3) > 0 ? 'stand0' : 'stand1'; }
  function drawPlayer() {
    if (P.dead) { const y = Math.min(P.y, P.y - 160 + P.dead * 420); g.fillStyle = '#22161f'; g.fillRect(P.x - 14, y - 34, 28, 34); g.fillStyle = '#9a96a4'; g.fillRect(P.x - 12, y - 32, 24, 32); g.fillStyle = '#c8c4d0'; g.fillRect(P.x - 12, y - 32, 6, 32); g.fillStyle = '#5a5666'; g.fillRect(P.x - 1, y - 27, 3, 16); g.fillRect(P.x - 6, y - 22, 13, 3); return; }
    if (P.plat >= 0) shadow(P.x, P.y, 13); if (P.inv > 0 && time * 16 % 2 < 1 && !(P.dash > 0)) g.globalAlpha = .45; for (const [b, c] of [['shout', '#ffb04a'], ['wind', '#8ff0a0']]) if (P.buff[b]) { g.fillStyle = c; for (let i = 0; i < 4; i++) g.fillRect(Math.round(P.x + Math.sin(time * 3 + i * 1.6) * 18), Math.round(P.y - (time * 40 + i * 13) % 50), 2, 4); }
    spr(Art.person(Art.look(S, ITEMS), pose()), P.x, P.y + 3, P.face, 2); g.globalAlpha = 1; tag(S.name, P.x, P.y + 6);
  }
  function drawShot(s) {
    const f = Math.sign(s.vx); g.save(); g.translate(Math.round(s.x), Math.round(s.y)); g.scale(f, 1); if (s.vy) g.rotate(Math.atan2(s.vy, Math.abs(s.vx))); const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    if (s.k === 'arrow') { r(-13, -1, 22, 2, '#8a5a2c'); r(8, -2, 5, 4, '#eef4f8'); r(-14, -3, 5, 6, '#e0485a'); } else if (s.k === 'phoenix') { const w = Math.sin(time * 30) * 8; r(-60, -5, 52, 10, '#ff6a2a55'); r(-34, -3, 30, 6, '#ffb04a99'); g.fillStyle = '#ff6a2a'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-6, -26 - w); g.lineTo(8, -4); g.lineTo(24, 0); g.lineTo(8, 4); g.lineTo(-6, 26 + w); g.fill(); r(-8, -4, 24, 8, '#ffe27a'); r(14, -2, 3, 3, '#22161f'); } else if (s.k === 'pierce') { r(-46, -3, 46, 6, '#8fe07a66'); r(-26, -1, 34, 3, '#d8ffc0'); r(6, -4, 8, 8, '#f4fff0'); } else if (s.k === 'bolt') { r(-8, -3, 14, 6, '#4aa8e0'); r(-4, -2, 11, 4, '#d8f6ff'); }
    else if (s.k === 'fire') { r(-10, -7, 17, 14, '#e0401f'); r(-6, -5, 14, 10, '#ff9a2a'); r(-1, -3, 8, 6, '#fff2a0'); } else if (s.k === 'ghost') { r(-12, -5, 20, 10, '#2f8f8a'); r(-6, -3, 14, 6, '#9ff0e0'); r(2, -2, 5, 4, '#fff'); }
    else if (s.k === 'wave') { const h = 24 + Math.sin(time * 20) * 4; for (let i = 0; i < 5; i++) r(-16 + i * 7, 12 - h * (i + 1) / 5, 7, h * (i + 1) / 5, i % 2 ? '#ffb04a' : '#ff5a2a'); r(12, 12 - h, 4, h, '#fff2a0'); } g.restore();
  }
  function drawFx(f) {
    if (f.t < 0) return; const k = f.t / f.d; g.globalAlpha = 1 - k; g.fillStyle = g.strokeStyle = f.c || '#fff'; const R = (x, y, w, h, c) => { if (c) g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    if (f.k === 'dot') R(f.x, f.y, f.s, f.s); else if (f.k === 'slash') { g.save(); g.translate(f.x, f.y); g.scale(f.f, 1); g.beginPath(); const a = -1.5 + k * 1.1; g.arc(4, 0, f.r, a, a + 1.9); g.arc(-6, 2, f.r * .72, a + 1.8, a + .2, true); g.fill(); g.restore(); }
    else if (f.k === 'ring') { g.lineWidth = 6 * (1 - k) + 1; g.beginPath(); g.arc(f.x, f.y, f.r * (.3 + k * .7), 0, 7); g.stroke(); } else if (f.k === 'pillar') { const w = 44 * (1 - k); R(f.x - w / 2, f.y - 220, w, 220, '#ffe45a88'); R(f.x - w / 4, f.y - 220, w / 2, 220, '#fffbe0'); }
    else if (f.k === 'ice') for (let i = 1; i < 7; i++) { const h = (14 + i % 3 * 12) * Math.min(1, k * 6), x = f.x + f.f * i * 23; g.fillStyle = i % 2 ? '#bdf0ff' : '#7fcdf0'; g.beginPath(); g.moveTo(x - 9, f.y); g.lineTo(x + f.f * 5, f.y - h - 8); g.lineTo(x + 9, f.y); g.fill(); }
    else if (f.k === 'bolt') { let x = f.x, s = f.s; for (let y = f.y; y > f.y - 260; y -= 20) { s = (s * 7.3 + 3) % 29; const n = f.x + s - 14; g.lineWidth = 7; g.strokeStyle = '#ffe65a'; g.beginPath(); g.moveTo(x, y); g.lineTo(n, y - 20); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); x = n; } }
    else if (f.k === 'meteor') { g.globalAlpha = 1; const q = 1 - k, x = f.x - q * 90, y = f.y - q * 220; g.lineWidth = 9; g.strokeStyle = '#ff8a3a88'; g.beginPath(); g.moveTo(x - 24, y - 58); g.lineTo(x, y); g.stroke(); R(x - 9, y - 16, 18, 16, '#8a3a2a'); R(x - 5, y - 12, 10, 8, '#ff9a4a'); }
    else if (f.k === 'rain') { const y = f.y - 170 * (1 - k); g.globalAlpha = 1; R(f.x, y - 24, 2, 20, '#8a5a2c'); R(f.x - 1, y - 6, 4, 6, '#eef4f8'); } else if (f.k === 'burst') for (let i = 0; i < 9; i++) { const h = (20 + (i * 17) % 40) * Math.sin(Math.min(1, k * 1.6) * Math.PI); R(f.x - f.w / 2 + i * f.w / 9, f.y - h, f.w / 9 - 3, h, i % 2 ? '#ff8a3a' : '#ffd25a'); }
    else if (f.k === 'sword') { g.globalAlpha = 1 - k * k; R(f.x - 5, f.y - 72, 10, 72, '#c9bdb2'); R(f.x - 1, f.y - 72, 4, 72, '#fff'); R(f.x - 15, f.y - 78, 30, 6, '#d8a83a'); R(f.x - 3, f.y - 96, 6, 18, '#5a3322'); } g.globalAlpha = 1;
  }
  // 눈, 반딧불, 불티
  const WEATHER = { snow: ['#ffffff', 26, 1, 46], swamp: ['#e6ff9a', -7, 2, 22], keep: ['#ffb04a', -30, 2, 24], void: ['#c58aff', -18, 2, 26], sea: ['#e8f4f0', -8, 3, 18], star: ['#fff0c0', 14, 1, 40] };
  function weather() { const w = WEATHER[map.theme]; if (!w) return; g.fillStyle = w[0]; for (let i = 0; i < w[3]; i++) { const y = ((i * 97.3 + time * w[1] * (1 + i % 3 * .4) - cam.y * .6) % view.h + view.h) % view.h, x = ((i * 61.7 + Math.sin(time * .8 + i) * 16 - cam.x * .7) % view.w + view.w) % view.w; if (map.theme === 'swamp' && Math.sin(time * 2 + i * 3) < 0) continue; const s = i % 4 ? 1 : 2; g.fillRect(Math.round(x), Math.round(y), s, s); } }
  function minimap() {
    const w = clamp(view.w * .2, 80, 140), k = w / map.w, h = Math.round(46), ox = 8, oy = 26, Y = y => oy + 4 + (y - 330) / 240 * (h - 8); g.fillStyle = '#3d1020d8'; g.fillRect(ox - 2, oy - 2, w + 4, h + 4); g.fillStyle = '#e9e6df'; for (const [x, y, pw] of map.plats) g.fillRect(ox + x * k, Y(y), pw * k, 2); for (const p of ports()) { g.fillStyle = '#6fd0ff'; g.fillRect(ox + p.x * k - 2, Y(p.y) - 7, 4, 7); } for (const [id, x] of npcsHere()) { g.fillStyle = npcMark(id) ? '#ff8a3a' : '#8fe07a'; g.fillRect(ox + x * k - 1, Y(560) - 5, 3, 5); } for (const m of mobs) if (!m.dead) { g.fillStyle = '#ff5a5a'; g.fillRect(ox + m.x * k - 1, Y(m.y) - 3, 2, 3); } g.fillStyle = '#ffe45a'; g.fillRect(ox + P.x * k - 2, Y(P.y) - 5, 4, 5);
  }
  function bossBar(b) { const w = Math.min(320, view.w - 40), x = Math.round((view.w - w) / 2), y = 92; text(b.d.name, view.w / 2, y - 6, '#ffe45a', 14); g.fillStyle = '#22161f'; g.fillRect(x - 2, y - 2, w + 4, 12); g.fillStyle = '#5a1722'; g.fillRect(x, y, w, 8); g.fillStyle = b.hp / b.d.hp < .35 ? '#ff7a2a' : '#e0323c'; g.fillRect(x, y, w * b.hp / b.d.hp, 8); g.fillStyle = '#ffffff55'; g.fillRect(x, y, w * b.hp / b.d.hp, 2); }
  function title() { backdrop('town', time * 14, 0); const G = Math.round(view.h - 34), t = Art.terrain(MAPS.town); g.drawImage(t, 60, 300, view.w, 340, 0, G - 260, view.w, 340); }

  function init(c) { cv = c; g = c.getContext('2d'); resize(); new ResizeObserver(resize).observe(c.parentElement); let last = performance.now(), acc = 0; const loop = t => { const ft = t - last; slowT = ft > 26 && ft < 200 ? slowT + 1 : Math.max(0, slowT - .5); if (slowT > 90 && quality === 1 && view.s > 2) { quality = (view.s - 1) / view.s; resize(); } acc = Math.min(.1, acc + (t - last) / 1000); last = t; if (!Game.manual) while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; } draw(); UI.tick(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  return { init, step, draw, keys, pressed, store, save, valid, create, load, quit, stats, eqStat, equip, unequip, use, give, addStat, autoStat, addSkill, qAvail, qEnd, npcsHere, qCount, qGoal, qTotal, qReady, qAccept, qFinish, curQuest, respawn, enter, addExp, raidOpen, raidLv, raidTier, raidPay, raidStart, useLabel, makeEquip, INV_MAX, dirty,
    get S() { return S; }, get raid() { return raid; }, get allies() { return allies; }, get P() { return P; }, get mobs() { return mobs; }, get drops() { return drops; }, get zones() { return zones; }, get shots() { return shots; }, get map() { return map; }, get slot() { return slot; } };
})();
