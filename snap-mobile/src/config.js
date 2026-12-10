/* 서버·결제 설정 (웹 snap/config.js 와 같은 서버) */
import Constants from 'expo-constants';
const ex = (Constants.expoConfig && Constants.expoConfig.extra) || {};
export const CFG = {
  API: 'https://script.google.com/macros/s/AKfycbxXzU6fuxtZ060ynuIS10mZQtL-QbfJ_YcvJMFKBUqEeH6SHnVPszccm7XIH0P1AK_L/exec',
  MARK: true,
  MARK_TEXT: 'made with WannaStar',
  WEB: 'https://wannastar.sumandshim.com/',
  TERMS: 'https://wannastar.sumandshim.com/terms.html',
  PRIVACY: 'https://sumandshim.com/wannastar-privacy/',
  REFUNDS: 'https://sumandshim.com/wannastar-refunds/',
  SUPPORT: 'support@sumandshim.com',
  RC_IOS: ex.rcIosKey || '',
  RC_ANDROID: ex.rcAndroidKey || '',
  OFFERING: 'wannastar_app',
  /* 스토어 상품 ↔ 서버 이용권 (가격은 스토어가 보여 주는 값을 그대로 표시) */
  PRODUCTS: [
    { id: 's10', pid: 'ws_s10', n: 10 },
    { id: 's30', pid: 'ws_s30', n: 30, best: true },
    { id: 's100', pid: 'ws_s100', n: 100 },
    { id: 'm30', pid: 'ws_m30', n: 30, sub: true },
  ],
};
