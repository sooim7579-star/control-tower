// 서버 주소·이용권 설정 (API가 비어 있으면 체험 화면으로 동작)
window.SNAP_CONFIG = {
  API: 'https://script.google.com/macros/s/AKfycbxXzU6fuxtZ060ynuIS10mZQtL-QbfJ_YcvJMFKBUqEeH6SHnVPszccm7XIH0P1AK_L/exec',
  MARK: true,
  // 유튜브 바로 올리기: 'off' | 'test'(주소에 ?yt=1 붙인 기기만) | 'on'. 구글 검사(API 감사·OAuth 검증) 통과 전엔 'test'
  YT_UPLOAD: 'test',
  MARK_TEXT: 'made with WannaStar',
  PAYAPP_USER: 'aprilsoom',
  PAY_FEEDBACK: 'https://hook.eu1.make.com/e254la67zxwbcio1ns1t6h9aqlje2bm5',
  // 12/10 대표님 승인: 출시 기념 가격 (무료 3회 + 이용권)
  PLANS: [
    { id: 's10', name: '10회 이용권', desc: '출시 기념 가격 · 카드뉴스·릴스·블로그 글 10번 만들기', price: '4,900원', amount: 4900 },
    { id: 's30', name: '30회 이용권', desc: '출시 기념 가격 · 30번 만들기, 한 달 매일 올리기', price: '12,900원', amount: 12900, best: true },
    { id: 's100', name: '100회 이용권', desc: '출시 기념 가격 · 100번 만들기, 가게·브랜드용', price: '34,900원', amount: 34900 },
    { id: 'm30', name: '월 구독 · 매달 30회', desc: '출시 기념 가격 · 매달 30회 자동 충전, 언제든 해지', price: '월 9,900원', amount: 9900, sub: true }
  ],
  // 12/10 대표님 확정 해외 가격 (Paddle → RevenueCat 웹 구매 링크). 한국어 외 언어에서 보임. {uid}=계정 id
  RC_LINK: 'https://pay.rev.cat/ebgvbiphwhoeqcul/{uid}?package_id={pkg}&email={email}&skip_purchase_success=true',
  PLANS_INTL: [
    { id: 's10', n: 10, price: '$3.99' },
    { id: 's30', n: 30, price: '$9.99', best: true },
    { id: 's100', n: 100, price: '$26.99' },
    { id: 'm30', n: 30, price: '$7.99', sub: true }
  ]
};

/* build 2026-12-10 11e */
