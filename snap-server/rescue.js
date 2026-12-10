/* 옛 버전 탭 화면에 남은 결과를 로그인 계정 작업함으로 옮기기 (콘솔에서 1회 실행)
   사용: window.__TOK='세션토큰'; fetch(이 파일 raw 주소).then(r=>r.text()).then(eval) */
(async () => {
  const API = (window.SNAP_CONFIG || {}).API, TOK = window.__TOK;
  const r = window.__r;
  if (!API || !TOK || !r) { console.log('RESCUE: 준비 안 됨', !!API, !!TOK, !!r); return; }
  const imgs = [...document.querySelectorAll('#thumbs .th img')];
  const jpeg = async (src, max, q) => {
    const im = new Image(); im.src = src; await im.decode();
    const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q);
  };
  const call = (fn, args) => fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ app: 'snap', fn, uid: 'rescue000001', tok: TOK, args }) }).then(x => x.json());
  const on = sel => { const b = document.querySelector(sel + ' button.on'); return b ? b.dataset.v : undefined; };
  const opts = { use: on('#segUse'), tone: on('#segTone'), ad: on('#segAd'),
    place: (document.querySelector('#place') || {}).value || '', memo: (document.querySelector('#memo') || {}).value || '' };
  const low = []; for (const e of imgs) low.push(await jpeg(e.src, 768, .8));
  const j = await call('workImport', { result: r, opts, low });
  console.log('RESCUE import', JSON.stringify(j)); if (!j.id) return;
  for (let i = 0; i < imgs.length; i++) {
    const d = await jpeg(imgs[i].src, 1600, .86);
    const k = await call('workPut', { id: j.id, kind: 'm', i, type: 'image/jpeg', b64: d.split(',')[1] });
    console.log('RESCUE photo', i + 1, '/', imgs.length, JSON.stringify(k));
  }
  const cv = document.querySelector('#cardsBox canvas');
  if (cv) { const c = document.createElement('canvas'), s = 220 / Math.max(cv.width, cv.height); c.width = Math.round(cv.width * s); c.height = Math.round(cv.height * s);
    c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); await call('workPut', { id: j.id, kind: 'thumb', b64: c.toDataURL('image/jpeg', .8).split(',')[1] }); }
  console.log('RESCUE DONE', j.id, 'photos', imgs.length);
})();
