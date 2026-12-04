// 鱼塘音效：全部用 WebAudio 现场合成，不加载音频文件
let ctx = null, master = null, noiseBuf = null;
let muted = localStorage.getItem('wanhelp-fish-mute') === '1';

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(f0, f1, dur, { type = 'sine', vol = 0.25, at = 0, attack = 0.005 } = {}) {
  if (!ctx || muted) return; const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.3, f0 = 1200, f1 = 400, q = 0.8, at = 0, type = 'bandpass' } = {}) {
  if (!ctx || muted) return; const t = ctx.currentTime + at;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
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
  get muted() { return muted; },
  setMuted(m) { muted = m; localStorage.setItem('wanhelp-fish-mute', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.55; },
};
