// 서버 저장. 브라우저 저장이 기본이고, 닉네임을 만들면 서버에도 같은 기록을 올립니다.
// 아래 키는 누구나 봐도 되는 공개 키입니다. 기록은 서버 함수(forge_*)로 닉네임과 비밀 코드가 맞을 때만 읽고 쓸 수 있습니다.
const CLOUD = { url: 'https://upxhrctukvnqpcpkomhm.supabase.co/rest/v1/rpc/', key: 'sb_publishable_UQr5LvYLsHERRMI0zBIY_A_p1ksjycN' };
const CKEY = KEY + '-cloud';
let C = null, cBusy = false, cConf = null, cState = '', cTimer = 0; // C = { nick, code, rev, last(서버와 같은 내용), sent(응답을 못 받은 내용들) }
try { const o = JSON.parse(localStorage.getItem(CKEY)); if (o && typeof o.nick === 'string' && typeof o.code === 'string') C = o; } catch { /* 연결 안 됨 */ }

// 기기 설정(소리, 난이도 선택, 도움말)은 빼고 기록만 비교
const canon = o => { const s = cleanSave(o); s.mute = s.help = false; s.diff = 1; return JSON.stringify(s); };
if (C) try { C.last = canon(JSON.parse(C.last)); if (C.sent) C.sent = C.sent.map(x => canon(JSON.parse(x))); } catch { /* 처음부터 비교 */ } // 게임 규칙이 바뀌어도 같은 기준으로 비교
const cKeep = () => { try { if (C) localStorage.setItem(CKEY, JSON.stringify(C)); else localStorage.removeItem(CKEY); } catch { /* 저장이 막힌 브라우저 */ } };
const cDirty = () => !!C && canon(S) !== C.last;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

async function rpc(fn, body, bye) {
  const ab = new AbortController(), t = setTimeout(() => ab.abort(), 12000);
  try {
    const r = await fetch(CLOUD.url + fn, { method: 'POST', headers: { apikey: CLOUD.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: !!bye, signal: ab.signal });
    if (!r.ok) throw 0; return await r.json();
  } catch { return { error: 'net' }; } finally { clearTimeout(t); }
}
function cShow(s) {
  cState = s; const e = $('cloud'), t = !C ? '이 브라우저에만 저장 중이에요. 닉네임을 만들면 다른 기기에서도 이어 할 수 있어요.'
    : `${C.nick}: ` + ({ ok: '서버에 저장됐어요', busy: '서버에 저장하는 중', net: '서버 연결이 안 돼 이 기기에 저장 중이에요. 연결되면 자동으로 올려요.', login: '비밀 코드가 맞지 않아요. 이어 하기에서 다시 연결하세요.', old: '게임이 새로 바뀌었어요. 새로고침해 주세요.', conflict: '다른 기기의 기록이 있어요', data: '이 기록은 서버에 올릴 수 없어요' }[s] || '연결됨');
  e.textContent = t; e.className = ['net', 'login', 'old', 'data'].includes(s) ? 'warn' : ''; if ($('cMsg')) $('cMsg').textContent = t;
}
function adopt(r) { // 서버 기록을 이 기기에 적용. 원래 기록은 따로 남겨 둠
  try { localStorage.setItem(KEY + '-before-cloud', JSON.stringify(S)); } catch { /* 저장이 막힌 브라우저 */ }
  const { mute, help, diff } = S; S = cleanSave(r.data); Object.assign(S, { mute, help, diff });
  C.rev = r.rev; C.last = canon(S); delete C.sent; cConf = null; cKeep(); cShow('ok'); home();
}
async function push(bye) {
  if (!C || cBusy || cConf || cState === 'old' || cState === 'login' || !cDirty()) return; cBusy = true; cShow('busy');
  const me = C, sent = canon(S); C.sent = [...(C.sent || []), sent].slice(-6); cKeep(); // 응답을 못 받은 저장을 기억해 둠
  const r = await rpc('forge_save', { p_nick: me.nick, p_code: me.code, p_data: JSON.parse(sent), p_rev: me.rev }, bye); cBusy = false; if (C !== me) return;
  if (!r.error) { C.rev = r.rev; C.last = sent; delete C.sent; cKeep(); cShow('ok'); if (cDirty()) cloudTouch(); return; }
  if (r.error === 'conflict') { if (settle(r)) cloudTouch(); return; }
  cShow(r.error); if (r.error === 'net') cloudTouch(30000);
}
function settle(r) { // 서버 번호가 다를 때. 물어볼 필요 없이 정리되면 true
  const sv = canon(r.data);
  if (C.sent?.includes(sv) || sv === canon(S) || sv === C.last) { C.rev = r.rev; C.last = sv; delete C.sent; cKeep(); cShow('ok'); return true; } // 응답만 끊긴 내 저장이거나 같은 내용
  if (!cDirty()) { if (!G && !modalOpen()) { adopt(r); return true; } cShow('conflict'); cConf = r; return false; }
  cConf = r; cShow('conflict'); if (!G) askConf(); return false;
}
async function pull() { // 다른 기기에서 진행했는지 확인
  if (!C || cBusy || cConf) return; const me = C; cBusy = true; const r = await rpc('forge_load', { p_nick: me.nick, p_code: me.code }); cBusy = false; if (C !== me) return;
  if (r.error) { cShow(r.error); if (r.error === 'net') cloudTouch(30000); return; }
  if (r.rev !== C.rev) { if (settle(r) && cDirty()) push(); } else if (cDirty()) push(); else cShow('ok');
}
function cloudTouch(ms = 6000) { if (!C || cTimer) return; cTimer = setTimeout(() => { cTimer = 0; push(); }, ms); } // save()가 부름. 6초에 한 번만 올림
function cloudHome() { // 첫 화면에 돌아올 때
  cShow(cState); if (!cConf) { push(); return; }
  if (cDirty()) askConf(); else { const r = cConf; cConf = null; adopt(r); }
}
const sum = (o, when) => { const s = cleanSave(o); return `<p>열린 스테이지 ${s.open}개, 별 ${Object.values(s.stars).reduce((a, b) => a + [1, 2, 4].filter(x => b & x).length, 0)}개</p><p>골드 ${s.gold}, 타워 강화 ${Object.values(s.tup).reduce((a, b) => a + b, 0)}단계, 숙련도 ${Object.values(s.mast).reduce((a, b) => a + b, 0)}</p>${when ? `<p class="note">${new Date(when).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })} 저장</p>` : ''}`; };
function askConf() {
  const r = cConf; if (!r) return;
  modal(`<h2>어느 기록으로 이어 할까요?</h2><p class="note">이 기기와 서버의 기록이 서로 달라요. 고르지 않은 기록은 덮어써져요.</p><div class="cmp"><div><h3>이 기기</h3>${sum(S)}<button id="cMine">이 기기 기록으로</button></div><div><h3>서버</h3>${sum(r.data, r.at)}<button class="go" id="cSrv">서버 기록으로</button></div></div>`, true);
  $('cSrv').onclick = e => { e.stopPropagation(); adopt(r); };
  $('cMine').onclick = e => { e.stopPropagation(); C.rev = r.rev; C.last = canon(r.data); cConf = null; cKeep(); home(); };
}
function saveUI() {
  const code = btoa(JSON.stringify(S));
  const old = `<details><summary>서버 없이 코드로 옮기기</summary><p style="margin:12px 0 4px">이 기기의 코드</p><textarea id="codeOut" readonly>${code}</textarea><div class="row"><button id="codeCopy">복사</button></div><p style="margin:14px 0 4px">불러올 코드</p><textarea id="codeIn"></textarea><div class="row"><button id="codeLoad">불러오기 (지금 진행을 덮어씀)</button></div><p class="note" id="codeMsg" style="margin-top:8px"></p></details>`;
  modal(`<div class="hd"><h2>이어 하기</h2><button data-x>닫기</button></div>` + (C
    ? `<p class="note">다른 기기에서 이 닉네임과 비밀 코드를 넣으면 이어 할 수 있어요.</p><dl class="idc"><dt>닉네임</dt><dd>${esc(C.nick)}</dd><dt>비밀 코드</dt><dd>${esc(C.code)}</dd></dl><p class="note"><b>비밀 코드를 꼭 적어 두세요.</b> 잃어버리면 다시 알려 줄 수 없어요. 친구에게도 알려 주지 마세요.</p><div class="row" style="margin:12px 0"><button class="go" id="cCopy">닉네임과 코드 복사</button><button id="cNow">지금 저장</button><button id="cOut">이 기기에서 연결 끊기</button></div><p class="note" id="cMsg"></p>`
    : `<p class="note">닉네임을 만들면 PC와 휴대폰에서 같은 기록으로 이어 할 수 있어요.</p>
    <form id="cNew"><h3>처음이에요</h3><label for="cN1">닉네임 (2~12자, 진짜 이름은 쓰지 마세요)</label><input id="cN1" maxlength="12" autocomplete="off" required><button class="go">닉네임 만들기</button></form>
    <form id="cLog"><h3>이미 닉네임이 있어요</h3><label for="cN2">닉네임</label><input id="cN2" maxlength="12" autocomplete="off" required><label for="cC2">비밀 코드</label><input id="cC2" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX" required><button>기록 불러오기</button></form><p class="note" id="cMsg" role="status"></p>`) + old, true);
  const msg = t => { if ($('cMsg')) $('cMsg').textContent = t; }, NET = '서버에 연결하지 못했어요. 인터넷을 확인하고 잠시 뒤 다시 해 보세요.';
  if (C) {
    cShow(cState);
    $('cCopy').onclick = async () => { try { await navigator.clipboard.writeText(`대장간 디펜스 닉네임: ${C.nick}, 비밀 코드: ${C.code}`); msg('복사했어요.'); } catch { msg('복사가 안 돼요. 화면의 코드를 적어 두세요.'); } };
    $('cNow').onclick = () => { if (cState === 'login') cState = ''; if (cDirty()) push(); else pull(); };
    let sure = false; $('cOut').onclick = () => { if (!sure) { sure = true; $('cOut').textContent = '정말 끊기'; msg('끊어도 이 기기와 서버의 기록은 남아요. 다시 연결하려면 비밀 코드가 필요하니 먼저 적어 두세요.'); return; } C = cConf = null; clearTimeout(cTimer); cTimer = 0; cState = ''; cKeep(); cShow(''); saveUI(); };
  } else {
    const run = (f, go) => { $(f).onsubmit = async e => { e.preventDefault(); if (cBusy) return; cBusy = true; msg('연결하는 중이에요.'); await go(); cBusy = false; }; };
    run('cNew', async () => {
      const sent = canon(S), r = await rpc('forge_join', { p_nick: $('cN1').value, p_data: JSON.parse(sent) });
      if (r.error) return msg({ nick: '닉네임은 한글, 영어, 숫자로 2~12자예요. 띄어쓰기는 안 돼요.', taken: '이미 있는 닉네임이에요. 다른 이름을 골라 주세요.', busy: '지금 새로 만드는 사람이 많아요. 한 시간 뒤에 다시 해 보세요.' }[r.error] || NET);
      C = { nick: r.nick, code: r.code, rev: r.rev, last: sent }; cKeep(); cShow('ok'); if (!$('modal').hidden) saveUI();
    });
    run('cLog', async () => {
      const code = $('cC2').value.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^(.{4})/, '$1-'), r = await rpc('forge_load', { p_nick: $('cN2').value, p_code: code });
      if (r.error) return msg(r.error === 'login' ? '닉네임이나 비밀 코드가 맞지 않아요.' : NET);
      C = { nick: r.nick, code, rev: r.rev, last: canon(r.data) }; cKeep();
      const mine = canon(S); if (mine === canon(newSave()) || mine === C.last) adopt(r); else { cConf = r; askConf(); }
    });
  }
  $('codeCopy').onclick = async () => { try { await navigator.clipboard.writeText(code); $('codeMsg').textContent = '복사했어요.'; } catch { $('codeOut').select(); $('codeMsg').textContent = '코드를 선택했어요. 길게 누르거나 Ctrl+C로 복사하세요.'; } };
  $('codeLoad').onclick = () => { try { const o = JSON.parse(atob($('codeIn').value.trim())); if (!o || !Array.isArray(o.ore) || !Array.isArray(o.weapons)) throw 0; S = cleanSave(o); home(); } catch { $('codeMsg').textContent = '코드가 올바르지 않아요. 처음부터 끝까지 복사했는지 확인하세요.'; } };
}
document.addEventListener('visibilitychange', () => { if (document.hidden) push(true); else pull(); });
addEventListener('online', () => pull());
cShow(''); pull();
