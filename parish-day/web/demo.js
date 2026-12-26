/*
 * 체험(데모) 모드: 서버 없이 이 브라우저 안에만 저장합니다.
 * config.js 의 apiUrl 이 비어 있을 때만 쓰입니다.
 */
var DemoDB = (function () {
  'use strict';
  var KEY = 'pd_demo_db_v3';
  var data = null;

  function load() {
    if (data) return data;
    try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { data = null; }
    if (!data) { data = seed(); save(); }
    if (!data.trash) data.trash = [];
    return data;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(data)); }

  function seed() {
    var now = new Date();
    var d = { settings: [], roster: [], programs: [], att: [], draws: [], trash: [] };
    var start = new Date(now.getTime() - 40 * 864e5);
    var end = new Date(start.getTime() + 364 * 864e5);
    d.settings = [['eventName', '본당설립 50주년 기념행사'], ['parishName', '체험용 본당'], ['start', PD.kstDate(start)], ['end', PD.kstDate(end)],
      ['eventCode', '123456'], ['adminPin', '1234'], ['prizeLabels', '1등,2등,3등']];
    PD.PRESET_50.forEach(function (p, i) {
      d.programs.push(['P' + (i + 1 < 10 ? '0' : '') + (i + 1), p.name, p.points, PD.token(8), 'Y', p.date || '', p.repeat ? 'Y' : 'N', p.date && !p.repeat ? 'Y' : 'N', p.note || '', p.coupon ? 'Y' : 'N', p.couponText || '']);
    });
    var fam = '김이박최정강조윤장임한오서신권황안송류홍'.split('');
    var given = ['마리아', '요셉', '베드로', '안나', '요한', '루치아', '스테파노', '바오로', '데레사', '미카엘',
      '아녜스', '안드레아', '모니카', '프란치스코', '세실리아', '토마스', '엘리사벳', '야고보', '클라라', '라파엘'];
    for (var i = 1; i <= 120; i++) {
      d.roster.push([String(20260000 + i), fam[i % fam.length] + given[(i * 7) % given.length], ((i * 5) % 8 + 1) + '구역', (Math.floor(i / 8) % 5 + 1) + '반']);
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
