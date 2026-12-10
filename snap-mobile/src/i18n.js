/* 화면 글자: 웹과 같은 사전(src/gen/dict.js) + 앱에만 있는 글자. 휴대폰 언어로 자동. */
import { getLocales } from 'expo-localization';
import D from './gen/dict';

const LANGS = ['ko', 'en', 'ja', 'zh-CN', 'zh-TW', 'es', 'pt', 'fr', 'de', 'id', 'vi', 'th'];
function pick() {
  let ls = [];
  try { ls = getLocales() || []; } catch (e) {}
  for (const l of ls) {
    const tag = String(l.languageTag || ''), code = String(l.languageCode || '').toLowerCase();
    if (LANGS.indexOf(tag) >= 0) return tag;
    if (code === 'zh') { const s = (tag + ' ' + (l.regionCode || '') + ' ' + (l.languageScriptCode || '')).toLowerCase(); return /tw|hk|mo|hant/.test(s) ? 'zh-TW' : 'zh-CN'; }
    if (LANGS.indexOf(code) >= 0) return code;
  }
  return 'en';
}
export const LANG = pick();

/* 앱 전용 글자 (한국어·영어, 나머지 언어는 영어로) */
const A = {
  h1a: { ko: '사진만 고르면,', en: 'Pick your photos —', ja: '写真を選ぶだけ。', 'zh-CN': '只需选照片，', 'zh-TW': '只要選照片，' },
  h1b: { ko: '오늘의 ', en: "today's ", ja: '今日の', 'zh-CN': '今天的', 'zh-TW': '今天的' },
  h1c: { ko: '주인공', en: 'star', ja: '主役', 'zh-CN': '主角', 'zh-TW': '主角' },
  h1d: { ko: '은 당신', en: ' is you', ja: 'はあなた', 'zh-CN': '就是你', 'zh-TW': '就是你' },
  iapRestore: { ko: '구매 복원', en: 'Restore purchases' },
  iapRestored: { ko: '구매 내역을 확인했어요. 이용권이 들어오지 않았다면 잠시 뒤 다시 확인해 주세요.', en: 'Purchases checked. If credits are missing, check again in a moment.' },
  iapFail: { ko: '결제를 마치지 못했어요. 다시 시도해 주세요.', en: "The purchase didn't go through. Please try again." },
  iapPending: { ko: '결제가 승인되면 이용권이 자동으로 들어와요.', en: 'Credits will be added once the payment is approved.' },
  iapWait: { ko: '결제 완료! 이용권을 넣고 있어요…', en: 'Paid! Adding your credits…' },
  iapLoading: { ko: '스토어 가격을 불러오는 중…', en: 'Loading store prices…' },
  iapNoStore: { ko: '지금은 스토어에 연결할 수 없어요. 잠시 뒤 다시 열어 주세요.', en: "Can't reach the store right now. Please try again shortly." },
  iapNotice: { ko: '디지털 상품이라 사용을 시작한 횟수는 단순 변심으로 환불되지 않아요. 결제 후 7일 안에 쓰지 않은 횟수는 환불받을 수 있고, 오류처럼 정당한 사유는 기간과 관계없이 환불돼요. 결제·환불은 {store} 절차로 진행돼요.', en: 'This is digital content: credits you have started using are not refundable for change of mind. Unused credits can be refunded within 7 days of purchase, and errors or other valid reasons are refunded at any time. Payments and refunds are handled by {store}.' },
  iapAgree: { ko: '위 내용과 환불정책을 확인했어요', en: 'I have read the above and the refund policy' },
  iapNeedAgree: { ko: '결제 전 안내에 동의해 주세요.', en: 'Please agree to the notice before buying.' },
  iapSubNote: { ko: '월 구독은 매달 자동 결제되며, 다음 결제일 24시간 전까지 {store}에서 언제든 해지할 수 있어요.', en: 'The monthly plan renews automatically each month. Cancel anytime in {store} at least 24 hours before the next billing date.' },
  storeIos: { ko: 'App Store', en: 'the App Store' },
  storeAnd: { ko: 'Google Play', en: 'Google Play' },
  mpStoreSub: { ko: '앱에서 결제한 구독은 {store}에서 관리·해지해요.', en: 'Subscriptions bought in the app are managed and cancelled in {store}.' },
  mpStoreGo: { ko: '{store} 구독 관리', en: 'Manage in {store}' },
  mpStoreRefund: { ko: '앱 결제 환불은 {store}에 요청해요.', en: 'Request refunds for in-app purchases from {store}.' },
  mpRefundGo: { ko: '환불 요청', en: 'Request refund' },
  rfH: { ko: '환불 요청', en: 'Request a refund' },
  rfWhy: { ko: '환불 사유', en: 'Reason' },
  rf_err: { ko: '오류로 만들기가 안 됐어요', en: "Creation failed due to an error" },
  rf_nocredit: { ko: '결제했는데 횟수가 안 들어왔어요', en: 'Paid but credits were not added' },
  rf_dup: { ko: '두 번 결제됐어요', en: 'I was charged twice' },
  rf_diff: { ko: '안내와 다른 서비스였어요', en: 'The service was different from the description' },
  rf_change: { ko: '단순 변심(쓰지 않은 횟수, 7일 안)', en: 'Change of mind (unused credits, within 7 days)' },
  rf_etc: { ko: '기타', en: 'Other' },
  rfDetail: { ko: '자세한 내용 (오류·기타는 꼭 적어 주세요)', en: 'Details (required for errors and other)' },
  rfSend: { ko: '환불 요청 보내기', en: 'Send request' },
  rfDone: { ko: '환불 요청을 받았어요. 확인 후 메일로 알려 드릴게요.', en: "Request received. We'll email you after review." },
  rfAsked: { ko: '환불 요청 접수됨', en: 'Refund requested' },
  offT: { ko: '인터넷에 연결되어 있지 않아요', en: "You're offline" },
  offS: { ko: '와이파이나 데이터를 켠 뒤 다시 시도해 주세요. 만든 결과물은 이 기기에 그대로 있어요.', en: 'Turn on Wi-Fi or mobile data and try again. Your results are still on this device.' },
  retry: { ko: '다시 시도', en: 'Try again' },
  errT: { ko: '문제가 생겼어요', en: 'Something went wrong' },
  errS: { ko: '앱을 다시 열어 주세요. 계속되면 support@sumandshim.com 으로 알려 주세요.', en: 'Please reopen the app. If it keeps happening, email support@sumandshim.com.' },
  permPhoto: { ko: '사진을 저장하려면 사진 접근을 허용해 주세요.', en: 'Allow photo access to save.' },
  making: { ko: '만드는 중… {p}%', en: 'Making… {p}%' },
  cardsMaking: { ko: '카드를 만드는 중이에요…', en: 'Making your cards…' },
  videoTip: { ko: '영상은 앱 안에서 만들어져요. 화면을 켜 두세요.', en: 'Videos are made on this phone. Keep the app open.' },
  delAppleNote: { ko: '앱스토어·구글 플레이 구독은 탈퇴해도 자동으로 해지되지 않아요. 먼저 스토어에서 해지해 주세요.', en: 'Store subscriptions are not cancelled automatically when you delete your account. Cancel them in the store first.' },
  pv_apple: { ko: '앱스토어', en: 'App Store' },
  pv_google: { ko: '구글 플레이', en: 'Google Play' },
  appFoot: { ko: '결제 기록은 전자상거래법에 따라 5년 보관해요. 문의 support@sumandshim.com', en: 'Payment records are kept for 5 years as required by law. Contact support@sumandshim.com' },
  mpVersion: { ko: '앱 버전', en: 'App version' },
  lang: { ko: '언어', en: 'Language' },
};

export function T(k, v) {
  const e = A[k] || D[k];
  let s = e ? (e[LANG] != null ? e[LANG] : e.en != null && e.en !== '' ? e.en : e.ko) : k;
  s = String(s);
  if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
  return s;
}
/* 웹 글자에 들어 있는 줄바꿈 태그를 앱 글자로 */
export function TT(k, v) { return T(k, v).replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, ''); }

/* 카드·영상 글꼴 (웹 i18n.js 의 FONT 와 같게) */
const FONT = { ko: ['Noto Sans KR', 'Black Han Sans'], ja: ['Noto Sans JP', 'Noto Sans JP'], 'zh-CN': ['Noto Sans SC', 'Noto Sans SC'], 'zh-TW': ['Noto Sans TC', 'Noto Sans TC'], th: ['Noto Sans Thai', 'Noto Sans Thai'] };
const F = FONT[LANG] || ['Noto Sans', 'Noto Sans'];
export const FB = F[0], FD = F[1], FDW = F[1] === 'Black Han Sans' ? '' : '900 ';
export const SERIFK = { ko: 'Noto Serif KR', ja: 'Noto Serif JP', 'zh-CN': 'Noto Serif SC', 'zh-TW': 'Noto Serif TC' }[LANG] || 'Noto Serif';
export const REMOTE_FONTS = LANG === 'ko' ? [] : [FB, SERIFK];
