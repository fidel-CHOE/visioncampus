// 효과음과 배경음을 브라우저에서 직접 합성합니다.
const Sound = (() => {
  let ac, sfxG, bgmG, timer, song, step = 0, next = 0;
  const vol = { sfx: .5, bgm: .35 };
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function start() {
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); sfxG = ac.createGain(); bgmG = ac.createGain(); sfxG.connect(ac.destination); bgmG.connect(ac.destination); apply(); }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
    } catch { ac = null; }
  }
  function apply() { if (ac) { sfxG.gain.value = vol.sfx * .5; bgmG.gain.value = vol.bgm * .3; } }
  function tone(out, type, f0, f1, t, d, v) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02);
  }
  const FX = {
    jump: [['square', 260, 520, 0, .12, .25]], swing: [['triangle', 700, 180, 0, .1, .4]], shoot: [['triangle', 900, 400, 0, .09, .4]], hit: [['square', 220, 70, 0, .1, .4]], crit: [['square', 420, 90, 0, .16, .5], ['triangle', 900, 300, 0, .1, .4]],
    die: [['sawtooth', 300, 60, 0, .25, .25]], hurt: [['sawtooth', 160, 80, 0, .2, .4]], coin: [['square', 988, 988, 0, .06, .2], ['square', 1319, 1319, .06, .14, .2]], item: [['triangle', 660, 660, 0, .08, .4], ['triangle', 880, 880, .08, .12, .4]],
    level: [60, 64, 67, 72, 76].map((n, i) => ['square', hz(n), hz(n), i * .09, .22, .3]), quest: [67, 71, 74].map((n, i) => ['triangle', hz(n), hz(n), i * .12, .3, .5]), magic: [['sine', 500, 1200, 0, .2, .5]], boom: [['sawtooth', 140, 30, 0, .4, .6]],
    portal: [['sine', 300, 900, 0, .3, .5]], ui: [['square', 520, 520, 0, .04, .15]], drink: [['sine', 400, 800, 0, .15, .5]], no: [['square', 160, 140, 0, .12, .25]],
  };
  const play = n => { if (!ac || !vol.sfx) return; for (const [ty, a, b, at, d, v] of FX[n] || []) tone(sfxG, ty, a, b, ac.currentTime + at, d, v); };
  // 멜로디(8분음표 단위, 0은 쉼표)와 마디별 베이스
  const SONGS = {
    town: { bpm: 104, mel: [67, 0, 71, 74, 72, 0, 71, 69, 67, 0, 64, 67, 69, 0, 0, 0, 72, 0, 71, 69, 71, 0, 67, 64, 66, 0, 69, 72, 71, 0, 0, 0], bass: [43, 48, 45, 50, 48, 43, 50, 43], type: 'triangle' },
    forest: { bpm: 122, mel: [69, 0, 72, 76, 0, 74, 72, 0, 71, 0, 67, 71, 74, 0, 0, 0, 72, 0, 69, 72, 0, 77, 76, 0, 74, 72, 71, 68, 69, 0, 0, 0], bass: [45, 45, 43, 43, 41, 41, 40, 45], type: 'triangle' },
    tomb: { bpm: 84, mel: [62, 0, 0, 65, 0, 0, 68, 0, 67, 0, 0, 65, 0, 0, 0, 0, 61, 0, 0, 65, 0, 0, 70, 0, 69, 0, 0, 0, 0, 0, 0, 0], bass: [38, 38, 36, 36, 37, 37, 33, 33], type: 'sine' },
    snow: { bpm: 92, mel: [76, 0, 74, 0, 71, 0, 67, 0, 69, 0, 71, 0, 74, 0, 0, 0, 72, 0, 71, 0, 67, 0, 64, 0, 66, 0, 67, 0, 71, 0, 0, 0], bass: [40, 40, 45, 43, 48, 48, 47, 40], type: 'sine' },
    sea: { bpm: 96, mel: [69, 0, 0, 72, 0, 76, 0, 74, 72, 0, 69, 0, 0, 0, 0, 0, 67, 0, 0, 71, 0, 74, 0, 72, 71, 0, 67, 0, 0, 0, 0, 0], bass: [45, 45, 41, 41, 43, 43, 40, 40], type: 'triangle' },
    star: { bpm: 108, mel: [76, 0, 83, 0, 81, 0, 78, 0, 76, 0, 74, 0, 78, 0, 0, 0, 74, 0, 81, 0, 78, 0, 74, 0, 73, 0, 71, 0, 76, 0, 0, 0], bass: [40, 47, 43, 45, 47, 42, 45, 40], type: 'sine' },
    keep: { bpm: 150, mel: [62, 62, 0, 65, 62, 0, 68, 67, 62, 62, 0, 65, 70, 69, 65, 0, 62, 62, 0, 65, 62, 0, 74, 73, 70, 69, 65, 64, 62, 0, 61, 0], bass: [38, 38, 34, 34, 38, 38, 33, 33], type: 'square' },
  };
  function bgm(n) {
    song = SONGS[{ swamp: 'tomb', void: 'keep' }[n] || n]; step = 0; if (!ac) return; next = ac.currentTime + .1;
    if (!timer) timer = setInterval(() => {
      if (!song || document.hidden || !vol.bgm) { next = ac.currentTime + .1; return; }
      while (next < ac.currentTime + .3) {
        const d = 30 / song.bpm, n = song.mel[step % 32], b = song.bass[(step >> 2) % 8];
        if (n) tone(bgmG, song.type, hz(n), hz(n), next, d * 1.8, song.type === 'square' ? .2 : .5);
        if (step % 2 === 0) tone(bgmG, 'triangle', hz(b + (step % 4 ? 7 : 0)), hz(b + (step % 4 ? 7 : 0)), next, d * 1.6, .45);
        step++; next += d;
      }
    }, 80);
  }
  return { start, play, bgm, vol, apply };
})();
