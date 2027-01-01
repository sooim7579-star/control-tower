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
 *   staff/{uid}, admins/{uid}  코드·비밀번호를 맞힌 기기 (청년용 코드로 들어오면 staff에 y: true)
 *
 * 청년 프로그램(본당과 따로 도는 칸): 같은 구조를 앞에 y를 붙인 곳에 저장해요.
 *   y/config · y/tokens · y/rank · ysc/s0..s63 · ydraws/* · ytrash/* · ytrashp/*
 *   명단(priv/roster)·비밀(priv/secrets)·기기(staff, admins)는 본당과 같이 써요.
 *   FBAPI = 본당, FBAPI_Y = 청년.
 */
function makeFBAPI(Y) {
  'use strict';
  var SHARDS = 64;
  var KEYS_META = { last: 1, lh: 1, lt: 1, fx: 1 };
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
  // 이름·생년월일로 찾기 열쇠(생년월일은 저장하지 않고 이 열쇠만 문서 이름으로 씀)
  function birth8(v) { var d = s(v).replace(/\D/g, ''); return /^(19|20)\d{6}$/.test(d) ? d : ''; }
  function fdKey(name, birth) { return sha256hex('fd|' + nameKey(name) + '|' + birth8(birth)); }
  // 명단 올릴 때: 이름·생년월일 열쇠(fd)와 세례명(pn) 문서 만들기. 숨긴 분은 빼요
  function lookupDocs(rows, people, hs, has) {
    if (!has.birth && !has.bap) return Promise.resolve(false);
    var fd = {}, pn = [], nfd = 0;
    return Promise.all(rows.map(function (r) { return has.birth && r[6] && !(people[r[0]] || {}).x ? fdKey(r[1], r[6]) : null; })).then(function (ks) {
      rows.forEach(function (r, i) {
        var pe = people[r[0]] || {};
        if (pe.x) return;
        if (ks[i]) nfd++;
        if (ks[i]) { var f = fd[ks[i]] || (fd[ks[i]] = { p: [], s: [] }); f.p.push(r[0]); f.s.push(pe.s || ''); }
        if (has.bap && pe.s) pn.push({ path: 'pn/' + hs[i], data: { s: pe.s } });
      });
      var items = Object.keys(fd).map(function (k) { return { path: 'fd/' + k, data: fd[k] }; }).concat(pn);
      return batchWrite(items);
    }).then(function () {
      // 이름·생년월일 칸은 교적 원본처럼 대부분의 분이 들어 있는 파일을 올렸을 때만 켜요(테스트 몇 명만 올려도 켜지지 않게)
      var vis = Object.keys(people).filter(function (id) { return !people[id].x; }).length;
      if (has.birth && nfd >= Math.max(1, vis * 0.7)) return F.setDoc(MAIN('pub/config'), { fdOn: true }, { merge: true }).then(function () { return true; });
      return false;
    });
  }
  function batchWrite(items) {   // [{path, data}] 를 450개씩 나눠 저장
    var chunks = []; for (var i = 0; i < items.length; i += 450) chunks.push(items.slice(i, i + 450));
    return chunks.reduce(function (pr, ch) { return pr.then(function () { var b = F.writeBatch(db); ch.forEach(function (x) { b.set(MAIN(x.path), x.data); }); return b.commit(); }); }, Promise.resolve());
  }
  function withTimeout(p, ms) {
    return Promise.race([p.then(function () { return false; }), new Promise(function (r) { setTimeout(function () { r(true); }, ms); })]);
  }
  function denied(e) { return e && (e.code === 'permission-denied' || /permission/i.test(e.message || '')); }
  function needSecErr() { var e = err('명단을 바꾸려면 보안 번호를 한 번 더 넣어야 해요.'); e.needSec = true; return e; }

  // ---------- 보안 번호(관리자들끼리만 아는 번호) ----------
  // 암호화한 값(rh)만 priv/secrets에 저장. 맞으면 이 기기는 30분 동안 명단 작업·초기화를 할 수 있어요.
  // 틀린 시도는 priv/rlock에 세고, 10분 안에 5번 틀리면 모든 기기에서 10분 동안 막혀요(보안 규칙이 검사).
  var SEC_TRIES = 5, SEC_LOCK_MIN = 10;
  function secHash(num) { return sha256hex('pd-sec|' + s(num)); }
  function unlockSec(num) {
    num = s(num);
    if (!/^\d{6,8}$/.test(num)) return Promise.reject(err('보안 번호는 숫자 6~8자리예요.'));
    return init(window.PD_CONFIG).then(function (u) {
      return Promise.all([secHash(num), F.getDoc(MAIN('priv/rlock')), F.getDoc(MAIN('pub/config'))]).then(function (xs) {
        var h = xs[0], d = xs[1].exists() ? xs[1].data() : null, c = xs[2].exists() ? xs[2].data() : {};
        if (!c.secSet) throw err('보안 번호가 아직 정해지지 않았어요. 관리자 화면 맨 아래 \'보안 번호\' 칸에서 먼저 정해 주세요.');
        var atMs = d && d.at && d.at.toMillis ? d.at.toMillis() : 0, now = Date.now();
        var fresh = d && atMs > now - SEC_LOCK_MIN * 60e3;
        if (fresh && d.n >= SEC_TRIES) throw err('보안 번호를 ' + SEC_TRIES + '번 틀려서 잠시 막혔어요. ' + Math.max(1, Math.ceil((atMs + SEC_LOCK_MIN * 60e3 - now) / 60e3)) + '분 뒤에 다시 해 주세요.');
        function attempt(n) {
          var b = F.writeBatch(db);
          b.set(MAIN('priv/rlock'), { n: n, at: F.serverTimestamp() });
          b.set(MAIN('rtry/' + u.uid), { h: h, at: F.serverTimestamp() });
          return b.commit().then(function () { return n; });
        }
        var n1 = fresh ? (d.n || 0) + 1 : 1;
        return attempt(n1).catch(function (e) {
          if (!denied(e)) throw e;
          var n2 = n1 === 1 && d ? (d.n || 0) + 1 : 1;   // 시계 차이로 잠금 시간이 엇갈리면 다른 쪽으로 한 번 더
          if (n2 > SEC_TRIES) throw err('보안 번호를 ' + SEC_TRIES + '번 틀려서 잠시 막혔어요. ' + SEC_LOCK_MIN + '분 뒤에 다시 해 주세요.');
          return attempt(n2);
        }).then(function (n) {
          // 맞는 번호면 틀린 횟수를 0으로 되돌릴 수 있어요(규칙이 확인) → 이것으로 맞았는지 알아요
          return F.setDoc(MAIN('priv/rlock'), { n: 0, at: F.serverTimestamp() }).then(function () { return { ok: true }; }, function (e) {
            if (!denied(e)) throw e;
            var left = SEC_TRIES - n;
            throw err('보안 번호가 맞지 않아요. ' + (left > 0 ? SEC_LOCK_MIN + '분 안에 ' + left + '번 더 해 볼 수 있어요.' : SEC_LOCK_MIN + '분 동안 막혔어요.'));
          });
        });
      });
    });
  }
  // 보안 번호로 초기화: 바꿀 것만(관리자 비밀번호·행사 코드·청년용 코드). 명단·행사·출석 기록은 건드리지 않아요.
  function resetBySec(req) {
    var np = s(req.newPin), nc = s(req.newCode), ny = s(req.newYcode);
    if (!np && !nc && !ny) return Promise.reject(err('새로 정할 관리자 비밀번호나 코드를 하나 이상 넣어 주세요.'));
    if (np && !/^\d{4,8}$/.test(np)) return Promise.reject(err('관리자 비밀번호는 숫자 4~8자리로 정해 주세요.'));
    if (nc && !/^\d{6}$/.test(nc)) return Promise.reject(err('행사 코드는 숫자 6자리로 정해 주세요.'));
    if (ny && !/^\d{6}$/.test(ny)) return Promise.reject(err('청년용 코드는 숫자 6자리로 정해 주세요.'));
    var vals = [np, nc, ny].filter(Boolean);
    if (vals.length !== Object.keys(vals.reduce(function (o, x) { o[x] = 1; return o; }, {})).length) return Promise.reject(err('관리자 비밀번호·행사 코드·청년용 코드는 서로 달라야 해요.'));
    return unlockSec(req.sec).then(function () {
      var upd = {}; if (np) upd.pin = np; if (nc) upd.code = nc; if (ny) upd.ycode = ny;
      return F.setDoc(D('priv/secrets'), upd, { merge: true }).catch(function (e) {
        if (denied(e)) throw err('저장이 거절됐어요. 새 값이 지금 쓰는 다른 코드나 비밀번호와 같을 수 있어요. 다른 번호로 해 주세요.');
        throw e;
      });
    }).then(function () {
      var uid = auth.currentUser.uid, w = [];
      if (np) w.push(F.setDoc(D('admins/' + uid), { pin: np, at: F.serverTimestamp() }));
      if (nc) w.push(F.setDoc(D('staff/' + uid), { code: nc, at: F.serverTimestamp() }));
      else if (ny) w.push(F.setDoc(D('staff/' + uid), { code: ny, at: F.serverTimestamp(), y: true }));
      resetStaff();
      return Promise.all(w).catch(function () {}).then(function () { return { ok: true, code: nc, pin: np, ycode: ny }; });
    });
  }

  // ---------- 연결 ----------
  function init(conf) {
    if (ready) return ready;
    var sh = window.__PDFB;
    if (sh) { F = sh.F; db = sh.db; auth = sh.auth; ready = sh.ready; return ready; }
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
    window.__PDFB = { F: F, db: db, auth: auth, ready: ready };
    return ready;
  }
  // 청년 쪽은 저장 위치 앞에 y를 붙여요(명단·비밀·기기는 같이 씀)
  var YMAP = { 'pub/config': 'y/config', 'pub/rank': 'y/rank', 'priv/tokens': 'y/tokens' };
  function R(path) {
    if (!Y) return path;
    if (YMAP[path]) return YMAP[path];
    if (/^(sc|draws|trash|trashp)(\/|$)/.test(path)) return 'y' + path;
    return path;
  }
  function D(path) { return F.doc(db, R(path)); }
  function MAIN(path) { return F.doc(db, path); }   // 본당·청년 공통 문서(바꾸지 않은 경로)
  function C(name) { return F.collection(db, R(name)); }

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
    return { eventName: (!c.eventName || c.eventName === '본당의 날') ? '본당설립 50주년 기념행사' : c.eventName, parishName: c.parishName || '', start: c.start || '', end: c.end || '', prizeLabels: c.prizeLabels || '1등,2등,3등', qrOn: c.qrOn === true, drawMode: c.drawMode === 'points' ? 'points' : 'all', drawMin: Math.max(0, Math.round(Number(c.drawMin) || 0)), drawAll: c.drawAll != null ? c.drawAll === true : c.drawMode !== 'points', drawPts: c.drawPts != null ? c.drawPts === true : c.drawMode === 'points', secSet: c.secSet === true, fdOn: c.fdOn === true, lockSet: c.lock != null, yMin: c.yAge && c.yAge.min != null ? Number(c.yAge.min) : 19, yMax: c.yAge && c.yAge.max != null ? Number(c.yAge.max) : 45 };
  }
  function programsOf(c, tokens) {
    var lk = c.lock || {};
    return (c.programs || []).map(function (p) {
      return withLock(lk[p.id] === true, PD.normProgram({ id: p.id, name: p.name, points: p.points, active: p.active !== false, token: tokens ? (tokens[p.id] || '') : '',
        date: p.date, repeat: !!p.repeat, required: p.required == null ? '' : !!p.required, note: p.note, coupon: !!p.coupon, couponText: p.couponText }));
    });
  }
  function withLock(on, p) { p.locked = on; return p; }
  function lockedMsg(p) { return err('🔒 ' + p.name + ' 행사는 잠겨 있어요. 관리자만 열 수 있어요.'); }
  function groupsOf(o) { return Array.isArray(o && o.g) ? o.g.filter(function (x) { return typeof x === 'string' && x; }) : []; }
  function cleanGroups(l) {   // '레지오, 성가대' 또는 배열 → 겹치지 않는 이름 목록
    var out = [];
    (Array.isArray(l) ? l : String(l == null ? '' : l).split(/[,，、·;\n\/]+/)).forEach(function (x) { x = String(x).trim().slice(0, 40); if (x && out.indexOf(x) < 0) out.push(x); });
    return out.slice(0, 20);
  }
  function visAtt() {   // 숨긴 신자의 출석은 기록은 남기되 집계(현황판·엑셀)에서는 빼요
    var people = (cache.roster && cache.roster.people) || {};
    return allAtt().filter(function (x) { return !(people[x.id] && people[x.id].x); });
  }
  function rosterOf(r, hidden) {
    var people = (r && r.people) || {};
    return Object.keys(people).filter(function (id) { return !people[id].x === !hidden; }).map(function (id) { return { id: id, name: people[id].n || '', zone: people[id].z || '', ban: people[id].b || '', groups: groupsOf(people[id]), why: people[id].x || '' }; })
      .sort(function (a, b) { return a.id.localeCompare(b.id, 'ko', { numeric: true }); });
  }
  function attOf(shardData) {
    var out = [];
    Object.keys(shardData || {}).forEach(function (k) {
      if (KEYS_META[k]) return;
      var v = shardData[k];
      if (!v || !v.p) return;
      var t = v.t && v.t.toDate ? v.t.toDate() : new Date();
      out.push({ ts: kstStamp(t), date: kstDate(t), id: v.p, pid: v.g, method: v.b || '', key: k });
    });
    return out;
  }
  function allAtt() {
    var out = [];
    Object.keys(cache.shards).forEach(function (k) { out = out.concat(attOf(cache.shards[k])); });
    return out;
  }
  // 일반 코드면 {code}, 청년용 코드면 {code, y: true}로 기기를 등록해요. 본당·청년이 같이 씀.
  function becomeStaff(code, pin) {
    return init(window.PD_CONFIG).then(function (u) {
      if (!s(code)) throw err('행사 코드를 넣어 주세요.');
      var ref = D('staff/' + u.uid);
      return F.setDoc(ref, { code: s(code), at: F.serverTimestamp() }).then(function () { window.__PDyouth = false; }, function (e) {
        if (!denied(e)) throw e;
        return F.setDoc(ref, { code: s(code), at: F.serverTimestamp(), y: true }).then(function () { window.__PDyouth = true; }, function (e2) {
          if (denied(e2)) throw err('행사 코드가 맞지 않아요.');
          throw e2;
        });
      }).then(function () {
        if (!s(pin)) return false;
        return F.setDoc(D('admins/' + u.uid), { pin: s(pin), at: F.serverTimestamp() }).then(function () { return true; }, function () { return false; });
      });
    });
  }
  function staff(req) {
    var key = s(req.code) + '|' + s(req.pin), m = window.__PDstaff;
    if (m && m.key === key) return m.p;
    var p = becomeStaff(req.code, req.pin);
    window.__PDstaff = { key: key, p: p };
    p.catch(function () { window.__PDstaff = null; });
    return p;
  }
  function resetStaff() { window.__PDstaff = null; }
  function live() {
    // 현황판용 실시간 연결: 출석 묶음 + 추첨. 바뀐 문서만 다시 받아요.
    // 12/30: 묶음 64개를 하나씩 듣던 것을 '묶음 모음' 한 번 듣기로(보안 규칙 확인 읽기가 64번→1번).
    //        화면을 2분 넘게 안 보면(다른 앱·화면 꺼짐) 잠시 끊고, 다시 보면 이어요(무료 읽기 한도 아끼기).
    // 12/31: 한도 초과 오류면 30분 쉬기, 오래 손대지 않은 화면은 멈추기(idle). 둘 다 화면 위 띠로 알려요.
    if (cache.live) return cache.livePromise;
    if (cache.paused && typeof document !== 'undefined' && document.hidden) return Promise.resolve();
    if (cache.idle) return Promise.resolve();
    if (Date.now() < (cache.errUntil || 0)) return cache.everLive ? Promise.resolve() : Promise.reject(cache.lastErr || err('잠시 뒤 다시 해 주세요.'));
    cache.live = true; cache.paused = false;
    var need = 2, got = 0;
    cache.livePromise = new Promise(function (res, rej) {
      function one() { got++; if (got === need) res(); }
      var firstS = true, cacheT = null;
      // 처음 받은 것이 기기 안 저장본(옛 숫자)이면 서버 것을 4초까지 기다렸다가 넘겨요.
      function doneS() { if (firstS) { firstS = false; clearTimeout(cacheT); one(); } }
      cache.subs.push(F.onSnapshot(C('sc'), { includeMetadataChanges: true }, function (qs) {
        qs.docChanges().forEach(function (ch) {
          cache.shards[ch.doc.id] = ch.type === 'removed' ? {} : ch.doc.data({ serverTimestamps: 'estimate' });
        });
        if (firstS) { if (!qs.metadata.fromCache) doneS(); else if (!cacheT) cacheT = setTimeout(doneS, 4000); }
        cache.everLive = true;
      }, function (e) { clearTimeout(cacheT); liveErr(e); if (firstS) { firstS = false; rej(e); } }));
      var firstD = true;
      cache.subs.push(F.onSnapshot(C('draws'), function (qs) {
        cache.draws = qs.docs.map(function (d) {
          var x = d.data({ serverTimestamps: 'estimate' });
          return { ts: x.at && x.at.toDate ? kstStamp(x.at.toDate()) : '', label: x.label, id: x.id, name: x.name, zone: x.zone, _doc: d.id };
        }).sort(function (a, b) { return a.ts < b.ts ? -1 : 1; });
        if (firstD) { firstD = false; one(); }
      }, function (e) { liveErr(e); if (firstD) rej(e); }));
      cache.subs.push(F.onSnapshot(D('pub/config'), function (snap) { if (snap.exists()) cache.cfg = snap.data(); }, function () {}));
    });
    cache.livePromise.catch(function () { stopLive(); });
    return cache.livePromise;
  }
  function stopLive() {
    cache.subs.forEach(function (u) { try { u(); } catch (e) {} });
    cache.subs = []; cache.live = false;
  }
  function liveErr(e) {
    // 듣기가 오류로 끊기면 바로 다시 붙지 않고 쉬어요(다시 붙을 때마다 읽기가 쌓이니까).
    // 한도 초과면 30분 쉬고 화면에 알려요. 그 밖의 오류는 다음 새로 받기 때(15초 뒤) 다시 붙어요.
    var quota = e && (e.code === 'resource-exhausted' || /quota/i.test(e.message || ''));
    try { console.warn('PD live error', e && e.code); } catch (x) {}
    cache.lastErr = e; if (quota) cache.errUntil = Date.now() + 30 * 60000;
    stopLive();
    if (quota) try { document.dispatchEvent(new CustomEvent('pd-liveerr')); } catch (x) {}
  }
  // 오래 손대지 않으면 실시간 연결을 멈춰요. 보통 3시간, TV 큰 화면은 8시간(시험 때는 window.PD_IDLE_MS).
  var lastAct = Date.now();
  function wake(retry) { lastAct = Date.now(); if (cache.idle) { cache.idle = false; } if (retry) cache.errUntil = 0; }
  if (typeof document !== 'undefined') {
    var hideT = null;
    document.addEventListener('visibilitychange', function () {
      clearTimeout(hideT);
      if (document.hidden) hideT = setTimeout(function () { if (cache.live && document.hidden) { stopLive(); cache.paused = true; } }, 120000);
      else if (cache.paused) { cache.paused = false; live(); }
    });
    ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (t) { document.addEventListener(t, wake, { passive: true, capture: true }); });
    setInterval(function () {
      var lim = window.PD_IDLE_MS || (/\/tv/.test(location.hash) ? 8 : 3) * 3600e3;
      if (cache.live && Date.now() - lastAct > lim) {
        stopLive(); cache.idle = true;
        try { document.dispatchEvent(new CustomEvent('pd-idle')); } catch (e) {}
      }
    }, 60000);
  }
  function stats() {
    var c = cache.cfg, today = kstDate(new Date());
    var st = settingsOf(c);
    var out = PD.computeStats(st, rosterOf(cache.roster), programsOf(c), visAtt(), cache.draws, today);
    out.settings = st;
    out.today = today;
    maybeWriteRank(out);
    return out;
  }
  function maybeWriteRank(st) {
    // 참여자 화면용 순위 요약(이름 없음). 1분에 한 번만 씀.
    if (Y || Date.now() - cache.rankAt < 60000) return;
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
  // 본인 QR 출석이 되는 날(보안 규칙이 봄): 날짜 있는 행사는 그 날 YYYYMMDD, 날짜 없거나 매번 인정이면 0(기간 안 아무 날)
  function dayMapOf(programs) {
    var m = {};
    (programs || []).forEach(function (p) { var d = PD.normProgram(p); m[p.id] = d.date && !d.repeat ? Number(d.date.replace(/-/g, '')) : 0; });
    return m;
  }
  function sameMap(a, b) { a = a || {}; b = b || {}; var ka = Object.keys(a), kb = Object.keys(b); return ka.length === kb.length && ka.every(function (k) { return a[k] === b[k]; }); }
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


  // ---------- 자료 고치기·지우기·휴지통 (관리자) ----------
  // 바꾸기 하나 = { add:[{s,k,v}] 넣을 출석, rm:[{s,k,v}] 뺄 출석, roster:{번호: 새값|null}, rosterSet: 명단 통째, drawAdd:[{doc,data}], drawRm:[{doc,data}] }
  // 실행하면서 거꾸로 되돌리는 바꾸기를 휴지통(trash)에 같이 저장 → 복원은 그걸 그대로 실행
  function findRecs(pred) {
    var out = [];
    Object.keys(cache.shards).forEach(function (sid) {
      var d = cache.shards[sid] || {};
      Object.keys(d).forEach(function (k) {
        if (KEYS_META[k]) return;
        var v = d[k];
        if (v && v.p && pred(k, v)) out.push({ s: sid, k: k, v: v });
      });
    });
    return out;
  }
  function newRec(id, prog, t, method) {
    var v = { p: id, g: prog.id, t: t, b: method }, k = id + '__' + prog.id;
    if (prog.repeat) { v.d = Number(kstDate(t.toDate()).replace(/-/g, '')); k += '__' + v.d; }
    return { s: shardOf(id), k: k, v: v };
  }
  // 청년 칸 저장 자리가 없으면 만들어요(관리자가 들어올 때 한 번). 청년 칸은 모든 봉사자 기기에 보여요.
  function ensureY() {
    return F.getDoc(F.doc(db, 'y/config')).then(function (y0) {
      if (y0.exists()) return;
      return F.getDoc(F.doc(db, 'pub/config')).then(function (pc) {
        var c = pc.data() || {};
        var b = F.writeBatch(db);
        b.set(F.doc(db, 'y/config'), {
          eventName: '청년 프로그램', parishName: c.parishName || '', start: c.start, end: c.end, startAt: c.startAt, endAt: c.endAt,
          prizeLabels: '1등,2등,3등', qrOn: false, drawAll: true, drawPts: false, drawMin: 0, drawMode: 'all',
          programs: [], active: {}, repeat: {}
        });
        b.set(F.doc(db, 'y/tokens'), {});
        for (var i = 0; i < SHARDS; i++) b.set(F.doc(db, 'ysc/s' + i), { last: '' });
        return b.commit();
      });
    }).catch(function () {});
  }
  function hasKey(k, id) { var d = cache.shards[shardOf(id)] || {}; return !!d[k]; }
  function cleanV(v) { var o = {}; Object.keys(v).forEach(function (x) { if (v[x] !== undefined) o[x] = v[x]; }); return o; }
  function commitChange(ch, meta) {
    ch.add = ch.add || []; ch.rm = ch.rm || []; ch.drawAdd = ch.drawAdd || []; ch.drawRm = ch.drawRm || [];
    var people = (cache.roster && cache.roster.people) || {};
    var inv = { add: ch.rm, rm: ch.add, drawAdd: ch.drawRm, drawRm: ch.drawAdd };
    if (ch.roster) { inv.roster = {}; Object.keys(ch.roster).forEach(function (id) { inv.roster[id] = people[id] || null; }); }
    if (ch.rosterSet) inv.rosterSet = people;
    if (ch.cfgSet) { var cc = cache.cfg || {}; inv.cfgSet = { programs: cc.programs || [], active: cc.active || {}, repeat: cc.repeat || {} }; }
    // 신자 명단은 지우지 않아요: 빼기는 숨김(x), 통째로 바꿀 때도 없는 분은 그대로 남김(보안 규칙도 같은 검사)
    if (ch.roster) Object.keys(ch.roster).forEach(function (id) {
      if (ch.roster[id] === null) ch.roster[id] = people[id] ? Object.assign({}, people[id], { x: people[id].x || '숨김' }) : undefined;
      if (ch.roster[id] === undefined) delete ch.roster[id];
    });
    if (ch.rosterSet) { var rs = Object.assign({}, ch.rosterSet); Object.keys(people).forEach(function (id) { if (!rs[id]) rs[id] = people[id]; }); ch.rosterSet = rs; }
    var b = F.writeBatch(db), byShard = {};
    if (ch.cfgSet) { ch.cfgSet.day = dayMapOf(ch.cfgSet.programs); b.set(D('pub/config'), ch.cfgSet, { mergeFields: ['programs', 'active', 'repeat', 'day'] }); }
    ch.rm.forEach(function (r) { (byShard[r.s] = byShard[r.s] || {})[r.k] = null; });
    ch.add.forEach(function (r) { (byShard[r.s] = byShard[r.s] || {})[r.k] = cleanV(r.v); });
    Object.keys(byShard).forEach(function (sid) {
      var args = [D('sc/' + sid), 'fx', F.serverTimestamp()];   // fx = 관리자 고치기 표시(보안 규칙이 확인)
      Object.keys(byShard[sid]).forEach(function (k) { args.push(new F.FieldPath(k), byShard[sid][k] === null ? F.deleteField() : byShard[sid][k]); });
      b.update.apply(b, args);
    });
    if (ch.rosterSet) b.set(D('priv/roster'), { people: ch.rosterSet });
    else if (ch.roster && Object.keys(ch.roster).length) {
      var ra = [D('priv/roster')];
      Object.keys(ch.roster).forEach(function (id) { ra.push(new F.FieldPath('people', id), ch.roster[id] === null ? F.deleteField() : ch.roster[id]); });
      b.update.apply(b, ra);
    }
    ch.drawRm.forEach(function (x) { b.delete(D('draws/' + x.doc)); });
    ch.drawAdd.forEach(function (x) { b.set(D('draws/' + x.doc), x.data); });
    var tid = null;
    if (meta) {
      tid = F.doc(C('trash')).id;
      var parts = [], CH = 2000;
      for (var i = 0; i < inv.add.length; i += CH) parts.push({ add: inv.add.slice(i, i + CH) });
      parts.push({ rm: inv.rm.map(function (r) { return { s: r.s, k: r.k }; }), roster: inv.roster || null, rosterSet: inv.rosterSet || null, cfgSet: inv.cfgSet || null, drawAdd: inv.drawAdd, drawRm: inv.drawRm.map(function (x) { return { doc: x.doc }; }) });
      parts.forEach(function (pt, i) { b.set(D('trashp/' + tid + '_' + i), pt); });
      b.set(D('trash/' + tid), { at: F.serverTimestamp(), kind: meta.kind, label: meta.label, n: meta.n || 0, parts: parts.length });
    }
    return b.commit().catch(function (e) {
      if (denied(e) && (ch.roster || ch.rosterSet)) throw needSecErr();
      if (denied(e) && (ch.add.length || ch.rm.length) && Object.keys((cache.cfg && cache.cfg.lock) || {}).length) { var le = err('잠근 행사가 있어서 출석을 고치려면 보안 번호가 한 번 더 필요해요.'); le.needSec = true; throw le; }
      throw e;
    }).then(function () {
      if (!cache.roster) cache.roster = { people: {} };
      if (ch.rosterSet) cache.roster.people = ch.rosterSet;
      else if (ch.roster) Object.keys(ch.roster).forEach(function (id) { if (ch.roster[id] === null) delete cache.roster.people[id]; else cache.roster.people[id] = ch.roster[id]; });
      if (ch.cfgSet) return loadCfg(true).then(function () { return { ok: true, trash: tid }; });
      return { ok: true, trash: tid };
    });
  }
  function progDiff(oldL, newL) {   // 휴지통에 보일 행사 목록 바뀐 내용
    var o = {}, out = [];
    oldL.forEach(function (p) { o[p.id] = p; });
    newL.forEach(function (p) {
      var q = o[p.id];
      if (!q) { if (p.active !== false) out.push('추가 ' + p.name); return; }
      if (q.active !== false && p.active === false) { out.push('뺌 ' + q.name); return; }
      if (q.active === false && p.active !== false) out.push('다시 켬 ' + p.name);
      if (q.name !== p.name) out.push(q.name + '→' + p.name);
      if (Number(q.points) !== Number(p.points)) out.push(p.name + ' ' + q.points + '→' + p.points + '점');
      if ((q.date || '') !== (p.date || '')) out.push(p.name + ' 날짜 ' + (q.date || '없음') + '→' + (p.date || '없음'));
    });
    return out.length ? out.slice(0, 3).join(', ') + (out.length > 3 ? ' 외 ' + (out.length - 3) + '개' : '') : '';
  }
  function trashList() {
    return F.getDocs(C('trash')).then(function (qs) {
      var cut = Date.now() - 30 * 864e5, old = [], items = [];
      qs.docs.forEach(function (d) {
        var x = d.data({ serverTimestamps: 'estimate' }), t = x.at && x.at.toDate ? x.at.toDate() : new Date();
        if (t.getTime() < cut) old.push({ id: d.id, parts: x.parts || 0 });
        else items.push({ tid: d.id, ts: kstStamp(t), ms: t.getTime(), kind: x.kind, label: x.label, n: x.n || 0 });
      });
      if (old.length) {   // 30일 지난 것은 비움
        var b = F.writeBatch(db);
        old.slice(0, 40).forEach(function (o) { b.delete(D('trash/' + o.id)); for (var i = 0; i < o.parts; i++) b.delete(D('trashp/' + o.id + '_' + i)); });
        b.commit().catch(function () {});
      }
      return items.sort(function (a, c) { return c.ms - a.ms; });
    });
  }
  function restoreOne(tid) {
    return F.getDoc(D('trash/' + tid)).then(function (t) {
      if (!t.exists()) throw err('휴지통에 없는 항목이에요. 이미 복원했을 수 있어요.');
      var n = t.data().parts || 0, ps = [];
      for (var i = 0; i < n; i++) ps.push(F.getDoc(D('trashp/' + tid + '_' + i)));
      return Promise.all(ps).then(function (docs) {
        var ch = { add: [], rm: [], drawAdd: [], drawRm: [] };
        docs.forEach(function (d) {
          if (!d.exists()) return;
          var x = d.data();
          if (x.add) ch.add = ch.add.concat(x.add);
          if (x.rm) ch.rm = ch.rm.concat(x.rm);
          if (x.roster) ch.roster = x.roster;
          if (x.rosterSet) ch.rosterSet = x.rosterSet;
          if (x.cfgSet) ch.cfgSet = x.cfgSet;
          if (x.drawAdd) ch.drawAdd = ch.drawAdd.concat(x.drawAdd);
          if (x.drawRm) ch.drawRm = ch.drawRm.concat(x.drawRm);
        });
        return commitChange(ch, null).then(function () {
          var b = F.writeBatch(db);
          b.delete(D('trash/' + tid));
          for (var i = 0; i < n; i++) b.delete(D('trashp/' + tid + '_' + i));
          return b.commit();
        });
      });
    });
  }
  function personName(id) { var p = ((cache.roster && cache.roster.people) || {})[id]; return p ? p.n : id; }
  function fixAction(a, req) {
    var progs = programsOf(cache.cfg), pById = {};
    progs.forEach(function (p) { pById[p.id] = p; });
    var people = (cache.roster && cache.roster.people) || {};
    function recLabel(r) { var pr = pById[r.v.g]; return personName(r.v.p) + ' · ' + (pr ? (pr.date ? Number(pr.date.slice(5, 7)) + '/' + Number(pr.date.slice(8, 10)) + ' ' : '') + pr.name : r.v.g); }
    if (a === 'records') {
      return trashList().then(function (tr) {
        return { hidden: rosterOf(cache.roster, true), attendance: allAtt().sort(function (x, y) { return x.ts < y.ts ? 1 : -1; }), draws: cache.draws.map(function (d) { return { ts: d.ts, label: d.label, id: d.id, name: d.name, zone: d.zone, key: d._doc }; }), trash: tr };
      });
    }
    if (a === 'delAtt') {
      var want = {}; (req.keys || []).forEach(function (k) { want[k] = 1; });
      var rs = findRecs(function (k) { return want[k]; });
      if (!rs.length) throw err('지울 출석 기록을 찾지 못했어요.');
      return commitChange({ rm: rs }, { kind: '출석', label: rs.length === 1 ? recLabel(rs[0]) : recLabel(rs[0]) + ' 외 ' + (rs.length - 1) + '건', n: rs.length });
    }
    if (a === 'addAtt') {
      var id = PD.personKey(req.personId), pr = pById[s(req.pid)], dt = s(req.date);
      if (!people[id]) throw err('명단에 없는 번호예요: ' + id);
      if (!pr) throw err('행사를 골라 주세요.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) throw err('날짜를 골라 주세요.');
      var r = newRec(id, pr, F.Timestamp.fromDate(new Date(dt + 'T12:00:00+09:00')), '관리자 추가');
      if (hasKey(r.k, id)) throw err('이미 이 행사 출석이 있어요.');
      return commitChange({ add: [r] }, { kind: '출석', label: recLabel(r) + ' 추가', n: 1 });
    }
    if (a === 'moveAtt') {
      var o = findRecs(function (k) { return k === s(req.key); })[0], np = pById[s(req.pid)];
      if (!o) throw err('출석 기록을 찾지 못했어요.');
      if (!np) throw err('행사를 골라 주세요.');
      var nr = newRec(o.v.p, np, o.v.t, o.v.b || '관리자 추가');
      if (nr.k === o.k) return { ok: true };
      if (hasKey(nr.k, o.v.p)) throw err('이미 그 행사 출석이 있어요.');
      return commitChange({ rm: [o], add: [nr] }, { kind: '출석', label: recLabel(o) + ' → ' + np.name, n: 1 });
    }
    if (a === 'wipeAtt') {
      var uid = auth.currentUser.uid;
      return F.setDoc(D('admins/' + uid), { pin: s(req.pin2), at: F.serverTimestamp() }).catch(function (e) {
        if (denied(e)) throw err('관리자 비밀번호가 맞지 않아요. \'보기\'를 눌러 친 숫자를 확인해 보세요.');
        throw e;
      }).then(function () {
        var all = findRecs(function () { return true; });
        var dr = req.alsoDraws ? cache.draws.map(function (d) { return { doc: d._doc, data: { at: F.Timestamp.fromDate(new Date(d.ts.replace(' ', 'T') + '+09:00')), label: d.label, id: d.id, name: d.name, zone: d.zone } }; }) : [];
        if (!all.length && !dr.length) throw err('지울 기록이 없어요.');
        return commitChange({ rm: all, drawRm: dr }, { kind: '출석', label: '출석 ' + all.length + '건 모두 지움' + (dr.length ? ' (추첨 ' + dr.length + '건 함께)' : ''), n: all.length });
      });
    }
    if (a === 'delDraw') {
      var d0 = cache.draws.filter(function (d) { return d._doc === s(req.key); })[0];
      if (!d0) throw err('추첨 기록을 찾지 못했어요.');
      return commitChange({ drawRm: [{ doc: d0._doc, data: { at: F.Timestamp.fromDate(new Date(d0.ts.replace(' ', 'T') + '+09:00')), label: d0.label, id: d0.id, name: d0.name, zone: d0.zone } }] }, { kind: '추첨', label: d0.label + ' ' + d0.name, n: 1 });
    }
    if (a === 'savePerson') {
      var oldId = PD.personKey(req.oldId), nid = PD.personKey(req.id), nm = s(req.name);
      if (!nid || !nm) throw err('이름과 개인번호를 넣어 주세요.');
      if (/[\/.]|__/.test(nid)) throw err('개인번호에 / . __ 는 쓸 수 없어요.');
      if (nid !== oldId && people[nid]) throw err((people[nid].x ? '숨긴 신자 중에 있는 번호예요(숨긴 신자 보기에서 다시 보이게 할 수 있어요): ' : '이미 명단에 있는 번호예요: ') + nid);
      if (oldId && !people[oldId]) throw err('명단에서 찾을 수 없어요.');
      return personHash(nid, nm).then(function (h) {
        var e = { n: nm, z: s(req.zone), h: h }; if (s(req.ban)) e.b = s(req.ban);
        var gl = req.groups === undefined && oldId ? groupsOf(people[oldId]) : cleanGroups(req.groups); if (gl.length) e.g = gl;
        if (oldId && people[oldId] && people[oldId].y) e.y = people[oldId].y;   // 태어난 해는 그대로
        if (oldId && people[oldId] && people[oldId].s) e.s = people[oldId].s;   // 12/30: 세례명도 그대로(고치기 하면 세례명이 지워지던 문제)
        if (oldId && people[oldId] && people[oldId].m) e.m = people[oldId].m;
        var ch = { roster: {} }; ch.roster[nid] = e;
        var label;
        if (!oldId) label = nm + ' 명단에 추가';
        else {
          var before = people[oldId], diff = [];
          if (before.n !== nm) diff.push(before.n + '→' + nm);
          if (oldId !== nid) diff.push('번호 ' + oldId + '→' + nid);
          if ((before.z || '') !== s(req.zone)) diff.push((before.z || '구역 없음') + '→' + (s(req.zone) || '구역 없음'));
          if ((before.b || '') !== s(req.ban)) diff.push((before.b || '반 없음') + '→' + (s(req.ban) || '반 없음'));
          if (groupsOf(before).join(', ') !== gl.join(', ')) diff.push('단체 ' + (groupsOf(before).join(', ') || '없음') + '→' + (gl.join(', ') || '없음'));
          label = before.n + ' 고침' + (diff.length ? ' (' + diff.join(', ') + ')' : '');
          if (oldId !== nid) {
            ch.roster[oldId] = Object.assign({}, before, { x: '번호 바뀜 → ' + nid });
            var mv = findRecs(function (k, v) { return v.p === oldId; });
            ch.rm = mv;
            ch.add = mv.map(function (r) { return newRec(nid, pById[r.v.g] || { id: r.v.g, repeat: !!r.v.d }, r.v.t, r.v.b); });
          }
        }
        return commitChange(ch, { kind: '신자', label: label, n: 1 }).then(function (res) {
          // 이름·번호가 바뀌면 본인 화면 문서 이름도 바뀌어요 → 새 문서에 태어난 해와 출석 목록을 다시 써요
          return res;
        });
      });
    }
    if (a === 'removePerson') {   // 이사·선종 등: 지우지 않고 숨김. 출석 기록·점수는 그대로 남아요
      var rid = PD.personKey(req.id);
      if (!people[rid]) throw err('명단에서 찾을 수 없어요.');
      var why = s(req.why) || '숨김';
      var chr = { roster: {} }; chr.roster[rid] = Object.assign({}, people[rid], { x: why });
      return commitChange(chr, { kind: '신자', label: people[rid].n + ' 숨김 (' + why + ')', n: 1 });
    }
    if (a === 'hideMany' || a === 'unhideMany') {   // 여러 명 한 번에 숨기기/다시 보이기(지우지 않음). 출석 기록·점수는 그대로
      var hide = a === 'hideMany', list = req.people || [], chm = { roster: {} }, nf = [], same = 0;
      list.forEach(function (q) {
        var pid = PD.personKey(q.id);
        if (!pid || chm.roster[pid]) return;
        if (!people[pid]) { nf.push(pid); return; }
        if (hide ? people[pid].x : !people[pid].x) { same++; return; }
        var e = Object.assign({}, people[pid]);
        if (hide) e.x = s(q.why) || s(req.why) || '숨김'; else delete e.x;
        chm.roster[pid] = e;
      });
      var n = Object.keys(chm.roster).length;
      if (!n) return Promise.resolve({ changed: 0, notFound: nf, same: same });
      return commitChange(chm, { kind: '신자', label: (hide ? '한 번에 숨김 ' : '한 번에 다시 보이기 ') + n + '명' + (req.label ? ' (' + s(req.label) + ')' : ''), n: n }).then(function (r) {
        return { changed: n, notFound: nf, same: same, trash: r.trash };
      });
    }
    if (a === 'unhidePerson') {
      var uh = PD.personKey(req.id);
      if (!people[uh]) throw err('명단에서 찾을 수 없어요.');
      var e2 = Object.assign({}, people[uh]); delete e2.x;
      var chu = { roster: {} }; chu.roster[uh] = e2;
      return commitChange(chu, { kind: '신자', label: people[uh].n + ' 다시 보이기', n: 1 });
    }
    if (a === 'trashList') return trashList().then(function (t) { return { trash: t }; });
    if (a === 'restore') {
      var ids = (req.tids || []).slice(), done = 0;
      function next() {
        if (!ids.length) return Promise.resolve({ restored: done });
        return restoreOne(ids.shift()).then(function () { done++; return next(); });
      }
      return next();
    }
    return null;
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
            return { settings: settingsOf(c), today: kstDate(new Date()), ready: !!c.day, fd: c.fdOn === true, program: { id: pr.id, name: pr.name, points: pr.points, date: pr.date, repeat: pr.repeat, note: pr.note, locked: !!pr.locked } };
          });
        });
      }
      // 이름·생년월일로 본인 찾기: 열쇠 문서 하나만 읽음(명단은 읽지 않음)
      if (a === 'findMe') {
        var fn = s(req.name), fb = birth8(req.birth);
        if (!nameKey(fn)) return Promise.reject(err('이름을 넣어 주세요.'));
        if (!fb) return Promise.reject(err('생년월일 8자리를 넣어 주세요. (예: 19850314)'));
        return fdKey(fn, fb).then(function (k) { return F.getDoc(MAIN('fd/' + k)); }).then(function (d) {
          // 12/30: 서버에 못 닿아(사용 한도 초과·인터넷) 기기에 남은 자료로 답한 '없음'은 '못 찾았어요'가 아님
          if (!d.exists() && d.metadata && d.metadata.fromCache) { var ne = err('서버에 연결하지 못했어요. 잠시 뒤 다시 해 보시고, 계속 안 되면 봉사자에게 이름표를 보여 주세요.'); ne.code = 'unavailable'; throw ne; }
          var v = d.exists() ? d.data() : {};
          return { ids: v.p || [], bap: v.s || [] };
        });
      }
      // 이름표로 확인한 분의 세례명(있으면)
      if (a === 'bapOf') {
        return personHash(req.personId, req.name).then(function (h) { return F.getDoc(MAIN('pn/' + h)); }).then(function (d) {
          return { bap: d.exists() ? s(d.data().s) : '' };
        }, function () { return { bap: '' }; });
      }
      // 본인 확인(처음 한 번): 이름표 번호+이름이 명단과 맞는지 보안 규칙이 검사(명단은 읽지 않음)
      if (a === 'verifyMe') {
        var vid = PD.personKey(req.personId), vnm = s(req.name);
        if (!vid || !vnm) return Promise.reject(err('이름표와 이름을 넣어 주세요.'));
        return personHash(vid, vnm).then(function (h) {
          return F.setDoc(D('sv/' + auth.currentUser.uid), { p: vid, lh: h, at: F.serverTimestamp() });
        }).then(function () { return { ok: true, id: vid }; }, function (e) {
          if (denied(e)) throw err('이름표와 이름이 명단과 맞지 않아요. 이름을 다시 확인해 주세요.');
          throw e;
        });
      }
      // 연락처 남기기(교적 연락처 고치기용, 동의한 분만). 명단과 맞아야 보안 규칙이 받아 줌
      if (a === 'savePhone') {
        var fid = PD.personKey(req.personId), fnm = s(req.name), ft = s(req.phone).replace(/\D/g, '');
        if (!req.consent) return Promise.reject(err('연락처를 남기시려면 동의 칸을 눌러 주세요.'));
        if (!/^01\d{8,9}$/.test(ft)) return Promise.reject(err('휴대폰 번호를 다시 확인해 주세요. (예: 010-1234-5678)'));
        return personHash(fid, fnm).then(function (h) {
          return F.setDoc(MAIN('ph/' + fid), { t: ft, at: F.serverTimestamp(), lh: h, ok: true });
        }).then(function () { return { ok: true }; });
      }
      // 관리자: 남긴 연락처 보기·모두 지우기(보안 번호 필요)
      if (a === 'phoneList' || a === 'phoneWipe') {
        return F.getDocs(F.collection(db, 'ph')).then(function (qs) {
          var list = []; qs.forEach(function (d) { var v = d.data(); list.push({ id: d.id, phone: v.t, at: v.at && v.at.toDate ? kstDate(v.at.toDate()) : '' }); });
          if (a === 'phoneList') return { phones: list };
          var chunks = []; for (var i = 0; i < list.length; i += 400) chunks.push(list.slice(i, i + 400));
          return chunks.reduce(function (pr, ch) { return pr.then(function () { var b = F.writeBatch(db); ch.forEach(function (x) { b.delete(MAIN('ph/' + x.id)); }); return b.commit(); }); }, Promise.resolve()).then(function () { return { removed: list.length }; });
        }, function (e) { if (denied(e)) throw needSecErr(); throw e; });
      }
      // 본인 QR 출석: 출석 기록은 읽지 않고 쓰기만(이미 있으면 보안 규칙이 막음 → 본인 확인이 맞으면 '이미 출석')
      if (a === 'self') {
        var id = PD.personKey(req.personId), nm = s(req.name), tok = s(req.token);
        var c0, prog0;
        return loadCfg(true).then(function (c) {
          c0 = c;
          return F.getDoc(D('qr/' + tok));
        }).then(function (q) {
          prog0 = q.exists() ? programsOf(c0).filter(function (p) { return p.id === q.data().prog && p.active; })[0] : null;
          if (!prog0 || c0.qrOn !== true) throw err('이 QR은 지금 쓸 수 없어요. 봉사자에게 이름표 바코드를 보여 주세요.');
          if (!c0.day) throw err('QR 출석을 준비하고 있어요. 오늘은 봉사자에게 이름표를 보여 주세요.');   // 관리자 화면을 한 번 열면 준비됨
          checkPeriod(c0);
          if (prog0.date && !prog0.repeat && prog0.date !== kstDate(new Date())) { var e1 = err('오늘은 출석이 안 돼요'); e1.notToday = prog0.date; throw e1; }
          if (prog0.locked) throw err('이 행사는 출석이 마감됐어요.');
          return personHash(id, nm);
        }).then(function (h) {
          var program = { id: prog0.id, name: prog0.name, date: prog0.date };
          return writeCheck(id, prog0, '본인QR', { lh: h, lt: tok }).then(function (w) {
            return { already: false, queued: w.queued, program: program, at: Date.now() };
          }, function (e) {
            if (!denied(e)) throw e;
            return call('verifyMe', { personId: id, name: nm }).then(function () {
              return { already: true, program: program };
            }, function (e2) { e2.badMe = true; throw e2; });
          });
        });
      }

      if (a === 'resetBySec') return resetBySec(req);
      if (a === 'unlockSec') return unlockSec(req.sec);
      if (a === 'secStatus') return F.getDoc(MAIN('pub/config')).then(function (c) { return { secSet: !!(c.exists() && c.data().secSet) }; });
      // 아래는 모두 행사 코드가 필요
      return staff(req).then(function (isAdmin) {
        if (a === 'boot') {
          return Promise.all([loadCfg(true).catch(function (e) {
            if (Y && (denied(e) || e.userFacing)) throw err('청년 프로그램이 아직 준비되지 않았어요. 관리자가 관리자 화면에 한 번 들어오면 저절로 준비돼요.');
            throw e;
          }), F.getDoc(D('priv/roster')), F.getDoc(D('priv/tokens'))]).then(function (xs) {
            cache.roster = xs[1].exists() ? xs[1].data() : { people: {} };
            cache.tokens = xs[2].exists() ? xs[2].data() : {};
            // 예전 버전이 공개 문서에 넣어 둔 개인번호→구역 목록을 관리자가 들어올 때 지움
            if (isAdmin && xs[0].zones && Object.keys(xs[0].zones).length) F.setDoc(D('pub/config'), { zones: F.deleteField() }, { merge: true }).catch(function () {});
            if (isAdmin && !Y) ensureY();
            if (isAdmin && !Y && !sameMap(xs[0].day, dayMapOf(xs[0].programs))) F.setDoc(D('pub/config'), { day: dayMapOf(xs[0].programs) }, { merge: true }).catch(function () {});
            return { settings: settingsOf(xs[0]), programs: programsOf(xs[0], cache.tokens), roster: rosterOf(cache.roster), isAdmin: isAdmin, isYouth: true, youthTrack: !!Y, today: kstDate(new Date()) };
          });
        }
        if (a === 'check' || a === 'cancel') {
          return loadCfg().then(function (c) {
            var id = PD.personKey(req.personId), pid = s(req.pid);
            var person = ((cache.roster && cache.roster.people) || {})[id];
            var prog = programsOf(c).filter(function (p) { return p.id === pid; })[0];
            if (a === 'cancel') {
              if (!prog) throw err('프로그램을 찾을 수 없어요.');
              if (prog.locked) throw lockedMsg(prog);
              var k = checkKey(id, prog);
              var bt = F.writeBatch(db);
              bt.update(D('sc/' + shardOf(id)), new F.FieldPath(k), F.deleteField(), 'last', k);
              return withTimeout(bt.commit(), 6000).then(function () {
                return { removed: 1 };
              });
            }
            checkPeriod(c);
            if (!prog || !prog.active) throw err('프로그램을 찾을 수 없어요.');
            if (prog.locked) throw lockedMsg(prog);
            if (!person) throw err('명단에 없는 번호예요: ' + id);
            if (person.x) throw err(person.n + ' 님은 명단에서 숨긴 분이에요(' + person.x + '). 관리자 화면 자료 고치기에서 다시 보이게 할 수 있어요.');
            var who = { id: id, name: person.n, bap: person.s || '', zone: person.z };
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
                attendance: visAtt().sort(function (x, y) { return x.ts < y.ts ? -1 : 1; }).map(function (x) {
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
            return F.setDoc(F.doc(C('draws')), { at: F.serverTimestamp(), label: label, id: w.id, name: w.name, zone: w.zone }).then(function () {
              return { winner: { id: w.id, name: w.name, zone: w.zone, label: label }, poolSize: pool.length };
            });
          });
        }
        if (!isAdmin) throw err('관리자 비밀번호가 맞지 않아요.');
        if (['records', 'delAtt', 'addAtt', 'moveAtt', 'wipeAtt', 'delDraw', 'savePerson', 'removePerson', 'unhidePerson', 'hideMany', 'unhideMany', 'trashList', 'restore'].indexOf(a) >= 0) {
          var base2 = cache.roster ? Promise.resolve() : F.getDoc(D('priv/roster')).then(function (r) { cache.roster = r.exists() ? r.data() : { people: {} }; });
          return Promise.all([base2, loadCfg(), live()]).then(function () { return fixAction(a, req); });
        }
        if (a === 'saveLocks') {   // 행사 잠그기: 더 잠그기는 관리자, 풀기는 관리자+보안 번호(보안 규칙이 검사)
          var lk = {};
          Object.keys(req.lock || {}).forEach(function (k) { if (req.lock[k] === true) lk[k] = true; });
          var lb = F.writeBatch(db);
          lb.update(D('pub/config'), 'lock', lk);
          return lb.commit().catch(function (e) {
            if (denied(e)) { var se = err('잠금을 풀려면 보안 번호가 한 번 더 필요해요.'); se.needSec = true; throw se; }
            throw e;
          }).then(function () { return loadCfg(true); }).then(function (c2) { return { lock: c2.lock || {} }; });
        }
        if (a === 'resetDraws') {
          return F.getDocs(C('draws')).then(function (qs) {
            var b = F.writeBatch(db);
            qs.docs.forEach(function (d) { b.delete(d.ref); });
            return b.commit();
          }).then(function () { return { ok: true }; });
        }
        if (a === 'setYouthCode') {
          // 청년용 코드 정하기. 처음이면 청년 칸 저장 자리도 만들어요. 이 기기는 청년용으로 바뀌어요.
          if (!isAdmin) throw err('관리자 비밀번호가 맞지 않아요.');
          var yc = s(req.youthCode);
          if (!/^\d{6}$/.test(yc)) throw err('청년용 코드는 숫자 6자리로 정해 주세요.');
          if (yc === s(req.code) || yc === s(req.pin)) throw err('청년용 코드는 행사 코드·관리자 비밀번호와 달라야 해요.');
          var yuid = auth.currentUser.uid;
          return F.setDoc(F.doc(db, 'priv/secrets'), { ycode: yc }, { merge: true }).catch(function (e) {
            if (denied(e)) throw err('청년용 코드는 행사 코드·관리자 비밀번호와 달라야 해요.');
            throw e;
          }).then(function () {
            return F.getDoc(F.doc(db, 'y/config'));
          }).then(function (yc0) {
            if (yc0.exists()) return;
            return F.getDoc(F.doc(db, 'pub/config')).then(function (pc) {
              var c = pc.data() || {};
              var b = F.writeBatch(db);
              b.set(F.doc(db, 'y/config'), {
                eventName: '청년 프로그램', parishName: c.parishName || '', start: c.start, end: c.end, startAt: c.startAt, endAt: c.endAt,
                prizeLabels: '1등,2등,3등', qrOn: false, drawAll: true, drawPts: false, drawMin: 0, drawMode: 'all',
                programs: [], active: {}, repeat: {}
              });
              b.set(F.doc(db, 'y/tokens'), {});
              for (var i = 0; i < SHARDS; i++) b.set(F.doc(db, 'ysc/s' + i), { last: '' });
              return b.commit();
            });
          }).then(function () {
            return F.setDoc(F.doc(db, 'staff/' + yuid), { code: yc, at: F.serverTimestamp(), y: true });
          }).then(function () { resetStaff(); window.__PDyouth = true; return { ok: true, youthCode: yc }; });
        }
        if (a === 'changeSecrets') {
          // 바꿀 것만 넣어도 돼요(빈 칸은 지금 값 그대로)
          var nc = s(req.newCode), np = s(req.newPin);
          if (!nc && !np) throw err('새 행사 코드나 새 관리자 비밀번호 중 하나는 넣어 주세요.');
          if (nc && !/^\d{6}$/.test(nc)) throw err('행사 코드는 숫자 6자리로 정해 주세요.');
          if (np && !/^\d{4,8}$/.test(np)) throw err('관리자 비밀번호는 숫자 4~8자리로 정해 주세요.');
          if (nc && np && nc === np) throw err('행사 코드와 관리자 비밀번호는 달라야 해요.');
          var uid = auth.currentUser.uid, upd = {};
          if (nc) upd.code = nc;
          if (np) upd.pin = np;
          return F.setDoc(D('priv/secrets'), upd, { merge: true }).catch(function (e) {
            if (denied(e)) throw err('저장이 거절됐어요. 새 값이 청년용 코드나 다른 번호와 같거나, 관리자 비밀번호가 이미 바뀌었을 수 있어요.');
            throw e;
          }).then(function () {
            var w = [];
            if (np) w.push(F.setDoc(D('admins/' + uid), { pin: np, at: F.serverTimestamp() }));
            if (nc && window.__PDyouth !== true) w.push(F.setDoc(D('staff/' + uid), { code: nc, at: F.serverTimestamp() }));
            return Promise.all(w);
          }).then(function () { resetStaff(); return { ok: true, code: nc, pin: np, youthDevice: window.__PDyouth === true }; });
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
            if (ns.yMin != null || ns.yMax != null) {   // 청년 나이 기준(만 나이)
              var y1 = Math.round(Number(ns.yMin)), y2 = Math.round(Number(ns.yMax));
              if (!(y1 >= 0 && y2 <= 120 && y1 <= y2)) throw err('청년 나이 기준을 다시 확인해 주세요 (예: 19 ~ 45).');
              upd.yAge = { min: y1, max: y2 };
            }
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
            b.set(D('priv/tokens'), tokens);
            Object.keys(tokens).forEach(function (id) { b.set(D('qr/' + tokens[id]), { prog: id }); });
            var diff = progDiff(c.programs || [], list);
            return b.commit().then(function () {
              cache.tokens = tokens;
              cache.cfg = c;
              // 행사 목록 바꾸기 전 모습은 휴지통에 남김(복원 가능). 처음 넣을 때(목록이 비었을 때)는 남기지 않음
              return commitChange({ cfgSet: { programs: list, active: active, repeat: repeat } }, (c.programs || []).length && diff ? { kind: '행사', label: '행사 목록 고침: ' + diff, n: 1 } : null);
            }).then(function () { return loadCfg(true); }).then(function (c2) { return { programs: programsOf(c2, tokens) }; });
          });
        }
        if (a === 'saveRoster') {
          var ids = {}, dup = [], rows = [], has = req.has || { zone: true, ban: true, groups: false };
          (req.rows || []).forEach(function (r) {
            var id = PD.personKey(r.id), name = s(r.name), zone = s(r.zone), ban = s(r.ban), gs = cleanGroups(r.groups), bap = s(r.bap), bd = birth8(r.birth);
            if (!id || !name) return;
            if (/[\/.]|__/.test(id)) throw err('개인번호에 / . __ 는 쓸 수 없어요: ' + id);
            if (ids[id]) {   // 단체 명단처럼 같은 분이 여러 줄이면 단체만 합쳐요
              if (has.groups) gs.forEach(function (g) { if (ids[id][4].indexOf(g) < 0) ids[id][4].push(g); });
              else dup.push(id);
              return;
            }
            ids[id] = [id, name, zone, ban, gs, bap, bd];
            rows.push(ids[id]);
          });
          if (!rows.length) throw err('명단에 개인번호·이름이 있는 줄이 없어요.');
          return Promise.all(rows.map(function (r) { return personHash(r[0], r[1]); })).then(function (hs) {
            // 기존 명단에 더하고 고치기만 해요(엑셀에 없는 기존 신자는 그대로 남음). 이전 명단은 휴지통에도 남김
            return F.getDoc(D('priv/roster')).then(function (old) {
              cache.roster = old.exists() ? old.data() : { people: {} };
              var prev = cache.roster.people || {}, oldN = Object.keys(prev).length, people = {}, added = 0, changed = 0;
              Object.keys(prev).forEach(function (id) { people[id] = prev[id]; });
              rows.forEach(function (r, i) {
                var o = prev[r[0]];
                // 파일에 없는 칸(구역·반·단체)은 지금 값을 그대로 둬요(단체 명단만 올려도 구역이 지워지지 않게)
                var e = { n: r[1], z: has.zone === false && o ? (o.z || '') : r[2], h: hs[i] };
                var bn = has.ban === false && o ? (o.b || '') : r[3]; if (bn) e.b = bn;
                // 1/1: 단체는 더하기만(지금 단체는 그대로 두고 파일의 단체를 보탬). 단체에서 빼기는 자료 고치기에서만
                var gl = groupsOf(o).slice(); if (has.groups) r[4].forEach(function (g) { if (gl.indexOf(g) < 0) gl.push(g); }); if (gl.length) e.g = gl;
                var sb = has.bap ? r[5] : (o && o.s) || ''; if (sb) e.s = sb;   // 세례명(봉사자만 보는 명단에만)
                if (o && o.x) e.x = o.x;   // 12/29: 숨긴 분은 명단을 다시 올려도 숨긴 그대로(다시 보이기는 자료 고치기에서)
                if (o && o.y) e.y = o.y;   // 예전에 저장된 값은 지우지 않고 그대로 둠(새로 저장하지는 않음)
                if (o && o.m) e.m = o.m;
                if (!o) added++;
                else if (o.n !== e.n || (o.s || '') !== (e.s || '') || (o.z || '') !== e.z || (o.b || '') !== (e.b || '') || groupsOf(o).join() !== groupsOf(e).join()) changed++;
                people[r[0]] = e;
              });
              var kept = oldN - (rows.length - added);
              return commitChange({ rosterSet: people }, oldN ? { kind: '명단', label: '엑셀 올리기 전 명단 ' + oldN + '명', n: oldN } : null).then(function () {
                return F.setDoc(D('pub/config'), { zones: F.deleteField() }, { merge: true }).catch(function () {});   // 개인번호→구역은 공개 문서에 두지 않음
              }).then(function () {
                cache.roster = { people: people };
                return lookupDocs(rows, people, hs, has);
              }).then(function (fon) {
                return { count: rows.length, added: added, changed: changed, kept: kept, total: Object.keys(people).length, duplicates: dup, fdOn: !!fon, birth: !!has.birth };
              });
            });
          });
        }
        if (a === 'setSec') {   // 보안 번호 정하기·바꾸기(관리자). 이미 있으면 지금 보안 번호도 필요
          var ns = s(req.newSec);
          if (!/^\d{6,8}$/.test(ns)) throw err('보안 번호는 숫자 6~8자리로 정해 주세요.');
          if (ns === s(req.code) || ns === s(req.pin)) throw err('보안 번호는 행사 코드·관리자 비밀번호와 달라야 해요.');
          return F.getDoc(MAIN('pub/config')).then(function (cd) {
            var c = cd.exists() ? cd.data() : {};
            return (c.secSet ? unlockSec(req.sec) : Promise.resolve()).then(function () { return secHash(ns); });
          }).then(function (h) {
            return F.setDoc(D('priv/secrets'), { rh: h }, { merge: true }).catch(function (e) {
              if (denied(e)) throw err('저장이 거절됐어요. 이미 보안 번호가 있으면 지금 보안 번호를 같이 넣어 주세요.');
              throw e;
            });
          }).then(function () { return F.setDoc(MAIN('pub/config'), { secSet: true }, { merge: true }); }).then(function () { return unlockSec(ns).catch(function () {}); }).then(function () { return { ok: true }; });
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

  return { call: call, setup: setup, shardOf: shardOf, personHash: personHash, wake: wake, stopLive: stopLive, _cache: cache };
}
var FBAPI = makeFBAPI('');
var FBAPI_Y = makeFBAPI('y');
