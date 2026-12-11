/**
 * 앱 관리실: 지금·앞으로 모든 앱을 한 화면에서 보고 처리
 * - 앱 목록은 데이터 시트의 '앱목록' 탭 한 줄 = 앱 하나 (화면의 '앱 추가'로 줄이 생김)
 * - 숫자 출처: 구글 애널리틱스(방문), 애플 공개 조회(버전·평점), 앱 데이터 시트(가입·사용·결제·환불요청)
 * - 이 파일에는 시트 주소·키를 적지 않는다 (앱목록 탭과 스크립트 속성에만 있음)
 */

var AA_HEAD = ['앱', '검색어', '글자', '색', '플랫폼', '웹주소', 'GA이름', '애플ID', '구글패키지', '데이터', '상태메모', '켜기'];
var AA_APPLE_ARTIST = '6777056871';
var AA_COLORS = ['#6a43c9', '#e8665a', '#2f8f9d', '#3f8f5a', '#5b6fc2', '#c2577a', '#e8902a', '#2a7fb8', '#8a6d3b', '#b0469b'];

function aaSheet_() {
  var ss = dataSS_(), sh = ss.getSheetByName('앱목록');
  if (!sh) {
    sh = ss.insertSheet('앱목록');
    sh.appendRow(AA_HEAD);
    sh.setFrozenRows(1);
  }
  return sh;
}

function aaApps_() {
  var sh = aaSheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, AA_HEAD.length).getDisplayValues().map(function (r, i) {
    return { row: i + 2, name: r[0], kw: r[1] || r[0], ch: r[2] || String(r[0]).charAt(0), color: r[3] || AA_COLORS[i % AA_COLORS.length],
      plat: r[4], web: r[5], ga: r[6], apple: r[7], play: r[8], data: r[9], memo: r[10], on: r[11] !== '끔' };
  }).filter(function (a) { return a.name && a.on; });
}

/* ---------- 바깥 데이터 ---------- */
function aaAppleList_() {
  var c = CacheService.getScriptCache(), hit = c.get('aa_apple');
  if (hit) return JSON.parse(hit);
  var out = [];
  try {
    var r = UrlFetchApp.fetch('https://itunes.apple.com/lookup?id=' + AA_APPLE_ARTIST + '&entity=software&country=kr&limit=200', { muteHttpExceptions: true });
    JSON.parse(r.getContentText()).results.forEach(function (x) {
      if (x.wrapperType !== 'software') return;
      out.push({ id: String(x.trackId), name: x.trackName, ver: x.version, rating: x.averageUserRating || 0, cnt: x.userRatingCount || 0,
        icon: x.artworkUrl100 || '', url: x.trackViewUrl || '', rel: String(x.currentVersionReleaseDate || '').slice(0, 10) });
    });
    c.put('aa_apple', JSON.stringify(out), 6 * 3600);
  } catch (e) {}
  return out;
}

function aaNum_(v) { var n = Number(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; }
function aaDay_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var m = String(v || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
}
function aaTime_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'MM-dd HH:mm');
  var m = String(v || '').match(/\d{4}-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})/);
  return m ? ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2) + ' ' + ('0' + m[3]).slice(-2) + ':' + m[4] : String(v || '');
}
function aaMask_(e) {
  e = String(e || ''); var at = e.indexOf('@');
  if (at < 0) return e ? e.slice(0, 3) + '***' : '';
  return e.slice(0, Math.min(2, at)) + '***' + e.slice(at);
}
function aaRows_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return { head: sh ? sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getDisplayValues()[0] : [], rows: [], sh: sh };
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  return { head: v[0].map(String), rows: v.slice(1), sh: sh };
}
function aaCol_(t, name) { return t.head.indexOf(name); }

/** 워나스타형 데이터 시트(계정·결제·환불요청·구독·생성기록 탭) 읽기 */
function aaReadData_(id, days) {
  var ss = SpreadsheetApp.openById(id), today = days[days.length - 1], yest = days[days.length - 2];
  var o = { signups: { today: 0, yest: 0, week: 0, total: 0 }, paid: { today: 0, cnt: 0, week: 0, days: {} }, use: { today: 0 },
    refunds: [], subs: [], users: [], pays: [] };
  var acc = aaRows_(ss, '계정'), ce = aaCol_(acc, '이메일'), cj = aaCol_(acc, '가입');
  acc.rows.forEach(function (r) {
    var d = aaDay_(r[cj]); o.signups.total++;
    if (d === today) o.signups.today++; if (d === yest) o.signups.yest++; if (days.indexOf(d) >= 0) o.signups.week++;
  });
  o.users = acc.rows.slice(-30).reverse().map(function (r) { return { email: aaMask_(r[ce]), at: aaTime_(r[cj]) }; });
  var cu = aaRows_(ss, '고객'), cl = aaCol_(cu, '마지막사용');
  o.active = { today: 0, yest: 0 };
  if (cl >= 0) cu.rows.forEach(function (r) { var d = aaDay_(r[cl]); if (d === today) o.active.today++; else if (d === yest) o.active.yest++; });
  var pay = aaRows_(ss, '결제'), pt = aaCol_(pay, '시각'), pp = aaCol_(pay, '상품'), pa = aaCol_(pay, '금액'), ps = aaCol_(pay, '상태'), pm = aaCol_(pay, '수단'), pn = aaCol_(pay, '결제번호');
  pay.rows.forEach(function (r) {
    var d = aaDay_(r[pt]), amt = String(r[pa]), krw = /^[\d,.\s]+$/.test(amt) ? aaNum_(amt) : 0, sign = String(r[ps]) === '취소' ? -1 : 1;
    if (days.indexOf(d) >= 0) { o.paid.days[d] = (o.paid.days[d] || 0) + sign * krw; o.paid.week += sign * krw; }
    if (d === today) { o.paid.today += sign * krw; if (sign > 0) o.paid.cnt++; }
  });
  o.pays = pay.rows.slice(-30).reverse().map(function (r) {
    var via = String(r[pm]), id = String(r[pn]);
    return { at: aaTime_(r[pt]), plan: String(r[pp]), amt: String(r[pa]), state: String(r[ps]),
      via: /^(apple|google|paddle)$/.test(via) ? via : id.indexOf('rc:') === 0 ? 'paddle' : '페이앱' };
  });
  var rf = aaRows_(ss, '환불요청');
  rf.rows.forEach(function (r, i) {
    o.refunds.push({ row: i + 2, at: aaTime_(r[0]), who: String(r[1]), id: String(r[2]), plan: String(r[3]), amt: String(r[4]),
      left: String(r[5]), why: String(r[6]), detail: String(r[7]), state: String(r[8] || '접수'), done: String(r[10] || '') });
  });
  var sb = aaRows_(ss, '구독');
  sb.rows.forEach(function (r, i) {
    o.subs.push({ row: i + 2, no: String(r[0]), plan: String(r[2]), amt: String(r[3]), state: String(r[7]), via: (/^(apple|google):/.exec(String(r[0])) || [, '페이앱'])[1] });
  });
  var lg = aaRows_(ss, '생성기록');
  lg.rows.forEach(function (r) { if (aaDay_(r[0]) === today && String(r[6]).indexOf('실패') !== 0) o.use.today++; });
  return o;
}

/* ---------- 화면용 묶음 ---------- */
function getAppAdmin(force) {
  var c = CacheService.getScriptCache();
  if (!force) { var hit = c.get('aa_all'); if (hit) return JSON.parse(hit); }
  var days = [];
  for (var i = 6; i >= 0; i--) days.push(Utilities.formatDate(new Date(Date.now() - i * 864e5), TZ, 'yyyy-MM-dd'));
  var apps = aaApps_(), apple = aaAppleList_(), used = {};
  var visits = safe_(function () { return getVisits(!!force); }, { sites: [] });
  var out = { at: now_(), days: days.map(function (d) { return d.slice(5).replace('-', '/'); }), apps: [], inbox: [], newApple: [], errs: [],
    kpi: { visit: 0, visitY: 0, sign: 0, signY: 0, paid: 0, payCnt: 0, use: 0, todo: 0, refundOpen: 0 } };
  apps.forEach(function (a) {
    var x = { name: a.name, ch: a.ch, color: a.color, plat: a.plat, web: a.web, memo: a.memo, row: a.row, hasData: !!a.data,
      visit: null, visitY: null, vdays: [], sign: null, paid: null, pdays: [], use: null, ver: '', rating: 0, rcnt: 0, icon: '', storeUrl: '', play: a.play };
    var kws = String(a.kw).split(',').map(function (s) { return s.trim(); }).filter(String);
    var ap = apple.filter(function (p) { return !used[p.id] && (a.apple ? p.id === String(a.apple) : kws.some(function (k) { return String(p.name).toLowerCase().indexOf(k.toLowerCase()) >= 0; })); })[0];
    if (ap) { used[ap.id] = 1; x.ver = ap.ver; x.rating = ap.rating; x.rcnt = ap.cnt; x.icon = ap.icon; x.storeUrl = ap.url; x.rel = ap.rel; }
    if (a.ga) {
      var keys = a.ga.split(',').map(function (s) { return s.trim(); }).filter(String);
      (visits.sites || []).forEach(function (s) {
        if (keys.some(function (k) { return s.name === k || s.name.indexOf(k) >= 0; })) {
          x.visit = (x.visit || 0) + s.today; x.visitY = (x.visitY || 0) + s.yest;
          var dd = s.days.slice(1); x.vdays = dd.map(function (d, k) { return (x.vdays[k] || 0) + d.u; });
        }
      });
    }
    if (a.data) {
      try {
        var d = aaReadData_(a.data.replace(/^ws:/, ''), days);
        x.sign = d.signups.today; x.signY = d.signups.yest; x.signTotal = d.signups.total; x.paid = d.paid.today; x.payCnt = d.paid.cnt; x.use = d.use.today;
        if (x.visit == null) { x.visit = d.active.today; x.visitY = d.active.yest; x.visitSrc = '앱 사용자'; }
        x.pdays = days.map(function (k) { return d.paid.days[k] || 0; });
        d.refunds.forEach(function (r) {
          if (r.state === '접수') out.inbox.push({ kind: 'refund', app: a.name, ch: x.ch, color: x.color, row: r.row, id: r.id, plan: r.plan, amt: r.amt, left: r.left, why: r.why, detail: r.detail, who: r.who, at: r.at });
        });
        d.subs.forEach(function (s) {
          if (s.state === '해지요청' && s.via === '페이앱') out.inbox.push({ kind: 'sub', app: a.name, ch: x.ch, color: x.color, row: s.row, no: s.no, plan: s.plan, amt: s.amt });
        });
      } catch (e) { out.errs.push(a.name + ' 데이터: ' + String((e && e.message) || e).slice(0, 80)); }
    }
    if (/오류|반려|막힘/.test(a.memo || '')) out.inbox.push({ kind: 'alert', app: a.name, ch: x.ch, color: x.color, text: a.memo });
    var k = out.kpi;
    k.visit += x.visit || 0; k.visitY += x.visitY || 0; k.sign += x.sign || 0; k.signY += x.signY || 0; k.paid += x.paid || 0; k.payCnt += x.payCnt || 0; k.use += x.use || 0;
    out.apps.push(x);
  });
  out.kpi.todo = out.inbox.length;
  out.kpi.refundOpen = out.inbox.filter(function (i) { return i.kind === 'refund'; }).length;
  out.newApple = apple.filter(function (p) { return !used[p.id]; }).map(function (p) { return { id: p.id, name: p.name, icon: p.icon }; });
  c.put('aa_all', JSON.stringify(out), 600);
  return out;
}

/** 앱 하나 자세히: 가입자·결제·환불·구독 목록 */
function getAppDetail(name) {
  var a = aaApps_().filter(function (x) { return x.name === name; })[0];
  if (!a) throw new Error('앱을 찾지 못했어요.');
  if (!a.data) return { name: name, noData: true };
  var days = [];
  for (var i = 6; i >= 0; i--) days.push(Utilities.formatDate(new Date(Date.now() - i * 864e5), TZ, 'yyyy-MM-dd'));
  var d = aaReadData_(a.data.replace(/^ws:/, ''), days);
  return { name: name, users: d.users, pays: d.pays, refunds: d.refunds.slice(-30).reverse(), subs: d.subs.slice(-30).reverse(), signTotal: d.signups.total, signWeek: d.signups.week };
}

/** 환불 요청 승인·거절: 시트 상태를 바꾸고 처리 기록을 남긴다 (실제 돈 환불은 결제사 연결 후 여기서 같이 처리) */
function decideRefund(app, row, id, action, memo) {
  if (action !== '승인' && action !== '거절') throw new Error('승인 또는 거절만 할 수 있어요.');
  var a = aaApps_().filter(function (x) { return x.name === app; })[0];
  if (!a || !a.data) throw new Error('앱 데이터를 찾지 못했어요.');
  var sh = SpreadsheetApp.openById(a.data.replace(/^ws:/, '')).getSheetByName('환불요청');
  if (!sh || row < 2 || row > sh.getLastRow()) throw new Error('요청을 찾지 못했어요. 새로고침해 주세요.');
  var cur = sh.getRange(row, 1, 1, 10).getValues()[0];
  if (String(cur[2]) !== String(id)) throw new Error('요청 목록이 바뀌었어요. 새로고침해 주세요.');
  if (String(cur[8]) !== '접수' && String(cur[8]) !== '') throw new Error('이미 ' + cur[8] + ' 처리된 요청이에요.');
  if (!sh.getRange(1, 11).getValue()) sh.getRange(1, 11).setValue('처리');
  sh.getRange(row, 9).setValue(action);
  sh.getRange(row, 11).setValue(now_() + ' 대표 ' + action + (memo ? ' · ' + String(memo).slice(0, 200) : ''));
  CacheService.getScriptCache().remove('aa_all');
  return { ok: true, state: action };
}

/** 페이앱 구독 해지 요청을 '해지'로 표시 */
function markSubCancelled(app, row, no) {
  var a = aaApps_().filter(function (x) { return x.name === app; })[0];
  if (!a || !a.data) throw new Error('앱 데이터를 찾지 못했어요.');
  var sh = SpreadsheetApp.openById(a.data.replace(/^ws:/, '')).getSheetByName('구독');
  if (!sh || String(sh.getRange(row, 1).getValue()) !== String(no)) throw new Error('구독 목록이 바뀌었어요. 새로고침해 주세요.');
  sh.getRange(row, 8, 1, 2).setValues([['해지', now_()]]);
  CacheService.getScriptCache().remove('aa_all');
  return { ok: true };
}

/** 새 앱 추가: 이름 + (애플 주소·ID) + (구글 주소·패키지) + (웹 주소) */
function addApp(o) {
  o = o || {};
  var name = String(o.name || '').trim().slice(0, 40);
  if (!name) throw new Error('앱 이름을 적어 주세요.');
  if (aaApps_().some(function (x) { return x.name === name; })) throw new Error('이미 있는 이름이에요.');
  var apple = (String(o.apple || '').match(/(\d{6,})/) || [, ''])[1];
  var play = (String(o.play || '').match(/id=([\w.]+)/) || [, String(o.play || '').trim()])[1];
  if (play && !/^[\w]+(\.[\w]+)+$/.test(play)) play = '';
  var web = String(o.web || '').trim().replace(/^https?:\/\//, '').replace(/\/$/, '').slice(0, 120);
  var plat = [web ? '웹' : '', apple ? '애플' : '', play ? '구글' : ''].filter(String).join(' · ');
  var sh = aaSheet_(), n = Math.max(0, sh.getLastRow() - 1);
  sh.appendRow([name, name, name.charAt(0), AA_COLORS[n % AA_COLORS.length], plat, web, web ? web.split('/')[0] : '', apple, play, '', '', '켬']);
  CacheService.getScriptCache().remove('aa_all');
  return { ok: true };
}
