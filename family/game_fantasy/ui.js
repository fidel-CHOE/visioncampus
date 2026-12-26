// 화면 위의 모든 창, 상태바, 터치 조작, 전체화면
const UI = (() => {
  const $ = id => document.getElementById(id), app = $('app'), veil = $('veil');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const img = (id, c = '') => `<img src="${Art.iconURL(id)}" alt="" class="${c}">`;
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  let win = null, arg = null, sel = null, tab = 'buy', pick = { slot: null, cls: 'war' }, need = true, canStore = true, armed = null;
  const rd = { i: 0, d: 0, hire: ['shield', 'healer', 'archer'] }; // 레이드 게시판에서 고른 것
  try { localStorage.setItem('brandel-test', '1'); localStorage.removeItem('brandel-test'); } catch { canStore = false; }

  /* ---------- 상태바 ---------- */
  const MENU = [['inv', '장비', 'I'], ['stat', '능력치', 'U'], ['skill', '스킬', 'K'], ['quest', '퀘스트', 'J'], ['set', '설정', 'O']];
  $('menu').innerHTML = MENU.map(([v, n, k]) => `<button id="m-${v}" data-act="open" data-v="${v}">${n}<small>${k}</small></button>`).join('') + '<button data-act="full" aria-label="전체화면">전체<br>화면</button>';
  const SK = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyV'];
  const job = S => S.adv ? CLASSES[S.cls].up : CLASSES[S.cls].name;
  function buildSlots() {
    const S = Game.S, list = CLASSES[S.cls].skills, sl = (k, key, ic, extra, name) => `<button class="slot" data-k="${k}" ${extra} aria-label="${name}">${img(ic)}<u>${key}</u><em></em><i></i></button>`;
    const sk = list.map((s, i) => [SK[i], 'ASDFV'[i], s, SKILLS[s].name]), po = [['KeyG', 'G', 'hp1', 'HP 회복약'], ['KeyH', 'H', 'mp1', 'MP 회복약']];
    $('slots').innerHTML = [...sk, ...po].map(([k, l, ic, n]) => sl(k, l, ic, '', n)).join('');
    // 오른손 엄지 기준: 공격이 가장 크고, 스킬과 약은 그 위쪽에 둔다
    $('acts').innerHTML = `<button data-k="ControlLeft" style="right:0;bottom:0;width:78px;height:78px;font-size:18px">공격</button><button data-k="AltLeft" style="right:84px;bottom:0;width:64px;height:64px;font-size:16px">점프</button><button data-k="KeyZ" style="right:154px;bottom:0;width:48px;height:48px">줍기</button>`
      + [...sk, ...po].map(([k, l, ic, n]) => sl(k, l, ic, '', n)).join('');
    const P = { KeyA: [0, 84], KeyS: [50, 84], KeyD: [100, 70], KeyF: [150, 54], KeyV: [0, 134], KeyG: [100, 120], KeyH: [150, 104] };
    for (const b of $('acts').querySelectorAll('.slot')) { const [r, bt] = P[b.dataset.k]; b.style.cssText = `right:${r}px;bottom:${bt}px`; }
  }
  function refresh() { need = true; }
  function hud() {
    const S = Game.S, t = Game.stats(), P = Game.P; $('lv').textContent = 'Lv. ' + S.lv; $('nm').textContent = `${S.name} · ${job(S)}`;
    const b = (id, v, m, s) => { $(id + 'i').style.width = Math.min(100, v / m * 100) + '%'; $(id + 't').textContent = s; };
    b('hp', S.hp, t.hp, `HP ${Math.ceil(S.hp)} / ${t.hp}`); b('mp', S.mp, t.mp, `MP ${Math.floor(S.mp)} / ${t.mp}`); const n = needExp(S.lv); b('xp', S.exp, n, `${app.classList.contains('land') && app.classList.contains('touch') ? 'Lv.' + S.lv + '  ' : ''}경험치 ${S.lv >= MAX_LV ? '최고' : (S.exp / n * 100).toFixed(1) + '%'}`);
    for (const e of document.querySelectorAll('.slot')) {
      const i = SK.indexOf(e.dataset.k), em = e.querySelector('em'), cd = e.querySelector('i');
      if (i >= 0) { const id = CLASSES[S.cls].skills[i], l = S.sk[id] || 0; e.classList.toggle('off', !l || S.mp < SKILLS[id].mp); em.textContent = l ? '' : SKILLS[id].adv && !S.adv ? '전직' : S.lv < SKILLS[id].lv ? 'Lv' + SKILLS[id].lv : '+'; cd.style.height = Math.max(0, (P.cd[id] || 0) / SKILLS[id].cd * 100) + '%'; }
      else { const k = e.dataset.k === 'KeyG' ? 'hp' : 'mp', c = [1, 2, 3, 4].reduce((n, i) => n + (S.bag[k + i] || 0), 0); em.textContent = c; e.classList.toggle('off', !c); }
    }
  }
  const where = id => { const S = Game.S; for (const m of Object.values(MAPS)) for (const [n, , f, u] of m.npcs) if (n === id && (!f || S.q[f] >= 1) && !(u && S.q[u] >= 1)) return m.name + '의'; return ''; };
  const mobAt = q => { if (q.raid) return '마을 레이드 게시판'; const id = q.kill ? q.kill[0] : q.collect[2]; return Object.values(MAPS).find(m => m.spawns.some(s => s[0] === id)).name; };
  function tracker() {
    const S = Game.S, q = Game.curQuest(), el = $('track'); let h;
    if (!q) h = '<b>모든 퀘스트 완료</b>레이드 게시판에서 악몽 난이도에 도전해 보세요';
    else if (!S.q[q.id]) h = `<b>${q.name}</b>${where(q.npc)} ${NPCS[q.npc].name}에게 말을 거세요`;
    else if (Game.qReady(q)) h = `<b>${q.name}</b>${q.kill || q.collect || q.raid ? '완료! ' : ''}${where(Game.qEnd(q))} ${NPCS[Game.qEnd(q)].name}에게 가세요`;
    else h = `<b>${q.name}</b>${mobAt(q)} · ${Game.qGoal(q)} ${Game.qCount(q)} / ${Game.qTotal(q)}`;
    if (el._h !== h) el.innerHTML = el._h = h; $('m-stat').classList.toggle('dot', S.ap > 0); $('m-skill').classList.toggle('dot', S.sp > 0 && CLASSES[S.cls].skills.some(s => (!SKILLS[s].adv || S.adv) && S.lv >= SKILLS[s].lv && (S.sk[s] || 0) < SKILL_MAX));
  }
  let tickN = 0;
  let useL = null;
  function tick() { if (!Game.S) return; const l = win ? '' : Game.useLabel(); if (l !== useL) { useL = l; $('use').textContent = l; $('use').hidden = !l; } if (need) { need = false; tracker(); hud(); if (win && WIN[win].live) render(); } else if (++tickN % 6 === 0) hud(); }
  function toast(s, c = '') { const p = document.createElement('p'); p.className = c; p.textContent = s; $('toasts').append(p); while ($('toasts').children.length > (app.classList.contains('land') && app.classList.contains('touch') ? 3 : 5)) $('toasts').firstChild.remove(); setTimeout(() => p.remove(), 3800); }
  const mapName = n => { $('map').textContent = n; };

  /* ---------- 창 ---------- */
  const STATN = { atk: '공격력', def: '방어력', hp: '최대 HP', spd: '이동 속도', str: '힘', dex: '민첩', int: '지능', vit: '체력' };
  const eqLines = e => Object.entries(Game.eqStat(e)).filter(([, v]) => v).map(([k, v]) => `${STATN[k]} +${v}`).join(', ');
  function compare(e) {
    const S = Game.S, it = ITEMS[e.id]; if (S.eq[it.slot] === e || (it.cls && it.cls !== S.cls)) return ''; const a = Game.stats(), b = Game.stats({ ...S.eq, [it.slot]: e });
    const d = [['atk', '공격력'], ['def', '방어력'], ['hp', '최대 HP']].map(([k, n]) => [n, b[k] - a[k]]).filter(x => x[1]).map(([n, v]) => `<span class="${v > 0 ? 'up' : 'down'}">${n} ${v > 0 ? '+' : ''}${v}</span>`).join(' · '); return `<small class="mute">바꿔 끼면: ${d || '변화 없음'}</small>`;
  }
  const eqName = e => `<b style="color:${RARITY[e.r].color}">${e.r ? RARITY[e.r].name + ' ' : ''}${ITEMS[e.id].name}</b>`;
  const sellPrice = e => Math.floor(ITEMS[e.id].price * .3 * (1 + e.r * .5));
  let pg = 0, pgKey = '';
  function say(t, id) { const m = t.match(/^@(\S+) (.*)$/s), who = m ? m[1] : id, x = m ? m[2] : t; if (who === '-') return { t: x }; const me = who === 'me'; return { t: x, n: me ? esc(Game.S.name) : NPCS[who].name, src: Art.person(me ? Art.look(Game.S, ITEMS) : NPCS[who].look, 'stand0').toDataURL() }; }
  const WIN = {
    inv: { t: '장비와 가방', live: 1, w: 620, h() {
      const S = Game.S, bag = Object.keys(S.bag); let d = '<p class="mute">칸을 누르면 설명이 나옵니다. 같은 칸을 두 번 누르면 바로 착용하거나 사용합니다.</p>';
      if (sel?.k === 'i' && S.inv[sel.v]) { const e = S.inv[sel.v], it = ITEMS[e.id]; d = `${eqName(e)}<span>${SLOTS[it.slot]} · 레벨 ${it.lv}${it.cls ? ' · ' + CLASSES[it.cls].name : ''} · ${eqLines(e)}</span>${compare(e)}<div class="row"><button class="go" data-act="equip" data-v="${sel.v}">착용</button><button data-act="drop" data-v="${sel.v}">${armed === 'drop' + sel.v ? '정말 버리기' : '버리기'}</button></div>`; }
      else if (sel?.k === 'e' && S.eq[sel.v]) { const e = S.eq[sel.v]; d = `${eqName(e)}<span>착용 중 · ${eqLines(e)}</span><div class="row"><button data-act="unequip" data-v="${sel.v}">벗기</button></div>`; }
      else if (sel?.k === 'b' && S.bag[sel.v]) { const it = ITEMS[sel.v]; d = `<b>${it.name}</b><span>${it.desc}</span>${it.type === 'use' ? `<div class="row"><button class="go" data-act="use" data-v="${sel.v}">사용</button></div>` : ''}`; }
      const s = (k, v) => sel?.k === k && String(sel.v) === String(v) ? 'sel' : '';
      return `<div class="row" style="justify-content:space-between"><b>${fmt(S.gold)} 골드</b><span class="mute">가방 ${S.inv.length} / ${Game.INV_MAX}</span></div>
      <div class="grid" style="grid-template-columns:repeat(6,minmax(0,1fr))">${Object.entries(SLOTS).map(([k, n]) => { const e = S.eq[k]; return `<button class="cell r${e?.r || 0} ${s('e', k)}" data-act="sel" data-k2="e" data-v="${k}" aria-label="${n}">${e ? img(e.id) : `<span>${n}</span>`}</button>`; }).join('')}</div>
      <div class="det">${d}</div>
      <div class="grid">${S.inv.map((e, i) => `<button class="cell r${e.r} ${s('i', i)}" data-act="sel" data-k2="i" data-v="${i}" aria-label="${ITEMS[e.id].name}">${img(e.id)}</button>`).join('')}${bag.map(k => `<button class="cell ${s('b', k)}" data-act="sel" data-k2="b" data-v="${k}" aria-label="${ITEMS[k].name}">${img(k)}<em>${S.bag[k]}</em></button>`).join('')}</div>`;
    } },
    stat: { t: '능력치', live: 1, w: 520, h() {
      const S = Game.S, t = Game.stats(), m = CLASSES[S.cls].main;
      return `<div class="row"><p class="grow">남은 능력치 점수 <b>${S.ap}</b></p><button class="go" data-act="auto" ${S.ap ? '' : 'disabled'}>추천대로 찍기</button></div>
      ${Object.entries(STATS).map(([k, s]) => `<div class="line"><div class="grow"><b>${s.name} ${t[k]}</b>${k === m ? ' <span class="up">주 능력치</span>' : ''}<small>${s.desc}</small></div><button data-act="ap" data-v="${k}" ${S.ap ? '' : 'disabled'} aria-label="${s.name} 1 올리기">+1</button><button data-act="ap5" data-v="${k}" ${S.ap ? '' : 'disabled'} aria-label="${s.name} 5 올리기">+5</button></div>`).join('')}
      <div class="stats">${[['공격력', t.atk], ['방어력', t.def], ['최대 HP', t.hp], ['최대 MP', t.mp], ['치명타', t.crit.toFixed(1) + '%'], ['이동 속도', t.spd]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
    } },
    skill: { t: '스킬', live: 1, w: 560, h() {
      const S = Game.S; return `<p>남은 스킬 점수 <b>${S.sp}</b></p>${CLASSES[S.cls].skills.map((id, i) => { const k = SKILLS[id], l = S.sk[id] || 0, lock = S.lv < k.lv || (k.adv && !S.adv); return `<div class="line">${img(id)}<div class="grow"><b>${k.name}</b> ${l} / ${SKILL_MAX} <kbd>${'ASDFV'[i]}</kbd><small>${lock ? k.adv ? '2차 전직을 하면 배웁니다. ' : `레벨 ${k.lv}부터 배울 수 있습니다. ` : ''}${k.desc(Math.max(1, l))} MP ${k.mp}, 재사용 ${k.cd}초</small>${l && l < SKILL_MAX ? `<small class="up">다음 레벨: ${k.desc(l + 1)}</small>` : ''}</div><button data-act="sp" data-v="${id}" ${S.sp && !lock && l < SKILL_MAX ? 'class="go"' : 'disabled'}>${l ? '올리기' : '배우기'}</button></div>`; }).join('')}`;
    } },
    quest: { t: '퀘스트', live: 1, w: 540, h() {
      const S = Game.S, row = q => { const st = S.q[q.id], c = Game.qCount(q), n = Game.qTotal(q); return `<div class="line"><div class="grow"><b>${q.name}</b> ${st === 2 ? '<span class="up">완료</span>' : ''}<small>${st === 1 ? `${NPCS[q.npc].name} · ${Game.qGoal(q)}${q.kill || q.collect || q.raid ? ` ${c} / ${n}` : ''}` : st ? NPCS[q.npc].name : `${where(q.npc)} ${NPCS[q.npc].name}에게 말을 걸면 시작합니다`}</small>${st === 1 && (q.kill || q.collect || q.raid) ? `<div class="prog"><i style="width:${c / n * 100}%"></i></div>` : ''}${st === 2 ? `<details><summary>이야기 다시 읽기</summary>${[...q.offer, ...q.done].map(t => { const p = say(t, q.npc); return `<p class="mute">${p.n ? `<b>${p.n}</b> ` : ''}${p.t}</p>`; }).join('')}</details>` : ''}</div></div>`; };
      const list = QUESTS.filter(q => S.q[q.id] || Game.qAvail(q)), side = list.filter(q => q.side); let h = '';
      for (let c = CHAPTERS.length - 1; c; c--) { const l = list.filter(q => q.ch === c); if (l.length) h += `<h3>${c}장 ${CHAPTERS[c]}</h3>` + l.reverse().map(row).join(''); if (c === Math.max(...list.map(q => q.ch || 0)) && side.length) h += '<h3>곁가지 이야기</h3>' + side.map(row).join(''); } return h;
    } },
    npc: { t: () => NPCS[arg].name, w: 540, talk: 1, h() {
      const S = Game.S, n = NPCS[arg], r = QUESTS.find(q => Game.qEnd(q) === arg && Game.qReady(q)), mine = QUESTS.filter(q => q.npc === arg && Game.qAvail(q)), a = mine.find(q => !q.side) || mine[0], p = QUESTS.find(q => (q.npc === arg || q.end === arg) && S.q[q.id] === 1);
      const rew = q => `<p class="mute">보상: 경험치 ${fmt(q.exp)}, ${fmt(q.gold)} 골드${q.items.map(([i, c]) => `, ${i.startsWith('WEAPON') ? ITEMS[CLASSES[S.cls].weapon + i.slice(6)].name : ITEMS[i].name}${c > 1 ? ' ' + c + '개' : ''}`).join('')}${q.adv ? ', <b>2차 전직</b>' : ''}</p>`;
      let pages = [n.chat], b = ''; const low = a && a.lv && S.lv < a.lv;
      if (r) { pages = r.done; b = rew(r) + `<div class="row end"><button class="go" data-act="qdone" data-v="${r.id}">보상 받기</button></div>`; }
      else if (low) pages = [`아직은 이르다네. 레벨 ${a.lv}이 되면 다시 찾아오게. 지금은 레벨 ${S.lv}이군.`];
      else if (a) { pages = a.offer; b = rew(a) + `<div class="row end"><button data-act="close">나중에</button><button class="go" data-act="qtake" data-v="${a.id}">수락하기</button></div>`; }
      else if (p) pages = [`${p.name}: ${Game.qGoal(p)}${p.kill || p.collect || p.raid ? ` ${Game.qCount(p)} / ${Game.qTotal(p)}` : ''}. 기다리고 있겠습니다.`];
      const key = (r || a || p || {}).id + !!r; if (key !== pgKey) { pgKey = key; pg = 0; } pg = Math.min(pg, pages.length - 1); const s = say(pages[pg], arg), last = pg === pages.length - 1;
      return `<div class="row talk">${s.src ? `<img src="${s.src}" alt="">` : ''}<div class="grow">${s.n ? `<b>${s.n}</b>` : ''}<p${s.n ? '' : ' class="nar"'}>${s.t}</p></div></div>${last ? b : `<div class="row" style="justify-content:space-between"><span class="mute">${pg + 1} / ${pages.length}</span><button class="go" data-act="next">다음</button></div>`}${n.shop && last ? '<div class="row end"><button data-act="shop">상점 열기</button></div>' : ''}`;
    } },
    travel: { t: '길잡이 돌', w: 480, talk: 1, h: () => `<p>한 번 가 본 곳의 입구로 바로 이동합니다.</p><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${TRAVEL.map(m => `<button data-act="go" data-v="${m}" ${Game.S.seen[m] && Game.S.map !== m ? '' : 'disabled'}>${Game.S.seen[m] ? MAPS[m].name : '아직 모르는 곳'}</button>`).join('')}</div>` },
    shop: { t: () => NPCS[arg].name + '의 상점', live: 1, w: 580, talk: 1, h() {
      const S = Game.S, n = NPCS[arg], w = CLASSES[S.cls].weapon, list = [...n.shop.use, ...[w, 'helm', 'armor', 'boots'].flatMap(b => (n.shop.gear || []).map(i => b + i))];
      const head = `<div class="row"><div class="tabs grow"><button data-act="tab" data-v="buy" aria-pressed="${tab === 'buy'}">사기</button><button data-act="tab" data-v="sell" aria-pressed="${tab === 'sell'}">팔기</button></div><b>${fmt(S.gold)} 골드</b></div>`;
      if (tab === 'buy') return head + list.map(id => { const it = ITEMS[id], eq = it.type === 'equip', e = { id, r: 0, b: {} }; return `<div class="line">${img(id)}<div class="grow"><b>${it.name}</b> ${fmt(it.price)} 골드<small>${eq ? `레벨 ${it.lv} · ${eqLines(e)}` : it.desc + ` 가진 수 ${S.bag[id] || 0}`}</small>${eq ? compare(e) : ''}</div><button data-act="buy" data-v="${id}" ${S.gold < it.price ? 'disabled' : ''}>사기</button>${eq ? '' : `<button data-act="buy10" data-v="${id}" ${S.gold < it.price * 10 ? 'disabled' : ''}>10개</button>`}</div>`; }).join('');
      const act = QUESTS.filter(q => S.q[q.id] === 1 && q.collect).map(q => q.collect[0]), et = Object.keys(S.bag).filter(k => ITEMS[k].type === 'etc' && ITEMS[k].price && !act.includes(k));
      return head + (S.inv.some(e => !e.r) ? `<div class="row end"><button data-act="sellall">${armed === 'sellall' ? `정말 일반 장비 ${S.inv.filter(e => !e.r).length}개 팔기` : '가방의 일반 장비 모두 팔기'}</button></div>` : '')
        + (S.inv.map((e, i) => `<div class="line">${img(e.id)}<div class="grow">${eqName(e)}<small>${eqLines(e)}</small>${compare(e)}</div><button data-act="sell" data-v="${i}">${fmt(sellPrice(e))} 골드</button></div>`).join('') + et.map(k => `<div class="line">${img(k)}<div class="grow"><b>${ITEMS[k].name}</b> ${S.bag[k]}개</div><button data-act="selletc" data-v="${k}">${fmt(ITEMS[k].price * S.bag[k])} 골드</button></div>`).join('') || '<p class="mute">팔 물건이 없습니다. 사냥에서 얻은 재료와 장비를 여기서 팔 수 있습니다.</p>');
    } },
    set: { t: '설정', w: 560, h() {
      const on = !!document.fullscreenElement; return `<div class="row"><button class="go grow" data-act="full">${on ? '전체화면 끄기' : '전체화면 켜기'}</button><button class="grow" data-act="quit">저장하고 처음 화면으로</button></div>
      <label for="v-sfx">효과음<input type="range" id="v-sfx" min="0" max="100" value="${Sound.vol.sfx * 100}"></label><label for="v-bgm">배경음<input type="range" id="v-bgm" min="0" max="100" value="${Sound.vol.bgm * 100}"></label>
      <p>${canStore ? '10초마다, 그리고 창을 닫을 때 이 브라우저에 자동 저장됩니다.' : '<span class="down">이 브라우저는 저장을 막고 있습니다. 끝내기 전에 저장 코드를 복사해 두세요.</span>'} 브라우저 데이터를 지우거나 다른 기기로 옮길 때는 저장 코드를 쓰세요.</p>
      <label for="code">저장 코드<textarea id="code" rows="2" readonly>${enc(Game.S)}</textarea></label><div class="row end"><button data-act="copy">저장 코드 복사</button></div>
      <h3>키보드 조작</h3><div class="keys">${[['← →', '이동'], ['↑', '대화, 들어가기, 줄 오르기'], ['↓ + 점프', '발판 아래로'], ['Alt / Space', '점프'], ['Ctrl / X', '공격'], ['A S D F V', '스킬'], ['G / H', 'HP약 / MP약'], ['Z', '줍기'], ['I U K J O', '장비, 능력치, 스킬, 퀘스트, 설정'], ['Esc', '창 닫기']].map(([k, d]) => `<span><kbd>${k}</kbd> ${d}</span>`).join('')}</div>`;
    } },
    raid: { t: '레이드 게시판', w: 640, talk: 1, live: 1, h() {
      const S = Game.S, w = S.raid.w, r = RAIDS[rd.i], lv = Game.raidLv(r, rd.d), pay = Game.raidPay(r, rd.d), cost = rd.hire.reduce((n, k) => n + hireCost(k, lv), 0), ok = Game.raidOpen(r), T = Game.raidTier(r, rd.d);
      if (!RAIDS.some(Game.raidOpen)) return '<p>병사들과 함께 강해진 보스를 잡는 곳입니다. 고블린 두목 그라톡을 물리치고 촌장에게 보고하면 첫 레이드가 열립니다.</p>';
      return `<div class="grid raids">${RAIDS.map((r, i) => { const o = Game.raidOpen(r); if (!o && RAIDS.findIndex(x => !Game.raidOpen(x)) !== i) return ''; const n = w[r.id] || []; return `<button data-act="rboss" data-v="${i}" aria-pressed="${rd.i === i}" ${o ? '' : 'disabled'}>${img('charm' + i)}<span>${o ? MOBS[r.id].name : '아직 잠김'}<small>${o ? DIFF.map((_, d) => `<i class="${n[d] ? 'won' : ''}">★</i>`).join('') : `퀘스트 ‘${QUESTS.find(q => q.id === r.need).name}’ 뒤`}</small></span></button>`; }).join('')}</div>
      <div class="tabs">${DIFF.map((D, d) => `<button class="grow" data-act="rdiff" data-v="${d}" aria-pressed="${rd.d === d}">${D.name}</button>`).join('')}</div>
      <div class="det"><b>${MOBS[r.id].name} · ${DIFF[rd.d].name}</b><span class="${S.lv < lv - 1 ? 'down' : 'up'}">추천 레벨 ${lv} (지금 레벨 ${S.lv})</span><span>${DIFF[rd.d].tip}</span><span class="mute">보상: ${RAID_GEAR[rd.d]} (${ITEMS['armor' + T].name.split(' ')[0].replace(/의$/, '')} 등급), 경험치 ${fmt(pay.exp)}, ${fmt(pay.gold)} 골드. ${(w[r.id] || [])[rd.d] ? '가끔' : '처음 이기면'} ${ITEMS['charm' + rd.i].name}</span></div>
      <div class="row"><b class="grow">고용할 병사 ${rd.hire.length} / ${HIRE_MAX}</b><span>${fmt(S.gold)} 골드</span></div>
      ${Object.entries(HIRE).map(([k, h]) => { const n = rd.hire.filter(x => x === k).length; return `<div class="line"><img class="face" src="${Art.person(h.look, 'stand0').toDataURL()}" alt=""><div class="grow"><b>${h.name}</b> ${fmt(hireCost(k, lv))} 골드<small>${h.desc}</small></div><button data-act="rless" data-v="${k}" ${n ? '' : 'disabled'} aria-label="${h.name} 줄이기">−</button><b class="cnt">${n}</b><button data-act="rmore" data-v="${k}" ${rd.hire.length < HIRE_MAX ? '' : 'disabled'} aria-label="${h.name} 늘리기">+</button></div>`; }).join('')}
      <div class="row end foot"><span class="${cost > S.gold ? 'down' : ''}">${cost > S.gold ? '골드가 모자랍니다. ' : `${MOBS[r.id].name.split(' ').at(-1)} ${DIFF[rd.d].name} · `}비용 ${fmt(cost)} 골드</span><button class="go" data-act="rstart" ${ok && cost <= S.gold ? '' : 'disabled'}>출발</button></div>`;
    } },
    raidwin: { t: '레이드 승리', w: 480, lock: 1, h() {
      const R = Game.raid; if (!R?.loot) return ''; const m = Math.floor(R.t / 60), s = Math.floor(R.t % 60);
      return `<p><b>${MOBS[R.r.id].name} · ${DIFF[R.d].name}</b>${R.first ? ' <span class="up">첫 승리!</span>' : ''}</p><div class="stats"><div><span>경험치</span><b>${fmt(R.pay.exp)}</b></div><div><span>골드</span><b>${fmt(R.pay.gold)}</b></div><div><span>걸린 시간</span><b>${m ? m + '분 ' : ''}${s}초</b></div></div>
      ${R.loot.map(e => `<div class="line">${img(e.id)}<div class="grow">${eqName(e)}<small>${SLOTS[ITEMS[e.id].slot]} · 레벨 ${ITEMS[e.id].lv} · ${eqLines(e)}</small></div></div>`).join('')}<p class="mute">장비는 가방에 넣어 두었습니다.</p><div class="row end"><button data-act="rback" data-v="1">다른 레이드 고르기</button><button class="go" data-act="rback">마을로 돌아가기</button></div>`;
    } },
    dead: { t: () => Game.raid ? '레이드 실패' : '쓰러졌습니다', w: 420, lock: 1, h: () => (Game.raid ? '<p>병사들이 당신을 마을로 데려왔습니다. 고용비 말고는 잃은 것이 없습니다.</p><p class="mute">방패병은 보스의 눈길을 끌고, 치유사는 HP를 채워 줍니다. 난이도를 낮추거나 장비를 먼저 갖추는 것도 방법입니다.</p>' : `<p>경험치 ${fmt(arg || 0)}을 잃었습니다. 마을에서 HP 60%로 다시 일어납니다.</p><p class="mute">약이 모자랐다면 셀린의 상점에서 넉넉히 챙기세요.</p>`) + '<div class="row end"><button class="go" data-act="revive">마을로 돌아가기</button></div>' },
    ending: { t: () => arg === 's42' ? '하늘에 별이 하나 늘었습니다' : '브란델의 종이 울립니다', w: 480, h() { const S = Game.S, m = Math.floor(S.time / 60), z = arg === 's42'; return `<p>${z ? `이름이 없어 떨어졌던 별은 '새벽'이 되었습니다. 왕비는 삼백 년 만에 왕의 곁으로 돌아갔고, 항구에는 다시 배가 들어옵니다. 브란델 아이들의 자장가에는 한 소절이 늘었습니다. "${esc(S.name)}, 별에게 이름을 준 사람."` : `삼백 년 동안 문이었던 왕은 쉬게 되었고, 그림자는 이름을 잃었습니다. 광장의 돌에는 두 이름이 나란히 새겨졌습니다. 문지기 모르가르, 그리고 ${esc(S.name)}.`}</p><div class="stats">${[['직업', job(S)], ['레벨', S.lv], ['플레이 시간', m + '분'], ['쓰러뜨린 적', fmt(S.kills)], ['레이드 승리', S.raid.n + '번'], ['쓰러진 횟수', S.deaths]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><p class="mute">${z ? '모험은 계속할 수 있습니다. 레이드 게시판의 악몽 난이도에서는 전설 장비가 나옵니다.' : '그런데 바다 쪽에서 다른 종이 대답했습니다. 촌장 에드문에게 말을 걸면 7장이 시작됩니다.'}</p><div class="row end"><button class="go" data-act="close">계속 모험하기</button></div>`; } },
  };
  function render() {
    const w = WIN[win], old = veil.querySelector('.body'), y = old && veil.dataset.w === win ? old.scrollTop : 0; veil.dataset.w = win;
    veil.innerHTML = `<div class="win" style="--w:${w.w}px" role="dialog" aria-labelledby="wt"><header><h2 id="wt">${typeof w.t === 'function' ? w.t() : w.t}</h2>${w.lock ? '' : '<button data-act="close" aria-label="닫기">닫기</button>'}</header><div class="body">${w.h()}</div></div>`; veil.querySelector('.body').scrollTop = y;
  }
  function open(n, a) { if (!Game.S) return; if (win === n && a === undefined) return close(); Game.keys.clear(); win = n; arg = a ?? arg; sel = null; armed = null; if (n === 'raid') { if (!Game.raidOpen(RAIDS[rd.i])) rd.i = 0; rd.hire = (Game.S.raid.hire || rd.hire).slice(); } veil.hidden = false; Sound.play('ui'); render(); }
  function close() { if (win && WIN[win].lock) return; win = null; veil.hidden = true; veil.innerHTML = ''; document.activeElement?.blur(); }
  const isOpen = () => !!win;

  /* ---------- 저장 코드 ---------- */
  const enc = d => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(d))));
  const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.trim()), c => c.charCodeAt(0))));

  /* ---------- 타이틀 ---------- */
  const heroImg = d => Art.person(Art.look(d, ITEMS), 'stand0').toDataURL();
  const demo = cls => ({ cls, eq: { weapon: { id: CLASSES[cls].weapon + '2' } } });
  function title(mode = 'main') {
    app.classList.add('title'); win = null; veil.hidden = false; const all = Game.store.all(); let h = '';
    if (mode === 'main') {
      const last = Object.entries(all).filter(([, d]) => Game.valid(d)).sort((a, b) => (b[1].at || 0) - (a[1].at || 0))[0];
      h = (last ? `<button class="go" style="font-size:18px;padding:8px 26px;min-height:48px" data-act="load" data-v="${last[0]}">이어하기: ${esc(last[1].name)} (레벨 ${last[1].lv})</button>` : '')
        + `<div class="saves">${[0, 1, 2].map(i => { const d = all[i]; return Game.valid(d) ? `<button class="save" data-act="load" data-v="${i}"><img class="hero" src="${heroImg(d)}" alt=""><b>${esc(d.name)}</b><small>레벨 ${d.lv} ${job(d)}</small></button>` : `<button class="save" data-act="new" data-v="${i}"><img class="hero" src="${heroImg(demo(['war', 'mag', 'arc'][i]))}" alt="" style="filter:brightness(0);opacity:.25"><b>새 모험</b><small>빈 자리</small></button>`; }).join('')}</div>
        <div class="row" style="justify-content:center"><button data-act="full">전체화면</button><button data-act="import">저장 코드로 불러오기</button>${last ? '<button data-act="manage">저장 지우기</button>' : ''}</div>${canStore ? '' : '<p class="sub">이 브라우저는 저장을 막고 있어 창을 닫으면 진행이 사라집니다.</p>'}`;
    } else if (mode === 'new') h = `<div class="saves">${Object.entries(CLASSES).map(([k, c]) => `<button class="save ${pick.cls === k ? 'sel' : ''}" data-act="cls" data-v="${k}" aria-pressed="${pick.cls === k}"><img class="hero" src="${heroImg(demo(k))}" alt=""><b>${c.name}</b><small class="d">${c.desc}</small></button>`).join('')}</div>
        <form id="mk" class="row" style="background:var(--stone);border:2px solid var(--deep);padding:8px;width:min(100%,520px)"><label class="grow" for="name" style="flex-basis:150px"><input type="text" id="name" maxlength="10" placeholder="이름 (10자까지)" value="${esc(pick.name || '')}" autocomplete="off"></label><button type="button" data-act="back">뒤로</button><button class="go">모험 시작</button></form>`;
    else if (mode === 'import') h = `<form id="im" class="body" style="background:var(--stone);width:min(100%,520px)"><label for="incode">저장 코드를 붙여 넣으세요<textarea id="incode" rows="3"></textarea></label><p id="imsg" class="down"></p><div class="row end"><button type="button" data-act="back">뒤로</button><button class="go">불러오기</button></div></form>`;
    else if (mode === 'manage') h = `<div class="body" style="background:var(--stone);width:min(100%,520px)"><p>지운 저장은 되돌릴 수 없습니다.</p>${[0, 1, 2].filter(i => all[i]).map(i => `<div class="line"><div class="grow"><b>${esc(all[i].name)}</b> 레벨 ${+all[i].lv || 0}</div><button data-act="wipe" data-v="${i}">${armed === 'wipe' + i ? '정말 지우기' : '지우기'}</button></div>`).join('') || '<p class="mute">저장된 모험이 없습니다.</p>'}<div class="row end"><button data-act="back">뒤로</button></div></div>`;
    veil.innerHTML = `<div id="title"><h1>브란델 연대기</h1><p class="sub">녹슨 왕이 다시 눈을 떴다</p>${h}</div>`;
  }
  function begin() { app.classList.remove('title'); veil.hidden = true; veil.innerHTML = ''; win = null; buildSlots(); layout(); refresh(); document.activeElement?.blur(); }

  /* ---------- 동작 ---------- */
  const ACT = {
    open: v => open(v), close, full: fullscreen, tab: v => { tab = v; armed = null; render(); },
    sel: (v, e) => { const k = e.dataset.k2; if (sel && sel.k === k && sel.v === v) { if (k === 'i') { Game.equip(+v); sel = null; } else if (k === 'b' && ITEMS[v].type === 'use') useIt(v); } else sel = { k, v }; armed = null; if (win) render(); },
    equip: v => { Game.equip(+v); sel = null; render(); }, unequip: v => { Game.unequip(v); sel = null; render(); }, use: useIt,
    drop: v => { if (armed !== 'drop' + v) armed = 'drop' + v; else { Game.S.inv.splice(+v, 1); sel = null; armed = null; } render(); },
    ap: v => Game.addStat(v), ap5: v => Game.addStat(v, 5), auto: () => Game.autoStat(), sp: v => Game.addSkill(v),
    next: () => { pg++; Sound.play('ui'); render(); }, go: v => { close(); Sound.play('portal'); Game.enter(v, MAPS[v].safe || 90, 560); Game.save(); },
    qtake: v => { Game.qAccept(QUESTS.find(q => q.id === v)); close(); }, qdone: v => { Game.qFinish(QUESTS.find(q => q.id === v)); render(); }, shop: () => { win = 'shop'; tab = 'buy'; render(); },
    buy: v => buy(v, 1), buy10: v => buy(v, 10),
    sell: v => { const S = Game.S, e = S.inv.splice(+v, 1)[0]; earn(sellPrice(e)); }, selletc: v => { const S = Game.S, n = S.bag[v]; delete S.bag[v]; earn(n * ITEMS[v].price); },
    sellall: () => { if (armed !== 'sellall') { armed = 'sellall'; return render(); } armed = null; const S = Game.S; let g = 0; S.inv = S.inv.filter(e => e.r || (g += sellPrice(e), false)); earn(g); },
    rboss: v => { rd.i = +v; Sound.play('ui'); render(); }, rdiff: v => { rd.d = +v; Sound.play('ui'); render(); },
    rmore: v => { if (rd.hire.length < HIRE_MAX) rd.hire.push(v); Sound.play('ui'); render(); }, rless: v => { const i = rd.hire.indexOf(v); if (i >= 0) rd.hire.splice(i, 1); Sound.play('ui'); render(); },
    rstart: () => { const p = [...rd.hire].sort((a, b) => Object.keys(HIRE).indexOf(b) - Object.keys(HIRE).indexOf(a)); if (Game.raidStart(rd.i, rd.d, p)) { close(); Sound.play('portal'); } },
    rback: v => { win = null; veil.hidden = true; veil.innerHTML = ''; Game.enter('town', 1100, 560); Game.save(); if (v) open('raid'); },
    revive: () => { win = null; veil.hidden = true; veil.innerHTML = ''; Game.respawn(); }, quit: () => { Game.quit(); Sound.bgm('town'); title(); },
    copy: () => { const c = $('code'); navigator.clipboard?.writeText(c.value).then(() => toast('저장 코드를 복사했습니다', 'good')).catch(() => { c.select(); toast('코드를 선택했습니다. 직접 복사해 주세요'); }); },
    load: v => { if (Game.load(+v)) begin(); }, new: v => { pick.slot = +v; title('new'); }, cls: v => { pick.name = $('name').value; pick.cls = v; title('new'); }, back: () => { armed = null; title(); }, import: () => title('import'), manage: () => title('manage'),
    wipe: v => { if (armed !== 'wipe' + v) armed = 'wipe' + v; else { Game.store.put(v); armed = null; } title('manage'); },
  };
  function useIt(v) { const m = Game.S.map; Game.use(v); if (Game.S.map !== m) close(); else if (win) render(); }
  function earn(g) { Game.S.gold += g; Sound.play('coin'); refresh(); }
  function buy(id, n) { const S = Game.S, p = ITEMS[id].price * n; if (S.gold < p) return; if (ITEMS[id].type === 'equip' && S.inv.length >= Game.INV_MAX) return toast('가방이 가득 찼습니다', 'bad'); S.gold -= p; Game.give(id, n, ITEMS[id].type === 'equip' ? { id, r: 0, b: {} } : null); Sound.play('coin'); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; Sound.start(); if (!Game.S) Sound.play('ui'); ACT[b.dataset.act](b.dataset.v, b); if (e.detail && !win) b.blur(); });
  document.addEventListener('submit', e => {
    e.preventDefault(); Sound.start();
    if (e.target.id === 'mk') { Game.create(pick.slot, $('name').value.trim() || '이름 없는 모험가', pick.cls); pick.name = ''; begin(); toast('촌장 에드문에게 말을 걸어 보세요', 'good'); }
    if (e.target.id === 'im') { let d; try { d = dec($('incode').value); } catch { } const all = Game.store.all(), i = [0, 1, 2].find(i => !all[i]); if (!Game.valid(d)) $('imsg').textContent = '올바른 저장 코드가 아닙니다. 처음부터 끝까지 복사했는지 확인해 주세요.'; else if (i === undefined) $('imsg').textContent = '빈 자리가 없습니다. 저장 하나를 먼저 지워 주세요.'; else { Game.store.put(i, d); title(); } }
  });
  document.addEventListener('input', e => { const k = { 'v-sfx': 'sfx', 'v-bgm': 'bgm' }[e.target.id]; if (k) { Sound.vol[k] = e.target.value / 100; Sound.apply(); try { localStorage.setItem('brandel-vol', JSON.stringify(Sound.vol)); } catch { } } });
  try { const v = JSON.parse(localStorage.getItem('brandel-vol')); for (const k of ['sfx', 'bgm']) if (Number.isFinite(v?.[k])) Sound.vol[k] = v[k]; } catch { }

  /* ---------- 키보드 ---------- */
  const HOT = { KeyI: 'inv', KeyU: 'stat', KeyK: 'skill', KeyJ: 'quest', KeyO: 'set' };
  const typing = e => /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range';
  addEventListener('keydown', e => {
    if (!Game.S || typing(e) || e.metaKey) return; if (e.code === 'Escape') { if (win) close(); return; }
    if (HOT[e.code] && !(win && WIN[win].lock)) { e.preventDefault(); if (!e.repeat) win === HOT[e.code] ? close() : open(HOT[e.code]); return; }
    if (win) { if (win === 'npc' && !e.repeat && (e.code === 'ArrowUp' || e.code === 'Enter') && !e.target.closest?.('button')) { e.preventDefault(); const g = veil.querySelector('.go'); g ? g.click() : close(); } if (/^(Alt|Control)/.test(e.code)) e.preventDefault(); return; }
    if (/^F\d|^Tab$/.test(e.code)) return; e.preventDefault(); Sound.start(); if (!e.repeat) { Game.keys.add(e.code); Game.pressed.add(e.code); }
  });
  addEventListener('keyup', e => { Game.keys.delete(e.code); if (Game.S && /^Alt/.test(e.code)) e.preventDefault(); });
  const release = () => { Game.keys.clear(); touches.clear(); joyEnd(); document.querySelectorAll('.on').forEach(b => b.classList.remove('on')); };
  addEventListener('blur', release);

  /* ---------- 터치 ---------- */
  const touches = new Map(), joy = { id: null, dirs: new Set() }, dpad = $('dpad'), knob = $('knob');
  // 조이스틱: 원 가운데에서 엄지까지의 방향으로 움직인다. 엄지가 원 밖으로 나가도 떼기 전까지 이어진다
  function joyMove(e) {
    const r = dpad.getBoundingClientRect(), R = r.width / 2, sx = e.clientX - r.left - R, sy = e.clientY - r.top - R, [x, y] = app.classList.contains('rot') ? [sy, -sx] : [sx, sy], d = Math.hypot(x, y), k = d > R * .55 ? R * .55 / d : 1, on = new Set();
    knob.style.transform = `translate(${x * k}px,${y * k}px)`;
    if (d > R * .2) { if (Math.abs(x) > d * .38) on.add(x > 0 ? 'ArrowRight' : 'ArrowLeft'); if (Math.abs(y) > d * .68) on.add(y > 0 ? 'ArrowDown' : 'JoyUp'); }
    for (const c of joy.dirs) if (!on.has(c)) Game.keys.delete(c); if (!win) for (const c of on) Game.keys.add(c); joy.dirs = on;
    for (const a of dpad.querySelectorAll('[data-d]')) a.classList.toggle('on', on.has(a.dataset.d));
  }
  function joyEnd() { for (const c of joy.dirs) Game.keys.delete(c); joy.dirs = new Set(); joy.id = null; knob.style.transform = ''; dpad.classList.remove('hold'); for (const a of dpad.querySelectorAll('.on')) a.classList.remove('on'); }
  dpad.addEventListener('pointerdown', e => { if (joy.id !== null) return; e.preventDefault(); Sound.start(); try { e.target.releasePointerCapture(e.pointerId); } catch { } if (win && !WIN[win].talk) close(); joy.id = e.pointerId; dpad.classList.add('hold'); joyMove(e); });
  addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMove(e); });
  const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#pad [data-k]');
  function setT(id, b) {
    const o = touches.get(id); if (o === b) return; if (o) { touches.delete(id); if (![...touches.values()].includes(o)) { Game.keys.delete(o.dataset.k); o.classList.remove('on'); } }
    if (b) { if (win && !WIN[win].talk) close(); touches.set(id, b); b.classList.add('on'); if (!win) { Game.keys.add(b.dataset.k); Game.pressed.add(b.dataset.k); } }
  }
  $('pad').addEventListener('pointerdown', e => { const b = under(e); if (!b) return; e.preventDefault(); Sound.start(); try { b.releasePointerCapture(e.pointerId); } catch { } setT(e.pointerId, b); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === joy.id) joyEnd(); setT(e.pointerId, null); });
  $('slots').addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (b && !win) { const k = b.dataset.k; Game.keys.add(k); Game.pressed.add(k); setTimeout(() => Game.keys.delete(k), 60); } });
  document.addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });

  /* ---------- 화면 배치와 전체화면 ---------- */
  let touch = matchMedia('(pointer: coarse)').matches; addEventListener('touchstart', () => { if (!touch) { touch = true; layout(); } }, { passive: true });
  function layout() {
    const port = innerHeight > innerWidth, rot = touch && port && !!document.fullscreenElement; app.classList.toggle('rot', rot); app.classList.toggle('touch', touch || innerWidth < 560); app.classList.toggle('port', port && !rot); app.classList.toggle('land', !port || rot); app.classList.toggle('short', app.clientHeight < 480);
  }
  async function fullscreen() {
    const d = document; try {
      if (d.fullscreenElement) { await d.exitFullscreen(); return; }
      if (!d.documentElement.requestFullscreen) throw 0; await d.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (touch) try { await screen.orientation.lock('landscape'); } catch { /* 잠금이 막히면 layout()이 화면을 돌린다 */ }
    } catch { toast('이 앱 안에서는 전체화면이 막혀 있습니다. 크롬에서 링크를 열어 주세요', 'bad'); if (!Game.S) { const s = veil.querySelector('.sub'); if (s) s.textContent = '전체화면이 막혀 있습니다. 크롬에서 링크를 열어 주세요'; } } layout();
  }
  document.addEventListener('fullscreenchange', () => { layout(); if (win === 'set') render(); }); addEventListener('resize', layout);
  for (const n of ['pagehide', 'beforeunload']) addEventListener(n, () => Game.save()); document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); Game.save(); } });

  function boot(d) { layout(); Game.init($('cv')); document.fonts?.load('12px Galmuri11', '가').catch(() => {}); document.fonts?.load('10px Galmuri9', '가').catch(() => {}); document.fonts?.load('bold 14px Galmuri11', '가').catch(() => {}); if (Number.isInteger(d?.slot) && Game.load(d.slot)) begin(); else title(); }
  setTimeout(() => { const h = window.claude?.hot; h?.snapshot?.(() => { if (!Game.S) return {}; Game.save(); return { slot: Game.slot }; }); h?.ready ? h.ready(boot) : boot(h?.data); });
  return { refresh, tick, toast, mapName, open, close, isOpen, title, isTouch: () => app.classList.contains('touch') };
})();
