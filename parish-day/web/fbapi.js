/*
 * 본당설립 50주년 기념행사 출석체크 — Firebase(Firestore) 연결
 * config.js에 firebase 설정이 있으면 app.js가 이 파일을 통해 저장·조회합니다.
 * 서버 프로그램 없이 Firestore 보안 규칙(firebase/firestore.rules)이 권한을 검사합니다.
 *
 * 저장 구조
 *   pub/config     행사 이름·기간·프로그램·점수·구역(번호→구역)   누구나 읽기
 *   pub/rank       순위 요약(번호→점수·순위)                       누구나 읽기
 *   priv/roster    명단 {번호: {n 이름, z 구역, h 본인확인값}}       봉사자
 *   priv/tokens    프로그램 QR 토큰                                봉사자
 *   priv/secrets   행사 코드·관리자 비밀번호                        읽기 불가
 *   qr/{토큰}      QR → 프로그램                                   한 개씩만 읽기
 *   sc/s0..s63     출석 기록 묶음(64개로 나눠 동시 쓰기 분산). 칸 '번호__프로그램' = {p,g,t,b}
 *   draws/*        경품 추첨 결과
 *   staff/{uid}, admins/{uid}  코드·비밀번호를 맞힌 기기
 */
var FBAPI = (function () {
  'use strict';
  var SHARDS = 64;
  var KEYS_META = { last: 1, lh: 1, lt: 1 };
  var F = null, db = null, auth = null, ready = null;
  var cache = { cfg: null, roster: null, tokens: null, shards: {}, draws: [], subs: [], live: false, rankAt: 0 };

  function err(msg) { var e = new Error(msg); e.userFacing = true; return e; }
  function s(v) { return String(v == null ? '' : v).trim(); }
  function nameKey(v) { return s(v).replace(/\s+/g, ''); }
  function kstDate(d) { return new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10); }
  function kstStamp(d) { return new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' '); }
  function kstMidnight(dateStr) { return new Date(dateStr + 'T00:00:00+09:00'); }
  function shardOf(pid) {
    var h = 0;
    for (var i = 0; i < pid.length; i++) h = (h * 31 + pid.charCodeAt(i)) >>> 0;
    return 's' + (h % SHARDS);
  }
  function sha256hex(text) {
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest('SHA-256', data).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }
  function personHash(pid, name) { return sha256hex(PD.personKey(pid) + '|' + nameKey(name)); }
  function withTimeout(p, ms) {
    return Promise.race([p.then(function () { return false; }), new Promise(function (r) { setTimeout(function () { r(true); }, ms); })]);
  }
  function denied(e) { return e && (e.code === 'permission-denied' || /permission/i.test(e.message || '')); }

  // ---------- 연결 ----------
  function init(conf) {
    if (ready) return ready;
    F = window.FB;
    var app = F.initializeApp(conf.firebase);
    var local = null;
    try { local = F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }); } catch (e) { local = F.memoryLocalCache(); }
    db = F.initializeFirestore(app, { localCache: local, ignoreUndefinedProperties: true });
    auth = F.getAuth(app);
    if (conf.emulator) {
      F.connectFirestoreEmulator(db, conf.emulator.host || 'localhost', conf.emulator.firestorePort || 8080);
      F.connectAuthEmulator(auth, 'http://' + (conf.emulator.host || 'localhost') + ':' + (conf.emulator.authPort || 9099), { disableWarnings: true });
    }
    ready = (auth.currentUser ? Promise.resolve(auth.currentUser) : new Promise(function (res, rej) {
      var off = auth.onAuthStateChanged(function (u) {
        if (u) { off(); res(u); }
      });
      F.signInAnonymously(auth).catch(function (e) { off(); rej(err('인터넷 연결을 확인해 주세요.')); });
    }));
    return ready;
  }
  function D(path) { return F.doc(db, path); }

  // ---------- 읽기 ----------
  function loadCfg(force) {
    if (cache.cfg && !force) return Promise.resolve(cache.cfg);
    return F.getDoc(D('pub/config')).then(function (snap) {
      if (!snap.exists()) throw err('아직 처음 설정을 하지 않았어요. 관리자가 #/setup 화면에서 설정해 주세요.');
      cache.cfg = snap.data();
      return cache.cfg;
    });
  }
  function settingsOf(c) {
    return { eventName: (!c.eventName || c.eventName === '본당의 날') ? '본당설립 50주년 기념행사' : c.eventName, parishName: c.parishName || '', start: c.start || '', end: c.end || '', prizeLabels: c.prizeLabels || '1등,2등,3등', qrOn: c.qrOn === true, drawMode: c.drawMode === 'points' ? 'points' : 'all', drawMin: Math.max(0, Math.round(Number(c.drawMin) || 0)), drawAll: c.drawAll != null ? c.drawAll === true : c.drawMode !== 'points', drawPts: c.drawPts != null ? c.drawPts === true : c.drawMode === 'points' };
  }
  function programsOf(c, tokens) {
    return (c.programs || []).map(function (p) {
      return PD.normProgram({ id: p.id, name: p.name, points: p.points, active: p.active !== false, token: tokens ? (tokens[p.id] || '') : '',
        date: p.date, repeat: !!p.repeat, required: p.required == null ? '' : !!p.required, note: p.note, coupon: !!p.coupon, couponText: p.couponText });
    });
  }
  function rosterOf(r) {
    var people = (r && r.people) || {};
    return Object.keys(people).map(function (id) { return { id: id, name: people[id].n || '', zone: people[id].z || '', ban: people[id].b || '' }; })
      .sort(function (a, b) { return a.id.localeCompare(b.id, 'ko', { numeric: true }); });
  }
  function attOf(shardData) {
    var out = [];
    Object.keys(shardData || {}).forEach(function (k) {
      if (KEYS_META[k]) return;
      var v = shardData[k];
      if (!v || !v.p) return;
      var t = v.t && v.t.toDate ? v.t.toDate() : new Date();
      out.push({ ts: kstStamp(t), date: kstDate(t), id: v.p, pid: v.g, method: v.b || '' });
    });
    return out;
  }
  function allAtt() {
    var out = [];
    Object.keys(cache.shards).forEach(function (k) { out = out.concat(attOf(cache.shards[k])); });
    return out;
  }
  function becomeStaff(code, pin) {
    return init(window.PD_CONFIG).then(function (u) {
      if (!s(code)) throw err('행사 코드를 넣어 주세요.');
      return F.setDoc(D('staff/' + u.uid), { code: s(code), at: F.serverTimestamp() }).catch(function (e) {
        if (denied(e)) throw err('행사 코드가 맞지 않아요.');
        throw e;
      }).then(function () {
        if (!s(pin)) return false;
        return F.setDoc(D('admins/' + u.uid), { pin: s(pin), at: F.serverTimestamp() }).then(function () { return true; }, function () { return false; });
      });
    });
  }
  var staffOk = null;
  function staff(req) {
    var key = s(req.code) + '|' + s(req.pin);
    if (staffOk && staffOk.key === key) return staffOk.p;
    var p = becomeStaff(req.code, req.pin);
    staffOk = { key: key, p: p };
    p.catch(function () { staffOk = null; });
    return p;
  }
  function live() {
    // 현황판용 실시간 연결: 출석 묶음 16개 + 추첨. 바뀐 문서만 다시 받아요.
    if (cache.live) return cache.livePromise;
    cache.live = true;
    var need = SHARDS + 1, got = 0;
    cache.livePromise = new Promise(function (res, rej) {
      function one() { got++; if (got === need) res(); }
      for (var i = 0; i < SHARDS; i++) (function (id) {
        var first = true;
        cache.subs.push(F.onSnapshot(D('sc/' + id), function (snap) {
          cache.shards[id] = snap.exists() ? snap.data({ serverTimestamps: 'estimate' }) : {};
          if (first) { first = false; one(); }
        }, function (e) { rej(e); }));
      })('s' + i);
      var firstD = true;
      cache.subs.push(F.onSnapshot(F.collection(db, 'draws'), function (qs) {
        cache.draws = qs.docs.map(function (d) {
          var x = d.data({ serverTimestamps: 'estimate' });
          return { ts: x.at && x.at.toDate ? kstStamp(x.at.toDate()) : '', label: x.label, id: x.id, name: x.name, zone: x.zone, _doc: d.id };
        }).sort(function (a, b) { return a.ts < b.ts ? -1 : 1; });
        if (firstD) { firstD = false; one(); }
      }, function (e) { rej(e); }));
      F.onSnapshot(D('pub/config'), function (snap) { if (snap.exists()) cache.cfg = snap.data(); });
    });
    return cache.livePromise;
  }
  function stats() {
    var c = cache.cfg, today = kstDate(new Date());
    var st = settingsOf(c);
    var out = PD.computeStats(st, rosterOf(cache.roster), programsOf(c), allAtt(), cache.draws, today);
    out.settings = st;
    out.today = today;
    maybeWriteRank(out);
    return out;
  }
  function maybeWriteRank(st) {
    // 참여자 화면용 순위 요약(이름 없음). 1분에 한 번만 씀.
    if (Date.now() - cache.rankAt < 60000) return;
    cache.rankAt = Date.now();
    var p = {}, z = {};
    st.people.forEach(function (x) { p[x.id] = [x.points, x.rank]; });
    st.zones.forEach(function (x) { z[x.zone] = x.rank; });
    F.setDoc(D('pub/rank'), { at: F.serverTimestamp(), n: st.people.length, p: p, z: z }).catch(function () {});
  }

  // ---------- 출석 쓰기 ----------
  function checkPeriod(c) {
    var today = kstDate(new Date());
    if (c.start && today < c.start) throw err('아직 행사 기간이 아니에요 (' + c.start + ' 시작).');
    if (c.end && today > c.end) throw err('행사 기간이 끝났어요 (' + c.end + ' 종료).');
  }
  function kstDayNum() { var d = kstDate(new Date()); return Number(d.replace(/-/g, '')); }
  // 칸 이름: 한 번만 인정하는 프로그램은 '번호__프로그램', 매번 인정(연도 등)은 '번호__프로그램__20270210'(하루 1번)
  function checkKey(personId, prog) { return personId + '__' + prog.id + (prog.repeat ? '__' + kstDayNum() : ''); }
  function writeCheck(personId, prog, method, extra) {
    var k = checkKey(personId, prog);
    var ref = D('sc/' + shardOf(personId));
    var b = F.writeBatch(db);
    var val = { p: personId, g: prog.id, t: F.serverTimestamp(), b: method };
    if (prog.repeat) val.d = kstDayNum();
    var args = [ref, new F.FieldPath(k), val, 'last', k];
    if (extra) { args.push('lh', extra.lh, 'lt', extra.lt); }
    b.update.apply(b, args);
    var commit = b.commit();
    commit.catch(function () {});
    // 신호가 없으면 폰에 보관했다가 연결되면 저절로 보내요.
    return withTimeout(commit, 6000).then(function (timedOut) {
      return { queued: timedOut, commit: commit };
    }, function (e) { throw e; });
  }
  function hasCheck(personId, prog) {
    return F.getDoc(D('sc/' + shardOf(personId))).then(function (snap) {
      var d = snap.exists() ? snap.data() : {};
      return { exists: !!d[checkKey(personId, prog)], data: d };
    });
  }
  function progressFrom(c, shardData, personId) {
    var done = {}, points = 0, progs = programsOf(c), byId = {};
    progs.forEach(function (p) { byId[p.id] = p; });
    attOf(shardData).forEach(function (a) {
      var pr = byId[a.pid];
      if (a.id !== personId || !pr) return;
      if (c.start && a.date < c.start) return;
      if (c.end && a.date > c.end) return;
      var k = pr.repeat ? a.date : '1';
      done[a.pid] = done[a.pid] || {};
      if (done[a.pid][k]) return;
      done[a.pid][k] = true; points += pr.points;
    });
    return { points: points, stamps: PD.stampsOf(progs, done) };
  }

  // ---------- 요청 처리 (Apps Script 서버와 같은 모양으로 돌려줌) ----------
  function call(action, req) {
    var a = action;
    var conf = window.PD_CONFIG;
    return init(conf).then(function () {
      if (a === 'publicProgram') {
        return F.getDoc(D('qr/' + s(req.token))).then(function (q) {
          if (!q.exists()) throw err('이 QR은 지금 쓸 수 없어요. 봉사자에게 문의해 주세요.');
          return loadCfg(true).then(function (c) {
            var pr = programsOf(c).filter(function (p) { return p.id === q.data().prog && p.active; })[0];
            if (!pr || c.qrOn !== true) throw err('이 QR은 지금 쓸 수 없어요. 봉사자에게 이름표 바코드를 보여 주세요.');
            return { settings: settingsOf(c), program: { name: pr.name, points: pr.points, date: pr.date, repeat: pr.repeat, note: pr.note } };
          });
        });
      }
      if (a === 'self') {
        var id = PD.personKey(req.personId), nm = s(req.name), tok = s(req.token);
        var c0, prog0;
        return loadCfg().then(function (c) {
          c0 = c;
          return F.getDoc(D('qr/' + tok));
        }).then(function (q) {
          prog0 = q.exists() ? programsOf(c0).filter(function (p) { return p.id === q.data().prog && p.active; })[0] : null;
          if (!prog0) throw err('이 QR은 지금 쓸 수 없어요.');
          checkPeriod(c0);
          return personHash(id, nm);
        }).then(function (h) {
          return writeCheck(id, prog0, '본인QR', { lh: h, lt: tok }).then(function (w) {
            return { already: false, queued: w.queued };
          }, function (e) {
            if (!denied(e)) throw e;
            return hasCheck(id, prog0).then(function (x) {
              if (x.exists) return { already: true };
              throw err('개인번호와 이름이 명단과 맞지 않아요.');
            });
          });
        }).then(function (r) {
          return Promise.all([hasCheck(id, prog0), F.getDoc(D('pub/rank')).catch(function () { return null; })]).then(function (xs) {
            var shard = xs[0].data, rank = xs[1] && xs[1].exists() ? xs[1].data() : {};
            if (r.queued) { shard = Object.assign({}, shard); shard[checkKey(id, prog0)] = { p: id, g: prog0.id, t: null, b: '본인QR' }; }
            var pr = progressFrom(c0, shard, id), zone = '';
            var my = (rank.p || {})[id];
            return {
              check: { already: r.already, queued: !!r.queued, person: { id: id, name: nm, zone: zone }, program: { id: prog0.id, name: prog0.name, points: prog0.points, repeat: prog0.repeat, coupon: prog0.coupon, couponText: prog0.couponText } },
              settings: settingsOf(c0),
              me: { id: id, name: nm, zone: zone, points: pr.points, rank: my ? my[1] : null, rankOf: rank.n || 0, zoneRank: (rank.z || {})[zone] || null, stamps: pr.stamps }
            };
          });
        });
      }

      // 아래는 모두 행사 코드가 필요
      return staff(req).then(function (isAdmin) {
        if (a === 'boot') {
          return Promise.all([loadCfg(true), F.getDoc(D('priv/roster')), F.getDoc(D('priv/tokens'))]).then(function (xs) {
            cache.roster = xs[1].exists() ? xs[1].data() : { people: {} };
            cache.tokens = xs[2].exists() ? xs[2].data() : {};
            // 예전 버전이 공개 문서에 넣어 둔 개인번호→구역 목록을 관리자가 들어올 때 지움
            if (isAdmin && xs[0].zones && Object.keys(xs[0].zones).length) F.setDoc(D('pub/config'), { zones: F.deleteField() }, { merge: true }).catch(function () {});
            return { settings: settingsOf(xs[0]), programs: programsOf(xs[0], cache.tokens), roster: rosterOf(cache.roster), isAdmin: isAdmin, today: kstDate(new Date()) };
          });
        }
        if (a === 'check' || a === 'cancel') {
          return loadCfg().then(function (c) {
            var id = PD.personKey(req.personId), pid = s(req.pid);
            var person = ((cache.roster && cache.roster.people) || {})[id];
            var prog = programsOf(c).filter(function (p) { return p.id === pid; })[0];
            if (a === 'cancel') {
              if (!prog) throw err('프로그램을 찾을 수 없어요.');
              var k = checkKey(id, prog);
              var bt = F.writeBatch(db);
              bt.update(D('sc/' + shardOf(id)), new F.FieldPath(k), F.deleteField(), 'last', k);
              return withTimeout(bt.commit(), 6000).then(function () { return { removed: 1 }; });
            }
            checkPeriod(c);
            if (!prog || !prog.active) throw err('프로그램을 찾을 수 없어요.');
            if (!person) throw err('명단에 없는 번호예요: ' + id);
            var who = { id: id, name: person.n, zone: person.z };
            var method = ['봉사자 바코드', '이름 찾기', '번호 입력'].indexOf(req.method) >= 0 ? req.method : '번호 입력';
            var program = { id: prog.id, name: prog.name, points: prog.points, repeat: prog.repeat, coupon: prog.coupon, couponText: prog.couponText };
            return writeCheck(id, prog, method).then(function (w) {
              return { already: false, queued: w.queued };
            }, function (e) {
              if (!denied(e)) throw e;
              return hasCheck(id, prog).then(function (x) {
                if (x.exists) return { already: true };
                throw err('저장 권한이 없어요. 행사 코드를 다시 넣어 주세요.');
              });
            }).then(function (r) {
              var shardP = r.queued ? Promise.resolve(null) : hasCheck(id, prog).then(function (x) { return x.data; }, function () { return null; });
              return shardP.then(function (shard) {
                var pr = shard ? progressFrom(c, shard, id) : null;
                return {
                  already: r.already, queued: !!r.queued, person: who, program: program,
                  progress: pr ? PD.progressSummary(pr) : null
                };
              });
            });
          });
        }
        if (a === 'stats' || a === 'export' || a === 'draw') {
          var base = cache.roster ? Promise.resolve() : F.getDoc(D('priv/roster')).then(function (r) { cache.roster = r.exists() ? r.data() : { people: {} }; });
          return Promise.all([base, loadCfg(), live()]).then(function () {
            if (a === 'stats') return stats();
            if (a === 'export') {
              var people = (cache.roster && cache.roster.people) || {}, progs = {};
              programsOf(cache.cfg).forEach(function (p) { progs[p.id] = p; });
              return {
                attendance: allAtt().sort(function (x, y) { return x.ts < y.ts ? -1 : 1; }).map(function (x) {
                  var p = people[x.id] || {}, pr = progs[x.pid] || {};
                  return [x.ts, x.id, p.n || '', p.z || '', pr.name || x.pid, pr.points || 0, x.method, x.pid, x.date, p.b || ''];
                })
              };
            }
            if (!isAdmin) throw err('관리자 비밀번호가 맞지 않아요.');
            var st = stats();
            var pool = st.completers.filter(function (x) { return !x.drawn; });
            if (!pool.length) throw err('추첨할 사람이 없어요. (모든 프로그램을 돈 사람 중 아직 안 뽑힌 사람)');
            var arr = new Uint32Array(1); crypto.getRandomValues(arr);
            var w = pool[arr[0] % pool.length];
            var label = s(req.label) || '경품';
            return F.setDoc(F.doc(F.collection(db, 'draws')), { at: F.serverTimestamp(), label: label, id: w.id, name: w.name, zone: w.zone }).then(function () {
              return { winner: { id: w.id, name: w.name, zone: w.zone, label: label }, poolSize: pool.length };
            });
          });
        }
        if (!isAdmin) throw err('관리자 비밀번호가 맞지 않아요.');
        if (a === 'resetDraws') {
          return F.getDocs(F.collection(db, 'draws')).then(function (qs) {
            var b = F.writeBatch(db);
            qs.docs.forEach(function (d) { b.delete(d.ref); });
            return b.commit();
          }).then(function () { return { ok: true }; });
        }
        if (a === 'changeSecrets') {
          var nc = s(req.newCode), np = s(req.newPin);
          if (!/^\d{6}$/.test(nc)) throw err('행사 코드는 숫자 6자리로 정해 주세요.');
          if (!/^\d{4,8}$/.test(np)) throw err('관리자 비밀번호는 숫자 4~8자리로 정해 주세요.');
          if (nc === np) throw err('행사 코드와 관리자 비밀번호는 달라야 해요.');
          var uid = auth.currentUser.uid;
          return F.setDoc(D('priv/secrets'), { code: nc, pin: np }).then(function () {
            return Promise.all([
              F.setDoc(D('admins/' + uid), { pin: np, at: F.serverTimestamp() }),
              F.setDoc(D('staff/' + uid), { code: nc, at: F.serverTimestamp() })
            ]);
          }).then(function () { staffOk = null; return { ok: true }; });
        }
        if (a === 'saveSettings') {
          return loadCfg(true).then(function (c) {
            var ns = req.settings || {}, upd = {};
            ['eventName', 'parishName', 'start', 'end', 'prizeLabels'].forEach(function (k) { upd[k] = ns[k] != null ? s(ns[k]) : (c[k] || ''); });
            upd.qrOn = ns.qrOn != null ? !!ns.qrOn : c.qrOn === true;
            upd.drawMode = (ns.drawMode != null ? ns.drawMode : c.drawMode) === 'points' ? 'points' : 'all';
            upd.drawMin = Math.max(0, Math.round(Number(ns.drawMin != null ? ns.drawMin : c.drawMin) || 0));
            var cur = settingsOf(c);
            if (ns.drawAll != null || ns.drawPts != null) { upd.drawAll = ns.drawAll != null ? !!ns.drawAll : cur.drawAll; upd.drawPts = ns.drawPts != null ? !!ns.drawPts : cur.drawPts; }
            else if (ns.drawMode != null) { upd.drawAll = upd.drawMode === 'all'; upd.drawPts = upd.drawMode === 'points'; }
            else { upd.drawAll = cur.drawAll; upd.drawPts = cur.drawPts; }
            upd.drawMode = upd.drawPts && !upd.drawAll ? 'points' : 'all';
            if (!/^\d{4}-\d{2}-\d{2}$/.test(upd.start) || !/^\d{4}-\d{2}-\d{2}$/.test(upd.end)) throw err('시작·끝 날짜를 넣어 주세요.');
            if (upd.start > upd.end) throw err('시작 날짜가 끝 날짜보다 늦어요.');
            upd.startAt = F.Timestamp.fromDate(kstMidnight(upd.start));
            upd.endAt = F.Timestamp.fromDate(new Date(kstMidnight(upd.end).getTime() + 24 * 3600e3));
            return F.setDoc(D('pub/config'), upd, { merge: true }).then(function () { return loadCfg(true); }).then(function (c2) { return { settings: settingsOf(c2) }; });
          });
        }
        if (a === 'savePrograms') {
          return Promise.all([loadCfg(true), F.getDoc(D('priv/tokens'))]).then(function (xs) {
            var c = xs[0], tokens = xs[1].exists() ? xs[1].data() : {};
            var old = programsOf(c), seen = {}, list = [], active = {}, repeat = {};
            (req.programs || []).forEach(function (p) {
              var id = s(p.id) || ('P' + PD.token(5));
              while (seen[id]) id = 'P' + PD.token(5);
              seen[id] = true;
              var name = s(p.name);
              if (!name) throw err('이름 없는 프로그램이 있어요.');
              var pts = Math.max(0, Math.round(Number(p.points) || 0));
              if (!tokens[id]) tokens[id] = PD.token(10);
              var on = p.active !== false;
              var np = PD.normProgram({ id: id, name: name, points: pts, date: p.date, repeat: !!p.repeat, required: p.required == null ? '' : !!p.required, note: p.note, coupon: p.coupon, couponText: p.couponText });
              list.push({ id: id, name: name, points: pts, active: on, date: np.date, repeat: np.repeat, required: np.required, note: np.note, coupon: np.coupon, couponText: np.couponText });
              active[id] = on; repeat[id] = np.repeat;
            });
            old.forEach(function (p) { if (!seen[p.id]) { list.push({ id: p.id, name: p.name, points: p.points, active: false, date: p.date, repeat: p.repeat, required: p.required, note: p.note, coupon: p.coupon, couponText: p.couponText }); active[p.id] = false; repeat[p.id] = p.repeat; } });
            var b = F.writeBatch(db);
            b.set(D('pub/config'), { programs: list, active: active, repeat: repeat }, { merge: true });
            b.set(D('priv/tokens'), tokens);
            Object.keys(tokens).forEach(function (id) { b.set(D('qr/' + tokens[id]), { prog: id }); });
            return b.commit().then(function () {
              cache.tokens = tokens;
              return loadCfg(true);
            }).then(function (c2) { return { programs: programsOf(c2, tokens) }; });
          });
        }
        if (a === 'saveRoster') {
          var ids = {}, dup = [], rows = [];
          (req.rows || []).forEach(function (r) {
            var id = PD.personKey(r.id), name = s(r.name), zone = s(r.zone), ban = s(r.ban);
            if (!id || !name) return;
            if (/[\/.]|__/.test(id)) throw err('개인번호에 / . __ 는 쓸 수 없어요: ' + id);
            if (ids[id]) { dup.push(id); return; }
            ids[id] = true;
            rows.push([id, name, zone, ban]);
          });
          if (!rows.length) throw err('명단에 개인번호·이름이 있는 줄이 없어요.');
          return Promise.all(rows.map(function (r) { return personHash(r[0], r[1]); })).then(function (hs) {
            var people = {};
            rows.forEach(function (r, i) { people[r[0]] = { n: r[1], z: r[2], h: hs[i] }; if (r[3]) people[r[0]].b = r[3]; });
            var b = F.writeBatch(db);
            b.set(D('priv/roster'), { people: people });
            b.update(D('pub/config'), { zones: F.deleteField() });   // 개인번호→구역은 공개 문서에 두지 않음(명단은 봉사자만)
            return b.commit().then(function () {
              cache.roster = { people: people };
              return { count: rows.length, duplicates: dup };
            });
          });
        }
        throw err('알 수 없는 요청이에요: ' + a);
      });
    });
  }

  // ---------- 처음 설정 (한 번만) ----------
  function setup(code, pin) {
    code = s(code); pin = s(pin);
    if (!/^\d{6}$/.test(code)) return Promise.reject(err('행사 코드는 숫자 6자리로 정해 주세요.'));
    if (!/^\d{4,8}$/.test(pin)) return Promise.reject(err('관리자 비밀번호는 숫자 4~8자리로 정해 주세요.'));
    if (code === pin) return Promise.reject(err('행사 코드와 관리자 비밀번호는 달라야 해요.'));
    return init(window.PD_CONFIG).then(function (u) {
      return F.getDoc(D('pub/config')).then(function (c) {
        if (c.exists()) throw err('이미 처음 설정이 끝났어요. 관리자 화면을 써 주세요.');
        return u;
      });
    }).then(function (u) {
      return F.setDoc(D('priv/secrets'), { code: code, pin: pin }).catch(function (e) {
        if (denied(e)) throw err('이미 처음 설정이 끝났어요. 관리자 화면을 써 주세요.');
        throw e;
      }).then(function () {
        return Promise.all([
          F.setDoc(D('staff/' + u.uid), { code: code, at: F.serverTimestamp() }),
          F.setDoc(D('admins/' + u.uid), { pin: pin, at: F.serverTimestamp() })
        ]);
      }).then(function () {
        var now = new Date(), start = kstDate(now);
        var e = new Date(now.getTime()); e.setFullYear(e.getFullYear() + 1); var end = kstDate(new Date(e.getTime() - 24 * 3600e3));
        var b = F.writeBatch(db);
        b.set(D('pub/config'), {
          eventName: '본당설립 50주년 기념행사', parishName: '', start: start, end: end, prizeLabels: '1등,2등,3등',
          startAt: F.Timestamp.fromDate(kstMidnight(start)), endAt: F.Timestamp.fromDate(new Date(kstMidnight(end).getTime() + 24 * 3600e3)),
          programs: [], active: {}, repeat: {}, zones: {}
        });
        b.set(D('priv/roster'), { people: {} });
        b.set(D('priv/tokens'), {});
        for (var i = 0; i < SHARDS; i++) b.set(D('sc/s' + i), { last: '' });
        return b.commit();
      });
    });
  }

  return { call: call, setup: setup, shardOf: shardOf, personHash: personHash, _cache: cache };
})();
