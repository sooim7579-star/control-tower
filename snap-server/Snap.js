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
    var tok = String(b.tok || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 64), owner = uid, acct = null;
    if (tok) { acct = snapSession_(tok); if (!acct) return snapOut_({ error: '로그인이 만료됐어요. 다시 로그인해 주세요.', relogin: true }); owner = acct; }
    if (b.fn === 'credits') out = { credits: snapUser_(owner).left, acct: acct ? { id: acct } : null };
    else if (b.fn === 'generate') out = snapGenerate_(owner, a);
    else if (b.fn === 'shorts') out = snapShorts_(owner, a);
    else if (b.fn === 'shortsLog') out = snapShortsLog_(owner, a);
    else if (b.fn === 'week') out = snapWeek_(owner, a);
    else if (b.fn === 'weekDay') out = snapWeekDay_(owner, a);
    else if (b.fn === 'shopGet') out = snapShopGet_(owner);
    else if (b.fn === 'shopSave') out = snapShopSave_(owner, a);
    else if (b.fn === 'loginStart') out = snapLoginStart_(a);
    else if (b.fn === 'loginVerify') out = snapLoginVerify_(uid, a);
    else if (b.fn === 'loginGoogle') out = snapLoginGoogle_(uid, a);
    else if (b.fn === 'logout') out = snapLogout_(tok);
    else if (b.fn === 'workList') out = snapWorkList_(owner);
    else if (b.fn === 'workGet') out = snapWorkGet_(owner, a);
    else if (b.fn === 'workMedia') out = snapWorkMedia_(owner, a);
    else if (b.fn === 'workPut') out = snapWorkPut_(owner, a);
    else if (b.fn === 'workDel') out = snapWorkDel_(owner, a);
    else if (b.fn === 'workImport') out = snapWorkImport_(owner, acct, a);
    else if (b.fn === 'payCredit') out = snapPayCredit_(a);
    else if (b.fn === 'rcCredit') out = snapRcCredit_(a);
    else if (b.fn === 'myInfo') out = snapMyInfo_(owner, acct);
    else if (b.fn === 'subCancel') out = snapSubCancel_(owner, acct, a);
    else if (b.fn === 'acctDelete') out = snapAcctDelete_(owner, acct, tok);
    else if (b.fn === 'refundReq') out = snapRefundReq_(owner, acct, a);
    else throw new Error('허용되지 않은 요청이에요.');
  } catch (err) {
    out = { error: String((err && err.message) || err) };
  }
  return snapOut_(out);
}
function snapOut_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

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
  var wid = snapWorkCreate_(uid, a, res, imgs);
  return { credits: u.left, result: res, work: wid };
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
    shop: '가게 주인이 직접 올리는 자기 홍보 글이라 따로 광고 표기는 필요 없다.',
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
  var LN = { en: 'English (US)', ja: 'Japanese', 'zh-CN': 'Simplified Chinese', 'zh-TW': 'Traditional Chinese (Taiwan)', es: 'Spanish', pt: 'Portuguese (Brazil)', fr: 'French', de: 'German', id: 'Indonesian', vi: 'Vietnamese', th: 'Thai' };
  var ADX = { en: '#ad / "Gifted" (FTC)', ja: '「PR」「提供」(ステマ規制)', 'zh-CN': '「广告」「合作」', 'zh-TW': '「廣告」「合作」', es: '#publi / #colaboración', pt: '#publi / "recebido"', fr: '#sponsorisé / "Collaboration commerciale"', de: '"Werbung" / "Anzeige"', id: '#ad / #sponsored', vi: '#quangcao / "Được tài trợ"', th: '#โฆษณา / #ได้รับการสนับสนุน' };
  if (LN[a.lang]) {
    sys += '\n\n[LANGUAGE OVERRIDE — highest priority] The user\'s language is ' + LN[a.lang] + '. Write EVERY output field (title, blog, tags, cards, reel, ig_caption, hashtags, threads) natively in ' + LN[a.lang] + ', as a local creator would. Ignore the Korean/Naver specifics above: optimise the blog for Google search instead of Naver; 내돈내산 means "paid for it myself" (say it naturally in that language); for sponsored posts use the local disclosure convention ' + (ADX[a.lang] || '#ad') + ' at the very start of the blog and caption. Character limits above are for Korean: for alphabetic languages allow about 1.8x the characters (card cover title ≤ 36 chars, other card titles ≤ 26, reel lines ≤ 30). Hashtags in that language. Same JSON format.';
  }
  if (a.style) sys += '\n\n[사용자 말투 예시 — 문체·어미·이모지 습관을 따라 하되 내용은 베끼지 마라]\n' + String(a.style).slice(0, 3000);
  var shopInfo = (typeof snapShopInfo_ === 'function') ? snapShopInfo_(a.shop) : '';
  var info = '장소·상품 이름: ' + String(a.place || '').slice(0, 80) + '\n메모: ' + (String(a.memo || '').slice(0, 500) || '없음') + (shopInfo ? '\n\n' + shopInfo : '') +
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

/* =====================================================================
 * 계정·작업함 (2026-12-10)
 * - 로그인 전: 브라우저 번호(uid)로 작업물·횟수 보관
 * - 로그인(이메일 6자리 번호): 그 uid의 작업물·횟수를 계정으로 한 번만 합침
 * - 작업물: 드라이브 '워나스타 작업함(서버용)' 폴더 + 시트 '작업함' 목록, 30일 뒤 자동 삭제
 * ===================================================================== */
var SNAP_KEEP_DAYS = 30;
var SNAP_MAIL_DAY = 300;

function snapAcctId_(email) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'ws:' + email);
  return 'a' + d.slice(0, 12).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function snapSheet_(name, head) {
  var ss = snapSS_(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); }
  return sh;
}
function snapEmail_(e) {
  e = String(e || '').trim().toLowerCase();
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(e)) throw new Error('이메일 주소를 다시 확인해 주세요.');
  return e;
}
function snapMask_(e) { var p = e.split('@'); return p[0].slice(0, 2) + '***@' + p[1]; }

/** 로그인 1단계: 번호 메일 보내기 */
function snapLoginStart_(a) {
  var email = snapEmail_(a.email), c = CacheService.getScriptCache(), k = 'lc_' + snapAcctId_(email);
  var prev = c.get(k + '_t');
  if (prev) throw new Error('방금 보냈어요. 1분 뒤에 다시 눌러 주세요.');
  var p = props_(), dk = 'SNAP_MAIL_' + today_(), n = Number(p.getProperty(dk) || 0);
  if (n >= SNAP_MAIL_DAY) throw new Error('오늘은 로그인 메일을 더 보낼 수 없어요. 내일 다시 시도해 주세요.');
  var code = String(Math.floor(100000 + Math.random() * 900000));
  c.put(k, JSON.stringify({ code: code, tries: 0 }), 600);
  c.put(k + '_t', '1', 60);
  p.setProperty(dk, String(n + 1));
  var ko = String(a.lang || 'ko') === 'ko';
  GmailApp.sendEmail(email,
    ko ? '[워나스타] 로그인 번호 ' + code : '[WannaStar] Your login code ' + code,
    ko ? '워나스타 로그인 번호: ' + code + '\n\n10분 안에 화면에 넣어 주세요. 직접 요청하지 않았다면 이 메일은 무시해 주세요.'
       : 'Your WannaStar login code: ' + code + '\n\nEnter it within 10 minutes. If you did not ask for this, ignore this email.',
    { name: ko ? '워나스타' : 'WannaStar' });
  return { sent: true, to: snapMask_(email) };
}

/** 로그인 2단계: 번호 확인 → 세션 + 브라우저 번호 합치기 */
function snapLoginVerify_(uid, a) {
  var email = snapEmail_(a.email), aid = snapAcctId_(email), c = CacheService.getScriptCache(), k = 'lc_' + aid;
  var s = c.get(k); if (!s) throw new Error('번호가 만료됐어요. 다시 받아 주세요.');
  s = JSON.parse(s);
  if (String(a.code || '').replace(/\D/g, '') !== s.code) {
    s.tries++; if (s.tries >= 5) c.remove(k); else c.put(k, JSON.stringify(s), 600);
    throw new Error('번호가 맞지 않아요. 다시 확인해 주세요.');
  }
  c.remove(k);
  return snapLoginDone_(uid, email);
}

/** 구글 로그인: 구글이 준 ID 토큰을 구글에 직접 확인 → 같은 이메일이면 같은 계정 */
var SNAP_GOOGLE_CLIENT = '1007800123012-l30f2bmqijqs6vtqcaoa4ugca10kf20k.apps.googleusercontent.com';
function snapLoginGoogle_(uid, a) {
  var t = String(a.credential || '');
  if (!/^[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+$/.test(t) || t.length > 4000) throw new Error('구글 로그인을 다시 시도해 주세요.');
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(t), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('구글 로그인 확인에 실패했어요. 다시 시도해 주세요.');
  var j = JSON.parse(r.getContentText());
  if (j.aud !== SNAP_GOOGLE_CLIENT) throw new Error('구글 로그인 확인에 실패했어요.');
  if (j.iss !== 'accounts.google.com' && j.iss !== 'https://accounts.google.com') throw new Error('구글 로그인 확인에 실패했어요.');
  if (Number(j.exp || 0) * 1000 < Date.now()) throw new Error('구글 로그인이 만료됐어요. 다시 시도해 주세요.');
  if (String(j.email_verified) !== 'true') throw new Error('구글 계정 이메일 확인이 안 됐어요.');
  return snapLoginDone_(uid, snapEmail_(j.email));
}

/** 로그인 마무리(이메일 번호·구글 공통): 계정 찾기/만들기 → 브라우저 번호 합치기 → 세션 */
function snapLoginDone_(uid, email) {
  var aid = snapAcctId_(email);
  var acc = snapSheet_('계정', ['계정ID', '이메일', '가입', '마지막로그인', '합친기기']);
  var f = acc.createTextFinder(aid).matchEntireCell(true).findNext(), row;
  if (f) { row = f.getRow(); acc.getRange(row, 4).setValue(now_()); }
  else { acc.appendRow([aid, email, now_(), now_(), '']); row = acc.getLastRow(); }
  var merged = snapMerge_(uid, aid, acc, row);
  if (typeof snapShopMerge_ === 'function' && uid !== aid) snapShopMerge_(uid, aid);
  var tok = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  snapSheet_('세션', ['토큰', '계정ID', '만든시각']).appendRow([tok, aid, now_()]);
  return { tok: tok, acct: { id: aid, email: snapMask_(email) }, credits: snapUser_(aid).left, merged: merged };
}

/** 브라우저 번호(uid) → 계정(aid): 횟수·작업물을 한 번만 옮김 */
function snapMerge_(uid, aid, acc, row) {
  if (!uid || uid === aid) return { works: 0, credits: 0 };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var done = String(acc.getRange(row, 5).getValue() || '');
    var list = done ? done.split(',') : [];
    var u = snapUser_(uid), memo = String(u.sh.getRange(u.row, 7).getValue() || '');
    var movedCredits = 0;
    if (memo.indexOf('합침→') < 0) {
      var t = snapUser_(aid);
      t.freeUsed = Math.max(t.freeUsed, u.freeUsed);
      t.paid += u.paid; movedCredits = u.paid;
      t.total += u.total;
      t.sh.getRange(t.row, 3, 1, 3).setValues([[t.freeUsed, t.paid, t.total]]);
      u.sh.getRange(u.row, 3, 1, 2).setValues([[SNAP_FREE, 0]]);
      u.sh.getRange(u.row, 7).setValue((memo ? memo + ' / ' : '') + '합침→' + aid);
    }
    // 작업물은 매번 옮김(로그인 전 새로 만든 것까지)
    var ws = snapSheet_('작업함', ['작업ID', '주인', '만든시각', '제목', '정보', '썸네일', '파일', '상태']);
    var n = ws.getLastRow(), moved = 0;
    if (n > 1) {
      var own = ws.getRange(2, 2, n - 1, 1).getValues();
      for (var i = 0; i < own.length; i++) if (own[i][0] === uid) { ws.getRange(i + 2, 2).setValue(aid); moved++; }
    }
    if (list.indexOf(uid) < 0) { list.push(uid); acc.getRange(row, 5).setValue(list.join(',')); }
    return { works: moved, credits: movedCredits };
  } finally { lock.releaseLock(); }
}

function snapSession_(tok) {
  if (!tok) return null;
  var c = CacheService.getScriptCache(), hit = c.get('ss_' + tok);
  if (hit) return hit;
  var sh = snapSheet_('세션', ['토큰', '계정ID', '만든시각']);
  var f = sh.createTextFinder(tok).matchEntireCell(true).findNext();
  if (!f) return null;
  var aid = String(sh.getRange(f.getRow(), 2).getValue());
  c.put('ss_' + tok, aid, 21600);
  return aid;
}
function snapLogout_(tok) {
  var sh = snapSheet_('세션', ['토큰', '계정ID', '만든시각']);
  var f = sh.createTextFinder(tok).matchEntireCell(true).findNext();
  if (f) sh.deleteRow(f.getRow());
  CacheService.getScriptCache().remove('ss_' + tok);
  return { ok: true };
}

/* ---------- 작업함 ---------- */
function snapFolder_() {
  var p = props_(), id = p.getProperty('SNAP_WORKS_DIR'), f = null;
  if (id) { try { f = DriveApp.getFolderById(id); } catch (e) { f = null; } }
  if (!f) { f = DriveApp.createFolder('워나스타 작업함 (서버용, 지우지 마세요)'); p.setProperty('SNAP_WORKS_DIR', f.getId()); }
  return f;
}
function snapWorks_() { return snapSheet_('작업함', ['작업ID', '주인', '만든시각', '제목', '정보', '썸네일', '파일', '상태']); }
function snapWorkRow_(owner, id) {
  var ws = snapWorks_(), f = ws.createTextFinder(String(id)).matchEntireCell(true).findNext();
  if (!f || f.getColumn() !== 1) throw new Error('작업을 찾지 못했어요.');
  var r = f.getRow(), v = ws.getRange(r, 1, 1, 8).getValues()[0];
  if (v[1] !== owner) throw new Error('작업을 찾지 못했어요.');
  return { ws: ws, row: r, v: v };
}

/** 만들기 성공 직후 서버가 바로 보관(AI 결과 + AI에 보낸 사진) */
function snapWorkCreate_(owner, a, res, imgs) {
  try {
    var id = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var meta = { v: 1, result: res, opts: { use: a.use, tone: a.tone, ad: a.ad, place: a.place, memo: a.memo, lang: a.lang, style: a.style }, kinds: a.kinds || [], low: imgs };
    var file = snapFolder_().createFile(id + '.json', JSON.stringify(meta), 'application/json');
    var info = { use: a.use, place: String(a.place || '').slice(0, 60), n: imgs.length, cards: (res.cards || []).length, dev: String(a.dev || '').slice(0, 10) };
    snapWorks_().appendRow([id, owner, now_(), String(res.title || a.place || '').slice(0, 80), JSON.stringify(info), '', JSON.stringify({ meta: file.getId(), m: {} }), '완료']);
    return id;
  } catch (e) { return ''; }
}

/** 화면에 남아 있는 결과를 작업함에 넣기 (로그인한 계정만) */
function snapWorkImport_(owner, acct, a) {
  if (!acct) throw new Error('로그인 후 저장할 수 있어요.');
  var res = a.result;
  if (!res || typeof res !== 'object' || !res.title) throw new Error('저장할 결과가 없어요.');
  if (JSON.stringify(res).length > 200000) throw new Error('결과가 너무 커요.');
  var low = (a.low || []).slice(0, 20).filter(function (u) { return typeof u === 'string' && /^data:image\/jpeg;base64,/.test(u) && u.length < 600000; });
  var o = a.opts || {};
  var id = snapWorkCreate_(owner, { use: o.use, tone: o.tone, ad: o.ad, place: o.place, memo: o.memo, lang: o.lang, style: o.style, kinds: low.map(function () { return 'image'; }), dev: 'import' }, res, low);
  if (!id) throw new Error('저장하지 못했어요.');
  return { id: id };
}

/** 화질 좋은 사진·영상·썸네일 덧붙이기 (한 번에 하나) */
function snapWorkPut_(owner, a) {
  var w = snapWorkRow_(owner, a.id), files = JSON.parse(w.v[6] || '{}');
  var b64 = String(a.b64 || ''), type = String(a.type || '');
  if (a.kind === 'thumb') {
    if (b64.length > 40000) throw new Error('썸네일이 너무 커요.');
    w.ws.getRange(w.row, 6).setValue(b64); return { ok: true };
  }
  if (!/^(image\/(jpeg|png|webp)|video\/(mp4|webm|quicktime))$/.test(type)) throw new Error('보관할 수 없는 파일이에요.');
  if (b64.length > 40 * 1024 * 1024) throw new Error('파일이 너무 커서 보관하지 못했어요.');
  var i = Math.max(0, Math.min(19, Number(a.i) || 0));
  var blob = Utilities.newBlob(Utilities.base64Decode(b64), type, a.id + '_' + i + '.' + type.split('/')[1]);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    w = snapWorkRow_(owner, a.id); files = JSON.parse(w.v[6] || '{}'); files.m = files.m || {};
    if (files.m[i]) { try { DriveApp.getFileById(files.m[i]).setTrashed(true); } catch (e) {} }
    files.m[i] = snapFolder_().createFile(blob).getId();
    w.ws.getRange(w.row, 7).setValue(JSON.stringify(files));
  } finally { lock.releaseLock(); }
  return { ok: true };
}

function snapWorkList_(owner) {
  var ws = snapWorks_(), n = ws.getLastRow(), out = [];
  if (n < 2) return { works: [] };
  var v = ws.getRange(2, 1, n - 1, 8).getValues();
  for (var i = v.length - 1; i >= 0 && out.length < 60; i--) {
    if (v[i][1] !== owner || v[i][7] !== '완료') continue;
    var info = {}; try { info = JSON.parse(v[i][4] || '{}'); } catch (e) {}
    out.push({ id: v[i][0], t: v[i][2] instanceof Date ? v[i][2].getTime() : 0, title: v[i][3], info: info, thumb: v[i][5] || '' });
  }
  return { works: out };
}

function snapWorkGet_(owner, a) {
  var w = snapWorkRow_(owner, a.id), files = JSON.parse(w.v[6] || '{}');
  var meta = JSON.parse(DriveApp.getFileById(files.meta).getBlob().getDataAsString());
  var hq = Object.keys(files.m || {}).map(Number);
  return { id: a.id, meta: meta, hq: hq };
}
function snapWorkMedia_(owner, a) {
  var w = snapWorkRow_(owner, a.id), files = JSON.parse(w.v[6] || '{}'), fid = (files.m || {})[Number(a.i)];
  if (!fid) throw new Error('파일이 없어요.');
  var b = DriveApp.getFileById(fid).getBlob();
  return { type: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
}
function snapWorkDel_(owner, a) {
  var w = snapWorkRow_(owner, a.id), files = JSON.parse(w.v[6] || '{}');
  [files.meta].concat(Object.keys(files.m || {}).map(function (k) { return files.m[k]; })).forEach(function (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} });
  w.ws.deleteRow(w.row);
  return { ok: true };
}

/** 매일 새벽: 30일 지난 작업 지우기 */
function snapCleanupWorks() {
  var ws = snapWorks_(), n = ws.getLastRow(); if (n < 2) return 0;
  var v = ws.getRange(2, 1, n - 1, 8).getValues(), cut = Date.now() - SNAP_KEEP_DAYS * 864e5, del = 0;
  for (var i = v.length - 1; i >= 0; i--) {
    var t = v[i][2] instanceof Date ? v[i][2].getTime() : 0;
    if (t && t < cut) {
      var files = {}; try { files = JSON.parse(v[i][6] || '{}'); } catch (e) {}
      [files.meta].concat(Object.keys(files.m || {}).map(function (k) { return files.m[k]; })).forEach(function (id) { if (id) try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} });
      ws.deleteRow(i + 2); del++;
    }
  }
  try { snapPruneLogs_(); } catch (e) {}
  return del;
}

/** 개인정보처리방침 3번: 생성기록 1년, 로그인 안 한 이용 번호는 마지막 이용 후 1년 */
function snapPruneLogs_() {
  var ss = snapSS_(), cut = Date.now() - 365 * 864e5;
  var g = ss.getSheetByName('생성기록'), n = g ? g.getLastRow() : 0;
  if (n > 1) {
    var t = g.getRange(2, 1, n - 1, 1).getValues(), k = 0;
    while (k < t.length && t[k][0] instanceof Date && t[k][0].getTime() < cut) k++;
    if (k) g.deleteRows(2, k);
  }
  var acc = {}, a = ss.getSheetByName('계정'), an = a ? a.getLastRow() : 0;
  if (an > 1) a.getRange(2, 1, an - 1, 1).getValues().forEach(function (r) { acc[r[0]] = 1; });
  var cu = ss.getSheetByName('고객'), cn = cu ? cu.getLastRow() : 0;
  if (cn > 1) {
    var v = cu.getRange(2, 1, cn - 1, 6).getValues();
    for (var i = v.length - 1; i >= 0; i--) {
      var last = v[i][5] instanceof Date ? v[i][5] : (v[i][1] instanceof Date ? v[i][1] : null);
      if (!acc[v[i][0]] && last && last.getTime() < cut) cu.deleteRow(i + 2);
    }
  }
}

/** 대표님이 편집기에서 한 번 실행: 드라이브·메일 허용 + 매일 정리 예약 */
function snapSetupWorks() {
  snapFolder_();
  snapWorks_(); snapSheet_('계정', ['계정ID', '이메일', '가입', '마지막로그인', '합친기기']); snapSheet_('세션', ['토큰', '계정ID', '만든시각']);
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'snapCleanupWorks'; }))
    ScriptApp.newTrigger('snapCleanupWorks').timeBased().everyDays(1).atHour(4).create();
  return 'ok';
}

/* ---------- 결제 → 이용권 (페이앱 결제통보를 Make가 받아 여기로 전달) ---------- */
var SNAP_PLANS = {
  s10: { n: 10, krw: 4900, usd: 3.99, rc: 'pri_01m9g3hy1svpfca3hgztnzzd80' },
  s30: { n: 30, krw: 12900, usd: 9.99, rc: 'pri_01m9g3kd7pz00hnq79yjf9djct' },
  s100: { n: 100, krw: 34900, usd: 26.99, rc: 'pri_01m9g3m5ang52d9bg12ahbxw7b' },
  m30: { n: 30, krw: 9900, usd: 7.99, rc: 'pri_01m9g3mv5v2e8b91nc2p86xbr6' }
};
/* 국내 페이앱 (Make 시나리오 9101112가 보냄) */
function snapPayCredit_(a) {
  var sec = props_().getProperty('SNAP_PAY_SECRET');
  if (!sec || String(a.secret || '') !== sec) throw new Error('허용되지 않은 요청이에요.');
  var plan = SNAP_PLANS[String(a.plan || '')], owner = String(a.owner || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  var mul = String(a.mul_no || '').replace(/\D/g, ''), price = Number(a.price) || 0, cancel = a.cancel === true || a.cancel === 'true';
  if (!plan || owner.length < 8 || !mul) throw new Error('결제 정보가 올바르지 않아요.');
  if (price !== plan.krw) throw new Error('결제 금액이 상품 가격과 달라요.');
  var rebill = String(a.rebill_no || '').replace(/\D/g, '').slice(0, 30), ptype = String(a.pay_type || '').replace(/\D/g, '').slice(0, 3);
  var r = snapApplyCredit_(mul, owner, String(a.plan), price, cancel, false, { rebill: rebill, ptype: ptype });
  if (rebill && !cancel && !r.dup) snapSubNote_(rebill, owner, String(a.plan), price);
  return r;
}
/* 해외 Paddle → RevenueCat 웹훅 (Make가 비밀값 확인 후 보냄). 상품 id로 워나스타 것만 골라 충전, 나의 쉼 결제는 무시 */
function snapRcCredit_(a) {
  var sec = props_().getProperty('SNAP_PAY_SECRET');
  if (!sec || String(a.secret || '') !== sec) throw new Error('허용되지 않은 요청이에요.');
  var pid = String(a.product_id || ''), planId = '';
  for (var k in SNAP_PLANS) if (pid === SNAP_PLANS[k].rc || pid === 'ws_' + k || pid.indexOf('ws_' + k + ':') === 0) planId = k;
  if (!planId) return { ok: true, skip: 'not wannastar' };
  if (String(a.environment || '') !== 'PRODUCTION') return { ok: true, skip: 'sandbox' };
  var store = String(a.store || ''), via = store === 'APP_STORE' ? 'apple' : store === 'PLAY_STORE' ? 'google' : 'paddle';
  var owner = String(a.app_user_id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  var txn = String(a.transaction_id || '').replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 80);
  var otx = String(a.original_transaction_id || '').replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 80) || txn;
  var subId = planId === 'm30' && via !== 'paddle' ? via + ':' + otx : '';
  var type = String(a.type || ''), cancel;
  if (type === 'INITIAL_PURCHASE' || type === 'NON_RENEWING_PURCHASE' || type === 'RENEWAL') cancel = false;
  else if (type === 'CANCELLATION' && String(a.cancel_reason || '') === 'CUSTOMER_SUPPORT') cancel = true; // 환불
  else {
    // 스토어 구독 상태만 바꿈: 자동 갱신 끔=해지요청, 다시 켬=이용 중, 만료=해지
    if (subId && owner.length >= 8) {
      var st = type === 'CANCELLATION' ? '해지요청' : type === 'UNCANCELLATION' ? '이용 중' : type === 'EXPIRATION' ? '해지' : '';
      if (st) snapSubState_(subId, st);
    }
    return { ok: true, skip: type };
  }
  if (owner.length < 8 || !txn) throw new Error('결제 정보가 올바르지 않아요.');
  var price = Math.abs(Number(a.price_in_purchased_currency) || 0) + ' ' + String(a.currency || '').slice(0, 3);
  var r = snapApplyCredit_('rc:' + txn, owner, planId, price, cancel, true, { ptype: via, rebill: subId });
  if (subId && !cancel && !r.dup) snapSubNote_(subId, owner, planId, price);
  return r;
}
function snapSubState_(no, st) {
  var sh = snapSubSheet_(), f = sh.createTextFinder(no).matchEntireCell(true).findNext();
  if (!f) return;
  sh.getRange(f.getRow(), 8).setValue(st);
  if (st === '해지') sh.getRange(f.getRow(), 9).setValue(now_());
}
/* 결제번호 하나당 한 번만 충전·취소 (같은 알림이 여러 번 와도 안전) */
function snapApplyCredit_(id, owner, planId, price, cancel, needCharge, ex) {
  var plan = SNAP_PLANS[planId]; ex = ex || {};
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = snapPaySheet_();
    var key = id + (cancel ? '-취소' : '');
    if (sh.createTextFinder(key).matchEntireCell(true).findNext()) return { ok: true, dup: true };
    if (cancel && needCharge && !sh.createTextFinder(id).matchEntireCell(true).findNext()) return { ok: true, skip: 'no charge' };
    var u = snapUser_(owner);
    u.paid = cancel ? Math.max(0, u.paid - plan.n) : u.paid + plan.n;
    u.sh.getRange(u.row, 4).setValue(u.paid);
    sh.appendRow([now_(), key, owner, planId, price, cancel ? -plan.n : plan.n, cancel ? '취소' : '충전', ex.ptype || (needCharge ? 'paddle' : ''), ex.rebill || '']);
    return { ok: true, credits: Math.max(0, SNAP_FREE - u.freeUsed) + u.paid };
  } finally { lock.releaseLock(); }
}

function snapPaySheet_() {
  var sh = snapSheet_('결제', ['시각', '결제번호', '주인', '상품', '금액', '횟수', '상태', '수단', '정기결제번호']);
  if (!sh.getRange(1, 8).getValue()) sh.getRange(1, 8, 1, 2).setValues([['수단', '정기결제번호']]);
  return sh;
}
function snapSubSheet_() { return snapSheet_('구독', ['정기결제번호', '주인', '상품', '금액', '시작', '결제일', '마지막결제', '상태', '해지시각']); }
/* 정기결제 첫 결제·매달 결제 때 구독 줄 만들기/갱신 */
function snapSubNote_(rebill, owner, planId, price) {
  var sh = snapSubSheet_(), f = sh.createTextFinder(rebill).matchEntireCell(true).findNext(), d = new Date();
  if (f) { sh.getRange(f.getRow(), 7).setValue(now_()); if (sh.getRange(f.getRow(), 8).getValue() !== '해지') sh.getRange(f.getRow(), 8).setValue('이용 중'); }
  else sh.appendRow([rebill, owner, planId, price, now_(), d.getDate() > 28 ? 31 : d.getDate(), now_(), '이용 중', '']);
}
function snapTime_(v) { return v instanceof Date ? v.getTime() : (v ? new Date(v).getTime() || 0 : 0); }
var SNAP_PTYPE = { '1': 'card', '2': 'phone', '6': 'bank', '7': 'vbank', '15': 'kakaopay', '16': 'naverpay', '17': 'card', '21': 'smilepay', '22': 'wechat', '23': 'applepay', '24': 'myaccount', '25': 'tosspay', '26': 'nana' };
/* 마이페이지: 남은 횟수·구독·결제 내역·개인정보 */
function snapMyInfo_(owner, acct) {
  if (!acct) throw new Error('로그인해 주세요.');
  var u = snapUser_(owner), email = '';
  var acc = snapSheet_('계정', ['계정ID', '이메일', '가입', '마지막로그인', '합친기기']), f = acc.createTextFinder(acct).matchEntireCell(true).findNext();
  var joined = 0; if (f) { var av = acc.getRange(f.getRow(), 1, 1, 3).getValues()[0]; email = String(av[1]); joined = snapTime_(av[2]); }
  var pays = [], sh = snapPaySheet_(), n = sh.getLastRow();
  if (n > 1) {
    var v = sh.getRange(2, 1, n - 1, 9).getValues();
    for (var i = v.length - 1; i >= 0 && pays.length < 50; i--) if (v[i][2] === owner) {
      var id = String(v[i][1]);
      pays.push({ id: id, t: snapTime_(v[i][0]), no: id.indexOf('rc:') === 0 ? '' : id.replace(/-취소$/, ''), plan: v[i][3], price: String(v[i][4]), n: Number(v[i][5]) || 0, state: v[i][6], via: SNAP_PTYPE[String(v[i][7])] || (/^(apple|google|paddle)$/.test(String(v[i][7])) ? String(v[i][7]) : '') || (id.indexOf('rc:') === 0 ? 'paddle' : ''), sub: !!v[i][8] });
    }
  }
  var rq = snapRefundMap_(owner);
  pays.forEach(function (p) { p.rq = rq[p.id] || ''; });
  var subs = [], ss = snapSubSheet_(), m = ss.getLastRow();
  if (m > 1) {
    var sv = ss.getRange(2, 1, m - 1, 9).getValues();
    for (var j = 0; j < sv.length; j++) if (sv[j][1] === owner) subs.push({ via: (/^(apple|google):/.exec(String(sv[j][0])) || [, 'payapp'])[1], no: String(sv[j][0]), plan: sv[j][2], price: String(sv[j][3]), start: snapTime_(sv[j][4]), day: Number(sv[j][5]) || 0, last: snapTime_(sv[j][6]), state: sv[j][7], end: snapTime_(sv[j][8]) });
  }
  var works = 0, ws = snapWorks_(), k = ws.getLastRow();
  if (k > 1) ws.getRange(2, 2, k - 1, 1).getValues().forEach(function (r) { if (r[0] === owner) works++; });
  return { email: email, joined: joined, free: Math.max(0, SNAP_FREE - u.freeUsed), paid: u.paid, left: u.left, pays: pays, subs: subs, works: works };
}
/* 환불 요청: 자동 환불은 하지 않고 '환불요청' 시트에 기록 + 운영자 메일. 운영자가 사유를 보고 처리 */
var SNAP_RF_REASON = { err: '오류로 만들기가 안 됨', nocredit: '결제는 됐는데 횟수가 안 들어옴', dup: '중복 결제', diff: '안내와 다른 서비스', change: '단순 변심(7일 안 쓰지 않은 횟수)', etc: '기타' };
function snapRefundSheet_() { return snapSheet_('환불요청', ['시각', '계정', '결제번호', '상품', '금액', '남은 횟수', '사유', '상세', '상태', '주인']); }
function snapRefundMap_(owner) {
  var sh = snapRefundSheet_(), n = sh.getLastRow(), m = {};
  if (n > 1) sh.getRange(2, 1, n - 1, 10).getValues().forEach(function (r) { if (r[9] === owner) m[String(r[2])] = String(r[8] || '접수'); });
  return m;
}
function snapRefundReq_(owner, acct, a) {
  if (!acct) throw new Error('로그인해 주세요.');
  var id = String(a.id || '').slice(0, 80), why = SNAP_RF_REASON[a.reason], detail = String(a.detail || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 500);
  if (!id || !why) throw new Error('환불 사유를 골라 주세요.');
  if ((a.reason === 'etc' || a.reason === 'err') && detail.length < 2) throw new Error('자세한 내용을 적어 주세요.');
  var sh = snapPaySheet_(), f = sh.createTextFinder(id).matchEntireCell(true).findNext();
  if (!f || f.getColumn() !== 2) throw new Error('결제를 찾지 못했어요.');
  var row = sh.getRange(f.getRow(), 1, 1, 9).getValues()[0];
  if (row[2] !== owner) throw new Error('내 결제가 아니에요.');
  if (String(row[6]) === '취소') throw new Error('이미 취소된 결제예요.');
  if (snapRefundMap_(owner)[id]) throw new Error('이미 환불 요청을 받았어요.');
  var u = snapUser_(owner), acc = snapSheet_('계정', ['계정ID', '이메일', '가입', '마지막로그인', '합친기기']), af = acc.createTextFinder(acct).matchEntireCell(true).findNext();
  var email = af ? String(acc.getRange(af.getRow(), 2).getValue()) : '';
  snapRefundSheet_().appendRow([now_(), email || acct, id, row[3], row[4], u.left, why, detail, '접수', owner]);
  try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), '[워나스타] 환불 요청 ' + id, '결제번호 ' + id + '\n상품 ' + row[3] + ' · 금액 ' + row[4] + ' · 결제 ' + row[0] + '\n계정 ' + (email || acct) + ' · 지금 남은 횟수 ' + u.left + '\n사유: ' + why + (detail ? '\n상세: ' + detail : '') + '\n\n시트 \'환불요청\'에서 확인 후 처리해 주세요. 자동 환불은 하지 않았어요.'); } catch (e) {}
  return { ok: true };
}
/* 구독 해지: 페이앱 정기결제 해지(연동 KEY가 있으면 바로), 없으면 해지 요청으로 표시하고 운영자에게 메일 */
function snapSubCancel_(owner, acct, a) {
  if (!acct) throw new Error('로그인해 주세요.');
  if (/^(apple|google):/.test(String(a.no || ''))) throw new Error('앱스토어·구글 플레이 구독은 스토어에서 해지해 주세요.');
  var no = String(a.no || '').replace(/\D/g, ''), sh = snapSubSheet_(), f = no && sh.createTextFinder(no).matchEntireCell(true).findNext();
  if (!f || sh.getRange(f.getRow(), 2).getValue() !== owner) throw new Error('구독 정보를 찾지 못했어요.');
  var row = f.getRow(), st = sh.getRange(row, 8).getValue();
  if (st === '해지') return { ok: true, state: '해지' };
  var pp = props_(), key = pp.getProperty('PAYAPP_LINKKEY'), rk = pp.getProperty('PAYAPP_REQKEY'), done = false, msg = '';
  if (key && rk) {
    var rd = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHHmmss');
    var hash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'aprilsoom' + rd + rk, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
    var r = UrlFetchApp.fetch('https://api.payapp.kr/oapi/apiLoad.html', { method: 'post', muteHttpExceptions: true, payload: { cmd: 'rebillCancel', userid: 'aprilsoom', linkkey: key, rebill_no: no, requestdate: rd, hash: hash } });
    var q = {}; String(r.getContentText()).split('&').forEach(function (kv) { var p = kv.split('='); q[decodeURIComponent(p[0] || '')] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    done = q.state === '1'; msg = q.errorMessage || '';
  }
  sh.getRange(row, 8, 1, 2).setValues([[done ? '해지' : '해지요청', now_()]]);
  if (!done) try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), '[워나스타] 구독 해지 요청 ' + no, '정기결제번호 ' + no + ' (계정 ' + owner + ') 해지 요청이 들어왔어요. 페이앱에서 정기결제를 해지해 주세요.' + (msg ? '\n페이앱 답: ' + msg : '')); } catch (e) {}
  return { ok: true, state: done ? '해지' : '해지요청' };
}
/* 회원 탈퇴: 구독이 남아 있으면 막고, 계정·세션·작업함·횟수 삭제 (결제 기록은 전자상거래법에 따라 보관) */
function snapAcctDelete_(owner, acct, tok) {
  if (!acct) throw new Error('로그인해 주세요.');
  var ss = snapSubSheet_(), m = ss.getLastRow();
  if (m > 1 && ss.getRange(2, 1, m - 1, 8).getValues().some(function (r) { return r[1] === owner && r[7] === '이용 중'; })) throw new Error('구독을 먼저 해지해 주세요.');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ws = snapWorks_(), n = ws.getLastRow();
    if (n > 1) { var v = ws.getRange(2, 1, n - 1, 8).getValues(); for (var i = v.length - 1; i >= 0; i--) if (v[i][1] === owner) {
      var files = {}; try { files = JSON.parse(v[i][6] || '{}'); } catch (e) {}
      [files.meta].concat(Object.keys(files.m || {}).map(function (k) { return files.m[k]; })).forEach(function (id) { if (id) try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} });
      ws.deleteRow(i + 2);
    } }
    var se = snapSheet_('세션', ['토큰', '계정ID', '만든시각']), sn = se.getLastRow(), c = CacheService.getScriptCache();
    if (sn > 1) { var sv = se.getRange(2, 1, sn - 1, 2).getValues(); for (var j = sv.length - 1; j >= 0; j--) if (sv[j][1] === owner) { c.remove('ss_' + sv[j][0]); se.deleteRow(j + 2); } }
    var acc = snapSheet_('계정', ['계정ID', '이메일', '가입', '마지막로그인', '합친기기']), f = acc.createTextFinder(owner).matchEntireCell(true).findNext();
    if (f) acc.deleteRow(f.getRow());
    var cu = snapSS_().getSheetByName('고객'), g = cu.createTextFinder(owner).matchEntireCell(true).findNext();
    if (g) cu.deleteRow(g.getRow());
    var lg = snapSS_().getSheetByName('생성기록'), ln = lg ? lg.getLastRow() : 0;
    if (ln > 1) { var lv = lg.getRange(2, 2, ln - 1, 1).getValues(); for (var q = lv.length - 1; q >= 0; q--) if (lv[q][0] === owner) lg.deleteRow(q + 2); }
  } finally { lock.releaseLock(); }
  return { ok: true };
}
