/*
 * 본당설립 50주년 기념행사 출석체크 — 공통 계산(순위·통계·체험 모드)
 *   - 체험 모드: 이 파일의 handle()이 브라우저 안 저장소(demo.js)로 모든 요청을 처리
 *   - 실제 행사(Firebase): fbapi.js가 저장·조회를 하고, 통계·순위 계산은 이 파일의 computeStats()를 같이 씀
 */
var PD = (function () {
  'use strict';

  var HEAD = {
    settings: ['키', '값'],
    roster: ['개인번호', '이름', '구역'],
    programs: ['ID', '프로그램', '점수', 'QR토큰', '사용', '날짜', '반복', '완주포함', '메모', '쿠폰', '쿠폰문구'],
    att: ['시각', '날짜', '개인번호', '프로그램ID', '방식'],
    draws: ['시각', '등수', '개인번호', '이름', '구역']
  };
  var SHEET_NAMES = { settings: '설정', roster: '명단', programs: '프로그램', att: '출석', draws: '추첨' };

  function s(v) { return String(v == null ? '' : v).trim(); }
  function nameKey(v) { return s(v).replace(/\s+/g, ''); }
  function personKey(v) {
    // 바코드·엑셀에서 숫자가 1234.0 처럼 들어오는 경우 정리
    var t = s(v);
    if (/^\d+\.0+$/.test(t)) t = t.replace(/\.0+$/, '');
    // 엑셀이 앞자리 0을 지우는 경우가 있어 숫자만 있는 번호는 앞의 0을 빼고 비교 (00123 = 123)
    if (/^\d+$/.test(t)) t = t.replace(/^0+(?=\d)/, '');
    return t.toUpperCase();
  }
  function kstDate(now) { return new Date(now.getTime() + 9 * 3600e3).toISOString().slice(0, 10); }
  function kstStamp(now) { return new Date(now.getTime() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' '); }
  function dateStr(v) {
    if (v instanceof Date) return kstDate(v);
    return s(v).slice(0, 10);
  }
  function token(n) {
    var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', o = '';
    for (var i = 0; i < (n || 8); i++) o += c.charAt(Math.floor(Math.random() * c.length));
    return o;
  }
  function checkSecrets(code, pin) {
    if (!/^\d{6}$/.test(code)) throw err('행사 코드는 숫자 6자리로 정해 주세요.');
    if (!/^\d{4,8}$/.test(pin)) throw err('관리자 비밀번호는 숫자 4~8자리로 정해 주세요.');
    if (code === pin) throw err('행사 코드와 관리자 비밀번호는 달라야 해요.');
  }
  function err(msg) { var e = new Error(msg); e.userFacing = true; return e; }

  // ---------- 읽기 ----------
  function readSettings(db) {
    var o = {};
    db.rows('settings').forEach(function (r) { if (s(r[0])) o[s(r[0])] = r[1]; });
    return {
      eventName: (!s(o.eventName) || s(o.eventName) === '본당의 날') ? '본당설립 50주년 기념행사' : s(o.eventName),
      parishName: s(o.parishName) || '',
      start: dateStr(o.start),
      end: dateStr(o.end),
      eventCode: s(o.eventCode),
      adminPin: s(o.adminPin),
      prizeLabels: s(o.prizeLabels) || '1등,2등,3등',
      drawMode: s(o.drawMode) === 'points' ? 'points' : 'all',   // 경품 추첨 대상: all=날짜 있는(완주) 행사 모두 참여, points=몇 점 이상 (아직 미정, 관리자 화면에서 고름)
      drawMin: Math.max(0, Math.round(Number(o.drawMin) || 0)),
      // 경품 추첨 대상 체크 2개(둘 다 체크 = 두 조건 모두 채운 사람). 예전 drawMode 값이면 그걸로 정함
      drawAll: s(o.drawAll) ? s(o.drawAll) === 'Y' : s(o.drawMode) !== 'points',
      drawPts: s(o.drawPts) ? s(o.drawPts) === 'Y' : s(o.drawMode) === 'points',
      qrOn: s(o.qrOn) === 'Y'   // 참여자가 프로그램 QR을 찍어 스스로 출석(기본 꺼짐, 관리자 화면에서 켬)
    };
  }
  function readRoster(db) {
    return db.rows('roster').map(function (r) {
      return { id: personKey(r[0]), name: s(r[1]), zone: s(r[2]), ban: s(r[3]) };
    }).filter(function (p) { return p.id; });
  }
  function readPrograms(db) {
    return db.rows('programs').map(function (r) { return normProgram({ id: r[0], name: r[1], points: r[2], token: r[3], active: s(r[4]) !== 'N', date: r[5], repeat: s(r[6]) === 'Y', required: r[7], note: r[8], coupon: s(r[9]) === 'Y', couponText: r[10] }); })
      .filter(function (p) { return p.id; });
  }
  // 프로그램 한 개의 모양을 맞춤. 날짜(YYYY-MM-DD)는 없어도 됨.
  // repeat: 참여할 때마다 점수(하루 1번까지, 예: 연도). required: 경품 추첨 '완주' 기준에 들어가는지(비어 있으면 날짜 있는 행사만 포함).
  function normProgram(p) {
    var date = s(p.date).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) date = '';
    var req = p.required;
    if (req === '' || req == null) req = !!date && !p.repeat;
    else if (typeof req === 'string') req = s(req) === 'Y';
    return { id: s(p.id), name: s(p.name), points: Number(p.points) || 0, token: s(p.token), active: p.active !== false,
      date: date, repeat: !!p.repeat, required: !!req && !p.repeat, note: s(p.note),
      coupon: !!p.coupon, couponText: s(p.couponText) };
  }
  function sortPrograms(list) {
    return list.slice().sort(function (a, b) {
      if (a.date && b.date) return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
      if (a.date) return -1; if (b.date) return 1; return 0;
    });
  }
  function readAtt(db) {
    return db.rows('att').map(function (r) {
      return { ts: s(r[0]), date: dateStr(r[1]), id: personKey(r[2]), pid: s(r[3]), method: s(r[4]) };
    }).filter(function (a) { return a.id && a.pid; });
  }
  function readDraws(db) {
    return db.rows('draws').map(function (r) {
      return { ts: s(r[0]), label: s(r[1]), id: personKey(r[2]), name: s(r[3]), zone: s(r[4]) };
    });
  }
  function publicSettings(st) {
    return { eventName: st.eventName, parishName: st.parishName, start: st.start, end: st.end, prizeLabels: st.prizeLabels, qrOn: st.qrOn, drawMode: st.drawMode, drawMin: st.drawMin, drawAll: st.drawAll, drawPts: st.drawPts };
  }

  // ---------- 통계 ----------
  function rankList(list, key) {
    list.sort(function (a, b) { return b[key] - a[key]; });
    var prev = null, rank = 0;
    list.forEach(function (x, i) {
      if (x[key] !== prev) { rank = i + 1; prev = x[key]; }
      x.rank = rank;
    });
    return list;
  }

  function drawFlags(st) {
    st = st || {};
    var all = st.drawAll != null ? !!st.drawAll : st.drawMode !== 'points';
    var pts = st.drawPts != null ? !!st.drawPts : st.drawMode === 'points';
    return { all: all, pts: pts };
  }
  function computeStats(st, roster, programs, att, draws, today) {
    programs = sortPrograms(programs);
    var active = programs.filter(function (p) { return p.active; });
    var required = active.filter(function (p) { return p.required; });
    var progById = {};
    programs.forEach(function (p) { progById[p.id] = p; });
    var people = {};
    roster.forEach(function (p) { people[p.id] = { id: p.id, name: p.name, zone: p.zone, groups: p.groups || [], points: 0, count: 0, done: {}, seen: {} }; });
    var progCount = {}, progPeople = {}, todayChecks = 0, totalChecks = 0;
    att.forEach(function (a) {
      var pr = progById[a.pid];
      if (!pr) return;
      if (st.start && a.date < st.start) return;
      if (st.end && a.date > st.end) return;
      var p = people[a.id];
      if (!p) p = people[a.id] = { id: a.id, name: '(명단에 없음)', zone: '', groups: [], points: 0, count: 0, done: {}, seen: {} };
      var key = pr.repeat ? a.pid + '|' + a.date : a.pid;   // 반복 프로그램은 하루 1번씩 인정
      if (p.seen[key]) return;
      p.seen[key] = true;
      if (!p.done[a.pid]) { p.count += 1; progPeople[a.pid] = (progPeople[a.pid] || 0) + 1; }
      p.done[a.pid] = (p.done[a.pid] || 0) + 1;
      p.points += pr.points;
      progCount[a.pid] = (progCount[a.pid] || 0) + 1;
      totalChecks++;
      if (a.date === today) todayChecks++;
    });
    var list = Object.keys(people).map(function (k) { return people[k]; });
    var participants = list.filter(function (p) { return p.count > 0; });
    var fl = drawFlags(st);
    var useAll = fl.all, usePts = fl.pts;
    var drawMin = Math.max(0, Number(st && st.drawMin) || 0);
    function fullOf(p) { return required.length > 0 && required.every(function (pr) { return p.done[pr.id]; }); }
    var completers = participants.filter(function (p) {
      if (!useAll && !usePts) return false;
      if (useAll && !fullOf(p)) return false;
      if (usePts && !(drawMin > 0 && p.points >= drawMin)) return false;
      return true;
    });
    var ruleParts = [];
    if (useAll) ruleParts.push(required.length + '개 행사 모두 참여');
    if (usePts) ruleParts.push(drawMin > 0 ? drawMin + '점 이상' : '기준 점수 미정');
    var drawRule = ruleParts.length ? ruleParts.join(' + ') : '기준 미정';
    var byPoints = usePts && !useAll;
    var zones = {};
    list.forEach(function (p) {
      var z = p.zone || '(구역 없음)';
      if (!zones[z]) zones[z] = { zone: z, points: 0, members: 0, participants: 0 };
      zones[z].members++;
      zones[z].points += p.points;
      if (p.count > 0) zones[z].participants++;
    });
    // 단체(12/27~): 한 분이 여러 단체에 들 수 있어요. 단체마다 인원·참여 인원·점수 합계
    var groups = {};
    list.forEach(function (p) {
      (p.groups || []).forEach(function (g) {
        if (!groups[g]) groups[g] = { group: g, points: 0, members: 0, participants: 0 };
        groups[g].members++;
        groups[g].points += p.points;
        if (p.count > 0) groups[g].participants++;
      });
    });
    var groupRank = rankList(Object.keys(groups).map(function (k) { return groups[k]; }), 'points');
    var drawnIds = {};
    draws.forEach(function (d) { drawnIds[d.id] = true; });
    var personRank = rankList(participants.map(function (p) {
      return { id: p.id, name: p.name, zone: p.zone, groups: p.groups || [], points: p.points, count: p.count, done: Object.keys(p.done) };
    }), 'points');
    var zoneRank = rankList(Object.keys(zones).map(function (k) { return zones[k]; })
      .filter(function (z) { return z.participants > 0; }), 'points');
    return {
      totals: {
        rosterCount: roster.length,
        participants: participants.length,
        totalChecks: totalChecks,
        todayChecks: todayChecks,
        completers: completers.length,
        activePrograms: active.length,
        requiredPrograms: required.length,
        drawMode: byPoints ? 'points' : 'all',
        drawMin: drawMin,
        drawAll: useAll,
        drawPts: usePts,
        fullCount: participants.filter(fullOf).length,
        drawRule: drawRule
      },
      people: personRank,
      zones: zoneRank,
      groups: groupRank,
      programs: programs.map(function (p) {
        return { id: p.id, name: p.name, points: p.points, active: p.active, date: p.date, repeat: p.repeat, required: p.required,
          count: progPeople[p.id] || 0, checks: progCount[p.id] || 0 };
      }),
      completers: completers.map(function (p) {
        return { id: p.id, name: p.name, zone: p.zone, drawn: !!drawnIds[p.id] };
      }),
      draws: draws
    };
  }

  function personProgress(st, roster, programs, att, draws, today, id) {
    var stats = computeStats(st, roster, programs, att, draws, today);
    var me = null;
    stats.people.forEach(function (p) { if (p.id === id) me = p; });
    var done = {}, progById = {};
    programs.forEach(function (p) { progById[p.id] = p; });
    att.forEach(function (a) {
      if (a.id !== id || !progById[a.pid]) return;
      if (st.start && a.date < st.start) return;
      if (st.end && a.date > st.end) return;
      var k = progById[a.pid].repeat ? a.date : '1';
      (done[a.pid] = done[a.pid] || {})[k] = true;
    });
    var person = null;
    roster.forEach(function (p) { if (p.id === id) person = p; });
    var zoneRank = null;
    if (person) stats.zones.forEach(function (z) { if (z.zone === (person.zone || '(구역 없음)')) zoneRank = z.rank; });
    return {
      id: id,
      name: person ? person.name : '',
      zone: person ? person.zone : '',
      points: me ? me.points : 0,
      rank: me ? me.rank : null,
      rankOf: stats.people.length,
      zoneRank: zoneRank,
      stamps: stampsOf(programs, done)
    };
  }

  function progressSummary(me) {
    var req = me.stamps.filter(function (x) { return x.required; });
    return { points: me.points, done: req.filter(function (x) { return x.done; }).length, total: req.length };
  }
  function stampsOf(programs, done) {
    return sortPrograms(programs).filter(function (p) { return p.active; }).map(function (p) {
      var times = done[p.id] ? Object.keys(done[p.id]).length : 0;
      return { id: p.id, name: p.name, points: p.points, date: p.date, repeat: p.repeat, required: p.required, note: p.note, done: times > 0, times: times };
    });
  }

  // ---------- 출석 기록 ----------
  function recordCheck(db, st, roster, programs, pid, personId, method, now) {
    var today = kstDate(now);
    if (st.start && today < st.start) throw err('아직 행사 기간이 아니에요 (' + st.start + ' 시작).');
    if (st.end && today > st.end) throw err('행사 기간이 끝났어요 (' + st.end + ' 종료).');
    var prog = null;
    programs.forEach(function (p) { if (p.id === pid) prog = p; });
    if (!prog || !prog.active) throw err('프로그램을 찾을 수 없어요.');
    var id = personKey(personId);
    var person = null;
    roster.forEach(function (p) { if (p.id === id) person = p; });
    if (!person) throw err('명단에 없는 번호예요: ' + id);
    var att = readAtt(db);
    var already = att.some(function (a) {
      return a.id === id && a.pid === pid && (!prog.repeat || a.date === today) && (!st.start || a.date >= st.start) && (!st.end || a.date <= st.end);
    });
    if (!already) db.append('att', [kstStamp(now), today, id, pid, method]);
    return { already: already, person: person, program: { id: prog.id, name: prog.name, points: prog.points, repeat: prog.repeat, coupon: prog.coupon, couponText: prog.couponText } };
  }

  // ---------- 요청 처리 ----------
  function needCode(st, req) {
    if (!st.eventCode || s(req.code) !== st.eventCode) throw err('행사 코드가 맞지 않아요.');
  }
  function needAdmin(st, req) {
    needCode(st, req);
    if (!st.adminPin || s(req.pin) !== st.adminPin) throw err('관리자 비밀번호가 맞지 않아요.');
  }


  // 체험 모드 자료 고치기: 출석 줄 [시각,날짜,번호,행사,방식], 명단 줄 [번호,이름,구역,반], 추첨 줄 [시각,등수,번호,이름,구역]
  function attKey(r) { return [r[0], personKey(r[2]), s(r[3])].join('|'); }
  function drawKey(r) { return r.join('|'); }
  function demoCommit(db, ch, meta, now) {
    ch.add = ch.add || []; ch.rm = ch.rm || []; ch.drawAdd = ch.drawAdd || []; ch.drawRm = ch.drawRm || [];
    var roster = db.rows('roster'), rById = {};
    roster.forEach(function (r) { rById[personKey(r[0])] = r; });
    var inv = { add: ch.rm, rm: ch.add, drawAdd: ch.drawRm, drawRm: ch.drawAdd };
    if (ch.roster) { inv.roster = {}; Object.keys(ch.roster).forEach(function (id) { inv.roster[id] = rById[id] || null; }); }
    if (ch.rosterSet) inv.rosterSet = roster;
    if (ch.progSet) { inv.progSet = db.rows('programs'); db.replaceAll('programs', ch.progSet); }
    var rmK = {}; ch.rm.forEach(function (r) { rmK[attKey(r)] = 1; });
    var att = db.rows('att').filter(function (r) { return !rmK[attKey(r)]; });
    var have = {}; att.forEach(function (r) { have[attKey(r)] = 1; });
    ch.add.forEach(function (r) { if (!have[attKey(r)]) att.push(r); });
    db.replaceAll('att', att);
    if (ch.rosterSet) db.replaceAll('roster', ch.rosterSet);
    else if (ch.roster) {
      Object.keys(ch.roster).forEach(function (id) { if (ch.roster[id] === null) delete rById[id]; else rById[id] = ch.roster[id]; });
      db.replaceAll('roster', Object.keys(rById).map(function (k) { return rById[k]; }));
    }
    if (ch.drawRm.length || ch.drawAdd.length) {
      var dk = {}; ch.drawRm.forEach(function (r) { dk[drawKey(r)] = 1; });
      db.replaceAll('draws', db.rows('draws').filter(function (r) { return !dk[drawKey(r)]; }).concat(ch.drawAdd));
    }
    var tid = null;
    if (meta) { tid = 'T' + now.getTime() + token(4); db.append('trash', [tid, kstStamp(now), meta.kind, meta.label, meta.n || 0, JSON.stringify(inv)]); }
    return { ok: true, trash: tid };
  }
  function fixDemo(db, st, req, a, now) {
    var progs = readPrograms(db), pById = {};
    progs.forEach(function (p) { pById[p.id] = p; });
    var roster = readRoster(db), people = {};
    roster.forEach(function (p) { people[p.id] = p; });
    function nameOf(id) { return people[id] ? people[id].name : id; }
    function lab(r) { var pr = pById[s(r[3])]; return nameOf(personKey(r[2])) + ' · ' + (pr ? (pr.date ? Number(pr.date.slice(5, 7)) + '/' + Number(pr.date.slice(8, 10)) + ' ' : '') + pr.name : r[3]); }
    function sameSlot(r, id, pr, date) { return personKey(r[2]) === id && s(r[3]) === pr.id && (!pr.repeat || dateStr(r[1]) === date); }
    var cut = kstStamp(new Date(now.getTime() - 30 * 864e5));
    if (a === 'records' || a === 'trashList') {
      db.replaceAll('trash', db.rows('trash').filter(function (r) { return r[1] >= cut; }));
      var tr = db.rows('trash').map(function (r) { return { tid: r[0], ts: r[1], kind: r[2], label: r[3], n: Number(r[4]) || 0 }; }).reverse();
      if (a === 'trashList') return { trash: tr };
      return {
        attendance: db.rows('att').map(function (r) { return { ts: s(r[0]), date: dateStr(r[1]), id: personKey(r[2]), pid: s(r[3]), method: s(r[4]), key: attKey(r) }; }).sort(function (x, y) { return x.ts < y.ts ? 1 : -1; }),
        draws: db.rows('draws').map(function (r) { return { ts: r[0], label: r[1], id: personKey(r[2]), name: r[3], zone: r[4], key: drawKey(r) }; }),
        trash: tr
      };
    }
    if (a === 'delAtt') {
      var want = {}; (req.keys || []).forEach(function (k) { want[k] = 1; });
      var rs = db.rows('att').filter(function (r) { return want[attKey(r)]; });
      if (!rs.length) throw err('지울 출석 기록을 찾지 못했어요.');
      return demoCommit(db, { rm: rs }, { kind: '출석', label: lab(rs[0]) + (rs.length > 1 ? ' 외 ' + (rs.length - 1) + '건' : ''), n: rs.length }, now);
    }
    if (a === 'addAtt') {
      var id = personKey(req.personId), pr = pById[s(req.pid)], dt = s(req.date);
      if (!people[id]) throw err('명단에 없는 번호예요: ' + id);
      if (!pr) throw err('행사를 골라 주세요.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) throw err('날짜를 골라 주세요.');
      if (db.rows('att').some(function (r) { return sameSlot(r, id, pr, dt); })) throw err('이미 이 행사 출석이 있어요.');
      var row = [dt + ' 12:00:00', dt, id, pr.id, '관리자 추가'];
      return demoCommit(db, { add: [row] }, { kind: '출석', label: lab(row) + ' 추가', n: 1 }, now);
    }
    if (a === 'moveAtt') {
      var o = db.rows('att').filter(function (r) { return attKey(r) === s(req.key); })[0], np = pById[s(req.pid)];
      if (!o) throw err('출석 기록을 찾지 못했어요.');
      if (!np) throw err('행사를 골라 주세요.');
      if (s(o[3]) === np.id) return { ok: true };
      if (db.rows('att').some(function (r) { return sameSlot(r, personKey(o[2]), np, dateStr(o[1])); })) throw err('이미 그 행사 출석이 있어요.');
      var nr = [o[0], o[1], o[2], np.id, o[4]];
      return demoCommit(db, { rm: [o], add: [nr] }, { kind: '출석', label: lab(o) + ' → ' + np.name, n: 1 }, now);
    }
    if (a === 'wipeAtt') {
      if (s(req.pin2) !== st.adminPin) throw err('관리자 비밀번호가 맞지 않아요.');
      var all = db.rows('att'), dr = req.alsoDraws ? db.rows('draws') : [];
      if (!all.length && !dr.length) throw err('지울 기록이 없어요.');
      return demoCommit(db, { rm: all, drawRm: dr }, { kind: '출석', label: '출석 ' + all.length + '건 모두 지움' + (dr.length ? ' (추첨 ' + dr.length + '건 함께)' : ''), n: all.length }, now);
    }
    if (a === 'delDraw') {
      var d0 = db.rows('draws').filter(function (r) { return drawKey(r) === s(req.key); })[0];
      if (!d0) throw err('추첨 기록을 찾지 못했어요.');
      return demoCommit(db, { drawRm: [d0] }, { kind: '추첨', label: d0[1] + ' ' + d0[3], n: 1 }, now);
    }
    if (a === 'savePerson') {
      var oldId = personKey(req.oldId), nid = personKey(req.id), nm = s(req.name);
      if (!nid || !nm) throw err('이름과 개인번호를 넣어 주세요.');
      if (nid !== oldId && people[nid]) throw err('이미 명단에 있는 번호예요: ' + nid);
      if (oldId && !people[oldId]) throw err('명단에서 찾을 수 없어요.');
      var ch = { roster: {} }; ch.roster[nid] = [nid, nm, s(req.zone), s(req.ban)];
      var label = nm + ' 명단에 추가';
      if (oldId) {
        var b0 = people[oldId], diff = [];
        if (b0.name !== nm) diff.push(b0.name + '→' + nm);
        if (oldId !== nid) diff.push('번호 ' + oldId + '→' + nid);
        if (b0.zone !== s(req.zone)) diff.push((b0.zone || '구역 없음') + '→' + (s(req.zone) || '구역 없음'));
        if (b0.ban !== s(req.ban)) diff.push((b0.ban || '반 없음') + '→' + (s(req.ban) || '반 없음'));
        label = b0.name + ' 고침' + (diff.length ? ' (' + diff.join(', ') + ')' : '');
        if (oldId !== nid) {
          ch.roster[oldId] = null;
          ch.rm = db.rows('att').filter(function (r) { return personKey(r[2]) === oldId; });
          ch.add = ch.rm.map(function (r) { return [r[0], r[1], nid, r[3], r[4]]; });
        }
      }
      return demoCommit(db, ch, { kind: '신자', label: label, n: 1 }, now);
    }
    if (a === 'removePerson') {
      var rid = personKey(req.id);
      if (!people[rid]) throw err('명단에서 찾을 수 없어요.');
      var mine = db.rows('att').filter(function (r) { return personKey(r[2]) === rid; });
      var chr = { roster: {}, rm: mine }; chr.roster[rid] = null;
      return demoCommit(db, chr, { kind: '신자', label: people[rid].name + ' 명단에서 뺌' + (mine.length ? ' (출석 ' + mine.length + '건 함께)' : ''), n: 1 }, now);
    }
    if (a === 'restore') {
      var done = 0;
      (req.tids || []).forEach(function (tid) {
        var t = db.rows('trash').filter(function (r) { return r[0] === tid; })[0];
        if (!t) throw err('휴지통에 없는 항목이에요. 이미 복원했을 수 있어요.');
        demoCommit(db, JSON.parse(t[5]), null, now);
        db.deleteWhere('trash', function (r) { return r[0] === tid; });
        done++;
      });
      return { restored: done };
    }
  }

  function handle(db, req, now) {
    now = now || new Date();
    var today = kstDate(now);
    var st = readSettings(db);
    var a = s(req.action);

    if (a === 'publicProgram') {
      var programs0 = readPrograms(db), found = null;
      programs0.forEach(function (p) { if (p.token && p.token === s(req.token) && p.active) found = p; });
      if (!found || !st.qrOn) throw err('이 QR은 지금 쓸 수 없어요. 봉사자에게 이름표 바코드를 보여 주세요.');
      return { settings: publicSettings(st), program: { name: found.name, points: found.points, date: found.date, repeat: found.repeat, note: found.note } };
    }

    if (a === 'self' || a === 'myStatus') {
      var roster1 = readRoster(db), programs1 = readPrograms(db);
      var id1 = personKey(req.personId), me1 = null;
      roster1.forEach(function (p) { if (p.id === id1) me1 = p; });
      if (!me1 || nameKey(me1.name) !== nameKey(req.name)) throw err('개인번호와 이름이 명단과 맞지 않아요.');
      var result = null;
      if (a === 'self') {
        var prog1 = null;
        programs1.forEach(function (p) { if (p.token && p.token === s(req.token)) prog1 = p; });
        if (!prog1 || !st.qrOn) throw err('이 QR은 지금 쓸 수 없어요.');
        result = recordCheck(db, st, roster1, programs1, prog1.id, id1, '본인QR', now);
      }
      return {
        check: result,
        settings: publicSettings(st),
        me: personProgress(st, roster1, programs1, readAtt(db), readDraws(db), today, id1)
      };
    }

    if (a === 'boot') {
      needCode(st, req);
      var isAdmin = !!st.adminPin && s(req.pin) === st.adminPin;
      return {
        settings: publicSettings(st),
        programs: readPrograms(db),
        roster: readRoster(db),
        isAdmin: isAdmin,
        today: today
      };
    }

    if (a === 'check') {
      needCode(st, req);
      var r2 = recordCheck(db, st, readRoster(db), readPrograms(db), s(req.pid), req.personId, s(req.method) || '봉사자', now);
      var p2 = personProgress(st, readRoster(db), readPrograms(db), readAtt(db), readDraws(db), today, r2.person.id);
      r2.progress = progressSummary(p2);
      return r2;
    }

    if (a === 'cancel') {
      needCode(st, req);
      var cid = personKey(req.personId), cpid = s(req.pid), removed = 0;
      removed = db.deleteWhere('att', function (r) { return personKey(r[2]) === cid && s(r[3]) === cpid; });
      return { removed: removed };
    }

    if (a === 'stats') {
      needCode(st, req);
      var stats = computeStats(st, readRoster(db), readPrograms(db), readAtt(db), readDraws(db), today);
      stats.settings = publicSettings(st);
      stats.today = today;
      return stats;
    }

    if (a === 'draw') {
      needAdmin(st, req);
      var st3 = computeStats(st, readRoster(db), readPrograms(db), readAtt(db), readDraws(db), today);
      var pool = st3.completers.filter(function (c) { return !c.drawn; });
      if (!pool.length) throw err('추첨할 사람이 없어요. (모든 프로그램을 돈 사람 중 아직 안 뽑힌 사람)');
      var w = pool[Math.floor(Math.random() * pool.length)];
      var label = s(req.label) || '경품';
      db.append('draws', [kstStamp(now), label, w.id, w.name, w.zone]);
      return { winner: { id: w.id, name: w.name, zone: w.zone, label: label }, poolSize: pool.length };
    }


    // ---------- 자료 고치기·지우기·휴지통 (체험 모드) ----------
    if (['records', 'delAtt', 'addAtt', 'moveAtt', 'wipeAtt', 'delDraw', 'savePerson', 'removePerson', 'trashList', 'restore'].indexOf(a) >= 0) {
      needAdmin(st, req);
      return fixDemo(db, st, req, a, now);
    }

    if (a === 'resetDraws') {
      needAdmin(st, req);
      db.replaceAll('draws', []);
      return { ok: true };
    }

    if (a === 'saveSettings') {
      needAdmin(st, req);
      var ns = req.settings || {};
      var cur = {};
      db.rows('settings').forEach(function (r) { cur[s(r[0])] = r[1]; });
      ['eventName', 'parishName', 'start', 'end', 'prizeLabels'].forEach(function (k) {
        if (ns[k] != null) cur[k] = s(ns[k]);
      });
      if (ns.qrOn != null) cur.qrOn = ns.qrOn ? 'Y' : 'N';
      if (ns.drawMode != null) { cur.drawMode = ns.drawMode === 'points' ? 'points' : 'all'; if (ns.drawAll == null && ns.drawPts == null) { cur.drawAll = cur.drawMode === 'all' ? 'Y' : 'N'; cur.drawPts = cur.drawMode === 'points' ? 'Y' : 'N'; } }
      if (ns.drawAll != null) cur.drawAll = ns.drawAll ? 'Y' : 'N';
      if (ns.drawPts != null) cur.drawPts = ns.drawPts ? 'Y' : 'N';
      if (ns.drawMin != null) cur.drawMin = String(Math.max(0, Math.round(Number(ns.drawMin) || 0)));
      if (cur.start && cur.end && cur.start > cur.end) throw err('시작 날짜가 끝 날짜보다 늦어요.');
      db.replaceAll('settings', Object.keys(cur).map(function (k) { return [k, cur[k]]; }));
      return { settings: publicSettings(readSettings(db)) };
    }

    if (a === 'changeSecrets') {
      needAdmin(st, req);
      var nc = s(req.newCode), np = s(req.newPin);
      checkSecrets(nc, np);
      var cur2 = {};
      db.rows('settings').forEach(function (r) { cur2[s(r[0])] = r[1]; });
      cur2.eventCode = nc; cur2.adminPin = np;
      db.replaceAll('settings', Object.keys(cur2).map(function (k) { return [k, cur2[k]]; }));
      return { ok: true };
    }

    if (a === 'savePrograms') {
      needAdmin(st, req);
      var old = readPrograms(db), oldById = {};
      old.forEach(function (p) { oldById[p.id] = p; });
      var seen = {};
      var rows = (req.programs || []).map(function (p) {
        var id = s(p.id) || ('P' + token(5));
        while (seen[id]) id = 'P' + token(5);
        seen[id] = true;
        var name = s(p.name);
        if (!name) throw err('이름 없는 프로그램이 있어요.');
        var pts = Math.max(0, Math.round(Number(p.points) || 0));
        var tk = (oldById[id] && oldById[id].token) || token(8);
        var np = normProgram({ id: id, name: name, points: pts, date: p.date, repeat: !!p.repeat, required: p.required == null ? '' : !!p.required, note: p.note, coupon: p.coupon, couponText: p.couponText });
        return [id, name, pts, tk, p.active === false ? 'N' : 'Y', np.date, np.repeat ? 'Y' : 'N', np.required ? 'Y' : 'N', np.note, np.coupon ? 'Y' : 'N', np.couponText];
      });
      // 지운 프로그램은 기록 보존을 위해 '사용 안 함'으로 남김
      old.forEach(function (p) { if (!seen[p.id]) rows.push([p.id, p.name, p.points, p.token, 'N', p.date, p.repeat ? 'Y' : 'N', p.required ? 'Y' : 'N', p.note, p.coupon ? 'Y' : 'N', p.couponText]); });
      var dl = [], ob = {};
      old.forEach(function (p) { ob[p.id] = p; });
      rows.forEach(function (r) {
        var q = ob[r[0]], on = r[4] !== 'N';
        if (!q) { if (on) dl.push('추가 ' + r[1]); return; }
        if (q.active && !on) { dl.push('뺌 ' + q.name); return; }
        if (!q.active && on) dl.push('다시 켬 ' + r[1]);
        if (q.name !== r[1]) dl.push(q.name + '→' + r[1]);
        if (Number(q.points) !== Number(r[2])) dl.push(r[1] + ' ' + q.points + '→' + r[2] + '점');
        if ((q.date || '') !== (r[5] || '')) dl.push(r[1] + ' 날짜 ' + (q.date || '없음') + '→' + (r[5] || '없음'));
      });
      var dtxt = dl.length ? dl.slice(0, 3).join(', ') + (dl.length > 3 ? ' 외 ' + (dl.length - 3) + '개' : '') : '';
      demoCommit(db, { progSet: rows }, old.length && dtxt ? { kind: '행사', label: '행사 목록 고침: ' + dtxt, n: 1 } : null, now);
      return { programs: readPrograms(db) };
    }

    if (a === 'saveRoster') {
      needAdmin(st, req);
      var ids = {}, dup = [], out = [];
      (req.rows || []).forEach(function (r) {
        var id = personKey(r.id), name = s(r.name), zone = s(r.zone);
        if (!id || !name) return;
        if (ids[id]) { dup.push(id); return; }
        ids[id] = true;
        out.push([id, name, zone, s(r.ban)]);
      });
      if (!out.length) throw err('명단에 개인번호·이름이 있는 줄이 없어요.');
      var oldR = db.rows('roster');
      demoCommit(db, { rosterSet: out }, oldR.length ? { kind: '명단', label: '엑셀 다시 올리기 전 명단 ' + oldR.length + '명', n: oldR.length } : null, now);
      return { count: out.length, duplicates: dup };
    }

    if (a === 'export') {
      needCode(st, req);
      var roster4 = readRoster(db), byId = {}, progs4 = {};
      roster4.forEach(function (p) { byId[p.id] = p; });
      readPrograms(db).forEach(function (p) { progs4[p.id] = p; });
      return {
        attendance: readAtt(db).map(function (x) {
          var p = byId[x.id] || {}, pr = progs4[x.pid] || {};
          return [x.ts, x.id, p.name || '', p.zone || '', pr.name || x.pid, pr.points || 0, x.method, x.pid, x.date, p.ban || ''];
        })
      };
    }

    throw err('알 수 없는 요청이에요: ' + a);
  }

  // 본당 50주년(2027) 출석 포인트 항목 — 대표님이 2026-12-25에 주신 목록. 관리자 화면에서 '50주년 목록 넣기'로 채움.
  var PRESET_50 = [
    { name: '재의 수요일 초청사제 특강', date: '2027-02-10', points: 30 },
    { name: '사순시기 초청사제 특강', date: '2027-03-07', points: 10 },
    { name: '단체 플로깅', date: '2027-04-18', points: 30, coupon: false, couponText: '즉석쿠폰' },
    { name: '성모성월 초청사제 특강', date: '2027-05-02', points: 10 },
    { name: '성지순례', date: '2027-05-29', points: 20 },
    { name: '견진특강(전신자 재교육) 1일차', date: '2027-09-07', points: 20 },
    { name: '견진특강(전신자 재교육) 2일차', date: '2027-09-08', points: 20 },
    { name: '견진특강(전신자 재교육) 3일차', date: '2027-09-10', points: 20 },
    { name: '청년음악회', date: '2027-09-25', points: 30 },
    { name: '50주년 기념음악회 (쁠레나 앙상블 초청)', date: '2027-10-16', points: 30 },
    { name: '대림특강', date: '2027-12-02', points: 30 },
    { name: '50주년 기념음악회 본당 출연자', points: 10 },
    { name: '성서 40주간 신청자', points: 10 },
    { name: 'WYD 홈스테이 (개별)', points: 40 }
  ];

  function defaultSettingsRows(now) {
    var start = kstDate(now);
    var e = new Date(now.getTime());
    e.setFullYear(e.getFullYear() + 1);
    e = new Date(e.getTime() - 24 * 3600e3);
    var code = String(Math.floor(100000 + Math.random() * 900000));
    var pin = String(Math.floor(1000 + Math.random() * 9000));
    return [['eventName', '본당설립 50주년 기념행사'], ['parishName', ''], ['start', start], ['end', kstDate(e)],
      ['eventCode', code], ['adminPin', pin], ['prizeLabels', '1등,2등,3등']];
  }

  return {
    HEAD: HEAD, SHEET_NAMES: SHEET_NAMES, handle: handle, computeStats: computeStats, drawFlags: drawFlags,
    normProgram: normProgram, sortPrograms: sortPrograms, stampsOf: stampsOf, progressSummary: progressSummary, PRESET_50: PRESET_50,
    defaultSettingsRows: defaultSettingsRows, token: token, kstDate: kstDate, personKey: personKey
  };
})();
if (typeof module !== 'undefined') module.exports = PD;
