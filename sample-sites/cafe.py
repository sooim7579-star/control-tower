from common import *
I='spc'
css=hide(I,'#fff8ea')+ribbon_css(I)+r"""
#spc{--bg:#fff8ea;--ink:#3b2c21;--sub:#806a58;--acc:#d0743f;--olive:#7a7a3c;--card:#ffffff;--line:#f0e2c6;--butter:brightness(1.07) contrast(.93) saturate(1.08) sepia(.16);background:var(--bg);color:var(--ink);font-family:'Noto Sans KR',sans-serif;word-break:keep-all;-webkit-font-smoothing:antialiased;line-height:1.6;text-align:left}
#spc *{box-sizing:border-box;margin:0;padding:0}#spc a{color:inherit;text-decoration:none}#spc img{display:block;max-width:100%}
#spc .w{max-width:1180px;margin:0 auto;padding:0 28px}
#spc .gb{font-family:'Gowun Batang',serif}
#spc .hd{position:sticky;top:0;z-index:50;background:#fff8eaee;backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
#spc .hd .w{display:flex;justify-content:space-between;align-items:center;height:70px}
#spc .lg{display:flex;align-items:center;gap:10px}#spc .lg i{width:38px;height:38px;border-radius:50%;background:var(--acc);display:grid;place-items:center;color:#fff;font-style:normal;font-family:'Gowun Batang',serif;font-weight:700}
#spc .lg b{font-family:'Gowun Batang',serif;font-size:20px}#spc .lg small{display:block;font-size:10px;letter-spacing:.3em;color:var(--sub);margin-top:-2px}
#spc .mn{display:flex;gap:30px;font-size:15px;color:var(--sub)}
#spc .bt{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;padding:14px 24px;font-weight:700;font-size:15px;white-space:nowrap}
#spc .bt.a{background:var(--acc);color:#fff}#spc .bt.o{border:1.5px solid var(--ink)}#spc .bt.l{background:#fffaf2;color:var(--ink)}
#spc .hero{position:relative;min-height:640px;display:grid;grid-template-columns:1fr 1fr;background:radial-gradient(circle at 15% 20%,#fff1c9 0,transparent 45%)}
#spc .hero .ph{background:url(IMG_HERO) center/cover;margin:28px 28px 28px 0;border-radius:36px;filter:var(--butter);box-shadow:0 40px 80px -40px #b07a3a66}
#spc .hero .tx{padding:90px 64px 70px max(28px,calc((100vw - 1180px)/2 + 28px));display:flex;flex-direction:column;justify-content:center}
#spc .ey{font-size:12px;letter-spacing:.35em;color:var(--acc);font-weight:700}
#spc h1{font-family:'Gowun Batang',serif;font-size:58px;line-height:1.25;margin:20px 0;font-weight:700;color:var(--ink)}
#spc .hero p{font-size:17px;color:var(--sub);max-width:460px}
#spc .hero .bts{display:flex;gap:10px;margin-top:32px;flex-wrap:wrap}
#spc .today{margin-top:38px;display:flex;gap:26px;font-size:14px;border-top:1px solid var(--line);padding-top:20px;flex-wrap:wrap}
#spc .today b{display:block;font-size:12px;color:var(--acc);letter-spacing:.1em}
#spc .open{display:inline-flex;align-items:center;gap:6px}#spc .open:before{content:'';width:8px;height:8px;border-radius:50%;background:#5c9a4a}
#spc section{padding:100px 0}
#spc h2{font-family:'Gowun Batang',serif;font-size:40px;line-height:1.35;margin-top:10px;font-weight:700;color:var(--ink)}
#spc .sh{display:flex;justify-content:space-between;align-items:flex-end;gap:30px;margin-bottom:40px}#spc .sh p{color:var(--sub);max-width:380px}
#spc .sig{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
#spc .sg{background:var(--card);border-radius:26px;overflow:hidden;border:1px solid var(--line);box-shadow:0 24px 50px -36px #b07a3a66}
#spc .sg .im{aspect-ratio:1/1;overflow:hidden}#spc .sg .im img{width:100%;height:100%;object-fit:cover;transition:transform .5s}#spc .sg:hover img{transform:scale(1.05)}
#spc .sg .t{padding:22px 24px 26px}#spc .sg .t div{display:flex;justify-content:space-between;align-items:baseline}
#spc .sg b{font-family:'Gowun Batang',serif;font-size:21px}#spc .sg span{color:var(--acc);font-weight:700}#spc .sg p{color:var(--sub);font-size:14px;margin-top:8px}
#spc .tg{display:inline-block;font-size:11px;font-weight:700;color:var(--olive);background:#f8edc9;border-radius:999px;padding:4px 10px;margin-bottom:10px}
#spc .menu{background:#f8e6b8;color:var(--ink)}
#spc .menu h2{color:var(--ink)}#spc .menu .sh p{color:#7a6450}
#spc .mg{display:grid;grid-template-columns:repeat(3,1fr);gap:40px 56px}
#spc .mc h3{font-family:'Gowun Batang',serif;font-size:22px;color:#b5582a;border-bottom:1px solid #e2c88f;padding-bottom:12px;margin-bottom:14px}
#spc .mi{display:flex;justify-content:space-between;gap:10px;padding:9px 0;font-size:15px}#spc .mi i{flex:1;border-bottom:1px dotted #d6b878;margin:0 8px 6px;font-style:normal}
#spc .mi small{display:block;color:#8f7660;font-size:12px}
#spc .mnote{margin-top:34px;font-size:13px;color:#8f7660}
#spc .sp{display:grid;grid-template-columns:2fr 1fr 1fr;grid-template-rows:260px 260px;gap:16px}
#spc .sp div{border-radius:24px;overflow:hidden}#spc .sp img{width:100%;height:100%;object-fit:cover}
#spc .sp .a{grid-row:span 2}#spc .sp .q{background:var(--acc);color:#fff;padding:30px;display:flex;flex-direction:column;justify-content:flex-end;grid-column:span 2}
#spc .sp .q b{font-family:'Gowun Batang',serif;font-size:26px;line-height:1.4}#spc .sp .q p{opacity:.85;margin-top:8px;font-size:14px}
#spc .loc{display:grid;grid-template-columns:1.1fr .9fr;gap:30px}
#spc .map{border-radius:26px;background:#e9dcc8 url(IMG_MAP) center/cover;min-height:380px;position:relative;overflow:hidden}
#spc .map{filter:var(--butter)}#spc .map:after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 50%,#3b2c2199)}
#spc .map span{position:absolute;left:28px;bottom:26px;z-index:2;color:#fff;font-family:'Gowun Batang',serif;font-size:24px}
#spc .info{background:var(--card);border:1px solid var(--line);border-radius:26px;padding:34px}
#spc .info dl{display:grid;grid-template-columns:90px 1fr;gap:14px 10px;font-size:15px;margin:20px 0 26px}#spc .info dt{color:var(--acc);font-weight:700}
#spc .info .bts{display:flex;gap:10px;flex-wrap:wrap}
#spc .ft{padding:40px 0 60px;font-size:13px;color:var(--sub);border-top:1px solid var(--line)}
#spc .mbar{display:none}
@media(max-width:900px){#spc .hero{grid-template-columns:1fr}#spc .hero .ph{min-height:340px;order:-1;margin:14px 16px 0;border-radius:28px}#spc .hero .tx{padding:44px 24px}
 #spc .mn{display:none}#spc h1{font-size:40px}#spc .w{padding:0 22px}#spc section{padding:64px 0}#spc h2{font-size:30px}#spc .sh{display:block}#spc .sh p{margin-top:10px}
 #spc .sig,#spc .mg,#spc .loc{grid-template-columns:1fr}#spc .sig{gap:18px}#spc .sg .im{aspect-ratio:4/3}
 #spc .sp{grid-template-columns:1fr 1fr;grid-template-rows:200px 200px 160px}#spc .sp .a{grid-row:auto;grid-column:span 2}#spc .sp .q{grid-column:span 2}
 #spc .hd .bt{display:none}
 #spc .mbar{display:grid;grid-template-columns:1fr 1fr 1fr;position:fixed;left:0;right:0;bottom:0;z-index:80;background:#3a2a20;color:#fff;font-size:14px;font-weight:700;text-align:center}
 #spc .mbar a{padding:16px 0}#spc .mbar a+a{border-left:1px solid #5a4636}#spc .mbar a:last-child{background:var(--acc)}#spc .ft{padding-bottom:90px}}
@media(min-width:601px) and (max-width:900px){#spc .sig{grid-template-columns:repeat(3,1fr);gap:14px}#spc .sg .im{aspect-ratio:1/1}}
"""
css=css.replace('IMG_HERO',img('1780495419766-6f59f08d465f')).replace('IMG_MAP',img('1728761390316-935ffeb3fbcc'))+'#spc img{filter:var(--butter)}'
def mi(n,p,d=''): return f'<div class="mi"><span>{n}{f"<small>{d}</small>" if d else ""}</span><i></i><b>{p}</b></div>'
html=f'''<link href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&amp;family=Noto+Sans+KR:wght@400;500;700&amp;display=swap" rel="stylesheet"><style>{css}</style>
<div id="spc">{ribbon(I)}
<div class="hd"><div class="w"><a class="lg" href="#spc"><i>보</i><span><b>보리밭 베이커리</b><small>BORI BAKERY CAFE</small></span></a>
<div class="mn"><a href="#spc-sig">오늘의 빵</a><a href="#spc-menu">메뉴</a><a href="#spc-space">공간</a><a href="#spc-loc">오시는 길</a></div>
<a class="bt a" href="#spc-loc">길찾기 · 예약</a></div></div>
<div class="hero"><div class="tx"><div class="ey">SINCE 2019 · 매일 아침 7시 굽는 빵</div><h1>천천히 구운 빵과<br>따뜻한 커피 한 잔</h1>
<p>우리 밀과 천연 발효종으로 매일 아침 굽는 작은 동네 빵집이에요. 갓 나온 빵 냄새가 나는 시간에 들러 주세요.</p>
<div class="bts"><a class="bt a" href="#spc-menu">메뉴 보기</a><a class="bt o" href="#spc-loc">오시는 길</a></div>
<div class="today"><div><b>영업 시간</b><span class="open">오늘 08:00 – 21:00</span></div><div><b>빵 나오는 시간</b>08:00 · 11:30 · 15:00</div><div><b>휴무</b>매주 월요일</div></div></div>
<div class="ph" role="img" aria-label="디저트와 커피"></div></div>
<section id="spc-sig"><div class="w"><div class="sh"><div><div class="ey">TODAY'S BAKE</div><h2>오늘 꼭 맛봐야 할 세 가지</h2></div><p>가장 많이 찾으시는 시그니처예요. 오후엔 일찍 떨어질 수 있어요.</p></div>
<div class="sig">
<div class="sg"><div class="im"><img src="{img('1763647872237-c76e660cf38b')}" alt="버터 크루아상" loading="lazy"></div><div class="t"><span class="tg">매일 08:00</span><div><b>버터 크루아상</b><span>4,200</span></div><p>프랑스 버터를 27겹 접어 바삭하게 구운 크루아상</p></div></div>
<div class="sg"><div class="im"><img src="{img('1571870251082-d965ef9e7530')}" alt="베리 갈레트" loading="lazy"></div><div class="t"><span class="tg">하루 20개</span><div><b>베리 갈레트</b><span>6,800</span></div><p>버터 반죽에 새콤한 베리 잼을 듬뿍 올린 시골식 파이</p></div></div>
<div class="sg"><div class="im"><img src="{img('1607919565782-d49c91cb46cd')}" alt="쿠키" loading="lazy"></div><div class="t"><span class="tg">선물 포장 가능</span><div><b>크림치즈 쿠키</b><span>3,800</span></div><p>바삭한 가장자리에 쫀득한 속, 커피와 잘 어울려요</p></div></div>
</div></div></section>
<section id="spc-menu" class="menu"><div class="w"><div class="sh"><div><div class="ey">MENU</div><h2>메뉴</h2></div><p>원두는 매주 직접 볶아요. 우유는 귀리 우유로 바꿀 수 있어요(+500).</p></div>
<div class="mg">
<div class="mc"><h3>커피</h3>{mi('아메리카노','4,500')}{mi('카페 라테','5,000')}{mi('보리 크림 라테','6,000','시그니처 · 고소한 볶은 보리 크림')}{mi('핸드드립','6,500','오늘의 원두')}</div>
<div class="mc"><h3>커피 아닌 음료</h3>{mi('밀크티','5,800')}{mi('유자 에이드','6,000')}{mi('따뜻한 쌍화 라테','6,200','겨울 한정')}{mi('제철 과일 주스','6,500')}</div>
<div class="mc"><h3>빵 · 디저트</h3>{mi('버터 크루아상','4,200')}{mi('베리 갈레트','6,800')}{mi('크림치즈 쿠키','3,800')}{mi('보리 깜빠뉴','7,800')}{mi('와플 · 아이스크림','8,500','주말 한정')}</div>
</div><p class="mnote">* 견본 홈페이지라 메뉴와 가격은 예시예요.</p></div></section>
<section id="spc-space"><div class="w"><div class="sh"><div><div class="ey">SPACE</div><h2>오래 머물러도 좋은 곳</h2></div><p>창가 자리 8석, 큰 테이블 2개. 노트북 작업은 평일 오후가 한적해요.</p></div>
<div class="sp"><div class="a"><img src="{img('1712730642507-d4ad0904e997')}" alt="카페 내부" loading="lazy"></div><div><img src="{img('1544031064-9de80864ade5')}" alt="밝은 테이블" loading="lazy"></div><div><img src="{img('1624878359797-3fa83912b96a')}" alt="창가 자리" loading="lazy"></div>
<div class="q"><b>“빵이 식기 전에 오세요”</b><p>매일 08:00 · 11:30 · 15:00, 세 번 구워요.</p></div></div></div></section>
<section id="spc-loc" style="padding-top:0"><div class="w"><div class="sh"><div><div class="ey">VISIT</div><h2>오시는 길</h2></div></div>
<div class="loc"><div class="map"><span>보리밭 베이커리 카페</span></div>
<div class="info"><b class="gb" style="font-size:22px">찾아오시는 길</b><dl><dt>주소</dt><dd>서울 ○○구 ○○로 12, 1층 (견본)</dd><dt>영업</dt><dd>화–일 08:00 – 21:00<br>월요일 휴무</dd><dt>주차</dt><dd>건물 뒤 2대 · 1시간 무료</dd><dt>예약</dt><dd>케이크 예약은 하루 전까지</dd></dl>
<div class="bts"><a class="bt a" href="#spc-loc">지도 앱으로 길찾기</a><a class="bt o" href="#spc-loc">전화 걸기</a></div></div></div></div></section>
<div class="ft"><div class="w">보리밭 베이커리 카페 · 견본 홈페이지 (사진: Unsplash) · <a href="/studio/" style="font-weight:700;border-bottom:1px solid">에이프릴숨 디자인이 만들었어요</a></div></div>
<div class="mbar"><a href="#spc-menu">메뉴</a><a href="#spc-loc">전화</a><a href="#spc-loc">길찾기</a></div>
</div>'''
open('sample-cafe.html','w').write(html)
