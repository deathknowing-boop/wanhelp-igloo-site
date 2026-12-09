// 鱼塘音效：全部用 WebAudio 现场合成，不加载音频文件
let ctx = null, master = null, noiseBuf = null, sfxBus = null, bgmBus = null, bgmTimer = 0;
let muted = localStorage.getItem('wanhelp-fish-mute') === '1';

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.connect(master); bgmBus = ctx.createGain(); bgmBus.gain.value = BGM_VOL; bgmBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  startBgm();
}
// 第一次点屏幕就开声音（浏览器要求先有用户操作）
if (typeof document !== 'undefined') {
  const first = () => { initAudio(); removeEventListener('pointerdown', first, true); }; addEventListener('pointerdown', first, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
}

// ===== 背景音乐：轻快的池塘小调，现场合成、无限循环 =====
// 100 BPM，C 大调五声，和弦 C–Am–F–G，8 小节一轮，旋律每轮按种子换一点
const BGM_VOL = 0.9, BPM = 100, BEAT = 60 / BPM;
const CHORDS = [[48, 52, 55, 60], [45, 48, 52, 57], [41, 45, 48, 53], [43, 47, 50, 55]];
const PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79];
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
let bgmNext = 0, bgmStep = 0, duckUntil = 0;
const MOTIFS = [[0, -1, 2, -1, 4, 3, 2, -1], [4, -1, 3, 2, 3, -1, 0, -1], [2, 3, 4, -1, 5, 4, 2, -1], [5, -1, 4, -1, 2, 3, 4, -1], [0, 2, -1, 3, -1, 2, 1, -1]];
function note(f, t, dur, { type = 'triangle', vol = 0.1, attack = 0.01, bus = bgmBus, detune = 0, hold = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
  if (hold) g.gain.setValueAtTime(vol, t + dur * hold); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
function hat(t, vol) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; const fl = ctx.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = 7000;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); s.connect(fl).connect(g).connect(bgmBus); s.start(t, Math.random() * 0.5); s.stop(t + 0.07); }
function schedStep(t, i) {
  const s8 = i % 64, barN = Math.floor(s8 / 8), pos = s8 % 8, ch = CHORDS[barN % 4];
  if (pos === 0) { // 每小节：铺底和弦＋低音
    for (const m of ch.slice(1)) note(mf(m), t, BEAT * 4.6, { type: 'sine', vol: 0.03, attack: 0.15, hold: 0.85 }), note(mf(m), t, BEAT * 4.6, { type: 'sine', vol: 0.018, attack: 0.2, detune: 9, hold: 0.85 });
    note(mf(ch[0] - 12), t, BEAT * 1.6, { type: 'sine', vol: 0.16, attack: 0.02 });
  }
  if (pos === 4) note(mf(ch[0] - 12 + 7), t, BEAT * 1.4, { type: 'sine', vol: 0.12, attack: 0.02 });
  if (pos % 2 === 1) hat(t, 0.035); else if (pos === 2 || pos === 6) hat(t, 0.02);
  // 旋律：拨弦音色，第 7、8 小节收住
  const mot = MOTIFS[(barN + (i >> 6)) % MOTIFS.length];
  let k = mot[pos]; if (barN >= 6 && pos > 3) k = -1;
  if (k >= 0) { const shift = barN % 4 === 1 ? 0 : barN % 4 === 2 ? -1 : barN % 4 === 3 ? 1 : 0;
    const m = PENTA[Math.max(0, Math.min(PENTA.length - 1, k + shift + (barN >= 4 ? 1 : 0)))];
    note(mf(m), t, BEAT * 0.9, { type: 'triangle', vol: 0.075, attack: 0.008 }); note(mf(m + 12), t, BEAT * 0.5, { type: 'sine', vol: 0.02, attack: 0.008 }); }
  if (barN === 7 && pos === 6) note(mf(84), t, BEAT * 2, { type: 'sine', vol: 0.03 }); // 小铃铛收尾
}
function startBgm() {
  if (bgmTimer || !ctx) return; bgmNext = ctx.currentTime + 0.1;
  bgmTimer = setInterval(() => { if (!ctx || ctx.state !== 'running') return;
    if (bgmNext < ctx.currentTime - 0.5) bgmNext = ctx.currentTime + 0.05;
    while (bgmNext < ctx.currentTime + 0.35) { if (!musicOff) schedStep(bgmNext, bgmStep); bgmStep++; bgmNext += BEAT / 2; }
    const want = musicOff ? 0 : (ctx.currentTime < duckUntil ? BGM_VOL * 0.3 : BGM_VOL); bgmBus.gain.setTargetAtTime(want, ctx.currentTime, 0.25); }, 90);
}
let musicOff = localStorage.getItem('wanhelp-fish-music') === '0';
function tone(f0, f1, dur, { type = 'sine', vol = 0.25, at = 0, attack = 0.005 } = {}) {
  if (!ctx || muted) return; const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.3, f0 = 1200, f1 = 400, q = 0.8, at = 0, type = 'bandpass' } = {}) {
  if (!ctx || muted) return; const t = ctx.currentTime + at;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
export const sfx = {
  cast() { noise(0.35, { vol: 0.18, f0: 600, f1: 2600, q: 1.2 }); },
  plop() { tone(520, 180, 0.14, { vol: 0.3 }); noise(0.18, { vol: 0.12, f0: 1800, f1: 500, at: 0.02 }); },
  nibble() { tone(820, 640, 0.06, { vol: 0.12 }); },
  bite() { tone(660, 660, 0.09, { type: 'triangle', vol: 0.28 }); tone(990, 990, 0.14, { type: 'triangle', vol: 0.28, at: 0.1 }); noise(0.3, { vol: 0.2, f0: 1400, f1: 300, at: 0.02 }); },
  hook() { tone(300, 900, 0.12, { type: 'square', vol: 0.08 }); },
  splash(v = 1) { noise(0.25 + 0.2 * v, { vol: 0.12 + 0.16 * v, f0: 2200, f1: 350, q: 0.6 }); },
  tick() { tone(1800, 1500, 0.02, { type: 'square', vol: 0.035 }); },
  strain() { tone(140, 120, 0.12, { type: 'sawtooth', vol: 0.05 }); },
  snap() { noise(0.08, { vol: 0.35, f0: 5000, f1: 3000, type: 'highpass' }); tone(700, 90, 0.4, { type: 'triangle', vol: 0.2, at: 0.03 }); },
  lose() { tone(520, 300, 0.25, { type: 'triangle', vol: 0.16 }); tone(390, 200, 0.35, { type: 'triangle', vol: 0.16, at: 0.22 }); },
  win(rar = 1) { const n = [523, 659, 784, 1047, 1319]; for (let i = 0; i < 3 + Math.min(rar, 2); i++) tone(n[i], n[i] * 1.01, 0.22, { type: 'triangle', vol: 0.2, at: i * 0.09 }); },
  whoosh(v = 1) { noise(0.22 + 0.1 * v, { vol: 0.06 + 0.12 * v, f0: 300 + 500 * v, f1: 1400 + 1400 * v, q: 1.6 }); },
  // 抽卡：鼓点蓄力 → 按稀有度出亮音
  charge(n = 6) { for (let i = 0; i < n; i++) tone(180 + i * 40, 160 + i * 40, 0.08, { type: 'triangle', vol: 0.12 + i * 0.02, at: i * 0.11 }); },
  flip() { noise(0.18, { vol: 0.14, f0: 800, f1: 3200, q: 1 }); tone(600, 1200, 0.12, { vol: 0.08 }); },
  reveal(r = 0) { const n = [523, 659, 784, 1047, 1319, 1568, 2093]; const m = 2 + r; for (let i = 0; i < m; i++) tone(n[i], n[i] * 1.005, 0.35 + r * 0.08, { type: r >= 3 ? 'sine' : 'triangle', vol: 0.16, at: i * (r >= 3 ? 0.09 : 0.07) });
    if (r >= 3) { tone(2093, 2100, 1.2, { vol: 0.06, at: 0.5 }); noise(1.2, { vol: 0.05, f0: 6000, f1: 9000, type: 'highpass', at: 0.3 }); } },
  pop() { tone(400, 1200, 0.1, { vol: 0.15 }); },
  // 甩晕：下滑的「啵嘤」＋转圈小星星
  dizzy() { tone(900, 260, 0.5, { type: 'sine', vol: 0.18 }); for (let i = 0; i < 5; i++) tone(1568 + (i % 2) * 400, 1600 + (i % 2) * 400, 0.12, { vol: 0.06, at: 0.25 + i * 0.09 }); },
  // 抽卡时把背景音乐压低几秒
  duck(sec = 3) { if (ctx) duckUntil = Math.max(duckUntil, ctx.currentTime + sec); },
  get music() { return !musicOff; },
  setMusic(on) { musicOff = !on; localStorage.setItem('wanhelp-fish-music', on ? '1' : '0'); },
  // 录制用：把总输出接一路出来
  _tap() { initAudio(); const d = ctx.createMediaStreamDestination(); master.connect(d); return d.stream; },
  get muted() { return muted; },
  setMuted(m) { muted = m; localStorage.setItem('wanhelp-fish-mute', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.55; },
};
