/* 极简合成音效（Web Audio，不用外部音频文件；默认静音） */
(function () {
  'use strict';
  var ctx = null, on = false;
  try { on = localStorage.getItem('capy-sound') === '1'; } catch (e) { }
  function ac() {
    if (!ctx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slide) {
    if (!on) return;
    var c = ac(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  window.SFX = {
    isOn: function () { return on; },
    toggle: function () { on = !on; try { localStorage.setItem('capy-sound', on ? '1' : '0'); } catch (e) { } if (on) { ac(); tone(660, 0.12, 'sine', 0.12, 1.5); } return on; },
    drop: function () { tone(300, 0.08, 'sine', 0.08, 0.7); },
    merge: function (t, combo) { tone(380 + t * 55 + combo * 30, 0.16, 'triangle', 0.14, 1.6); },
    egg: function () { tone(880, 0.25, 'sine', 0.12, 2); setTimeout(function () { tone(1320, 0.2, 'sine', 0.1, 1.5); }, 90); },
    king: function () { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { tone(f, 0.3, 'triangle', 0.14); }, i * 110); }); },
    over: function () { tone(400, 0.5, 'sine', 0.12, 0.5); }
  };
})();
