/*
 * 본당의 날 출석체크 — 구글 Apps Script 서버
 * 저장 위치: 이 스크립트가 붙은 구글 시트 (탭: 설정·명단·프로그램·출석·추첨)
 * 처음 한 번: 편집기에서 setup 실행 → 행사 코드·관리자 비밀번호가 '설정' 탭에 생깁니다.
 * 배포: 배포 > 새 배포 > 웹 앱, 실행 사용자 '나', 액세스 '모든 사용자'.
 * 공통 로직은 logic.gs (web/logic.js 와 같은 내용).
 */

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

function sheet_(key) {
  var name = PD.SHEET_NAMES[key];
  var sh = ss_().getSheetByName(name);
  if (!sh) {
    sh = ss_().insertSheet(name);
    sh.getRange(1, 1, 1, PD.HEAD[key].length).setValues([PD.HEAD[key]]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('A:Z').setNumberFormat('@');
  }
  return sh;
}

var SheetDB = {
  rows: function (key) {
    var sh = sheet_(key), n = sh.getLastRow() - 1, w = PD.HEAD[key].length;
    if (n <= 0) return [];
    return sh.getRange(2, 1, n, w).getDisplayValues();
  },
  append: function (key, row) {
    var sh = sheet_(key);
    sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row.map(String)]);
  },
  replaceAll: function (key, rows) {
    var sh = sheet_(key), w = PD.HEAD[key].length, last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, w).clearContent();
    if (rows.length) {
      sh.getRange(2, 1, rows.length, w).setNumberFormat('@')
        .setValues(rows.map(function (r) { var o = []; for (var i = 0; i < w; i++) o.push(r[i] == null ? '' : String(r[i])); return o; }));
    }
  },
  deleteWhere: function (key, fn) {
    var sh = sheet_(key), rows = this.rows(key), removed = 0;
    for (var i = rows.length - 1; i >= 0; i--) {
      if (fn(rows[i])) { sh.deleteRow(i + 2); removed++; }
    }
    return removed;
  }
};

function setup() {
  Object.keys(PD.SHEET_NAMES).forEach(sheet_);
  if (!SheetDB.rows('settings').length) SheetDB.replaceAll('settings', PD.defaultSettingsRows(new Date()));
  var d = ss_().getSheetByName('Sheet1') || ss_().getSheetByName('시트1');
  if (d && ss_().getSheets().length > 1 && d.getLastRow() === 0) ss_().deleteSheet(d);
  var st = {};
  SheetDB.rows('settings').forEach(function (r) { st[r[0]] = r[1]; });
  Logger.log('행사 코드: ' + st.eventCode + ' / 관리자 비밀번호: ' + st.adminPin);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() { return json_({ ok: true, app: '본당의 날 출석체크' }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var writes = { check: 1, self: 1, cancel: 1, draw: 1, resetDraws: 1, saveSettings: 1, savePrograms: 1, saveRoster: 1 };
    if (writes[req.action]) lock.waitLock(20000);
    var data = PD.handle(SheetDB, req, new Date());
    return json_({ ok: true, data: data });
  } catch (err) {
    return json_({ ok: false, error: err && err.userFacing ? err.message : ('서버 오류: ' + (err && err.message || err)) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}
