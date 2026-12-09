/* Math Market — หน้าจอเกม */
(function () {
  'use strict';
  var M = window.MM, CFG = window.MM_CONFIG || {};
  var SAVE_KEY = 'mathmarket_save_v1';
  var app = document.getElementById('app');
  var G = null;          // state ของเกม
  var UI = { draft: null, setup: { step: 1, avatar: 'boy', bizId: null, locId: null, loan: 0, name: '', cls: '', no: '' } };

  // ---------- ตัวช่วย ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n, d) { return Number(n).toLocaleString('th-TH', { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 2 : d }); }
  function baht(n) { return money(n) + ' บาท'; }
  function save() { try { if (G) localStorage.setItem(SAVE_KEY, JSON.stringify({ G: G, ui: UI.persist || null })); } catch (e) { } }
  function load() { try { var s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
  function stars(rep) { var n = Math.round(rep / 20); var s = ''; for (var i = 0; i < 5; i++) s += i < n ? '★' : '☆'; return s; }
  function biz() { return M.BUSINESSES[G.bizId]; }
  function loc() { return M.LOCATIONS[G.locId]; }
  function render(html) { app.innerHTML = html; window.scrollTo(0, 0); }
  var SND = window.Sound || { play: function () { }, setTheme: function () { }, set: function () { }, get: function () { return {}; }, supported: false };
  function sfx(n) { SND.play(n); }
  function soundCtl() {
    var el = document.getElementById('sound-ctl');
    if (!SND.supported) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'sound-ctl'; document.body.appendChild(el); }
    var c = SND.get();
    el.innerHTML = '<button data-act="snd-music" class="' + (c.music ? 'on' : '') + '" aria-label="เปิด/ปิดเพลง" title="เพลง">' + (c.music ? '🎵' : '<s>🎵</s>') + '</button>' +
      '<button data-act="snd-sfx" class="' + (c.sfx ? 'on' : '') + '" aria-label="เปิด/ปิดเสียงเอฟเฟกต์" title="เสียงเอฟเฟกต์">' + (c.sfx ? '🔊' : '🔇') + '</button>';
  }
  function soundSettings() {
    var c = SND.get();
    modal('🎵 ตั้งค่าเสียง',
      '<label class="slider">ความดังเพลง <b id="mv">' + Math.round(c.musicVol * 100) + '%</b><input type="range" id="f-mv" min="0" max="1" step="0.05" value="' + c.musicVol + '"></label>' +
      '<label class="slider">ความดังเสียงเอฟเฟกต์ <b id="sv">' + Math.round(c.sfxVol * 100) + '%</b><input type="range" id="f-sv" min="0" max="1" step="0.05" value="' + c.sfxVol + '"></label>' +
      '<p class="muted">เพลงแต่งใหม่ด้วยโค้ด ใช้บันไดเสียงแบบเพลงไทย เสียงระนาด พิณ ฉิ่ง กลอง · เพลงจะเริ่มหลังแตะหน้าจอครั้งแรก</p>');
    var mv = document.getElementById('f-mv'), sv = document.getElementById('f-sv');
    mv.addEventListener('input', function () { SND.set('musicVol', +mv.value); SND.set('music', +mv.value > 0); document.getElementById('mv').textContent = Math.round(mv.value * 100) + '%'; soundCtl(); });
    sv.addEventListener('input', function () { SND.set('sfxVol', +sv.value); SND.set('sfx', +sv.value > 0); document.getElementById('sv').textContent = Math.round(sv.value * 100) + '%'; soundCtl(); });
    sv.addEventListener('change', function () { sfx('coin'); });
  }
  function mentor(text, expr) {
    return '<div class="mentor">' + charSVG({ kind: 'grandma', expr: expr || 'smile', size: 74, full: false }) +
      '<div class="bubble"><b>ยายบุญมา</b><br>' + text + '</div></div>';
  }

  // ---------- หน้าแรก ----------
  function titleScreen() {
    SND.setTheme('title'); soundCtl();
    var saved = load();
    var cont = saved && saved.G && !saved.G.finished;
    render(
      '<div class="screen title">' +
      '<div class="logo"><div class="logo-top">Math Market</div><div class="logo-th">ตลาดคณิตคิดกำไร</div></div>' +
      '<div class="hero">' + charSVG({ kind: 'girl', expr: 'happy', size: 120 }) + charSVG({ kind: 'grandma', expr: 'smile', size: 120 }) + charSVG({ kind: 'boy', expr: 'wow', size: 120 }) + '</div>' +
      '<p class="lead">เปิดร้านของตัวเอง 30 วัน ฝึกคิดกำไร ขาดทุน ภาษี และค่าใช้จ่ายแฝง เหมือนเถ้าแก่ตัวจริง!</p>' +
      (cont ? '<button class="btn primary big" data-act="continue">▶ เล่นต่อ (วันที่ ' + saved.G.day + ')</button>' : '') +
      '<button class="btn ' + (cont ? '' : 'primary') + ' big" data-act="newgame">🏪 เริ่มเกมใหม่</button>' +
      '<div class="row2"><button class="btn" data-act="howto">📖 วิธีเล่น</button><button class="btn" data-act="library">💡 คลังความรู้</button></div>' +
      '<button class="btn link" data-act="sound">🎵 ตั้งค่าเสียง</button>' +
      '<div class="foot">' + esc(CFG.SCHOOL_NAME || '') + ' · คณิตศาสตร์ ม.1</div>' +
      '</div>');
  }

  // ---------- ตั้งค่าร้าน ----------
  function setupScreen() {
    SND.setTheme('title');
    var S = UI.setup, html = '<div class="screen setup"><div class="steps">';
    for (var i = 1; i <= 4; i++) html += '<span class="' + (i === S.step ? 'on' : i < S.step ? 'done' : '') + '">' + i + '</span>';
    html += '</div>';
    if (S.step === 1) {
      html += '<h2>ผู้ประกอบการคือใคร?</h2>' +
        '<label>ชื่อ–นามสกุล<input id="f-name" maxlength="60" value="' + esc(S.name) + '" placeholder="เช่น ด.ช.ใจดี รักเรียน"></label>' +
        '<div class="row2"><label>ชั้น<input id="f-cls" maxlength="10" value="' + esc(S.cls) + '" placeholder="ม.1/1"></label>' +
        '<label>เลขที่<input id="f-no" inputmode="numeric" maxlength="3" value="' + esc(S.no) + '" placeholder="1"></label></div>' +
        '<h3>เลือกตัวละคร</h3><div class="pick2">' +
        ['boy', 'girl'].map(function (k) {
          return '<button class="card pick ' + (S.avatar === k ? 'sel' : '') + '" data-act="avatar" data-v="' + k + '">' + charSVG({ kind: k, expr: 'happy', size: 96 }) + '<div>' + (k === 'boy' ? 'เถ้าแก่น้อยชาย' : 'เถ้าแก่น้อยหญิง') + '</div></button>';
        }).join('') + '</div>' +
        '<button class="btn primary big" data-act="setup-next">ถัดไป ›</button>';
    } else if (S.step === 2) {
      html += '<h2>จะขายอะไรดี?</h2>' + mentor('แต่ละร้านมีต้นทุน ราคา และ <b>ของเสีย</b> ไม่เท่ากันนะหลาน เลือกให้ดี');
      Object.keys(M.BUSINESSES).forEach(function (k) {
        var b = M.BUSINESSES[k];
        html += '<button class="card biz ' + (S.bizId === k ? 'sel' : '') + '" data-act="biz" data-v="' + k + '" style="--c:' + b.color + '">' +
          '<div class="biz-emoji">' + b.emoji + '</div><div class="biz-info"><b>' + b.name + '</b><small>' + b.desc + '</small>' +
          '<div class="chips"><span>ต้นทุน ' + b.unitCost + '+' + b.pack + ' บาท/' + b.unit + '</span><span>ราคาตลาด ~' + b.refPrice + '</span><span>ค้างคืนเสีย ' + Math.round(b.spoil * 100) + '%</span><span>อุปกรณ์ ' + money(b.equipment) + '</span><span>ทำคนเดียวได้ ' + b.capacity + '/วัน</span></div></div></button>';
      });
      html += '<div class="row2"><button class="btn" data-act="setup-back">‹ กลับ</button><button class="btn primary" data-act="setup-next" ' + (S.bizId ? '' : 'disabled') + '>ถัดไป ›</button></div>';
    } else if (S.step === 3) {
      html += '<h2>เลือกทำเลร้าน</h2>' + mentor('ทำเลดีคนเยอะ แต่ <b>ค่าเช่าและเงินมัดจำ</b> ก็แพงตาม ต้องคิดให้คุ้ม');
      Object.keys(M.LOCATIONS).forEach(function (k) {
        var l = M.LOCATIONS[k];
        html += '<button class="card biz ' + (S.locId === k ? 'sel' : '') + '" data-act="loc" data-v="' + k + '" style="--c:#9ad0f5">' +
          '<div class="biz-emoji">' + l.emoji + '</div><div class="biz-info"><b>' + l.name + '</b><small>' + l.desc + '</small>' +
          '<div class="chips"><span>ค่าเช่า ' + money(l.rent) + '/เดือน</span><span>มัดจำ ' + l.depositMonths + ' เดือน</span>' + (l.commonFee ? '<span>ค่าส่วนกลาง ' + money(l.commonFee) + '</span>' : '') +
          '<span>คนผ่าน ' + l.traffic + '/วัน</span><span>วันหยุด ×' + l.weekend + '</span></div></div></button>';
      });
      html += '<div class="row2"><button class="btn" data-act="setup-back">‹ กลับ</button><button class="btn primary" data-act="setup-next" ' + (S.locId ? '' : 'disabled') + '>ถัดไป ›</button></div>';
    } else {
      var sc = M.setupCost(S.bizId, S.locId);
      var cashAfter = M.START_CASH + S.loan - sc.total;
      html += '<h2>เงินลงทุนเปิดร้าน</h2>' +
        '<div class="panel"><div class="line"><span>เงินทุนของเรา</span><b>' + baht(M.START_CASH) + '</b></div>';
      sc.items.forEach(function (it) { html += '<div class="line minus"><span>' + it.label + '</span><b>− ' + money(it.amount) + '</b></div>'; });
      html += '<div class="line"><span>เงินกู้ (ดอกเบี้ย 1% ต่อเดือน)</span><b>+ ' + money(S.loan) + '</b></div>' +
        '<div class="line total ' + (cashAfter < 0 ? 'neg' : '') + '"><span>เหลือเงินสดเริ่มขาย</span><b>' + baht(cashAfter) + '</b></div></div>' +
        '<label class="slider">กู้เงิน: <b id="loan-v">' + money(S.loan) + '</b> บาท (สูงสุด ' + money(M.LOAN_MAX) + ')<input type="range" id="f-loan" min="0" max="' + M.LOAN_MAX + '" step="1000" value="' + S.loan + '"></label>' +
        mentor(cashAfter < 0 ? 'เงินไม่พอแล้วหลาน! ต้อง <b>กู้เพิ่ม</b> หรือกลับไปเลือกทำเลที่ถูกลง' :
          cashAfter < 5000 ? 'เหลือเงินน้อยไปนะ ต้องซื้อวัตถุดิบทุกวัน และสิ้นเดือนยังมี <b>บิลค่าไฟ/แก๊ส</b> รออยู่' :
            'จำไว้นะ <b>เงินมัดจำ</b> ไม่ใช่ค่าใช้จ่าย เพราะได้คืนตอนเลิกเช่า แต่ระหว่างนี้ใช้เงินก้อนนั้นไม่ได้', cashAfter < 0 ? 'worried' : 'smile') +
        '<div class="row2"><button class="btn" data-act="setup-back">‹ กลับ</button><button class="btn primary" data-act="start" ' + (cashAfter < 0 ? 'disabled' : '') + '>🎉 เปิดร้าน!</button></div>';
    }
    html += '</div>';
    render(html);
    var lr = document.getElementById('f-loan');
    if (lr) lr.addEventListener('input', function () { UI.setup.loan = +lr.value; setupScreen(); document.getElementById('f-loan').focus(); });
  }
  function readSetupFields() {
    var S = UI.setup;
    ['name', 'cls', 'no'].forEach(function (k) { var el = document.getElementById('f-' + k); if (el) S[k] = el.value.trim(); });
  }

  // ---------- แถบสถานะ ----------
  function topbar() {
    var t = G.today || {};
    return '<div class="topbar"><div><small>วันที่</small><b>' + G.day + '/' + M.TOTAL_DAYS + '</b></div>' +
      '<div><small>' + (t.weekdayName ? 'วัน' + t.weekdayName : '') + '</small><b>' + biz().emoji + ' ' + loc().emoji + '</b></div>' +
      '<div><small>เงินสด</small><b class="' + (G.cash < 0 ? 'neg' : '') + '">' + money(Math.round(G.cash)) + '</b></div>' +
      '<div><small>ชื่อเสียง</small><b class="stars">' + stars(G.rep) + '</b></div></div>';
  }

  function tipFor() {
    var b = biz(), l = loc(), t = G.today;
    var tips = [];
    if (t.weekend && l.weekend < 1) tips.push('วัน' + t.weekdayName + ' โรงเรียนหยุด คนผ่าน <b>น้อยลงมาก</b> ซื้อของน้อย ๆ นะ');
    if (t.weekend && l.weekend > 1) tips.push('วันหยุดตลาดคนแน่น เตรียมของให้พอ อาจต้อง <b>จ้างผู้ช่วย</b>');
    if (t.forecast === 'rain' && b.id === 'tea') tips.push('ฝนตกคนไม่ค่อยอยากกินของเย็น ลองซื้อของ <b>น้อยลง</b> หรือเปิดขายผ่านแอป');
    if (t.forecast === 'hot' && b.id === 'tea') tips.push('ร้อนแบบนี้ชาเย็นขายดีแน่ เตรียมของเพิ่มได้');
    if (t.forecast === 'hot' && b.id === 'noodle') tips.push('ร้อนจัดคนไม่ค่อยอยากกินของร้อน ระวังซื้อเกินนะ');
    if (G.stockUnits > 0) tips.push('มีของเหลือจากเมื่อวาน ' + G.stockUnits + ' ' + b.unit + ' นับรวมก่อนซื้อเพิ่มนะ');
    if (G.cash < 3000) tips.push('เงินสดเหลือน้อย! อย่าลืมว่า <b>สิ้นเดือนมีบิลค่าไฟ/แก๊ส</b> ต้องจ่าย');
    if (t.event === 'priceUp' || M.hasEffect(G, 'priceUp')) tips.push('วัตถุดิบแพงขึ้น ต้นทุนเพิ่ม กำไรต่อชิ้นจะลดลง ลองคิดว่าควรขึ้นราคาไหม');
    if (G.log.length) {
      var y = G.log[G.log.length - 1];
      if (y.lost > y.demand * 0.2) tips.push('เมื่อวานลูกค้าพลาดซื้อ ' + y.lost + ' คน เพราะ' + y.lostReason + ' ลองแก้ดูนะ');
      if (y.spoiled > 0 && y.spoiled > y.sold * 0.3) tips.push('เมื่อวานของเสียไป ' + y.spoiled + ' ' + b.unit + ' เท่ากับทิ้งเงิน ' + money(y.spoilCost) + ' บาทเลยนะ');
    }
    if (!tips.length) tips.push('ดูพยากรณ์อากาศกับวันในสัปดาห์ แล้วคาดว่าลูกค้าจะมากี่คน ซื้อของให้พอดี');
    return tips[(G.day * 7) % tips.length];
  }

  // ---------- ตอนเช้า ----------
  function morningScreen() {
    var t = M.prepareDay(G);
    save(); SND.setTheme('morning');
    var b = biz();
    if (!UI.draft || UI.draft.day !== G.day) {
      var prev = G.log.length ? G.log[G.log.length - 1] : null;
      UI.draft = { day: G.day, buy: prev ? Math.max(0, prev.sold - G.stockUnits) : Math.round(b.capacity * 0.8), price: G.price || b.refPrice, ads: 0, helper: false, app: false };
    }
    var D = UI.draft, W = M.WEATHER[t.forecast];
    var ev = t.event ? M.EVENTS[t.event] : null;
    var activeFx = G.effects.filter(function (e) { return e.from < G.day && e.until >= G.day; });
    var html = '<div class="screen morning">' + topbar() +
      '<div class="sky ' + t.forecast + '"><div class="sun">' + W.icon + '</div><div><small>พยากรณ์อากาศวันนี้ (แม่นประมาณ 80%)</small><b>' + W.name + '</b><small>วัน' + t.weekdayName + (t.weekend ? ' · วันหยุด' : ' · วันธรรมดา') + '</small></div></div>';
    if (ev) html += '<div class="event"><span>' + ev.icon + '</span><div><b>' + ev.title + '</b><br>' + ev.text + (t.notes.length ? '<br><i>' + t.notes.join(' ') + '</i>' : '') + '</div></div>';
    activeFx.forEach(function (e) { var E = M.EVENTS[e.type]; html += '<div class="event soft"><span>' + E.icon + '</span><div>' + E.title + ' (ถึงวันที่ ' + e.until + ')</div></div>'; });
    html += mentor(tipFor(), 'smile');

    var spend = M.r2(D.buy * t.unitCost);
    var pre = M.r2(spend * 100 / 107), vat = M.r2(spend - pre);
    var cap1 = b.capacity, cap2 = Math.floor(b.capacity * M.HELPER_BOOST);
    var morningCost = M.r2(spend + M.ADS[D.ads].cost + (D.helper ? M.MIN_WAGE : 0));
    var after = M.r2(G.cash - morningCost);
    var up = M.r2(D.price - t.unitCost - b.pack);

    html += '<div class="panel"><h3>📦 ซื้อวัตถุดิบ</h3>' +
      '<div class="muted">ของเหลือในร้าน: <b>' + G.stockUnits + '</b> ' + b.unit + ' · ราคาวัตถุดิบ ' + t.unitCost + ' บาท/' + b.unit + ' (รวม VAT 7%)</div>' +
      stepper('buy', D.buy, b.unit, [-10, -1, 1, 10]) +
      '<div class="calc">' + D.buy + ' × ' + t.unitCost + ' = <b>' + money(spend) + ' บาท</b>' +
      '<details><summary>ดูราคาก่อน VAT</summary>ราคาก่อน VAT = ' + money(spend) + ' × 100 ÷ 107 ≈ <b>' + money(pre, 2) + '</b><br>VAT 7% ≈ <b>' + money(vat, 2) + '</b> บาท</details></div>' +
      '<div class="muted">พร้อมขายวันนี้: <b>' + (G.stockUnits + D.buy) + '</b> ' + b.unit + '</div></div>';

    html += '<div class="panel"><h3>🏷️ ตั้งราคาขาย</h3>' + stepper('price', D.price, 'บาท', [-5, -1, 1, 5]) +
      '<div class="muted">ราคาตลาดประมาณ ' + b.refPrice + ' บาท · ค่าบรรจุภัณฑ์ ' + b.pack + ' บาท/' + b.unit + '</div>' +
      '<div class="calc">กำไรต่อ' + b.unit + ' = ' + D.price + ' − ' + t.unitCost + ' − ' + b.pack + ' = <b class="' + (up < 0 ? 'neg' : '') + '">' + money(up) + ' บาท</b></div></div>';

    html += '<div class="panel"><h3>📣 การตลาดและทีมงาน</h3><div class="seg">' +
      M.ADS.map(function (a, i) { return '<button class="' + (D.ads === i ? 'on' : '') + '" data-act="ads" data-v="' + i + '">' + a.name + '<small>' + (a.cost ? a.cost + ' บาท' : 'ฟรี') + '</small></button>'; }).join('') + '</div>' +
      toggle('helper', D.helper, '🤝 จ้างผู้ช่วย ' + M.MIN_WAGE + ' บาท/วัน', 'ค่าแรงขั้นต่ำ กทม. · ขายได้สูงสุด ' + cap1 + ' → ' + cap2 + ' ' + b.unit) +
      toggle('app', D.app, '🛵 ขายผ่านแอปส่งอาหาร', 'ลูกค้าเพิ่ม (วันฝนตกยิ่งเยอะ) แต่แอปหักค่าคอม 30% ของยอดขายในแอป') + '</div>';

    html += '<div class="panel pay"><div class="line"><span>จ่ายเช้านี้ (วัตถุดิบ + โฆษณา + ค่าจ้าง)</span><b>' + money(morningCost) + '</b></div>' +
      '<div class="line total ' + (after < 0 ? 'neg' : '') + '"><span>เงินสดหลังจ่าย</span><b>' + money(after) + '</b></div></div>' +
      '<div class="row2"><button class="btn" data-act="library">💡 ความรู้</button><button class="btn primary big" data-act="open" ' + (after < 0 || D.price < 1 ? 'disabled' : '') + '>🔔 เปิดร้าน!</button></div>' +
      (after < 0 ? '<p class="warn">เงินไม่พอ ลดจำนวนที่ซื้อหรือค่าใช้จ่ายลง</p>' : '') +
      '<button class="btn link" data-act="menu">☰ เมนู</button></div>';
    render(html);
    var inp = app.querySelectorAll('input.num');
    inp.forEach(function (el) {
      el.addEventListener('change', function () { var v = parseInt(el.value, 10); UI.draft[el.dataset.k] = isNaN(v) ? 0 : Math.max(el.dataset.k === 'price' ? 1 : 0, Math.min(9999, v)); morningScreen(); });
    });
  }
  function stepper(k, v, unit, steps) {
    return '<div class="stepper">' + steps.filter(function (s) { return s < 0; }).map(function (s) { return '<button data-act="step" data-k="' + k + '" data-v="' + s + '">' + s + '</button>'; }).join('') +
      '<input class="num" type="number" inputmode="numeric" data-k="' + k + '" value="' + v + '"><span class="unit">' + unit + '</span>' +
      steps.filter(function (s) { return s > 0; }).map(function (s) { return '<button data-act="step" data-k="' + k + '" data-v="' + s + '">+' + s + '</button>'; }).join('') + '</div>';
  }
  function toggle(k, on, title, sub) {
    return '<button class="toggle ' + (on ? 'on' : '') + '" data-act="toggle" data-k="' + k + '"><span class="sw"></span><span><b>' + title + '</b><small>' + sub + '</small></span></button>';
  }

  // ---------- ขายของ (แอนิเมชัน) ----------
  function sellScreen(R) {
    SND.setTheme('sell'); sfx('bell');
    var b = biz();
    var kinds = ['cust1', 'cust2', 'cust3', 'cust4', 'cust5', 'cust6'];
    var custs = '';
    var n = Math.min(10, Math.max(2, Math.round(R.sold / 8)));
    for (var i = 0; i < n; i++) custs += '<div class="cust" style="animation-delay:' + (i * 0.22) + 's">' + charSVG({ kind: kinds[i % 6], expr: i % 3 ? 'happy' : 'smile', size: 56, full: true }) + '</div>';
    render('<div class="screen sell">' + topbar() +
      '<div class="stage ' + R.weather + '"><div class="weather-big">' + M.WEATHER[R.weather].icon + '</div>' +
      '<div class="stall" style="--c:' + b.color + '"><div class="awning"></div><div class="sign">' + b.emoji + ' ' + esc(b.name) + '</div>' +
      '<div class="keeper">' + charSVG({ kind: G.player.avatar, expr: 'happy', size: 92 }) + '</div><div class="counter"></div></div>' +
      '<div class="queue">' + custs + '</div></div>' +
      '<div class="ticker"><div>ขายได้</div><b id="tick">0</b><div>' + b.unit + '</div></div>' +
      '<p class="center muted">อากาศจริงวันนี้: ' + M.WEATHER[R.weather].name + '</p>' +
      '<button class="btn primary big" data-act="to-evening">ปิดร้าน ดูสรุปบัญชี ›</button></div>');
    var el = document.getElementById('tick'), t0 = performance.now(), dur = 2200;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      if (el && document.body.contains(el)) { var v = Math.round(R.sold * k); if (v > +el.textContent) sfx('coin'); el.textContent = v; if (k < 1) requestAnimationFrame(step); else if (R.sold) sfx('cash'); }
    })(t0);
  }

  // ---------- ตอนเย็น ----------
  function eveningScreen() {
    var P = UI.persist, R = P.report, b = biz();
    SND.setTheme('evening');
    var expr = R.dayProfit > 0 ? 'happy' : R.dayProfit > -200 ? 'worried' : 'sad';
    var html = '<div class="screen evening">' + topbar() +
      '<div class="result ' + (R.dayProfit >= 0 ? 'good' : 'bad') + '">' + charSVG({ kind: G.player.avatar, expr: expr, size: 84, full: false }) +
      '<div><small>สรุปวันที่ ' + R.day + ' (วัน' + R.weekdayName + ')</small><b>' + (R.dayProfit >= 0 ? 'กำไรวันนี้ ' : 'ขาดทุนวันนี้ ') + money(Math.abs(R.dayProfit)) + ' บาท</b><small>*ยังไม่รวมค่าเช่าและค่าเสื่อม</small></div></div>';
    html += '<div class="panel"><h3>🧮 บัญชีวันนี้</h3>' +
      row('ลูกค้าอยากซื้อ', R.demand + ' คน') +
      row('ขายได้', R.sold + ' ' + b.unit + (R.app ? ' (หน้าร้าน ' + R.soldShop + ' / แอป ' + R.soldApp + ')' : '')) +
      (R.lost > 0 ? row('พลาดขาย', R.lost + ' คน (' + R.lostReason + ')', 'neg') : '') +
      row('รายได้ (' + R.sold + ' × ' + R.price + ')', '+' + money(R.revenue), 'pos') +
      row('ต้นทุนวัตถุดิบของที่ขายได้', '−' + money(R.cogs)) +
      row('บรรจุภัณฑ์ (' + R.sold + ' × ' + b.pack + ')', '−' + money(R.packaging), 'hid') +
      (R.appFee ? row('ค่าคอมแอป 30%', '−' + money(R.appFee), 'hid') : '') +
      (R.ads ? row('โฆษณา', '−' + money(R.ads)) : '') +
      (R.wage ? row('ค่าจ้างผู้ช่วย', '−' + money(R.wage)) : '') +
      row(b.utilityName + ' (ค้างจ่ายสิ้นเดือน)', '−' + money(R.utility), 'hid') +
      (R.spoiled ? row('ของเสียข้ามคืน ' + R.spoiled + ' ' + b.unit, '−' + money(R.spoilCost), 'hid') : '') +
      row('กำไร (ขาดทุน) วันนี้', money(R.dayProfit), 'total ' + (R.dayProfit < 0 ? 'neg' : '')) +
      '<div class="legend"><span class="hidtag">แฝง</span> = ค่าใช้จ่ายแฝงที่มักลืมคิด</div>' +
      '<div class="muted">ของเหลือยกไปพรุ่งนี้ ' + R.stockEnd + ' ' + b.unit + ' · ค่าไฟ/แก๊สค้างจ่ายสะสม ' + money(G.utilitiesAccrued || (G.monthEnd ? G.monthEnd.utilities : 0)) + ' บาท</div>' +
      (R.repNotes.length ? '<div class="muted">ชื่อเสียง ' + (R.dRep >= 0 ? '+' : '') + R.dRep + ': ' + R.repNotes.join(', ') + '</div>' : '') + '</div>';

    // โจทย์คณิต
    var Q = P.questions, qi = P.qIndex;
    if (qi < Q.length) {
      var q = Q[qi], ans = P.answered[q.id];
      html += '<div class="panel quiz"><h3>' + (q.bonus ? '🎁 โจทย์โบนัส (ข้ามได้)' : '✏️ โจทย์ประจำวัน') + ' <small>' + q.skill + '</small></h3><p>' + q.text + '</p>';
      if (!ans) {
        html += '<div class="answer"><input id="ans" type="text" inputmode="decimal" placeholder="พิมพ์คำตอบ" autocomplete="off"><button class="btn primary" data-act="answer">ส่งคำตอบ</button></div>' +
          (q.bonus ? '<button class="btn link" data-act="skip-q">ข้ามโจทย์นี้ ›</button>' : '');
      } else {
        html += '<div class="feedback ' + (ans.ok ? 'ok' : 'no') + '">' + (ans.ok ? '✅ ถูกต้อง! ชื่อเสียงร้าน +' + (q.bonus ? 2 : 3) : '❌ ยังไม่ถูก คำตอบคือ <b>' + money(q.answer) + '</b>') + '</div>' +
          '<div class="steps-box"><b>วิธีคิด</b><ol>' + q.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol></div>' +
          '<button class="btn primary" data-act="next-q">' + (qi + 1 < Q.length ? 'โจทย์ถัดไป ›' : 'ไปต่อ ›') + '</button>';
      }
      html += '</div>';
    } else {
      html += '<button class="btn primary big" data-act="next-day">' + (G.finished ? '📬 สิ้นเดือนแล้ว! ดูบิลและสรุปผล ›' : '🌙 นอนพัก ไปวันที่ ' + G.day + ' ›') + '</button>';
    }
    html += '</div>';
    render(html);
    var a = document.getElementById('ans');
    if (a) { a.addEventListener('keydown', function (e) { if (e.key === 'Enter') doAnswer(); }); }
  }
  function row(l, v, cls) { return '<div class="line ' + (cls || '') + '"><span>' + l + (cls && cls.indexOf('hid') >= 0 ? ' <span class="hidtag">แฝง</span>' : '') + '</span><b>' + v + '</b></div>'; }

  function doAnswer() {
    var P = UI.persist, q = P.questions[P.qIndex], el = document.getElementById('ans');
    if (!el || !el.value.trim()) { if (el) el.focus(); return; }
    var ok = M.recordAnswer(G, q, el.value);
    sfx(ok ? 'correct' : 'wrong');
    P.answered[q.id] = { ok: ok, input: el.value };
    save(); eveningScreen();
    var fb = app.querySelector('.feedback'); if (fb) fb.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ---------- สิ้นเดือน ----------
  function billScreen() {
    var me = G.monthEnd, b = biz();
    SND.setTheme('evening'); sfx('bills');
    render('<div class="screen bills">' + topbar() + '<h2>📬 บิลสิ้นเดือนมาแล้ว!</h2>' +
      mentor('ค่าไฟ/แก๊สที่ใช้ทุกวัน <b>ไม่ได้จ่ายทันที</b> แต่สะสมมาเป็นบิลก้อนเดียวตอนสิ้นเดือน นี่แหละ <b>ค่าใช้จ่ายแฝง</b> ที่ทำให้หลายร้านเจ๊ง', 'wow') +
      '<div class="panel"><div class="line"><span>เงินสดก่อนจ่ายบิล</span><b>' + money(me.cashBefore) + '</b></div>' +
      '<div class="line minus"><span>' + b.utilityName + ' ' + M.TOTAL_DAYS + ' วัน × ' + b.utilityPerDay + '</span><b>−' + money(me.utilities) + '</b></div>' +
      (me.interest ? '<div class="line minus"><span>ดอกเบี้ยเงินกู้ ' + money(G.loan) + ' × 1%</span><b>−' + money(me.interest) + '</b></div>' : '') +
      '<div class="line total ' + (me.cashAfter < 0 ? 'neg' : '') + '"><span>เงินสดคงเหลือ</span><b>' + money(me.cashAfter) + '</b></div></div>' +
      '<button class="btn primary big" data-act="final">📊 ดูสรุปผลประกอบการ ›</button></div>');
  }

  function finalQuestions() {
    var tr = M.taxReport(G), it = tr.incomeTax;
    var net = it.net > 150000 ? it.net : 250000;
    var bt = M.bracketTax(net);
    var steps = bt.rows.map(function (r) { return 'ส่วน ' + money(r.from) + '–' + money(r.to) + ' (' + money(r.part) + ') × ' + Math.round(r.rate * 100) + '% = ' + money(r.tax); });
    steps.push('รวมภาษี = ' + money(bt.tax) + ' บาท');
    return [
      { id: 'final-vat', type: 'finalVat', skill: 'ภาษีมูลค่าเพิ่ม', bonus: false, decimals: 2,
        text: 'ถ้าร้านจด VAT แล้ว เดือนนี้มี <b>ภาษีขาย</b> ' + money(tr.outputVAT, 2) + ' บาท และ <b>ภาษีซื้อ</b> ' + money(tr.inputVAT, 2) + ' บาท ร้านต้องนำส่ง VAT กี่บาท? (ทศนิยม 2 ตำแหน่ง)',
        answer: M.r2(tr.outputVAT - tr.inputVAT),
        steps: ['VAT ที่ต้องนำส่ง = ภาษีขาย − ภาษีซื้อ', '= ' + money(tr.outputVAT, 2) + ' − ' + money(tr.inputVAT, 2), '= ' + money(M.r2(tr.outputVAT - tr.inputVAT), 2) + ' บาท (ถ้าติดลบ แปลว่าขอคืนได้)'] },
      { id: 'final-tax', type: 'finalTax', skill: 'ภาษีเงินได้', bonus: false, decimals: 0,
        text: (it.net > 150000 ? 'เงินได้สุทธิทั้งปีของร้านเรา' : 'สมมติว่าเงินได้สุทธิทั้งปี') + ' = <b>' + money(net) + ' บาท</b> ต้องเสียภาษีเงินได้กี่บาท? (ใช้ตารางขั้นบันได)',
        answer: bt.tax, steps: steps }
    ];
  }

  function finalScreen() {
    var s = M.summary(G), tr = M.taxReport(G), it = tr.incomeTax, b = biz();
    var P = UI.persist;
    SND.setTheme('final');
    if (!P.final) { P.final = { questions: finalQuestions(), answered: {} }; save(); sfx('fanfare'); }
    var F = P.final;
    var html = '<div class="screen final"><h2>🏆 สรุปผลประกอบการ 30 วัน</h2>' +
      '<div class="result ' + (s.netProfit >= 0 ? 'good' : 'bad') + '">' + charSVG({ kind: G.player.avatar, expr: s.netProfit >= 0 ? 'happy' : 'sad', size: 84, full: false }) +
      '<div><small>' + esc(G.player.name) + ' · ' + b.name + ' @' + loc().name + '</small><b>' + (s.netProfit >= 0 ? 'กำไรสุทธิ ' : 'ขาดทุนสุทธิ ') + baht(Math.abs(s.netProfit)) + '</b></div></div>';

    html += '<div class="panel"><h3>📒 งบกำไรขาดทุน</h3>' +
      row('รายได้จากการขาย', money(s.revenue), 'pos') +
      row('ต้นทุนวัตถุดิบของที่ขายได้', '−' + money(s.cogs)) +
      row('วัตถุดิบเน่าเสีย (' + s.spoiledUnits + ' ' + b.unit + ')', '−' + money(s.spoilCost), 'hid') +
      row('กำไรขั้นต้น', money(s.grossProfit), 'sub');
    s.expenses.forEach(function (e) { if (e.amount) html += row(e.label, '−' + money(e.amount), e.hidden ? 'hid' : ''); });
    html += row('กำไร (ขาดทุน) สุทธิ', money(s.netProfit), 'total ' + (s.netProfit < 0 ? 'neg' : '')) +
      '<div class="muted">ค่าใช้จ่ายแฝงรวม <b>' + money(s.hiddenTotal + s.spoilCost) + ' บาท</b> คิดเป็น ' + (s.revenue ? Math.round((s.hiddenTotal + s.spoilCost) / s.revenue * 100) : 0) + '% ของรายได้</div></div>';

    html += '<div class="panel"><h3>💵 กำไร ≠ เงินสด</h3>' +
      row('เงินสดในมือ', money(s.cash)) + row('เงินมัดจำ (รอรับคืน)', money(s.deposit)) +
      row('อุปกรณ์ (หลังหักค่าเสื่อม)', money(s.equipmentBook)) + row('สินค้าคงเหลือ', money(s.inventory)) +
      row('หนี้เงินกู้', '−' + money(s.loan)) + row('ความมั่งคั่งสุทธิของร้าน', money(s.netWorth), 'total') +
      '<div class="muted">เริ่มต้นมีทุน ' + money(M.START_CASH) + ' บาท · เงินสดต่ำสุดระหว่างเดือน ' + money(G.minCash) + ' บาท</div></div>';

    html += '<div class="panel"><h3>🧾 ภารกิจ: ถึงเวลาจด VAT หรือยัง?</h3>' +
      '<p>ถ้าขายแบบนี้ทั้งปี รายรับ ≈ ' + money(s.revenue) + ' × 12 = <b>' + baht(tr.annualIncome) + '</b></p>' +
      '<p>' + (tr.mustRegisterVAT ? '⚠️ เกิน 1.8 ล้านบาท <b>ต้องจด VAT</b> ภายใน 30 วันนับจากวันที่รายรับเกิน' : '✅ ไม่เกิน 1.8 ล้านบาท ยังไม่ต้องจด VAT') + '</p>' +
      '<p>ถ้าขยายเป็นแฟรนไชส์ 3 สาขา รายรับ ≈ <b>' + baht(tr.branches3) + '</b> ' + (tr.mustRegister3 ? '→ <b>ต้องจด VAT</b>' : '→ ยังไม่ต้องจด') + '</p>' +
      '<div class="muted">ร้านที่จด VAT ต้องเก็บ VAT 7% จากลูกค้า (ภาษีขาย) แล้วหักด้วย VAT ที่จ่ายตอนซื้อของ (ภาษีซื้อ) ส่วนต่างนำส่งกรมสรรพากรทุกเดือน</div></div>';

    html += '<div class="panel"><h3>🏛️ ประมาณภาษีเงินได้ทั้งปี</h3>' +
      row('เงินได้ทั้งปี (ขายของ ประเภท 40(8))', money(it.income)) +
      row('หักค่าใช้จ่าย ' + (it.useActual ? 'ตามจริง' : 'เหมา 60%') + ' (เหมา ' + money(it.flat) + ' / จริง ' + money(it.actual) + ')', '−' + money(it.deduction)) +
      row('ค่าลดหย่อนส่วนตัว', '−' + money(it.allowance)) + row('เงินได้สุทธิ', money(it.net), 'sub') +
      it.rows.map(function (r) { return row('ขั้น ' + money(r.from) + '–' + money(r.to) + ' อัตรา ' + Math.round(r.rate * 100) + '%', money(r.tax)); }).join('') +
      row('ภาษีที่ต้องจ่ายโดยประมาณ', money(it.tax), 'total') +
      '<div class="muted">เป็นการประมาณอย่างง่าย คิดเฉพาะค่าลดหย่อนส่วนตัว ชีวิตจริงมีค่าลดหย่อนอื่น และอาจมีกติกาเพิ่มเติม ควรตรวจกับกรมสรรพากร</div></div>';

    // โจทย์ท้ายเกม
    F.questions.forEach(function (q) {
      var a = F.answered[q.id];
      html += '<div class="panel quiz"><h3>✏️ โจทย์ท้ายเกม <small>' + q.skill + '</small></h3><p>' + q.text + '</p>';
      if (!a) html += '<div class="answer"><input id="ans-' + q.id + '" type="text" inputmode="decimal" placeholder="พิมพ์คำตอบ"><button class="btn primary" data-act="final-answer" data-id="' + q.id + '">ส่ง</button></div>';
      else html += '<div class="feedback ' + (a.ok ? 'ok' : 'no') + '">' + (a.ok ? '✅ ถูกต้อง!' : '❌ คำตอบคือ <b>' + money(q.answer) + '</b>') + '</div><div class="steps-box"><ol>' + q.steps.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>';
      html += '</div>';
    });

    var allDone = F.questions.every(function (q) { return F.answered[q.id]; });
    if (allDone) {
      var sk = M.evaluateSkills(G), sc = M.finalScore(G);
      html += '<div class="panel"><h3>🎖️ ทักษะผู้ประกอบการ</h3><div class="badges">' +
        M.SKILLS.map(function (k) { var on = sk.got[k.id]; return '<div class="badge ' + (on ? 'on' : '') + '"><div class="bi">' + k.icon + '</div><b>' + k.name + '</b><small>' + (on ? k.learn : k.how) + '</small></div>'; }).join('') + '</div></div>' +
        '<div class="panel score"><h3>⭐ คะแนนรวม</h3><div class="big-score">' + sc.total + '<small>/100</small></div>' +
        row('ผลประกอบการ', sc.profitPts + '/40') + row('คณิตศาสตร์ (ถูก ' + sc.correct + '/' + sc.answered + ' ข้อ)', sc.mathPts + '/40') + row('ทักษะ (' + sc.skills + '/' + M.SKILLS.length + ')', sc.skillPts + '/20') + '</div>' +
        '<div id="send-status" class="muted center">' + (P.sent ? '✅ ส่งคะแนนให้ครูแล้ว' : '') + '</div>' +
        (CFG.SHEET_URL ? '<button class="btn primary big" data-act="send" ' + (P.sent ? 'disabled' : '') + '>📤 ส่งคะแนนให้ครู</button>' : '<p class="muted center">แคปหน้าจอนี้ส่งครูได้เลย</p>') +
        '<div class="row2"><button class="btn" data-act="library">💡 คลังความรู้</button><button class="btn" data-act="newgame">🔄 เล่นใหม่</button></div>';
    }
    html += '</div>';
    render(html);
  }

  function sendScore() {
    var s = M.summary(G), sc = M.finalScore(G), sk = M.evaluateSkills(G), st = document.getElementById('send-status');
    var payload = {
      name: G.player.name, cls: G.player.cls, no: G.player.no, business: biz().name, location: loc().name, loan: G.loan,
      revenue: s.revenue, netProfit: s.netProfit, hiddenCosts: M.r2(s.hiddenTotal + s.spoilCost), cashEnd: s.cash, netWorth: s.netWorth,
      reputation: G.rep, mathCorrect: sc.correct, mathTotal: sc.answered,
      skills: M.SKILLS.filter(function (k) { return sk.got[k.id]; }).map(function (k) { return k.name; }).join(', '),
      score: sc.total
    };
    if (st) st.textContent = 'กำลังส่ง...';
    fetch(CFG.SHEET_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
      .then(function () { UI.persist.sent = true; save(); sfx('badge'); finalScreen(); })
      .catch(function () { if (st) st.textContent = '❌ ส่งไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่ หรือแคปหน้าจอส่งครู'; });
  }

  // ---------- คลังความรู้ / วิธีเล่น ----------
  var LIB = [
    ['💰', 'รายได้ ต้นทุน กำไร ขาดทุน', 'รายได้ = จำนวนที่ขาย × ราคา<br>กำไร = รายได้ − ค่าใช้จ่ายทั้งหมด<br>ถ้าผลลัพธ์ติดลบ เรียกว่า <b>ขาดทุน</b><br><i>ตัวอย่าง:</i> ขาย 50 แก้ว แก้วละ 40 บาท รายได้ 2,000 บาท ค่าใช้จ่าย 1,300 บาท กำไร 700 บาท'],
    ['⚖️', 'ต้นทุนคงที่ กับ ต้นทุนผันแปร', '<b>ต้นทุนคงที่</b> จ่ายเท่าเดิมไม่ว่าจะขายได้เท่าไร เช่น ค่าเช่า ค่าส่วนกลาง<br><b>ต้นทุนผันแปร</b> เพิ่มตามจำนวนที่ขาย เช่น วัตถุดิบ บรรจุภัณฑ์ ค่าคอมแอป'],
    ['🕵️', 'ค่าใช้จ่ายแฝง', 'ค่าใช้จ่ายที่มักลืมคิดตอนตั้งราคา เช่น แก้ว หลอด ถุง ค่าไฟ/แก๊สที่มาเป็นบิลสิ้นเดือน ค่าคอมแอปส่งอาหาร ค่าซ่อม ค่าเสื่อมของอุปกรณ์ และ <b>ของเน่าเสีย</b> ซึ่งเท่ากับทิ้งเงิน'],
    ['🏠', 'ค่าเช่าและเงินมัดจำ', 'ค่าเช่ามักจ่ายล่วงหน้าเป็นรายเดือน<br><b>เงินมัดจำ</b> (ในเกมคือ 1–3 เดือนของค่าเช่า) เป็นเงินประกันที่ได้คืนเมื่อเลิกเช่าโดยไม่ผิดสัญญา จึง <b>ไม่ใช่ค่าใช้จ่าย</b> แต่ทำให้เงินสดในมือลดลง'],
    ['📍', 'จุดคุ้มทุน', 'จำนวนที่ต้องขายเพื่อให้ไม่ขาดทุน<br>จุดคุ้มทุน = ต้นทุนคงที่ ÷ กำไรต่อหน่วย (ปัดขึ้น)<br><i>ตัวอย่าง:</i> ค่าเช่า 4,000 บาท กำไรแก้วละ 22 บาท ต้องขาย 4,000 ÷ 22 ≈ 181.8 → <b>182 แก้ว</b>'],
    ['🧾', 'ภาษีมูลค่าเพิ่ม (VAT)', 'ภาษีที่บวกในราคาสินค้า ปัจจุบันอัตรา <b>7%</b> (ภาษี 6.3% รวมภาษีท้องถิ่น) ซึ่งเป็นอัตราลดชั่วคราว ครม. ขยายถึง 30 ก.ย. 2570<br>ราคารวม VAT = ราคาก่อน VAT × 107 ÷ 100<br>VAT ในราคา = ราคารวม × 7 ÷ 107<br>ร้านที่มีรายรับ <b>เกิน 1.8 ล้านบาทต่อปี</b> ต้องจดทะเบียน VAT ภายใน 30 วันนับจากวันที่รายรับเกิน<br>VAT ที่ต้องนำส่ง = ภาษีขาย − ภาษีซื้อ'],
    ['🏛️', 'ภาษีเงินได้บุคคลธรรมดา', 'รายได้จากการค้าขายเป็นเงินได้ประเภท 40(8) หักค่าใช้จ่ายได้ <b>แบบเหมา 60%</b> หรือ <b>ตามจริง</b> (ต้องมีหลักฐาน)<br>หักค่าลดหย่อนส่วนตัว 60,000 บาท ได้ <b>เงินได้สุทธิ</b> แล้วคิดภาษีแบบขั้นบันได:<br>0–150,000 ยกเว้น · 150,001–300,000 = 5% · 300,001–500,000 = 10% · 500,001–750,000 = 15% · 750,001–1,000,000 = 20% · 1–2 ล้าน = 25% · 2–5 ล้าน = 30% · เกิน 5 ล้าน = 35%'],
    ['🏦', 'ดอกเบี้ยเงินกู้', 'ดอกเบี้ย = เงินต้น × อัตราดอกเบี้ย × เวลา<br><i>ตัวอย่าง:</i> กู้ 20,000 บาท ดอกเบี้ย 1% ต่อเดือน 1 เดือน ดอกเบี้ย = 20,000 × 1/100 × 1 = 200 บาท<br>(ในเกมใช้ 1% ต่อเดือนเป็นตัวเลขสมมติ)'],
    ['🔧', 'ค่าเสื่อมราคา', 'อุปกรณ์ใช้ได้หลายปี จึงไม่นับทั้งก้อนเป็นค่าใช้จ่ายเดือนเดียว แต่ทยอยนับทีละส่วน<br>ในเกมคิดแบบง่าย: ราคาอุปกรณ์ ÷ 24 เดือน'],
    ['💵', 'กำไร ไม่เท่ากับ เงินสด', 'ร้านอาจมีกำไรแต่เงินสดหมด เพราะเงินไปอยู่ในเงินมัดจำ อุปกรณ์ หรือสินค้าคงเหลือ และบิลบางอย่างมาทีหลัง ผู้ประกอบการจึงต้องกันเงินสดสำรองไว้เสมอ'],
    ['🏷️', 'การตั้งราคา', 'ราคาสูงขึ้น ลูกค้าน้อยลง ราคาต่ำไป กำไรต่อชิ้นน้อย<br>ในเกม ถ้าตั้งราคาแพงกว่าราคาตลาดมาก ลูกค้าจะหนีไปร้านอื่นเร็ว และชื่อเสียงลดลง'],
    ['👷', 'ค่าแรงขั้นต่ำ', 'ค่าจ้างขั้นต่ำในกรุงเทพมหานครคือ <b>400 บาทต่อวัน</b> (มีผลตั้งแต่ 1 ก.ค. 2568) จ้างผู้ช่วยแล้วต้องขายเพิ่มให้ได้กำไรมากกว่าค่าจ้าง จึงจะคุ้ม']
  ];
  function modal(title, body) {
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="sheet"><div class="sheet-head"><b>' + title + '</b><button data-act="close-modal">✕</button></div><div class="sheet-body">' + body + '</div></div>';
    document.body.appendChild(m);
  }
  function library() {
    modal('💡 คลังความรู้ผู้ประกอบการ', LIB.map(function (c) { return '<details class="lib"><summary><span>' + c[0] + '</span>' + c[1] + '</summary><div>' + c[2] + '</div></details>'; }).join('') +
      '<p class="muted">ข้อมูลภาษีและค่าแรงตรวจสอบเมื่อ ธ.ค. 2569 จากกรมสรรพากรและข่าวมติ ครม. ตัวเลขอื่นในเกม เช่น ราคาวัตถุดิบ ค่าเช่า ดอกเบี้ย ค่าคอมแอป เป็นตัวเลขสมมติเพื่อการเรียนรู้</p>');
  }
  function howto() {
    modal('📖 วิธีเล่น', '<ol class="howto"><li>เลือกธุรกิจ ทำเล และตัดสินใจว่าจะกู้เงินไหม</li>' +
      '<li><b>ตอนเช้า</b> ดูพยากรณ์อากาศและเหตุการณ์ แล้วเลือกซื้อวัตถุดิบ ตั้งราคา โฆษณา จ้างผู้ช่วย หรือขายผ่านแอป</li>' +
      '<li><b>กลางวัน</b> ร้านเปิดขาย ลูกค้ามาตามทำเล อากาศ ราคา และชื่อเสียงร้าน</li>' +
      '<li><b>ตอนเย็น</b> ดูบัญชีของวัน ของที่เหลือจะเสียบางส่วนข้ามคืน แล้วตอบโจทย์คณิต ตอบถูกได้ชื่อเสียงเพิ่ม</li>' +
      '<li>ครบ <b>30 วัน</b> จ่ายบิลสิ้นเดือน ดูงบกำไรขาดทุน ภารกิจ VAT และประมาณภาษีเงินได้</li>' +
      '<li>สะสมเหรียญทักษะผู้ประกอบการ 8 ด้าน แล้วส่งคะแนนให้ครู</li></ol>' +
      '<p class="muted">เกมบันทึกอัตโนมัติในเครื่อง ปิดแล้วกลับมาเล่นต่อได้</p>');
  }
  function menu() {
    modal('☰ เมนู', '<button class="btn" data-act="library">💡 คลังความรู้</button><button class="btn" data-act="howto">📖 วิธีเล่น</button>' +
      '<button class="btn" data-act="sound">🎵 ตั้งค่าเสียง</button><button class="btn" data-act="home">🏠 กลับหน้าแรก (เกมยังบันทึกไว้)</button>');
  }

  // ---------- เหตุการณ์คลิก ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.dataset.act, v = t.dataset.v;
    var S = UI.setup;
    var SOUND_OF = { step: 'step', toggle: 'toggle', ads: 'toggle', avatar: 'toggle', biz: 'toggle', loc: 'toggle', start: 'cash',
      'to-evening': 'whoosh', 'next-day': 'whoosh', 'next-q': 'click', open: null, answer: null, 'final-answer': null, final: 'whoosh', 'snd-sfx': null };
    var sn = act in SOUND_OF ? SOUND_OF[act] : 'click';
    if (sn) sfx(sn);
    switch (act) {
      case 'snd-music': SND.set('music', !SND.get().music); soundCtl(); return;
      case 'snd-sfx': SND.set('sfx', !SND.get().sfx); soundCtl(); sfx('toggle'); return;
      case 'sound': closeModals(); soundSettings(); return;
      case 'close-modal': var m = t.closest('.modal'); if (m) m.remove(); return;
      case 'library': closeModals(); library(); return;
      case 'howto': closeModals(); howto(); return;
      case 'menu': menu(); return;
      case 'home': closeModals(); titleScreen(); return;
      case 'newgame':
        if (G && !G.finished && !confirmNew()) return;
        clearSave(); G = null; UI.persist = null; UI.draft = null;
        UI.setup = { step: 1, avatar: 'boy', bizId: null, locId: null, loan: 0, name: '', cls: '', no: '' };
        setupScreen(); return;
      case 'continue':
        var sv = load(); G = sv.G; UI.persist = sv.ui; resume(); return;
      case 'avatar': readSetupFields(); S.avatar = v; setupScreen(); return;
      case 'biz': S.bizId = v; setupScreen(); return;
      case 'loc': S.locId = v; var need = M.setupCost(S.bizId, v).total - M.START_CASH; S.loan = need > 0 ? Math.min(M.LOAN_MAX, Math.ceil((need + 8000) / 1000) * 1000) : 0; setupScreen(); return;
      case 'setup-back': readSetupFields(); S.step--; setupScreen(); return;
      case 'setup-next':
        readSetupFields();
        if (S.step === 1 && !S.name) { var n = document.getElementById('f-name'); n.classList.add('err'); n.focus(); return; }
        S.step++; setupScreen(); return;
      case 'start':
        var g = M.createGame({ name: S.name, cls: S.cls, no: S.no, avatar: S.avatar, bizId: S.bizId, locId: S.locId, loan: S.loan });
        if (g.error) { alertBox(g.error); return; }
        G = g.state; UI.persist = { phase: 'morning' }; UI.draft = null; save(); morningScreen(); return;
      case 'step':
        var D = UI.draft, k = t.dataset.k; D[k] = Math.max(k === 'price' ? 1 : 0, (D[k] || 0) + parseInt(v, 10)); morningScreen(); return;
      case 'ads': UI.draft.ads = +v; morningScreen(); return;
      case 'toggle': UI.draft[t.dataset.k] = !UI.draft[t.dataset.k]; morningScreen(); return;
      case 'open':
        var R = M.runDay(G, UI.draft);
        UI.persist = { phase: 'evening', report: R, questions: M.makeQuestions(G, R), qIndex: 0, answered: {} };
        save(); sellScreen(R); return;
      case 'to-evening': eveningScreen(); return;
      case 'answer': doAnswer(); return;
      case 'skip-q': case 'next-q': UI.persist.qIndex++; save(); eveningScreen(); return;
      case 'next-day':
        if (G.finished) { UI.persist = { phase: 'bills' }; save(); billScreen(); }
        else { UI.persist = { phase: 'morning' }; save(); morningScreen(); }
        return;
      case 'final': UI.persist = { phase: 'final' }; save(); finalScreen(); return;
      case 'final-answer':
        var F = UI.persist.final, q = F.questions.filter(function (x) { return x.id === t.dataset.id; })[0];
        var inp = document.getElementById('ans-' + q.id);
        if (!inp.value.trim()) { inp.focus(); return; }
        F.answered[q.id] = { ok: M.recordAnswer(G, q, inp.value) };
        sfx(F.answered[q.id].ok ? 'correct' : 'wrong');
        if (F.questions.every(function (x) { return F.answered[x.id]; })) setTimeout(function () { sfx('badge'); }, 700);
        save(); var y = window.scrollY; finalScreen(); window.scrollTo(0, y); return;
      case 'send': sendScore(); return;
    }
  });
  function closeModals() { document.querySelectorAll('.modal').forEach(function (m) { m.remove(); }); }
  function confirmNew() { return window.confirm('เริ่มเกมใหม่? เกมที่เล่นค้างไว้จะหายไป'); }
  function alertBox(msg) { modal('แจ้งเตือน', '<p>' + esc(msg) + '</p>'); }

  function resume() {
    var ph = UI.persist && UI.persist.phase;
    if (ph === 'evening' && UI.persist.report) eveningScreen();
    else if (ph === 'bills') billScreen();
    else if (ph === 'final' || G.finished) { if (!UI.persist || UI.persist.phase !== 'final') UI.persist = { phase: 'final' }; finalScreen(); }
    else morningScreen();
  }

  titleScreen();
})();
