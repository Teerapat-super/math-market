/* Math Market — ดนตรีและเสียงเอฟเฟกต์ สังเคราะห์สดด้วย Web Audio
   แต่งใหม่ทั้งหมด ไม่ใช้ไฟล์เพลง (ไม่มีปัญหาลิขสิทธิ์ โหลดเร็ว)
   บันไดเสียงเพนทาโทนิกแบบเพลงไทย เครื่องดนตรีเลียนเสียงระนาด พิณ ฉิ่ง กลอง */
(function (root) {
  'use strict';
  var KEY = 'mathmarket_sound_v1';
  var cfg = { music: true, sfx: true, musicVol: 0.55, sfxVol: 0.8 };
  try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) for (var k in s) cfg[k] = s[k]; } catch (e) { }
  function saveCfg() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { } }

  var ctx = null, master, musicBus, sfxBus, noiseBuf, comp;
  var theme = null, wantTheme = 'title', step = 0, nextTime = 0, timer = null;

  function init() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = 0.9;
    musicBus = ctx.createGain(); sfxBus = ctx.createGain();
    musicBus.gain.value = cfg.music ? cfg.musicVol * 0.5 : 0;
    sfxBus.gain.value = cfg.sfx ? cfg.sfxVol : 0;
    musicBus.connect(master); sfxBus.connect(master); master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      if (document.hidden) ctx.suspend(); else ctx.resume();
    });
    return true;
  }
  // เบราว์เซอร์มือถือต้องให้ผู้เล่นแตะก่อน จึงเริ่มเสียงได้
  function unlock() {
    if (!init()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!timer) startScheduler();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });

  // ---------- โน้ต ----------
  var A4 = 440;
  function hz(midi) { return A4 * Math.pow(2, (midi - 69) / 12); }
  // เพนทาโทนิก C D E G A (คล้ายทางเพลงไทย) ช่วงเสียง 3 ช่วง
  var SCALE = [];
  [48, 60, 72, 84].forEach(function (o) { [0, 2, 4, 7, 9].forEach(function (x) { SCALE.push(o + x); }); });
  function deg(n) { return SCALE[n]; } // 0 = C3, 5 = C4, 10 = C5, 15 = C6

  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  // ระนาด: เสียงไม้ใส ๆ สั้น มีโอเวอร์โทนสูงช่วงต้น
  function ranat(midi, t, vel, bus) {
    var f = hz(midi), g = ctx.createGain(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    o2.type = 'sine'; o2.frequency.value = f * 3.98;
    env(g, t, 0.004, 0.32 * vel, 0.45);
    env(g2, t, 0.002, 0.12 * vel, 0.06);
    o.connect(g); o2.connect(g2); g.connect(bus); g2.connect(bus);
    o.start(t); o2.start(t); o.stop(t + 0.55); o2.stop(t + 0.1);
  }
  // พิณ/ซึง: เสียงดีด กรองความถี่ลงเร็ว
  function phin(midi, t, vel, bus, len) {
    var f = hz(midi), o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.Q.value = 4;
    lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.25);
    env(g, t, 0.003, 0.16 * vel, len || 0.35);
    o.connect(lp); lp.connect(g); g.connect(bus);
    o.start(t); o.stop(t + (len || 0.35) + 0.05);
  }
  // เบส นุ่ม ๆ
  function bass(midi, t, vel, bus, len) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = hz(midi);
    env(g, t, 0.01, 0.3 * vel, len || 0.3);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + (len || 0.3) + 0.05);
  }
  // ฉิ่ง (open) / ฉับ (closed)
  function ching(t, open, vel, bus) {
    var n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = open ? 6200 : 4800; bp.Q.value = open ? 9 : 2;
    env(g, t, 0.002, (open ? 0.22 : 0.12) * vel, open ? 0.5 : 0.05);
    n.connect(bp); bp.connect(g); g.connect(bus); n.start(t); n.stop(t + (open ? 0.55 : 0.08));
    if (open) { // เสียงโลหะก้องเล็กน้อย
      var o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.value = 3520;
      env(og, t, 0.002, 0.04 * vel, 0.6); o.connect(og); og.connect(bus); o.start(t); o.stop(t + 0.65);
    }
  }
  // กลอง (ตะโพน/กลองแขก แบบง่าย)
  function drum(t, low, vel, bus) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(low ? 140 : 260, t); o.frequency.exponentialRampToValueAtTime(low ? 55 : 150, t + 0.12);
    env(g, t, 0.003, (low ? 0.5 : 0.28) * vel, low ? 0.22 : 0.1);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.3);
  }

  // ---------- เพลงแต่ละช่วง ----------
  // ทำนองเขียนเป็นลำดับขั้นบันไดเสียง 16 ช่อง/ห้อง (-1 = เว้น)
  var _ = -1;
  var THEMES = {
    title: {
      bpm: 104, bars: 4,
      mel: [
        [10, _, 12, _, 13, _, 12, 10, 12, _, _, _, 8, _, 10, _],
        [11, _, 10, _, 8, _, 7, _, 8, _, 10, _, _, _, _, _],
        [10, _, 12, _, 13, _, 15, 13, 12, _, _, _, 10, _, 12, _],
        [13, _, 12, _, 10, _, 8, _, 10, _, _, _, _, _, _, _]],
      bass: [[0, 4], [3, 2], [0, 4], [2, 0]], inst: 'ranat', ching: true, drum: 'light'
    },
    morning: {
      bpm: 92, bars: 4,
      mel: [
        [7, _, _, 8, 10, _, _, _, 8, _, 7, _, 5, _, _, _],
        [7, _, 8, _, 10, _, 12, _, 10, _, _, _, _, _, _, _],
        [12, _, _, 10, 8, _, _, _, 10, _, 8, _, 7, _, _, _],
        [5, _, 7, _, 8, _, 7, _, 5, _, _, _, _, _, _, _]],
      bass: [[0, 3], [2, 4], [3, 2], [0, 0]], inst: 'phin', ching: true, drum: 'none'
    },
    sell: {
      bpm: 128, bars: 4,
      mel: [
        [10, 12, 13, _, 12, 10, 12, _, 13, _, 15, _, 13, 12, 10, _],
        [8, 10, 12, _, 10, 8, 7, _, 8, _, 10, _, _, _, _, _],
        [10, 12, 13, _, 15, 13, 12, _, 13, _, 15, _, 17, 15, 13, _],
        [12, _, 10, _, 8, _, 7, _, 10, _, _, _, 10, _, _, _]],
      bass: [[0, 4], [3, 0], [0, 4], [2, 0]], inst: 'ranat', ching: true, drum: 'full'
    },
    evening: {
      bpm: 76, bars: 4,
      mel: [
        [8, _, _, _, 7, _, 5, _, 7, _, _, _, _, _, _, _],
        [10, _, _, _, 8, _, 7, _, 8, _, _, _, _, _, _, _],
        [7, _, _, _, 8, _, 10, _, 12, _, _, _, 10, _, _, _],
        [8, _, _, _, 7, _, _, _, 5, _, _, _, _, _, _, _]],
      bass: [[0, 0], [3, 3], [2, 2], [0, 0]], inst: 'phin', ching: false, drum: 'none'
    },
    final: {
      bpm: 112, bars: 4,
      mel: [
        [10, _, 13, _, 15, _, 13, _, 15, _, 17, _, 15, _, _, _],
        [13, _, 12, _, 13, _, 15, _, 12, _, 10, _, _, _, _, _],
        [10, _, 13, _, 15, _, 17, _, 18, _, 17, _, 15, _, 13, _],
        [15, _, 13, _, 12, _, 13, _, 15, _, _, _, _, _, _, _]],
      bass: [[0, 4], [3, 2], [0, 3], [4, 0]], inst: 'ranat', ching: true, drum: 'full'
    }
  };

  function scheduleStep(T, t) {
    var bar = Math.floor(step / 16) % T.bars, s = step % 16, bus = musicBus;
    var n = T.mel[bar][s];
    if (n >= 0) {
      if (T.inst === 'ranat') { ranat(deg(n), t, 1, bus); if (s % 4 === 0) ranat(deg(n) - 12, t, 0.45, bus); }
      else phin(deg(n), t, 1, bus, 0.5);
    }
    // ระนาดทุ้มเดินเสียงสั้น ๆ เป็นพื้น
    if (T.inst === 'phin' && s % 4 === 2) ranat(deg(5 + T.bass[bar][s < 8 ? 0 : 1]), t, 0.35, bus);
    if (s === 0 || s === 8) bass(deg(T.bass[bar][s === 0 ? 0 : 1]), t, 1, bus, 60 / T.bpm * 1.6);
    if (T.ching) { if (s === 4 || s === 12) ching(t, true, 0.8, bus); if (s === 0 || s === 8) ching(t, false, 0.8, bus); }
    if (T.drum === 'full') {
      if (s === 0 || s === 10) drum(t, true, 1, bus);
      if (s === 4 || s === 12 || s === 14) drum(t, false, 0.8, bus);
    } else if (T.drum === 'light') {
      if (s === 0) drum(t, true, 0.7, bus);
      if (s === 12) drum(t, false, 0.5, bus);
    }
  }

  function startScheduler() {
    nextTime = ctx.currentTime + 0.1;
    timer = setInterval(function () {
      if (!ctx || ctx.state !== 'running') return;
      if (theme !== wantTheme) { theme = wantTheme; step = 0; nextTime = Math.max(nextTime, ctx.currentTime + 0.05); }
      var T = THEMES[theme];
      if (!T || !cfg.music) { nextTime = ctx.currentTime + 0.1; return; }
      var dur = 60 / T.bpm / 4;
      while (nextTime < ctx.currentTime + 0.12) {
        scheduleStep(T, nextTime);
        nextTime += dur; step++;
      }
    }, 25);
  }

  // ---------- เสียงเอฟเฟกต์ ----------
  function tone(type, f1, f2, t, dur, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    env(g, t, 0.005, vol, dur);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  var lastCoin = 0;
  var SFX = {
    click: function (t) { tone('sine', 900, 600, t, 0.06, 0.18); },
    coin: function (t) { tone('square', 988, null, t, 0.07, 0.07); tone('square', 1319, null, t + 0.06, 0.18, 0.07); },
    cash: function (t) { // ลิ้นชักเก็บเงิน + กระดิ่ง
      var n = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = noiseBuf; hp.type = 'highpass'; hp.frequency.value = 2500; env(g, t, 0.002, 0.15, 0.08);
      n.connect(hp); hp.connect(g); g.connect(sfxBus); n.start(t); n.stop(t + 0.1);
      tone('sine', 2093, null, t + 0.08, 0.7, 0.16); tone('sine', 2637, null, t + 0.08, 0.6, 0.08);
    },
    bell: function (t) { tone('sine', 1568, null, t, 0.9, 0.2); tone('sine', 1568 * 2.76, null, t, 0.4, 0.05); tone('sine', 1975, null, t + 0.18, 0.9, 0.16); },
    correct: function (t) { [72, 76, 79, 84].forEach(function (m, i) { ranat(m, t + i * 0.08, 1.1, sfxBus); }); },
    wrong: function (t) { tone('triangle', 330, 300, t, 0.18, 0.2); tone('triangle', 262, 220, t + 0.18, 0.3, 0.2); },
    step: function (t) { tone('sine', 700, 760, t, 0.04, 0.1); },
    toggle: function (t) { tone('sine', 600, 900, t, 0.08, 0.14); },
    bills: function (t) { [79, 74, 67, 62].forEach(function (m, i) { phin(m, t + i * 0.14, 1, sfxBus, 0.4); }); },
    fanfare: function (t) {
      [[72, 0], [76, 0.12], [79, 0.24], [84, 0.36], [79, 0.6], [84, 0.72]].forEach(function (x) { ranat(x[0], t + x[1], 1.2, sfxBus); ranat(x[0] - 12, t + x[1], 0.5, sfxBus); });
      ching(t + 0.36, true, 1.2, sfxBus); ching(t + 0.72, true, 1.2, sfxBus);
    },
    badge: function (t) { [84, 88, 91, 96].forEach(function (m, i) { tone('sine', hz(m), null, t + i * 0.06, 0.35, 0.09); }); },
    spoil: function (t) { tone('sine', 180, 70, t, 0.35, 0.3); },
    whoosh: function (t) {
      var n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = noiseBuf; bp.type = 'bandpass'; bp.Q.value = 1.5;
      bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(3000, t + 0.25);
      env(g, t, 0.05, 0.12, 0.25); n.connect(bp); bp.connect(g); g.connect(sfxBus); n.start(t); n.stop(t + 0.35);
    }
  };

  function play(name) {
    if (!cfg.sfx || !ctx || ctx.state !== 'running' || !SFX[name]) return;
    if (name === 'coin') { var now = ctx.currentTime; if (now - lastCoin < 0.09) return; lastCoin = now; }
    SFX[name](ctx.currentTime + 0.01);
  }

  function setTheme(name) { wantTheme = name; }
  function applyVolumes() {
    if (!ctx) return;
    var t = ctx.currentTime;
    musicBus.gain.setTargetAtTime(cfg.music ? cfg.musicVol * 0.5 : 0, t, 0.08);
    sfxBus.gain.setTargetAtTime(cfg.sfx ? cfg.sfxVol : 0, t, 0.05);
  }
  function set(key, val) { cfg[key] = val; saveCfg(); applyVolumes(); }

  root.Sound = {
    play: play, setTheme: setTheme, set: set, unlock: unlock,
    get: function () { return { music: cfg.music, sfx: cfg.sfx, musicVol: cfg.musicVol, sfxVol: cfg.sfxVol }; },
    supported: !!(window.AudioContext || window.webkitAudioContext)
  };
})(this);
