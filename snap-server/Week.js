/**
 * 워나스타 — 일주일치 포스팅 + 내 가게 정보 (2026-12-11)
 * Snap.js 의 snapHandle_ 에서 fn 'week' / 'weekDay' / 'shopGet' / 'shopSave' 를 이 파일로 넘김.
 * - week   : 사진 최대 10장 → 월~일 7개 포스팅(카드·릴스 자막·캡션·해시태그·추천 시각)을 한 번에
 * - weekDay: 마음에 안 드는 날 하나만 다시 만들기 (일주일치마다 무료 SNAP_REDO_FREE 번, 그 뒤 1회)
 * - shop*  : '내 가게' 정보(가게·메뉴·가격·기본 말투·해시태그·광고 표기)를 한 번 저장 → 다음부터 자동 채우기
 */
var SNAP_WEEK_COST = 5;    // 일주일치 1번 = 이용권 5회 (대표님 승인 숫자로 바꿀 것)
var SNAP_REDO_FREE = 2;    // 일주일치마다 무료 다시 만들기 횟수
var SNAP_REDO_COST = 1;

/* ---------- 이용권 여러 회 차감/되돌리기 ---------- */
function snapUseN_(u, n) {
  var free = Math.min(n, Math.max(0, SNAP_FREE - u.freeUsed)), paid = n - free;
  u.freeUsed += free; u.paid -= paid; u.total += n;
  u.sh.getRange(u.row, 3, 1, 4).setValues([[u.freeUsed, u.paid, u.total, now_()]]);
  u.left = Math.max(0, SNAP_FREE - u.freeUsed) + u.paid;
  return { free: free, paid: paid };
}
function snapRefundN_(owner, used) {
  if (!used || !(used.free + used.paid)) return;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var u = snapUser_(owner);
    u.freeUsed = Math.max(0, u.freeUsed - used.free); u.paid += used.paid; u.total = Math.max(0, u.total - used.free - used.paid);
    u.sh.getRange(u.row, 3, 1, 3).setValues([[u.freeUsed, u.paid, u.total]]);
  } finally { lock.releaseLock(); }
}
/** 하루 상한·잔액 확인 후 n회 차감 (잠금 안). 모자라면 need_pay */
function snapCharge_(owner, n) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var today = today_(), p = props_(), dk = 'SNAP_DAY_' + today;
    var day = Number(p.getProperty(dk) || 0);
    if (day >= SNAP_DAY_LIMIT) throw new Error('오늘은 요청이 너무 많아요. 내일 다시 시도해 주세요.');
    var u = snapUser_(owner), ud = u.dayDate === today ? u.dayCount : 0;
    if (ud >= SNAP_USER_DAY) throw new Error('오늘 만들 수 있는 횟수를 다 썼어요. 내일 다시 만나요.');
    if (u.left < n) return { need_pay: true, credits: u.left, need: n };
    p.setProperty(dk, String(day + 1));
    u.sh.getRange(u.row, 8, 1, 2).setValues([[today, ud + 1]]);
    var used = n ? snapUseN_(u, n) : { free: 0, paid: 0 };
    return { used: used, left: u.left };
  } finally { lock.releaseLock(); }
}

/* ---------- 내 가게 ---------- */
function snapShopSheet_() { return snapSheet_('내가게', ['주인', '파일', '가게 수', '고친 시각']); }
function snapShopGet_(owner) {
  var sh = snapShopSheet_(), f = sh.createTextFinder(owner).matchEntireCell(true).findNext();
  if (!f || f.getColumn() !== 1) return { shops: [] };
  var fid = sh.getRange(f.getRow(), 2).getValue();
  try { return { shops: JSON.parse(DriveApp.getFileById(fid).getBlob().getDataAsString()).shops || [] }; } catch (e) { return { shops: [] }; }
}
function snapShopClean_(s) {
  var t = function (x, m) { return String(x == null ? '' : x).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, m); };
  var img = function (u) { return typeof u === 'string' && /^data:image\/jpeg;base64,/.test(u) && u.length < 160000 ? u : ''; };
  var AD = ['sponsored', 'own', 'none', 'shop'], TN = ['friendly', 'calm', 'pro', 'cute'];
  return {
    id: t(s.id, 20).replace(/[^a-z0-9]/gi, '') || ('s' + Date.now().toString(36)),
    name: t(s.name, 60), kind: t(s.kind, 20), addr: t(s.addr, 120), tel: t(s.tel, 30), hours: t(s.hours, 120), link: t(s.link, 200),
    tone: TN.indexOf(s.tone) >= 0 ? s.tone : '', ad: AD.indexOf(s.ad) >= 0 ? s.ad : '', use: ['review', 'shop', 'travel', 'daily'].indexOf(s.use) >= 0 ? s.use : 'shop',
    tags: (s.tags || []).slice(0, 15).map(function (x) { return t(x, 30).replace(/^#/, ''); }).filter(String),
    menus: (s.menus || []).slice(0, 30).map(function (m) { return { id: t(m.id, 20).replace(/[^a-z0-9]/gi, ''), name: t(m.name, 40), price: t(m.price, 20), desc: t(m.desc, 120), photo: img(m.photo) }; }).filter(function (m) { return m.name; }),
    t: Date.now()
  };
}
function snapShopSave_(owner, a) {
  var shops = (a.shops || []).slice(0, 10).map(snapShopClean_).filter(function (s) { return s.name; });
  var json = JSON.stringify({ v: 1, shops: shops });
  if (json.length > 1500000) throw new Error('메뉴 사진이 너무 많아요. 몇 개만 빼 주세요.');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = snapShopSheet_(), f = sh.createTextFinder(owner).matchEntireCell(true).findNext(), fid = '';
    if (f && f.getColumn() === 1) { fid = sh.getRange(f.getRow(), 2).getValue(); try { DriveApp.getFileById(fid).setContent(json); } catch (e) { fid = ''; } }
    if (!fid) {
      fid = snapFolder_().createFile('shop_' + owner + '.json', json, 'application/json').getId();
      if (f && f.getColumn() === 1) sh.getRange(f.getRow(), 2, 1, 3).setValues([[fid, shops.length, now_()]]);
      else sh.appendRow([owner, fid, shops.length, now_()]);
    } else sh.getRange(f.getRow(), 3, 1, 2).setValues([[shops.length, now_()]]);
  } finally { lock.releaseLock(); }
  return { shops: shops };
}
/** 로그인 때 기기 쪽 가게 정보를 계정으로 옮김 (계정에 없을 때만) — snapMerge_ 에서 부름 */
function snapShopMerge_(uid, aid) {
  try {
    var mine = snapShopGet_(aid).shops; if (mine.length) return;
    var dev = snapShopGet_(uid).shops; if (dev.length) snapShopSave_(aid, { shops: dev });
  } catch (e) {}
}

/** 프롬프트에 넣을 가게 정보 (가격·주소·영업시간은 그대로만 쓰게) */
function snapShopInfo_(shop) {
  if (!shop || !shop.name) return '';
  var s = snapShopClean_(shop), L = ['[내 가게 정보 — 사용자가 직접 저장한 사실. 이름·가격·주소·전화·영업시간은 한 글자도 바꾸지 말고 그대로만 써라. 여기 없는 가격·메뉴·위치는 절대 지어내지 마라]'];
  L.push('가게 이름: ' + s.name + (s.kind ? ' (' + s.kind + ')' : ''));
  if (s.addr) L.push('주소: ' + s.addr);
  if (s.hours) L.push('영업시간: ' + s.hours);
  if (s.tel) L.push('전화: ' + s.tel);
  if (s.link) L.push('예약·주문 링크: ' + s.link);
  var ms = s.menus.filter(function (m) { return !shop.pick || shop.pick.indexOf(m.id) >= 0; });
  if (ms.length) L.push('이번에 소개할 메뉴(사진에 보이면 그 메뉴 이름으로 불러라):\n' + ms.map(function (m) { return '- ' + m.name + (m.price ? ' — ' + m.price : '') + (m.desc ? ' : ' + m.desc : ''); }).join('\n'));
  if (s.tags.length) L.push('늘 넣는 해시태그(hashtags 앞쪽에 그대로 포함): ' + s.tags.join(', '));
  L.push('캡션(ig_caption) 맨 끝에 빈 줄 하나 띄우고 가게 정보 블록을 붙여라: 📍 주소 / ⏰ 영업시간 / 📞 전화 (값이 있는 것만, 위 값 그대로). 카드에 메뉴를 소개할 때는 가격을 위 값 그대로 함께 적어라.');
  return L.join('\n');
}

/* ---------- 일주일치 ---------- */
function snapWeekPrompt_(a, imgs) {
  var n = imgs.length;
  var USE = {
    review: '체험단·방문 리뷰. 손님 시점. 일주일 동안 한 곳을 여러 각도로 나눠 소개(첫인상→메뉴→분위기→꿀팁→총평).',
    shop: '가게·브랜드 사장님이 직접 올리는 홍보. 사장님 시점(저희 가게). 일주일 동안 단골이 생기게: 대표 메뉴, 만드는 과정·정성, 공간, 손님이 좋아하는 이유, 이번 주 소식, 주말 방문 유도.',
    travel: '여행·나들이 기록을 일주일 동안 나눠 올림. 동선·풍경·먹은 것·꿀팁·감상.',
    daily: '일상 기록을 일주일 동안 나눠 올림. 담백하고 공감 가는 이야기.'
  };
  var TONE = { friendly: '친근한 구어체(~했어요), 이모지는 문단마다 0~1개.', calm: '차분하고 따뜻한 존댓말, 이모지 거의 없음.', pro: '정보 위주의 깔끔한 존댓말, 항목 정리.', cute: '발랄하고 활기찬 말투, 이모지 적당히.' };
  var AD = {
    sponsored: '협찬·체험단이다. 매일 캡션 첫 줄을 "[협찬]"으로 시작하고 제공받았음을 밝혀라(공정위 지침). 표지 카드 tag 는 "협찬".',
    own: '내돈내산이다. 캡션 앞부분에 "내돈내산"을 자연스럽게. 협찬·광고 표현 금지.',
    shop: '가게 주인이 직접 올리는 자기 홍보라 따로 광고 표기는 필요 없다.',
    none: '광고 관련 문구는 넣지 마라.'
  };
  var DAYN = ['월', '화', '수', '목', '금', '토', '일'], st = (a.days || []).slice(0, 7);
  var sys = [
    '너는 인스타그램 계정을 키우는 콘텐츠 디렉터다. 사용자가 올린 사진 ' + n + '장(사진 1~' + n + ')으로 7일 동안 하루 1개씩 올릴 포스팅 7개를 기획하고 완성한다.',
    '용도: ' + (USE[a.use] || USE.review),
    '말투: ' + (TONE[a.tone] || TONE.friendly),
    '광고 표기: ' + (AD[a.ad] || AD.none),
    '요일(순서대로): ' + (st.length === 7 ? st.join(', ') : DAYN.join(', ')),
    '절대 규칙:',
    '- 사진에 보이는 것과 사용자가 준 정보만 사실로 쓴다. 위치·가격·영업시간·주차·웨이팅·메뉴 이름처럼 사진·정보에 없는 사실은 절대 지어내지 마라.',
    '- 외모 평가·비방·의학 효능·"최고/1등" 과장 금지. AI 티 나는 상투어 금지. 맞춤법 지키기.',
    '- 7개가 서로 겹치지 않게: 날마다 다른 주제·다른 첫 문장 구조·다른 해시태그 조합. 같은 말 반복 금지.',
    '- 일주일 흐름: 1일차는 궁금하게 여는 소개, 중간은 하루 한 가지 포인트(메뉴·공간·디테일·꿀팁·사람·과정), 주말(6~7일차)은 방문·저장·공유를 부르는 마무리.',
    '사진 배정: 날마다 사진 1~3장(n 배열, 사진 번호). 모든 사진을 최소 한 번 쓰고, 그날 주제와 맞는 사진만. 사진이 7장보다 적으면 같은 사진을 다른 주제·다른 자르기로 다시 써도 된다(같은 날 안에서는 중복 금지).',
    '날마다 만들 것 days[i]:',
    '  theme: 그날 주제 12자 이내(예: "첫인상", "시그니처 메뉴", "창가 자리 꿀팁").',
    '  time: 그날 올리기 좋은 시각 "HH:MM"(24시, 용도·요일 고려: 음식 11:30/18:00, 카페 14:00, 주말 10:00 등). why_time: 이유 18자 이내.',
    '  art: {"mood":"cozy|fresh|luxe|vivid|retro|calm","look":"none|butter|milk|tasty|fresh|film","palette":["#hex","#hex"],"story":"그날 이야기 한 줄 30자"}.',
    '  cards: 카드뉴스 4~5장. 표지 {"n":사진번호,"tag":"6자 이내 말머리","title":"20자 이내 후킹 제목","body":"25자 이내 부제","hl":"title 안 핵심 단어 1개"}, 나머지 {"n":사진번호,"title":"14자 이내","body":"60자 이내","hl":"title 안 단어 1개"}. 카드의 n 은 그날 n 배열 안의 번호만. 마지막 장은 저장·공유 유도.',
    '  cta: 마지막 장 행동 유도 22자 이내.',
    '  reel: {"hook":"18자 이내(줄바꿈 \\n 1번 가능)","lines":["그날 n 배열 순서와 똑같은 개수, 각 16자 이내"],"outro":"16자 이내"}.',
    '  ig_caption: 200~450자. 첫 줄은 멈추게 하는 한 줄. 줄바꿈으로 읽기 쉽게. 해시태그 넣지 마라.',
    '  hashtags: 10~15개(# 없이). 큰 태그와 작은 태그 섞고 날마다 조합을 바꿔라.',
    '  threads: 스레드용 2~3문장.',
    'title: 이번 일주일 시리즈 이름 20자 이내. art: 사진 전체에서 느껴지는 기본 분위기 {"mood","look","palette","story","why"(40자)}.',
    'focus: 사진 자르기 기준. 사진 순서대로 정확히 ' + n + '개 [{"x","y","w","h"}] (0~1 비율, 주인공·얼굴 전체가 들어가게 넉넉히).',
    '출력은 JSON 하나만: {"title":"","art":{},"focus":[],"days":[{"theme":"","time":"","why_time":"","n":[1],"art":{},"cards":[],"cta":"","reel":{"hook":"","lines":[],"outro":""},"ig_caption":"","hashtags":[],"threads":""}]} — days 는 정확히 7개.'
  ].join('\n');
  sys += snapLangRule_(a.lang);
  if (a.style) sys += '\n\n[사용자 말투 예시 — 문체·어미·이모지 습관만 따라 하라]\n' + String(a.style).slice(0, 3000);
  var shop = snapShopInfo_(a.shop);
  var info = '장소·상품 이름: ' + String(a.place || '').slice(0, 80) + '\n메모: ' + (String(a.memo || '').slice(0, 500) || '없음') + (shop ? '\n\n' + shop : '') +
    '\n사진 종류: ' + (a.kinds || []).slice(0, n).map(function (k, i) { return '사진' + (i + 1) + '=' + (k === 'video' ? '영상의 한 장면' : '사진'); }).join(', ');
  var content = [{ type: 'text', text: info }];
  imgs.forEach(function (d, i) { content.push({ type: 'text', text: '사진 ' + (i + 1) }); content.push({ type: 'image_url', image_url: { url: d } }); });
  return [{ role: 'system', content: sys }, { role: 'user', content: content }];
}
function snapLangRule_(lang) {
  var LN = { en: 'English (US)', ja: 'Japanese', 'zh-CN': 'Simplified Chinese', 'zh-TW': 'Traditional Chinese (Taiwan)', es: 'Spanish', pt: 'Portuguese (Brazil)', fr: 'French', de: 'German', id: 'Indonesian', vi: 'Vietnamese', th: 'Thai' };
  var ADX = { en: '#ad / "Gifted" (FTC)', ja: '「PR」「提供」', 'zh-CN': '「广告」「合作」', 'zh-TW': '「廣告」「合作」', es: '#publi', pt: '#publi', fr: '#sponsorisé', de: '"Werbung"', id: '#ad', vi: '#quangcao', th: '#โฆษณา' };
  if (!LN[lang]) return '';
  return '\n\n[LANGUAGE OVERRIDE — highest priority] The user\'s language is ' + LN[lang] + '. Write EVERY text field natively in ' + LN[lang] + ' as a local creator would (themes, cards, reel, captions, hashtags, threads, title, why_time). Sponsored disclosure: ' + ADX[lang] + ' at the start of the caption instead of [협찬]. 내돈내산 = "paid for it myself". Shop names, menu names, prices, addresses and hours stay exactly as the user wrote them. Character limits above are for Korean: allow about 1.8x for alphabetic languages. Same JSON format.';
}
function snapDayClean_(d, n) {
  var s = function (x, m) { return String(x == null ? '' : x).slice(0, m || 4000); };
  d = d || {};
  var ns = (d.n || []).map(function (k) { return parseInt(k, 10); }).filter(function (k, i, ar) { return k >= 1 && k <= n && ar.indexOf(k) === i; }).slice(0, 3);
  if (!ns.length) ns = [1];
  var t = d.art || {}, M = ['cozy', 'fresh', 'luxe', 'vivid', 'retro', 'calm'], L = ['none', 'butter', 'milk', 'tasty', 'fresh', 'film'], hx = /^#[0-9a-fA-F]{6}$/;
  var rl = d.reel || {}, lines = (rl.lines || []).map(function (x) { return s(x, 60); });
  while (lines.length < ns.length) lines.push('');
  var tm = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(d.time || '')) ? d.time : '';
  return {
    theme: s(d.theme, 40), time: tm, why_time: s(d.why_time, 60), n: ns,
    art: { mood: M.indexOf(t.mood) >= 0 ? t.mood : '', look: L.indexOf(t.look) >= 0 ? t.look : '', palette: (t.palette || []).filter(function (c) { return hx.test(String(c)); }).slice(0, 2), story: s(t.story, 80) },
    cards: (d.cards || []).slice(0, 6).map(function (c) { var k = parseInt(c.n, 10); return { n: ns.indexOf(k) >= 0 ? k : ns[0], tag: s(c.tag, 24), title: s(c.title, 60), body: s(c.body, 220), hl: s(c.hl, 20) }; }),
    cta: s(d.cta, 60),
    reel: { hook: s(rl.hook, 80), lines: lines.slice(0, ns.length), outro: s(rl.outro, 60) },
    ig_caption: s(d.ig_caption, 2200), hashtags: (d.hashtags || []).slice(0, 25).map(function (x) { return s(x, 30).replace(/^#/, ''); }), threads: s(d.threads, 500)
  };
}
function snapWeekClean_(r, n) {
  if (!r || !r.days || r.days.length < 7) throw new Error('7일치가 다 오지 않았어요');
  var base = snapClean_({ title: r.title || '일주일 포스팅', blog: [], cards: [], art: r.art, focus: r.focus }, n);
  return { week: 1, title: base.title, art: base.art, focus: base.focus, days: r.days.slice(0, 7).map(function (d) { return snapDayClean_(d, n); }), redo: 0 };
}
function snapLlmBig_(model, messages) {
  var r = UrlFetchApp.fetch(API_BASE + '/chat/completions', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + key_() },
    payload: JSON.stringify({ model: model, messages: messages, max_tokens: 20000, temperature: 0.85, usage: { include: true } })
  });
  var code = r.getResponseCode(), txt = r.getContentText(), j;
  try { j = JSON.parse(txt); } catch (e) { throw new Error('HTTP ' + code + ' ' + txt.slice(0, 80)); }
  if (code !== 200 || j.error) throw new Error((j.error && j.error.message) || ('HTTP ' + code));
  if (j.usage && j.usage.cost) SNAP_COST += Number(j.usage.cost) || 0;
  var ch = (j.choices && j.choices[0]) || {}, out = ((ch.message && ch.message.content) || '').trim();
  if (!out) throw new Error('빈 결과 finish=' + (ch.finish_reason || ch.native_finish_reason || '?') + ' tok=' + (j.usage ? j.usage.completion_tokens : '?'));
  return out;
}
function snapImgs_(a) { return (a.images || []).filter(function (s) { return /^data:image\/(jpeg|png|webp);base64,/.test(s) && s.length < 600000; }).slice(0, 10); }

function snapWeek_(owner, a) {
  var imgs = snapImgs_(a);
  if (!imgs.length) throw new Error('사진을 읽지 못했어요. 다시 넣어 주세요.');
  var c = snapCharge_(owner, SNAP_WEEK_COST);
  if (c.need_pay) return c;
  var t0 = Date.now(), msgs = snapWeekPrompt_(a, imgs), res = null, used = '', lastErr = '';
  SNAP_COST = 0;
  for (var i = 0; i < SNAP_MODELS.length && !res; i++) {
    try { res = snapWeekClean_(json_(snapLlmBig_(SNAP_MODELS[i], msgs)), imgs.length); used = SNAP_MODELS[i]; }
    catch (e) { lastErr += SNAP_MODELS[i] + ': ' + String(e.message || e).slice(0, 120) + ' / '; }
  }
  var log = snapSS_().getSheetByName('생성기록');
  if (!res) {
    log.appendRow([now_(), owner, 'week:' + a.use, String(a.place || '').slice(0, 60), imgs.length, '', '실패: ' + lastErr.slice(0, 200), Math.round((Date.now() - t0) / 1000)]);
    snapRefundN_(owner, c.used);
    throw new Error('만들기에 실패했어요. 잠시 후 다시 시도해 주세요. (횟수는 차감되지 않았어요)');
  }
  res.start = String(a.start || '').slice(0, 10);
  if (a.shop && a.shop.name) { var sc = snapShopClean_(a.shop); sc.menus.forEach(function (m) { m.photo = ''; }); sc.pick = (a.shop.pick || []).slice(0, 30); res.shop = sc; }
  a.dev = 'week';
  log.appendRow([now_(), owner, 'week:' + a.use, String(a.place || '').slice(0, 60), imgs.length, used, '성공 $' + SNAP_COST.toFixed(4) + (lastErr ? ' (앞 실패: ' + lastErr.slice(0, 200) + ')' : ''), Math.round((Date.now() - t0) / 1000)]);
  var wid = snapWorkCreate_(owner, a, res, imgs);
  return { credits: c.left, result: res, work: wid };
}

/** 하루만 다시 만들기: 작업함에 보관된 사진·일주일 흐름을 그대로 쓰고 그날만 새로 */
function snapWeekDay_(owner, a) {
  var k = Math.max(0, Math.min(6, parseInt(a.day, 10) || 0)), wk = null, file = null, meta = null, imgs = snapImgs_(a);
  if (a.id) {
    try { var w = snapWorkRow_(owner, a.id), files = JSON.parse(w.v[6] || '{}'); file = DriveApp.getFileById(files.meta); meta = JSON.parse(file.getBlob().getDataAsString()); wk = meta.result; if (meta.low && meta.low.length) imgs = meta.low; } catch (e) { wk = null; file = null; }
  }
  if (!wk) wk = a.week;
  if (!wk || !wk.days || !imgs.length) throw new Error('다시 만들 일주일치를 찾지 못했어요.');
  var redo = Number(wk.redo) || 0, cost = file && redo < SNAP_REDO_FREE ? 0 : SNAP_REDO_COST;
  var c = snapCharge_(owner, cost);
  if (c.need_pay) return c;
  var n = imgs.length, old = wk.days[k] || {}, o = (meta && meta.opts) || a;
  var others = wk.days.map(function (d, i) { return i === k ? '' : (i + 1) + '일차: ' + (d.theme || '') + ' / 첫 줄: ' + String(d.ig_caption || '').split('\n')[0].slice(0, 40); }).filter(String).join('\n');
  var msgs = snapWeekPrompt_({ use: o.use, tone: o.tone, ad: o.ad, place: o.place, memo: o.memo, lang: o.lang, style: o.style, shop: wk.shop || a.shop, kinds: (meta && meta.kinds) || a.kinds, days: (a.days || []) }, imgs);
  msgs[0].content += '\n\n[이번 요청은 하루치만 다시 만든다] ' + (k + 1) + '일차 하나만 새로 만들어라. 지금 것(주제 "' + (old.theme || '') + '")과는 다른 주제·다른 표현으로. 다른 날과 겹치지 마라:\n' + others +
    (a.hint ? '\n사용자 요청: ' + String(a.hint).slice(0, 200) : '') +
    '\n출력은 JSON 하나만: {"day":{"theme":"","time":"","why_time":"","n":[1],"art":{},"cards":[],"cta":"","reel":{"hook":"","lines":[],"outro":""},"ig_caption":"","hashtags":[],"threads":""}}';
  var t0 = Date.now(), day = null, used = '', lastErr = '';
  SNAP_COST = 0;
  for (var i = 0; i < SNAP_MODELS.length && !day; i++) {
    try { var r = json_(snapLlmBig_(SNAP_MODELS[i], msgs)); if (!r || !r.day) throw new Error('no day'); day = snapDayClean_(r.day, n); used = SNAP_MODELS[i]; }
    catch (e) { lastErr += SNAP_MODELS[i] + ': ' + String(e.message || e).slice(0, 120) + ' / '; }
  }
  var log = snapSS_().getSheetByName('생성기록');
  if (!day) {
    log.appendRow([now_(), owner, 'weekDay', String(o.place || '').slice(0, 60), n, '', '실패: ' + lastErr.slice(0, 200), Math.round((Date.now() - t0) / 1000)]);
    snapRefundN_(owner, c.used);
    throw new Error('다시 만들기에 실패했어요. 잠시 후 다시 시도해 주세요. (횟수는 차감되지 않았어요)');
  }
  log.appendRow([now_(), owner, 'weekDay', String(o.place || '').slice(0, 60), n, used, '성공 $' + SNAP_COST.toFixed(4), Math.round((Date.now() - t0) / 1000)]);
  wk.days[k] = day; wk.redo = redo + 1;
  if (file) { meta.result = wk; try { file.setContent(JSON.stringify(meta)); } catch (e) {} }
  return { credits: c.left, day: day, redo: wk.redo, free_left: Math.max(0, SNAP_REDO_FREE - wk.redo) };
}
