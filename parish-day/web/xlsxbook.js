/* 엑셀(.xlsx) 내려받기 양식 — 본당설립 50주년 출석 통계
 * build(ExcelJS, d) → ExcelJS.Workbook
 * d = { eventName, parishName, start, end, today, drawRule, rosterCount, roster:[{id,name,zone,ban}],
 *       programs:[{id,name,date,points,repeat,required,active}], draws:[{ts,label,id,name,zone}],
 *       drawIds:{id:true}, completerIds:{id:true}, attendance:[[ts,id,name,zone,prog,points,method,pid,date,ban]] }
 * 모든 숫자는 숫자 칸, 개인번호는 글자 칸. 합계·점수는 엑셀 수식(열자마자 값이 보이게 결과도 함께 넣음).
 * 집계는 출석 기록 원본에서 앱과 같은 규칙으로 다시 계산함(행사 기간 밖·꺼진 행사 제외, 반복 행사는 하루 1번).
 */
(function (root) {
  var NAVY = 'FF13234A', HEAD = 'FFE8EEF8', LINE = 'FFD0D7E5', SOFT = 'FFF6F8FC', GOOD = 'FFE6F6EE', GOLD = 'FFFFF4D6';
  var FONT = '맑은 고딕';
  var S = { sum: '요약', people: '개인별 집계', matrix: '행사별 참여표', progs: '행사별 인원', zones: '구역별', groups: '단체별', draw: '추첨 대상', raw: '출석 기록' };

  function md(d) { return d ? Number(d.slice(5, 7)) + '/' + Number(d.slice(8, 10)) : ''; }
  function q(n) { return "'" + n + "'"; }
  function col(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
  function kstDate(ts) {   // '2027-02-10 19:05:12' → 엑셀에 그 시각 그대로 보이게
    var m = String(ts || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
    return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0))) : null;
  }
  function dayText(d) {   // '2027-02-10' → '2027-02-10 (수)' (글자로 넣어 어느 프로그램에서도 똑같이 보이게)
    var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return '';
    return m[0] + ' (' + '일월화수목금토'[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()] + ')';
  }
  function shortName(n) {   // 참여표 제목 칸용 짧은 이름
    return String(n || '').replace(/\(.*?\)/g, '').replace(/초청사제\s*/g, '').replace(/^50주년\s*/, '').replace(/\s*신청자$/, '').replace(/\s+/g, ' ').trim() || String(n || '');
  }
  function zoneNum(z) { var m = String(z).match(/(\d+)/); return m ? Number(m[1]) : 999; }
  function rankOf(list, key) {   // 동점은 같은 순위(1,1,3…)
    list.sort(function (a, b) { return b[key] - a[key] || String(a.id || a.zone).localeCompare(String(b.id || b.zone), 'ko', { numeric: true }); });
    var prev = null, r = 0;
    list.forEach(function (x, i) { if (x[key] !== prev) { r = i + 1; prev = x[key]; } x.rank = r; });
    return list;
  }

  function compute(d) {
    var progs = d.programs.filter(function (p) { return p.active !== false; });
    var byPid = {}; progs.forEach(function (p) { byPid[p.id] = p; });
    var dated = progs.filter(function (p) { return p.date && !p.repeat; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var undated = progs.filter(function (p) { return !(p.date && !p.repeat); });
    var order = dated.concat(undated);
    var required = progs.filter(function (p) { return p.required; });
    var ros = {}; d.roster.forEach(function (p) { ros[p.id] = p; });
    var people = {}, seen = {}, rows = [], progChecks = {}, progPeople = {};
    d.attendance.forEach(function (a) {
      var pid = a[7], date = a[8] || String(a[0]).slice(0, 10), pr = byPid[pid];
      if (!pr) return;
      if (d.start && date < d.start) return;
      if (d.end && date > d.end) return;
      var key = a[1] + '|' + pid + (pr.repeat ? '|' + date : '');
      if (seen[key]) return;   // 같은 행사 두 번 찍힌 것은 한 번만(반복 행사는 하루 한 번)
      seen[key] = 1;
      var r = ros[a[1]] || {};
      var p = people[a[1]] || (people[a[1]] = { id: a[1], name: r.name || a[2] || '(명단에 없음)', zone: r.zone || a[3] || '', ban: r.ban || a[9] || '', points: 0, n: {}, cnt: 0 });
      if (!p.n[pid]) { p.cnt++; progPeople[pid] = (progPeople[pid] || 0) + 1; }
      p.n[pid] = (p.n[pid] || 0) + 1;
      p.points += pr.points;
      progChecks[pid] = (progChecks[pid] || 0) + 1;
      rows.push({ at: kstDate(a[0]), id: a[1], name: p.name, zone: p.zone, ban: p.ban, prog: (pr.date ? md(pr.date) + ' ' : '') + pr.name, points: pr.points, method: a[6] || '' });
    });
    rows.sort(function (x, y) { return (x.at ? x.at.getTime() : 0) - (y.at ? y.at.getTime() : 0); });   // 시간 순
    var list = Object.keys(people).map(function (k) { var p = people[k]; p.dated = dated.filter(function (x) { return p.n[x.id]; }).length; return p; });
    rankOf(list, 'points');
    var zones = {};
    d.roster.forEach(function (p) { var z = p.zone || '(구역 없음)'; (zones[z] = zones[z] || { zone: z, members: 0, part: 0, points: 0 }).members++; });
    list.forEach(function (p) { var z = p.zone || '(구역 없음)'; var o = zones[z] = zones[z] || { zone: z, members: 0, part: 0, points: 0 }; o.part++; o.points += p.points; });
    var zl = Object.keys(zones).map(function (k) { return zones[k]; });
    rankOf(zl, 'points');
    zl.sort(function (a, b) { return a.rank - b.rank || zoneNum(a.zone) - zoneNum(b.zone); });
    // 단체(한 분이 여러 단체 가능): 단체마다 인원·참여 인원·점수 합계
    var groups = {};
    d.roster.forEach(function (p) { (p.groups || []).forEach(function (g) { (groups[g] = groups[g] || { group: g, members: 0, part: 0, points: 0 }).members++; }); });
    list.forEach(function (p) { ((ros[p.id] || {}).groups || []).forEach(function (g) { var o = groups[g] = groups[g] || { group: g, members: 0, part: 0, points: 0 }; o.part++; o.points += p.points; }); });
    var gl = Object.keys(groups).map(function (k) { return groups[k]; });
    rankOf(gl, 'points');
    gl.sort(function (a, b) { return a.rank - b.rank || String(a.group).localeCompare(String(b.group), 'ko'); });
    return { order: order, dated: dated, undated: undated, required: required, people: list, rows: rows, zones: zl, groups: gl, progChecks: progChecks, progPeople: progPeople };
  }

  function build(ExcelJS, d) {
    var c = compute(d);
    c.matrixRow = {}; c.people.forEach(function (p, i) { c.matrixRow[p.id] = i; });   // 개인별 집계와 참여표는 같은 순서
    var wb = new ExcelJS.Workbook();
    wb.creator = d.parishName || '본당'; wb.created = new Date();
    var title = (d.eventName || '본당설립 50주년 기념행사') + ' 출석 통계';
    var sub = (d.parishName ? d.parishName + ' · ' : '') + '행사 기간 ' + (d.start || '') + ' ~ ' + (d.end || '') + ' · ' + d.today + ' 내려받음';
    var thin = { style: 'thin', color: { argb: LINE } };
    var box = { top: thin, left: thin, bottom: thin, right: thin };

    function sheet(name, widths, landscape, freezeCol) {
      var ws = wb.addWorksheet(name, {
        views: [{ state: 'frozen', xSplit: freezeCol || 0, ySplit: 4, showGridLines: false, zoomScale: 110 }],
        pageSetup: { paperSize: 9, orientation: landscape ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0,
          margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 }, printTitlesRow: '4:4', horizontalCentered: true },
        headerFooter: { oddFooter: '&C&P / &N' },
        properties: { defaultRowHeight: 22 }
      });
      ws.columns = widths.map(function (w) { return { width: w }; });
      ws.getCell('A1').value = name === S.sum ? title : name;
      ws.getCell('A1').font = { name: FONT, size: 18, bold: true, color: { argb: NAVY } };
      ws.getRow(1).height = 32;
      ws.getCell('A2').value = name === S.sum ? sub : title + ' · ' + d.today + ' 기준';
      ws.getCell('A2').font = { name: FONT, size: 11, color: { argb: 'FF5B6680' } };
      return ws;
    }
    function header(ws, row, labels, h) {
      var r = ws.getRow(row);
      labels.forEach(function (t, i) {
        var cl = r.getCell(i + 1);
        cl.value = t;
        cl.font = { name: FONT, size: 12, bold: true, color: { argb: NAVY } };
        cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEAD } };
        cl.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cl.border = box;
      });
      r.height = h || 34;
    }
    function body(ws, row, vals, opt) {
      opt = opt || {};
      var r = ws.getRow(row);
      vals.forEach(function (v, i) {
        var cl = r.getCell(i + 1);
        cl.value = v;
        cl.font = { name: FONT, size: 12, bold: !!opt.bold };
        cl.border = box;
        var al = (opt.align && opt.align[i]) || 'center';
        cl.alignment = { vertical: 'middle', horizontal: al, indent: al === 'center' ? 0 : 1 };
        if (opt.fmt && opt.fmt[i]) cl.numFmt = opt.fmt[i];
        if (opt.fill) cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: opt.fill } };
        else if (opt.zebra && row % 2 === 0) cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } };
      });
      r.height = 24;
    }
    function F(formula, result) { return { formula: formula, result: result }; }
    function link(text, sheetName) { return { text: text, hyperlink: '#' + q(sheetName) + '!A1' }; }

    var dN = c.dated.length, H = 5;   // 표는 4줄이 제목, 5줄부터 자료
    var nP = c.people.length, nR = c.rows.length;
    var totalPts = c.people.reduce(function (a, p) { return a + p.points; }, 0);
    var completers = c.people.filter(function (p) { return d.completerIds[p.id]; });

    // ---------- 1) 요약 ----------
    var sm = sheet(S.sum, [40, 14, 14, 10, 4, 48, 10, 12, 14], true);
    sm.views = [{ showGridLines: false, zoomScale: 110 }];
    var top = [
      ['명단 인원', d.rosterCount, '명'],
      ['참여한 신자', F('COUNTA(' + q(S.people) + '!B' + H + ':B' + (H + nP - 1 || H) + ')', nP), '명'],
      ['누적 출석', F('COUNTA(' + q(S.raw) + '!B' + H + ':B' + (H + nR - 1 || H) + ')', nR), '회'],
      ['점수 합계', F('SUM(' + q(S.people) + '!I' + H + ':I' + (H + nP - 1 || H) + ')', totalPts), '점'],
      ['추첨 대상 (' + d.drawRule + ')', F('COUNTIF(' + q(S.people) + '!J' + H + ':J' + (H + nP - 1 || H) + ',"O")', completers.length), '명']
    ];
    header(sm, 4, ['항목', '값', '단위']);
    top.forEach(function (t, i) { body(sm, H + i, t, { align: ['left', 'right', 'center'], fmt: [null, '#,##0', null], bold: i === 1 }); });
    // 행사별 인원(오른쪽) — 출석 수는 행사별 인원 시트 참조
    sm.getCell('F4').value = '행사'; sm.getCell('G4').value = '점수'; sm.getCell('H4').value = '참여 인원'; sm.getCell('I4').value = '점수 합계';
    ['F4', 'G4', 'H4', 'I4'].forEach(function (a) { var x = sm.getCell(a); x.font = { name: FONT, size: 12, bold: true, color: { argb: NAVY } }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEAD } }; x.alignment = { horizontal: 'center', vertical: 'middle' }; x.border = box; });
    c.order.forEach(function (p, i) {
      var r = H + i, pr = sm.getRow(r);
      var v = [(p.date && !p.repeat ? md(p.date) + ' ' : '') + p.name, p.points, F(q(S.progs) + '!D' + (H + i), c.progPeople[p.id] || 0), F(q(S.progs) + '!F' + (H + i), (c.progChecks[p.id] || 0) * p.points)];
      v.forEach(function (x, k) { var cl = pr.getCell(6 + k); cl.value = x; cl.font = { name: FONT, size: 12 }; cl.border = box; cl.alignment = { horizontal: k ? 'right' : 'left', vertical: 'middle', indent: 1 }; if (k) cl.numFmt = '#,##0'; });
      pr.height = 24;
    });
    // 구역별 점수(아래)
    var zr = H + top.length + 2;
    sm.getCell('A' + (zr - 1)).value = '구역별 점수'; sm.getCell('A' + (zr - 1)).font = { name: FONT, size: 13, bold: true, color: { argb: NAVY } };
    header(sm, zr, ['구역', '참여 인원', '참여율', '점수 합계', '순위'], 24);
    c.zones.forEach(function (z, i) {
      body(sm, zr + 1 + i, [z.zone, F(q(S.zones) + '!D' + (H + i), z.part), F(q(S.zones) + '!E' + (H + i), z.members ? z.part / z.members : 0), F(q(S.zones) + '!F' + (H + i), z.points), z.rank], { fmt: [null, '#,##0', '0.0%', '#,##0', null], align: ['left', 'right', 'right', 'right', 'center'] });
    });
    // 대조(앱 화면 숫자와 원본 다시 계산이 같은지)
    var cr = zr + c.zones.length + 3;
    sm.getCell('A' + (cr - 1)).value = '맞는지 대조 (출석 기록 원본으로 다시 계산)'; sm.getCell('A' + (cr - 1)).font = { name: FONT, size: 13, bold: true, color: { argb: NAVY } };
    header(sm, cr, ['비교', '왼쪽', '오른쪽', '결과'], 24);
    var rawSum = c.rows.reduce(function (a, x) { return a + x.points; }, 0);
    var zoneSum = c.zones.reduce(function (a, z) { return a + z.points; }, 0);
    var progSum = c.order.reduce(function (a, p) { return a + (c.progChecks[p.id] || 0) * p.points; }, 0);
    var checks = [
      ['개인 총점 합 = 출석 기록 점수 합', F('B' + (H + 3), totalPts), F('SUM(' + q(S.raw) + '!H' + H + ':H' + (H + nR - 1 || H) + ')', rawSum), totalPts === rawSum],
      ['구역 점수 합 = 개인 총점 합', F('SUM(' + q(S.zones) + '!F' + H + ':F' + (H + c.zones.length - 1) + ')', zoneSum), F('B' + (H + 3), totalPts), zoneSum === totalPts],
      ['행사 점수 합 = 개인 총점 합', F('SUM(' + q(S.progs) + '!F' + H + ':F' + (H + c.order.length - 1) + ')', progSum), F('B' + (H + 3), totalPts), progSum === totalPts],
      ['참여 인원 (앱 화면 = 원본)', d.appParticipants == null ? nP : d.appParticipants, F('B' + (H + 1), nP), (d.appParticipants == null ? nP : d.appParticipants) === nP],
      ['누적 출석 (앱 화면 = 원본)', d.appChecks == null ? nR : d.appChecks, F('B' + (H + 2), nR), (d.appChecks == null ? nR : d.appChecks) === nR]
    ];
    checks.forEach(function (x, i) {
      var r = cr + 1 + i, L = 'B' + r, R = 'C' + r;
      body(sm, r, [x[0], x[1], x[2], F('IF(' + L + '=' + R + ',"맞음","다름")', x[3] ? '맞음' : '다름')], { fmt: [null, '#,##0', '#,##0', null], align: ['left', 'right', 'right', 'center'] });
      sm.getCell('D' + r).font = { name: FONT, size: 12, bold: true, color: { argb: x[3] ? 'FF0F9D6E' : 'FFE5484D' } };
    });
    // 시트 바로가기
    var lr = cr + checks.length + 3;
    sm.getCell('A' + (lr - 1)).value = '다른 시트 바로 가기'; sm.getCell('A' + (lr - 1)).font = { name: FONT, size: 13, bold: true, color: { argb: NAVY } };
    [S.people, S.matrix, S.progs, S.zones].concat(c.groups.length ? [S.groups] : []).concat([S.draw, S.raw]).forEach(function (n, i) {
      var cl = sm.getCell('A' + (lr + i)); cl.value = link('▶ ' + n, n); cl.font = { name: FONT, size: 12, color: { argb: 'FF2F6BFF' }, underline: true };
    });
    sm.pageSetup.printTitlesRow = undefined;
    sm.pageSetup.fitToHeight = 1;   // 요약은 A4 한 장

    // ---------- 2) 개인별 집계 ----------
    var hasG = c.groups.length > 0, ros2 = {}; d.roster.forEach(function (x) { ros2[x.id] = x; });
    var pe = sheet(S.people, [8, 19, 16, 10, 8, 14, 11, 12, 11, 11].concat(hasG ? [22] : []), false, 3);
    header(pe, 4, ['순위', '개인번호', '이름', '구역', '반', '날짜 행사\n참여 (' + dN + '개)', '날짜 행사\n모두 참여', '참여 행사\n(날짜 없는 것 포함)', '총점', '추첨\n대상'].concat(hasG ? ['단체'] : []));
    pe.getRow(4).height = 44;
    c.people.forEach(function (p, i) {
      var r = H + i;
      body(pe, r, [p.rank, p.id, p.name, p.zone, p.ban, F(q(S.matrix) + '!F' + (H + c.matrixRow[p.id]), p.dated), F('IF(F' + r + '=' + dN + ',"O","")', p.dated === dN && dN > 0 ? 'O' : ''), p.cnt, F(q(S.matrix) + '!' + col(7 + c.order.length) + (H + c.matrixRow[p.id]), p.points), d.completerIds[p.id] ? 'O' : ''].concat(hasG ? [((ros2[p.id] || {}).groups || []).join(', ')] : []),
        { zebra: true, fmt: [null, '@', null, null, null, '0', null, '0', '#,##0', null, null], align: [null, 'center', 'left'] });
      pe.getCell('B' + r).value = String(p.id);
    });
    if (nP) body(pe, H + nP, ['', '', '합계', '', '', F('SUM(F' + H + ':F' + (H + nP - 1) + ')', c.people.reduce(function (a, p) { return a + p.dated; }, 0)), '', F('SUM(H' + H + ':H' + (H + nP - 1) + ')', c.people.reduce(function (a, p) { return a + p.cnt; }, 0)), F('SUM(I' + H + ':I' + (H + nP - 1) + ')', totalPts), F('COUNTIF(J' + H + ':J' + (H + nP - 1) + ',"O")', completers.length)], { bold: true, fill: GOLD, fmt: [null, null, null, null, null, '0', null, '0', '#,##0', '0'] });
    pe.autoFilter = { from: 'A4', to: 'J' + Math.max(4, H + nP - 1) };
    return { wb: wb, c: c, rest: function () { rest(wb, c, d, sheet, header, body, F, H, dN, totalPts, nP, nR); } };
  }

  function rest(wb, c, d, sheet, header, body, F, H, dN, totalPts, nP, nR) {
    var order = c.order;
    // ---------- 3) 행사별 참여표 (1 = 참여, 반복 행사는 횟수) ----------
    var widths = [8, 19, 16, 10, 8, 10].concat(order.map(function () { return 11; })).concat([10]);
    var mx = sheet(S.matrix, widths, true, 3);
    var heads = ['순위', '개인번호', '이름', '구역', '반', '날짜 행사\n참여'].concat(order.map(function (p) { return (p.date && !p.repeat ? md(p.date) + '\n' : '') + shortName(p.name); })).concat(['총점']);
    header(mx, 4, heads);
    mx.getRow(4).height = 66;
    var first = 7, last = 6 + order.length, dLast = 6 + c.dated.length, T = col(last + 1);
    // 3줄에 행사별 점수(총점 수식이 이 줄을 곱함)
    var pr3 = mx.getRow(3);
    pr3.getCell(6).value = '점수 →'; pr3.getCell(6).font = { name: FONT, size: 11, color: { argb: 'FF5B6680' } }; pr3.getCell(6).alignment = { horizontal: 'right' };
    order.forEach(function (p, k) { var cl = pr3.getCell(first + k); cl.value = p.points; cl.font = { name: FONT, size: 11, bold: true, color: { argb: 'FF5B6680' } }; cl.alignment = { horizontal: 'center' }; });
    var P3 = '$' + col(first) + '$3:$' + col(last) + '$3';
    c.people.forEach(function (p, i) {
      var r = H + i, cells = order.map(function (x) { return p.n[x.id] ? p.n[x.id] : null; });
      var rng = col(first) + r + ':' + col(last) + r;
      var dr = c.dated.length ? 'COUNT(' + col(first) + r + ':' + col(dLast) + r + ')' : '0';
      body(mx, r, [p.rank, String(p.id), p.name, p.zone, p.ban, F(dr, p.dated)].concat(cells).concat([F('SUMPRODUCT(' + rng + ',' + P3 + ')', p.points)]),
        { zebra: true, fmt: [null, '@'].concat([null, null, null, '0']).concat(order.map(function () { return '0'; })).concat(['#,##0']), align: [null, 'center', 'left'] });
      order.forEach(function (x, k) { if (p.n[x.id]) mx.getRow(r).getCell(first + k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GOOD } }; });
    });
    if (nP) {
      var tr = H + nP, tv = ['', '', '인원 합계', '', '', ''].concat(order.map(function (x, k) { return F('COUNT(' + col(first + k) + H + ':' + col(first + k) + (tr - 1) + ')', c.progPeople[x.id] || 0); })).concat([F('SUM(' + T + H + ':' + T + (tr - 1) + ')', totalPts)]);
      body(mx, tr, tv, { bold: true, fill: GOLD, fmt: [null, null, null, null, null, null].concat(order.map(function () { return '0'; })).concat(['#,##0']) });
    }
    mx.autoFilter = { from: 'A4', to: T + Math.max(4, H + nP - 1) };

    // ---------- 4) 행사별 인원 ----------
    var pg = sheet(S.progs, [18, 44, 10, 12, 12, 14, 12], false, 0);
    header(pg, 4, ['날짜', '행사', '점수', '참여 인원', '출석 수', '점수 합계', '구분']);
    order.forEach(function (p, i) {
      var r = H + i, ppl = c.progPeople[p.id] || 0, chk = c.progChecks[p.id] || 0;
      var mcol = col(7 + i);
      body(pg, r, [dayText(p.date), p.name, p.points, nP ? F('COUNT(' + q(S.matrix) + '!' + mcol + H + ':' + mcol + (H + nP - 1) + ')', ppl) : 0, nP ? F('SUM(' + q(S.matrix) + '!' + mcol + H + ':' + mcol + (H + nP - 1) + ')', chk) : 0, F('C' + r + '*E' + r, chk * p.points), p.repeat ? '매번 인정' : (p.date ? '날짜 행사' : '날짜 없음')],
        { zebra: true, fmt: [null, null, '0', '#,##0', '#,##0', '#,##0', null], align: ['center', 'left'] });
    });
    var pr = H + order.length;
    body(pg, pr, ['', '합계', '', F('SUM(D' + H + ':D' + (pr - 1) + ')', order.reduce(function (a, p) { return a + (c.progPeople[p.id] || 0); }, 0)), F('SUM(E' + H + ':E' + (pr - 1) + ')', nR), F('SUM(F' + H + ':F' + (pr - 1) + ')', totalPts), ''], { bold: true, fill: GOLD, fmt: [null, null, null, '#,##0', '#,##0', '#,##0', null] });

    // ---------- 5) 구역별 ----------
    var zs = sheet(S.zones, [8, 16, 12, 12, 12, 14, 14], false, 0);
    header(zs, 4, ['순위', '구역', '구역 인원', '참여 인원', '참여율', '점수 합계', '1인 평균 점수']);
    c.zones.forEach(function (z, i) {
      var r = H + i;
      body(zs, r, [z.rank, z.zone, z.members, z.part, F('IF(C' + r + '=0,0,D' + r + '/C' + r + ')', z.members ? z.part / z.members : 0), z.points, F('IF(C' + r + '=0,0,F' + r + '/C' + r + ')', z.members ? z.points / z.members : 0)],
        { zebra: true, fmt: [null, null, '#,##0', '#,##0', '0.0%', '#,##0', '#,##0.0'] });
    });
    var zr = H + c.zones.length, zm = c.zones.reduce(function (a, z) { return a + z.members; }, 0);
    body(zs, zr, ['', '합계', F('SUM(C' + H + ':C' + (zr - 1) + ')', zm), F('SUM(D' + H + ':D' + (zr - 1) + ')', nP), F('IF(C' + zr + '=0,0,D' + zr + '/C' + zr + ')', zm ? nP / zm : 0), F('SUM(F' + H + ':F' + (zr - 1) + ')', totalPts), F('IF(C' + zr + '=0,0,F' + zr + '/C' + zr + ')', zm ? totalPts / zm : 0)],
      { bold: true, fill: GOLD, fmt: [null, null, '#,##0', '#,##0', '0.0%', '#,##0', '#,##0.0'] });

    // ---------- 5-2) 단체별 (단체 명단이 있을 때만, 구역별 다음) ----------
    if (c.groups.length) {
      var gs = sheet(S.groups, [8, 20, 12, 12, 12, 14, 14], false, 0);
      gs.getCell('A2').value = '한 분이 여러 단체에 들 수 있어서 단체 점수를 모두 더하면 전체 점수보다 클 수 있어요.';
      header(gs, 4, ['순위', '단체', '단체 인원', '참여 인원', '참여율', '점수 합계', '1인 평균 점수']);
      c.groups.forEach(function (z, i) {
        var r = H + i;
        body(gs, r, [z.rank, z.group, z.members, z.part, F('IF(C' + r + '=0,0,D' + r + '/C' + r + ')', z.members ? z.part / z.members : 0), z.points, F('IF(C' + r + '=0,0,F' + r + '/C' + r + ')', z.members ? z.points / z.members : 0)],
          { zebra: true, fmt: [null, null, '#,##0', '#,##0', '0.0%', '#,##0', '#,##0.0'] });
      });
    }

    // ---------- 6) 추첨 대상 ----------
    var dw = sheet(S.draw, [8, 19, 16, 10, 8, 12, 10, 12], false, 0);
    dw.getCell('A2').value = '기준: ' + d.drawRule + ' · ' + d.today + ' 기준';
    var drawn = {}; (d.draws || []).forEach(function (x) { if (!drawn[x.id]) drawn[x.id] = x.label; });
    header(dw, 4, ['번호', '개인번호', '이름', '구역', '반', '날짜 행사\n참여', '총점', '당첨']);
    var cl = c.people.filter(function (p) { return d.completerIds[p.id]; });
    cl.forEach(function (p, i) {
      body(dw, H + i, [i + 1, String(p.id), p.name, p.zone, p.ban, p.dated, p.points, drawn[p.id] || ''], { zebra: true, fmt: [null, '@', null, null, null, '0', '#,##0', null], align: [null, 'center', 'left'] });
    });
    if (!cl.length) dw.getCell('A' + H).value = '아직 추첨 대상이 없어요.';

    // ---------- 7) 출석 기록 ----------
    var rw = sheet(S.raw, [20, 19, 16, 10, 8, 48, 4, 8, 14], true, 0);
    rw.columns[6].hidden = true;
    header(rw, 4, ['시각', '개인번호', '이름', '구역', '반', '행사', '', '점수', '방식']);
    c.rows.forEach(function (x, i) {
      body(rw, H + i, [x.at, String(x.id), x.name, x.zone, x.ban, x.prog, '', x.points, x.method], { zebra: true, fmt: ['yyyy-mm-dd hh:mm', '@', null, null, null, null, null, '0', null], align: [null, 'center', 'left', null, null, 'left'] });
    });
    if (nR) body(rw, H + nR, ['', '', '', '', '', '합계', '', F('SUM(H' + H + ':H' + (H + nR - 1) + ')', totalPts), F('COUNTA(B' + H + ':B' + (H + nR - 1) + ')&"회"', nR + '회')], { bold: true, fill: GOLD, fmt: [null, null, null, null, null, null, null, '#,##0', null] });
    rw.autoFilter = { from: 'A4', to: 'I' + Math.max(4, H + nR - 1) };
  }

  function workbook(ExcelJS, d) { var b = build(ExcelJS, d); b.rest(); return b.wb; }

  var api = { workbook: workbook, compute: compute, SHEETS: S };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PDXLSX = api;
})(this);
