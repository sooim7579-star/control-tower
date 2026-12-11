/**
 * 워나스타 · 영상 → 쇼츠/릴스 AI (2026-12-11)
 * - snapHandle_ 에서 b.fn === 'shorts' 이면 snapShorts_(owner, args) 로 넘어옴
 * - 브라우저가 보낸 것: 소리(16kHz 한 채널 MP3, base64) + 장면 몇 장(작은 JPEG) + 길이·메모
 *   영상 파일 자체는 서버로 오지 않음(편집은 사용자 기기에서)
 * - 돌려주는 것: 하이라이트 구간(초)·제목·후킹 문구·설명·캡션·해시태그·자막(초 단위) 등
 * - 차감: 하이라이트 = 영상 10분마다 1회, 분할 화면 = 1회. 실패하면 되돌림
 */
var SHORTS_MODELS = ['google/gemini-3.8-flash', 'google/gemini-3.7-flash'];
var SHORTS_PER_MIN = 10;          // 10분마다 1회
var SHORTS_MAX_SEC = 1800;        // 30분까지

function snapShorts_(uid, a) {
  var dur = Math.max(0, Math.min(SHORTS_MAX_SEC + 5, Number(a.dur) || 0));
  if (dur < 3) throw new Error('영상 길이를 읽지 못했어요.');
  var duo = a.mode === 'duo';
  var cost = duo ? 1 : Math.max(1, Math.ceil(dur / (SHORTS_PER_MIN * 60)));
  var audio = String(a.audio || '');
  if (audio && (!/^[A-Za-z0-9+/=]+$/.test(audio.slice(0, 200)) || audio.length > 14e6)) throw new Error('소리를 읽지 못했어요.');
  var frames = (a.frames || []).filter(function (f) { return f && /^data:image\/jpeg;base64,/.test(f.img) && f.img.length < 300000; }).slice(0, 30);
  if (!audio && !frames.length) throw new Error('영상을 읽지 못했어요. 다시 넣어 주세요.');

  // 횟수 확인·차감 (잠금 안에서)
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  var u, today = today_(), p = props_(), dk = 'SNAP_DAY_' + today, used = [];
  try {
    var day = Number(p.getProperty(dk) || 0);
    if (day >= SNAP_DAY_LIMIT) throw new Error('오늘은 요청이 너무 많아요. 내일 다시 시도해 주세요.');
    u = snapUser_(uid);
    var ud = u.dayDate === today ? u.dayCount : 0;
    if (ud >= SNAP_USER_DAY) throw new Error('오늘 만들 수 있는 횟수를 다 썼어요. 내일 다시 만나요.');
    if (u.left < cost) return { need_pay: true, credits: u.left, need: cost };
    p.setProperty(dk, String(day + 1));
    u.sh.getRange(u.row, 8, 1, 2).setValues([[today, ud + 1]]);
    for (var c = 0; c < cost; c++) { used.push(u.freeUsed < SNAP_FREE); snapUse_(u); }
  } finally { lock.releaseLock(); }
  function giveBack() { used.forEach(function (wasFree) { snapRefund_(uid, wasFree); }); }

  var t0 = Date.now(), msgs = snapShortsPrompt_(a, dur, audio, frames, duo), res = null, model = '', lastErr = '';
  SNAP_COST = 0;
  for (var i = 0; i < SHORTS_MODELS.length && !res; i++) {
    try {
      var txt = snapLlm_(SHORTS_MODELS[i], msgs);
      res = snapShortsClean_(json_(txt), dur, duo);
      if (!res.clips.length) throw new Error('구간 없음');
      model = SHORTS_MODELS[i];
    } catch (e) { res = null; lastErr += SHORTS_MODELS[i] + ': ' + String(e.message || e).slice(0, 120) + ' / '; }
  }
  var log = snapSS_().getSheetByName('생성기록');
  var what = duo ? 'shorts-duo' : 'shorts';
  if (!res) {
    log.appendRow([now_(), uid, what, String(a.memo || '').slice(0, 60), Math.round(dur) + '초', '', '실패: ' + lastErr.slice(0, 200), Math.round((Date.now() - t0) / 1000)]);
    giveBack();
    throw new Error('만들기에 실패했어요. 잠시 후 다시 시도해 주세요. (횟수는 차감되지 않았어요)');
  }
  log.appendRow([now_(), uid, what, String(a.memo || '').slice(0, 60), Math.round(dur) + '초', model, '성공 $' + SNAP_COST.toFixed(4) + ' · ' + res.clips.length + '개 · ' + cost + '회' + (lastErr ? ' (앞 실패: ' + lastErr.slice(0, 150) + ')' : ''), Math.round((Date.now() - t0) / 1000)]);
  return { credits: u.left, result: res, cost: cost };
}

function snapShortsPrompt_(a, dur, audio, frames, duo) {
  var LN = { ko: '한국어', en: 'English (US)', ja: 'Japanese', 'zh-CN': 'Simplified Chinese', 'zh-TW': 'Traditional Chinese (Taiwan)', es: 'Spanish', pt: 'Portuguese (Brazil)', fr: 'French', de: 'German', id: 'Indonesian', vi: 'Vietnamese', th: 'Thai' };
  var lang = LN[a.lang] || '한국어';
  var cnt = a.count === 'auto' || !a.count ? '영상 길이와 내용을 보고 1~6개(대략 2~3분에 1개, 좋은 구간이 없으면 적게)' : (Math.max(1, Math.min(6, parseInt(a.count, 10) || 3)) + '개');
  var common = [
    '모든 글은 ' + lang + '로, 그 나라 크리에이터가 쓴 것처럼 자연스럽게.',
    '절대 규칙: 들리는 말과 보이는 장면만 사실로 쓴다. 들리지 않은 숫자·가격·장소·이름을 지어내지 마라. 사람 외모 평가·과장(최고·1등)·의학적 효능 금지. AI 티 나는 상투어 금지. 맞춤법 지키기.',
    '자막(subs)은 실제로 들리는 말을 그대로 받아 적되(말버릇·더듬은 부분은 정리), 한 덩어리 2~14자(영어 등은 2~6단어), 시작·끝 시각 s,e는 초 단위 소수 둘째 자리까지 최대한 정확히. 말이 없는 구간은 비워 둔다(지어내지 마라). k = 그 자막 안에 실제로 있는 강조할 단어 1개(없으면 "").',
    'title = 유튜브 쇼츠 제목 40자 이내(핵심 검색어 앞쪽, 끝에 #shorts). hook = 화면 위에 크게 띄울 후킹 문구 18자 이내(첫 3초에 멈추게, 궁금증·결론 먼저). hl = hook 안에 실제로 들어 있는 강조 단어 1개.',
    'desc = 유튜브 설명 150~400자(첫 줄에 핵심, 끝에 구독 유도 한 줄, 해시태그 넣지 마라). cap = 인스타 릴스 캡션 100~300자(첫 줄 궁금증, 줄바꿈으로 읽기 쉽게, 해시태그 넣지 마라). hashtags = 8~12개(# 없이, 큰 태그와 작은 태그 섞어서).',
    'why = 어떤 반응 신호(웃음·감탄·큰 목소리·화면 전환·음식·풍경 등)와 첫 3초 훅 때문에 반응이 좋을지 40자 이내.'
  ];
  var sys;
  if (!duo) {
    sys = [
      '너는 유튜브 쇼츠·인스타 릴스 편집 전문가다. 사용자가 올린 영상(길이 ' + dur.toFixed(1) + '초)의 소리와 장면 사진(각각 영상 속 시각 t초)을 보고, 반응이 가장 좋을 하이라이트 구간을 ' + cnt + ' 고른다.',
      '구간 고르는 기준: 반응이 터질 순간을 찾는다 — 웃음·감탄·놀람이 나오는 곳, 목소리가 커지거나 말이 빨라지는 곳, 화면이 크게 바뀌는 곳(장소 이동·반전·공개), 음식·풍경·제품이 잘 보이는 장면. 그런 순간이 첫 3초 안에 오도록 시작점을 잡는다(결론·반전·질문·강한 한마디로 시작). 한 가지 이야기가 끝나는 곳에서 끝(말이 문장 중간에 끊기지 않게).',
      '길이 15~30초(말이 끊기면 안 될 때만 최대 40초). 쇼츠마다 첫 3초 훅이 서로 달라야 한다. 구간끼리 겹치지 않게. 점수(score 0~100) 높은 순서로.',
      '시각 s,e와 자막 시각은 모두 원본 영상 기준 초(0 ~ ' + dur.toFixed(1) + ').',
      'fx = 세로로 자를 때 주인공(말하는 사람·주요 사물)의 가로 위치 0~1(왼쪽 0, 가운데 0.5).'
    ].concat(common).concat([
      'summary = 영상 전체 내용 한두 문장.',
      '출력은 JSON 하나만: {"summary":"","clips":[{"s":0,"e":0,"score":0,"title":"","hook":"","hl":"","why":"","desc":"","cap":"","hashtags":[],"fx":0.5,"subs":[{"s":0,"e":0,"t":"","k":""}]}]}'
    ]).join('\n');
  } else {
    sys = [
      '너는 유튜브 쇼츠·인스타 릴스 연출가다. 사용자가 영상 두 개' + (a.side ? '(A=왼쪽 칸, B=오른쪽 칸, 세로로 긴 칸 두 개를 좌우로 나란히)' : '(A=위 칸, B=아래 칸, 가로로 긴 칸 두 개를 위아래로)') + '를 한 화면에서 동시에 틀어 ' + dur.toFixed(1) + '초짜리 분할 화면 영상을 만든다. 장면 사진(src a/b, 각 영상 속 시각 t초)과 소리(' + (a.snd === 'b' ? 'B' : 'A') + ' 영상의 소리)를 보고 두 영상이 함께 보여 줄 이야기를 정한다.',
      '이야기 유형을 스스로 판단: 비교(전·후, 원본·완성, 두 메뉴), 동시 진행(두 사람의 같은 시간대, 같은 장소 다른 시점), 드라마틱 연출(같은 순간을 다른 각도로, 기대 vs 현실 등). 사용자 메모가 있으면 그 뜻을 우선.',
      'kicker = 제목 위 작은 영문/한글 말머리 20자 이내(예: "BEFORE · AFTER", "SAME DAY · TWO LIVES"). labels = A 칸·B 칸 이름표 각 12자 이내(예: ["나","남편"], ["원본","완성"]). marks = 시간에 따라 이름표가 바뀌면 [{"s":초,"a":"위 이름표","b":"아래 이름표"}](예: 하루 일과면 시각 표시), 필요 없으면 [].',
      '각 칸은 영상 모양에 맞춘 칸이라 거의 잘리지 않지만, 혹시 잘릴 때 주인공이 칸 안에 오게 A 영상의 주인공 위치 fx,fy(0~1, 가로·세로)와 B 영상의 fx2,fy2를 준다(세로 영상이면 얼굴·손·주요 사물이 있는 높이를 fy로).',
      '자막 시각은 0 ~ ' + dur.toFixed(1) + '초 기준(두 영상 모두 0초부터 함께 재생).'
    ].concat(common).concat([
      'summary = 이 분할 화면이 보여 주는 이야기 한두 문장.',
      '출력은 JSON 하나만: {"summary":"","clips":[{"s":0,"e":' + dur.toFixed(1) + ',"score":0,"kicker":"","title":"","hook":"","hl":"","labels":["",""],"marks":[],"fx":0.5,"fy":0.4,"fx2":0.5,"fy2":0.4,"why":"","desc":"","cap":"","hashtags":[],"subs":[{"s":0,"e":0,"t":"","k":""}]}]}'
    ]).join('\n');
  }
  var info = '영상 길이: ' + dur.toFixed(1) + '초, 화면 ' + (Number(a.w) || 0) + '×' + (Number(a.h) || 0) + '\n사용자 메모: ' + (String(a.memo || '').slice(0, 300) || '없음') + (audio ? '' : '\n(소리가 없는 영상이다. 장면만 보고 판단하고 자막은 비워라.)');
  var content = [{ type: 'text', text: info }];
  if (audio) { content.push({ type: 'text', text: '영상 소리:' }); content.push({ type: 'input_audio', input_audio: { data: audio, format: a.afmt === 'aac' ? 'aac' : 'mp3' } }); }
  frames.forEach(function (f) { content.push({ type: 'text', text: (duo ? (f.src === 'b' ? (a.side ? 'B(오른쪽) ' : 'B(아래) ') : (a.side ? 'A(왼쪽) ' : 'A(위) ')) : '') + '장면 t=' + Number(f.t).toFixed(1) + '초' }); content.push({ type: 'image_url', image_url: { url: f.img } }); });
  return [{ role: 'system', content: sys }, { role: 'user', content: content }];
}

function snapShortsClean_(r, dur, duo) {
  var s = function (x, m) { return String(x == null ? '' : x).replace(/[<>]/g, '').slice(0, m || 500); };
  var num = function (v, d) { v = parseFloat(v); return isNaN(v) ? d : v; };
  var clips = (r.clips || []).map(function (c) {
    var st = Math.max(0, Math.min(dur, num(c.s, 0))), en = Math.max(0, Math.min(dur, num(c.e, 0)));
    if (duo) { st = 0; en = dur; }
    if (en - st < 5) return null;
    if (en - st > (duo ? 180 : 45)) en = st + (duo ? 180 : 40);
    var hook = s(c.hook, 40), hl = s(c.hl, 20);
    if (hl && hook.indexOf(hl) < 0) hl = '';
    var subs = (c.subs || []).map(function (x) {
      var a = num(x.s, -1), b = num(x.e, -1), t = s(x.t, 60), k = s(x.k, 20);
      if (a < 0 || b <= a || !t) return null;
      if (k && t.indexOf(k) < 0) k = '';
      return { s: Math.round(a * 100) / 100, e: Math.round(Math.min(b, a + 8) * 100) / 100, t: t, k: k };
    }).filter(function (x) { return x && x.e > st && x.s < en; }).sort(function (x, y) { return x.s - y.s; }).slice(0, 400);
    var o = {
      s: Math.round(st * 100) / 100, e: Math.round(en * 100) / 100, score: Math.max(0, Math.min(100, num(c.score, 50))),
      title: s(c.title, 100), hook: hook, hl: hl, why: s(c.why, 120), desc: s(c.desc, 2000), cap: s(c.cap, 1500),
      hashtags: (c.hashtags || []).slice(0, 15).map(function (x) { return s(x, 30).replace(/^#/, '').replace(/\s+/g, ''); }).filter(Boolean),
      fx: Math.max(0, Math.min(1, num(c.fx, 0.5))), subs: subs
    };
    if (duo) {
      o.kicker = s(c.kicker, 30);
      ['fy', 'fx2', 'fy2'].forEach(function (k) { o[k] = Math.max(0, Math.min(1, num(c[k], k === 'fx2' ? 0.5 : 0.4))); });
      o.labels = (c.labels || []).slice(0, 2).map(function (x) { return s(x, 24); });
      o.marks = (c.marks || []).slice(0, 20).map(function (m) { return { s: Math.max(0, num(m.s, 0)), a: s(m.a, 24), b: s(m.b, 24) }; }).sort(function (x, y) { return x.s - y.s; });
    }
    if (!o.title) o.title = (hook || '쇼츠') + ' #shorts';
    return o;
  }).filter(Boolean).sort(function (x, y) { return y.score - x.score; });
  // 겹치는 구간 빼기(점수 높은 것 우선)
  var keep = [];
  clips.forEach(function (c) { if (duo || !keep.some(function (k) { return Math.min(k.e, c.e) - Math.max(k.s, c.s) > 3; })) keep.push(c); });
  return { summary: s(r.summary, 300), clips: keep.slice(0, duo ? 1 : 6) };
}

/** 유튜브 올린 기록(영상 id·공개 상태만) — 검사 신청 자료·문의 대응용 */
function snapShortsLog_(uid, a) {
  var sh = snapSheet_('유튜브게시', ['시각', '주인', '영상ID', '요청', '결과공개상태']);
  sh.appendRow([now_(), uid, String(a.id || '').replace(/[^\w-]/g, '').slice(0, 20), String(a.req || '').slice(0, 10), String(a.priv || '').slice(0, 10)]);
  return { ok: true };
}
