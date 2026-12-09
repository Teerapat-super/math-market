/* ==========================================================
   Math Market: ตลาดคณิตคิดกำไร — ตัวคำนวณหลัก (engine)
   แยกจากหน้าจอ เพื่อให้ทดสอบสูตรได้ด้วย Node.js
   ข้อมูลภาษีอ้างอิง (ตรวจสอบ ธ.ค. 2569):
   - VAT 7% (6.3% + ภาษีท้องถิ่น) ขยายถึง 30 ก.ย. 2570 (มติ ครม. 27 ก.ค. 2569)
   - ต้องจด VAT เมื่อรายรับเกิน 1.8 ล้านบาท/ปี ภายใน 30 วัน (กรมสรรพากร)
   - ภาษีเงินได้บุคคลธรรมดาขั้นบันได 0–35% เงินได้สุทธิ 150,000 แรกยกเว้น (rd.go.th)
   - เงินได้ 40(8) หักค่าใช้จ่ายเหมา 60% หรือตามจริง (เลือกแบบที่มากกว่า)
   - ค่าลดหย่อนส่วนตัว 60,000 บาท
   - ค่าแรงขั้นต่ำ กทม. 400 บาท/วัน (มีผล 1 ก.ค. 2568)
   ========================================================== */
(function (root) {
  'use strict';

  var VAT_RATE = 0.07;
  var VAT_THRESHOLD = 1800000;
  var PERSONAL_ALLOWANCE = 60000;
  var FLAT_EXPENSE_RATE = 0.60;
  var MIN_WAGE = 400;
  var START_CASH = 40000;
  var LOAN_MAX = 30000;
  var LOAN_RATE = 0.01;          // 1% ต่อเดือน (สมมติในเกม)
  var APP_FEE = 0.30;            // ค่าคอมมิชชันแอปส่งอาหาร (สมมติในเกม)
  var HELPER_BOOST = 1.6;
  var DEPRECIATION_MONTHS = 24;  // ค่าเสื่อมแบบเส้นตรง 2 ปี (อย่างง่าย)
  var TOTAL_DAYS = 30;
  var ADS = [
    { cost: 0, boost: 1.00, name: 'ไม่โฆษณา' },
    { cost: 150, boost: 1.15, name: 'แจกใบปลิว' },
    { cost: 400, boost: 1.30, name: 'โฆษณาออนไลน์' }
  ];

  var TAX_BRACKETS = [
    { upTo: 150000, rate: 0 },
    { upTo: 300000, rate: 0.05 },
    { upTo: 500000, rate: 0.10 },
    { upTo: 750000, rate: 0.15 },
    { upTo: 1000000, rate: 0.20 },
    { upTo: 2000000, rate: 0.25 },
    { upTo: 5000000, rate: 0.30 },
    { upTo: Infinity, rate: 0.35 }
  ];

  var BUSINESSES = {
    tea: {
      id: 'tea', name: 'ร้านชาไข่มุก', unit: 'แก้ว', emoji: '🧋',
      unitCost: 15, pack: 3, packName: 'แก้ว ฝา หลอด ถุง',
      refPrice: 40, appeal: 0.62, spoil: 0.5, capacity: 60,
      utilityPerDay: 60, utilityName: 'ค่าไฟ (เครื่องปั่น ตู้แช่)',
      equipment: 6000, equipmentName: 'เครื่องปั่น ถังชา ตู้แช่',
      weather: { sunny: 1.1, hot: 1.4, cloudy: 0.9, rain: 0.5 },
      color: '#f59e8b', desc: 'ขายดีวันร้อน แต่ไข่มุกค้างคืนเสียครึ่งหนึ่ง'
    },
    bread: {
      id: 'bread', name: 'ร้านขนมปังอบ', unit: 'ชิ้น', emoji: '🥐',
      unitCost: 9, pack: 1, packName: 'ถุงกระดาษ',
      refPrice: 25, appeal: 0.85, spoil: 0.8, capacity: 90,
      utilityPerDay: 110, utilityName: 'ค่าไฟเตาอบ',
      equipment: 9600, equipmentName: 'เตาอบ ตู้โชว์',
      weather: { sunny: 1.0, hot: 0.85, cloudy: 1.0, rain: 0.7 },
      color: '#f6c453', desc: 'ต้นทุนต่ำ ขายได้เยอะ แต่ค้างคืนเสียถึง 80%'
    },
    noodle: {
      id: 'noodle', name: 'ร้านก๋วยเตี๋ยว', unit: 'ชาม', emoji: '🍜',
      unitCost: 22, pack: 3, packName: 'ถ้วย ถุง ช้อนส้อม',
      refPrice: 50, appeal: 0.5, spoil: 0.25, capacity: 50,
      utilityPerDay: 100, utilityName: 'ค่าแก๊สหุงต้ม',
      equipment: 7200, equipmentName: 'รถเข็น หม้อต้ม ถังแก๊ส',
      weather: { sunny: 1.0, hot: 0.8, cloudy: 1.1, rain: 0.95 },
      color: '#7cc7a8', desc: 'กำไรต่อชามดี ของเก็บได้นาน วันฝนตกก็ยังขายได้'
    }
  };

  var LOCATIONS = {
    school: {
      id: 'school', name: 'หน้าโรงเรียน', emoji: '🏫', rent: 4000, depositMonths: 2,
      commonFee: 0, traffic: 100, weekday: 1.0, weekend: 0.3, covered: false,
      desc: 'วันเรียนคนเยอะ แต่เสาร์–อาทิตย์เงียบมาก'
    },
    market: {
      id: 'market', name: 'ตลาดนัดชุมชน', emoji: '⛺', rent: 3000, depositMonths: 1,
      commonFee: 300, traffic: 85, weekday: 0.8, weekend: 1.5, covered: false,
      desc: 'ค่าเช่าถูก วันหยุดคนแน่น มีค่าเก็บขยะ'
    },
    mall: {
      id: 'mall', name: 'ศูนย์การค้า', emoji: '🏬', rent: 12000, depositMonths: 3,
      commonFee: 1000, traffic: 170, weekday: 0.9, weekend: 1.4, covered: true,
      desc: 'คนเดินเยอะ ฝนไม่มีผล แต่ค่าเช่าและเงินมัดจำสูง'
    }
  };

  var WEATHER = {
    sunny: { name: 'แดดดี', icon: '☀️' },
    hot: { name: 'ร้อนจัด', icon: '🥵' },
    cloudy: { name: 'ครึ้มฟ้า', icon: '⛅' },
    rain: { name: 'ฝนตก', icon: '🌧️' }
  };
  var WEEKDAYS = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];

  var EVENTS = {
    priceUp: { title: 'วัตถุดิบขึ้นราคา 10%', text: 'ร้านส่งแจ้งว่าวัตถุดิบขึ้นราคา 10% เป็นเวลา 3 วัน', icon: '📈', days: 3 },
    competitor: { title: 'คู่แข่งเปิดร้านใกล้ ๆ', text: 'มีร้านคล้ายเรามาเปิดใกล้ ๆ ลูกค้าลดลง 20% เป็นเวลา 5 วัน', icon: '🏪', days: 5 },
    festival: { title: 'มีงานเทศกาล!', text: 'วันนี้มีงานในชุมชน ลูกค้าเพิ่มขึ้น 50%', icon: '🎉', days: 1 },
    repair: { title: 'อุปกรณ์เสีย', text: 'อุปกรณ์ในร้านเสีย ต้องจ่ายค่าซ่อม 800 บาททันที', icon: '🔧', days: 1, cost: 800 },
    viral: { title: 'รีวิวดีในโซเชียล', text: 'ลูกค้าโพสต์ชมร้าน ชื่อเสียงเพิ่มขึ้น 8 คะแนน', icon: '📱', days: 1, rep: 8 },
    powerOut: { title: 'ไฟดับครึ่งวัน', text: 'ไฟดับช่วงเช้า วันนี้ขายได้แค่ครึ่งวัน', icon: '🔌', days: 1 }
  };

  // ---------- ตัวช่วย ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function r2(x) { return Math.round(x * 100) / 100; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function vatPart(inclusive) { return inclusive * VAT_RATE / (1 + VAT_RATE); }

  // ---------- ค่าเริ่มต้นร้าน ----------
  function setupCost(bizId, locId) {
    var b = BUSINESSES[bizId], l = LOCATIONS[locId];
    var deposit = l.rent * l.depositMonths;
    var items = [
      { label: 'อุปกรณ์ร้าน (' + b.equipmentName + ')', amount: b.equipment, kind: 'asset' },
      { label: 'เงินมัดจำ ' + l.depositMonths + ' เดือน (ได้คืนเมื่อเลิกเช่า)', amount: deposit, kind: 'deposit' },
      { label: 'ค่าเช่าเดือนแรก (จ่ายล่วงหน้า)', amount: l.rent, kind: 'expense' }
    ];
    if (l.commonFee) items.push({ label: 'ค่าส่วนกลาง/ค่าขยะ เดือนแรก', amount: l.commonFee, kind: 'expense' });
    var total = items.reduce(function (s, i) { return s + i.amount; }, 0);
    return { items: items, total: total, deposit: deposit };
  }

  function createGame(opt) {
    var b = BUSINESSES[opt.bizId], l = LOCATIONS[opt.locId];
    if (!b || !l) throw new Error('ไม่พบธุรกิจหรือทำเล');
    var loan = clamp(Math.round(opt.loan || 0), 0, LOAN_MAX);
    var sc = setupCost(opt.bizId, opt.locId);
    var cash = START_CASH + loan - sc.total;
    if (cash < 0) return { error: 'เงินไม่พอเปิดร้าน ขาดอีก ' + (-cash) + ' บาท ลองกู้เงินเพิ่มหรือเลือกทำเลอื่น' };
    var st = {
      version: 1,
      player: { name: opt.name || '', cls: opt.cls || '', no: opt.no || '', avatar: opt.avatar || 'boy' },
      bizId: opt.bizId, locId: opt.locId,
      seed: opt.seed != null ? opt.seed : Math.floor(Math.random() * 1e9),
      day: 1, finished: false,
      cash: cash, loan: loan, deposit: sc.deposit, equipment: b.equipment,
      stockUnits: 0, stockValue: 0, rep: 50,
      utilitiesAccrued: 0, minCash: cash,
      totals: {
        revenue: 0, revenueShop: 0, revenueApp: 0, appFee: 0, purchases: 0, cogs: 0, spoilCost: 0,
        packaging: 0, ads: 0, wages: 0, utilities: 0, rent: l.rent, commonFee: l.commonFee,
        repairs: 0, interest: 0, inputVAT: r2(vatPart(b.equipment)), sold: 0, spoiledUnits: 0, lost: 0
      },
      effects: [], usedEvents: {}, log: [], answers: [], today: null, monthEnd: null
    };
    st.price = b.refPrice;
    return { state: st };
  }

  function hasEffect(st, type) {
    return st.effects.some(function (e) { return e.type === type && e.from <= st.day && e.until >= st.day; });
  }

  // ---------- ตอนเช้า: พยากรณ์อากาศ เหตุการณ์ ----------
  function prepareDay(st) {
    if (st.today && st.today.day === st.day) return st.today;
    var rng = mulberry32((st.seed * 31 + st.day * 7919) | 0);
    var r = rng(), actual;
    if (r < 0.35) actual = 'sunny'; else if (r < 0.60) actual = 'hot'; else if (r < 0.85) actual = 'cloudy'; else actual = 'rain';
    var forecast = actual;
    if (rng() < 0.2) {
      var others = ['sunny', 'hot', 'cloudy', 'rain'].filter(function (w) { return w !== actual; });
      forecast = others[Math.floor(rng() * others.length)];
    }
    var weekday = (st.day - 1) % 7;
    var ev = null;
    if (st.day >= 3 && st.day <= 28 && rng() < 0.3) {
      var keys = Object.keys(EVENTS).filter(function (k) {
        if (k === 'competitor' && st.usedEvents.competitor) return false;
        if (k === 'repair' && (st.usedEvents.repair || 0) >= 2) return false;
        if (k === 'priceUp' && hasEffect(st, 'priceUp')) return false;
        return true;
      });
      ev = keys[Math.floor(rng() * keys.length)];
    }
    var notes = [];
    if (ev) {
      st.usedEvents[ev] = (st.usedEvents[ev] || 0) + 1;
      var E = EVENTS[ev];
      st.effects.push({ type: ev, from: st.day, until: st.day + E.days - 1 });
      if (ev === 'repair') { st.cash -= E.cost; st.totals.repairs += E.cost; notes.push('จ่ายค่าซ่อม ' + E.cost + ' บาทแล้ว'); }
      if (ev === 'viral') { st.rep = clamp(st.rep + E.rep, 0, 100); st.maxRep = Math.max(st.maxRep || 0, st.rep); }
    }
    var b = BUSINESSES[st.bizId];
    var unitCost = r2(b.unitCost * (hasEffect(st, 'priceUp') ? 1.1 : 1));
    st.today = {
      day: st.day, weekday: weekday, weekend: weekday >= 5, weekdayName: WEEKDAYS[weekday],
      forecast: forecast, actual: actual, event: ev, unitCost: unitCost, notes: notes,
      noise: 0.85 + rng() * 0.3, appNoise: 0.85 + rng() * 0.3
    };
    st.minCash = Math.min(st.minCash, st.cash);
    return st.today;
  }

  function priceFactor(price, ref) {
    // ถูกกว่าราคาตลาด ลูกค้าเพิ่มช้า ๆ / แพงกว่าราคาตลาด ลูกค้าหนีเร็ว (มีร้านอื่นให้เลือก)
    var e = price <= ref ? 1.5 : 3.5;
    return clamp(Math.pow(ref / price, e), 0.03, 1.8);
  }

  function expectedDemand(st, price, adIdx, weatherKey) {
    var b = BUSINESSES[st.bizId], l = LOCATIONS[st.locId], t = st.today;
    var dayF = t.weekend ? l.weekend : l.weekday;
    var wf = b.weather[weatherKey];
    if (l.covered) wf = 1 + (wf - 1) * 0.4;
    var repF = 0.7 + 0.6 * st.rep / 100;
    var evF = 1;
    if (hasEffect(st, 'festival')) evF *= 1.5;
    if (hasEffect(st, 'competitor')) evF *= 0.8;
    return l.traffic * dayF * wf * b.appeal * priceFactor(price, b.refPrice) * repF * ADS[adIdx].boost * evF;
  }

  // ---------- เปิดร้าน 1 วัน ----------
  function runDay(st, d) {
    if (st.finished) throw new Error('จบเกมแล้ว');
    var t = prepareDay(st);
    var b = BUSINESSES[st.bizId];
    var price = Math.max(1, Math.round(d.price));
    var adIdx = clamp(d.ads | 0, 0, ADS.length - 1);
    var buy = Math.max(0, Math.floor(d.buy || 0));
    var maxBuy = Math.floor(Math.max(0, st.cash) / t.unitCost);
    if (buy > maxBuy) buy = maxBuy;
    var R = { day: st.day, weekdayName: t.weekdayName, forecast: t.forecast, weather: t.actual, event: t.event,
      price: price, buy: buy, unitCost: t.unitCost, ads: ADS[adIdx].cost, helper: !!d.helper, app: !!d.app,
      cashStart: st.cash, stockStart: st.stockUnits };

    var spend = r2(buy * t.unitCost);
    st.cash = r2(st.cash - spend);
    st.stockUnits += buy; st.stockValue = r2(st.stockValue + spend);
    st.totals.purchases = r2(st.totals.purchases + spend);
    st.totals.inputVAT = r2(st.totals.inputVAT + vatPart(spend));
    R.spend = spend; R.spendVAT = r2(vatPart(spend));

    st.cash -= R.ads; st.totals.ads += R.ads;
    var wage = R.helper ? MIN_WAGE : 0;
    st.cash -= wage; st.totals.wages += wage; R.wage = wage;

    var shopDemand = Math.round(expectedDemand(st, price, adIdx, t.actual) * t.noise);
    var appDemand = 0;
    if (R.app) appDemand = Math.round(shopDemand * 0.3 * (t.actual === 'rain' ? 1.5 : 1) * t.appNoise);
    var demand = shopDemand + appDemand;
    var cap = Math.floor(b.capacity * (R.helper ? HELPER_BOOST : 1) * (hasEffect(st, 'powerOut') ? 0.5 : 1));
    var sold = Math.min(demand, st.stockUnits, cap);
    var soldApp = demand > 0 ? Math.round(sold * appDemand / demand) : 0;
    var soldShop = sold - soldApp;
    R.demand = demand; R.capacity = cap; R.sold = sold; R.soldShop = soldShop; R.soldApp = soldApp;
    R.lost = demand - sold;
    R.lostReason = R.lost <= 0 ? '' : (sold === st.stockUnits ? 'ของหมด' : 'ทำไม่ทัน');

    R.revenueShop = soldShop * price; R.revenueApp = soldApp * price; R.revenue = R.revenueShop + R.revenueApp;
    R.appFee = r2(R.revenueApp * APP_FEE);
    R.packaging = sold * b.pack;
    st.cash = r2(st.cash + R.revenue - R.appFee - R.packaging);
    st.totals.inputVAT = r2(st.totals.inputVAT + vatPart(R.packaging));

    var avg = st.stockUnits > 0 ? st.stockValue / st.stockUnits : 0;
    R.cogs = r2(sold * avg);
    st.stockUnits -= sold; st.stockValue = r2(st.stockValue - R.cogs);
    if (st.stockUnits === 0) st.stockValue = 0;

    R.leftover = st.stockUnits;
    R.spoiled = Math.round(st.stockUnits * b.spoil);
    avg = st.stockUnits > 0 ? st.stockValue / st.stockUnits : 0;
    R.spoilCost = r2(R.spoiled * avg);
    st.stockUnits -= R.spoiled; st.stockValue = r2(st.stockValue - R.spoilCost);
    if (st.stockUnits === 0) st.stockValue = 0;
    R.stockEnd = st.stockUnits;

    st.utilitiesAccrued += b.utilityPerDay; R.utility = b.utilityPerDay;

    // ชื่อเสียง
    var dRep = 0, repNotes = [];
    if (demand > 0 && R.lost > 0.2 * demand) { dRep -= 3; repNotes.push('ลูกค้าผิดหวัง (' + R.lostReason + ')'); }
    if (price > 1.3 * b.refPrice) { dRep -= 3; repNotes.push('ลูกค้าบ่นว่าแพง'); }
    if (sold > 0 && R.lost <= 0.1 * demand) { dRep += 1; repNotes.push('ลูกค้าพอใจ'); }
    st.rep = clamp(st.rep + dRep, 0, 100); R.dRep = dRep; R.repNotes = repNotes; R.rep = st.rep;
    st.maxRep = Math.max(st.maxRep || 0, st.rep);

    // กำไรขั้นต้นของวัน (ยังไม่รวมค่าเช่า/ค่าน้ำไฟที่ยังไม่จ่าย)
    R.dayProfit = r2(R.revenue - R.appFee - R.cogs - R.spoilCost - R.packaging - R.ads - R.wage - R.utility);

    var T = st.totals;
    T.revenue += R.revenue; T.revenueShop += R.revenueShop; T.revenueApp += R.revenueApp;
    T.appFee = r2(T.appFee + R.appFee); T.cogs = r2(T.cogs + R.cogs); T.spoilCost = r2(T.spoilCost + R.spoilCost);
    T.packaging += R.packaging; T.sold += sold; T.spoiledUnits += R.spoiled; T.lost += R.lost;

    st.price = price;
    R.cashEnd = st.cash;
    st.minCash = Math.min(st.minCash, st.cash);
    st.log.push(R);
    st.today = null;

    if (st.day >= TOTAL_DAYS) {
      // สิ้นเดือน: บิลค่าน้ำไฟ ดอกเบี้ย
      var interest = r2(st.loan * LOAN_RATE);
      st.monthEnd = { utilities: st.utilitiesAccrued, interest: interest, cashBefore: st.cash };
      st.cash = r2(st.cash - st.utilitiesAccrued - interest);
      T.utilities = st.utilitiesAccrued; T.interest = interest;
      st.utilitiesAccrued = 0;
      st.monthEnd.cashAfter = st.cash;
      st.minCash = Math.min(st.minCash, st.cash);
      st.finished = true;
    } else {
      st.day += 1;
    }
    return R;
  }

  // ---------- งบกำไรขาดทุน ----------
  function summary(st) {
    var b = BUSINESSES[st.bizId], T = st.totals;
    var depreciation = r2(st.equipment / DEPRECIATION_MONTHS);
    var utilities = st.finished ? T.utilities : st.utilitiesAccrued;
    var interest = st.finished ? T.interest : r2(st.loan * LOAN_RATE);
    var grossProfit = r2(T.revenue - T.cogs - T.spoilCost);
    var expenses = [
      { key: 'packaging', label: 'บรรจุภัณฑ์ (' + b.packName + ')', amount: T.packaging, hidden: true },
      { key: 'appFee', label: 'ค่าคอมมิชชันแอปส่งอาหาร', amount: T.appFee, hidden: true },
      { key: 'rent', label: 'ค่าเช่าร้าน', amount: T.rent },
      { key: 'commonFee', label: 'ค่าส่วนกลาง/ค่าขยะ', amount: T.commonFee, hidden: true },
      { key: 'utilities', label: b.utilityName, amount: utilities, hidden: true },
      { key: 'wages', label: 'ค่าจ้างผู้ช่วย', amount: T.wages },
      { key: 'ads', label: 'ค่าโฆษณา', amount: T.ads },
      { key: 'repairs', label: 'ค่าซ่อม', amount: T.repairs, hidden: true },
      { key: 'depreciation', label: 'ค่าเสื่อมราคาอุปกรณ์', amount: depreciation, hidden: true },
      { key: 'interest', label: 'ดอกเบี้ยเงินกู้', amount: interest }
    ];
    var opex = r2(expenses.reduce(function (s, e) { return s + e.amount; }, 0));
    var hiddenTotal = r2(expenses.filter(function (e) { return e.hidden; }).reduce(function (s, e) { return s + e.amount; }, 0));
    var netProfit = r2(grossProfit - opex);
    var totalExpense = r2(T.cogs + T.spoilCost + opex);
    var netWorth = r2(st.cash + st.deposit + (st.equipment - depreciation) + st.stockValue - st.loan);
    return {
      revenue: T.revenue, revenueShop: T.revenueShop, revenueApp: T.revenueApp, cogs: T.cogs, spoilCost: T.spoilCost,
      grossProfit: grossProfit, expenses: expenses, opex: opex, hiddenTotal: hiddenTotal,
      netProfit: netProfit, totalExpense: totalExpense, depreciation: depreciation,
      inventory: st.stockValue, cash: st.cash, deposit: st.deposit, loan: st.loan,
      equipmentBook: r2(st.equipment - depreciation), netWorth: netWorth,
      sold: T.sold, spoiledUnits: T.spoiledUnits, lost: T.lost
    };
  }

  // ---------- ภาษีเงินได้ (ประมาณทั้งปี) ----------
  function bracketTax(net) {
    var tax = 0, lower = 0, rows = [];
    for (var i = 0; i < TAX_BRACKETS.length; i++) {
      var br = TAX_BRACKETS[i];
      if (net <= lower) break;
      var part = Math.min(net, br.upTo) - lower;
      var t = r2(part * br.rate);
      rows.push({ from: lower, to: Math.min(net, br.upTo), part: part, rate: br.rate, tax: t });
      tax += t; lower = br.upTo;
    }
    return { tax: r2(tax), rows: rows };
  }

  function incomeTax(annualIncome, annualActualExpense) {
    var flat = r2(annualIncome * FLAT_EXPENSE_RATE);
    var actual = r2(Math.max(0, annualActualExpense));
    var useActual = actual > flat;
    var deduction = useActual ? actual : flat;
    var net = Math.max(0, r2(annualIncome - deduction - PERSONAL_ALLOWANCE));
    var bt = bracketTax(net);
    return { income: annualIncome, flat: flat, actual: actual, useActual: useActual, deduction: deduction,
      allowance: PERSONAL_ALLOWANCE, net: net, tax: bt.tax, rows: bt.rows };
  }

  function taxReport(st) {
    var s = summary(st);
    var annualIncome = r2(s.revenue * 12);
    var it = incomeTax(annualIncome, s.totalExpense * 12);
    var outputVAT = r2(vatPart(s.revenue));
    var inputVAT = st.totals.inputVAT;
    return {
      annualIncome: annualIncome, mustRegisterVAT: annualIncome > VAT_THRESHOLD,
      branches3: r2(annualIncome * 3), mustRegister3: annualIncome * 3 > VAT_THRESHOLD,
      outputVAT: outputVAT, inputVAT: inputVAT, vatPayable: r2(outputVAT - inputVAT),
      incomeTax: it
    };
  }

  // ---------- โจทย์คณิตตอนเย็น ----------
  function fmt(n) { return Number(n).toLocaleString('th-TH', { maximumFractionDigits: 2 }); }

  function makeQuestions(st, R) {
    var b = BUSINESSES[st.bizId], l = LOCATIONS[st.locId];
    var rng = mulberry32((st.seed * 17 + R.day * 104729) | 0);
    var unitProfit = r2(R.price - R.unitCost - b.pack);
    var pool = [];
    if (R.sold > 0) pool.push({
      type: 'revenue', skill: 'การคูณ',
      text: 'วันนี้ขายได้ ' + R.sold + ' ' + b.unit + ' ' + b.unit + 'ละ ' + R.price + ' บาท รายได้จากการขายวันนี้กี่บาท?',
      answer: R.revenue, decimals: 0,
      steps: ['รายได้ = จำนวนที่ขายได้ × ราคาต่อหน่วย', '= ' + R.sold + ' × ' + R.price, '= ' + fmt(R.revenue) + ' บาท']
    });
    pool.push({
      type: 'unitProfit', skill: 'การลบทศนิยม',
      text: 'ต้นทุนวัตถุดิบ ' + b.unit + 'ละ ' + R.unitCost + ' บาท ค่าบรรจุภัณฑ์ ' + b.pack + ' บาท ขาย ' + R.price + ' บาท กำไรต่อ' + b.unit + 'กี่บาท?',
      answer: unitProfit, decimals: 2,
      steps: ['กำไรต่อหน่วย = ราคาขาย − ต้นทุนวัตถุดิบ − บรรจุภัณฑ์', '= ' + R.price + ' − ' + R.unitCost + ' − ' + b.pack, '= ' + fmt(unitProfit) + ' บาท']
    });
    if (unitProfit > 0) {
      var pct = Math.round(unitProfit / R.price * 1000) / 10;
      pool.push({
        type: 'marginPct', skill: 'ร้อยละ',
        text: 'กำไรต่อ' + b.unit + ' ' + fmt(unitProfit) + ' บาท จากราคาขาย ' + R.price + ' บาท คิดเป็นร้อยละเท่าไรของราคาขาย? (ตอบทศนิยม 1 ตำแหน่ง)',
        answer: pct, decimals: 1,
        steps: ['ร้อยละของกำไร = กำไร ÷ ราคาขาย × 100', '= ' + fmt(unitProfit) + ' ÷ ' + R.price + ' × 100', '≈ ' + pct + '%']
      });
      var be = Math.ceil(l.rent / unitProfit);
      pool.push({
        type: 'breakEven', skill: 'จุดคุ้มทุน',
        text: 'ค่าเช่าเดือนละ ' + fmt(l.rent) + ' บาท ถ้ากำไรต่อ' + b.unit + ' ' + fmt(unitProfit) + ' บาท ต้องขายอย่างน้อยกี่' + b.unit + 'ต่อเดือนจึงพอจ่ายค่าเช่า? (ปัดขึ้นเป็นจำนวนเต็ม)',
        answer: be, decimals: 0,
        steps: ['จำนวนที่ต้องขาย = ค่าเช่า ÷ กำไรต่อหน่วย', '= ' + fmt(l.rent) + ' ÷ ' + fmt(unitProfit) + ' ≈ ' + fmt(r2(l.rent / unitProfit)), 'ต้องขายเป็นจำนวนเต็มและต้องพอจ่าย จึงปัดขึ้น = ' + be + ' ' + b.unit]
      });
    }
    if (R.spend > 0) {
      var v = r2(vatPart(R.spend));
      pool.push({
        type: 'vat', skill: 'ภาษีมูลค่าเพิ่ม',
        text: 'เช้านี้จ่ายค่าวัตถุดิบ ' + fmt(R.spend) + ' บาท (ราคารวม VAT 7% แล้ว) ในนั้นเป็น VAT กี่บาท? (ตอบทศนิยม 2 ตำแหน่ง)',
        answer: v, decimals: 2,
        steps: ['ราคารวม VAT = ราคาก่อน VAT × 107/100', 'ดังนั้น VAT = ราคารวม × 7 ÷ 107', '= ' + fmt(R.spend) + ' × 7 ÷ 107 ≈ ' + v.toFixed(2) + ' บาท']
      });
      var pre = r2(R.spend * 100 / 107);
      pool.push({
        type: 'preVat', skill: 'ภาษีมูลค่าเพิ่ม',
        text: 'ค่าวัตถุดิบ ' + fmt(R.spend) + ' บาท รวม VAT 7% แล้ว ราคาก่อน VAT เท่ากับกี่บาท? (ตอบทศนิยม 2 ตำแหน่ง)',
        answer: pre, decimals: 2,
        steps: ['ราคาก่อน VAT = ราคารวม × 100 ÷ 107', '= ' + fmt(R.spend) + ' × 100 ÷ 107', '≈ ' + pre.toFixed(2) + ' บาท']
      });
    }
    if (R.leftover > 0) pool.push({
      type: 'spoil', skill: 'ร้อยละ',
      text: 'ปิดร้านแล้วเหลือของ ' + R.leftover + ' ' + b.unit + ' ข้ามคืนจะเสีย ' + Math.round(b.spoil * 100) + '% จะเสียกี่' + b.unit + '? (ปัดเป็นจำนวนเต็มที่ใกล้ที่สุด)',
      answer: R.spoiled, decimals: 0,
      steps: ['ของเสีย = ของเหลือ × ' + Math.round(b.spoil * 100) + ' ÷ 100', '= ' + R.leftover + ' × ' + Math.round(b.spoil * 100) + ' ÷ 100 = ' + fmt(R.leftover * b.spoil), 'ปัดเศษ = ' + R.spoiled + ' ' + b.unit]
    });
    if (R.revenueApp > 0) pool.push({
      type: 'appFee', skill: 'ร้อยละ',
      text: 'ขายผ่านแอปได้ ' + fmt(R.revenueApp) + ' บาท แอปหักค่าคอมมิชชัน 30% ร้านได้เงินจริงกี่บาท?',
      answer: r2(R.revenueApp - R.appFee), decimals: 2,
      steps: ['ค่าคอม = ' + fmt(R.revenueApp) + ' × 30 ÷ 100 = ' + fmt(R.appFee), 'เงินเข้าร้าน = ' + fmt(R.revenueApp) + ' − ' + fmt(R.appFee) + ' = ' + fmt(r2(R.revenueApp - R.appFee)) + ' บาท']
    });
    if (R.demand > 0 && R.sold > 0) {
      var sp = Math.round(R.sold / R.demand * 1000) / 10;
      pool.push({
        type: 'servePct', skill: 'อัตราส่วนและร้อยละ',
        text: 'วันนี้มีลูกค้าอยากซื้อ ' + R.demand + ' คน ร้านขายได้ ' + R.sold + ' ' + b.unit + ' ขายได้คิดเป็นร้อยละเท่าไรของความต้องการ? (ทศนิยม 1 ตำแหน่ง)',
        answer: sp, decimals: 1,
        steps: ['ร้อยละ = ขายได้ ÷ ความต้องการ × 100', '= ' + R.sold + ' ÷ ' + R.demand + ' × 100', '≈ ' + sp + '%']
      });
    }
    if (st.loan > 0) {
      var it = r2(st.loan * LOAN_RATE);
      pool.push({
        type: 'interest', skill: 'ดอกเบี้ย',
        text: 'กู้เงิน ' + fmt(st.loan) + ' บาท ดอกเบี้ย 1% ต่อเดือน ครบ 1 เดือนต้องจ่ายดอกเบี้ยกี่บาท?',
        answer: it, decimals: 2,
        steps: ['ดอกเบี้ย = เงินต้น × อัตรา × เวลา', '= ' + fmt(st.loan) + ' × 1/100 × 1', '= ' + fmt(it) + ' บาท']
      });
    }
    // ช่วงแรกเน้นโจทย์ง่าย
    var easy = ['revenue', 'unitProfit', 'spoil'];
    if (R.day <= 3) {
      var e = pool.filter(function (q) { return easy.indexOf(q.type) >= 0; });
      if (e.length >= 2) pool = e;
    }
    var picked = [];
    while (picked.length < 2 && pool.length) {
      var i = Math.floor(rng() * pool.length);
      picked.push(pool.splice(i, 1)[0]);
    }
    picked.forEach(function (q, k) { q.id = R.day + '-' + k; q.bonus = k === 1; });
    return picked;
  }

  function parseNum(s) {
    if (typeof s === 'number') return s;
    s = String(s || '').replace(/[,\s฿บาท%]/g, '');
    if (!/^-?\d*\.?\d+$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function checkAnswer(q, input) {
    var v = parseNum(input);
    if (isNaN(v)) return false;
    var tol = q.decimals === 0 ? 0.001 : q.decimals === 1 ? 0.051 : 0.0051;
    return Math.abs(v - q.answer) <= tol;
  }

  function recordAnswer(st, q, input) {
    var ok = checkAnswer(q, input);
    st.answers.push({ id: q.id, type: q.type, ok: ok, bonus: !!q.bonus });
    if (ok) st.rep = clamp(st.rep + (q.bonus ? 2 : 3), 0, 100);
    st.maxRep = Math.max(st.maxRep || 0, st.rep);
    return ok;
  }

  // ---------- ทักษะผู้ประกอบการ (เหรียญตรา) ----------
  var SKILLS = [
    { id: 'pricing', icon: '🏷️', name: 'นักตั้งราคา', how: 'กำไรต่อหน่วยไม่น้อยกว่า 40% ของราคาขาย และขายได้อย่างน้อย 20 หน่วย ครบ 5 วัน', learn: 'ราคาสูงไปลูกค้าหนี ต่ำไปไม่มีกำไร ต้องหาจุดที่พอดี' },
    { id: 'inventory', icon: '📦', name: 'นักบริหารสต็อก', how: 'ของเสียไม่เกิน 10% และขายได้อย่างน้อย 20 หน่วย ครบ 5 วัน', learn: 'ซื้อของให้พอดีกับยอดขาย ดูพยากรณ์อากาศและวันในสัปดาห์' },
    { id: 'breakEven', icon: '⚖️', name: 'นักคิดจุดคุ้มทุน', how: 'ตอบโจทย์จุดคุ้มทุนถูก', learn: 'รู้ว่าต้องขายเท่าไรจึงไม่ขาดทุน' },
    { id: 'service', icon: '💖', name: 'ใจบริการ', how: 'ชื่อเสียงร้านถึง 80 คะแนน', learn: 'ลูกค้าพอใจ ของไม่ขาด ราคายุติธรรม จะกลับมาซื้ออีก' },
    { id: 'cash', icon: '💰', name: 'นักบริหารเงินสด', how: 'เงินสดไม่ต่ำกว่า 2,000 บาทตลอดเดือน (รวมวันจ่ายบิล)', learn: 'กำไรบนกระดาษไม่เท่ากับเงินในมือ ต้องกันเงินไว้จ่ายบิล' },
    { id: 'tax', icon: '🧾', name: 'นักวางแผนภาษี', how: 'ตอบโจทย์ภาษีท้ายเกมถูก', learn: 'เข้าใจ VAT และภาษีเงินได้ วางแผนก่อนถูกเรียกเก็บ' },
    { id: 'mathStar', icon: '⭐', name: 'ดาวคณิตร้านค้า', how: 'ตอบโจทย์คณิตถูกอย่างน้อย 20 ข้อ', learn: 'คิดเลขแม่น ตัดสินใจธุรกิจได้ถูก' },
    { id: 'leader', icon: '🤝', name: 'ผู้นำทีม', how: 'จ้างผู้ช่วยแล้วขายได้เกินกำลังที่ทำคนเดียวได้ 3 วัน', learn: 'จ้างคนเมื่อคุ้มค่าจ้าง ไม่ใช่จ้างทุกวัน' }
  ];

  function evaluateSkills(st, extra) {
    var b = BUSINESSES[st.bizId];
    var got = {};
    var pricingDays = 0, invDays = 0, leaderDays = 0;
    st.log.forEach(function (R) {
      var up = R.price - R.unitCost - b.pack;
      if (R.sold >= 20 && up / R.price >= 0.4) pricingDays++;
      if (R.sold >= 20 && R.spoiled <= 0.1 * (R.sold + R.spoiled)) invDays++;
      if (R.helper && R.sold > b.capacity) leaderDays++;
    });
    if (pricingDays >= 5) got.pricing = true;
    if (invDays >= 5) got.inventory = true;
    if (leaderDays >= 3) got.leader = true;
    if (st.answers.some(function (a) { return a.type === 'breakEven' && a.ok; })) got.breakEven = true;
    if (st.maxRep >= 80 || st.rep >= 80) got.service = true;
    if (st.finished && st.minCash >= 2000) got.cash = true;
    if (st.answers.some(function (a) { return a.type === 'finalTax' && a.ok; })) got.tax = true;
    var correct = st.answers.filter(function (a) { return a.ok; }).length;
    if (correct >= 20) got.mathStar = true;
    return { got: got, progress: { pricingDays: pricingDays, invDays: invDays, leaderDays: leaderDays, correct: correct } };
  }

  function finalScore(st) {
    var s = summary(st);
    var profitPts = clamp(Math.round((s.netProfit + 10000) / 25000 * 40), 0, 40);
    var total = st.answers.length, correct = st.answers.filter(function (a) { return a.ok; }).length;
    var mathPts = total ? Math.round(correct / total * 40) : 0;
    var sk = evaluateSkills(st);
    var n = Object.keys(sk.got).length;
    var skillPts = Math.round(n / SKILLS.length * 20);
    return { profitPts: profitPts, mathPts: mathPts, skillPts: skillPts, total: profitPts + mathPts + skillPts,
      correct: correct, answered: total, skills: n };
  }

  var API = {
    VAT_RATE: VAT_RATE, VAT_THRESHOLD: VAT_THRESHOLD, PERSONAL_ALLOWANCE: PERSONAL_ALLOWANCE,
    FLAT_EXPENSE_RATE: FLAT_EXPENSE_RATE, MIN_WAGE: MIN_WAGE, START_CASH: START_CASH, LOAN_MAX: LOAN_MAX,
    LOAN_RATE: LOAN_RATE, APP_FEE: APP_FEE, HELPER_BOOST: HELPER_BOOST, TOTAL_DAYS: TOTAL_DAYS,
    DEPRECIATION_MONTHS: DEPRECIATION_MONTHS, ADS: ADS, TAX_BRACKETS: TAX_BRACKETS,
    BUSINESSES: BUSINESSES, LOCATIONS: LOCATIONS, WEATHER: WEATHER, EVENTS: EVENTS, WEEKDAYS: WEEKDAYS, SKILLS: SKILLS,
    setupCost: setupCost, createGame: createGame, prepareDay: prepareDay, runDay: runDay, expectedDemand: expectedDemand, priceFactor: priceFactor,
    summary: summary, incomeTax: incomeTax, bracketTax: bracketTax, taxReport: taxReport,
    makeQuestions: makeQuestions, checkAnswer: checkAnswer, recordAnswer: recordAnswer, parseNum: parseNum,
    evaluateSkills: evaluateSkills, finalScore: finalScore, vatPart: vatPart, r2: r2, fmt: fmt, hasEffect: hasEffect
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.MM = API;
})(this);
