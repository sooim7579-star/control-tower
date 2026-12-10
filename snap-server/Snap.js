/**
 * 찰칵로그 서버 (고객용 공개 요청 처리)
 * - doPost 에서 b.app === 'snap' 이면 snapHandle_ 로 넘어옴 (연결 코드 필요 없음)
 * - 고객별 무료 3회·이용권 횟수는 '찰칵로그 데이터' 시트에 기록
 */
var SNAP_FREE = 3;            // 처음 무료 횟수
var SNAP_DAY_LIMIT = 400;     // 하루 전체 생성 상한(비용 보호)
var SNAP_USER_DAY = 15;       // 한 사람 하루 상한
var SNAP_MODELS = ['google/gemini-3.8-flash', 'anthropic/claude-sonnet-5.5', 'openai/gpt-5.4-mini'];

function snapHandle_(b) {
  var out;
  try {
    var uid = String(b.uid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (uid.length < 8) throw new Error('잘못된 요청이에요.');
    var a = b.args || {};
    if (b.fn === 'credits') out = { credits: snapUser_(uid).left };
    else if (b.fn === 'generate') out = snapGenerate_(uid, a);
    else throw new Error('허용되지 않은 요청이에요.');
  } catch (err) {
    out = { error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function snapSS_() {
  var p = props_(), id = p.getProperty('SNAP_DATA_ID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('📸 찰칵로그 데이터');
    p.setProperty('SNAP_DATA_ID', ss.getId());
    var u = ss.getSheets()[0]; u.setName('고객');
    u.appendRow(['고객ID', '가입', '무료사용', '이용권남음', '총생성', '마지막사용', '메모', '오늘날짜', '오늘횟수']);
    u.setFrozenRows(1);
    var g = ss.insertSheet('생성기록');
    g.appendRow(['시각', '고객ID', '용도', '장소·상품', '사진수', '모델', '결과', '초']);
    g.setFrozenRows(1);
  }
  return ss;
}

/** 고객 줄 찾기(없으면 만들기) */
function snapUser_(uid) {
  var sh = snapSS_().getSheetByName('고객');
  var f = sh.createTextFinder(uid).matchEntireCell(true).findNext();
  var row;
  if (f) row = f.getRow();
  else { sh.appendRow([uid, now_(), 0, 0, 0, '', '', '', 0]); row = sh.getLastRow(); }
  var v = sh.getRange(row, 1, 1, 9).getValues()[0];
  var freeUsed = Number(v[2]) || 0, paid = Number(v[3]) || 0;
  var dd = v[7] instanceof Date ? Utilities.formatDate(v[7], TZ, 'yyyy-MM-dd') : String(v[7] || '');
  return { sh: sh, row: row, freeUsed: freeUsed, paid: paid, total: Number(v[4]) || 0, dayDate: dd, dayCount: Number(v[8]) || 0, left: Math.max(0, SNAP_FREE - freeUsed) + paid };
}

function snapUse_(u) {
  if (u.freeUsed < SNAP_FREE) u.freeUsed++; else u.paid--;
  u.total++;
  u.sh.getRange(u.row, 3, 1, 4).setValues([[u.freeUsed, u.paid, u.total, now_()]]);
  u.left = Math.max(0, SNAP_FREE - u.freeUsed) + u.paid;
}

/** 실패하면 쓴 횟수 되돌리기 */
function snapRefund_(uid, wasFree) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var u = snapUser_(uid);
    if (wasFree) u.freeUsed = Math.max(0, u.freeUsed - 1); else u.paid++;
    u.total = Math.max(0, u.total - 1);
    u.sh.getRange(u.row, 3, 1, 3).setValues([[u.freeUsed, u.paid, u.total]]);
  } finally { lock.releaseLock(); }
}

/** 이용권 넣기 (결제 확인 후 서버 쪽에서만 부름) */
function snapAddCredits(uid, n, memo) {
  var u = snapUser_(uid);
  u.paid += Number(n) || 0;
  u.sh.getRange(u.row, 4).setValue(u.paid);
  if (memo) u.sh.getRange(u.row, 7).setValue(String(memo));
  return u.paid;
}

function snapGenerate_(uid, a) {
  // 횟수 확인·차감을 잠금 안에서 먼저 하고, 실패하면 되돌림 (동시 요청 대비)
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  var u, today = today_(), p = props_(), dk = 'SNAP_DAY_' + today;
  try {
    var day = Number(p.getProperty(dk) || 0);
    if (day >= SNAP_DAY_LIMIT) throw new Error('오늘은 요청이 너무 많아요. 내일 다시 시도해 주세요.');
    u = snapUser_(uid);
    var ud = u.dayDate === today ? u.dayCount : 0;
    if (ud >= SNAP_USER_DAY) throw new Error('오늘 만들 수 있는 횟수를 다 썼어요. 내일 다시 만나요.');
    if (u.left <= 0) return { need_pay: true, credits: 0 };
    p.setProperty(dk, String(day + 1));
    u.sh.getRange(u.row, 8, 1, 2).setValues([[today, ud + 1]]);
    u.usedFree = u.freeUsed < SNAP_FREE;
    snapUse_(u);
  } finally { lock.releaseLock(); }

  var t0 = Date.now();
  var imgs = (a.images || []).filter(function (s) { return /^data:image\/(jpeg|png|webp);base64,/.test(s) && s.length < 600000; }).slice(0, 10);
  if (!imgs.length) { snapRefund_(uid, u.usedFree); throw new Error('사진을 읽지 못했어요. 다시 넣어 주세요.'); }
  var msgs = snapPrompt_(a, imgs);
  var res = null, used = '', lastErr = '';
  SNAP_COST = 0;
  for (var i = 0; i < SNAP_MODELS.length && !res; i++) {
    try {
      var txt = snapLlm_(SNAP_MODELS[i], msgs);
      res = snapClean_(json_(txt), imgs.length);
      used = SNAP_MODELS[i];
    } catch (e) { lastErr += SNAP_MODELS[i] + ': ' + String(e.message || e).slice(0, 120) + ' / '; }
  }
  var log = snapSS_().getSheetByName('생성기록');
  if (!res) {
    log.appendRow([now_(), uid, a.use, String(a.place || '').slice(0, 60), imgs.length, '', '실패: ' + lastErr.slice(0, 200), Math.round((Date.now() - t0) / 1000)]);
    snapRefund_(uid, u.usedFree);
    throw new Error('만들기에 실패했어요. 잠시 후 다시 시도해 주세요. (횟수는 차감되지 않았어요)');
  }
  log.appendRow([now_(), uid, a.use, String(a.place || '').slice(0, 60), imgs.length, used, '성공 $' + SNAP_COST.toFixed(4) + (lastErr ? ' (앞 실패: ' + lastErr.slice(0, 200) + ')' : ''), Math.round((Date.now() - t0) / 1000)]);
  return { credits: u.left, result: res };
}

function snapPrompt_(a, imgs) {
  var USE = {
    review: '체험단·협찬 또는 방문 리뷰. 방문자(손님) 시점의 솔직한 후기. 체험단 사장님이 보고 만족할 만큼 정성스럽게.',
    shop: '가게·브랜드 사장님이 직접 쓰는 홍보 글. 사장님 시점(저희 가게, 저희 제품). 과장 광고 대신 진심과 정보.',
    travel: '여행·나들이 기록. 다녀온 사람 시점, 동선·분위기·꿀팁 위주.',
    daily: '일상 기록. 담백하고 공감 가는 브이로그 같은 글.'
  };
  var TONE = { friendly: '친근한 구어체(~했어요, ~더라구요), 이모지는 문단마다 0~1개만.', calm: '차분하고 따뜻한 존댓말, 이모지 거의 없음.', pro: '정보 위주의 깔끔한 존댓말, 항목 정리.', cute: '발랄하고 생기 있는 말투, 이모지 적당히.' };
  var AD = {
    sponsored: '협찬·체험단 글이다. 블로그 글 맨 앞 문단과 인스타 캡션 맨 앞에 "업체로부터 제품(서비스)을 제공받아 작성한 후기"임을 분명히 밝혀라(공정위 추천·보증 심사지침). 캡션 첫 줄은 "[협찬]"으로 시작.',
    own: '직접 돈 내고 이용한 글이다. 제목이나 첫 문단에 "내돈내산"을 넣어라. 협찬·광고·제공받았다는 표현은 절대 쓰지 마라.',
    none: '광고 관련 문구는 넣지 마라.'
  };
  var n = imgs.length;
  var sys = [
    '너는 한국 네이버 블로그·인스타그램 콘텐츠를 아주 잘 만드는 에디터다. 사용자가 올린 사진 ' + n + '장(순서대로 사진 1~' + n + ')을 자세히 보고 콘텐츠 한 세트를 만든다.',
    '용도: ' + (USE[a.use] || USE.review),
    '말투: ' + (TONE[a.tone] || TONE.friendly),
    '광고 표기: ' + (AD[a.ad] || AD.none),
    '절대 규칙:',
    '- 사진에 보이는 것과 사용자가 준 정보(장소·상품 이름, 메모)만 사실로 쓴다. 위치(골목, 역에서 몇 분, 층), 가격, 영업시간, 주차, 웨이팅, 동행자, 방문 이유, 메뉴 이름처럼 사진·메모에 없는 사실은 절대 지어내지 마라. 모르면 "가격·영업시간은 방문 전 확인해 보세요"처럼 쓴다. 맛·느낌 같은 감상은 사진에서 보이는 것을 근거로만.',
    '- 사진 속 사람의 외모를 평가하지 마라. 경쟁 가게 비방, 의학적 효능, "최고·1등" 같은 과장 금지.',
    '- AI가 쓴 티가 나는 상투어(여러분 안녕하세요 오늘은~, 결론적으로, 마무리하자면, ~라고 할 수 있습니다) 금지. 진짜 사람이 쓴 것처럼 구체적인 감상과 작은 디테일을 넣어라.',
    '- 맞춤법을 지켜라.',
    '블로그 글(blog): 네이버 검색에 잘 걸리게. 제목에 핵심 검색어(장소·상품 이름 + 지역/종류)를 자연스럽게 넣고 30~45자. 본문 1500~2500자. 소제목(sub) 3~5개. 사진 1~' + n + '을 모두 한 번씩, 내용과 맞는 자리에 순서대로 배치({"type":"photo","n":번호}). 문단(p)은 2~4문장씩 짧게. 끝에 총평과 한 줄 추천.',
    'tags: 블로그 태그 8~12개(# 없이).',
    'cards: 인스타 카드뉴스 6~8장. 장마다 배경으로 쓸 사진 번호 n(1~' + n + ')을 꼭 넣고, 글은 반드시 그 사진에 보이는 내용과 맞게 쓸 것. 첫 장은 표지 {"n":가장 대표 사진 번호,"tag":"6자 이내 말머리","title":"20자 이내 후킹 제목","body":"25자 이내 부제"}. 나머지 장 {"n":사진 번호,"title":"14자 이내","body":"60자 이내, 핵심만"}. 사진은 순서대로 고루 쓰고, 마지막 장은 요약+저장 유도.',
    'reel: 릴스 자막. hook = 첫 2초에 멈추게 하는 18자 이내 문장(줄바꿈 \\n 1번 가능). lines = 사진 순서와 똑같이 정확히 ' + n + '개, 각 16자 이내, 그 사진 장면에 맞는 말. outro = 16자 이내 마무리(저장·방문 유도, 줄바꿈 1번 가능).',
    'ig_caption: 인스타 캡션 본문 300~600자, 첫 줄은 궁금증을 주는 한 줄, 줄바꿈으로 읽기 쉽게, 해시태그는 넣지 마라. hashtags: 12~18개(# 없이, 큰 태그와 작은 태그 섞어서).',
    'threads: 스레드용 2~4문장, 대화하듯 짧게, 해시태그 없이.',
    'title: 블로그 제목.',
    'yt: 유튜브용. {"title":"유튜브 검색에 잘 걸리는 제목 40자 이내(핵심 검색어 앞쪽)","shorts_title":"쇼츠 제목 30자 이내, 끝에 #shorts","desc":"설명란 400~800자. 첫 2줄에 핵심 요약과 검색어, 이어서 장면 순서대로 짧은 소개, 끝에 구독·좋아요 유도 한 줄. 해시태그 3개를 맨 끝에. 타임스탬프(00:00)는 넣지 마라","tags":["유튜브 태그 10~15개, # 없이"],"thumb":"썸네일 큰 글자 10자 이내, 클릭하고 싶게","thumb_sub":"썸네일 작은 글자 16자 이내","n":썸네일에 쓸 사진 번호(얼굴·주인공이 크게 나온 사진),"lines":["가로 영상 자막. 사진 순서와 똑같이 정확히 ' + n + '개, 각 28자 이내, 장면을 설명하는 내레이션 말투"]}. 사실 규칙은 위와 같다.',
    'focus: 사진 자르기 기준점. 사진 순서와 똑같이 정확히 ' + n + '개 [{"x":0~1,"y":0~1,"w":0~1,"h":0~1}]. 사진에서 가장 중요한 피사체(사람이 있으면 모든 얼굴과 머리를 포함, 없으면 음식·상품·주인공 사물)를 감싸는 사각형. x,y는 왼쪽 위 모서리, w,h는 너비·높이, 모두 사진 크기 대비 비율. 사람 머리 위가 잘리지 않게 넉넉히.',
    '출력은 JSON 하나만: {"title":"","blog":[{"type":"p|sub|photo","text":"","n":0}],"tags":[],"cards":[{"n":1,"tag":"","title":"","body":""}],"reel":{"hook":"","lines":[],"outro":""},"ig_caption":"","hashtags":[],"threads":"","yt":{"title":"","shorts_title":"","desc":"","tags":[],"thumb":"","thumb_sub":"","n":1,"lines":[]},"focus":[{"x":0,"y":0,"w":1,"h":1}]}'
  ].join('\n');
  if (a.v === 2) {
    sys += '\n\n' + [
      '[아트 디렉션 — 가장 먼저 사진 전체를 보고 판단하라]',
      'art: 이 사진 묶음으로 어떤 이야기를 해야 사람들이 좋아요·저장·공유·댓글·팔로우를 누를지 정한다. {"story":"이 콘텐츠의 한 줄 이야기(30자 이내)","mood":"cozy|fresh|luxe|vivid|retro|calm 중 하나","look":"none|butter|milk|tasty|fresh|film 중 사진에 가장 어울리는 색감 하나","palette":["사진에서 뽑은 포인트색 #hex","보조색 #hex"],"why":"왜 이렇게 정했는지 40자 이내"}.',
      '  mood 기준: cozy=따뜻한 실내·카페·디저트·나무톤, fresh=밝은 낮·바다·초록·하늘, luxe=호텔·파인다이닝·어두운 고급, vivid=선명한 음식·축제·컬러풀, retro=옛 감성·필름·골목, calm=여백 많은 자연·미니멀.',
      '  look 기준: butter=따뜻한 햇살, milk=부드럽고 밝게, tasty=음식 선명하게, fresh=시원하고 맑게, film=빈티지, none=이미 완성된 사진.',
      '카드 문구는 고급 잡지 에디터처럼: 표지 title은 궁금증 또는 숫자로 끌되 과장 없이(예: "주말에 또 가고 싶은 이유", "창가 자리가 전부인 카페"), 본문 카드는 한 장에 한 가지 포인트, 사람들이 저장해 두고 싶은 정보(분위기·추천 메뉴·꿀팁·가기 좋은 시간)로.',
      'cards의 각 장에 hl(그 장 title 안에 실제로 들어 있는 핵심 단어 1개, title에 없는 말 금지)을 넣어라.',
      'cta: 마지막 장에 쓸 행동 유도 한 문장(22자 이내). 이야기에 맞게: 같이 갈 사람 태그, 저장, 방문 중 가장 자연스러운 것(예: "같이 갈 친구 태그해요", "주말 리스트에 저장").',
      '출력 JSON에 "art":{...}, "cta":"" 를 추가하고 cards 각 항목에 "hl":"" 를 추가하라.'
    ].join('\n');
  }
  var LN = { en: 'English (US)', ja: 'Japanese', 'zh-CN': 'Simplified Chinese', 'zh-TW': 'Traditional Chinese (Taiwan)', es: 'Spanish', pt: 'Portuguese (Brazil)', fr: 'French', de: 'German', id: 'Indonesian', vi: 'Vietnamese', th: 'Thai' };
  var ADX = { en: '#ad / "Gifted" (FTC)', ja: '「PR」「提供」(ステマ規制)', 'zh-CN': '「广告」「合作」', 'zh-TW': '「廣告」「合作」', es: '#publi / #colaboración', pt: '#publi / "recebido"', fr: '#sponsorisé / "Collaboration commerciale"', de: '"Werbung" / "Anzeige"', id: '#ad / #sponsored', vi: '#quangcao / "Được tài trợ"', th: '#โฆษณา / #ได้รับการสนับสนุน' };
  if (LN[a.lang]) {
    sys += '\n\n[LANGUAGE OVERRIDE — highest priority] The user\'s language is ' + LN[a.lang] + '. Write EVERY output field (title, blog, tags, cards, reel, ig_caption, hashtags, threads, yt) natively in ' + LN[a.lang] + ', as a local creator would. Ignore the Korean/Naver specifics above: optimise the blog for Google search instead of Naver; 내돈내산 means "paid for it myself" (say it naturally in that language); for sponsored posts use the local disclosure convention ' + (ADX[a.lang] || '#ad') + ' at the very start of the blog and caption. Character limits above are for Korean: for alphabetic languages allow about 1.8x the characters (card cover title ≤ 36 chars, other card titles ≤ 26, reel lines ≤ 30, yt.thumb ≤ 20, yt.lines ≤ 50). Optimise yt for YouTube search in that language. Hashtags in that language. Same JSON format.';
  }
  if (a.style) sys += '\n\n[사용자 말투 예시 — 문체·어미·이모지 습관을 따라 하되 내용은 베끼지 마라]\n' + String(a.style).slice(0, 3000);
  var info = '장소·상품 이름: ' + String(a.place || '').slice(0, 80) + '\n메모: ' + (String(a.memo || '').slice(0, 500) || '없음') +
    '\n사진 종류: ' + (a.kinds || []).slice(0, n).map(function (k, i) { return '사진' + (i + 1) + '=' + (k === 'video' ? '영상의 한 장면' : '사진'); }).join(', ');
  var content = [{ type: 'text', text: info }];
  imgs.forEach(function (d, i) { content.push({ type: 'text', text: '사진 ' + (i + 1) }); content.push({ type: 'image_url', image_url: { url: d } }); });
  return [{ role: 'system', content: sys }, { role: 'user', content: content }];
}

function snapClean_(r, n) {
  if (!r || !r.title || !r.blog || !r.cards) throw new Error('결과가 비었어요');
  var s = function (x, m) { return String(x == null ? '' : x).slice(0, m || 4000); };
  var blog = (r.blog || []).map(function (b) { return b.type === 'photo' ? { type: 'photo', n: Math.max(1, Math.min(n, parseInt(b.n, 10) || 1)) } : { type: b.type === 'sub' ? 'sub' : 'p', text: s(b.text, 1500) }; });
  var seen = {}; blog.forEach(function (b) { if (b.type === 'photo') seen[b.n] = 1; });
  for (var i = 1; i <= n; i++) if (!seen[i]) blog.push({ type: 'photo', n: i });
  var rl = r.reel || {}, lines = (rl.lines || []).map(function (x) { return s(x, 60); });
  while (lines.length < n) lines.push('');
  return {
    title: s(r.title, 120), blog: blog, tags: (r.tags || []).slice(0, 15).map(function (x) { return s(x, 30); }),
    cards: (r.cards || []).slice(0, 10).map(function (c) { var k = parseInt(c.n, 10); return { n: (k >= 1 && k <= n) ? k : 0, tag: s(c.tag, 24), title: s(c.title, 60), body: s(c.body, 220), hl: s(c.hl, 20) }; }),
    reel: { hook: s(rl.hook, 60), lines: lines.slice(0, n), outro: s(rl.outro, 60) },
    focus: (function () { var f = r.focus || [], out = []; for (var i = 0; i < n; i++) { var o = f[i] || {}, c = function (v, d) { v = parseFloat(v); return isNaN(v) ? d : Math.max(0, Math.min(1, v)); }; var x = c(o.x, 0), y = c(o.y, 0), w = c(o.w, 1), h = c(o.h, 1); out.push({ x: x, y: y, w: Math.max(0.05, Math.min(1 - x, w)), h: Math.max(0.05, Math.min(1 - y, h)) }); } return out; })(),
    yt: (function () { var y = r.yt || {}, k = parseInt(y.n, 10), ln = (y.lines || []).map(function (x) { return s(x, 90); }); while (ln.length < n) ln.push(''); return { title: s(y.title, 100) || s(r.title, 100), shorts_title: s(y.shorts_title, 100), desc: s(y.desc, 4500), tags: (y.tags || []).slice(0, 20).map(function (x) { return s(x, 40); }), thumb: s(y.thumb, 40), thumb_sub: s(y.thumb_sub, 60), n: (k >= 1 && k <= n) ? k : 1, lines: ln.slice(0, n) }; })(),
    art: (function () { var t = r.art || {}, M = ['cozy', 'fresh', 'luxe', 'vivid', 'retro', 'calm'], L = ['none', 'butter', 'milk', 'tasty', 'fresh', 'film'], hx = /^#[0-9a-fA-F]{6}$/; return { story: s(t.story, 80), mood: M.indexOf(t.mood) >= 0 ? t.mood : '', look: L.indexOf(t.look) >= 0 ? t.look : '', palette: (t.palette || []).filter(function (c) { return hx.test(String(c)); }).slice(0, 2), why: s(t.why, 100) }; })(),
    cta: s(r.cta, 60),
    ig_caption: s(r.ig_caption, 2000), hashtags: (r.hashtags || []).slice(0, 25).map(function (x) { return s(x, 30); }), threads: s(r.threads, 500)
  };
}

var SNAP_COST = 0;
/** AI 호출 (사용 비용도 받아서 기록) */
function snapLlm_(model, messages) {
  var r = UrlFetchApp.fetch(API_BASE + '/chat/completions', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + key_() },
    payload: JSON.stringify({ model: model, messages: messages, max_tokens: 9000, temperature: 0.8, usage: { include: true } })
  });
  var code = r.getResponseCode(), j;
  try { j = JSON.parse(r.getContentText()); } catch (e) { throw new Error('HTTP ' + code); }
  if (code !== 200 || j.error) throw new Error((j.error && j.error.message) || ('HTTP ' + code));
  if (j.usage && j.usage.cost) SNAP_COST += Number(j.usage.cost) || 0;
  return ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim();
}
