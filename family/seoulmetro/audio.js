// 소리: 모든 효과음은 WebAudio로 합성한다
(() => {
let A = null, out, N = {}, muted = false, voice = true, q = [], speaking = false;
const now = () => A.currentTime;
function init() {
  if (A) { A.resume(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; A = new X(); out = A.createGain(); out.gain.value = muted ? 0 : .8; const lim = A.createDynamicsCompressor(); out.connect(lim); lim.connect(A.destination);
  const buf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = buf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + .02 * w) / 1.02; d[i] = l * 2.6 + w * .12; } N.buf = buf;
  const ns = (type, f, Q) => { const s = A.createBufferSource(); s.buffer = buf; s.loop = true; const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; const g = A.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(0, Math.random()); return { b, g }; };
  N.roll = ns('lowpass', 200, .4); N.wind = ns('bandpass', 700, .5); N.sq = ns('bandpass', 2600, 14); N.hvac = ns('lowpass', 420, .3); N.hiss = ns('highpass', 2600, .5);
  const mg = N.mg = A.createGain(); mg.gain.value = 0; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; mg.connect(lp); lp.connect(out); N.os = [1, 1.012, 2].map((k, i) => { const o = A.createOscillator(), g = A.createGain(); o.type = i === 2 ? 'triangle' : 'sawtooth'; g.gain.value = [.5, .3, .35][i]; o.connect(g); g.connect(mg); o.start(); return [o, k]; });
}
const set = (p, v, t = .08) => p.setTargetAtTime(v, now(), t);
// 인버터(VVVF): 낮은 속도는 비동기 반송파, 이후 동기 펄스 수가 단계적으로 줄어 음이 오르내린다
function motor(v, a, tun, inside, curve) {
  if (!A) return; const k = Math.abs(v) * 3.6, f0 = k * 1.55; let f; if (k < 5) f = 420; else if (k < 11) f = 420 + (k - 5) * 45; else if (k < 24) f = 690 + (k - 11) * 9; else if (k < 34) f = f0 * 15; else if (k < 46) f = f0 * 9; else if (k < 58) f = f0 * 5; else f = f0 * 3;
  for (const [o, m] of N.os) set(o.frequency, Math.max(40, f * m), .03); const p = Math.min(1, Math.abs(a) / .8); set(N.mg.gain, k > .4 ? .05 * p * (k < 60 ? 1 : .6) * (inside ? 1 : .7) : 0, .06);
  set(N.roll.g.gain, Math.min(1, k / 70) * (tun ? .75 : .42)); set(N.roll.b.frequency, 130 + k * (tun ? 9 : 6)); set(N.wind.g.gain, Math.pow(k / 80, 2) * (tun ? .28 : .13)); set(N.wind.b.frequency, 420 + k * 8); set(N.sq.g.gain, k > 15 ? Math.max(0, curve - .0032) * 26 * Math.min(1, k / 45) : 0); set(N.hvac.g.gain, inside ? .10 : .03);
}
function tone(f, t, d, g = .12, type = 'sine') { const o = A.createOscillator(), e = A.createGain(); o.type = type; o.frequency.value = f; e.gain.setValueAtTime(0, now() + t); e.gain.linearRampToValueAtTime(g, now() + t + .015); e.gain.exponentialRampToValueAtTime(.0005, now() + t + d); o.connect(e); e.connect(out); o.start(now() + t); o.stop(now() + t + d + .05); }
const chime = (n, dt = .2, d = .7) => A && n.forEach((f, i) => { tone(f, i * dt, d, .11); tone(f * 2, i * dt, d * .6, .035); });
const hiss = (d = .5, g = .16) => { if (!A) return; N.hiss.g.gain.cancelScheduledValues(now()); N.hiss.g.gain.setValueAtTime(g, now()); N.hiss.g.gain.exponentialRampToValueAtTime(.0004, now() + d); };
function say(ko, onText) { q.push([ko, onText]); if (!speaking) next(); }
function next() {
  const e = q.shift(); if (!e) { speaking = false; return; } speaking = true; e[1]?.(e[0]); let done = 0; const fin = () => { if (!done) { done = 1; setTimeout(next, 250); } };
  const sy = window.speechSynthesis; if (muted || !voice || !A || !sy) { setTimeout(fin, 1200 + e[0].length * 95); return; }
  try { const u = new SpeechSynthesisUtterance(e[0]); u.lang = 'ko-KR'; u.rate = 1.02; u.pitch = 1.08; const vs = sy.getVoices().filter(x => x.lang.startsWith('ko')); if (vs[0]) u.voice = vs[0]; u.onend = u.onerror = fin; sy.speak(u); setTimeout(fin, 3000 + e[0].length * 210); } catch { setTimeout(fin, 3000); }
}
window.SND = {
  init, motor, hiss, say, chime,
  arrive: () => chime([659, 784, 988, 1319], .17), depart: () => chime([1047, 880, 784], .2), ding: () => chime([1175, 932], .32, .9), good: () => chime([784, 1047, 1319], .1, .5), warn: () => A && [0, .16, .32].forEach(t => tone(1480, t, .1, .1, 'square')),
  horn: () => { if (A) for (const f of [311, 370, 466]) { tone(f, 0, 1.3, .10, 'sawtooth'); } }, click: () => A && tone(1900, 0, .03, .05, 'square'),
  quiet() { q.length = 0; window.speechSynthesis?.cancel(); if (A) for (const k of ['roll', 'wind', 'sq', 'hvac']) set(N[k].g.gain, 0); if (A) set(N.mg.gain, 0); },
  get muted() { return muted; }, mute(v) { muted = v; if (A) set(out.gain, v ? 0 : .8, .02); if (v) window.speechSynthesis?.cancel(); }, voice(v) { voice = v; if (!v) window.speechSynthesis?.cancel(); }
};
})();
