// 메뉴, 대장간, 조작
const $ = id => document.getElementById(id), KEY = 'forge-defense-v1';
// 저장 규칙: KEY 이름은 바꾸지 않고, 새 기능은 cleanSave()에서 빈칸을 채워 예전 기록을 이어 갑니다.
// 앱을 열 때 마지막 정상 저장을 백업해 두고, 본 저장이 깨지면 백업으로 되돌립니다.
{ const read = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && Array.isArray(o.weapons) ? o : null; } catch { return null; } }, main = read(KEY);
  if (main) try { localStorage.setItem(KEY + '-backup', JSON.stringify(main)); } catch { /* 저장이 막힌 브라우저 */ }
  S = cleanSave(main || read(KEY + '-backup')); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장 공간이 막힌 브라우저 */ } };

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
const img = (k, a, b) => `<img src="${icon(k, a, b)}" alt="">`;
const goldChip = () => `<span class="gold" title="골드">${img('coin')}${S.gold}</span>`;
const oreChips = (arr, all) => arr.map((n, i) => all || n ? `<span title="${TIERS[i].n}">${img('ore', i)}${n}</span>` : '').join('');

// ───────── 첫 화면
const maps = {}; 
function home() {
  G = null; UI.build = UI.sel = null; $('hud').hidden = true; $('home').hidden = false; closeModal(); save();
  $('diffs').innerHTML = DIFFS.map((d, i) => `<button data-i="${i}" aria-pressed="${S.diff === i}">${d.n}<small>${d.d}</small></button>`).join('');
  $('homeOres').innerHTML = goldChip() + oreChips(S.ore, true); $('bMute').textContent = S.mute ? '소리 켜기' : '소리 끄기';
  $('stages').innerHTML = STAGES.map((s, i) => { const k = S.stars[i + '-' + S.diff] || 0, lock = i >= S.open; maps[i] = maps[i] || buildBg(i, 0.24, 0).toDataURL('image/jpeg', 0.8); return `<button data-i="${i}" class="${lock ? 'lock' : ''}" ${lock ? 'disabled' : ''}><img class="map" src="${maps[i]}" alt=""><div><h3>${i + 1}. ${s.n}<span class="star" aria-label="별 ${k}개">${lock ? '' : '★'.repeat(k) + '☆'.repeat(3 - k)}</span></h3><p>${lock ? '앞 스테이지를 깨면 열려요' : s.gd}</p></div></button>`; }).join('');
  drawPoster();
}
$('diffs').onclick = e => { const b = e.target.closest('button'); if (b) { S.diff = +b.dataset.i; home(); } };
$('stages').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) play(+b.dataset.i); };
$('bForge').onclick = () => forgeUI('make'); $('bShop').onclick = () => forgeUI('shop'); $('homeFull').onclick = $('hudFull').onclick = full; $('bHelp').onclick = () => help(); $('bSave').onclick = saveUI; $('bMute').onclick = () => { S.mute = !S.mute; home(); };

// 전체화면. 휴대폰은 가로로 고정합니다.
async function full() {
  const d = document;
  try {
    if (d.fullscreenElement) { await d.exitFullscreen(); return; }
    if (!d.documentElement.requestFullscreen) throw 0;
    await d.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (UI.touch) try { await screen.orientation.lock('landscape'); } catch { /* 가로 고정이 안 되는 기기 */ }
  } catch { modal('<h2>전체화면을 열 수 없어요</h2><p class="note">이 브라우저가 전체화면을 막고 있어요. 다른 앱 안에서 열었다면 크롬에서 주소를 직접 열어 보세요. 아이폰은 사파리의 공유 버튼에서 <b>홈 화면에 추가</b>한 뒤 그 아이콘으로 열면 주소창 없이 나와요. 이때 진행 상황은 \'저장 옮기기\'로 옮겨야 해요.</p><div class="row" style="margin-top:14px"><button class="go" data-x>알겠어요</button></div>', true); }
}
document.addEventListener('fullscreenchange', () => { for (const id of ['homeFull', 'hudFull']) $(id).setAttribute('aria-pressed', !!document.fullscreenElement); resize(); if (!G) drawPoster(); });

function play(i) {
  closeModal(); $('home').hidden = true; $('hud').hidden = false; startStage(i); bg = buildBg(i, Math.min(1.5, Math.max(1, DPR)));
  UI.build = UI.sel = null; UI.mat = bestMat(); resize(); camera(true); hudKey = ''; drawBar(); toast(STAGES[i].n + '   ' + STAGES[i].gd);
  for (const k in keys) keys[k] = false; if (!S.help) { S.help = true; help(); }
}
const bestMat = () => { for (let m = 6; m >= 0; m--) if (S.ore[m] >= 10) return m; return 0; };

// ───────── 창
function modal(html, small) { $('box').className = small ? 's' : ''; $('box').innerHTML = html; $('modal').hidden = false; $('box').scrollTop = 0; if (G) { G.paused = true; G.in.fire = false; } }
function closeModal() { $('modal').hidden = true; $('box').innerHTML = ''; ham = null; if (G && !G.over) G.paused = false; }
const modalOpen = () => !$('modal').hidden;
function help() {
  modal(`<h2>조작법</h2><div class="keys">${(UI.touch ? [['이동', '화면 왼쪽을 누르고 끌기'], ['공격', '오른쪽 큰 버튼 (가까운 적 자동 조준)'], ['채굴', '광맥 옆에 서 있으면 자동'], ['타워', '아래에서 고른 뒤 땅을 누르기'], ['타워 강화', '지은 타워를 누르기'], ['재료 바꾸기', '맨 왼쪽 재료 칸 누르기']] : [['이동', 'WASD 또는 방향키'], ['공격', '마우스로 조준, 왼쪽 버튼 누르고 있기'], ['채굴', '광맥 옆에 서 있으면 자동'], ['필살기 / 구르기', 'Q / 스페이스'], ['무기 교체', 'R'], ['타워', '숫자 1~6, 땅 클릭 (우클릭 취소)'], ['타워 재료 바꾸기', 'Tab'], ['타워 강화', '지은 타워 클릭'], ['대장간', '건물 옆에서 E'], ['웨이브 바로 시작', 'F']]).map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('')}</div>
  <p class="note">좋은 광물일수록 타워와 무기가 강해져요. 돌보다 단단한 광물은 <b>대장간에서 곡괭이를 강화</b>해야 캘 수 있어요. 광물과 골드는 져도 남아요.</p><p class="note" style="margin-top:6px"><b>몬스터를 잡으면 골드가 떨어져요.</b> 가까이 가면 주워져요. 직접 잡으면 1.5배! 골드로 상점에서 <b>설계도</b>를 사면 대장간에서 만들 수 있어요.</p><div class="row" style="margin-top:14px"><button class="go" data-x>시작하기</button></div>`, true);
}
function pauseUI() { modal(`<h2>일시정지</h2><p class="note">나가도 골드, 광물, 무기는 남지만, 지은 타워는 사라져요.</p><div class="row" style="margin-top:14px"><button class="go" data-x>계속하기</button><button data-full>전체화면</button><button data-help>조작법</button><button data-mute>${S.mute ? '소리 켜기' : '소리 끄기'}</button><button data-home>스테이지 선택으로</button></div>`, true); }
function saveUI() {
  const code = btoa(JSON.stringify(S));
  modal(`<div class="hd"><h2>저장 옮기기</h2><button data-x>닫기</button></div><p class="note">진행 상황은 이 브라우저에만 자동 저장돼요. PC와 휴대폰 사이에서 이어 하려면 아래 코드를 복사해서 다른 기기에 붙여 넣으세요.</p><p style="margin:12px 0 4px">이 기기의 코드</p><textarea id="codeOut" readonly>${code}</textarea><div class="row"><button id="codeCopy">복사</button></div><p style="margin:14px 0 4px">불러올 코드</p><textarea id="codeIn"></textarea><div class="row"><button class="go" id="codeLoad">불러오기 (지금 진행을 덮어씀)</button></div><p class="note" id="codeMsg" style="margin-top:8px"></p>`, true);
  $('codeCopy').onclick = async () => { try { await navigator.clipboard.writeText(code); $('codeMsg').textContent = '복사했어요.'; } catch { $('codeOut').select(); $('codeMsg').textContent = '코드를 선택했어요. 길게 누르거나 Ctrl+C로 복사하세요.'; } };
  $('codeLoad').onclick = () => { try { const o = JSON.parse(atob($('codeIn').value.trim())); if (!o || !Array.isArray(o.ore) || !Array.isArray(o.weapons)) throw 0; S = cleanSave(o); home(); } catch { $('codeMsg').textContent = '코드가 올바르지 않아요. 처음부터 끝까지 복사했는지 확인하세요.'; } };
}
hooks = {
  sfx, toast, change: () => { save(); },
  perk(c) { modal(`<h2>능력 하나를 골라요</h2><div class="cards">${c.map((p, i) => `<button data-perk="${i}"><h3>${p.n}</h3>${p.d}</button>`).join('')}</div>`); UI.perks = c; sfx('perk'); },
  end(win) { save(); UI.build = UI.sel = null; $('panel').hidden = true; const g = G; setTimeout(() => { if (G !== g) return; modal(`<div class="end"><h2>${win ? (g.i === 9 ? '공허의 군주를 쓰러뜨렸다!' : g.st.n + ' 클리어!') : '기지가 무너졌다'}</h2>${win ? `<div class="star">${'★'.repeat(g.stars)}${'☆'.repeat(3 - g.stars)}</div>` : '<p class="note">골드와 광물은 그대로 남아요. 새 설계도를 사거나 장비를 강화하고 다시 도전!</p>'}<p>처치 ${g.kills}마리, 최고 콤보 ${g.best}</p><p class="note" style="margin-top:10px">이번에 얻은 보상</p><div class="ores"><span class="gold">${img('coin')}${g.gold}</span>${oreChips(g.got.map((n, i) => n + (g.reward && g.reward[0] === i ? g.reward[1] : 0)))}</div><div class="row">${win && g.i < 9 ? `<button class="go" data-play="${g.i + 1}">다음 스테이지</button>` : ''}<button data-shop>상점</button><button data-forge>대장간</button><button ${win ? '' : 'class="go"'} data-play="${g.i}">다시 하기</button><button data-home>스테이지 선택</button></div></div>`, true); }, 900); },
};
$('box').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('x' in d) { closeModal(); if (!G) home(); else if (G.over) hooks.end(G.win); } else if ('full' in d) full(); else if ('help' in d) help(); else if ('mute' in d) { S.mute = !S.mute; save(); pauseUI(); } else if ('home' in d) home(); else if ('play' in d) play(+d.play); else if ('forge' in d) forgeUI('make'); else if ('shop' in d) forgeUI('shop');
  else if ('perk' in d) { UI.perks[+d.perk].f(G.pk, G); closeModal(); sfx('build'); }
});

// ───────── 대장간
const F = { t: 'dagger', m: 0, a: -1, tab: 'make', msg: '', kind: 'weapon', st: 'sword', ak: 'chest', am: 0 };
function statRows(w) { const s = weaponStat(w), row = (n, v, k, tx) => `<span>${n}</span><i><u style="width:${clamp(k, 0.03, 1) * 100}%"></u></i><b>${tx}</b>`; return `<div class="st">${row('공격력', 0, Math.sqrt(s.atk / 900), s.atk.toFixed(s.atk < 100 ? 1 : 0))}${row('공격 속도', 0, s.rate / 5, s.rate.toFixed(2))}${row('초당 피해', 0, Math.sqrt(s.atk * s.rate / 1100), Math.round(s.atk * s.rate))}</div>`; }
const traits = w => [w.m, w.a].filter(i => i >= 0).map(i => `<b>${TIERS[i].trait}</b> ${TIERS[i].td}`).join('<br>');
function forgeUI(tab) {
  F.tab = tab || F.tab; const tabs = [['shop', '상점'], ['make', '무기'], ['armor', '방어구'], ['bag', '무기 가방'], ['pick', '곡괭이']].map(([k, n]) => `<button data-tab="${k}" aria-pressed="${F.tab === k}">${n}</button>`).join('');
  let h = `<div class="hd"><h2>${F.tab === 'shop' ? '설계도 상점' : '대장간'}</h2><button data-x>닫기</button></div><div class="ores" style="margin-bottom:12px">${goldChip()}${oreChips(S.ore, true)}</div><div class="tabs">${tabs}</div>`;
  if (F.tab === 'shop') h += shopHtml(); else if (F.tab === 'armor') h += armorHtml(); else if (F.tab === 'make') {
    if (F.a === F.m) F.a = -1; const w = { t: F.t, m: F.m, g: 0, e: 0, a: F.a }, W0 = WEAPONS[F.t], ok = canForge(F.t, F.m, F.a), bp = hasBp(F.t + '-' + F.m);
    const why = S.weapons.length >= 12 ? '가방이 가득 찼어요 (12개). 안 쓰는 무기를 분해하세요.' : S.gold < FEE[F.m] ? `골드가 ${FEE[F.m] - S.gold} 더 필요해요.` : S.ore[F.m] < W0.cost ? `${TIERS[F.m].n} ${W0.cost - S.ore[F.m]}개가 더 필요해요.` : F.a >= 0 && S.ore[F.a] < 6 ? `첨가 재료 ${TIERS[F.a].n} ${6 - S.ore[F.a]}개가 더 필요해요.` : '';
    h += `<div class="forge"><div><p>무기 종류</p><div class="pickr">${Object.entries(WEAPONS).map(([k, x]) => `<button data-t="${k}" aria-pressed="${F.t === k}">${img('weapon', k, F.m)}${x.n}</button>`).join('')}</div>
    <p>주재료 ${W0.cost}개 <span class="note">공격력과 속도를 결정</span></p><div class="pickr">${TIERS.map((x, i) => `<button data-m="${i}" class="${hasBp(F.t + '-' + i) ? '' : 'lock'}" aria-pressed="${F.m === i}">${img('ore', i)}${x.n}<small>${hasBp(F.t + '-' + i) ? S.ore[i] + '개' : '설계도 없음'}</small></button>`).join('')}</div>
    <p>첨가 재료 6개 <span class="note">특수 능력을 하나 더 추가 (선택)</span></p><div class="pickr"><button data-a="-1" aria-pressed="${F.a < 0}" style="justify-content:center">없음</button>${TIERS.map((x, i) => i === F.m ? '' : `<button data-a="${i}" aria-pressed="${F.a === i}">${img('ore', i)}${x.trait}<small>${S.ore[i]}개</small></button>`).join('')}</div></div>
    <div class="prev">${img('weapon', F.t, F.m)}<h3>${weaponName(w)}</h3><p class="note" style="text-align:center">${W0.d}</p>${statRows(w)}<p class="note">${traits(w)}</p><p class="note" style="margin-top:6px"><b>필살기: ${W0.skill}</b> ${W0.sd}</p>${bp ? `<button class="go" id="fgo" ${ok ? '' : 'disabled'}>두드리기 (골드 ${FEE[F.m]})</button>` : `<button class="go" data-goshop="${F.t}">상점에서 설계도 보기</button>`}<p class="note" style="margin-top:8px">${bp ? why : '이 무기의 설계도가 필요해요.'}${bp && !why ? '망치질을 잘할수록 등급이 올라요. 전설은 공격력 1.8배!' : ''}</p></div></div>`;
  } else if (F.tab === 'bag') {
    h += `<p class="note" style="margin-bottom:10px">무기 2개를 장착하고 전투 중에 바꿔 쓸 수 있어요. 강화에 실패하면 재료만 사라지고 무기는 그대로예요. ${F.msg}</p><div class="bag">${S.weapons.map((w, i) => { const c = enhCost(w), sl = S.eq.map((e, k) => e === i ? k + 1 : 0).filter(Boolean); return `<article>${img('weapon', w.t, w.m)}<div><h3 style="color:${GRADES[w.g].c}">${GRADES[w.g].n} ${weaponName(w)}</h3><p class="note">공격 ${weaponStat(w).atk.toFixed(1)}, 속도 ${weaponStat(w).rate.toFixed(2)}, ${[w.m, w.a].filter(k => k >= 0).map(k => TIERS[k].trait).join(' · ')}</p></div><div class="row"><button data-eq="0,${i}" ${sl.includes(1) ? 'disabled' : ''}>${sl.includes(1) ? '1번 장착 중' : '1번'}</button><button data-eq="1,${i}" ${sl.includes(2) ? 'disabled' : ''}>${sl.includes(2) ? '2번 장착 중' : '2번'}</button><button data-enh="${i}" ${w.e >= 10 || S.ore[w.m] < c ? 'disabled' : ''}>${w.e >= 10 ? '최대 강화' : `강화 ${Math.round(ENH[w.e] * 100)}% (${TIERS[w.m].n} ${c})`}</button>${sl.length ? '' : `<button data-scrap="${i}">분해</button>`}</div></article>`; }).join('')}</div>`;
  } else {
    const t = S.pick + 1, max = S.pick >= 6;
    h += `<div class="forge"><div class="prev">${img('pick', S.pick)}<h3>${TIERS[S.pick].n} 곡괭이</h3><p class="note" style="text-align:center">${TIERS[Math.min(6, S.pick + 1)].n}까지 캘 수 있음</p></div>${max ? '<div class="prev"><h3>최고 단계!</h3></div>' : `<div class="prev">${img('pick', t)}<h3>${TIERS[t].n} 곡괭이</h3><p class="note" style="text-align:center">${t < 6 ? TIERS[t + 1].n + '까지 캘 수 있고, ' : ''}채굴 힘 증가</p><button class="go" id="pgo" ${S.ore[t] < pickCost() ? 'disabled' : ''}>${TIERS[t].n} ${pickCost()}개로 만들기</button><p class="note" style="margin-top:8px">지금 ${S.ore[t]}개 있어요</p></div>`}</div>`;
  }
  const y = $('box').scrollTop; modal(h); $('box').scrollTop = y;
  $('box').querySelectorAll('[data-tab],[data-t],[data-m],[data-a],[data-eq],[data-enh],[data-scrap],[data-kind],[data-st],[data-buy],[data-goshop],[data-goforge],[data-ak],[data-am]').forEach(b => b.onclick = ev => {
    ev.stopPropagation(); const d = b.dataset; F.msg = '';
    if (d.tab) F.tab = d.tab; if (d.t) F.t = d.t; if (d.m) F.m = +d.m; if (d.a) F.a = +d.a;
    if (d.kind) { F.kind = d.kind; F.st = d.kind === 'armor' ? 'chest' : 'sword'; } if (d.st) F.st = d.st; if (d.ak) F.ak = d.ak; if (d.am) F.am = +d.am;
    if (d.goshop) { F.tab = 'shop'; F.kind = Object.hasOwn(ARMORS, d.goshop) ? 'armor' : 'weapon'; F.st = d.goshop; }
    if (d.goforge) { const b = bpInfo(d.goforge); if (b.kind === 'armor') { F.tab = 'armor'; F.ak = b.k; F.am = b.m; } else { F.tab = 'make'; F.t = b.k; F.m = b.m; } }
    if (d.buy) { if (buyBp(d.buy)) { sfx('perk'); hudKey = ''; } else sfx('dud'); }
    if (d.eq) { const [s, i] = d.eq.split(',').map(Number), o = 1 - s; if (S.eq[o] === i) S.eq[o] = S.eq[s]; S.eq[s] = i; sfx('build'); }
    if (d.enh) { const w = S.weapons[+d.enh], ok = enhance(w); F.msg = `<b style="color:${ok ? '#6df5d2' : '#ff9c8a'}">${ok ? '강화 성공! ' + weaponName(w) : '강화 실패…'}</b>`; sfx(ok ? 'clang' : 'dud'); }
    if (d.scrap) { scrap(+d.scrap); sfx('break'); }
    save(); forgeUI();
  });
  if ($('fgo')) $('fgo').onclick = ev => { ev.stopPropagation(); if (canForge(F.t, F.m, F.a)) { payForge(F.t, F.m, F.a); save(); hammer(); } };
  if ($('ago')) $('ago').onclick = ev => { ev.stopPropagation(); if (canArmor(F.ak, F.am)) { payArmor(F.ak, F.am); save(); hammer({ ar: F.ak, m: F.am }); } };
  if ($('pgo')) $('pgo').onclick = ev => { ev.stopPropagation(); if (upPick()) { sfx('clang'); save(); forgeUI(); } };
}

function shopHtml() {
  const need = (b, t, n) => `<span class="${S.ore[t] < n ? 'no' : ''}">${img('ore', t)}${TIERS[t].n} ${S.ore[t]}/${n}</span>`;
  const card = (id, pic, name, desc, needs) => { const b = bpInfo(id), own = hasBp(id); return `<article class="${own ? 'own' : ''}">${pic}<div><h3>${name}</h3><p>${desc}</p></div><div class="need">${needs}</div>${own ? (b.kind === 'tower' ? '<button disabled>보유 중</button>' : `<button data-goforge="${id}">보유 중, 만들러 가기</button>`) : `<button class="buy" data-buy="${id}" ${S.gold < b.price ? 'disabled' : ''}>${img('coin')}${b.price}${S.gold < b.price ? ` (${b.price - S.gold} 부족)` : ' 구매'}</button>`}</article>`; };
  const kinds = [['weapon', '무기 설계도'], ['armor', '방어구 설계도'], ['tower', '타워 설계도']].map(([k, n]) => `<button data-kind="${k}" aria-pressed="${F.kind === k}">${n}</button>`).join('');
  let sub = '', list;
  if (F.kind === 'tower') list = Object.entries(TOWERS).map(([k, x]) => card(k, img('tower', k, 2), x.n, x.d, `<span>짓는 데 광물 ${x.cost}개부터</span>`));
  else { const set = F.kind === 'weapon' ? WEAPONS : ARMORS; sub = `<div class="subt">${Object.entries(set).map(([k, x]) => `<button data-st="${k}" aria-pressed="${F.st === k}">${img(F.kind, k, 3)}${x.n}</button>`).join('')}</div>`;
    list = TIERS.map((t, m) => { const x = set[F.st], d = F.kind === 'weapon' ? (s => `공격 ${s.atk.toFixed(0)}, 속도 ${s.rate.toFixed(2)}`)(weaponStat({ t: F.st, m, g: 0, e: 0, a: -1 })) + `<br>${t.trait}` : x.f(x.v[m]); return card(F.st + '-' + m, img(F.kind, F.st, m), t.n + ' ' + x.n, d, need(0, m, x.cost) + `<span class="${S.gold < FEE[m] ? 'no' : ''}">${img('coin')}제작비 ${FEE[m]}</span>`); }); }
  return `<p class="note" style="margin-bottom:10px">설계도는 한 번 사면 계속 쓸 수 있어요. 재료는 스테이지에서 곡괭이로 캐세요.</p><div class="tabs">${kinds}</div>${sub}<div class="shop">${list.join('')}</div>`;
}
function armorHtml() {
  const x = ARMORS[F.ak], m = F.am, id = F.ak + '-' + m, bp = hasBp(id), cur = S.armor[F.ak], ok = canArmor(F.ak, m);
  const why = S.gold < FEE[m] ? `골드가 ${FEE[m] - S.gold} 더 필요해요.` : S.ore[m] < x.cost ? `${TIERS[m].n} ${x.cost - S.ore[m]}개가 더 필요해요.` : '망치질을 잘할수록 효과가 커져요.';
  return `<div class="forge"><div><p>부위</p><div class="pickr">${Object.entries(ARMORS).map(([k, y]) => { const a = S.armor[k]; return `<button data-ak="${k}" aria-pressed="${F.ak === k}">${img('armor', k, a ? a.m : 0)}${y.n}<small>${a ? GRADES[a.g].n + ' ' + TIERS[a.m].n : '없음'}</small></button>`; }).join('')}</div>
  <p>재료 ${x.cost}개</p><div class="pickr">${TIERS.map((t, i) => { const h = hasBp(F.ak + '-' + i); return `<button data-am="${i}" class="${h ? '' : 'lock'}" aria-pressed="${m === i}">${img('ore', i)}${t.n}<small>${h ? S.ore[i] + '개' : '설계도 없음'}</small></button>`; }).join('')}</div>
  <p class="note"><b>세트 효과</b> 3부위를 같은 재료로 맞추면 최대 체력 +15%, 골드 +15%. ${armorSet() ? '<b style="color:var(--mint)">지금 적용 중!</b>' : ''}</p></div>
  <div class="prev">${img('armor', F.ak, m)}<h3>${TIERS[m].n} ${x.n}</h3><p style="text-align:center">${x.f(x.v[m])}</p><p class="note" style="text-align:center">지금: ${cur ? `${GRADES[cur.g].n} ${TIERS[cur.m].n}, ${x.f(armorVal(F.ak))}` : '입지 않음'}</p>${bp ? `<button class="go" id="ago" ${ok ? '' : 'disabled'}>두드리기 (골드 ${FEE[m]})</button><p class="note" style="margin-top:8px">${why}</p>` : `<button class="go" data-goshop="${F.ak}">상점에서 설계도 보기</button><p class="note" style="margin-top:8px">이 방어구의 설계도가 필요해요.</p>`}</div></div>`;
}
function armorResult(h) {
  const a = { m: h.m, g: gradeOf(h.score) }, k = h.ar, x = ARMORS[k], g = GRADES[a.g], old = S.armor[k], half = Math.floor(x.cost / 2); ham = null; sfx(a.g >= 3 ? 'win' : 'perk');
  const auto = !old || armorVal(k, a) > armorVal(k); if (!old) wear(k, a); save();
  modal(`<div class="end"><p class="note">완벽 ${h.res.filter(v => v === 2).length}번, 점수 ${h.score}</p><img src="${icon('armor', k, a.m)}" alt="" style="width:130px;height:130px"><h2 style="color:${g.c}">${g.n} ${TIERS[a.m].n} ${x.n}</h2><p>${x.f(armorVal(k, a))}</p>${old ? `<p class="note">지금 입은 것: ${GRADES[old.g].n} ${TIERS[old.m].n}, ${x.f(armorVal(k, old))}</p><div class="row"><button ${auto ? 'class="go"' : ''} id="a0">갈아입기</button><button ${auto ? '' : 'class="go"'} id="a1">녹이기</button></div><p class="note">남는 쪽은 녹여서 재료를 절반 돌려받아요.</p>` : '<div class="row"><button class="go" id="a2">입었어요!</button></div>'}</div>`, true);
  const go = f => e => { e.stopPropagation(); f(); save(); forgeUI('armor'); };
  if (old) { $('a0').onclick = go(() => wear(k, a)); $('a1').onclick = go(() => addOre(a.m, half)); } else $('a2').onclick = go(() => {});
}

// 망치질 미니게임: 5번, 노란 칸 = 완벽
let ham = null;
function hammer(o = { t: F.t, m: F.m, a: F.a }) {
  ham = { n: 0, score: 0, x: 0, dir: 1, sp: 0.75 + o.m * 0.05, z: 0.5, wait: 0.5, fx: 0, swing: 0, sparks: [], res: [], ...o, done: false }; newZone();
  modal(`<h2 id="hTitle">망치질 1 / 5</h2><canvas id="anvil"></canvas><div id="track"><i></i><i></i><u></u></div><p style="text-align:center" id="hMsg">흰 막대가 노란 칸에 올 때 ${UI.touch ? '화면을 누르세요' : '스페이스나 클릭!'}</p>`, true); drawAnvil();
}
function newZone() { ham.z = 0.2 + Math.random() * 0.6; ham.good = 0.13 - ham.m * 0.004; ham.perf = 0.042 - ham.m * 0.0015; ham.sp += 0.1; }
function strike() {
  if (!ham || ham.done || ham.wait > 0) return; const d = Math.abs(ham.x - ham.z), q = d <= ham.perf ? 2 : d <= ham.good ? 1 : 0; ham.score += [4, 13, 20][q]; ham.res.push(q); ham.n++; ham.wait = 0.55; ham.swing = 1; sfx(q ? 'clang' : 'dud');
  for (let k = 0; k < [4, 14, 34][q]; k++) ham.sparks.push({ x: 0, y: 0, vx: rnd(-240, 240), vy: rnd(-320, -60), t: rnd(0.3, 0.8), c: q === 2 ? '#fff6b0' : '#ff9a4a' });
  $('hMsg').innerHTML = ['빗나감', '좋아!', '완벽!'][q]; $('hMsg').style.cssText = 'text-align:center;font-weight:800;font-size:22px;color:' + ['#ff9c8a', '#ffb067', '#ffe14d'][q];
  if (ham.n >= 5) { ham.done = true; const h = ham; setTimeout(() => { if (ham !== h) return; if (h.ar) { armorResult(h); return; } const w = finishForge(h.t, h.m, h.a, h.score); save(); forgeResult(w, h); }, 750); }
}
function forgeResult(w, h) {
  const i = S.weapons.length - 1, g = GRADES[w.g]; ham = null; sfx(w.g >= 3 ? 'win' : 'perk');
  modal(`<div class="end"><p class="note">완벽 ${h.res.filter(x => x === 2).length}번, 점수 ${h.score}</p>${`<img src="${icon('weapon', w.t, w.m)}" alt="" style="width:130px;height:130px">`}<h2 style="color:${g.c}">${g.n} ${weaponName(w)}</h2><p>등급 효과: 공격력 ${g.m}배</p>${statRows(w)}<p class="note">${traits(w)}</p><div class="row"><button class="go" id="r0">1번에 장착</button><button id="r1">2번에 장착</button><button id="r2">가방에 넣기</button></div></div>`, true);
  $('r0').onclick = $('r1').onclick = $('r2').onclick = e => { e.stopPropagation(); if (e.currentTarget.id !== 'r2') S.eq[+e.currentTarget.id[1]] = i; save(); forgeUI('make'); };
}
function drawAnvil() {
  const a = $('anvil'); if (!a) return; const w = a.clientWidth, h = a.clientHeight; if (a.width !== w * 2) { a.width = w * 2; a.height = h * 2; } const c = a.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a1020'); g.addColorStop(1, '#8a2a1c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w / 2, h * 0.62); const s = h / 200; c.scale(s, s); ci(c, 0, -10, 95, 'rgba(255,140,60,.16)');
  po(c, [-88, 0, 96, 0, 70, 24, 34, 30, 40, 74, -44, 74, -34, 30, -58, 24], '#343c49'); rr(c, -88, -4, 184, 10, 3, '#8593a5');
  c.save(); c.translate(-34, -14); c.scale(2, 2); if (ham.ar) { c.translate(17, -6); c.scale(0.62, 0.62); drawArmor(c, ham.ar, ham.m); c.scale(1.6, 1.6); c.translate(-17, 6); } else drawWeapon(c, ham.t, ham.m, ham.t === 'spear' ? 0.75 : 1); c.globalAlpha = 0.25 + 0.55 * (1 - ham.n / 5); rr(c, 2, -5, 34, 10, 4, '#ff7a2c'); c.restore();
  c.save(); c.translate(98, -44); c.rotate(-0.15 + (1 - ham.swing) * 0.75 - 0.2); rr(c, -78, -7, 90, 11, 4, '#8a5330'); rr(c, -100, -27, 30, 50, 5, '#5b6675'); rr(c, -100, -27, 10, 50, 4, '#a9b5c4'); c.restore();
  for (const p of ham.sparks) rr(c, p.x, p.y - 16, 4, 4, 1, p.c); c.restore();
  for (let k = 0; k < 5; k++) ci(c, w / 2 + (k - 2) * 26, 18, 8, ham.res[k] === undefined ? '#00000066' : ['#8b5a5a', '#ff9a4a', '#ffe14d'][ham.res[k]]);
}
function updateHammer(dt) {
  const h = ham; h.swing = Math.max(0, h.swing - dt * 3.5); for (const p of h.sparks) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; } h.sparks = h.sparks.filter(p => p.t > 0);
  if (h.wait > 0) { h.wait -= dt; if (h.wait <= 0 && h.n && !h.done) { newZone(); $('hTitle').textContent = `망치질 ${h.n + 1} / 5`; } } else if (!h.done) { h.x += h.dir * h.sp * dt; if (h.x > 1) { h.x = 1; h.dir = -1; } if (h.x < 0) { h.x = 0; h.dir = 1; } }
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
  const key = [S.ore, S.gold, S.bp.length, UI.mat, UI.build, G.tw.length, G.pk.cost, G.core, G.wave, G.queue.length > 0, Math.ceil(G.next), G.combo, S.eq, P.slot].join('|');
  if (key !== hudKey) {
    hudKey = key; $('coreN').textContent = G.core; $('coreB').style.width = G.core / G.coreMax * 100 + '%'; $('coreB').style.background = G.core > 10 ? '' : G.core > 5 ? '#ffc64a' : '#ff5a5a';
    $('wave').textContent = `웨이브 ${G.wave}/${G.waves}`; const can = !G.queue.length && G.wave < G.waves; $('next').hidden = !can; $('next').textContent = `${G.wave ? '다음' : '시작'} ${Math.ceil(G.next)}초`;
    $('ores').innerHTML = goldChip() + S.ore.map((n, i) => n || G.st.ore[i] ? `<span title="${TIERS[i].n}">${img('ore', i)}${n}</span>` : '').join(''); drawBar(); if (UI.sel) panel();
    $('combo').innerHTML = G.combo > 2 ? `${G.combo} 콤보<small>공격력 +${Math.min(30, G.combo)}%</small>` : '';
    const w = curWeapon(), o = S.weapons[S.eq[1 - P.slot]] || w; $('bSkill').querySelector('img').src = icon('weapon', w.t, w.m); $('bSkill').querySelector('span').textContent = UI.touch ? '필살기' : 'Q 필살기'; $('bSkill').title = WEAPONS[w.t].skill; $('bSwap').querySelector('img').src = icon('weapon', o.t, o.m); $('bSwap').querySelector('span').textContent = UI.touch ? '교체' : 'R 교체'; $('bDash').querySelector('span').textContent = UI.touch ? '구르기' : '구르기 (스페이스)';
  }
  $('bSkill').querySelector('u').style.height = P.skill / (P.skillT || 9) * 100 + '%'; $('bDash').querySelector('u').style.height = P.dash / 1.6 * 100 + '%';
  $('boss').hidden = !boss; if (boss) { $('boss').firstChild.textContent = boss.m.n; $('boss').querySelector('u').style.width = boss.hp / boss.max * 100 + '%'; }
  $('bSwap').hidden = S.eq[0] === S.eq[1];
  if (!G.tip && S.gold >= 60 && S.bp.length <= 2) { G.tip = 1; toast('골드가 모였어요! 대장간에서 설계도를 살 수 있어요'); }
  $('bUse').hidden = !(UI.touch && dist(P, G.forge) < 85 && !UI.build);
}
function panel() {
  const t = UI.sel; if (!t || !G.tw.includes(t)) { UI.sel = null; $('panel').hidden = true; return; } const T = TOWERS[t.k], c = upCost(t);
  const ups = TIERS.map((x, i) => i > t.m && (S.ore[i] > 0 || i === t.m + 1) ? `<button data-up="${i}" ${S.ore[i] < c ? 'disabled' : ''}>${img('ore', i)}${x.n} ${c}개</button>` : '').join('');
  const h = `<h3>${TIERS[t.m].n} ${T.n}</h3><p>${T.d}${T.dmg ? `<br>공격력 ${(T.dmg * TIERS[t.m].tw * G.pk.tdmg * (t.k === 'laser' ? T.rate : 1)).toFixed(0)}${t.k === 'laser' ? '/초' : ''}` : ''}${ups ? '. 더 좋은 재료로 강화:' : '. 최고 단계!'}</p><div class="row">${ups}<button data-sell>해체 (60% 회수)</button><button data-close>닫기</button></div>`;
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
  let b = null, bd = Math.max(230, weaponStat(curWeapon()).range * 1.1); for (const e of G.en) { const d = dist(e, G.P); if (d < bd) { bd = d; b = e; } } G.in.aim = b ? Math.atan2(b.y - G.P.y, b.x - G.P.x) : G.P.face;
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
