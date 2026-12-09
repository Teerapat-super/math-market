// ทดสอบสูตรใน engine.js: node tests/engine.test.js
var MM = require('../js/engine.js');
var assert = require('assert');
var fails = 0;
function t(name, fn) { try { fn(); console.log('✓', name); } catch (e) { fails++; console.log('✗', name, '\n   ', e.message); } }
function near(a, b, tol, msg) { assert.ok(Math.abs(a - b) <= (tol || 0.011), (msg || '') + ' got ' + a + ' expected ' + b); }

// ---- ภาษีเงินได้ขั้นบันได (ตรวจกับตารางกรมสรรพากร rd.go.th/59670) ----
t('ภาษีสะสมสูงสุดแต่ละขั้นตรงกับตารางสรรพากร', function () {
  near(MM.bracketTax(150000).tax, 0);
  near(MM.bracketTax(300000).tax, 7500);
  near(MM.bracketTax(500000).tax, 27500);
  near(MM.bracketTax(750000).tax, 65000);
  near(MM.bracketTax(1000000).tax, 115000);
  near(MM.bracketTax(2000000).tax, 365000);
  near(MM.bracketTax(5000000).tax, 1265000);
});
t('ตัวอย่างไทยรัฐ: เงินได้สุทธิ 440,000 เสียภาษี 21,500', function () { near(MM.bracketTax(440000).tax, 21500); });
t('ตัวอย่าง PPTV: เงินได้สุทธิ 189,500 เสียภาษี 1,975', function () { near(MM.bracketTax(189500).tax, 1975); });
t('หักเหมา 60% เมื่อค่าใช้จ่ายจริงน้อยกว่า', function () {
  var r = MM.incomeTax(1000000, 500000);
  near(r.deduction, 600000); assert.ok(!r.useActual); near(r.net, 340000); near(r.tax, 7500 + 4000);
});
t('หักตามจริงเมื่อมากกว่า 60%', function () {
  var r = MM.incomeTax(1000000, 800000);
  assert.ok(r.useActual); near(r.net, 140000); near(r.tax, 0);
});
t('VAT ที่รวมอยู่ในราคา 107 บาท = 7 บาท', function () { near(MM.vatPart(107), 7, 1e-9); });

// ---- ตรวจคำตอบ ----
t('ตรวจคำตอบยอมรับคอมมาและทศนิยม', function () {
  assert.ok(MM.checkAnswer({ answer: 1250, decimals: 0 }, '1,250'));
  assert.ok(!MM.checkAnswer({ answer: 1250, decimals: 0 }, '1251'));
  assert.ok(MM.checkAnswer({ answer: 45.8, decimals: 1 }, '45.8'));
  assert.ok(MM.checkAnswer({ answer: 6.54, decimals: 2 }, '6.54'));
  assert.ok(!MM.checkAnswer({ answer: 6.54, decimals: 2 }, '6.5'));
  assert.ok(!MM.checkAnswer({ answer: 6.54, decimals: 2 }, 'abc'));
});

// ---- จำลองทั้งเดือนและตรวจสมการบัญชี ----
function play(biz, loc, strategy, seed, loan) {
  var g = MM.createGame({ bizId: biz, locId: loc, loan: loan || 0, seed: seed });
  if (g.error) return { error: g.error };
  var st = g.state;
  var cash0 = st.cash, totalSetup = MM.setupCost(biz, loc);
  while (!st.finished) {
    MM.prepareDay(st);
    var d = strategy(st);
    var R = MM.runDay(st, d);
    MM.makeQuestions(st, R).forEach(function (q) {
      assert.ok(isFinite(q.answer), 'คำตอบโจทย์ ' + q.type + ' ไม่ใช่ตัวเลข');
      assert.ok(MM.checkAnswer(q, String(q.answer)), 'ตอบถูกแต่ระบบไม่รับ: ' + q.type);
      MM.recordAnswer(st, q, q.answer);
    });
  }
  return { st: st, s: MM.summary(st), setup: totalSetup, cash0: cash0 };
}

function smart(st) {
  var b = MM.BUSINESSES[st.bizId], t = st.today;
  var price = Math.round(b.refPrice * 1.0);
  var exp = MM.expectedDemand(st, price, 1, t.forecast);
  var helper = exp > b.capacity * 1.05;
  var cap = b.capacity * (helper ? MM.HELPER_BOOST : 1);
  var target = Math.min(exp, cap);
  return { buy: Math.max(0, Math.round(target - st.stockUnits)), price: price, ads: 1, helper: helper, app: false };
}
function naive(st) { var b = MM.BUSINESSES[st.bizId]; return { buy: 100, price: b.refPrice, ads: 0, helper: false, app: false }; }
function greedy(st) { var b = MM.BUSINESSES[st.bizId]; return { buy: 40, price: Math.round(b.refPrice * 1.6), ads: 0, helper: false, app: false }; }

var combos = [];
Object.keys(MM.BUSINESSES).forEach(function (b) { Object.keys(MM.LOCATIONS).forEach(function (l) { combos.push([b, l]); }); });

t('สมการบัญชี: กำไรสุทธิ = เงินสดเปลี่ยน + มัดจำ + อุปกรณ์ + สินค้าคงเหลือ − ค่าเสื่อม (ทุกธุรกิจ ทุกทำเล)', function () {
  combos.forEach(function (c) {
    [1, 2, 3].forEach(function (seed) {
      var r = play(c[0], c[1], smart, seed, 30000);
      var st = r.st, s = r.s;
      var lhs = st.cash - (MM.START_CASH + st.loan) + st.deposit + st.equipment + st.stockValue - s.depreciation;
      near(lhs, s.netProfit, 0.05, c.join('/') + ' seed ' + seed);
    });
  });
});

console.log('\nผลจำลอง 30 วัน (เฉลี่ย 20 seed) กำไรสุทธิ:');
combos.forEach(function (c) {
  var out = {};
  [['ฉลาด', smart], ['ซื้อ100ทุกวัน', naive], ['ตั้งราคาแพง', greedy]].forEach(function (p) {
    var sum = 0, n = 0, minC = Infinity;
    for (var seed = 1; seed <= 20; seed++) {
      var loan = c[1] === 'mall' ? 30000 : 0;
      var r = play(c[0], c[1], p[1], seed, loan);
      if (r.error) { out[p[0]] = r.error; return; }
      sum += r.s.netProfit; n++; minC = Math.min(minC, r.st.minCash);
    }
    out[p[0]] = Math.round(sum / n) + ' (เงินสดต่ำสุด ' + Math.round(minC) + ')';
  });
  console.log(' ', c.join('@'), JSON.stringify(out));
});

t('ทำเลห้างโดยไม่กู้ต้องเปิดร้านไม่ได้ (สอนเรื่องเงินมัดจำ)', function () {
  var g = MM.createGame({ bizId: 'noodle', locId: 'mall', loan: 0, seed: 1 });
  assert.ok(g.error);
});

t('รายงานภาษีคำนวณได้และ VAT ต้องจ่าย = ภาษีขาย − ภาษีซื้อ', function () {
  var r = play('tea', 'school', smart, 5, 0);
  var tr = MM.taxReport(r.st);
  near(tr.vatPayable, tr.outputVAT - tr.inputVAT, 0.02);
  near(tr.annualIncome, r.s.revenue * 12, 0.01);
  assert.ok(tr.incomeTax.tax >= 0);
});

console.log(fails ? '\n' + fails + ' การทดสอบไม่ผ่าน' : '\nผ่านทุกการทดสอบ');
process.exit(fails ? 1 : 0);
