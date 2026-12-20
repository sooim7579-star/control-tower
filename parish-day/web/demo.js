/*
 * 체험(데모) 모드: 서버 없이 이 브라우저 안에만 저장합니다.
 * config.js 의 apiUrl 이 비어 있을 때만 쓰입니다.
 */
var DemoDB = (function () {
  'use strict';
  var KEY = 'pd_demo_db_v1';
  var data = null;

  function load() {
    if (data) return data;
    try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { data = null; }
    if (!data) { data = seed(); save(); }
    return data;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(data)); }

  function seed() {
    var now = new Date();
    var d = { settings: [], roster: [], programs: [], att: [], draws: [] };
    var start = new Date(now.getTime() - 40 * 864e5);
    var end = new Date(start.getTime() + 364 * 864e5);
    d.settings = [['eventName', '본당의 날'], ['parishName', '체험용 본당'], ['start', PD.kstDate(start)], ['end', PD.kstDate(end)],
      ['eventCode', '123456'], ['adminPin', '1234'], ['prizeLabels', '1등,2등,3등']];
    var progNames = [['성탄 성가 경연', 5], ['바자회', 3], ['성경 퀴즈', 3], ['구역 대항 윷놀이', 2], ['성탄 카드 만들기', 1],
      ['묵주기도 릴레이', 3], ['어린이 성경 연극', 2], ['사진 콘테스트', 2], ['봉사 활동', 5], ['청년 찬양 공연', 2],
      ['나눔 장터', 2], ['성지 순례', 5], ['가족 체육대회', 3], ['성가대 합창', 2], ['교리 골든벨', 3],
      ['손편지 쓰기', 1], ['떡 나눔', 1], ['환경 정화', 3], ['어르신 방문', 5], ['감사 미사 봉헌', 2]];
    progNames.forEach(function (p, i) {
      d.programs.push(['P' + (i + 1 < 10 ? '0' : '') + (i + 1), p[0], p[1], PD.token(8), 'Y']);
    });
    var fam = '김이박최정강조윤장임한오서신권황안송류홍'.split('');
    var given = ['마리아', '요셉', '베드로', '안나', '요한', '루치아', '스테파노', '바오로', '데레사', '미카엘',
      '아녜스', '안드레아', '모니카', '프란치스코', '세실리아', '토마스', '엘리사벳', '야고보', '클라라', '라파엘'];
    for (var i = 1; i <= 120; i++) {
      d.roster.push([String(20260000 + i), fam[i % fam.length] + given[(i * 7) % given.length], ((i * 5) % 12 + 1) + '구역']);
    }
    // 예시 출석
    var r = 7;
    function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    d.roster.forEach(function (p, idx) {
      var level = rnd();
      d.programs.forEach(function (pr, j) {
        var chance = idx < 6 ? 1 : level * 0.95;
        if (rnd() < chance) {
          var day = new Date(start.getTime() + Math.floor(rnd() * 40) * 864e5);
          d.att.push([PD.kstDate(day) + ' 10:00:00', PD.kstDate(day), p[0], pr[0], rnd() < 0.7 ? '봉사자' : '본인QR']);
        }
      });
    });
    return d;
  }

  return {
    rows: function (k) { return load()[k].map(function (r) { return r.slice(); }); },
    append: function (k, row) { load()[k].push(row.map(String)); save(); },
    replaceAll: function (k, rows) { load()[k] = rows.map(function (r) { return r.map(function (x) { return x == null ? '' : String(x); }); }); save(); },
    deleteWhere: function (k, fn) {
      var before = load()[k].length;
      data[k] = data[k].filter(function (r) { return !fn(r); });
      save();
      return before - data[k].length;
    },
    reset: function () { localStorage.removeItem(KEY); data = null; load(); }
  };
})();
