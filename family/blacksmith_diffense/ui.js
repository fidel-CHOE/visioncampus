// 메뉴, 대장간, 조작
const $ = id => document.getElementById(id), KEY = 'forge-defense-v1';
// 저장 규칙: KEY 이름은 바꾸지 않고, 새 기능은 cleanSave()에서 빈칸을 채워 예전 기록을 이어 갑니다.
// 앱을 열 때 마지막 정상 저장을 백업해 두고, 본 저장이 깨지면 백업으로 되돌립니다.
{ const read = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && Array.isArray(o.weapons) ? o : null; } catch { return null; } }, main = read(KEY);
  if (main && !(main.v >= 4)) try { localStorage.setItem(KEY + (main.v >= 3 ? '-v3' : '-v2'), JSON.stringify(main)); } catch { /* 저장이 막힌 브라우저 */ } // 규칙이 바뀌기 전 기록은 따로 보관
  if (main) try { localStorage.setItem(KEY + '-backup', JSON.stringify(main)); } catch { /* 저장이 막힌 브라우저 */ }
  S = cleanSave(main || read(KEY + '-backup')); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장 공간이 막힌 브라우저 */ } if (typeof cloudTouch === 'function') cloudTouch(); };

// ───────── 소리 (코드로 합성)
let ac = null; const lastS = {};
function sfx(n) {
  if (S.mute || !ac) return; const now = ac.currentTime, gap = { shoot: 0.07, hit: 0.05, kill: 0.05, zap: 0.08, ice: 0.09, cannon: 0.08, core: 0.1, coin: 0.06 }[n] || 0.02; if (now - (lastS[n] || -1) < gap) return; lastS[n] = now;
  const tone = (f, f2, d, v, type = 'square', at = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, now + at); o.frequency.exponentialRampToValueAtTime(f2, now + at + d); g.gain.setValueAtTime(v, now + at); g.gain.exponentialRampToValueAtTime(0.0008, now + at + d); o.connect(g).connect(ac.destination); o.start(now + at); o.stop(now + at + d); };
  const noise = (d, v, f) => { const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length); const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(ac.destination); s.start(); };
  ({ coin: () => { tone(1320, 1320, 0.05, 0.035, 'square'); tone(1760, 1760, 0.12, 0.035, 'square', 0.05); }, swing: () => noise(0.09, 0.12, 2400), hit: () => { noise(0.07, 0.2, 1400); tone(190, 90, 0.08, 0.07); }, kill: () => tone(320, 90, 0.13, 0.06), mine: () => { tone(1150 + Math.random() * 200, 700, 0.07, 0.06, 'triangle'); noise(0.04, 0.12, 3500); }, break: () => { noise(0.18, 0.22, 1800); tone(520, 1040, 0.12, 0.05, 'triangle'); }, bow: () => tone(700, 260, 0.08, 0.05, 'triangle'), shoot: () => tone(620, 340, 0.05, 0.022, 'triangle'), cannon: () => { noise(0.2, 0.16, 500); tone(110, 45, 0.2, 0.1, 'sine'); }, ice: () => tone(1500, 900, 0.1, 0.02, 'sine'), zap: () => tone(1300, 160, 0.1, 0.03, 'sawtooth'), boom: () => { noise(0.5, 0.35, 420); tone(90, 32, 0.45, 0.2, 'sine'); }, roar: () => tone(130, 50, 0.5, 0.1, 'sawtooth'), ouch: () => tone(240, 110, 0.14, 0.08, 'sawtooth'), core: () => tone(160, 60, 0.3, 0.14), dash: () => noise(0.13, 0.12, 1000), skill: () => { tone(300, 900, 0.22, 0.07, 'sawtooth'); noise(0.2, 0.15, 2600); }, build: () => { tone(420, 420, 0.06, 0.06); tone(630, 630, 0.09, 0.06, 'square', 0.07); }, perk: () => [660, 880, 1100].forEach((f, i) => tone(f, f, 0.12, 0.05, 'triangle', i * 0.07)), wave: () => { tone(220, 220, 0.18, 0.08, 'sawtooth'); tone(330, 330, 0.28, 0.08, 'sawtooth', 0.16); }, clang: () => { tone(1700, 1500, 0.35, 0.09, 'triangle'); tone(2550, 2300, 0.25, 0.05, 'sine'); noise(0.06, 0.25, 5000); }, dud: () => { tone(200, 140, 0.12, 0.09); noise(0.06, 0.15, 700); }, win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.28, 0.08, 'triangle', i * 0.13)), lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, f, 0.3, 0.08, 'triangle', i * 0.17)) }[n] || (() => {}))();
}
addEventListener('pointerdown', () => { try { ac = ac || new AudioContext(); ac.resume(); } catch { /* 소리 없이 진행 */ } }, true);

let toastT; function toast(s, big) { $('toast').textContent = s; $('toast').className = 'on' + (big ? ' big' : ''); clearTimeout(toastT); toastT = setTimeout(() => $('toast').className = '', big ? 2600 : 1900); }
const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const img = (k, a, b) => `<img src="${icon(k, a, b)}" alt="">`;
const inRun = () => !!G && !G.over;
const goldChip = () => `<span class="gold" title="${inRun() ? '이번 판 골드' : '저금한 골드'}">${img('coin')}${inRun() ? S.cash : '저금 ' + S.gold}</span>`;
const oreChips = (arr, all) => arr.map((n, i) => all || n ? `<span title="${TIERS[i].n}">${img('ore', i)}${n}</span>` : '').join('');

// ───────── 첫 화면
const maps = {}; 
function home() {
  if (inRun()) bank(); G = null; Object.assign(S, newRun(0)); UI.build = UI.sel = null; $('hud').hidden = true; $('home').hidden = false; closeModal(); save();
  $('diffs').innerHTML = DIFFS.map((d, i) => `<button data-i="${i}" aria-pressed="${S.diff === i}">${d.n}<small>${d.d}</small></button>`).join('');
  $('homeOres').innerHTML = goldChip() + Object.keys(WEAPONS).filter(k => mastLv(k)).map(k => `<span title="숙련도">${img('weapon', k, 3)}숙련 ${mastLv(k)}</span>`).join(''); $('bMute').textContent = S.mute ? '소리 켜기' : '소리 끄기';
  $('stages').innerHTML = STAGES.map((s, i) => { const k = S.stars[i + '-' + S.diff] || 0, nk = [1, 2, 4].filter(b => k & b).length, lock = i >= S.open; maps[i] = maps[i] || buildBg(i, 0.24, 0).toDataURL('image/jpeg', 0.8); return `<button data-i="${i}" class="${lock ? 'lock' : ''}" ${lock ? 'disabled' : ''}><img class="map" src="${maps[i]}" alt=""><div><h3>${i + 1}. ${s.n}<span class="star" title="클리어, 안 쓰러지기, 제한 시간" aria-label="별 ${nk}개">${lock ? '' : [1, 2, 4].map(b => k & b ? '★' : '☆').join('')}</span></h3><p>${lock ? '앞 스테이지를 깨면 열려요' : s.gd}</p></div></button>`; }).join('');
  drawPoster(); if (typeof cloudHome === 'function') cloudHome();
}
$('diffs').onclick = e => { const b = e.target.closest('button'); if (b) { S.diff = +b.dataset.i; home(); } };
$('stages').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) play(+b.dataset.i); };
$('bShop').onclick = () => forgeUI('shop'); $('homeFull').onclick = $('hudFull').onclick = full; $('bHelp').onclick = () => help(); $('bSave').onclick = () => saveUI(); $('bMute').onclick = () => { S.mute = !S.mute; home(); };

// 전체화면. 휴대폰은 가로로 고정합니다.
async function full() {
  const d = document;
  try {
    if (d.fullscreenElement) { await d.exitFullscreen(); return; }
    if (!d.documentElement.requestFullscreen) throw 0;
    await d.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (UI.touch) try { await screen.orientation.lock('landscape'); } catch { /* 가로 고정이 안 되는 기기 */ }
  } catch { modal('<h2>전체화면을 열 수 없어요</h2><p class="note">이 브라우저가 전체화면을 막고 있어요. 다른 앱 안에서 열었다면 크롬에서 주소를 직접 열어 보세요. 아이폰은 사파리의 공유 버튼에서 <b>홈 화면에 추가</b>한 뒤 그 아이콘으로 열면 주소창 없이 나와요. 이때 진행 상황은 \'이어 하기\'에서 닉네임으로 불러오세요.</p><div class="row" style="margin-top:14px"><button class="go" data-x>알겠어요</button></div>', true); }
}
document.addEventListener('fullscreenchange', () => { for (const id of ['homeFull', 'hudFull']) $(id).setAttribute('aria-pressed', !!document.fullscreenElement); resize(); if (!G) drawPoster(); });

function play(i) {
  closeModal(); $('home').hidden = true; $('hud').hidden = false; startStage(i); F.t = 'dagger'; F.kind = 'weapon'; bg = buildBg(i, Math.min(1.5, Math.max(1, DPR)));
  UI.build = UI.sel = null; UI.mat = bestMat(); resize(); camera(true); hudKey = ''; drawBar(); toast(STAGES[i].n + '   ' + STAGES[i].gd); setTimeout((g => () => { if (G === g && !S.weapons.length && !modalOpen()) toast('먼저 대장간에서 단검을 만드세요!'); })(G), 2300);
  for (const k in keys) keys[k] = false; if (!S.help) { S.help = true; help(); }
}
const bestMat = () => { for (let m = 6; m >= 0; m--) if (S.ore[m] >= 10) return m; return 0; };

// ───────── 창
function modal(html, small) { $('box').className = small ? 's' : ''; $('box').innerHTML = html; $('modal').hidden = false; $('box').scrollTop = 0; if (G) { G.paused = true; G.in.fire = false; } }
function closeModal() { $('modal').hidden = true; $('box').innerHTML = ''; ham = null; if (G && !G.over) G.paused = false; }
const modalOpen = () => !$('modal').hidden;
function help() {
  modal(`<h2>조작법</h2><div class="keys">${(UI.touch ? [['이동', '화면 왼쪽을 누르고 끌기'], ['공격', '오른쪽 큰 버튼 (가까운 적 자동 조준)'], ['채굴', '광맥 옆에 서 있으면 자동'], ['타워', '아래에서 고른 뒤 땅을 누르기'], ['타워 강화', '지은 타워를 누르기'], ['재료 바꾸기', '맨 왼쪽 재료 칸 누르기']] : [['이동', 'WASD 또는 방향키'], ['공격', '마우스로 조준, 왼쪽 버튼 누르고 있기'], ['채굴', '광맥 옆에 서 있으면 자동'], ['필살기 / 구르기', 'Q / 스페이스'], ['무기 교체', 'R'], ['타워', '숫자 1~6, 땅 클릭 (우클릭 취소)'], ['타워 재료 바꾸기', 'Tab'], ['타워 강화', '지은 타워 클릭'], ['대장간', '건물 옆에서 E'], ['웨이브 바로 시작', 'F']]).map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('')}</div>
  <p class="note">좋은 광물일수록 타워와 무기가 강해져요. 돌보다 단단한 광물은 <b>대장간에서 곡괭이를 강화</b>해야 캘 수 있어요.</p><p class="note" style="margin-top:6px"><b>스테이지마다 처음부터 시작</b>해요. 가진 단검 설계도로 대장간에서 단검을 만들고, 광물을 캐고 몬스터를 잡아 더 좋은 설계도와 곡괭이를 사세요. 숙련도와 타워 강화는 계속 남아요.</p><p class="note" style="margin-top:6px"><b>몬스터를 잡으면 골드가 떨어져요.</b> 가까이 가면 주워져요. 직접 잡으면 1.5배! 골드로 상점에서 <b>설계도</b>를 사면 그 스테이지에서 모든 티어까지 만들 수 있어요. 판이 끝나고 남은 골드는 저금돼서 타워 강화에 써요. 다음 웨이브를 일찍 부르면 골드를 더 받아요.</p><div class="row" style="margin-top:14px"><button class="go" data-x>시작하기</button></div>`, true);
}
function pauseUI() { modal(`<h2>일시정지</h2><p class="note">나가면 이번 판의 설계도, 장비, 광물, 타워는 사라져요. 남은 골드는 저금되고 숙련도도 남아요.</p><div class="row" style="margin-top:14px"><button class="go" data-x>계속하기</button><button data-full>전체화면</button><button data-help>조작법</button><button data-mute>${S.mute ? '소리 켜기' : '소리 끄기'}</button><button data-home>스테이지 선택으로</button></div>`, true); }
hooks = {
  sfx, toast, change: () => { save(); },
  perk(c) { modal(`<h2>능력 하나를 골라요</h2><div class="cards">${c.map((p, i) => `<button data-perk="${i}"><h3>${p.n}</h3>${p.d}</button>`).join('')}</div>`); UI.perks = c; sfx('perk'); },
  end(win) { save(); UI.build = UI.sel = null; $('panel').hidden = true; const g = G; setTimeout(() => { if (G !== g) return; modal(`<div class="end"><h2>${win ? (g.i === 9 ? '공허의 군주를 쓰러뜨렸다!' : g.st.n + ' 클리어!') : '기지가 무너졌다'}</h2>${win ? `<div class="star">${[1, 2, 4].map(b => g.mask & b ? '★' : '☆').join('')}</div><ul class="goals">${[[1, '스테이지 클리어'], [2, '한 번도 안 쓰러지기'], [4, `${mmss(g.par)} 안에 깨기 (이번 ${mmss(g.t)})`]].map(([b, n]) => `<li class="${g.mask & b ? 'on' : ''}">${g.mask & b ? '★' : '☆'} ${n}${g.fresh & b ? ' <b>새로 얻음</b>' : ''}</li>`).join('')}</ul>` : '<p class="note">남은 골드는 저금됐어요. 타워를 강화하고 다시 도전!</p>'}<p>처치 ${g.kills}마리, 최고 콤보 ${g.best}</p><p class="note" style="margin-top:10px">이번에 얻은 보상</p><div class="ores"><span class="gold">${img('coin')}${g.gold}</span>${oreChips(g.got)}</div><p class="note">쓰고 남은 골드 저금 +${g.saved} (모두 ${S.gold})</p><div class="row">${win && g.i < 9 ? `<button class="go" data-play="${g.i + 1}">다음 스테이지</button>` : ''}<button data-shop>타워 강화</button><button ${win ? '' : 'class="go"'} data-play="${g.i}">다시 하기</button><button data-home>스테이지 선택</button></div></div>`, true); }, 900); },
};
$('box').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('x' in d) { closeModal(); if (!G) home(); else if (G.over) hooks.end(G.win); } else if ('full' in d) full(); else if ('help' in d) help(); else if ('mute' in d) { S.mute = !S.mute; save(); pauseUI(); } else if ('home' in d) home(); else if ('play' in d) play(+d.play); else if ('shop' in d) forgeUI('shop');
  else if ('perk' in d) { UI.perks[+d.perk].f(G.pk, G); closeModal(); sfx('build'); }
});

// ───────── 대장간
const F = { t: 'dagger', tab: 'make', msg: '', kind: 'weapon', ak: 'chest' };
function statRows(w) { const s = weaponStat(w), row = (n, v, k, tx) => `<span>${n}</span><i><u style="width:${clamp(k, 0.03, 1) * 100}%"></u></i><b>${tx}</b>`; return `<div class="st">${row('공격력', 0, Math.sqrt(s.atk / 900), s.atk.toFixed(s.atk < 100 ? 1 : 0))}${row('공격 속도', 0, s.rate / 5, s.rate.toFixed(2))}${row('초당 피해', 0, Math.sqrt(s.atk * s.rate / 1100), Math.round(s.atk * s.rate))}</div>`; }
const traits = w => [w.m, w.a].filter((i, k, a) => i >= 0 && a.indexOf(i) === k).map(i => `<b>${TIERS[i].trait}</b> ${TIERS[i].td}`).join('<br>');
const chip = (t, n) => `<span class="${S.ore[t] < n ? 'no' : ''}">${img('ore', t)}${TIERS[t].n} ${S.ore[t]}/${n}</span>`;
const costRow = k => { const m = nextTier(k); return `<div class="need">${needs(k, m).map(([t, n]) => chip(t, n)).join('')}${FEE[m] ? `<span class="${S.cash < FEE[m] ? 'no' : ''}">${img('coin')}${FEE[m]}</span>` : ''}</div>`; };
const ladder = k => { const o = ownOf(k), m = o ? o.m : -1; return `<div class="ladder">${TIERS.map((t, i) => `<div class="${i <= m ? 'done' : i === nextTier(k) ? 'next' : ''}">${img(Object.hasOwn(ARMORS, k) ? 'armor' : 'weapon', k, i)}<span>${t.n}</span></div>`).join('')}</div>`; };
function makeBtn(k) { // 만들기나 티어 올리기 버튼
  const m = nextTier(k), n = (WEAPONS[k] || ARMORS[k]).n;
  if (!hasBp(k)) return `<button class="go" data-goshop="${k}">상점에서 설계도 보기</button><p class="note">사면 이 스테이지에서 모든 티어를 만들 수 있어요.</p>`;
  if (m > 6) return '<p class="note" style="text-align:center">최고 티어예요!</p>';
  return `${costRow(k)}<button class="go" id="mgo" ${canMake(k) ? '' : 'disabled'}>${ownOf(k) ? TIERS[m].n + '로 티어 올리기' : TIERS[m].n + ' ' + n + ' 만들기'}</button><p class="note">${canMake(k) ? '망치질을 잘하면 등급이 올라요. 등급은 떨어지지 않아요.' : '빨간색으로 표시된 것이 부족해요.'}</p>`;
}
function forgeUI(tab) {
  F.tab = tab || F.tab; const run = inRun(); if (!run) F.tab = 'shop';
  const tabs = run ? `<div class="tabs">${[['make', '무기'], ['armor', '방어구'], ['pick', '곡괭이'], ['shop', '상점']].map(([k, n]) => `<button data-tab="${k}" aria-pressed="${F.tab === k}">${n}</button>`).join('')}</div>` : '';
  let h = `<div class="hd"><h2>${!run ? '타워 강화' : F.tab === 'shop' ? '상점' : '대장간'}</h2><button data-x>닫기</button></div><div class="ores" style="margin-bottom:12px">${goldChip()}${run ? oreChips(S.ore, true) : ''}</div>${tabs}${run ? `<div class="bag"><b>내 설계도</b>${S.bp.map(id => `<span title="${(WEAPONS[id] || ARMORS[id] || TOWERS[id]).n} 설계도">${img(bpInfo(id).kind, id, id === 'dagger' || id === 'arrow' ? 0 : 3)}</span>`).join('')}</div>` : ''}`;
  if (F.tab === 'shop') h += shopHtml(); else if (F.tab === 'armor') h += armorHtml(); else if (F.tab === 'make') h += weaponHtml(); else {
    const t = S.pick + 1, max = S.pick >= 6;
    h += `<p class="note" style="margin-bottom:10px">곡괭이도 스테이지마다 나무 곡괭이로 시작해요. 좋은 광물을 캐려면 새로 사야 해요.</p><div class="forge"><div class="prev">${img('pick', S.pick)}<h3>${TIERS[S.pick].n} 곡괭이</h3><p class="note" style="text-align:center">${TIERS[Math.min(6, S.pick + 1)].n}까지 캘 수 있음</p></div>${max ? '<div class="prev"><h3>최고 단계!</h3></div>' : `<div class="prev">${img('pick', t)}<h3>${TIERS[t].n} 곡괭이</h3><p class="note" style="text-align:center">${t < 6 ? TIERS[t + 1].n + '까지 캘 수 있고, ' : ''}채굴 힘 증가</p><button class="go" id="pgo" ${S.ore[t] < pickCost() || S.cash < pickGold() ? 'disabled' : ''}>${TIERS[t].n} 곡괭이 사기</button><div class="need" style="justify-content:center">${chip(t, pickCost())}<span class="${S.cash < pickGold() ? 'no' : ''}">${img('coin')}${pickGold()}</span></div></div>`}</div>`;
  }
  const y = $('box').scrollTop; modal(h); $('box').scrollTop = y;
  $('box').querySelectorAll('[data-tab],[data-t],[data-a],[data-eq],[data-enh],[data-kind],[data-buy],[data-tup],[data-goshop],[data-goforge],[data-ak]').forEach(b => b.onclick = ev => {
    ev.stopPropagation(); const d = b.dataset; F.msg = '';
    if (d.tab) F.tab = d.tab; if (d.t) F.t = d.t; if (d.ak) F.ak = d.ak; if (d.kind) F.kind = d.kind;
    if (d.goshop) { F.tab = 'shop'; F.kind = bpInfo(d.goshop).kind; }
    if (d.goforge) { if (bpInfo(d.goforge).kind === 'armor') { F.tab = 'armor'; F.ak = d.goforge; } else { F.tab = 'make'; F.t = d.goforge; } }
    if (d.buy) { if (buyBp(d.buy)) { sfx('perk'); hudKey = ''; } else sfx('dud'); }
    if (d.tup) { if (buyTup(d.tup)) { sfx('clang'); hudKey = ''; } else sfx('dud'); }
    if (d.a) sfx(addTrait(ownOf(F.t), +d.a) ? 'perk' : 'dud');
    if (d.eq) { const [s, i] = d.eq.split(',').map(Number), o = 1 - s; if (S.eq[o] === i) S.eq[o] = S.eq[s]; S.eq[s] = i; sfx('build'); }
    if (d.enh) { const w = S.weapons[+d.enh], ok = enhance(w); F.msg = `<b style="color:${ok ? '#6df5d2' : '#ff9c8a'}">${ok ? '강화 성공! ' + weaponName(w) : '강화 실패. 재료만 사라졌어요.'}</b>`; sfx(ok ? 'clang' : 'dud'); }
    save(); forgeUI();
  });
  if ($('mgo')) $('mgo').onclick = ev => { ev.stopPropagation(); const k = F.tab === 'armor' ? F.ak : F.t; if (canMake(k)) { const m = nextTier(k); payMake(k); hammer(k, m); } };
  if ($('pgo')) $('pgo').onclick = ev => { ev.stopPropagation(); if (upPick()) { sfx('clang'); save(); forgeUI(); } };
}
function weaponHtml() {
  const k = F.t, W0 = WEAPONS[k], i = S.weapons.findIndex(w => w.t === k), o = S.weapons[i], show = o || { t: k, m: Math.min(6, nextTier(k)), g: 0, e: 0, a: -1 }, l = mastLv(k), sl = o ? S.eq.map((e, n) => e === i ? n + 1 : 0).filter(Boolean) : [];
  const extra = o ? `<div class="row" style="margin-top:10px">${[0, 1].map(n => `<button data-eq="${n},${i}" ${sl.includes(n + 1) ? 'disabled' : ''}>${n + 1}번${sl.includes(n + 1) ? ' 장착 중' : '에 장착'}</button>`).join('')}<button data-enh="${i}" ${o.e >= 10 || S.ore[o.m] < enhCost(o) ? 'disabled' : ''}>${o.e >= 10 ? '최대 강화' : `강화 ${Math.round(ENH[o.e] * 100)}% (${TIERS[o.m].n} ${enhCost(o)})`}</button></div><p class="note" style="min-height:22px">${F.msg}</p>
    <p>특수 능력 추가 <span class="note">재료 6개, 하나만 가능</span></p><div class="pickr">${TIERS.map((x, n) => n === o.m ? '' : `<button data-a="${n}" aria-pressed="${o.a === n}" ${S.ore[n] < 6 && o.a !== n ? 'disabled' : ''} title="${x.td}">${img('ore', n)}${x.trait}<small>${S.ore[n]}개</small></button>`).join('')}</div>` : '';
  return `<div class="pickr">${Object.entries(WEAPONS).map(([t, x]) => { const w = ownOf(t); return `<button data-t="${t}" class="${hasBp(t) ? '' : 'lock'}" aria-pressed="${k === t}">${img('weapon', t, w ? w.m : 0)}${x.n}<small>${w ? TIERS[w.m].n : hasBp(t) ? '만들 수 있음' : '설계도 없음'}</small></button>`; }).join('')}</div>${ladder(k)}
  <div class="forge"><div class="prev">${img('weapon', k, show.m)}<h3 style="color:${GRADES[show.g].c}">${o ? GRADES[o.g].n + ' ' : ''}${weaponName(show)}</h3><p class="note" style="text-align:center">${W0.d}</p>${statRows(show)}<p class="note">${traits(show)}</p><p class="note"><b>숙련도 ${l}단계</b> 공격력 +${Math.round(l * MAST.up * 100)}%${l < MAST.max ? `, 다음까지 ${MAST.need(l + 1) - (S.mast[k] || 0)}마리` : ''}</p><p class="note"><b>필살기: ${W0.skill}</b> ${W0.sd}</p></div><div>${makeBtn(k)}${extra}</div></div>`;
}
function armorHtml() {
  const k = F.ak, x = ARMORS[k], o = S.armor[k], m = nextTier(k);
  return `<div class="pickr">${Object.entries(ARMORS).map(([a, y]) => { const w = S.armor[a]; return `<button data-ak="${a}" class="${hasBp(a) ? '' : 'lock'}" aria-pressed="${k === a}">${img('armor', a, w ? w.m : 0)}${y.n}<small>${w ? GRADES[w.g].n + ' ' + TIERS[w.m].n : hasBp(a) ? '만들 수 있음' : '설계도 없음'}</small></button>`; }).join('')}</div>${ladder(k)}
  <div class="forge"><div class="prev">${img('armor', k, o ? o.m : 0)}<h3>${o ? `${GRADES[o.g].n} ${TIERS[o.m].n} ${x.n}` : x.n}</h3><p style="text-align:center">${o ? x.f(armorVal(k)) : x.d}</p>${m <= 6 ? `<p class="note" style="text-align:center">다음 티어: ${x.f(armorVal(k, { m, g: o ? o.g : 0 }))}</p>` : ''}</div><div>${makeBtn(k)}<p class="note" style="margin-top:10px"><b>세트 효과</b> 3부위를 같은 재료로 맞추면 최대 체력 +15%, 골드 +15%. ${armorSet() ? '<b style="color:var(--mint)">지금 적용 중!</b>' : ''}</p></div></div>`;
}
function shopHtml() {
  const run = inRun(), have = run ? S.cash : S.gold, buy = (attr, c) => `<button class="buy" ${attr} ${have < c ? 'disabled' : ''}>${img('coin')}${c}${have < c ? ` (${c - have} 부족)` : ' 구매'}</button>`;
  const kinds = [['weapon', '무기 설계도'], ['armor', '방어구 설계도'], ['tower', '타워 설계도']].map(([k, n]) => `<button data-kind="${k}" aria-pressed="${F.kind === k}">${n}</button>`).join('');
  const card = (id, pic, x, sub) => `<article class="${hasBp(id) ? 'own' : ''}">${pic}<div><h3>${x.n}</h3><p>${x.d}</p></div><div class="need">${sub}</div>${!hasBp(id) ? buy(`data-buy="${id}"`, bpInfo(id).price) : run && bpInfo(id).kind !== 'tower' ? `<button data-goforge="${id}">보유 중, 만들러 가기</button>` : '<button disabled>보유 중</button>'}</article>`;
  let list, note = '설계도는 이 스테이지에서만 쓸 수 있어요. 새로 산 장비는 지금 가진 가장 좋은 무기의 티어부터 만들 수 있어요.';
  if (!run) { note = '저금한 골드로 타워를 영구히 강화해요. 모든 스테이지에 계속 적용되고, 단계마다 위력이 6%씩 올라가요.';
    list = Object.entries(TOWERS).map(([k, x]) => { const l = S.tup[k] || 0; return `<article>${img('tower', k, Math.min(6, Math.ceil(l * 0.6)))}<div><h3>${x.n} ${l}단계</h3><p>${k === 'drill' ? '채굴 속도' : '공격력'} +${Math.round(l * TUP.up * 100)}%</p></div><div class="pips">${Array.from({ length: TUP.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div>${l >= TUP.max ? '<button disabled>최고 단계</button>' : buy(`data-tup="${k}"`, TUP.cost(k, l))}</article>`; }); }
  else if (F.kind === 'weapon') list = Object.entries(WEAPONS).map(([k, x]) => card(k, img('weapon', k, 3), x, `<span>공격 ${x.atk}, 속도 ${x.rate}</span><span>숙련도 ${mastLv(k)}단계</span><span>필살기: ${x.skill}</span>`));
  else if (F.kind === 'armor') list = Object.entries(ARMORS).map(([k, x]) => card(k, img('armor', k, 3), x, `<span>${x.f(x.v[0])}부터 ${x.f(x.v[6]).split(' ').pop()}까지</span>`));
  else if (F.kind === 'tower') list = Object.entries(TOWERS).map(([k, x]) => card(k, img('tower', k, 2), x, `<span>짓는 데 광물 ${x.cost}개부터</span>`));
  return `<p class="note" style="margin-bottom:10px">${note}</p>${run ? `<div class="tabs">${kinds}</div>` : ''}<div class="shop">${list.join('')}</div>`;
}

// 망치질 미니게임: 무기 3번, 방어구 2번. 노란 칸 = 완벽
let ham = null;
function hammer(k, m) {
  const ar = Object.hasOwn(ARMORS, k) ? k : null;
  ham = { n: 0, score: 0, x: 0, dir: 1, sp: 0.8 + m * 0.05, z: 0.5, wait: 0.4, fx: 0, swing: 0, sparks: [], res: [], k, t: k, ar, m, hits: ar ? 2 : 3, done: false }; newZone();
  modal(`<h2 id="hTitle">망치질 1 / ${ham.hits}</h2><canvas id="anvil"></canvas><div id="track"><i></i><i></i><u></u></div><p style="text-align:center" id="hMsg">흰 막대가 노란 칸에 올 때 ${UI.touch ? '화면을 누르세요' : '스페이스나 클릭!'}</p>`, true); drawAnvil();
}
function newZone() { ham.z = 0.2 + Math.random() * 0.6; ham.good = 0.13 - ham.m * 0.004; ham.perf = 0.042 - ham.m * 0.0015; ham.sp += 0.1; }
function strike() {
  if (!ham || ham.done || ham.wait > 0) return; const d = Math.abs(ham.x - ham.z), q = d <= ham.perf ? 2 : d <= ham.good ? 1 : 0; ham.score += [20, 65, 100][q] / ham.hits; ham.res.push(q); ham.n++; ham.wait = 0.45; ham.swing = 1; sfx(q ? 'clang' : 'dud');
  for (let k = 0; k < [4, 14, 34][q]; k++) ham.sparks.push({ x: 0, y: 0, vx: rnd(-240, 240), vy: rnd(-320, -60), t: rnd(0.3, 0.8), c: q === 2 ? '#fff6b0' : '#ff9a4a' });
  $('hMsg').innerHTML = ['빗나감', '좋아!', '완벽!'][q]; $('hMsg').style.cssText = 'text-align:center;font-weight:800;font-size:22px;color:' + ['#ff9c8a', '#ffb067', '#ffe14d'][q];
  if (ham.n >= ham.hits) { ham.done = true; const h = ham; setTimeout(() => { if (ham !== h) return; makeResult(h); }, 600); }
}
function makeResult(h) {
  const before = ownOf(h.k), was = before && { ...before }, got = finishMake(h.k, Math.round(h.score)), o = ownOf(h.k), g = GRADES[o.g]; ham = null; sfx(got >= 3 ? 'win' : 'perk'); hudKey = ''; save();
  const line = h.ar ? `<p>${was ? ARMORS[h.k].f(armorVal(h.k, was)) + ' → ' : ''}${ARMORS[h.k].f(armorVal(h.k))}</p>` : `<p>공격력 ${was ? weaponStat(was).atk.toFixed(0) + ' → ' : ''}${weaponStat(o).atk.toFixed(0)}, 속도 ${weaponStat(o).rate.toFixed(2)}</p><p class="note">${traits(o)}</p>`;
  modal(`<div class="end"><p class="note">완벽 ${h.res.filter(x => x === 2).length}번, 이번 망치질: ${GRADES[got].n}${was && was.g > got ? ` (예전 ${GRADES[was.g].n} 등급 유지)` : ''}</p><img src="${icon(h.ar ? 'armor' : 'weapon', h.k, o.m)}" alt="" style="width:130px;height:130px"><h2 style="color:${g.c}">${g.n} ${h.ar ? TIERS[o.m].n + ' ' + ARMORS[h.k].n : weaponName(o)}</h2>${line}<div class="row"><button class="go" data-x>싸우러 가기</button><button id="r0">대장간 더 보기</button></div></div>`, true);
  $('r0').onclick = e => { e.stopPropagation(); forgeUI(); };
}
function drawAnvil() {
  const a = $('anvil'); if (!a) return; const w = a.clientWidth, h = a.clientHeight; if (a.width !== w * 2) { a.width = w * 2; a.height = h * 2; } const c = a.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a1020'); g.addColorStop(1, '#8a2a1c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w / 2, h * 0.62); const s = h / 200; c.scale(s, s); ci(c, 0, -10, 95, 'rgba(255,140,60,.16)');
  po(c, [-88, 0, 96, 0, 70, 24, 34, 30, 40, 74, -44, 74, -34, 30, -58, 24], '#343c49'); rr(c, -88, -4, 184, 10, 3, '#8593a5');
  c.save(); c.translate(-34, -14); c.scale(2, 2); if (ham.ar) { c.translate(17, -6); c.scale(0.62, 0.62); drawArmor(c, ham.ar, ham.m); c.scale(1.6, 1.6); c.translate(-17, 6); } else drawWeapon(c, ham.t, ham.m, ham.t === 'spear' ? 0.75 : 1); c.globalAlpha = 0.25 + 0.55 * (1 - ham.n / ham.hits); rr(c, 2, -5, 34, 10, 4, '#ff7a2c'); c.restore();
  c.save(); c.translate(98, -44); c.rotate(-0.15 + (1 - ham.swing) * 0.75 - 0.2); rr(c, -78, -7, 90, 11, 4, '#8a5330'); rr(c, -100, -27, 30, 50, 5, '#5b6675'); rr(c, -100, -27, 10, 50, 4, '#a9b5c4'); c.restore();
  for (const p of ham.sparks) rr(c, p.x, p.y - 16, 4, 4, 1, p.c); c.restore();
  for (let k = 0; k < 5; k++) ci(c, w / 2 + (k - 2) * 26, 18, 8, ham.res[k] === undefined ? '#00000066' : ['#8b5a5a', '#ff9a4a', '#ffe14d'][ham.res[k]]);
}
function updateHammer(dt) {
  const h = ham; h.swing = Math.max(0, h.swing - dt * 3.5); for (const p of h.sparks) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; } h.sparks = h.sparks.filter(p => p.t > 0);
  if (h.wait > 0) { h.wait -= dt; if (h.wait <= 0 && h.n && !h.done) { newZone(); $('hTitle').textContent = `망치질 ${Math.min(h.hits, h.n + 1)} / ${h.hits}`; } } else if (!h.done) { h.x += h.dir * h.sp * dt; if (h.x > 1) { h.x = 1; h.dir = -1; } if (h.x < 0) { h.x = 0; h.dir = 1; } }
  const [a, b, m] = $('track').children; a.style.left = (h.z - h.good) * 100 + '%'; a.style.width = h.good * 200 + '%'; b.style.left = (h.z - h.perf) * 100 + '%'; b.style.width = h.perf * 200 + '%'; m.style.left = h.x * 100 + '%'; drawAnvil();
}
$('modal').addEventListener('pointerdown', e => { if (ham) { e.preventDefault(); strike(); } });

// ───────── 전투 중 화면
let hudKey = '';
const unlocked = () => Object.keys(TOWERS).filter(hasBp);
function drawBar() {
  const m = TIERS[UI.mat]; $('mat').innerHTML = `<kbd>Tab</kbd>${img('ore', UI.mat)}${m.n.length > 4 ? m.n.slice(0, 5) : m.n}`; $('mat').title = '타워 재료: ' + m.n;
  $('bar').innerHTML = unlocked().map((k, i) => { const c = towerCost(k); return `<button data-k="${k}" class="${UI.build === k ? 'on' : ''} ${S.ore[UI.mat] < c ? 'poor' : ''}" title="${TOWERS[k].n}: ${TOWERS[k].d}"><kbd>${i + 1}</kbd>${img('tower', k, UI.mat)}<em>${TOWERS[k].n}</em><span>${c}개</span></button>`; }).join('');
}
function hud() {
  const P = G.P, boss = G.en.find(e => e.boss);
  const key = [S.ore, S.cash, S.weapons.length, S.bp.length, UI.mat, UI.build, G.tw.length, G.pk.cost, G.core, G.wave, G.queue.length > 0, Math.ceil(G.next), Math.floor(G.t), S.pick, G.combo, S.eq, P.slot].join('|');
  if (key !== hudKey) {
    hudKey = key; $('coreN').textContent = G.core; $('coreB').style.width = G.core / G.coreMax * 100 + '%'; $('coreB').style.background = G.core > 10 ? '' : G.core > 5 ? '#ffc64a' : '#ff5a5a';
    $('wave').textContent = `웨이브 ${G.wave}/${G.waves}`; const can = !G.queue.length && G.wave < G.waves; $('next').hidden = !can; $('next').innerHTML = `${G.wave ? '다음' : '시작'} ${Math.ceil(G.next)}초 ${G.next > 1 ? `<span>${img('coin')}+${earlyGold()}</span>` : ''}`;
    $('ores').innerHTML = `<span title="제한 시간 별" class="${G.t > G.par ? 'late' : ''}">★ ${mmss(G.t)} / ${mmss(G.par)}</span>` + goldChip() + S.ore.map((n, i) => n || G.st.ore[i] ? `<span title="${TIERS[i].n}">${img('ore', i)}${n}</span>` : '').join(''); drawBar(); if (UI.sel) panel();
    $('combo').innerHTML = G.combo > 2 ? `${G.combo} 콤보<small>공격력 +${Math.min(30, G.combo)}%</small>` : '';
    const w = curWeapon(), o = S.weapons[S.eq[1 - P.slot]] || w; $('bSkill').hidden = !w; $('bAtk').classList.toggle('off', !w); if (w) { $('bSkill').querySelector('img').src = icon('weapon', w.t, w.m); $('bSkill').querySelector('span').textContent = UI.touch ? '필살기' : 'Q 필살기'; $('bSkill').title = WEAPONS[w.t].skill; $('bSwap').querySelector('img').src = icon('weapon', o.t, o.m); } $('bSwap').querySelector('span').textContent = UI.touch ? '교체' : 'R 교체'; $('bDash').querySelector('span').textContent = UI.touch ? '구르기' : '구르기 (스페이스)';
  }
  $('bSkill').querySelector('u').style.height = P.skill / (P.skillT || 9) * 100 + '%'; $('bDash').querySelector('u').style.height = P.dash / 1.6 * 100 + '%';
  $('boss').hidden = !boss; if (boss) { $('boss').firstChild.textContent = boss.m.n; $('boss').querySelector('u').style.width = boss.hp / boss.max * 100 + '%'; }
  $('bSwap').hidden = S.eq[0] === S.eq[1];
  if (!G.tip && S.cash >= priced(BP.sword) && S.bp.length <= 2) { G.tip = 1; toast('골드가 모였어요! 대장간에서 설계도를 살 수 있어요'); }
  $('bUse').hidden = !(UI.touch && dist(P, G.forge) < 85 && !UI.build);
}
function panel() {
  const t = UI.sel; if (!t || !G.tw.includes(t)) { UI.sel = null; $('panel').hidden = true; return; } const T = TOWERS[t.k], c = upCost(t);
  const ups = TIERS.map((x, i) => i > t.m && (S.ore[i] > 0 || i === t.m + 1) ? `<button data-up="${i}" ${S.ore[i] < c ? 'disabled' : ''}>${img('ore', i)}${x.n} ${c}개</button>` : '').join('');
  const h = `<h3>${TIERS[t.m].n} ${T.n}</h3><p>${T.d}${T.dmg ? `<br>공격력 ${(T.dmg * TIERS[t.m].tw * G.pk.tdmg * towerUp(t.k) * (t.k === 'laser' ? T.rate : 1)).toFixed(0)}${t.k === 'laser' ? '/초' : ''}` : ''}${ups ? '. 더 좋은 재료로 강화:' : '. 최고 단계!'}</p><div class="row">${ups}<button data-sell>해체 (60% 회수)</button><button data-close>닫기</button></div>`;
  if (h !== UI.ph || $('panel').hidden) { $('panel').innerHTML = UI.ph = h; $('panel').hidden = false; }
}
$('panel').onclick = e => { const b = e.target.closest('button'); if (!b || !UI.sel) return; if (b.dataset.up) upgrade(UI.sel, +b.dataset.up); else if ('sell' in b.dataset) { sell(UI.sel); UI.sel = null; } else UI.sel = null; panel(); };
const setBuild = k => { UI.build = UI.build === k ? null : k; UI.sel = null; $('panel').hidden = true; if (UI.build && UI.touch) toast(TOWERS[k].n + ': 밝은 칸을 누르세요'); };
$('bar').onclick = e => { const b = e.target.closest('button'); if (b) setBuild(b.dataset.k); };
const cycleMat = () => { for (let k = 1; k <= 7; k++) { const m = (UI.mat + k) % 7; if (S.ore[m] > 0) { UI.mat = m; return; } } }; $('mat').onclick = cycleMat;
$('next').onclick = () => startWave(true); $('pause').onclick = pauseUI; $('bUse').onclick = () => forgeUI('make');
const swap = () => { if (S.eq[0] === S.eq[1]) { toast('무기를 하나 더 만들면 바꿔 쓸 수 있어요'); return; } G.P.slot = 1 - G.P.slot; G.P.cd = Math.max(G.P.cd, 0.15); sfx('dash'); };
const press = (id, f, up) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); if (G && !G.paused) f(); }); if (up) for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(n, up); };
let atkBtn = false; press('bSkill', () => { aim(); skill(); }); press('bSwap', swap); press('bDash', dash); press('bAtk', () => atkBtn = true, () => atkBtn = false);

// ───────── 입력
const keys = {}, mouse = { x: 0, y: 0, down: false }, stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
const setTouch = v => { UI.touch = v; document.body.classList.toggle('touch', v); hudKey = ''; }; setTouch(UI.touch);
addEventListener('keydown', e => {
  if (/TEXTAREA|INPUT/.test(e.target.tagName)) return; const c = e.code;
  if (ham) { if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (!e.repeat) strike(); } return; }
  if (!G) return; if (modalOpen()) { if (c === 'Escape' && !UI.perks?.open && $('box').querySelector('[data-x]')) $('box').querySelector('[data-x]').click(); return; }
  if (G.over) return; if (/Arrow|Space|Tab/.test(c)) { e.preventDefault(); document.activeElement?.blur?.(); } if (e.repeat) return; keys[c] = true;
  if (c === 'Space') dash(); if (c === 'KeyQ') { aim(); skill(); } if (c === 'KeyR') swap(); if (c === 'KeyF') startWave(true); if (c === 'KeyE' && dist(G.P, G.forge) < 85) forgeUI('make'); if (c === 'Tab') cycleMat();
  if (c === 'Escape') { if (UI.build || UI.sel) { UI.build = UI.sel = null; $('panel').hidden = true; } else pauseUI(); } if (/^Digit[1-6]$/.test(c)) { const k = unlocked()[+c[5] - 1]; if (k) setBuild(k); }
});
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = atkBtn = false; });
function tapWorld(x, y) { // 타워 짓기나 고르기. 처리했으면 true
  const w = toWorld(x, y); if (UI.build) { const m = build(UI.build, UI.mat, w.x, w.y); if (m) toast(m); else if (S.ore[UI.mat] < towerCost(UI.build)) UI.build = null; return true; }
  const t = G.tw.find(t => Math.abs(t.x - w.x) < 24 && w.y > t.y - 46 && w.y < t.y + 20); if (t && !G.en.some(e => dist(e, w) < e.r + 12)) { UI.sel = t; panel(); return true; } if (UI.sel) { UI.sel = null; $('panel').hidden = true; } return false;
}
cv.addEventListener('pointerdown', e => {
  if (!G || G.paused || G.over) return; e.preventDefault(); const tch = e.pointerType !== 'mouse'; if (tch !== UI.touch) setTouch(tch); mouse.x = e.clientX; mouse.y = e.clientY;
  if (!tch) { if (e.button === 2) { UI.build = null; return; } if (!tapWorld(e.clientX, e.clientY)) mouse.down = true; return; }
  if (tapWorld(e.clientX, e.clientY)) return;
  if (stick.id === null && e.clientX < VW * 0.65) { try { cv.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 터치 */ } Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); $('stick').hidden = false; $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; $('stick').firstChild.style.transform = ''; }
});
addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const m = Math.hypot(dx, dy); if (m > 50) { dx *= 50 / m; dy *= 50 / m; } stick.dx = m < 8 ? 0 : dx / 50; stick.dy = m < 8 ? 0 : dy / 50; $('stick').firstChild.style.transform = `translate(${dx}px,${dy}px)`; }
  else if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; ghost.on = e.target === cv; }
});
const up = e => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; $('stick').hidden = true; } if (e.pointerType === 'mouse') mouse.down = false; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('contextmenu', e => { if (e.target === cv || UI.touch) e.preventDefault(); });
function aim() {
  if (!UI.touch) { const w = toWorld(mouse.x, mouse.y); G.in.aim = Math.atan2(w.y - G.P.y, w.x - G.P.x); return; }
  let b = null, bd = Math.max(230, curWeapon() ? weaponStat(curWeapon()).range * 1.1 : 0); for (const e of G.en) { const d = dist(e, G.P); if (d < bd) { bd = d; b = e; } } G.in.aim = b ? Math.atan2(b.y - G.P.y, b.x - G.P.x) : G.P.face;
}
function input() {
  const k = (...a) => a.some(x => keys[x]) ? 1 : 0; G.in.x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + stick.dx; G.in.y = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + stick.dy; aim(); G.in.fire = UI.touch ? atkBtn : mouse.down; const w = toWorld(mouse.x, mouse.y); ghost.x = w.x; ghost.y = w.y;
}

// ───────── 반복
let last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  if (ham) updateHammer(dt); if (G && !$('hud').hidden) { if (!G.paused && !G.over) { input(); for (let k = dt > 0.026 ? 2 : 1, i = 0; i < k; i++) update(dt / k); } render(dt); hud(); } requestAnimationFrame(frame);
}
addEventListener('resize', () => { resize(); if (!G) drawPoster(); }); document.addEventListener('visibilitychange', () => { save(); if (document.hidden && G && !G.paused && !G.over) pauseUI(); });
resize(); home(); document.fonts?.ready.then(() => { if (!G) drawPoster(); }); requestAnimationFrame(frame);
