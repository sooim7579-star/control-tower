/* 본당설립 50주년 기념행사 출석체크 — 화면 */
(function () {
  'use strict';
  var CFG = window.PD_CONFIG || {};
  var FIRE = !!CFG.firebase;
  var DEMO = !CFG.apiUrl && !FIRE;
  var $app = document.getElementById('app');
  // 앱으로 설치(안드로이드 크롬 등): 설치 창을 띄울 수 있을 때만 버튼을 보여 줌. 설치해서 연 화면에서는 안 보임
  var installEv = null;
  function standalone() { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEv = e; var el = document.getElementById('instbar'); if (el) el.innerHTML = installHtml(); bindInstall(); });
  window.addEventListener('appinstalled', function () { installEv = null; var el = document.getElementById('instbar'); if (el) el.innerHTML = ''; });
  function installHtml() {
    if (standalone()) return '';
    if (installEv) return '<button class="btn gold" id="instbtn">📲 휴대폰에 앱으로 설치</button><p class="muted" style="text-align:center;margin:4px 0 0">설치하면 홈 화면 아이콘으로 주소줄 없이 열려요.</p>';
    if (/Android/i.test(navigator.userAgent)) return '<p class="muted inst">주소줄 없이 쓰려면 크롬 오른쪽 위 ⋮ → <b>앱 설치</b>(또는 홈 화면에 추가 → <b>설치</b>)를 눌러 주세요.</p>';
    if (/iPhone|iPad/i.test(navigator.userAgent)) return '<p class="muted inst">사파리 아래 공유 버튼 → <b>홈 화면에 추가</b>를 누르면 주소줄 없이 열려요.</p>';
    return '';
  }
  function bindInstall() {
    var bt = document.getElementById('instbtn');
    if (bt) bt.onclick = function () { if (!installEv) return; installEv.prompt(); installEv.userChoice.then(function () { installEv = null; var el = document.getElementById('instbar'); if (el) el.innerHTML = installHtml(); }); };
  }
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('pd_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { localStorage.setItem('pd_' + k, JSON.stringify(v)); },
    del: function (k) { localStorage.removeItem('pd_' + k); }
  };
  var state = { boot: null, scanner: null, timers: [] };
  // 청년 프로그램: 주소 #/y/… 로 열면 청년 칸(행사·점수·순위·추첨이 본당과 따로). 청년용 코드로 들어온 기기만 보여요.
  var TRACK = '';
  function H(p) { return '#' + (TRACK ? '/y' : '') + p; }
  // 청년 칸 아이콘: 엠마오 길을 함께 걷는 두 청년 + 새싹 위 성령의 불꽃
  var YICON = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="yg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset=".55" stop-color="#f5c542"/><stop offset="1" stop-color="#c9952a"/></linearGradient><linearGradient id="yr" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f5c542" stop-opacity=".55"/><stop offset="1" stop-color="#f5c542" stop-opacity="0"/></linearGradient><radialGradient id="yb" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#22386e"/><stop offset="1" stop-color="#0b1530"/></radialGradient></defs>' +
    '<rect width="100" height="100" rx="22" fill="url(#yb)"/><path d="M18 100 L44 58 L56 58 L82 100 Z" fill="url(#yr)"/>' +
    '<path d="M50 10 C 61 23, 63 33, 57 42 C 60 35, 55 29, 50 25 C 45 31, 42 36, 45 42 C 37 34, 40 22, 50 10 Z" fill="url(#yg)"/>' +
    '<path d="M50 62 L50 42" stroke="#7fd99a" stroke-width="4" stroke-linecap="round"/><path d="M50 54 C 42 54, 36 50, 34 44 C 42 44, 48 47, 50 52" fill="#7fd99a"/><path d="M50 50 C 58 50, 64 46, 66 40 C 58 40, 52 43, 50 48" fill="#7fd99a"/>' +
    '<circle cx="36" cy="68" r="5" fill="#fff"/><path d="M31 90 L33 75 Q36 72 39 75 L41 90" fill="#fff"/><circle cx="64" cy="68" r="5" fill="#fff"/><path d="M59 90 L61 75 Q64 72 67 75 L69 90" fill="#fff"/></svg>';

  // ---------- 공통 ----------
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function md(d) { return d ? Number(d.slice(5, 7)) + '/' + Number(d.slice(8, 10)) : ''; }   // 2027-02-10 → 2/10
  // 출석하면 바로 받는 쿠폰(관리자 화면에서 프로그램별로 켜고 끔, 문구도 거기서 바꿈)
  function couponCard(prog, me) {
    var t = new Date(), hm = ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2);
    return '<div class="coupon"><div class="cp-top"><span>🎟 출석 쿠폰</span><span>' + (t.getMonth() + 1) + '/' + t.getDate() + ' ' + hm + '</span></div>' +
      '<div class="cp-main"><b>' + esc(prog.couponText || '쿠폰') + '</b><p>' + esc(prog.name) + '</p></div>' +
      '<div class="cp-cut"></div>' +
      '<div class="cp-bot"><span>' + esc(me.name) + ' · ' + esc(me.zone || '') + '</span><span>봉사자에게 이 화면을 보여 주세요</span></div></div>';
  }
  // 구역 참여율 = 참여한 신자 ÷ 그 구역 신자(숨긴 신자 제외). 0명이 아니면 0%로 안 보이게 소수 한 자리, 최소 0.1%
  function zPct(z) {
    if (!z.members) return '-';
    if (!z.participants) return '0%';
    var v = Math.round(z.participants / z.members * 1000) / 10;
    return (v < 0.1 ? '0.1' : v.toFixed(1).replace(/\.0$/, '')) + '%';
  }
  function pLabel(p) { return (p.date ? md(p.date) + ' ' : '') + p.name; }
  function api(action, payload) {
    var req = Object.assign({ action: action }, payload || {});
    if (DEMO) {
      return new Promise(function (resolve, reject) {
        setTimeout(function () {
          try { resolve(JSON.parse(JSON.stringify(PD.handle(DemoDB, req, new Date())))); }
          catch (e) { reject(new Error(e.userFacing ? e.message : '오류: ' + e.message)); }
        }, 120);
      });
    }
    if (FIRE) {
      return (TRACK ? FBAPI_Y : FBAPI).call(action, req).catch(function (e) {
        if (e && e.userFacing) throw e;
        if (e && (e.code === 'unavailable' || e.code === 'deadline-exceeded')) throw new Error('인터넷 연결을 확인해 주세요.');
        if (e && (e.code === 'resource-exhausted' || /quota/i.test(e.message || ''))) throw new Error('오늘 앱 사용량이 하루 한도를 넘었어요. 봉사자에게 이름표를 보여 주시거나 잠시 뒤 다시 해 주세요.');   // 12/30
        if (e && e.code === 'permission-denied') throw new Error('권한이 없어요. 행사 코드를 다시 넣어 주세요.');
        throw new Error('오류: ' + (e && e.message || e));
      });
    }
    return fetch(CFG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) throw new Error(j.error || '오류'); return j.data; })
      .catch(function (e) {
        if (e instanceof TypeError) throw new Error('인터넷 연결을 확인해 주세요.');
        throw e;
      });
  }
  function codeReq(extra) { return Object.assign({ code: LS.get('code', ''), pin: LS.get('pin', '') }, extra || {}); }
  function baseUrl() { return location.origin + location.pathname; }
  function programUrl(tok) { return baseUrl() + '#/me?p=' + encodeURIComponent(tok); }
  // 코드·비밀번호 칸: 화면이 열리면 커서가 첫 빈 칸에 가 있고, Enter(숫자 자판 Enter 포함)로 다음 칸 → 마지막 칸이면 버튼 누름
  function enterGo(ids, btnId, noFocus) {
    var els = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    els.forEach(function (el, i) {
      el.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.code !== 'NumpadEnter') return;
        e.preventDefault();
        var next = els.slice(i + 1).filter(function (x) { return !x.value.trim(); })[0];
        if (next) next.focus(); else { var b = document.getElementById(btnId); if (b && !b.disabled) b.click(); }
      });
    });
    var first = els.filter(function (x) { return !x.value.trim(); })[0] || els[0];
    if (first && !noFocus) setTimeout(function () { try { first.focus(); } catch (e) {} }, 30);
  }
  function go(h) { location.hash = (TRACK && /^#\//.test(h) && !/^#\/y\//.test(h)) ? '#/y' + h.slice(1) : h; }
  // 청년 칸에서는 화면 안의 #/… 링크를 #/y/… 로 바꿔요(data-main 링크는 본당 쪽으로 그대로)
  function fixLinks(root) {
    if (!TRACK || !root.querySelectorAll) return;
    Array.prototype.forEach.call(root.querySelectorAll('a[href^="#/"]:not([data-main])'), function (a) {
      var h = a.getAttribute('href');
      if (!/^#\/y\//.test(h)) a.setAttribute('href', '#/y' + h.slice(1));
    });
  }
  // 머리글: 오른쪽 '처음/본당 행사' 버튼 폭만큼 제목 자리를 비워 겹치지 않게(작은 폰·큰 글자 설정 포함)
  // 메뉴 그림(12/27 대표님 승인: 글자 기호 대신 어느 휴대폰에서나 똑같이 보이는 그림)
  var MI = (function () {
    var S = function (p) { return '<svg viewBox="0 0 24 24" width="60%" height="60%" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
    return {
      scan: S('<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M8 8v8M11 8v8M14 8v8M17 8v8" stroke-width="1.6"/><path d="M3 12h18" stroke="#ffd34d" stroke-width="2"/>'),
      board: S('<path d="M8 21V11h8v10M3 21v-6h5M16 21v-8h5M2 21h20"/><path d="M12 3l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 9l-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" fill="currentColor" stroke="none"/>'),
      people: S('<circle cx="8" cy="8" r="3"/><path d="M3 19c0-3 2.2-5 5-5s5 2 5 5"/><path d="M15 7h6M15 11h6M16 15h5"/>'),
      tv: S('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M7 13l3-3 2 2 4-4" />'),
      admin: S('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
      print: S('<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><rect x="6" y="14" width="12" height="7" rx="1"/><path d="M8.5 16.5v2.5M10.5 16.5v2.5M12.5 16.5v2.5M14.5 16.5v2.5" stroke-width="1.4"/>')
    };
  })();
  function fitTops() {
    Array.prototype.forEach.call(document.querySelectorAll('.top > .back'), function (bk) {
      var w = bk.offsetWidth; if (w) bk.parentNode.style.setProperty('--bk', (w + 14) + 'px');
    });
  }
  new MutationObserver(function () { fixLinks($app); fitTops(); }).observe($app, { childList: true, subtree: true });
  window.addEventListener('resize', fitTops);
  // 비밀번호 칸: 브라우저(크롬·엣지)가 저장된 옛 비밀번호를 몰래 채워 넣어 새로 친 숫자가 뒤에 붙는 일을 막아요.
  // 진짜 password 칸 대신 글자만 가리는 칸으로 바꾸고, '보기' 버튼으로 친 숫자를 확인할 수 있게 해요.
  function hardenPw(root) {
    if (!root.querySelectorAll) return;
    Array.prototype.forEach.call(root.querySelectorAll('input[type="password"]'), function (el) {
      el.type = 'text'; el.classList.add('pw'); el.setAttribute('autocomplete', 'off'); el.setAttribute('data-lpignore', 'true');
      el.setAttribute('data-1p-ignore', ''); el.name = 'f' + Math.random().toString(36).slice(2, 8);
      if (el.value) el.value = '';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pwv'; b.textContent = '보기';
      b.onclick = function () { var on = el.classList.toggle('pw'); b.textContent = on ? '보기' : '숨기기'; el.focus(); };
      var w = document.createElement('span'); w.className = 'pww';
      el.parentNode.insertBefore(w, el); w.appendChild(el); w.appendChild(b);
    });
  }
  hardenPw(document.body);
  new MutationObserver(function (ms) { ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) hardenPw(n.parentNode || n); }); }); }).observe(document.body, { childList: true, subtree: true });
  var toastTimer = null;
  function toast(kind, title, sub, ms) {
    var t = document.getElementById('toast');
    t.className = 'toast ' + (kind || '');
    t.innerHTML = '<div class="ok">' + (kind === 'bad' ? '!' : kind === 'dup' ? '✓' : '✓') + '</div><div><b>' + esc(title) + '</b><p>' + esc(sub || '') + '</p></div>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast hidden'; }, ms || 2600);
  }
  // 저장 결과를 화면에 크게 남겨요(성공=초록, 실패=빨강). info가 있으면 '관리자들에게 알리기' 버튼
  function resultBox(id, ok, title, sub, info) {
    var el = document.getElementById(id); if (!el) return;
    el.className = 'resbox ' + (ok === true ? 'good' : ok === false ? 'bad' : 'wait');
    el.innerHTML = '<b>' + (ok === true ? '✓ ' : ok === false ? '✗ ' : '') + esc(title) + '</b>' + (sub ? '<p>' + esc(sub) + '</p>' : '') +
      (ok === true && info && (info.code || info.pin || info.ycode || info.sec) ? '<button class="btn" data-share>관리자들에게 알리기</button><p class="muted">공유 창에서 카톡 단체방 등 보낼 곳을 직접 고르세요.</p>' : '');
    if (ok !== null) toast(ok ? '' : 'bad', title, sub, 5000);
    var sb = el.querySelector('[data-share]');
    if (sb) sb.onclick = function () { shareSecrets(info); };
    try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }
  function shareSecrets(info) {
    var lines = ['[' + ((state.boot && state.boot.settings && state.boot.settings.eventName) || '50주년') + ' 출석체크] 관리자 안내'];
    if (info.pin) lines.push('새 관리자 비밀번호: ' + info.pin);
    if (info.code) lines.push('새 행사 코드: ' + info.code);
    if (info.ycode) lines.push('새 청년용 코드: ' + info.ycode);
    if (info.sec) lines.push('새 보안 번호: ' + info.sec);
    lines.push('주소: ' + baseUrl());
    var text = lines.join('\n');
    if (navigator.share) return navigator.share({ text: text }).catch(function () {});
    location.href = 'sms:?&body=' + encodeURIComponent(text);
  }
  // 보안 번호(관리자들끼리만 아는 번호): 명단 작업·초기화 전에 한 번 더 확인. 맞으면 이 기기는 30분 동안 다시 묻지 않음
  function secFresh() { return DEMO || Date.now() - Number(LS.get('secAt', 0)) < 25 * 60e3; }
  function askSec(why) {
    return new Promise(function (resolve, reject) {
      closeModals();
      var m = modal('<h2>보안 번호</h2><p class="muted">' + esc(why || '신자 명단을 보거나 바꾸려면 관리자들끼리 정한 보안 번호가 한 번 더 필요해요.') + '</p>' +
        '<input class="inp" id="secIn" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="보안 번호 (숫자 6~8자리)"><button class="btn" id="secOk">확인</button><div id="secRes"></div>' +
        '<p class="muted">10분 안에 5번 틀리면 10분 동안 막혀요.</p>', function () { reject(new Error('취소했어요')); });
      enterGo(['secIn'], 'secOk');
      document.getElementById('secOk').onclick = function () {
        var btn = this; btn.disabled = true;
        api('unlockSec', codeReq({ sec: document.getElementById('secIn').value.trim() })).then(function () {
          LS.set('secAt', Date.now()); m.close(); resolve();
        }).catch(function (e) { btn.disabled = false; document.getElementById('secIn').value = ''; resultBox('secRes', false, '실패', e.message); });
      };
    });
  }
  function withSec(fn, why) {
    return fn().catch(function (e) {
      if (!e || !e.needSec) throw e;
      return askSec(why).then(fn).catch(function (e2) {
        if (e2 && e2.needSec) e2.message = '보안 번호가 맞지 않거나 확인이 풀렸어요. 정해 두신 보안 번호(숫자 6~8자리)를 다시 넣어 주세요.';
        throw e2;
      });
    });
  }
  var actx = null;
  function beep(ok) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = ok ? 880 : 220; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.15, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.25);
      o.start(); o.stop(actx.currentTime + 0.25);
    } catch (e) {}
    if (navigator.vibrate) navigator.vibrate(ok ? 80 : [60, 60, 60]);
  }
  function cleanup() {
    state.timers.forEach(clearInterval); state.timers = [];
    if (state.keyHandler) { document.removeEventListener('keydown', state.keyHandler, true); state.keyHandler = null; }
    if (state.visHandler) { document.removeEventListener('visibilitychange', state.visHandler); state.visHandler = null; }
    if (state.wake) { try { state.wake.release(); } catch (e) {} state.wake = null; }
    stopScanner();
  }
  function stopScanner() {
    if (state.scanner) {
      var sc = state.scanner; state.scanner = null;
      try { state.stopP = sc.stop().then(function () { sc.clear(); }).catch(function () {}); } catch (e) {}
    }
    return state.stopP || Promise.resolve();
  }
  // ---------- 빠른 카메라 바코드 읽기 ----------
  // 화면에 보이는 작은 크기가 아니라 카메라 원래 해상도에서 가운데 띠만 잘라 읽어요(작은 이름표 바코드도 멀리서 읽힘).
  // 안드로이드 크롬은 폰에 들어 있는 인식기(BarcodeDetector), 아이폰 등은 같은 방식의 ZXing-C++(wasm)를 써요.
  // 이름표는 Code128, 프로그램 QR은 QR만 읽어 빠르고 잘못 읽을 일이 적어요(Code128은 검사 숫자가 있음).
  var detP = null;
  function getDetector() {
    if (detP) return detP;
    var FM = ['code_128', 'qr_code'];
    detP = (window.BarcodeDetector && window.BarcodeDetector.getSupportedFormats ? window.BarcodeDetector.getSupportedFormats() : Promise.resolve([])).then(function (sup) {
      if (sup.indexOf('code_128') >= 0) return { d: new window.BarcodeDetector({ formats: FM.filter(function (f) { return sup.indexOf(f) >= 0; }) }), kind: 'native' };
      return loadScript('vendor/barcode-detector.js').then(function () {
        var A = window.BarcodeDetectionAPI;
        A.prepareZXingModule({ overrides: { locateFile: function (path, prefix) { return path.slice(-5) === '.wasm' ? 'vendor/' + path : prefix + path; } }, fireImmediately: true });
        return { d: new A.BarcodeDetector({ formats: FM }), kind: 'wasm' };
      });
    }).catch(function (e) { detP = null; throw e; });
    return detP;
  }
  function fastScanner(el, onText) {
    var stopped = false, stream = null, raf = 0, busy = false, lastT = '', lastAt = 0;
    el.innerHTML = '<div class="fsc"><video playsinline muted autoplay></video><div class="fsband"><i></i></div><button type="button" class="fstorch" hidden>🔦 손전등</button></div>';
    var v = el.querySelector('video'), cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    var ctl = {
      kind: '',
      stop: function () { stopped = true; cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); return Promise.resolve(); },
      clear: function () { el.innerHTML = ''; }
    };
    stopScanner(); state.scanner = ctl;   // 화면을 떠나면 바로 끌 수 있게 먼저 등록
    return getDetector().then(function (D) {
      ctl.kind = D.kind;
      return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }).then(function (st) {
        stream = st;
        if (stopped) { ctl.stop(); return ctl; }
        var tr = st.getVideoTracks()[0], caps = tr && tr.getCapabilities ? tr.getCapabilities() : {};
        if (caps.focusMode && caps.focusMode.indexOf('continuous') >= 0) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () {});
        if (caps.torch) {
          var tb = el.querySelector('.fstorch'), on = false; tb.hidden = false;
          tb.onclick = function () { on = !on; tr.applyConstraints({ advanced: [{ torch: on }] }).catch(function () {}); tb.classList.toggle('on', on); };
        }
        v.srcObject = st;
        return v.play().catch(function () {}).then(function () {
          function tick() {
            if (stopped) return;
            raf = requestAnimationFrame(tick);
            if (busy || v.readyState < 2 || !v.videoWidth) return;
            var W = v.videoWidth, H = v.videoHeight, sw = Math.round(W * 0.92), sh = Math.round(H * 0.5);
            var k = Math.min(1, 1280 / sw);   // 너무 크면 조금만 줄임(느린 폰 보호)
            cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
            cx.drawImage(v, (W - sw) / 2, (H - sh) / 2, sw, sh, 0, 0, cv.width, cv.height);
            busy = true;
            D.d.detect(cv).then(function (r) {
              busy = false;
              if (stopped || !r || !r.length) return;
              var t = String(r[0].rawValue || '').trim(), now = Date.now();
              if (!t || (t === lastT && now - lastAt < 1500)) return;
              lastT = t; lastAt = now; onText(t);
            }, function () { busy = false; });
          }
          tick();
          return ctl;
        });
      });
    }).catch(function (e) { ctl.stop(); throw e; });
  }
  function readImageFile(f) {   // 사진으로 찍은 바코드 읽기(카메라가 안 켜질 때)
    return getDetector().then(function (D) { return createImageBitmap(f).then(function (bm) { return D.d.detect(bm); }); }).then(function (r) {
      if (!r || !r.length) throw new Error('no code');
      return String(r[0].rawValue || '').trim();
    });
  }
  // 현장 바코드 기기(USB·블루투스)는 키보드처럼 글자를 치고 Enter를 누름.
  // 한글 입력 상태여도 QR 주소가 깨지지 않게 '누른 자판 위치(e.code)'로 글자를 되살림.
  var KEYMAP = { Minus: ['-', '_'], Equal: ['=', '+'], Slash: ['/', '?'], Period: ['.', '>'], Comma: [',', '<'], Semicolon: [';', ':'],
    Quote: ["'", '"'], BracketLeft: ['[', '{'], BracketRight: [']', '}'], Backslash: ['\\', '|'], Backquote: ['`', '~'], Space: [' ', ' '] };
  var SHIFT_DIGIT = ')!@#$%^&*(';
  function keyChar(e) {
    var c = e.code || '';
    if (/^Key[A-Z]$/.test(c)) { var ch = c.slice(3); return e.shiftKey ? ch : ch.toLowerCase(); }
    if (/^Digit[0-9]$/.test(c)) { var d = Number(c.slice(5)); return e.shiftKey ? SHIFT_DIGIT[d] : String(d); }
    if (/^Numpad[0-9]$/.test(c)) return c.slice(6);
    if (KEYMAP[c]) return KEYMAP[c][e.shiftKey ? 1 : 0];
    return e.key && e.key.length === 1 ? e.key : '';
  }
  function listenScanner(onText) {
    var buf = '', last = 0;
    state.keyHandler = function (e) {
      var tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT');
      if (typing) return;
      var now = Date.now();
      if (now - last > 1500) buf = '';
      last = now;
      if (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.key === 'Tab') {
        e.preventDefault();
        var t = buf.trim(); buf = '';
        if (t) onText(t);
        return;
      }
      var ch = keyChar(e);
      if (ch) { buf += ch; e.preventDefault(); }
    };
    document.addEventListener('keydown', state.keyHandler, true);
  }
  function demoNote() {
    return DEMO ? '<div class="note warn">체험 모드예요. 예시 신자 120명·본당 50주년 프로그램 ' + PD.PRESET_50.length + '개로 돌아가고, 기록은 이 기기에만 저장돼요. 행사 코드 <b>123456</b>, 관리자 비밀번호 <b>1234</b>.</div>' : '';
  }
  function loadScript(src) {
    return new Promise(function (res, rej) {
      if (document.querySelector('script[src="' + src + '"]')) return res();
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error(src + ' 불러오기 실패')); };
      document.head.appendChild(s);
    });
  }
  function ensureBoot(force) {
    if (state.boot && !force) return Promise.resolve(state.boot);
    return api('boot', codeReq()).then(function (b) {
      state.boot = b; return b;
    });
  }
  function needCodeScreen(next, msg) {
    var toScan = !next || next === '#/';   // 처음 화면으로 들어온 봉사자는 코드 넣고 바로 출석 찍기로
    $app.innerHTML = '<div class="wrap"><div class="top"><small>본당설립 50주년 기념행사</small><h1>출석체크</h1></div><div class="body who">' +
      demoNote() + (msg ? '<div class="note warn">' + esc(msg) + '</div>' : '') +
      '<div class="card codebox"><h2>봉사자 · 운영자</h2><p class="muted">받으신 행사 코드 6자리를 넣어 주세요</p><input class="inp lg" id="code" inputmode="numeric" autocomplete="off" placeholder="행사 코드 6자리" value="' + esc(LS.get('code', '')) + '">' +
      '<button class="btn lg go2" id="ok">' + (toScan ? '▦ 출석 찍기 시작' : '확인') + '</button></div>' + resetLink('코드를 잊으셨나요?') + '</div></div>';
    enterGo(['code'], 'ok');
    document.getElementById('ok').onclick = function () {
      LS.set('code', document.getElementById('code').value.trim());
      state.boot = null;
      if (toScan) { location.hash = '#/scan'; return; }
      route(next);
    };
  }
  function resetLink(q) {
    return DEMO ? '' : '<div class="resetbar"><span>' + esc(q) + '</span><a class="btn ghost" href="#/reset" data-main>보안 번호로 새로 정하기</a><small>명단·행사·출석 기록은 지워지지 않아요</small></div>';
  }
  // 화면이 '불러오는 중'에서 오래 멈추면: 12초 뒤 안내, 25초 뒤 한 번 새로 고침(2분 안에 두 번은 안 함)
  function slowGuard(done, elId) {
    setTimeout(function () { var el = document.getElementById(elId); if (!done() && el) el.textContent = '조금 오래 걸리네요. 잠시 뒤 자동으로 다시 불러올게요.'; }, 12000);
    setTimeout(function () {
      var el = document.getElementById(elId); if (done() || !el) return;
      var last = +(sessionStorage.getItem('pd_slowReload') || 0);
      if (Date.now() - last > 120000) { sessionStorage.setItem('pd_slowReload', String(Date.now())); location.reload(); }
      else el.innerHTML = '불러오지 못했어요. 인터넷을 확인하고 <a href="#" id="slowRe">다시 불러오기</a>를 눌러 주세요.', document.getElementById('slowRe').onclick = function (e) { e.preventDefault(); location.reload(); };
    }, 25000);
  }
  function withBoot(render, hash) {
    if (!LS.get('code', '')) return needCodeScreen(hash);
    $app.innerHTML = '<div class="wrap"><div class="body"><p class="muted" style="text-align:center;margin-top:40px">불러오는 중…</p><p class="muted" id="slowBoot" style="text-align:center"></p></div></div>';
    var ok = false;
    ensureBoot().then(function (b) { ok = true; return render(b); }).catch(function (e) { ok = true; needCodeScreen(hash, e.message); });
    slowGuard(function () { return ok || !document.getElementById('slowBoot'); }, 'slowBoot');
  }

  // ---------- 첫 화면 ----------
  function viewHome() {
    withBoot(function (b) {
      var wideScr = window.matchMedia && window.matchMedia('(min-width: 900px)').matches;
      $app.innerHTML = '<div class="wrap xl home2"><div class="top">' + (TRACK ? '<span class="yic">' + YICON + '</span>' : '') + '<small>' + esc(TRACK ? '청년 프로그램' : (b.settings.parishName || '본당 행사')) + ' · ' + esc(b.settings.start) + ' ~ ' + esc(b.settings.end) + '</small><h1>' + esc(b.settings.eventName) + ' 출석체크</h1>' + (TRACK ? '<a class="back" href="#/" data-main>본당 행사</a>' : '') + '</div>' +
        '<div class="body">' + demoNote() + (TRACK ? '' : '<div id="instbar">' + installHtml() + '</div>') +
        (TRACK ? '<div class="note">청년 행사만 모아 따로 점수를 매기고 추첨해요. 본당 행사 출석은 <a href="#/" data-main>본당 행사</a> 쪽에서 찍으면 본당 점수에 한 번만 들어가요.</div>' : '') +
        '<div class="toprow"><a class="hero2" href="#/scan"><span class="hi">' + MI.scan + '</span><span class="ht"><b>출석 찍기 시작</b><em>' + (wideScr ? '누르면 바코드 기기로 바로 찍을 수 있어요' : '누르면 카메라가 바로 켜져요') + '</em></span><span class="harrow">›</span></a>' +
        '<div class="side">' +
        (!TRACK && b.isYouth ? '<a class="ybar" href="#/y/"><span class="ic yi">' + YICON + '</span><span class="mt"><b>청년 프로그램</b><em>청년 행사 출석 · 점수는 따로</em></span><span class="harrow">›</span></a>' : '') + '</div></div>' +
        '<h3 class="sec">결과 보기</h3><div class="tiles">' +
        '<a href="#/board"><span class="ti">' + MI.board + '</span><b>현황판</b><em>순위 · 추첨</em></a>' +
        '<a href="#/people"><span class="ti">' + MI.people + '</span><b>개인별 집계</b><em>참여 · 총점</em></a>' +
        '<a href="#/tv"><span class="ti">' + MI.tv + '</span><b>큰 화면</b><em>TV · 모니터</em></a></div>' +
        '<h3 class="sec">운영자</h3><div class="rows">' +
        '<a href="#/admin"><span class="ti">' + MI.admin + '</span><span class="mt"><b>관리자</b><em>명단 · 행사 · 점수 · 기간 (비밀번호)</em></span><span class="harrow">›</span></a>' +
        '<a href="#/print/tags"><span class="ti">' + MI.print + '</span><span class="mt"><b>이름표 바코드 인쇄</b><em>이름표 없는 분용</em></span><span class="harrow">›</span></a>' +
        (b.settings.qrOn ? '<a href="#/print/qr"><span class="ti">▣</span><span class="mt"><b>프로그램 QR 인쇄</b><em>참여자가 직접 찍는 QR</em></span><span class="harrow">›</span></a>' : '') +
        '</div></div></div>';
      bindInstall();
    }, '#/');
  }

  // ---------- 봉사자: 찍기 ----------
  function viewScan() {
    withBoot(function (b) {
      var progs = PD.sortPrograms(b.programs.filter(function (p) { return p.active; }));
      if (!progs.length) {
        $app.innerHTML = '<div class="wrap"><div class="top"><h1>프로그램이 없어요</h1><a class="back" href="#/">처음</a></div><div class="body"><div class="note">관리자 화면에서 프로그램을 먼저 만들어 주세요.</div><a class="btn" href="#/admin">관리자 화면으로</a></div></div>';
        return;
      }
      // 잠근 행사(🔒)는 보이기만 하고 고를 수 없어요. 고를 수 있는 행사가 없으면 안내만.
      var openP = progs.filter(function (p) { return !p.locked; });
      if (!openP.length) {
        $app.innerHTML = '<div class="wrap"><div class="top"><h1>🔒 모든 행사가 잠겨 있어요</h1><a class="back" href="#/">처음</a></div><div class="body"><div class="note">관리자가 행사 잠금을 풀면 출석을 찍을 수 있어요.</div><a class="btn" href="#/">처음으로</a></div></div>';
        return;
      }
      // 오늘 날짜 행사가 있으면 그 프로그램을 먼저 고름(오늘 직접 바꾼 적이 있으면 그대로)
      var todayP = openP.filter(function (p) { return p.date === b.today; })[0];
      var pid = LS.get('pid', openP[0].id);
      if (todayP && LS.get('pidDay', '') !== b.today) pid = todayP.id;
      if (!openP.some(function (p) { return p.id === pid; })) pid = openP[0].id;
      // PC·노트북(마우스, 넓은 화면)은 바코드 기기로 찍으니 '스캐너 기기'가 먼저. 휴대폰은 카메라가 먼저.
      var isPC = !!(window.matchMedia && window.matchMedia('(min-width:1000px)').matches && !window.matchMedia('(pointer:coarse)').matches);
      var tabKey = isPC ? 'scanTabPC' : 'scanTab';
      var tab = LS.get(tabKey, isPC ? 'dev' : 'cam');
      if (tab !== 'cam' && tab !== 'dev') tab = isPC ? 'dev' : 'cam';   // 이름 찾기·번호 입력은 12/27 없앰(현장 시간 절약)
      var recent = [];
      var byId = {};
      b.roster.forEach(function (p) { byId[p.id] = p; });

      function radioList() {   // PC·노트북: 행사를 라디오 버튼으로 모두 펼침(오늘 행사 맨 위)
        var list = progs.slice().sort(function (a, c) { return (c.date === b.today) - (a.date === b.today); });
        return '<div class="pradio" role="radiogroup" aria-label="체크할 행사">' + list.map(function (x) {
          if (x.locked) return '<button type="button" role="radio" tabindex="-1" aria-checked="false" aria-disabled="true" disabled data-p="' + esc(x.id) + '" class="lk" title="잠긴 행사(관리자만 열 수 있어요)"><i>🔒</i><span>' + esc(pLabel(x)) + '</span><b>잠김</b></button>';
          return '<button type="button" role="radio" tabindex="-1" aria-checked="' + (x.id === pid) + '" data-p="' + esc(x.id) + '" class="' + (x.id === pid ? 'on' : '') + '"><i></i><span>' + esc(pLabel(x)) +
            (x.date === b.today ? ' <em>오늘</em>' : '') + '</span><b>' + x.points + '점</b></button>';
        }).join('') + '</div>';
      }
      function prog() { var o = null; progs.forEach(function (p) { if (p.id === pid) o = p; }); return o; }
      function pbtnHtml() { var p = prog(); return '<span>' + esc(pLabel(p)) + (p.date === b.today ? ' <em>오늘</em>' : '') + '</span><b>' + p.points + '점</b><i>바꾸기 ▾</i>'; }
      function bindRadios(root, done) {
        Array.prototype.forEach.call(root.querySelectorAll('.pradio button:not(.lk)'), function (btn) {
          btn.onclick = function () {
            pid = btn.getAttribute('data-p'); LS.set('pid', pid); LS.set('pidDay', b.today); btn.blur();
            document.getElementById('psel').value = pid;
            var pt = document.getElementById('ptitle'); if (pt) pt.innerHTML = esc(pLabel(prog())) + ' <span style="opacity:.7;font-size:20px">' + prog().points + '점</span>';
            var pb = document.getElementById('pbtn'); if (pb) pb.innerHTML = pbtnHtml();
            Array.prototype.forEach.call(document.querySelectorAll('.pradio button'), function (x) { x.classList.toggle('on', x.getAttribute('data-p') === pid); x.setAttribute('aria-checked', x.getAttribute('data-p') === pid); });
            renderBig();
            if (done) done();
          };
        });
      }
      function render() {
        var p = prog();
        $app.innerHTML = '<div class="wrap xl scan"><div class="top"><small>지금 체크하는 프로그램</small>' +
          (isPC ? '<h1 id="ptitle">' + esc(pLabel(p)) + ' <span style="opacity:.7;font-size:20px">' + p.points + '점</span></h1>' :
            '<button type="button" id="pbtn" class="pbtn">' + pbtnHtml() + '</button>') +
          '<select id="psel" class="inp pc-hide" style="margin:6px 0 0;width:calc(100% - 64px);background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.25);font-weight:700">' +
          progs.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === pid ? ' selected' : '') + (x.locked ? ' disabled' : '') + ' style="color:#000">' + (x.locked ? '🔒 ' : '') + esc(pLabel(x)) + ' (' + (x.locked ? '잠김' : x.points + '점' + (x.repeat ? '·매번' : '')) + ')</option>'; }).join('') +
          '</select><a class="back" href="#/">처음</a></div>' +
          '<div class="scanlay"><div class="scol">' + (isPC ? radioList() : '') + '<div class="tabs"><button data-t="cam" class="' + (tab === 'cam' ? 'on' : '') + '">폰 카메라</button><button data-t="dev" class="' + (tab === 'dev' ? 'on' : '') + '">스캐너 기기</button></div>' +
          '<div id="pane"></div></div><div class="body side"><div class="big" id="big"></div><div class="card"><h2>방금 체크 <small id="rcnt">잘못 찍었으면 취소</small></h2><div id="recent"><p class="muted">아직 없어요.</p></div></div></div></div></div>';
        bindRadios(document);
        var pb = document.getElementById('pbtn');
        if (pb) pb.onclick = function () {   // 휴대폰: 고른 행사만 크게, 누르면 라디오 목록이 열림
          var m = modal('<h2>체크할 행사 고르기</h2>' + radioList());
          m.el.classList.add('pmdl');
          bindRadios(m.el, function () { m.close(); toast('', prog().name, '이 행사로 체크해요', 1500); });
        };
        document.getElementById('psel').onchange = function (e) { pid = e.target.value; LS.set('pid', pid); LS.set('pidDay', b.today); toast('', prog().name, '이 프로그램으로 체크해요', 1500); };
        Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (btn) {
          btn.onclick = function () { tab = btn.getAttribute('data-t'); LS.set(tabKey, tab); offPane(); render(); };
        });
        renderPane();
        renderRecent();
        renderBig();
      }
      var last = null;   // 넓은 화면(노트북)에서 크게 보여 줄 마지막 결과
      function renderBig() {
        var el = document.getElementById('big');
        if (!el) return;
        var p = prog();
        if (!last) { el.className = 'big wait'; el.innerHTML = '<div class="bk">기다리는 중</div><div class="bn">이름표 바코드를 찍어 주세요</div><div class="bs">' + esc(pLabel(p)) + ' · ' + p.points + '점</div>'; return; }
        el.className = 'big ' + last.kind;
        el.innerHTML = '<div class="bk">' + esc(last.head) + '</div><div class="bn">' + esc(last.name) + '</div>' +
          (last.zone ? '<div class="bz">' + esc(last.zone) + '</div>' : '') + '<div class="bs">' + esc(last.sub) + '</div>' +
          (last.pts ? '<div class="bp">' + esc(last.pts) + '</div>' : '');
        fitLine(el.querySelector('.bn'), 30, last.pts ? 200 : 0);
      }
      function renderRecent() {
        var el = document.getElementById('recent');
        if (!el) return;
        if (!recent.length) { el.innerHTML = '<p class="muted">아직 없어요.</p>'; return; }
        var wide = window.matchMedia && window.matchMedia('(min-width:1000px)').matches;
        var ok = recent.filter(function (r) { return !r.already; }).length, rc = document.getElementById('rcnt');
        if (rc) rc.textContent = '이 기기에서 ' + ok + '명 · 잘못 찍었으면 취소';
        el.innerHTML = recent.slice(0, wide ? 14 : 8).map(function (r, i) {
          return '<div class="it"><div><b>' + (r.at ? '<span class="tm">' + esc(r.at) + '</span>' : '') + esc(r.name) + ' <span class="muted">' + esc(r.zone) + '</span></b><p>' + esc(r.prog) + (r.already ? ' · 이미 체크됨' : ' · +' + r.points + '점') + '</p></div>' +
            (r.already ? '<span class="tag gray">중복</span>' : '<button class="btn sm ghost" data-i="' + i + '">취소</button>') + '</div>';
        }).join('');
        Array.prototype.forEach.call(el.querySelectorAll('button[data-i]'), function (btn) {
          btn.onclick = function () {
            var r = recent[Number(btn.getAttribute('data-i'))];
            if (!r) return;
            btn.disabled = true;
            api('cancel', codeReq({ personId: r.id, pid: r.pid })).then(function () {
              recent.splice(recent.indexOf(r), 1); renderRecent(); toast('dup', r.name + ' 취소함', r.prog);
            }).catch(function (e) { btn.disabled = false; toast('bad', '취소 못 했어요', e.message); });
          };
        });
      }
      var busy = false, lastCode = '', lastAt = 0, waitQ = [];
      // 앞 사람 저장이 늦어도(느린 데이터) 다음 사람을 버리지 않고 차례로 저장(12/29)
      function nextQ() { busy = false; if (waitQ.length) { var n = waitQ.shift(); setTimeout(function () { doCheck(n[0], n[1]); }, 0); } }
      function doCheck(personId, method) {
        if (busy) { if (!waitQ.some(function (w) { return w[0] === personId; })) waitQ.push([personId, method]); return; }
        busy = true;
        var p = prog();
        api('check', codeReq({ pid: p.id, personId: personId, method: method })).then(function (r) {
          nextQ();
          beep(!r.already);
          var dn = r.person.name + (r.person.bap ? ' ' + r.person.bap : '');   // 이름 + 세례명
          var sub = r.already ? (r.program.repeat ? '오늘 이미 ' : '이미 ') + r.program.name + ' 출석했어요'
            : r.queued ? '+' + r.program.points + '점 · 접수됨 (신호가 잡히면 저절로 저장돼요)'
            : '+' + r.program.points + '점' + (r.progress ? ' · 누적 ' + r.progress.points + '점 · 프로그램 ' + r.progress.done + '/' + r.progress.total : '');
          if (!r.already && r.program.coupon) sub += ' · 🎟 ' + (r.program.couponText || '쿠폰') + ' 드려 주세요';
          toast(r.already ? 'dup' : (r.program.coupon ? 'cpn' : ''), dn + ' · ' + r.person.zone, sub, r.program.coupon && !r.already ? 4500 : undefined);
          var pz = byId[r.person.id] || {}, zb = (r.person.zone || pz.zone || '') + (pz.ban ? ' ' + pz.ban : ''), d = new Date();
          var at = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
          recent.unshift({ id: r.person.id, name: dn, zone: zb, pid: p.id, prog: p.name, points: r.program.points, already: r.already, at: at });
          last = r.already ? { kind: 'dup', head: '이미 출석했어요', name: dn, zone: zb, sub: sub }
            : { kind: r.program.coupon ? 'cpn' : 'ok', head: '출석 완료', name: dn, zone: zb, sub: r.progress ? '누적 ' + r.progress.points + '점 · 프로그램 ' + r.progress.done + '/' + r.progress.total + (r.program.coupon ? ' · 🎟 ' + (r.program.couponText || '쿠폰') : '') : (r.queued ? '접수됨 · 신호가 잡히면 저장돼요' : ''), pts: '+' + r.program.points + '점' };
          renderRecent(); renderBig();
        }).catch(function (e) { nextQ(); beep(false); toast('bad', '체크 안 됨', e.message, 3500); last = { kind: 'bad', head: '체크 안 됨', name: personId, zone: '', sub: e.message }; renderBig(); });
      }
      function onCode(text, how) {
        var t = String(text || '').trim();
        var now = Date.now();
        if (t === lastCode && now - lastAt < 6000) return;
        lastCode = t; lastAt = now;
        var m = t.match(/[#&?]p=([A-Za-z0-9]+)/) || t.match(/me\?p=([A-Za-z0-9]+)/);
        if (m) {
          var found = null;
          progs.forEach(function (x) { if (x.token === m[1]) found = x; });
          if (found && found.locked) { beep(false); toast('bad', '🔒 ' + found.name, '잠긴 행사예요. 관리자만 열 수 있어요'); }
          else if (found) { pid = found.id; LS.set('pid', pid); document.getElementById('psel').value = pid; var pb2 = document.getElementById('pbtn'); if (pb2) pb2.innerHTML = pbtnHtml(); beep(true); toast('', found.name, '프로그램을 바꿨어요', 1800); }
          else toast('bad', '모르는 프로그램 QR', '관리자에게 문의해 주세요');
          return;
        }
        doCheck(t, how || '봉사자 바코드');
      }
      function offPane() {   // 탭을 바꿀 때: 카메라·스캐너 듣기만 끔(화면 켜두기·다시 켜기는 유지)
        if (state.keyHandler) { document.removeEventListener('keydown', state.keyHandler, true); state.keyHandler = null; }
        stopScanner();
      }
      function renderPane() {
        var pane = document.getElementById('pane');
        if (tab === 'cam') {
          pane.innerHTML = '<div class="cam"><div id="reader"></div><p class="camhint" id="camhint">카메라를 켜는 중… 이름표 바코드를 네모 안에 맞춰 주세요</p></div>';
          (state.stopP || Promise.resolve()).then(function () {
            var sc = fastScanner(document.getElementById('reader'), function (t) { onCode(t); });
            return sc.then(function (ctl) {
              state.scanner = ctl;
              var h = document.getElementById('camhint'); if (h) h.textContent = '이름표 바코드를 가운데 네모 안에 맞춰 주세요' + (b.settings.qrOn ? ' · 프로그램 QR을 찍으면 프로그램이 바뀌어요' : '');
            });
          }).catch(function (e) {
            var h = document.getElementById('camhint');
            if (h && !isPC) {
              h.innerHTML = '카메라를 켜지 못했어요. 아래 버튼을 눌러 다시 켜 주세요.<br><span style="opacity:.75">(처음이면 "카메라 허용"을 눌러 주세요)</span>' +
                '<button class="btn" id="camretry" style="margin-top:10px">📷 카메라 다시 켜기</button>' +
                '<label style="display:inline-block;margin-top:12px;font-size:15px;opacity:.8;text-decoration:underline;cursor:pointer">그래도 안 되면 바코드를 사진으로 찍기<input type="file" accept="image/*" capture="environment" id="snap" style="display:none"></label>';
              document.getElementById('camretry').onclick = function () { stopScanner(); renderPane(); };
            }
            if (h && isPC) { h.innerHTML = '이 컴퓨터에서는 카메라를 켤 수 없어요.<br>바코드 기기는 "스캐너 기기" 탭에서 찍어 주세요.' + '<button class="btn" id="todev" style="margin-top:10px">스캐너 기기로 찍기</button>'; document.getElementById('todev').onclick = function () { tab = 'dev'; LS.set(tabKey, tab); offPane(); render(); }; return; }
            var snap = document.getElementById('snap');
            if (snap) snap.onchange = function () {
              var f = snap.files && snap.files[0]; if (!f) return;
              readImageFile(f).then(function (t) { lastCode = ''; onCode(t); })
                .catch(function () { beep(false); toast('bad', '바코드를 못 읽었어요', '바코드가 화면 가운데 크게, 흔들리지 않게 다시 찍어 주세요', 3500); });
              snap.value = '';
            };
          });
        } else if (tab === 'dev') {
          pane.innerHTML = '<div class="body" style="padding-bottom:0"><div class="card devscan"><div class="devdot"></div><h2>스캐너 기기로 찍어 주세요</h2>' +
            '<p class="muted">USB·블루투스 바코드 기기를 이 폰·태블릿·PC에 연결하고 이름표 바코드를 찍으면 바로 출석돼요. 어떤 프로그램으로 찍을지는 위에서 골라 주세요.</p>' +
            '<p class="muted" id="devlast">기다리는 중…</p></div></div>';
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          listenScanner(function (t) { var el = document.getElementById('devlast'); if (el) el.textContent = '방금 읽음: ' + t; lastCode = ''; onCode(t); });
        }
      }
      // 화면이 저절로 꺼지지 않게 하고, 다른 앱에 갔다 오거나 화면을 껐다 켜면 카메라를 다시 켬
      function keepAwake() {
        if (!navigator.wakeLock || document.visibilityState !== 'visible') return;
        navigator.wakeLock.request('screen').then(function (w) { state.wake = w; }).catch(function () {});
      }
      state.visHandler = function () {
        if (location.hash.replace('#/y/', '#/').indexOf('#/scan') !== 0) return;
        if (document.visibilityState === 'hidden') { if (tab === 'cam') stopScanner(); return; }
        keepAwake();
        if (tab === 'cam') { stopScanner(); renderPane(); }
      };
      document.addEventListener('visibilitychange', state.visHandler);
      keepAwake();
      render();
    }, '#/scan');
  }

  // ---------- 참여자: 프로그램 QR (12/28 새 화면) ----------
  // 처음 한 번: 내 이름표 바코드를 폰으로 찍고 이름을 넣음 → 이 폰이 기억. 다음부터는 QR만 찍으면 '출석 완료'.
  // 점수·순위는 보여 주지 않음. 날짜 있는 행사는 그 날에만(보안 규칙도 같은 검사).
  var PHONE_KEEP = '교적 정리가 끝나면 이 앱에서는 지워요.';
  // 긴 이름도 한 줄에: 넘치면 글자를 조금씩 줄임(최소 minPx). reserve = 오른쪽에 비워 둘 너비
  function fitLine(el, minPx, reserve) {
    if (!el) return;
    var par = el.parentNode, cs = getComputedStyle(par), d0 = el.style.display;
    var w = par.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (reserve || 0) - 4;
    el.style.fontSize = ''; el.style.whiteSpace = 'nowrap'; el.style.display = 'inline-block';
    var f = parseFloat(getComputedStyle(el).fontSize) || 40;
    while (el.offsetWidth > w && f > minPx) { f -= 1; el.style.fontSize = f + 'px'; }
    if (el.offsetWidth > w) el.style.whiteSpace = 'normal';
    el.style.display = d0;
  }
  function viewMe(params) {
    var tok = params.p || '';
    function korDate(d) { if (!d) return ''; var m = d.split('-').map(Number), w = new Date(Date.UTC(m[0], m[1] - 1, m[2])).getUTCDay(); return m[1] + '월 ' + m[2] + '일 (' + '일월화수목금토'.charAt(w) + ')'; }
    function hm(t) { var d = new Date(t || Date.now()), h = d.getHours(); return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + ('0' + d.getMinutes()).slice(-2); }
    function page(info, body) {
      var pr = info && info.program, nm = pr ? esc(pr.name).replace(/\s*\(/, '<br>(') : '';
      $app.innerHTML = '<div class="qa">' +
        '<div class="qa-ev"><img class="qa-emb" src="icons/v5-192.png" alt=""><div class="qa-kk">' + esc((info && info.settings && info.settings.eventName) || '본당설립 50주년 기념행사') + '</div>' +
        (pr && pr.date ? '<div class="qa-dt">' + korDate(pr.date) + '</div>' : '') +
        (pr ? '<h1 class="' + (pr.name.length > 9 ? 'l' : '') + '">' + nm + '</h1><div class="qa-rule"></div>' : '') + '</div>' +
        '<div class="qa-bd">' + body + '</div></div>';
    }
    function msgPage(title, text) { page(null, '<div class="qa-st"><div class="qa-ic o">!</div><h2>' + title + '</h2><div class="qa-pg">' + text + '</div></div>'); }
    if (!tok) return msgPage('행사 QR을<br>찍어 주세요', '행사장에 붙은 QR을<br>휴대폰 카메라로 찍으면 출석돼요.');
    page(null, '<div class="qa-st"><div class="qa-pg">불러오는 중…</div></div>');
    api('publicProgram', { token: tok }).then(function (info) {
      var pr = info.program;
      if (info.ready === false) return page(info, '<div class="qa-st warn"><div class="qa-ic o">!</div><h2>QR 출석을<br>준비하고 있어요</h2><div class="qa-pg">오늘은 봉사자에게<br>이름표를 보여 주세요.</div></div>');
      if (pr.date && !pr.repeat && info.today && pr.date !== info.today) return notToday(info);
      var me = LS.get('me', null);
      if (me && me.id && me.name) {
        if (me.bap) return submit(me.id, me.name, info, me.bap);
        return api('bapOf', { personId: me.id, name: me.name }).then(function (r) { if (r.bap) { me.bap = r.bap; LS.set('me', me); } return r.bap; }, function () { return ''; }).then(function (b) { submit(me.id, me.name, info, b); });
      }
      form(info);
    }).catch(function (e) { msgPage('출석할 수 없어요', esc(e.message)); });

    function notToday(info) {
      page(info, '<div class="qa-st warn"><div class="qa-ic o">!</div><h2>오늘은 출석이<br>안 돼요</h2><div class="qa-pg">이 QR은 <b>' + korDate(info.program.date) + '</b><br>행사 날에만 찍혀요.</div></div><div class="qa-tip">행사장에 오셔서 찍어 주세요.</div>');
    }
    function form(info, msg) {
      var pid = '', bap = '', asked = false, mode = 'nb', keepName = '';   // 12/29 대표님: 언제나 이름·생년월일·휴대폰 칸이 먼저(바코드는 누른 분만)
      page(info, (msg ? '<div class="qa-msg">' + esc(msg) + '</div>' : '') +
        '<div class="qa-first">처음 한 번만 확인하시면<br><b>다음 행사부터는 <span>QR만 찍으면 돼요</span></b></div>' +
        '<div class="qa-sc qa-me"><div class="qa-sn"><i>1</i>나를 확인해요</div><div id="who"></div>' +
        '<div class="qa-fmsg" id="fmsg" hidden></div><a href="#" class="qa-sw" id="sw"></a></div>' +
        '<div class="qa-sc" id="phc"><div class="qa-sn"><i>2</i>휴대폰 번호를 넣어 주세요</div><div class="qa-ps">성당 교적의 연락처를<br>새로 고쳐 드릴게요.<br>소식이 빠짐없이 닿도록<br>꼭 부탁드려요.</div>' +
        '<input class="qa-in" id="pphone" type="tel" inputmode="tel" autocomplete="tel" placeholder="휴대폰 번호">' +
        '<label class="qa-ck"><input type="checkbox" id="pok"><i></i><span>네, 제 연락처를 교적에 고쳐 주세요<small>개인정보 수집·이용 동의</small></span></label>' +
        '<details class="qa-more"><summary>어디에 쓰나요?</summary><div class="qa-det"><div><b>받는 것</b><span>휴대폰 번호</span></div><div><b>쓰는 곳</b><span>교적 연락처를 고치는 데만 쓰고, 다른 곳에는 알리지 않아요.</span></div><div><b>보관</b><span>' + PHONE_KEEP + '</span></div><div><b>동의</b><span>동의하지 않으실 수 있고, 그래도 출석은 돼요.</span></div></div></details></div>' +
        '<div class="qa-msg" id="askph" hidden>휴대폰 번호를 넣어 주시면 교적 연락처를 바로 고쳐 드릴 수 있어요. 번호를 넣고 동의 칸을 눌러 주세요.</div>' +
        '<button class="qa-go" id="go">출석하기</button>' +
        '<div class="qa-tip">어려우시면<br>봉사자에게 말씀해 주세요.</div>');
      var go = document.getElementById('go'), whoEl = document.getElementById('who'), sw = document.getElementById('sw');
      function el(id) { return document.getElementById(id); }
      function bd() { var b = el('pbirth'); return b ? b.value.replace(/\D/g, '') : ''; }
      function upd() {
        var nm = el('pname') ? el('pname').value.trim() : '';
        go.disabled = false; el('fmsg').hidden = true;
        if (asked) go.textContent = el('pphone').value.replace(/\D/g, '') ? '출석하기' : '번호 없이 출석하기';
      }
      function got(t) {
        var k = PD.personKey(t);
        if (!/^\d{5,}$/.test(k)) { toast('bad', '이름표 바코드를 찍어 주세요', '행사 QR이 아니라 내 이름표예요'); return; }
        pid = k; stopScanner(); el('vf').hidden = true; el('okid').hidden = false; el('phl').hidden = true; beep(true); upd(); el('pname').focus();
      }
      function show(m) {
        if (el('pname')) keepName = el('pname').value;
        stopScanner(); mode = m; pid = ''; bap = '';
        if (m === 'nb') {
          whoEl.innerHTML = '<label class="qa-lb" for="pname">이름</label><input class="qa-in" id="pname" autocomplete="name" placeholder="이름">' +
            '<label class="qa-lb" for="pbirth">생년월일</label><input class="qa-in" id="pbirth" inputmode="numeric" autocomplete="bday" placeholder="예: 1985 . 03 . 14" maxlength="16">' +
            '<div class="qa-note">생년월일은 본인을 찾는 데만 쓰고 저장하지 않아요.</div><div id="dupw"></div>';
          el('pbirth').oninput = function () {
            var d = this.value.replace(/\D/g, '').slice(0, 8);
            this.value = d.length > 6 ? d.slice(0, 4) + ' . ' + d.slice(4, 6) + ' . ' + d.slice(6) : d.length > 4 ? d.slice(0, 4) + ' . ' + d.slice(4) : d;
            el('dupw').innerHTML = ''; upd();
          };
          el('pbirth').onkeydown = function (e) { if (e.key === 'Enter' && !go.disabled) go.click(); };
          if (sw) { sw.textContent = '이름표 바코드로 찾기'; sw.className = 'qa-sw'; }
        } else {
          whoEl.innerHTML = '<div class="qa-vf" id="vf"></div><div class="qa-ok" id="okid" hidden>✓ 이름표를 읽었어요</div>' +
            '<label class="qa-photo" id="phl" hidden>카메라가 안 켜지면 <u>이름표 사진 찍기</u><input type="file" accept="image/*" capture="environment" id="ph" hidden></label>' +
            '<label class="qa-lb" for="pname">이름</label><input class="qa-in" id="pname" autocomplete="name" placeholder="이름">';
          fastScanner(el('vf'), got).catch(function () { el('vf').innerHTML = '<div class="qa-vfmsg">카메라를 켤 수 없어요</div>'; el('phl').hidden = false; });
          el('ph').onchange = function (e) {
            var f = e.target.files && e.target.files[0]; if (!f) return;
            readImageFile(f).then(got, function () { toast('bad', '바코드를 못 읽었어요', '이름표를 밝은 곳에서 크게 찍어 주세요'); });
          };
          if (sw) { sw.textContent = '← 바코드 끄고 이름·생년월일로 찾기'; sw.className = 'qa-sw big'; }
        }
        el('pname').value = keepName;
        el('pname').oninput = function () { if (el('dupw')) el('dupw').innerHTML = ''; upd(); };
        el('pname').onkeydown = function (e) { if (e.key === 'Enter') { if (mode === 'nb' && el('pbirth') && bd().length < 8) el('pbirth').focus(); else if (!go.disabled) go.click(); } };
        upd();
      }
      if (sw) sw.onclick = function (e) { e.preventDefault(); show(mode === 'nb' ? 'tag' : 'nb'); };
      el('pphone').oninput = upd;
      show(mode);
      function reset() { go.disabled = false; go.textContent = asked && !el('pphone').value.replace(/\D/g, '') ? '번호 없이 출석하기' : '출석하기'; }
      function find(nm) {   // 이름·생년월일 → 개인번호 한 분
        if (mode !== 'nb') return Promise.resolve(true);
        var t0 = Date.now();
        function tryFind() {   // 신호가 잠깐 끊기면 20초 동안 저절로 다시 시도
          return api('findMe', { name: nm, birth: bd() }).catch(function (e) {
            if (!isNet(e) || Date.now() - t0 > 20000) throw e;
            return new Promise(function (r) { setTimeout(r, 1500); }).then(tryFind);
          });
        }
        return tryFind().then(function (r) {
          var w = el('dupw');
          if (r.ids.length === 1) { pid = r.ids[0]; bap = r.bap[0] || ''; return true; }
          if (!r.ids.length) w.innerHTML = '<div class="qa-warn">명단에서 찾지 못했어요.<br>이름과 생년월일을 다시 확인해 주세요.<br>계속 안 되면 봉사자에게 말씀해 주세요.</div>';
          else { w.innerHTML = '<div class="qa-warn">이름과 생년월일이 같은 분이 계세요.<br>이름표 바코드를 찍어 주시거나<br>봉사자에게 말씀해 주세요.</div><button class="qa-go" id="totag">이름표 찍기</button>'; el('totag').onclick = function () { show('tag'); }; }
          w.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return false;
        });
      }
      function isNet(e) { return navigator.onLine === false || (e && e.message === 'net') || /offline|network|unavailable|deadline/i.test((e && (e.code || e.message)) || ''); }
      function need(msg, focusId) { var f = el('fmsg'); f.textContent = msg; f.hidden = false; f.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (focusId && el(focusId)) el(focusId).focus(); }
      go.onclick = function () {
        var nm = el('pname').value.trim();
        if (mode === 'tag' && !pid) return need('이름표 바코드를 먼저 찍어 주세요. 바코드가 없으면 아래 버튼으로 이름·생년월일로 찾아 주세요.');
        if (!nm) return need('이름을 넣어 주세요.', 'pname');
        if (mode === 'nb' && bd().length !== 8) return need('생년월일 8자리를 넣어 주세요. (예: 1985 03 14)', 'pbirth');
        var ph = el('pphone').value.replace(/\D/g, ''), okc = el('pok').checked;
        if (ph && !okc) return toast('bad', '동의 칸을 눌러 주세요', '연락처 없이 출석하시려면 번호 칸을 비워 주세요');
        if (ph && !/^01\d{8,9}$/.test(ph)) return toast('bad', '휴대폰 번호를 확인해 주세요', '예: 010-1234-5678');
        if (!ph && !asked) {   // 번호 없이 누르면 한 번만 부드럽게 다시 부탁(그래도 누르면 출석은 됨)
          asked = true; el('askph').hidden = false; go.textContent = '번호 없이 출석하기';
          el('phc').scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { el('pphone').focus(); }, 400); return;
        }
        if (navigator.onLine === false) return need('인터넷이 끊겼어요. 와이파이나 데이터를 켠 뒤 다시 눌러 주세요.');
        go.disabled = true; go.textContent = '확인하는 중…';
        var settled = false, waitT = setTimeout(function () { if (!settled) need('신호가 약해서 조금 걸려요. 잡히면 저절로 이어져요. 창을 닫지 말고 기다려 주세요.'); }, 6000);
        var slow = new Promise(function (_, rej) { setTimeout(function () { rej(new Error('net')); }, 30000); });
        Promise.race([find(nm).then(function (ok) {
          if (!ok) return false;
          return api('verifyMe', { personId: pid, name: nm }).then(function () { return true; });
        }), slow]).then(function (ok) {
          settled = true; clearTimeout(waitT); el('fmsg').hidden = true;
          if (!ok) return reset();
          return Promise.resolve().then(function () {
            return mode === 'tag' ? api('bapOf', { personId: pid, name: nm }).then(function (r) { bap = r.bap; }, function () {}) : null;
          }).then(function () {
            LS.set('me', bap ? { id: pid, name: nm, bap: bap } : { id: pid, name: nm });
            var p = ph && okc ? api('savePhone', { personId: pid, name: nm, phone: ph, consent: true }).catch(function () { toast('bad', '연락처는 저장하지 못했어요', '출석은 그대로 해 드릴게요'); }) : Promise.resolve();
            return p.then(function () { submit(pid, nm, info, bap); });
          });
        }).catch(function (e) {
          settled = true; clearTimeout(waitT); reset();
          if (isNet(e)) return need('인터넷이 약하거나 끊겼어요. 와이파이나 데이터를 확인하고 다시 눌러 주세요.');
          if (mode === 'nb' && el('dupw')) { el('dupw').innerHTML = '<div class="qa-warn">확인이 안 됐어요.<br>봉사자에게 말씀해 주세요.</div>'; return; }
          need('확인이 안 됐어요. 이름을 이름표와 똑같이 넣으셨는지 봐 주시고, 그래도 안 되면 봉사자에게 말씀해 주세요.'); try { console.warn('verify', e && (e.code || e.message)); } catch (_) {}
        });
      };
    }
    function submit(id, nm, info, bap) {
      stopScanner();
      api('self', { token: tok, personId: id, name: nm }).then(function (r) {
        if (r.check) r = { already: r.check.already, queued: r.check.queued };   // 체험 모드
        var key = 'qa_' + tok + '_' + id, nameH = '<div class="qa-who">' + esc(nm) + (bap ? ' <span class="qa-bp">' + esc(bap) + '</span>' : '') + ' <small>님</small></div>';
        if (!r.already) { LS.set(key, Date.now()); beep(true); }
        var at = LS.get(key, 0);
        if (r.already) page(info, '<div class="qa-st"><div class="qa-ic y">✓</div><h2>이미 출석했어요</h2>' + nameH + '<div class="qa-pg">' + (at ? hm(at) + '에 출석했어요' : '이 행사에 출석돼 있어요') + '</div></div><div class="qa-tip">한 번만 인정돼요.<br>따로 하실 일은 없어요.<br><a href="#" id="other">내가 아니에요</a></div>');   // 12/30: 가족이 한 폰을 같이 쓸 때 막히지 않게
        else page(info, '<div class="qa-st"><div class="qa-ic g">✓</div><h2>출석 완료</h2>' + nameH + '<div class="qa-pg">' + hm(at) + '</div></div>' +
          (r.queued ? '<div class="qa-msg">신호가 약해서 폰에 접수해 두었어요. 인터넷이 잡히면 저절로 저장돼요.</div>' : '') +
          '<div class="qa-tip">다음 행사에서도<br>QR만 찍으면 돼요.<br><a href="#" id="other">내가 아니에요</a></div>');
        fitLine(document.querySelector('.qa-who'), 18);
        var o = document.getElementById('other');
        if (o) o.onclick = function (e) { e.preventDefault(); LS.del('me'); form(info); };
      }).catch(function (e) {
        if (e.notToday) return notToday(info);
        if (e.badMe) { LS.del('me'); return form(info, '이 폰에 기억된 분이 명단과 맞지 않아요. 다시 넣어 주세요.'); }
        page(info, '<div class="qa-st warn"><div class="qa-ic o">!</div><h2>출석이 안 됐어요</h2><div class="qa-pg">' + esc(e.message) + '</div></div><div class="qa-tip">봉사자에게 이름표를 보여 주세요.</div>');
      });
    }
  }

  // ---------- 신자 본인: 내 점수 보기(코드·비밀번호 없음, 개인번호+이름이 명단과 맞아야 열림) ----------
  function shortName(n) { var a = String(n || '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim(); var b = a.replace(/^50주년 기념음악회\s+/, '').replace(/\s*신청자$/, '').trim(); return b || a; }
  function datedOf(s) { return s.programs.filter(function (p) { return p.active && p.date && !p.repeat; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }); }
  function undatedOf(s) { return s.programs.filter(function (p) { return p.active && !(p.date && !p.repeat); }); }
  function exportAll(s) {   // 진짜 엑셀(.xlsx): 요약 → 개인별 → 참여표 → 행사별 → 구역별 → 추첨 → 출석 기록
    toast('', '엑셀 만드는 중…', '잠시만 기다려 주세요', 2500);
    return Promise.all([api('export', codeReq()), ensureBoot(), loadScript('vendor/exceljs.min.js'), loadScript('xlsxbook.js')]).then(function (res) {
      var r = res[0], b = res[1], st = s.settings || {}, comp = {};
      s.completers.forEach(function (c) { comp[c.id] = true; });
      var wb = window.PDXLSX.workbook(window.ExcelJS, {
        eventName: st.eventName, parishName: st.parishName, start: st.start, end: st.end, today: s.today,
        drawRule: s.totals.drawRule, rosterCount: s.totals.rosterCount, roster: b.roster, programs: s.programs,
        draws: s.draws || [], completerIds: comp, attendance: r.attendance,
        appParticipants: s.totals.participants, appChecks: s.totals.totalChecks
      });
      return wb.xlsx.writeBuffer();
    }).then(function (buf) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      a.download = '50주년_출석통계_' + s.today + '.xlsx';
      document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 1500);
      return true;
    }).catch(function (e) { toast('bad', '내려받기 실패', e.message); return false; });
  }

  // ---------- 현황판 ----------
  function viewBoard() {
    withBoot(function (b) {
      var showAll = false, last = null, drawMsg = '', nextLabel = null;
      $app.innerHTML = '<div class="wrap wide board b2"><div class="top"><small id="period"></small><h1>' + esc(b.settings.eventName) + ' 현황판 <span class="live">● 실시간</span></h1><div class="topact"><button class="btn sm gold" id="csv">엑셀 내려받기</button><a class="back" href="#/">처음</a></div></div><div class="body" id="bb"><p class="muted">불러오는 중…</p></div></div>';
      function load() {
        api('stats', codeReq()).then(function (s) { last = s; render(); }).catch(function (e) {
          document.getElementById('bb').innerHTML = '<div class="note warn">' + esc(e.message) + '</div>';
        });
      }
      function medal(r) { return 'm' + (r <= 3 ? ' r' + r : ''); }
      function render() {
        var s = last, t = s.totals;
        document.getElementById('period').textContent = '행사 기간 ' + s.settings.start + ' ~ ' + s.settings.end + ' · 15초마다 새로고침';
        var maxP = Math.max.apply(null, s.programs.map(function (p) { return p.count; }).concat([1]));
        var people = showAll ? s.people : s.people.slice(0, 10);
        var labels = (s.settings.prizeLabels || '경품').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        var pool = s.completers.filter(function (c) { return !c.drawn; }).length;
        document.getElementById('bb').innerHTML = demoNote() +
          '<div class="kp"><div class="k"><p>참여한 신자</p><b>' + fmt(t.participants) + '</b><i>/ ' + fmt(t.rosterCount) + '명</i></div>' +
          '<div class="k"><p>누적 출석</p><b>' + fmt(t.totalChecks) + '</b><i>회</i></div>' +
          '<div class="k"><p>추첨 대상 (' + esc(t.drawRule) + ')</p><b>' + fmt(t.completers) + '</b><i>명</i></div>' +
          '<div class="k"><p>오늘 출석</p><b>' + fmt(t.todayChecks) + '</b><i>회</i></div></div>' +
          '<div class="grid">' +
          '<div class="card"><h2>개인 순위 <a class="hlink" href="#/people">개인별 집계 보기 ›</a></h2>' + (people.length ? people.map(function (p) {
            return '<div class="rk"><div class="' + medal(p.rank) + '">' + p.rank + '</div><div class="nm">' + esc(p.name) + '<small>' + esc(p.zone) + '</small></div><div class="pt">' + fmt(p.points) + '점<small class="rk-cn">참여 행사 ' + (p.count || 0) + '개</small></div></div>';
          }).join('') : '<p class="muted">아직 기록이 없어요.</p>') +
          (s.people.length > 10 ? '<button class="btn sm ghost" id="more" style="margin-top:10px">' + (showAll ? '10위까지만' : '전체 ' + s.people.length + '명 보기') + '</button>' : '') + '</div>' +
          '<div class="zcol"><div class="card"><h2>구역 순위 <small>참여율 · 구역 점수 합계</small></h2>' + (s.zones.length ? s.zones.map(function (z) {
            return '<div class="rk"><div class="' + medal(z.rank) + '">' + z.rank + '</div><div class="nm">' + esc(z.zone) + '<small>참여 ' + z.participants + '/' + z.members + '명</small></div><div class="zpct" title="참여한 신자 ÷ 구역 신자">' + zPct(z) + '</div><div class="pt">' + fmt(z.points) + '점</div></div>';
          }).join('') : '<p class="muted">아직 기록이 없어요.</p>') + '</div>' +
          '<div class="card"><h2>단체 순위 <small>참여율 · 단체 점수 합계</small></h2>' + ((s.groups || []).length ? s.groups.map(function (z) {
            return '<div class="rk"><div class="' + medal(z.rank) + '">' + z.rank + '</div><div class="nm">' + esc(z.group) + '<small>참여 ' + z.participants + '/' + z.members + '명</small></div><div class="zpct" title="참여한 신자 ÷ 단체 인원">' + zPct(z) + '</div><div class="pt">' + fmt(z.points) + '점</div></div>';
          }).join('') : '<p class="muted">1월에 단체 명단을 넣으면 여기에 단체 순위가 나와요.</p>') + '</div>' +
'</div>' +
          '<div class="card"><h2>행사별 인원</h2>' + s.programs.filter(function (p) { return p.active; }).map(function (p) {
            return '<div class="hb hb2"><span title="' + esc(pLabel(p)) + (p.repeat ? ' · 누적 ' + p.checks + '회' : '') + '">' + esc(pLabel(p)) + '</span><div class="tr"><div style="width:' + Math.round(p.count / maxP * 100) + '%"></div></div><em>' + p.count + '</em></div>';
          }).join('') +
          '<div class="drawbox">' + '<div class="draw"><p>추첨 대상(' + esc(t.drawRule) + ') ' + fmt(t.completers) + '명 중 아직 안 뽑힌 ' + fmt(pool) + '명에서 추첨</p>' +
          '<div class="w" id="wname">' + (drawMsg || '&nbsp;') + '</div>' +
          '<select id="lbl">' + labels.map(function (l) { return '<option' + (l === nextLabel ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select><br>' +
          '<button class="btn gold sm" id="draw" style="margin-top:12px;padding:12px 22px;font-size:17px">추첨하기</button></div>' +
          '<div style="margin-top:12px">' + (s.draws.length ? s.draws.map(function (d) {
            return '<div class="it"><b>' + esc(d.label) + ' · ' + esc(d.name) + '</b><span class="muted">' + esc(d.zone) + '</span></div>';
          }).join('') : '<p class="muted">아직 추첨 전이에요.</p>') + '</div>' + '</div></div>' +
          '</div>';
        var more = document.getElementById('more');
        if (more) more.onclick = function () { showAll = !showAll; render(); };
        document.getElementById('csv').onclick = exportCsv;
        document.getElementById('draw').onclick = function () {
          if (!LS.get('pin', '')) {
            var pin = prompt('추첨은 관리자만 할 수 있어요. 관리자 비밀번호를 넣어 주세요.');
            if (!pin) return;
            LS.set('pin', pin.trim());
          }
          var btn = this, label = document.getElementById('lbl').value, w = document.getElementById('wname');
          btn.disabled = true;
          var names = s.completers.filter(function (c) { return !c.drawn; }).map(function (c) { return c.name; });
          var spin = setInterval(function () { if (names.length) w.textContent = names[Math.floor(Math.random() * names.length)]; }, 70);
          api('draw', codeReq({ label: label })).then(function (r) {
            setTimeout(function () {
              clearInterval(spin);
              var li = labels.indexOf(label); nextLabel = labels[Math.min(li + 1, labels.length - 1)];
              drawMsg = '🎉 ' + esc(r.winner.name) + ' · ' + esc(r.winner.zone) + '<p style="font-size:16px;margin-top:4px">' + esc(r.winner.label) + ' 당첨</p>';
              load();
            }, 1600);
          }).catch(function (e) {
            clearInterval(spin); btn.disabled = false; w.innerHTML = '&nbsp;';
            if (/비밀번호/.test(e.message)) LS.del('pin');
            toast('bad', '추첨 안 됨', e.message, 3500);
          });
        };
      }
      function exportCsv() { exportAll(last); }
      load();
      state.timers.push(setInterval(load, 15000));
    }, '#/board');
  }

  // ---------- 개인별 집계 ----------
  function zg(p) { return (p.zone || '') + (p.groups && p.groups.length ? ' · ' + p.groups.join(', ') : ''); }   // 구역 다음 단체
  function viewPeople() {
    withBoot(function (b) {
      var last = null, shown = 50;
      var f = { q: '', zone: '', sort: 'points', pick: 'all', min: Number(LS.get('aggMin', 0)) || 150 };
      $app.innerHTML = '<div class="wrap wide board agg"><div class="top"><small>' + esc(b.settings.eventName) + '</small><h1>개인별 집계 <span class="live">● 실시간</span></h1><a class="back" href="#/board">현황판</a></div><div class="body" id="pb"><p class="muted">불러오는 중…</p></div></div>';
      function load() {
        api('stats', codeReq()).then(function (s) { var first = !last; last = s; if (first) frame(); draw(); }).catch(function (e) {
          document.getElementById('pb').innerHTML = '<div class="note warn">' + esc(e.message) + '</div>';
        });
      }
      function frame() {
        var zs = {}; last.people.forEach(function (p) { if (p.zone) zs[p.zone] = 1; });
        var zl = Object.keys(zs).sort(function (a, b) { return (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || (a < b ? -1 : 1); });
        var gl = (last.groups || []).map(function (g) { return g.group; }).sort();
        document.getElementById('pb').innerHTML = demoNote() + '<div class="sum" id="sum"></div><div class="card">' +
          '<div class="bar"><input class="inp" id="q" placeholder="🔍 이름·개인번호 찾기" autocomplete="off">' +
          '<select class="inp" id="zn"><option value="">전체 구역</option>' + zl.map(function (z) { return '<option>' + esc(z) + '</option>'; }).join('') + '</select>' +
          (gl.length ? '<select class="inp" id="gr"><option value="">전체 단체</option>' + gl.map(function (g) { return '<option>' + esc(g) + '</option>'; }).join('') + '</select>' : '') +
          '<select class="inp" id="so"><option value="points">총점 높은 순</option><option value="dated">참여 많은 순</option><option value="name">이름순</option></select></div>' +
          '<div class="bar" id="chips"></div><div id="tb"></div></div>';
        document.getElementById('q').oninput = function () { f.q = this.value.trim(); shown = 50; draw(); };
        document.getElementById('zn').onchange = function () { f.zone = this.value; shown = 50; draw(); };
        var gr = document.getElementById('gr'); if (gr) gr.onchange = function () { f.group = this.value; shown = 50; draw(); };
        document.getElementById('so').onchange = function () { f.sort = this.value; shown = 50; draw(); };
      }
      function draw() {
        var s = last, dp = datedOf(s), up = undatedOf(s), N = dp.length;
        var rows = s.people.map(function (p) {
          var d = {}; (p.done || []).forEach(function (x) { d[x] = 1; });
          return { p: p, d: d, n: dp.filter(function (x) { return d[x.id]; }).length };
        });
        var full = rows.filter(function (r) { return N && r.n === N; }).length;
        var over = rows.filter(function (r) { return r.p.points >= f.min; }).length;
        var avg = rows.length ? Math.round(rows.reduce(function (a, r) { return a + r.p.points; }, 0) / rows.length) : 0;
        document.getElementById('sum').innerHTML =
          '<div><p>참여한 신자</p><b>' + fmt(rows.length) + '</b><i>/ ' + fmt(s.totals.rosterCount) + '명</i></div>' +
          '<div><p>날짜 행사 ' + N + '개 모두 참여</p><b>' + fmt(full) + '</b><i>명</i></div>' +
          '<div><p>' + fmt(f.min) + '점 이상</p><b>' + fmt(over) + '</b><i>명</i></div>' +
          '<div><p>평균 점수</p><b>' + fmt(avg) + '</b><i>점</i></div>';
        var chips = [['all', '전체'], ['full', N + '개 모두 참여'], ['near', (N - 1) + '개 이상'], ['min', fmt(f.min) + '점 이상 ✎']];
        document.getElementById('chips').innerHTML = chips.map(function (c) { return '<button class="chip' + (f.pick === c[0] ? ' on' : '') + '" data-c="' + c[0] + '">' + c[1] + '</button>'; }).join('') +
          '<button class="btn sm dark xl" id="xl">엑셀 내려받기</button>';
        Array.prototype.forEach.call(document.querySelectorAll('#chips [data-c]'), function (el) {
          el.onclick = function () {
            var c = el.getAttribute('data-c');
            if (c === 'min' && f.pick === 'min') {
              var v = prompt('몇 점 이상인 사람을 볼까요?', String(f.min));
              if (v == null) return;
              var n = Math.max(0, Math.round(Number(v) || 0)); f.min = n; LS.set('aggMin', n);
            }
            f.pick = c; shown = 50; draw();
          };
        });
        document.getElementById('xl').onclick = function () { exportAll(last); };
        var q = f.q.toLowerCase();
        var list = rows.filter(function (r) {
          if (f.zone && r.p.zone !== f.zone) return false;
          if (f.group && (r.p.groups || []).indexOf(f.group) < 0) return false;
          if (q && r.p.name.toLowerCase().indexOf(q) < 0 && String(r.p.id).indexOf(q) < 0) return false;
          if (f.pick === 'full') return N > 0 && r.n === N;
          if (f.pick === 'near') return N > 0 && r.n >= N - 1;
          if (f.pick === 'min') return r.p.points >= f.min;
          return true;
        });
        list.sort(function (a, b) {
          if (f.sort === 'name') return a.p.name < b.p.name ? -1 : a.p.name > b.p.name ? 1 : 0;
          if (f.sort === 'dated') return b.n - a.n || b.p.points - a.p.points;
          return b.p.points - a.p.points || b.n - a.n;
        });
        var vis = list.slice(0, shown);
        function exOf(r) { return up.filter(function (x) { return r.d[x.id]; }).map(function (x) { return esc(shortName(x.name)); }).join(' · '); }
        var html = !list.length ? '<p class="muted" style="padding:16px 0">' + (rows.length ? '조건에 맞는 사람이 없어요.' : '아직 출석 기록이 없어요.') + '</p>' :
          '<div class="tw"><table class="at"><tr><th>순위</th><th class="l">이름 · 구역</th>' + dp.map(function (x) { return '<th title="' + esc(x.name) + '">' + md(x.date) + '<br><span>' + esc(shortName(x.name).slice(0, 5)) + '</span></th>'; }).join('') +
          '<th class="sep">날짜 행사</th>' + (up.length ? '<th>기타 ' + up.length + '개</th>' : '') + '<th class="cn">참여 행사</th><th class="tot">총점</th></tr>' +
          vis.map(function (r) {
            var fl = N && r.n === N;
            return '<tr' + (fl ? ' class="hi"' : '') + '><td><span class="rkn' + (r.p.rank <= 3 ? ' g' : '') + '">' + r.p.rank + '</span></td><td class="l nm"><a href="#/fix?id=' + encodeURIComponent(r.p.id) + '" title="고치기·지우기 (관리자)"><b>' + esc(r.p.name) + '</b></a><small>' + esc(zg(r.p)) + '</small></td>' +
              dp.map(function (x) { return '<td><span class="d' + (r.d[x.id] ? ' y' : '') + '"></span></td>'; }).join('') +
              '<td class="sep"><span class="cnt' + (fl ? ' full' : '') + '">' + r.n + '/' + N + '</span></td>' + (up.length ? '<td class="ex">' + exOf(r) + '</td>' : '') + '<td class="cn"><b>' + (r.p.count || 0) + '</b>개</td><td class="tot">' + fmt(r.p.points) + '점</td></tr>';
          }).join('') + '</table></div>' +
          '<div class="pcs">' + vis.map(function (r) {
            var fl = N && r.n === N;
            return '<div class="pc"><div class="h"><div><span class="rkn' + (r.p.rank <= 3 ? ' g' : '') + '">' + r.p.rank + '</span> <b>' + esc(r.p.name) + '</b><small>' + esc(zg(r.p)) + '</small></div><div class="t">' + fmt(r.p.points) + '<i>점</i><small class="pc-cn">참여 행사 ' + (r.p.count || 0) + '개</small></div></div>' +
              '<div class="dots" style="grid-template-columns:repeat(' + Math.max(N, 1) + ',1fr)">' + dp.map(function (x) { return '<span class="' + (r.d[x.id] ? 'y' : '') + '" title="' + esc(x.name) + '">' + md(x.date) + '</span>'; }).join('') + '</div>' +
              '<div class="f"><span>날짜 행사 <b>' + r.n + '/' + N + '</b>' + (fl ? ' 🎉' : '') + '</span>' + (up.length ? '<span>기타: ' + (exOf(r) || '-') + '</span>' : '') + '</div></div>';
          }).join('') + '</div>' +
          '<p class="legend">' + fmt(list.length) + '명 중 ' + fmt(vis.length) + '명 · 초록 = 참여 · 초록 줄 = 날짜 행사 모두 참여' + (up.length ? ' · 기타 = ' + up.map(function (x) { return esc(x.name); }).join(', ') + '(날짜 없는 항목)' : '') + '</p>' +
          (list.length > shown ? '<button class="btn ghost" id="more">50명 더 보기</button>' : '');
        document.getElementById('tb').innerHTML = html;
        var more = document.getElementById('more');
        if (more) more.onclick = function () { shown += 50; draw(); };
      }
      load();
      state.timers.push(setInterval(load, 30000));
    }, '#/people');
  }

  // ---------- 관리자 ----------
  // 행사 잠그기: 잠근 행사는 봉사자 화면에 🔒로 보이기만 하고 찍을 수 없어요(보안 규칙도 막음).
  // 처음엔 대림특강 다음 행사들을 잠금. 더 잠그기는 관리자, 풀기는 보안 번호까지 있어야 해요.
  // 휴대폰 관리자 화면: 칸을 접어 짧은 목록으로(누르면 그 칸만 열림). 보안 번호는 자료 고치기 바로 아래로.
  function foldAdmin(st) {
    var body = document.querySelector('.admin .body'); if (!body) return;
    var phone = window.matchMedia && window.matchMedia('(max-width:760px)').matches;
    var sec = document.getElementById('secCard'), fix = body.querySelector('.fixcard');
    if (phone && sec && fix) fix.parentNode.insertBefore(sec, fix.nextSibling);
    Array.prototype.forEach.call(body.querySelectorAll(':scope > .card:not(.fixcard)'), function (c) {
      c.classList.add('fold');
      if (c === sec && !st.secSet) c.classList.add('open', 'need');
    });
    if (!body.__fold) {
      body.__fold = true;
      body.addEventListener('click', function (e) {
        var h = e.target.closest && e.target.closest('.card.fold > h2');
        if (!h || e.target.closest('a,button,input,select,label')) return;
        h.parentNode.classList.toggle('open');
      });
    }
  }
  function lockDefault(list) {
    var i = -1; list.forEach(function (p, j) { if (/대림\s*특강/.test(p.name)) i = j; });
    var d = {}; if (i >= 0) list.slice(i + 1).forEach(function (p) { if (!/시연|테스트/.test(p.name)) d[p.id] = true; });   // 12/30: 보안 번호 정한 날 '시연' 행사가 같이 잠겨 QR이 '마감'으로 막히지 않게
    return d;
  }
  function lockCard(b, st) {
    var el = document.getElementById('lockCard');
    var list = PD.sortPrograms(b.programs.filter(function (p) { return p.active; }));
    var cur = {}; list.forEach(function (p) { if (p.locked) cur[p.id] = true; });
    var auto = !st.lockSet && st.secSet && Object.keys(lockDefault(list)).length;
    function draw(sel, msg) {
      el.innerHTML = '<h2>🔒 행사 잠그기 <small>' + Object.keys(cur).length + '개 잠김</small></h2>' +
        '<div class="note">잠근 행사는 봉사자 화면에 <b>🔒로 보이기만 하고 누를 수 없어요.</b> 이미 찍은 출석과 점수는 그대로 남아요. 잠그기는 바로 되고, <b>풀 때는 보안 번호</b>가 한 번 더 필요해요. 잠근 행사가 있는 동안에는 자료 고치기의 출석 고치기도 보안 번호를 물어요.</div>' +
        (st.secSet ? '' : '<div class="note warn">보안 번호를 먼저 정해 주세요(이 화면 아래 \'보안 번호\'). 정하고 나면 대림특강 다음 행사들이 자동으로 잠겨요.</div>') +
        (msg ? '<div class="note">' + msg + '</div>' : '') +
        '<div class="lockl">' + list.map(function (p) {
          return '<label class="' + (sel[p.id] ? 'on' : '') + '"><input type="checkbox" data-lk="' + esc(p.id) + '"' + (sel[p.id] ? ' checked' : '') + (st.secSet ? '' : ' disabled') + '><span>' + (sel[p.id] ? '🔒 ' : '') + esc(pLabel(p)) + '</span><b>' + (cur[p.id] ? '잠김' : '열림') + '</b></label>';
        }).join('') + '</div>' +
        '<button class="btn dark" id="saveL"' + (st.secSet ? '' : ' disabled') + '>잠금 저장</button><div id="lres"></div>';
      Array.prototype.forEach.call(el.querySelectorAll('[data-lk]'), function (c) {
        c.onchange = function () { var x = {}; Array.prototype.forEach.call(el.querySelectorAll('[data-lk]'), function (y) { if (y.checked) x[y.getAttribute('data-lk')] = true; }); draw(x); };
      });
      var sb = document.getElementById('saveL');
      if (sb) sb.onclick = function () {
        var want = {}; Array.prototype.forEach.call(el.querySelectorAll('[data-lk]'), function (y) { if (y.checked) want[y.getAttribute('data-lk')] = true; });
        sb.disabled = true;
        save(want).then(function () { resultBox('lres', true, '저장했어요', Object.keys(cur).length + '개 행사가 잠겨 있어요. 봉사자 화면은 새로 열면 바로 보여요.'); })
          .catch(function (e) { sb.disabled = false; resultBox('lres', false, '실패', e.message); });
      };
    }
    function save(want) {
      return withSec(function () { return api('saveLocks', codeReq({ lock: want })); }, '잠금을 풀려면 관리자들끼리 정한 보안 번호가 한 번 더 필요해요.').then(function (r) {
        cur = r.lock || {}; st.lockSet = true;
        b.programs.forEach(function (p) { p.locked = cur[p.id] === true; });
        draw(cur);
      });
    }
    if (auto) {
      draw(lockDefault(list), '대림특강 다음 행사들을 잠그는 중…');
      save(lockDefault(list)).then(function () { draw(cur, '대림특강 다음 행사 ' + Object.keys(cur).length + '개를 잠갔어요. 바꾸려면 체크하고 \'잠금 저장\'을 눌러 주세요.'); })
        .catch(function () { draw(lockDefault(list), '자동 잠금이 안 됐어요. \'잠금 저장\'을 눌러 주세요.'); });
    } else draw(st.lockSet ? cur : lockDefault(list));
  }
  function viewAdmin() {
    if (!LS.get('code', '')) return needCodeScreen('#/admin');
    if (!LS.get('pin', '')) return pinScreen();
    ensureBoot(true).then(function (b) {
      if (!b.isAdmin) { LS.del('pin'); return pinScreen('관리자 비밀번호가 맞지 않아요.'); }
      if (!DEMO && !TRACK && !b.programs.length) {   // 처음 들어오면 본당 50주년 목록을 자동으로 넣고 저장(청년 칸은 빈 목록에서 시작)
        $app.innerHTML = '<div class="wrap"><div class="body"><p class="muted" style="text-align:center;margin-top:40px">본당 50주년 행사 목록을 넣는 중…</p></div></div>';
        var pre = PD.PRESET_50.map(function (x) { return { id: '', name: x.name, points: x.points, date: x.date || '', repeat: !!x.repeat, required: !!x.date && !x.repeat, note: x.note || '', coupon: !!x.coupon, couponText: x.couponText || '' }; });
        return api('savePrograms', codeReq({ programs: pre })).then(function () {
          return api('saveSettings', codeReq({ settings: { eventName: b.settings.eventName } }));
        }).then(function () { state.boot = null; toast('', '50주년 행사 ' + pre.length + '개를 넣었어요', '아래 목록에서 확인하세요', 3500); viewAdmin(); })
          .catch(function (e) { toast('bad', '목록을 못 넣었어요', e.message); render(b); });
      }
      render(b);
    }).catch(function (e) { needCodeScreen('#/admin', e.message); });

    function pinScreen(msg) {
      $app.innerHTML = '<div class="wrap"><div class="top"><small>관리자</small><h1>관리자 비밀번호</h1><a class="back" href="#/">처음</a></div><div class="body">' + demoNote() +
        (msg ? '<div class="note warn">' + esc(msg) + '</div>' : '') +
        '<div class="card"><input class="inp" id="pin" type="password" inputmode="numeric"><button class="btn" id="ok">확인</button></div>' + resetLink('관리자 비밀번호를 잊으셨나요?') + '</div></div>';
      document.getElementById('ok').onclick = function () { LS.set('pin', document.getElementById('pin').value.trim()); viewAdmin(); };
      enterGo(['pin'], 'ok');
    }
    function render(b) {
      var progs = PD.sortPrograms(b.programs.filter(function (p) { return p.active; })).map(function (p) { return { id: p.id, name: p.name, points: p.points, date: p.date, repeat: p.repeat, required: p.required, note: p.note, coupon: p.coupon, couponText: p.couponText }; });
      var st = b.settings;
      $app.innerHTML = '<div class="wrap xl admin"><div class="top"><small>관리자</small><h1>' + esc(st.eventName) + ' 설정</h1><a class="back" href="#/">처음</a></div><div class="body">' + demoNote() +
        '<div class="card fixcard"><h2>자료 고치기 · 지우기 · 복원</h2><p class="muted">신자 정보, 출석 기록, 추첨 기록을 고치거나 지우고, 휴지통에서 되돌려요.</p><a class="btn" href="#/fix">자료 고치기 열기</a></div>' +
        '<div class="card"><h2>행사 정보 <small>' + esc(st.start) + ' ~ ' + esc(st.end) + '</small></h2><label class="l">행사 이름</label><input class="inp" id="ev" value="' + esc(st.eventName) + '">' +
        '<label class="l">본당 이름</label><input class="inp" id="pa" value="' + esc(st.parishName) + '" placeholder="예: ○○본당">' +
        '<div class="row"><div><label class="l">시작 날짜</label><input class="inp" type="date" id="sd" value="' + esc(st.start) + '"></div><div><label class="l">끝 날짜</label><input class="inp" type="date" id="ed" value="' + esc(st.end) + '"></div></div>' +
        '<label class="l">경품 등수 (쉼표로 구분)</label><input class="inp" id="pl" value="' + esc(st.prizeLabels) + '">' +
        '<label class="l">경품 추첨 대상 <span class="muted">(둘 다 체크하면 두 조건을 모두 채운 사람)</span></label>' +
        '<div class="drw"><label class="chk"><input type="checkbox" id="da"' + (st.drawAll ? ' checked' : '') + '><span>날짜 있는 행사 모두 참여</span><b id="dac"></b></label>' +
        '<label class="chk"><input type="checkbox" id="dp"' + (st.drawPts ? ' checked' : '') + '><span>총점 <input class="inp pts" id="dmin" type="number" min="0" inputmode="numeric" placeholder="150" value="' + (st.drawMin || '') + '"> 점 이상</span><b id="dpc"></b></label>' +
        '<div class="dres" id="dres">추첨 대상 계산 중…</div></div>' +
        '<label class="chk no-y"><input type="checkbox" id="qron"' + (st.qrOn ? ' checked' : '') + '><span>참여자 QR 출석 쓰기 <span class="muted">(끄면 봉사자가 바코드로만 찍어요. 켜면 프로그램 QR 인쇄·참여자 직접 출석이 다시 나와요)</span></span></label>' +
        '<button class="btn dark" id="saveS">행사 정보 저장</button></div>' +
        '<div class="card"><h2>프로그램 · 점수 <small>' + progs.length + '개</small></h2><div id="plist"></div>' +
        '<button class="btn ghost" id="addP">＋ 프로그램 추가</button><button class="btn ghost no-y" id="preset50">본당 50주년 목록 넣기 (' + PD.PRESET_50.length + '개)</button><button class="btn dark" id="saveP">프로그램 저장</button>' +
        '<p class="muted" style="margin-top:8px"><b>매번</b>: 참여할 때마다 점수(하루 1번). <b>완주</b>: 경품 추첨 대상이 되려면 꼭 참여해야 하는 행사. 점수를 바꾸면 이미 한 출석도 새 점수로 다시 계산돼요. 지운 프로그램의 기록은 지워지지 않고 남아요.</p></div>' +
        (TRACK || DEMO ? '' : '<div class="card no-y" id="lockCard"></div>') +
        '<div class="card no-y" id="rosterCard"><h2>신자 명단 올리기 <small>지금 ' + fmt(b.roster.length) + '명</small></h2>' +
        '<div class="note">엑셀(.xlsx)이나 CSV 파일을 올리면 <b>새 신자는 더해지고, 같은 번호는 엑셀 내용으로 고쳐져요.</b> 엑셀에 없는 기존 신자는 지워지지 않고 그대로 남아요. 명단을 올리려면 보안 번호가 한 번 더 필요해요. 첫 줄에 <b>개인번호 · 이름 · 구역</b> 제목이 있으면 자동으로 찾아요.</div>' +
        (st.fdOn ? '<div class="note ok">✓ 신자 QR의 <b>이름·생년월일로 찾기</b>가 켜져 있어요.</div>'
          : '<div class="note warn fdwarn"><b>명찰 없이 이름·생년월일로 찾기: 아직 꺼져 있어요</b><br>교적 원본 엑셀(생년월일 칸이 있는 \'봉헌금 양식바코드 출력 목록.xls\')을 아래에 올리면 바로 켜져요. 그 전에는 신자 QR에서 명찰 바코드로만 확인해요.</div>') +
        '<input type="file" id="file" accept=".xlsx,.xls,.csv" class="inp"><div id="preview"></div></div>' +

        (TRACK || DEMO ? '' : '<div class="card no-y" id="phoneCard"><h2>신자 연락처 <small>교적 고치기용</small></h2><div class="note">QR 출석 처음 본인 확인 때 <b>동의하고 남긴 휴대폰 번호</b>예요. 관리자 + 보안 번호로만 볼 수 있어요. 교적에 옮긴 뒤에는 <b>모두 지우기</b>를 눌러 주세요(신자분들께 그렇게 안내돼 있어요).</div>' +
          '<button class="btn dark" id="phDl">연락처 엑셀 내려받기</button> <button class="btn ghost" id="phWipe">모두 지우기</button><div id="phRes"></div></div>') +
        '<div class="card no-y"><h2>행사 코드 · 관리자 비밀번호 바꾸기</h2><div class="note">바꿀 것만 넣으세요. 빈 칸은 지금 값 그대로예요(지금 값은 보안상 볼 수 없어요). 코드를 바꾸면 봉사자 기기도 새 코드를 넣어야 해요.</div>' +
        '<div class="row"><div><label class="l">새 행사 코드 (숫자 6자리)</label><input class="inp" id="nc" inputmode="numeric" maxlength="6" autocomplete="off"></div><div><label class="l">새 관리자 비밀번호 (숫자 4~8자리)</label><input class="inp" id="np" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password"></div></div>' +
        '<button class="btn dark" id="saveK">바꾸기</button><div id="kres"></div></div>' +
        (TRACK || DEMO ? '' : '<div class="card" id="secCard"><h2>보안 번호 <small>' + (st.secSet ? '정해져 있음' : '아직 없음') + '</small></h2><div class="note">관리자들끼리만 아는 번호예요(숫자 6~8자리). <b>신자 명단 보기·고치기·올리기</b> 때 한 번 더 넣고, 관리자 비밀번호나 코드를 잊었을 때 <b>새로 정하기</b>에 써요. 암호화해서 저장해 아무도 볼 수 없어요. 10분 안에 5번 틀리면 10분 동안 막혀요.' + (st.secSet ? '' : ' <b>먼저 정해 두셔야 명단을 올리거나 고칠 수 있어요.</b>') + '</div>' +
        '<div class="row">' + (st.secSet ? '<div><label class="l">지금 보안 번호</label><input class="inp" id="sc0" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></div>' : '') + '<div><label class="l">새 보안 번호 (숫자 6~8자리)</label><input class="inp" id="sc1" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password"></div><div><label class="l">새 보안 번호 한 번 더</label><input class="inp" id="sc2" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password"></div></div>' +
        '<button class="btn dark" id="saveSec">' + (st.secSet ? '보안 번호 바꾸기' : '보안 번호 정하기') + '</button><div id="secres"></div></div>') +
        '<div class="card"><h2>인쇄</h2>' + (st.qrOn ? '<a class="btn dark" href="#/print/qr">프로그램 QR 인쇄</a><p class="muted" style="margin:6px 2px 4px">참여자가 직접 찍는 프로그램 QR이에요. 행사장에 붙여 둬요.</p>' : '') +
        '<a class="btn dark" href="#/print/tags">이름표 바코드 인쇄</a><p class="muted" style="margin:6px 2px 0">이름표(바코드)가 없는 분만 뽑아 쓰세요. 이미 있는 이름표는 그대로 찍혀요.</p></div>' +
        '<p class="muted" style="text-align:center"><a href="#" id="lo" style="color:inherit">관리자 로그아웃</a>' + (DEMO ? ' · <a href="#" id="rs" style="color:inherit">체험 데이터 처음으로</a>' : '') + '</p></div></div>';

      function drawList() {
        document.getElementById('plist').innerHTML = progs.map(function (p, i) {
          return '<div class="prog2"><div class="prog"><input class="nm" data-i="' + i + '" value="' + esc(p.name) + '" placeholder="프로그램 이름"><div class="step"><button data-m="' + i + '">−</button><b>' + p.points + '</b><button data-p="' + i + '">＋</button></div><button class="x" data-x="' + i + '">삭제</button></div>' +
            '<div class="popt"><input type="date" data-d="' + i + '" value="' + esc(p.date || '') + '" title="날짜(없으면 비움)">' +
            '<label><input type="checkbox" data-r="' + i + '"' + (p.repeat ? ' checked' : '') + '>매번</label>' +
            '<label><input type="checkbox" data-q="' + i + '"' + (p.required && !p.repeat ? ' checked' : '') + (p.repeat ? ' disabled' : '') + '>완주</label>' +
            '<input class="nt" data-n="' + i + '" value="' + esc(p.note || '') + '" placeholder="메모"></div>' +
            '<div class="popt"><label><input type="checkbox" data-c="' + i + '"' + (p.coupon ? ' checked' : '') + '>출석하면 쿠폰 띄우기</label>' +
            (p.coupon ? '<input class="nt" data-ct="' + i + '" value="' + esc(p.couponText || '') + '" placeholder="쿠폰 문구 (예: 즉석쿠폰)">' : '') + '</div></div>';
        }).join('') || '<p class="muted">프로그램이 없어요.</p>';
        Array.prototype.forEach.call(document.querySelectorAll('#plist input.nm'), function (el) { el.oninput = function () { progs[Number(el.getAttribute('data-i'))].name = el.value; }; });
        Array.prototype.forEach.call(document.querySelectorAll('#plist [data-m]'), function (el) { el.onclick = function () { var p = progs[Number(el.getAttribute('data-m'))]; p.points = Math.max(0, p.points - 1); drawList(); }; });
        Array.prototype.forEach.call(document.querySelectorAll('#plist [data-p]'), function (el) { el.onclick = function () { progs[Number(el.getAttribute('data-p'))].points++; drawList(); }; });
        function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll('#plist ' + sel), fn); }
        each('[data-d]', function (el) { el.onchange = function () { progs[Number(el.getAttribute('data-d'))].date = el.value; }; });
        each('[data-n]', function (el) { el.oninput = function () { progs[Number(el.getAttribute('data-n'))].note = el.value; }; });
        each('[data-r]', function (el) { el.onchange = function () { var p = progs[Number(el.getAttribute('data-r'))]; p.repeat = el.checked; if (p.repeat) p.required = false; drawList(); }; });
        each('[data-c]', function (el) { el.onchange = function () { progs[Number(el.getAttribute('data-c'))].coupon = el.checked; drawList(); }; });
        each('[data-ct]', function (el) { el.oninput = function () { progs[Number(el.getAttribute('data-ct'))].couponText = el.value; }; });
        each('[data-q]', function (el) { el.onchange = function () { progs[Number(el.getAttribute('data-q'))].required = el.checked; }; });
        Array.prototype.forEach.call(document.querySelectorAll('#plist [data-x]'), function (el) {
          el.onclick = function () { var i = Number(el.getAttribute('data-x')); if (confirm('"' + progs[i].name + '" 프로그램을 지울까요?')) { progs.splice(i, 1); drawList(); } };
        });
      }
      drawList();
      document.getElementById('preset50').onclick = function () {
        if (progs.length && !confirm('지금 목록을 본당 50주년 목록 ' + PD.PRESET_50.length + '개로 바꿀까요? (저장을 눌러야 반영돼요)')) return;
        var keep = progs.slice();
        progs = PD.PRESET_50.map(function (x, i) {
          var o = keep[i] || {};
          return { id: o.id || '', name: x.name, points: x.points, date: x.date || '', repeat: !!x.repeat, required: !!x.date && !x.repeat, note: x.note || '', coupon: !!x.coupon, couponText: x.couponText || '' };
        });
        drawList(); toast('', '50주년 목록을 넣었어요', '확인하고 "프로그램 저장"을 눌러 주세요', 3000);
      };
      document.getElementById('addP').onclick = function () { progs.push({ id: '', name: '', points: 1, date: '', repeat: false, required: false, note: '', coupon: false, couponText: '' }); drawList(); var ins = document.querySelectorAll('#plist input.nm'); ins[ins.length - 1].focus(); };
      document.getElementById('saveP').onclick = function () {
        var btn = this; btn.disabled = true;
        api('savePrograms', codeReq({ programs: progs.filter(function (p) { return p.name.trim(); }) })).then(function () {
          state.boot = null; toast('', '프로그램 저장됨', '바꾸기 전 목록은 휴지통에 남아요'); viewAdmin();
        }).catch(function (e) { btn.disabled = false; toast('bad', '저장 안 됨', e.message); });
      };
      var dStats = null;
      function drawCount() {
        var da = document.getElementById('da').checked, dp = document.getElementById('dp').checked, mn = Math.max(0, Math.round(Number(document.getElementById('dmin').value) || 0));
        if (!dStats) return;
        var req = dStats.programs.filter(function (p) { return p.active && p.required; }).map(function (p) { return p.id; });
        var rows = dStats.people.map(function (p) { var d = {}; (p.done || []).forEach(function (x) { d[x] = 1; }); return { full: req.length > 0 && req.every(function (x) { return d[x]; }), pts: mn > 0 && p.points >= mn }; });
        var nf = rows.filter(function (r) { return r.full; }).length, np = rows.filter(function (r) { return r.pts; }).length;
        var nb = rows.filter(function (r) { return (!da || r.full) && (!dp || r.pts); }).length;
        document.getElementById('dac').textContent = fmt(nf) + '명';
        document.getElementById('dpc').textContent = mn > 0 ? fmt(np) + '명' : '점수 입력';
        var rule = (da ? req.length + '개 행사 모두 참여' : '') + (da && dp ? ' + ' : '') + (dp ? (mn > 0 ? mn + '점 이상' : '점수 미정') : '');
        document.getElementById('dres').innerHTML = (da || dp) ? '추첨 대상 <b>' + fmt(dp && !mn ? 0 : nb) + '명</b> <span>(' + esc(rule) + ')</span>' : '<span>하나 이상 체크해 주세요</span>';
      }
      ['da', 'dp'].forEach(function (id) { document.getElementById(id).onchange = drawCount; });
      document.getElementById('dmin').oninput = function () { if (this.value && !document.getElementById('dp').checked) document.getElementById('dp').checked = true; drawCount(); };
      api('stats', codeReq()).then(function (s) { dStats = s; drawCount(); }).catch(function () { document.getElementById('dres').textContent = ''; });
      if (document.getElementById('lockCard')) lockCard(b, st);
      foldAdmin(st);
      document.getElementById('saveS').onclick = function () {
        var btn = this; btn.disabled = true;
        api('saveSettings', codeReq({ settings: { eventName: v('ev'), parishName: v('pa'), start: v('sd'), end: v('ed'), prizeLabels: v('pl'), qrOn: document.getElementById('qron').checked, drawAll: document.getElementById('da').checked, drawPts: document.getElementById('dp').checked, drawMin: v('dmin') } })).then(function () {
          btn.disabled = false; state.boot = null; toast('', '행사 정보 저장됨', '');
        }).catch(function (e) { btn.disabled = false; toast('bad', '저장 안 됨', e.message); });
      };
      enterGo(['nc', 'np'], 'saveK', true);
      var ss = document.getElementById('saveSec');
      if (ss) {
        enterGo(st.secSet ? ['sc0', 'sc1', 'sc2'] : ['sc1', 'sc2'], 'saveSec', true);
        ss.onclick = function () {
          var btn = this, n1 = v('sc1'), n2 = v('sc2');
          if (n1 !== n2) return resultBox('secres', false, '실패: 두 번 넣은 새 보안 번호가 달라요', '같은 번호를 두 번 넣어 주세요.');
          btn.disabled = true; resultBox('secres', null, '저장하는 중…', '');
          api('setSec', codeReq({ newSec: n1, sec: st.secSet ? v('sc0') : '' })).then(function () {
            btn.disabled = false; LS.set('secAt', Date.now()); state.boot = null;
            ['sc0', 'sc1', 'sc2'].forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
            resultBox('secres', true, '성공: 보안 번호를 ' + (st.secSet ? '바꿨어요' : '정했어요'), '다른 관리자들에게도 알려 주세요.', { sec: n1 });
            st.secSet = true; if (document.getElementById('lockCard')) lockCard(b, st);
          }).catch(function (e) { btn.disabled = false; resultBox('secres', false, '실패: 저장 안 됐어요', e.message); });
        };
      }
      if (document.getElementById('phDl')) {
        var PHWHY = '신자 연락처를 보려면 관리자들끼리 정한 보안 번호가 한 번 더 필요해요.';
        document.getElementById('phDl').onclick = function () {
          var btn = this; btn.disabled = true;
          withSec(function () { return api('phoneList', codeReq()); }, PHWHY).then(function (r) {
            return Promise.all([ensureBoot(), loadScript('vendor/exceljs.min.js')]).then(function (xs) {
              var byId = {}; xs[0].roster.forEach(function (p) { byId[p.id] = p; });
              var wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet('연락처');
              ws.columns = [{ header: '개인번호', width: 18 }, { header: '이름', width: 14 }, { header: '구역', width: 10 }, { header: '반', width: 8 }, { header: '휴대폰', width: 16 }, { header: '남긴 날', width: 13 }];
              ws.getRow(1).font = { bold: true };
              r.phones.sort(function (a, b) { return a.at < b.at ? 1 : -1; }).forEach(function (x) {
                var p = byId[x.id] || {}, t = x.phone;
                ws.addRow([x.id, p.name || '', p.zone || '', p.ban || '', t.length === 11 ? t.slice(0, 3) + '-' + t.slice(3, 7) + '-' + t.slice(7) : t.slice(0, 3) + '-' + t.slice(3, 6) + '-' + t.slice(6), x.at]);
              });
              ws.getColumn(1).numFmt = '@';
              return wb.xlsx.writeBuffer().then(function (buf) {
                var a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
                a.download = '50주년_신자연락처_' + (xs[0].today || '') + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 1500);
                resultBox('phRes', true, r.phones.length + '명', '엑셀을 내려받았어요.');
              });
            });
          }).catch(function (e) { resultBox('phRes', false, '실패', e.message); }).then(function () { btn.disabled = false; });
        };
        document.getElementById('phWipe').onclick = function () {
          if (!confirm('남긴 연락처를 모두 지울까요? 교적에 옮긴 뒤에 눌러 주세요. 지우면 되돌릴 수 없어요.')) return;
          withSec(function () { return api('phoneWipe', codeReq()); }, PHWHY).then(function (r) { resultBox('phRes', true, r.removed + '명 지움', '남긴 연락처를 모두 지웠어요.'); }).catch(function (e) { resultBox('phRes', false, '실패', e.message); });
        };
      }
      document.getElementById('saveK').onclick = function () {
        var btn = this, nc = v('nc'), np = v('np');
        var what = [nc ? '행사 코드를 ' + nc + '(으)로' : '', np ? '관리자 비밀번호를 새 값으로' : ''].filter(Boolean).join(', ');
        if (!what) return resultBox('kres', false, '바꿀 값을 넣어 주세요', '새 행사 코드나 새 관리자 비밀번호 중 하나는 넣어야 해요.');
        if (!confirm(what + ' 바꿀까요?')) return;
        btn.disabled = true; resultBox('kres', null, '저장하는 중…', '');
        api('changeSecrets', codeReq({ newCode: nc, newPin: np })).then(function (r) {
          if (nc && !(r && r.youthDevice)) LS.set('code', nc);
          if (np) LS.set('pin', np);
          btn.disabled = false; state.boot = null;
          document.getElementById('nc').value = ''; document.getElementById('np').value = '';
          resultBox('kres', true, '성공: 바뀌었어요', (nc ? '새 행사 코드 ' + nc + ' · ' : '') + (np ? '새 관리자 비밀번호로 저장했어요 · ' : '') + '다음부터 새 값으로 들어오세요', { code: nc, pin: np });
        }).catch(function (e) { btn.disabled = false; resultBox('kres', false, '실패: 안 바뀌었어요', e.message + ' (예전 값이 그대로예요)'); });
      };
      function v(id) { return document.getElementById(id).value.trim(); }
      document.getElementById('lo').onclick = function (e) { e.preventDefault(); LS.del('pin'); go('#/'); };
      var rs = document.getElementById('rs');
      if (rs) rs.onclick = function (e) { e.preventDefault(); if (confirm('체험 데이터를 처음 상태로 돌릴까요?')) { DemoDB.reset(); state.boot = null; viewAdmin(); } };
      document.getElementById('file').onchange = function (e) {
        var f = e.target.files[0]; if (!f) return;
        var pv = document.getElementById('preview');
        pv.innerHTML = '<p class="muted">읽는 중…</p>';
        loadScript('vendor/xlsx.full.min.js').then(function () {
          return f.arrayBuffer();
        }).then(function (buf) {
          var wb = window.XLSX.read(buf, { type: 'array' });
          var ws = wb.Sheets[wb.SheetNames[0]];
          var rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
          var parsed = parseRoster(rows, window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' }));
          if (!parsed.rows.length) { pv.innerHTML = '<div class="note warn">개인번호·이름 칸을 찾지 못했어요. 첫 줄 제목을 "개인번호, 이름, 구역"으로 해 주세요.</div>'; return; }
          var uq = {}; parsed.rows.forEach(function (r) { uq[r.id] = 1; });
          pv.innerHTML = '<div class="note">' + Object.keys(uq).length + '명을 찾았어요 (칸: ' + esc(parsed.cols) + ').' + ' 미리보기:</div>' +
            parsed.rows.slice(0, 5).map(function (r) { return '<div class="it"><b>' + esc(r.name) + (r.bap ? ' ' + esc(r.bap) : '') + '</b><span class="muted">' + esc(r.zone) + (r.ban ? ' ' + esc(r.ban) : '') + (r.groups ? ' · 단체 ' + esc(r.groups) : '') + ' · ' + esc(r.id) + '</span></div>'; }).join('') +
            (parsed.has.groups ? '<div class="note">단체 칸이 있어요. 지금 들어 있는 단체는 그대로 두고 이 파일의 단체를 <b>더하기만</b> 해요(단체에서 빼기는 자료 고치기에서). 한 분이 여러 단체면 쉼표로 나누거나 줄을 나눠 적어도 돼요.' + (parsed.has.zone ? '' : ' 구역 칸이 없으니 지금 구역은 그대로 둬요.') + '</div>' : '') +
            (parsed.has.birth ? '<div class="note">생년월일 칸이 있어요. 생년월일은 앱에 저장하지 않고, 신자가 <b>이름·생년월일로 본인을 찾는 열쇠</b>만 만들어요. 올리는 데 1~2분 걸릴 수 있어요.</div>' : '') +
            '<button class="btn" id="up">이 명단 올리기 (더하고 고치기만)</button>';
          document.getElementById('up').onclick = function () {
            var btn = this; btn.disabled = true; btn.textContent = '올리는 중… 창을 닫지 마세요';
            withSec(function () { return api('saveRoster', codeReq({ rows: parsed.rows, has: parsed.has })); }, '신자 명단을 올리려면 관리자들끼리 정한 보안 번호가 한 번 더 필요해요.').then(function (r) {
              state.boot = null;
              toast('', '성공: 명단 저장됨 (전체 ' + fmt(r.total) + '명)', '새로 ' + r.added + '명 · 고침 ' + r.changed + '명 · 엑셀에 없어 그대로 둔 기존 신자 ' + r.kept + '명' + (r.duplicates.length ? ' · 중복 번호 ' + r.duplicates.length + '개는 뺐어요' : '') + (r.fdOn ? ' · 이름·생년월일로 찾기 켜짐' : ''), 8000);
              viewAdmin();
            }).catch(function (e2) { btn.disabled = false; btn.textContent = '이 명단 올리기 (더하고 고치기만)'; toast('bad', '실패: 명단 저장 안 됨', e2.message, 6000); });
          };
        }).catch(function (e2) { pv.innerHTML = '<div class="note warn">파일을 읽지 못했어요: ' + esc(e2.message) + '</div>'; });
      };
    }
  }
  // 생년월일 칸 → '19850314'(엑셀 날짜·글자 모두). 저장하지 않고 찾기 열쇠를 만들 때만 씀
  function birthOf(v) {
    if (v == null || v === '') return '';
    var d = null;
    if (v instanceof Date) d = v;
    else if (typeof v === 'number' && v > 300 && v < 80000) d = new Date(Math.round((v - 25569) * 864e5));
    if (d) return d.getUTCFullYear() + ('0' + (d.getUTCMonth() + 1)).slice(-2) + ('0' + d.getUTCDate()).slice(-2);
    var s2 = String(v).trim(), m = s2.match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (m) return m[1] + ('0' + m[2]).slice(-2) + ('0' + m[3]).slice(-2);
    s2 = s2.replace(/\D/g, ''); return /^(19|20)\d{6}$/.test(s2) ? s2 : '';
  }
  function parseRoster(rows, raw) {
    // 제목 줄을 찾아 개인번호(바코드)·이름·구역 칸을 고름. 구역 칸이 없고 교적번호(0101-01-001)가 있으면
    // 교적번호 앞 네 자리(지역 2자리 + 구역 2자리)로 구역을 만듦. 지역이 하나뿐이면 'N구역', 여럿이면 'N지역 N구역'.
    var hi = -1, ci = null;
    function blank() { return { id: -1, name: -1, zone: -1, gj: -1, ban: -1, grp: -1, bap: -1, bd: -1 }; }
    for (var r = 0; r < Math.min(rows.length, 10) && hi < 0; r++) {
      var row = (rows[r] || []).map(function (x) { return String(x == null ? '' : x).replace(/\s+/g, ''); });
      ci = blank();
      row.forEach(function (h, i) {
        if (ci.bap < 0 && /세례명/.test(h)) ci.bap = i;
        else if (ci.bd < 0 && /(생년월일|생일)/.test(h)) ci.bd = i;
        else if (ci.grp < 0 && /단체/.test(h)) ci.grp = i;
        else if (ci.gj < 0 && /교적번호/.test(h)) ci.gj = i;
        else if (ci.id < 0 && /(개인번호|바코드|번호|ID|아이디)/i.test(h)) ci.id = i;
        else if (ci.name < 0 && /^(이름|성명|성함)/.test(h)) ci.name = i;
        else if (ci.zone < 0 && /(구역|지역)/.test(h)) ci.zone = i;
        else if (ci.ban < 0 && /^반$/.test(h)) ci.ban = i;
      });
      if (ci.id < 0 && ci.gj >= 0) { ci.id = ci.gj; ci.gj = -1; }
      if (ci.id >= 0 && ci.name >= 0) hi = r;
    }
    if (hi < 0) { ci = { id: 0, name: 1, zone: 2, gj: -1, ban: -1, grp: -1, bap: -1, bd: -1 }; }
    function cell(rr, k) { return k >= 0 && rr[k] != null ? String(rr[k]).trim() : ''; }
    var out = [], regions = {};
    for (var j = hi + 1; j < rows.length; j++) {
      var rr = rows[j] || [];
      var id = cell(rr, ci.id), nm = cell(rr, ci.name);
      if (!id || !nm) continue;
      if (hi < 0 && !/\d/.test(id)) continue;
      var zone = cell(rr, ci.zone), ban = cell(rr, ci.ban), m = null, g = ci.gj >= 0 ? cell(rr, ci.gj) : '';
      if (!zone && g && (m = g.match(/^(\d{2})(\d{2})/))) {
        regions[m[1]] = 1;
        zone = { r: Number(m[1]), z: Number(m[2]) };
      }
      if (ban && /^\d+$/.test(ban)) ban = Number(ban) + '반';
      if (!ban && g && (m = g.match(/^\d{4}-?(\d{1,3})-/))) ban = Number(m[1]) + '반';   // 교적번호 0101-03-001 → 3반
      out.push({ id: id, name: nm, zone: zone, ban: ban, groups: ci.grp >= 0 ? cell(rr, ci.grp) : '', bap: cell(rr, ci.bap), birth: ci.bd >= 0 ? birthOf(raw && raw[j] && typeof raw[j][ci.bd] === 'number' ? raw[j][ci.bd] : rr[ci.bd]) : '' });
    }
    var many = Object.keys(regions).length > 1;
    out.forEach(function (o) { if (o.zone && typeof o.zone === 'object') o.zone = (many ? o.zone.r + '지역 ' : '') + o.zone.z + '구역'; });
    var hdr = hi >= 0 ? rows[hi] : ['1열', '2열', '3열'];
    var zl = ci.zone >= 0 ? hdr[ci.zone] : ci.gj >= 0 ? '구역(교적번호 앞자리에서)' : '(구역 없음)';
    var bl = ci.ban >= 0 ? hdr[ci.ban] : ci.gj >= 0 ? '반(교적번호 가운데)' : '';
    var has = { zone: ci.zone >= 0 || ci.gj >= 0, ban: ci.ban >= 0 || ci.gj >= 0, groups: ci.grp >= 0, bap: ci.bap >= 0, birth: ci.bd >= 0 };
    return { rows: out, has: has, cols: [hdr[ci.id], hdr[ci.name]].concat(has.zone ? [zl] : []).concat(bl ? [bl] : []).concat(has.groups ? [hdr[ci.grp]] : []).concat(has.bap ? [hdr[ci.bap]] : []).concat(has.birth ? [hdr[ci.bd] + '(찾기 열쇠로만)'] : []).join(' · ') };
  }
  // ---------- 인쇄 ----------
  function qrSvg(text) {
    var q = window.qrcode(0, 'M');
    q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }
  function viewPrintQr() {
    withBoot(function (b) {
      var progs = PD.sortPrograms(b.programs.filter(function (p) { return p.active; }));
      $app.innerHTML = '<div class="print-bar"><a class="btn sm ghost" href="#/">← 처음</a><b>프로그램 QR ' + progs.length + '장</b><span class="muted">A4 한 장에 4개 · 프로그램 장소에 붙여 주세요</span><button class="btn sm" id="pr">인쇄하기</button></div>' +
        '<div class="sheet" style="width:190mm">' + progs.map(function (p) {
          return '<div class="qrcard"><div class="ev">' + esc(b.settings.eventName) + (p.date ? ' · ' + esc(p.date.slice(0, 4) + '년 ' + md(p.date).replace('/', '월 ') + '일') : '') + '</div><div class="pn">' + esc(p.name) + '</div><span class="pp">' + p.points + '점' + (p.repeat ? ' · 참여할 때마다' : '') + '</span>' + (p.note ? ' <span class="pp">' + esc(p.note) + '</span>' : '') +
            '<div class="qr">' + qrSvg(programUrl(p.token)) + '</div><div class="hint">폰 카메라로 찍으면 출석돼요<br>봉사자에게 이름표를 보여 주셔도 돼요</div></div>';
        }).join('') + '</div>';
      document.getElementById('pr').onclick = function () { window.print(); };
    }, '#/print/qr');
  }
  function viewPrintTags() {
    withBoot(function (b) {
      var zones = [];
      b.roster.forEach(function (p) { if (zones.indexOf(p.zone) < 0) zones.push(p.zone); });
      zones.sort(function (a, c) { return a.localeCompare(c, 'ko', { numeric: true }); });
      var zone = LS.get('tagZone', ''), ban = LS.get('tagBan', ''), kind = b.settings.qrOn ? LS.get('tagKind', 'bar') : 'bar';
      function render() {
        var bans = [];
        b.roster.forEach(function (p) { if (p.ban && (!zone || p.zone === zone) && bans.indexOf(p.ban) < 0) bans.push(p.ban); });
        bans.sort(function (a, c) { return a.localeCompare(c, 'ko', { numeric: true }); });
        if (ban && bans.indexOf(ban) < 0) ban = '';
        var list = b.roster.filter(function (p) { return (!zone || p.zone === zone) && (!ban || p.ban === ban); });
        function zb(p) { return esc(p.zone) + (p.ban ? ' ' + esc(p.ban) : ''); }
        $app.innerHTML = '<div class="print-bar"><a class="btn sm ghost" href="#/">← 처음</a><b>이름표 ' + fmt(list.length) + '장</b>' +
          '<select id="z" class="inp" style="width:auto;margin:0;padding:8px"><option value="">전체 구역</option>' + zones.map(function (z) { return '<option' + (z === zone ? ' selected' : '') + '>' + esc(z) + '</option>'; }).join('') + '</select>' +
          (bans.length ? '<select id="bn" class="inp" style="width:auto;margin:0;padding:8px"><option value="">' + (zone ? '전체 반' : '전체 반 (구역 먼저)') + '</option>' + bans.map(function (x) { return '<option' + (x === ban ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '') +
          (!b.settings.qrOn ? '' : '<select id="k" class="inp" style="width:auto;margin:0;padding:8px"><option value="bar"' + (kind === 'bar' ? ' selected' : '') + '>바코드</option><option value="qr"' + (kind === 'qr' ? ' selected' : '') + '>QR</option><option value="both"' + (kind === 'both' ? ' selected' : '') + '>바코드+QR</option></select>') +
          '<span class="muted">A4 한 장에 10개 (명함 크기)</span><button class="btn sm" id="pr">인쇄하기</button></div>' +
          (list.length ? '' : '<div class="body"><div class="note">명단이 없어요. 관리자 화면에서 명단을 먼저 올려 주세요.</div></div>') +
          '<div class="sheet tags" style="width:178mm;gap:3mm 6mm">' + list.map(function (p, i) {
            return '<div class="tagcard"><div class="ev"><span>' + esc(b.settings.eventName) + '</span><span>' + esc(b.settings.parishName) + '</span></div>' +
              (kind === 'bar' ? '<div><div class="nm">' + esc(p.name) + '</div><div class="zn">' + zb(p) + '</div></div><svg id="bc' + i + '"></svg>'
                : '<div class="tagrow"><div><div class="nm">' + esc(p.name) + '</div><div class="zn">' + zb(p) + '</div>' + (kind === 'qr' ? '<div class="zn" style="font-weight:400">' + esc(p.id) + '</div>' : '') + '</div><div class="tagqr">' + qrSvg(p.id) + '</div></div>' +
                  (kind === 'both' ? '<svg id="bc' + i + '"></svg>' : '')) + '</div>';
          }).join('') + '</div>';
        list.forEach(function (p, i) {
          if (kind === 'qr') return;
          try { window.JsBarcode('#bc' + i, p.id, { format: 'CODE128', width: 2, height: 46, margin: 0, fontSize: 15, textMargin: 2 }); } catch (e) {}
        });
        document.getElementById('z').onchange = function (e) { zone = e.target.value; ban = ''; LS.set('tagZone', zone); LS.set('tagBan', ''); render(); };
        if (document.getElementById('bn')) document.getElementById('bn').onchange = function (e) { ban = e.target.value; LS.set('tagBan', ban); render(); };
        if (document.getElementById('k')) document.getElementById('k').onchange = function (e) { kind = e.target.value; LS.set('tagKind', kind); render(); };
        document.getElementById('pr').onclick = function () { window.print(); };
      }
      render();
    }, '#/print/tags');
  }


  // ---------- 큰 화면(TV) ----------
  function maskName(n) {
    n = String(n || '');
    if (n.length <= 1) return n;
    if (n.length === 2) return n[0] + '*';
    return n[0] + '*'.repeat(n.length - 2) + n[n.length - 1];
  }
  function viewTv() {
    withBoot(function (b) {
      var mask = LS.get('tvMask', true), slide = 0, last = null;
      document.body.classList.add('tvmode');
      $app.innerHTML = '<div class="tv"><div class="tvh"><div><small id="tvp"></small><h1>' + esc(b.settings.eventName) + '</h1></div>' +
        '<div class="tvk" id="tvk"></div></div><div class="tvb" id="tvb"></div><div class="tvf"><span id="tvdots"></span>' +
        '<span class="noprint"><a href="#" id="tvm">' + (mask ? '이름 전체 보기' : '이름 가리기') + '</a> · <a href="#" id="tvfs">전체 화면</a> · <a href="#/">나가기</a></span></div></div>';
      document.getElementById('tvm').onclick = function (e) { e.preventDefault(); mask = !mask; LS.set('tvMask', mask); this.textContent = mask ? '이름 전체 보기' : '이름 가리기'; draw(); };
      document.getElementById('tvfs').onclick = function (e) { e.preventDefault(); var d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen || function () {}).call(d); };
      function nm(n) { return esc(mask ? maskName(n) : n); }
      function medal(r) { return 'm' + (r <= 3 ? ' r' + r : ''); }
      var slides = [
        function (s) {
          var l = s.people.slice(0, 10);
          return '<h2>개인 순위 TOP 10</h2><div class="tvcols">' + [l.slice(0, 5), l.slice(5, 10)].map(function (part) {
            return '<div>' + part.map(function (p) { return '<div class="tvr"><div class="' + medal(p.rank) + '">' + p.rank + '</div><div class="nm">' + nm(p.name) + '<small>' + esc(p.zone) + '</small></div><div class="pt">' + fmt(p.points) + '<small>점</small></div></div>'; }).join('') + '</div>';
          }).join('') + '</div>';
        },
        function (s) {
          var l = s.zones.slice(0, 12), max = Math.max.apply(null, l.map(function (z) { return z.points; }).concat([1]));
          function row(z) { return '<div class="tvz"><div class="' + medal(z.rank) + '">' + z.rank + '</div><span>' + esc(z.zone) + '</span><em class="tvzp">참여 ' + zPct(z) + '</em><div class="tr"><div style="width:' + Math.round(z.points / max * 100) + '%"></div></div><b>' + fmt(z.points) + '점</b></div>'; }
          var half = Math.ceil(l.length / 2);
          return '<h2>구역 순위</h2>' + (l.length > 6 ? '<div class="tvcols"><div>' + l.slice(0, half).map(row).join('') + '</div><div>' + l.slice(half).map(row).join('') + '</div></div>' : l.map(row).join(''));
        },
        function (s) {   // 단체 순위(구역 다음). 단체 명단이 없으면 이 장은 건너뜀
          var l = (s.groups || []).slice(0, 12), max = Math.max.apply(null, l.map(function (z) { return z.points; }).concat([1]));
          function row(z) { return '<div class="tvz"><div class="' + medal(z.rank) + '">' + z.rank + '</div><span>' + esc(z.group) + '</span><em class="tvzp">참여 ' + zPct(z) + '</em><div class="tr"><div style="width:' + Math.round(z.points / max * 100) + '%"></div></div><b>' + fmt(z.points) + '점</b></div>'; }
          var half = Math.ceil(l.length / 2);
          return '<h2>단체 순위</h2>' + (l.length > 6 ? '<div class="tvcols"><div>' + l.slice(0, half).map(row).join('') + '</div><div>' + l.slice(half).map(row).join('') + '</div></div>' : l.map(row).join(''));
        },
        function (s) {
          var l = s.programs.filter(function (p) { return p.active; }), max = Math.max.apply(null, l.map(function (p) { return p.count; }).concat([1]));
          return '<h2>프로그램별 참여 인원</h2><div class="tvcols">' + [l.slice(0, Math.ceil(l.length / 2)), l.slice(Math.ceil(l.length / 2))].map(function (part) {
            return '<div>' + part.map(function (p) { return '<div class="tvp"><span>' + esc(pLabel(p)) + '</span><div class="tr"><div style="width:' + Math.round(p.count / max * 100) + '%"></div></div><b>' + p.count + '</b></div>'; }).join('') + '</div>';
          }).join('') + '</div>';
        },
        function (s) {
          return '<h2>경품 추첨 대상 (' + esc(s.totals.drawRule) + ')</h2><div class="tvbig">' + fmt(s.totals.completers) + '<small>명</small></div>' +
            (s.draws.length ? '<div class="tvwin">' + s.draws.map(function (d) { return '<div><small>' + esc(d.label) + '</small><b>' + nm(d.name) + '</b><span>' + esc(d.zone) + '</span></div>'; }).join('') + '</div>'
              : '<p class="tvsub">' + esc(s.totals.drawRule) + '이면 경품 추첨 대상이 돼요!</p>');
        }
      ];
      function draw() {
        if (!last) return;
        var s = last, t = s.totals;
        document.getElementById('tvp').textContent = (s.settings.parishName ? s.settings.parishName + ' · ' : '') + s.settings.start + ' ~ ' + s.settings.end;
        document.getElementById('tvk').innerHTML = '<div><small>참여 신자</small><b>' + fmt(t.participants) + '</b></div><div><small>누적 출석</small><b>' + fmt(t.totalChecks) + '</b></div><div><small>오늘 출석</small><b>' + fmt(t.todayChecks) + '</b></div><div><small>추첨 대상</small><b>' + fmt(t.completers) + '</b></div>';
        var el = document.getElementById('tvb');
        el.classList.remove('in'); void el.offsetWidth;
        el.innerHTML = slides[slide](s);
        el.classList.add('in');
        document.getElementById('tvdots').innerHTML = slides.map(function (_, i) { if (i === 2 && !(s.groups || []).length) return ''; return '<i class="' + (i === slide ? 'on' : '') + '"></i>'; }).join('');
      }
      function load() { api('stats', codeReq()).then(function (s) { last = s; draw(); }).catch(function () {}); }
      load();
      state.timers.push(setInterval(load, 15000));
      state.timers.push(setInterval(function () {
        slide = (slide + 1) % slides.length;
        if (slide === 2 && last && !(last.groups || []).length) slide = 3;   // 단체가 아직 없으면 단체 장은 건너뜀
        draw();
      }, 10000));
    }, '#/tv');
  }

  // ---------- 처음 설정 (Firebase, 한 번만) ----------
  function viewSetup() {
    if (!FIRE) { $app.innerHTML = '<div class="wrap"><div class="top"><h1>처음 설정</h1><a class="back" href="#/">처음</a></div><div class="body"><div class="note">체험 모드에서는 처음 설정이 필요 없어요.</div></div></div>'; return; }
    $app.innerHTML = '<div class="wrap"><div class="top"><small>관리자 · 한 번만</small><h1>처음 설정</h1><a class="back" href="#/">처음</a></div><div class="body">' +
      '<div class="note">행사 코드(봉사자에게 알려 줄 숫자 6자리)와 관리자 비밀번호(대표님만 아는 숫자 4~8자리)를 정해 주세요. 한 번 정하면 이 화면은 다시 쓸 수 없어요.</div>' +
      '<div class="card"><label class="l">행사 코드 (숫자 6자리)</label><input class="inp" id="c1" inputmode="numeric" autocomplete="off">' +
      '<label class="l">관리자 비밀번호 (숫자 4~8자리)</label><input class="inp" id="c2" type="password" inputmode="numeric" autocomplete="off">' +
      '<button class="btn" id="ok">설정하기</button><p class="muted" id="msg"></p></div></div></div>';
    enterGo(['c1', 'c2'], 'ok');
    document.getElementById('ok').onclick = function () {
      var c = document.getElementById('c1').value.trim(), p = document.getElementById('c2').value.trim(), btn = this;
      btn.disabled = true; document.getElementById('msg').textContent = '설정하는 중…';
      FBAPI.setup(c, p).then(function () {
        LS.set('code', c); LS.set('pin', p); state.boot = null; go('#/admin');
      }).catch(function (e) { btn.disabled = false; document.getElementById('msg').textContent = e.message; });
    };
  }

  // ---------- 라우터 ----------

  // ---------- 관리자 › 자료 고치기 (신자·출석·행사·추첨·휴지통) ----------
  function modal(html, onClose) {
    var m = document.createElement('div'); m.className = 'mdl';
    m.innerHTML = '<div class="mbox"><button class="mx" aria-label="닫기">✕</button>' + html + '</div>';
    document.body.appendChild(m);
    function close() { m.remove(); if (onClose) onClose(); }
    m.querySelector('.mx').onclick = close;
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    return { el: m, close: function () { m.remove(); } };
  }
  // ---------- 보안 번호로 새로 정하기(비밀번호·코드를 잊었을 때) ----------
  function viewReset() {
    $app.innerHTML = '<div class="wrap"><div class="top"><small>관리자</small><h1>비밀번호 · 코드 새로 정하기</h1><a class="back" href="#/" data-main>처음</a></div><div class="body">' +
      '<div class="note"><b>명단·행사·출석 기록은 지워지지 않아요.</b> 관리자들끼리 정한 보안 번호를 넣고, 새로 정할 것만 넣으세요. 빈 칸은 지금 값 그대로예요.</div>' +
      '<div class="card"><label class="l">보안 번호</label><input class="inp" id="rs0" type="password" inputmode="numeric" maxlength="8" autocomplete="off">' +
      '<label class="l">새 관리자 비밀번호 (숫자 4~8자리)</label><input class="inp" id="rs1" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password">' +
      '<label class="l">새 행사 코드 (숫자 6자리)</label><input class="inp" id="rs2" inputmode="numeric" maxlength="6" autocomplete="off">' +
      '<label class="l">새 청년용 코드 (숫자 6자리)</label><input class="inp" id="rs3" inputmode="numeric" maxlength="6" autocomplete="off">' +
      '<button class="btn dark" id="rsGo">새로 정하기</button><div id="rsres"></div>' +
      '<p class="muted">10분 안에 5번 틀리면 10분 동안 막혀요. 보안 번호도 잊었으면 처음 설치한 분(Firebase 관리 화면)이 풀어야 해요.</p></div></div></div>';
    enterGo(['rs0', 'rs1', 'rs2', 'rs3'], 'rsGo');
    document.getElementById('rsGo').onclick = function () {
      var btn = this, g = function (id) { return document.getElementById(id).value.trim(); };
      var np = g('rs1'), nc = g('rs2'), ny = g('rs3');
      btn.disabled = true; resultBox('rsres', null, '확인하는 중…', '');
      api('resetBySec', { sec: g('rs0'), newPin: np, newCode: nc, newYcode: ny }).then(function () {
        if (np) LS.set('pin', np);
        if (nc) LS.set('code', nc); else if (ny) LS.set('code', ny);
        LS.set('secAt', Date.now()); state.boot = null; btn.disabled = false;
        ['rs0', 'rs1', 'rs2', 'rs3'].forEach(function (id) { document.getElementById(id).value = ''; });
        resultBox('rsres', true, '성공: 새로 정했어요', [np ? '관리자 비밀번호' : '', nc ? '행사 코드 ' + nc : '', ny ? '청년용 코드 ' + ny : ''].filter(Boolean).join(' · ') + '를 바꿨어요. 명단·출석 기록은 그대로예요.', { pin: np, code: nc, ycode: ny });
        var el = document.getElementById('rsres'); el.insertAdjacentHTML('beforeend', '<a class="btn ghost" href="#/admin" data-main>관리자 화면으로</a>');
      }).catch(function (e) { btn.disabled = false; resultBox('rsres', false, '실패: 안 바뀌었어요', e.message); });
    };
  }
  function closeModals() { Array.prototype.forEach.call(document.querySelectorAll('.mdl'), function (m) { m.remove(); }); }
  function viewFix(params) {
    if (!LS.get('code', '')) return needCodeScreen('#/fix');
    var tab = LS.get('fixTab', 'att'), data = null, b = null, sel = {}, f = { q: '', pid: '', date: '', pq: '', tk: '' }, shown = 100;
    function pinScreen(msg) {
      $app.innerHTML = '<div class="wrap"><div class="top"><small>관리자</small><h1>관리자 비밀번호</h1><a class="back" href="#/">처음</a></div><div class="body"><div class="card"><p class="muted">자료를 고치거나 지우려면 관리자 비밀번호가 필요해요.</p>' + (msg ? '<div class="note warn">' + esc(msg) + '</div>' : '') +
        '<input class="inp" id="pin" type="password" inputmode="numeric" autocomplete="off" placeholder="관리자 비밀번호"><button class="btn" id="ok">확인</button></div>' + resetLink('관리자 비밀번호를 잊으셨나요?') + '</div></div>';
      document.getElementById('ok').onclick = function () { LS.set('pin', document.getElementById('pin').value.trim()); state.boot = null; viewFix(params); };
      enterGo(['pin'], 'ok');
    }
    function load(after) {
      return Promise.all([ensureBoot(true), api('records', codeReq())]).then(function (xs) {
        b = xs[0]; data = xs[1];
        var gn = {}; b.roster.forEach(function (p) { (p.groups || []).forEach(function (g) { gn[g] = 1; }); }); data.groupNames = Object.keys(gn).sort();
        if (!b.isAdmin) return pinScreen(LS.get('pin', '') ? '관리자 비밀번호가 맞지 않아요. \'보기\'를 눌러 친 숫자를 확인해 보세요.' : '');
        render(); if (after) after();
      }).catch(function (e) { if (/비밀번호/.test(e.message)) pinScreen(e.message); else toast('bad', '불러오지 못했어요', e.message, 4000); });
    }
    function P() { var o = {}; b.programs.forEach(function (p) { o[p.id] = p; }); return o; }
    function R() { var o = {}; b.roster.forEach(function (p) { o[p.id] = p; }); return o; }
    function zb(p) { return p ? esc(p.zone) + (p.ban ? ' ' + esc(p.ban) : '') : '<span class="muted">명단에 없음</span>'; }
    function short(ts) { return ts ? ts.slice(5, 16).replace(' ', ' ') : ''; }
    function progOpts(cur) { return PD.sortPrograms(b.programs.filter(function (p) { return p.active || p.id === cur; })).map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === cur ? ' selected' : '') + '>' + esc(pLabel(p)) + ' · ' + p.points + '점</option>'; }).join(''); }
    function run(action, req, okMsg, after) {
      return withSec(function () { return api(action, codeReq(req)); }).then(function (r) {
        toast('', okMsg, '휴지통에서 30일 동안 되돌릴 수 있어요', 3000);
        sel = {}; state.boot = null; return load(after).then(function () { return r; });
      }).catch(function (e) { toast('bad', '안 됐어요', e.message, 4000); throw e; });
    }
    function render() {
      var pr = P(), ro = R();
      var tabs = [['person', '신자 명단 ' + fmt(b.roster.length)], ['att', '출석 기록 ' + fmt(data.attendance.length)], ['prog', '행사 ' + b.programs.filter(function (p) { return p.active; }).length], ['draw', '추첨 ' + data.draws.length], ['trash', '휴지통 ' + data.trash.length]];
      var html = '<div class="wrap xl fix"><div class="top"><small>관리자</small><h1>자료 고치기</h1><a class="back" href="#/admin">관리자</a></div><div class="body">' + demoNote() +
        '<div class="ftabs">' + tabs.map(function (t) { return '<button class="chip' + (tab === t[0] ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div class="card" id="fbody"></div>' +
        '<p class="muted">지우거나 고친 것은 휴지통에 30일 동안 남아요. 복원하면 점수·순위·구역 점수도 원래대로 돌아와요.</p></div></div>';
      $app.innerHTML = html;
      Array.prototype.forEach.call(document.querySelectorAll('.ftabs [data-t]'), function (el) { el.onclick = function () { tab = el.getAttribute('data-t'); LS.set('fixTab', tab); sel = {}; shown = 100; render(); }; });
      var body = document.getElementById('fbody');
      if (tab === 'att') attTab(body, pr, ro);
      else if (tab === 'person') personTab(body, ro);
      else if (tab === 'prog') progTab(body);
      else if (tab === 'draw') drawTab(body);
      else trashTab(body);
    }
    function attTab(body, pr, ro) {
      var dates = {}; data.attendance.forEach(function (a) { dates[a.date] = 1; });
      body.innerHTML = '<div class="frow"><input class="inp" id="fq" placeholder="이름·번호 찾기" value="' + esc(f.q) + '"><select class="inp" id="fp"><option value="">모든 행사</option>' + progOpts(f.pid) + '</select>' +
        '<select class="inp" id="fd"><option value="">모든 날짜</option>' + Object.keys(dates).sort().reverse().map(function (d) { return '<option' + (d === f.date ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></div><div id="alist"></div>' +
        '<div class="fbtns"><button class="btn dark" id="delSel" disabled>고른 기록 지우기</button><button class="btn ghost" id="addA">＋ 출석 추가</button><button class="btn ghost red" id="wipe">출석 모두 지우기</button></div>';
      document.getElementById('fq').oninput = function () { f.q = this.value.trim(); shown = 100; list(); };
      document.getElementById('fp').onchange = function () { f.pid = this.value; shown = 100; list(); };
      document.getElementById('fd').onchange = function () { f.date = this.value; shown = 100; list(); };
      function rows() {
        var q = f.q.replace(/\s+/g, '');
        return data.attendance.filter(function (a) {
          if (f.pid && a.pid !== f.pid) return false;
          if (f.date && a.date !== f.date) return false;
          if (q) { var p = ro[a.id]; if (((p ? p.name : '') + a.id).replace(/\s+/g, '').indexOf(q) < 0) return false; }
          return true;
        });
      }
      function list() {
        var l = rows(), vis = l.slice(0, shown);
        var n = Object.keys(sel).length;
        document.getElementById('alist').innerHTML = !l.length ? '<p class="muted" style="padding:14px 0">출석 기록이 없어요.</p>' :
          '<div class="tw"><table class="ft"><tr><th><input type="checkbox" id="all"' + (n && n >= l.length ? ' checked' : '') + ' aria-label="모두 고르기"></th><th>시각</th><th class="l">이름</th><th>구역</th><th class="l">행사</th><th>점수</th><th>방식</th><th></th></tr>' +
          vis.map(function (a, i) { var p = ro[a.id], g = pr[a.pid]; return '<tr><td><input type="checkbox" data-k="' + esc(a.key) + '"' + (sel[a.key] ? ' checked' : '') + '></td><td>' + esc(short(a.ts)) + '</td><td class="l"><a href="#" data-pe="' + esc(a.id) + '"><b>' + esc(p ? p.name : a.id) + '</b></a></td><td>' + zb(p) + '</td><td class="l">' + esc(g ? pLabel(g) : a.pid) + '</td><td>' + (g ? g.points : '') + '</td><td><span class="tag">' + esc(a.method || '') + '</span></td><td><button class="btn sm ghost red" data-del="' + i + '">삭제</button></td></tr>'; }).join('') + '</table></div>' +
          '<p class="muted">' + fmt(l.length) + '건' + (l.length > vis.length ? ' 중 ' + fmt(vis.length) + '건 · <a href="#" id="more">더 보기</a>' : '') + '</p>';
        var ds = document.getElementById('delSel'); ds.disabled = !n; ds.textContent = n ? '고른 ' + n + '건 지우기' : '고른 기록 지우기';
        var all = document.getElementById('all');
        if (all) all.onchange = function () { sel = {}; if (all.checked) l.forEach(function (a) { sel[a.key] = 1; }); list(); };
        Array.prototype.forEach.call(document.querySelectorAll('#alist [data-k]'), function (c) { c.onchange = function () { var k = c.getAttribute('data-k'); if (c.checked) sel[k] = 1; else delete sel[k]; list(); }; });
        Array.prototype.forEach.call(document.querySelectorAll('#alist [data-del]'), function (btn) {
          btn.onclick = function () {
            var a = vis[Number(btn.getAttribute('data-del'))], p = ro[a.id], g = pr[a.pid];
            if (!confirm((p ? p.name : a.id) + ' · ' + (g ? pLabel(g) : a.pid) + ' 출석을 지울까요?\n휴지통에서 복원할 수 있어요.')) return;
            btn.disabled = true;
            run('delAtt', { keys: [a.key] }, '출석 1건을 지웠어요').catch(function () { btn.disabled = false; });
          };
        });
        Array.prototype.forEach.call(document.querySelectorAll('#alist [data-pe]'), function (el) { el.onclick = function (e) { e.preventDefault(); personModal(el.getAttribute('data-pe')); }; });
        var more = document.getElementById('more'); if (more) more.onclick = function (e) { e.preventDefault(); shown += 200; list(); };
      }
      list();
      document.getElementById('delSel').onclick = function () {
        var ks = Object.keys(sel); if (!ks.length) return;
        if (!confirm('고른 출석 ' + ks.length + '건을 지울까요?\n휴지통에서 한 번에 복원할 수 있어요.')) return;
        this.disabled = true;
        run('delAtt', { keys: ks }, '출석 ' + ks.length + '건을 지웠어요');
      };
      document.getElementById('addA').onclick = function () { addAttModal(''); };
      document.getElementById('wipe').onclick = wipeModal;
    }
    function addAttModal(personId, after) {
      var today = b.today;
      var m = modal('<h2>출석 추가</h2><p class="muted">빠진 출석을 넣어요. 점수·순위에 바로 반영돼요.</p>' +
        (personId ? '<input type="hidden" id="mid" value="' + esc(personId) + '"><p><b>' + esc((R()[personId] || {}).name || personId) + '</b></p>' :
          '<label class="l">이름이나 번호</label><input class="inp" id="mq" placeholder="이름·번호로 찾기"><div id="mres" class="mres"></div><input type="hidden" id="mid">') +
        '<label class="l">행사</label><select class="inp" id="mp">' + progOpts('') + '</select><label class="l">날짜</label><input class="inp" type="date" id="md" value="' + esc(today) + '">' +
        '<button class="btn" id="mok">출석 넣기</button>');
      var mq = document.getElementById('mq');
      if (mq) mq.oninput = function () {
        var v = mq.value.replace(/\s+/g, ''), res = document.getElementById('mres');
        if (!v) { res.innerHTML = ''; return; }
        var l = b.roster.filter(function (p) { return (p.name + p.id).replace(/\s+/g, '').indexOf(v) >= 0; }).slice(0, 8);
        res.innerHTML = l.map(function (p) { return '<button class="btn sm ghost" data-id="' + esc(p.id) + '">' + esc(p.name) + ' <span class="muted">' + zb(p) + '</span></button>'; }).join('') || '<p class="muted">없어요</p>';
        Array.prototype.forEach.call(res.querySelectorAll('[data-id]'), function (x) { x.onclick = function () { document.getElementById('mid').value = x.getAttribute('data-id'); mq.value = x.textContent; res.innerHTML = ''; }; });
      };
      document.getElementById('mok').onclick = function () {
        var id = document.getElementById('mid').value; if (!id) return toast('bad', '사람을 골라 주세요', '이름을 넣고 목록에서 눌러 주세요');
        var btn = this; btn.disabled = true;
        run('addAtt', { personId: id, pid: document.getElementById('mp').value, date: document.getElementById('md').value }, '출석을 넣었어요', after).then(function () { m.close(); }).catch(function () { btn.disabled = false; });
      };
    }
    function wipeModal() {
      var n = data.attendance.length, nd = data.draws.length, backed = false;
      var m = modal('<h2>출석 기록을 모두 지울까요?</h2><div class="note warn">출석 <b>' + fmt(n) + '건</b>이 지워지고 총점·순위·구역 점수가 0이 돼요. 신자 명단, 행사 목록, 설정은 그대로 남아요.</div>' +
        (nd ? '<label class="chk"><input type="checkbox" id="wd"><span>추첨 기록 ' + nd + '건도 지우기</span></label>' : '') +
        '<button class="btn ghost" id="wb">① 지우기 전에 엑셀 백업 받기</button><label class="l">② 관리자 비밀번호 한 번 더</label><input class="inp" id="wp" type="password" inputmode="numeric" autocomplete="off">' +
        '<button class="btn red" id="wgo" disabled>' + fmt(n) + '건 지우기</button><p class="muted" style="text-align:center">백업을 받고 비밀번호를 넣어야 지우기 버튼이 눌려요. 휴지통에서 복원할 수 있어요.</p>');
      function upd() { document.getElementById('wgo').disabled = !(backed && document.getElementById('wp').value.trim().length >= 4); }
      document.getElementById('wp').oninput = upd;
      document.getElementById('wb').onclick = function () {
        var btn = this; btn.disabled = true;
        api('stats', codeReq()).then(function (st) { return exportAll(st); }).then(function (ok) {
          btn.disabled = false; if (ok) { backed = true; btn.textContent = '✓ 엑셀 백업 받음'; upd(); }
        }).catch(function (e) { btn.disabled = false; toast('bad', '백업 실패', e.message); });
      };
      document.getElementById('wgo').onclick = function () {
        var btn = this; btn.disabled = true;
        var wd = document.getElementById('wd');
        run('wipeAtt', { pin2: document.getElementById('wp').value.trim(), alsoDraws: !!(wd && wd.checked) }, '출석 기록을 모두 지웠어요').then(function () { m.close(); }).catch(function () { btn.disabled = false; });
      };
    }
    function personTab(body, ro) {
      if (!secFresh()) {
        body.innerHTML = '<div class="note">신자 명단은 보안 번호를 한 번 더 넣어야 보여요.</div><button class="btn" id="secGo">보안 번호 넣기</button>';
        document.getElementById('secGo').onclick = function () { askSec().then(function () { render(); }).catch(function () {}); };
        return;
      }
      var hid = data.hidden || [];
      var cnt = {}; data.attendance.forEach(function (a) { cnt[a.id] = (cnt[a.id] || 0) + 1; });
      body.innerHTML = '<div class="frow"><input class="inp" id="pq" placeholder="이름·번호·구역 찾기" value="' + esc(f.pq) + '"><button class="btn ghost" id="addPe" style="width:auto">＋ 신자 추가</button></div><div id="plist2"></div>' +
        '<details class="hidl" id="bulk"' + (f.bulkOpen ? ' open' : '') + '><summary>여러 명 한 번에 숨기기 · 다시 보이기 (엑셀 파일)</summary>' +
        '<p class="muted" style="margin:8px 0">개인번호 칸이 있는 엑셀(.xlsx)이나 CSV를 고르면, 그 분들을 한 번에 숨기거나 다시 보이게 해요. <b>지우지 않아요.</b> 출석 기록·점수는 그대로 남고, 언제든 다시 보이게 할 수 있어요. \'까닭\' 칸이 있으면 그대로 적혀요.</p>' +
        '<input type="file" id="bfile" accept=".xlsx,.xls,.csv" class="inp"><div id="bprev"></div></details>' +
        (hid.length ? '<details class="hidl"><summary>숨긴 신자 ' + hid.length + '명 (이사·선종 등)</summary><div class="tw"><table class="ft"><tr><th class="l">이름</th><th>개인번호</th><th>까닭</th><th></th></tr>' +
          hid.map(function (p) { return '<tr><td class="l">' + esc(p.name) + '</td><td>' + esc(p.id) + '</td><td>' + esc(p.why) + '</td><td><button class="btn sm ghost" data-uh="' + esc(p.id) + '">다시 보이기</button></td></tr>'; }).join('') + '</table></div></details>' : '');
      function list() {
        var q = f.pq.replace(/\s+/g, '');
        var l = b.roster.filter(function (p) { return !q || (p.name + p.id + p.zone + p.ban).replace(/\s+/g, '').indexOf(q) >= 0; });
        var vis = l.slice(0, shown);
        document.getElementById('plist2').innerHTML = '<div class="tw"><table class="ft"><tr><th class="l">이름</th><th>개인번호</th><th>구역 반</th><th>단체</th><th>출석</th><th></th></tr>' +
          vis.map(function (p) { return '<tr><td class="l"><b>' + esc(p.name) + '</b></td><td>' + esc(p.id) + '</td><td>' + zb(p) + '</td><td>' + esc((p.groups || []).join(', ') || '-') + '</td><td>' + (cnt[p.id] || 0) + '건</td><td><button class="btn sm ghost" data-pe="' + esc(p.id) + '">고치기</button></td></tr>'; }).join('') + '</table></div>' +
          '<p class="muted">' + fmt(l.length) + '명' + (l.length > vis.length ? ' 중 ' + fmt(vis.length) + '명 · <a href="#" id="more">더 보기</a>' : '') + '</p>';
        Array.prototype.forEach.call(document.querySelectorAll('#plist2 [data-pe]'), function (el) { el.onclick = function () { personModal(el.getAttribute('data-pe')); }; });
        var more = document.getElementById('more'); if (more) more.onclick = function (e) { e.preventDefault(); shown += 200; list(); };
      }
      document.getElementById('pq').oninput = function () { f.pq = this.value.trim(); shown = 100; list(); };
      document.getElementById('addPe').onclick = function () { personModal(''); };
      document.getElementById('bulk').ontoggle = function () { f.bulkOpen = this.open; };
      document.getElementById('bfile').onchange = function (e) {
        var file = e.target.files[0], pv = document.getElementById('bprev'); if (!file) return;
        pv.innerHTML = '<p class="muted">읽는 중…</p>';
        Promise.all([loadScript('vendor/xlsx.full.min.js'), file.arrayBuffer()]).then(function (xs) {
          var wb = window.XLSX.read(xs[1], { type: 'array' }), rows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' });
          var hi = -1, ci = -1, wi = -1;
          for (var r = 0; r < Math.min(rows.length, 10) && hi < 0; r++) (rows[r] || []).forEach(function (h, i) {
            h = String(h).replace(/\s+/g, '');
            if (ci < 0 && /(개인번호|바코드)/.test(h)) { ci = i; hi = r; }
            if (/^(까닭|이유|사유)/.test(h)) wi = i;
          });
          if (ci < 0) { pv.innerHTML = '<div class="note warn">\'개인번호\' 칸을 찾지 못했어요. 첫 줄 제목에 개인번호를 넣어 주세요.</div>'; return; }
          var all = {}, ro = R(), list = [];
          b.roster.forEach(function (p) { all[p.id] = p; }); hid.forEach(function (p) { all[p.id] = p; });
          rows.slice(hi + 1).forEach(function (rw) { var id = PD.personKey(rw[ci]); if (id) list.push({ id: id, why: wi >= 0 ? String(rw[wi] || '').trim() : '' }); });
          var inR = list.filter(function (q) { return all[q.id]; }), vis = inR.filter(function (q) { return !all[q.id].why; }), hd = inR.filter(function (q) { return all[q.id].why; });
          var withAtt = vis.filter(function (q) { return cnt[q.id]; });
          var miss = list.length - inR.length;
          pv.innerHTML = '<div class="note">파일에서 <b>' + fmt(list.length) + '명</b>을 읽었어요.<br>· 지금 명단에 보이는 분 <b>' + fmt(vis.length) + '명</b>' + (withAtt.length ? ' (그중 이미 출석 기록이 있는 분 ' + fmt(withAtt.length) + '명: ' + withAtt.slice(0, 8).map(function (q) { return esc(all[q.id].name) + ' ' + cnt[q.id] + '건'; }).join(', ') + (withAtt.length > 8 ? ' 외' : '') + ' · 기록은 그대로 남아요)' : ' (출석 기록 있는 분 없음)') +
            '<br>· 이미 숨긴 분 ' + fmt(hd.length) + '명' + (miss ? '<br>· 명단에 없는 번호 ' + fmt(miss) + '개(건너뜀)' : '') + '</div>' +
            (vis.length ? '<button class="btn" id="bhide">' + fmt(vis.length) + '명 숨기기</button>' : '') +
            (hd.length ? '<button class="btn ghost" id="bshow">이 파일의 숨긴 분 ' + fmt(hd.length) + '명 다시 보이기</button>' : '');
          var bh = document.getElementById('bhide'), bs = document.getElementById('bshow');
          if (bh) bh.onclick = function () { bh.disabled = true; run('hideMany', { people: vis, why: '명단 정리', label: file.name }, fmt(vis.length) + '명을 숨겼어요').catch(function () { bh.disabled = false; }); };
          if (bs) bs.onclick = function () { bs.disabled = true; run('unhideMany', { people: hd, label: file.name }, fmt(hd.length) + '명을 다시 보이게 했어요').catch(function () { bs.disabled = false; }); };
        }).catch(function (er) { pv.innerHTML = '<div class="note warn">파일을 읽지 못했어요: ' + esc(er.message) + '</div>'; });
      };
      Array.prototype.forEach.call(body.querySelectorAll('[data-uh]'), function (el) { el.onclick = function () { el.disabled = true; run('unhidePerson', { id: el.getAttribute('data-uh') }, '다시 보이게 했어요').catch(function () { el.disabled = false; }); }; });
      list();
    }
    function personModal(id) {
      closeModals();
      var p = id ? R()[id] : null, pr = P();
      if (id && !p) return toast('bad', '명단에 없는 번호예요', id);
      var recs = id ? data.attendance.filter(function (a) { return a.id === id; }) : [];
      var pts = 0; recs.forEach(function (a) { pts += (pr[a.pid] || {}).points || 0; });
      var m = modal('<div class="mh"><div><h2>' + (p ? esc(p.name) : '신자 추가') + '</h2>' + (p ? '<small class="muted">' + esc(p.id) + ' · ' + zb(p) + '</small>' : '') + '</div>' + (p ? '<b class="pts">' + fmt(pts) + '점</b>' : '') + '</div>' +
        '<h3>신자 정보 ' + (p ? '고치기' : '') + '</h3><div class="row"><div><label class="l">이름</label><input class="inp" id="en" value="' + esc(p ? p.name : '') + '"></div><div><label class="l">개인번호 (바코드)</label><input class="inp" id="ei" value="' + esc(p ? p.id : '') + '"></div></div>' +
        '<div class="row"><div><label class="l">구역</label><input class="inp" id="ez" value="' + esc(p ? p.zone : '') + '" placeholder="예: 3구역"></div><div><label class="l">반</label><input class="inp" id="eb" value="' + esc(p ? p.ban : '') + '" placeholder="예: 2반"></div></div>' +
        '<label class="l">단체 <span class="muted">(여러 단체면 쉼표로 나눠 적어요)</span></label><input class="inp" id="eg" value="' + esc(p ? (p.groups || []).join(', ') : '') + '" placeholder="' + (data.groupNames && data.groupNames.length ? '예: ' + esc(data.groupNames.slice(0, 2).join(', ')) : '1월에 단체 명단을 넣으면 채워져요') + '">' +
        (p ? '<div class="note">개인번호를 바꾸면 이분의 출석 ' + recs.length + '건과 점수가 새 번호로 함께 옮겨가요.</div>' : '') +
        (p ? '<div class="mh"><h3>출석 기록 ' + recs.length + '건</h3><button class="btn sm ghost" id="addR" style="width:auto">＋ 빠진 출석 추가</button></div><div class="mrecs">' + (recs.length ? recs.map(function (a, i) {
          var g = pr[a.pid];
          return '<div class="mrec"><small>' + esc(a.ts.slice(0, 16)) + '</small><select class="inp" data-mv="' + i + '">' + progOpts(a.pid) + '</select><span>' + (g ? g.points : 0) + '점</span><button class="btn sm ghost red" data-rd="' + i + '">삭제</button></div>';
        }).join('') : '<p class="muted">아직 출석이 없어요.</p>') + '</div><p class="muted">행사를 잘못 찍었으면 행사 칸을 바꾸면 바로 옮겨져요.</p>' : '') +
        '<div class="fbtns"><button class="btn" id="esave">저장</button>' + (p ? '<button class="btn ghost red" id="edel">숨기기 (이사·선종 등)</button>' : '') + '</div>');
      function reopen(nid) { return function () { if (nid) personModal(nid); }; }
      document.getElementById('esave').onclick = function () {
        var btn = this, nid = PD.personKey(document.getElementById('ei').value);
        if (p && nid !== p.id && !confirm('개인번호를 ' + p.id + ' → ' + nid + ' 로 바꿀까요?\n출석 ' + recs.length + '건도 함께 옮겨가요. 실제 이름표 바코드 번호와 같아야 출석이 찍혀요.')) return;
        btn.disabled = true;
        run('savePerson', { oldId: id, id: nid, name: document.getElementById('en').value, zone: document.getElementById('ez').value, ban: document.getElementById('eb').value, groups: document.getElementById('eg').value }, p ? '신자 정보를 고쳤어요' : '명단에 넣었어요', reopen(nid)).then(function () { m.close(); }).catch(function () { btn.disabled = false; });
      };
      if (!p) return;
      document.getElementById('edel').onclick = function () {
        var why = window.prompt(p.name + ' 님을 명단에서 숨길까요?\n지우지 않고 숨기기만 해요. 출석 ' + recs.length + '건과 점수는 그대로 남고, 언제든 다시 보이게 할 수 있어요.\n까닭을 적어 주세요(예: 이사, 선종).', '이사');
        if (why == null) return;
        this.disabled = true;
        run('removePerson', { id: id, why: why.trim() || '숨김' }, p.name + ' 님을 숨겼어요').then(function () { m.close(); });
      };
      document.getElementById('addR').onclick = function () { m.close(); addAttModal(id, reopen(id)); };
      Array.prototype.forEach.call(m.el.querySelectorAll('[data-rd]'), function (btn) {
        btn.onclick = function () {
          var a = recs[Number(btn.getAttribute('data-rd'))], g = pr[a.pid];
          if (!confirm((g ? pLabel(g) : a.pid) + ' 출석을 지울까요?\n휴지통에서 복원할 수 있어요.')) return;
          btn.disabled = true;
          run('delAtt', { keys: [a.key] }, '출석 1건을 지웠어요', reopen(id)).then(function () { m.close(); }).catch(function () { btn.disabled = false; });
        };
      });
      Array.prototype.forEach.call(m.el.querySelectorAll('[data-mv]'), function (sl) {
        sl.onchange = function () {
          var a = recs[Number(sl.getAttribute('data-mv'))];
          sl.disabled = true;
          run('moveAtt', { key: a.key, pid: sl.value }, '행사를 바꿨어요', reopen(id)).then(function () { m.close(); }).catch(function () { sl.disabled = false; sl.value = a.pid; });
        };
      });
    }
    function progTab(body) {
      var cnt = {}; data.attendance.forEach(function (a) { cnt[a.pid] = (cnt[a.pid] || 0) + 1; });
      body.innerHTML = '<div class="tw"><table class="ft"><tr><th class="l">행사</th><th>날짜</th><th>점수</th><th>출석</th><th>사용</th></tr>' + PD.sortPrograms(b.programs.slice()).map(function (p) {
        return '<tr><td class="l"><b>' + esc(p.name) + '</b></td><td>' + esc(p.date || '-') + '</td><td>' + p.points + '</td><td>' + (cnt[p.id] || 0) + '건</td><td>' + (p.active ? '사용' : '<span class="muted">안 씀</span>') + '</td></tr>';
      }).join('') + '</table></div><a class="btn dark" href="#/admin">행사 이름·날짜·점수 고치기 · 추가 · 빼기</a><p class="muted">관리자 화면 ‘프로그램 · 점수’에서 고치고 저장해요. 저장할 때마다 바꾸기 전 목록이 휴지통에 남아 되돌릴 수 있어요. 뺀 행사도 출석 기록은 지워지지 않고, ‘다시 켜기’를 누르면 점수가 그대로 살아나요.</p>';
      Array.prototype.forEach.call(body.querySelectorAll('[data-on]'), function (btn) {
        btn.onclick = function () {
          var id = btn.getAttribute('data-on');
          var list = b.programs.filter(function (p) { return p.active || p.id === id; }).map(function (p) { return { id: p.id, name: p.name, points: p.points, date: p.date, repeat: p.repeat, required: p.required, note: p.note, coupon: p.coupon, couponText: p.couponText }; });
          btn.disabled = true;
          run('savePrograms', { programs: list }, '행사를 다시 켰어요').catch(function () { btn.disabled = false; });
        };
      });
    }
    function drawTab(body) {
      body.innerHTML = !data.draws.length ? '<p class="muted">추첨 기록이 없어요.</p>' : '<div class="tw"><table class="ft"><tr><th>시각</th><th>등수</th><th class="l">이름</th><th>구역</th><th></th></tr>' + data.draws.map(function (d, i) {
        return '<tr><td>' + esc(short(d.ts)) + '</td><td>' + esc(d.label) + '</td><td class="l"><b>' + esc(d.name) + '</b></td><td>' + esc(d.zone) + '</td><td><button class="btn sm ghost red" data-dd="' + i + '">삭제</button></td></tr>';
      }).join('') + '</table></div><p class="muted">지운 당첨자는 다시 추첨 대상에 들어가요.</p>';
      Array.prototype.forEach.call(body.querySelectorAll('[data-dd]'), function (btn) {
        btn.onclick = function () {
          var d = data.draws[Number(btn.getAttribute('data-dd'))];
          if (!confirm(d.label + ' ' + d.name + ' 추첨 기록을 지울까요?\n휴지통에서 복원할 수 있어요.')) return;
          btn.disabled = true;
          run('delDraw', { key: d.key }, '추첨 기록을 지웠어요').catch(function () { btn.disabled = false; });
        };
      });
    }
    function trashTab(body) {
      var kinds = ['', '신자', '출석', '행사', '추첨', '명단'];
      var l = data.trash.filter(function (t) { return !f.tk || t.kind === f.tk; });
      var n = Object.keys(sel).length;
      body.innerHTML = '<div class="ftabs">' + kinds.map(function (k) { var c = k ? data.trash.filter(function (t) { return t.kind === k; }).length : data.trash.length; return (k && !c) ? '' : '<button class="chip' + (f.tk === k ? ' on' : '') + '" data-k="' + k + '">' + (k || '전체') + ' ' + c + '</button>'; }).join('') + '</div>' +
        (!l.length ? '<p class="muted" style="padding:14px 0">휴지통이 비어 있어요.</p>' : '<div class="tw"><table class="ft"><tr><th></th><th>시각</th><th>종류</th><th class="l">내용</th><th></th></tr>' + l.map(function (t, i) {
          return '<tr><td><input type="checkbox" data-s="' + esc(t.tid) + '"' + (sel[t.tid] ? ' checked' : '') + '></td><td>' + esc(short(t.ts)) + '</td><td><span class="tag">' + esc(t.kind) + '</span></td><td class="l">' + esc(t.label) + '</td><td><button class="btn sm ghost" data-r="' + i + '">복원</button></td></tr>';
        }).join('') + '</table></div>') +
        '<div class="fbtns"><button class="btn dark" id="rsel"' + (n ? '' : ' disabled') + '>' + (n ? '고른 ' + n + '개 모두 복원' : '고른 것 모두 복원') + '</button></div><p class="muted">최근에 한 것부터 복원하는 게 안전해요. 30일이 지난 것은 저절로 비워져요.</p>';
      Array.prototype.forEach.call(body.querySelectorAll('.ftabs [data-k]'), function (el) { el.onclick = function () { f.tk = el.getAttribute('data-k'); sel = {}; trashTab(body); }; });
      Array.prototype.forEach.call(body.querySelectorAll('[data-s]'), function (c) { c.onchange = function () { var k = c.getAttribute('data-s'); if (c.checked) sel[k] = 1; else delete sel[k]; trashTab(body); }; });
      Array.prototype.forEach.call(body.querySelectorAll('[data-r]'), function (btn) {
        btn.onclick = function () {
          var t = l[Number(btn.getAttribute('data-r'))];
          if (!confirm('"' + t.label + '" 를 되돌릴까요?')) return;
          btn.disabled = true;
          api('restore', codeReq({ tids: [t.tid] })).then(function () { toast('', '복원했어요', t.label, 3000); sel = {}; state.boot = null; load(); }).catch(function (e) { btn.disabled = false; toast('bad', '복원 안 됨', e.message, 4000); });
        };
      });
      var rs = document.getElementById('rsel');
      rs.onclick = function () {
        var order = data.trash.filter(function (t) { return sel[t.tid]; }).map(function (t) { return t.tid; });   // 최근 것부터
        if (!order.length || !confirm('고른 ' + order.length + '개를 되돌릴까요?')) return;
        rs.disabled = true;
        api('restore', codeReq({ tids: order })).then(function (r) { toast('', r.restored + '개를 복원했어요', '', 3000); sel = {}; state.boot = null; load(); }).catch(function (e) { rs.disabled = false; toast('bad', '복원 안 됨', e.message, 4000); load(); });
      };
    }
    $app.innerHTML = '<div class="wrap"><div class="body"><p class="muted" style="padding:30px;text-align:center">불러오는 중…</p><p class="muted" id="slowLoad" style="text-align:center"></p></div></div>';
    var loaded = false;
    load(function () { loaded = true; if (params && params.id) personModal(params.id); });
    slowGuard(function () { return loaded || !document.getElementById('slowLoad'); }, 'slowLoad');   // 12/30: 가끔 '불러오는 중'에서 멈추면 스스로 다시 불러오기
  }

  function parseHash(h) {
    h = h || location.hash || '#/';
    var q = h.indexOf('?'), path = q >= 0 ? h.slice(1, q) : h.slice(1), params = {};
    if (q >= 0) h.slice(q + 1).split('&').forEach(function (kv) { var p = kv.split('='); params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    return { path: path || '/', params: params };
  }
  function route(h) {
    if (h && TRACK && /^#\//.test(h) && !/^#\/y\//.test(h)) h = '#/y' + h.slice(1);
    if (h && h !== location.hash) { location.hash = h; return; }
    cleanup();
    closeModals();
    document.body.classList.remove('tvmode');
    window.scrollTo(0, 0);
    var r = parseHash(h);
    var tr = (r.path === '/y' || r.path.indexOf('/y/') === 0) ? 'y' : '';
    if (tr) r.path = r.path.slice(2) || '/';
    if (tr !== TRACK) { TRACK = tr; state.boot = null; }
    document.body.classList.toggle('yt', !!TRACK);
    switch (r.path) {
      case '/scan': return viewScan();
      case '/me': return viewMe(r.params);
      case '/board': return viewBoard();
      case '/people': return viewPeople();
      case '/tv': return viewTv();
      case '/setup': return viewSetup();
      case '/reset': return viewReset();
      case '/admin': return viewAdmin();
      case '/fix': return viewFix(r.params);
      case '/print/qr': return viewPrintQr();
      case '/print/tags': return viewPrintTags();
      default: return viewHome();
    }
  }
  window.addEventListener('hashchange', function () { route(); });

  // ---------- 새 버전 저절로 받기(12/31) ----------
  // 열어 둔 화면이 옛 버전으로 계속 도는 일을 막아요. 5분마다 ver.txt(작은 글자 파일, 데이터 서버 읽기 아님)를 보고
  // 버전이 바뀌었으면, 현황판·집계·TV·첫 화면은 1분 넘게 손대지 않았을 때 저절로 새로 고침.
  // 출석 찍기·신자 화면·관리자·자료 고치기는 입력이 날아가지 않게 저절로 바꾸지 않고 위에 '새로 고침' 띠만 띄워요.
  var APP_V = '20270101b', lastTouch = Date.now(), newV = '';
  ['pointerdown', 'keydown', 'touchstart', 'input'].forEach(function (t) { document.addEventListener(t, function () { lastTouch = Date.now(); }, { passive: true, capture: true }); });
  function verBar() {
    if (document.getElementById('verbar')) return;
    var b = document.createElement('div'); b.id = 'verbar'; b.className = 'verbar';
    b.innerHTML = '새 버전이 나왔어요. <button type="button">새로 고침</button>';
    b.querySelector('button').onclick = function () { location.reload(); };
    document.body.appendChild(b);
  }
  function safeAuto() {
    var p = parseHash().path.replace(/^\/y(?=\/|$)/, '') || '/';
    if (['/board', '/people', '/tv', '/'].indexOf(p) < 0) return false;
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    if (document.querySelector('.mdl')) return false;
    return Date.now() - lastTouch > 60000;
  }
  function tryUpdate() {
    if (!newV) return;
    if (safeAuto()) { location.reload(); return; }
    verBar();
  }
  function checkVer() {
    if (!window.fetch || location.protocol === 'file:') return;
    fetch('ver.txt?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      t = (t || '').trim();
      if (/^\d{8}[a-z]$/.test(t) && t !== APP_V) { newV = t; tryUpdate(); }
    }).catch(function () {});
  }
  setInterval(function () { if (newV) tryUpdate(); else checkVer(); }, 5 * 60000);
  setInterval(function () { if (newV) tryUpdate(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkVer(); });
  window.addEventListener('online', checkVer);
  setTimeout(checkVer, 20000);

  // 오래 손대지 않아 실시간 연결을 멈췄을 때: 화면에 알리고, 누르면 다시 이어요.
  function stopBar(id, msg, btn) {
    if (document.getElementById(id)) return;
    var b = document.createElement('div'); b.id = id; b.className = 'verbar warn';
    b.innerHTML = msg + ' <button type="button">' + btn + '</button>';
    b.querySelector('button').onclick = function () { b.remove(); [typeof FBAPI !== 'undefined' && FBAPI, typeof FBAPI_Y !== 'undefined' && FBAPI_Y].forEach(function (x) { if (x) x.wake(true); }); route(); };
    document.body.appendChild(b);
  }
  document.addEventListener('pd-idle', function () { stopBar('idlebar', '⏸ 한참 동안 손대지 않아서 숫자 새로 받기를 멈췄어요. 지금 숫자는 최신이 아니에요.', '다시 보기'); });
  document.addEventListener('pd-liveerr', function () { stopBar('errbar', '⚠ 서버 사용량이 한도에 닿아 숫자 새로 받기가 멈췄어요. 지금 숫자는 최신이 아닐 수 있어요.', '다시 시도'); });
  route();
})();
