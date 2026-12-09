/**
 * Math Market: ตลาดคณิตคิดกำไร — รับคะแนนจากเกมลง Google Sheets
 * วิธีใช้: ดู README.md หัวข้อ "เชื่อม Google Sheets"
 */
var SHEET_NAME = 'คะแนน';
var HEADERS = ['เวลา', 'ชื่อ', 'ชั้น', 'เลขที่', 'ธุรกิจ', 'ทำเล', 'เงินกู้',
  'รายได้', 'กำไรสุทธิ', 'ค่าใช้จ่ายแฝง', 'เงินสดสิ้นเดือน', 'ความมั่งคั่งสุทธิ',
  'ชื่อเสียง', 'ตอบถูก', 'จำนวนโจทย์', 'ทักษะที่ได้', 'คะแนนรวม'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents);
    var sh = getSheet_();
    sh.appendRow([new Date(), d.name, d.cls, d.no, d.business, d.location, d.loan,
      d.revenue, d.netProfit, d.hiddenCosts, d.cashEnd, d.netWorth,
      d.reputation, d.mathCorrect, d.mathTotal, d.skills, d.score]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('Math Market พร้อมรับคะแนนแล้ว');
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#ffd6e0');
    sh.setFrozenRows(1);
  }
  return sh;
}
