/* 纯 Web Audio API 轻量音效合成器（零外部音频文件，默认静音） */
(function (global) {
  'use strict';

  var enabled = false;
  var ctx = null;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, gainVal, startDelay) {
    var c = ensureContext();
    if (!c) return;
    var now = c.currentTime + (startDelay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal || 0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  var api = {
    isEnabled: function () {
      return enabled;
    },
    toggle: function () {
      enabled = !enabled;
      if (enabled) {
        playTone(587.33, 0.1, 'sine', 0.07, 0);
      }
      return enabled;
    },
    playPop: function () {
      playTone(520, 0.06, 'triangle', 0.06, 0);
    },
    playSuccess: function (combo) {
      var boost = Math.min(combo || 0, 8) * 28;
      playTone(587 + boost, 0.11, 'sine', 0.08, 0);
      playTone(880 + boost, 0.16, 'triangle', 0.08, 0.07);
    },
    playFail: function () {
      playTone(230, 0.14, 'sawtooth', 0.05, 0);
      playTone(175, 0.2, 'sawtooth', 0.05, 0.11);
    },
    playDrop: function () {
      playTone(659.25, 0.12, 'triangle', 0.09, 0);
      playTone(880, 0.12, 'triangle', 0.09, 0.08);
      playTone(1046.5, 0.14, 'triangle', 0.09, 0.16);
      playTone(1318.5, 0.26, 'sine', 0.1, 0.24);
    },
    playFinish: function () {
      playTone(523.25, 0.12, 'triangle', 0.08, 0);
      playTone(659.25, 0.12, 'triangle', 0.08, 0.1);
      playTone(783.99, 0.18, 'triangle', 0.09, 0.2);
      playTone(1046.5, 0.28, 'sine', 0.09, 0.32);
    }
  };

  global.MilkTeaAudio = api;
})(window);
