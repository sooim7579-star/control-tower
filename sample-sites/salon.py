from common import *
I='sps'
css=hide(I,'#fbf6ec')+ribbon_css(I)+r"""
#sps{--bk:#f5ead2;--ink:#2a2420;--paper:#fdf9f1;--gold:#b8904f;--sub:#8a7f72;--butter:brightness(1.07) contrast(.93) saturate(1.08) sepia(.16);background:var(--paper);color:var(--ink);font-family:'Noto Sans KR',sans-serif;word-break:keep-all;-webkit-font-smoothing:antialiased;line-height:1.6;text-align:left}
#sps *{box-sizing:border-box;margin:0;padding:0}#sps a{color:inherit;text-decoration:none}#sps img{display:block;max-width:100%}
#sps .w{max-width:1240px;margin:0 auto;padding:0 32px}
#sps .pf{font-family:'Playfair Display',serif}
#sps .hd{position:relative;z-index:20;color:var(--ink);background:var(--paper)}
#sps .hd .w{display:flex;justify-content:space-between;align-items:center;height:86px}
#sps .lg{font-family:'Playfair Display',serif;font-size:26px;letter-spacing:.18em;font-weight:700}
#sps .mn{display:flex;gap:34px;font-size:13px;letter-spacing:.14em}
#sps .bt{display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:16px 30px;font-weight:700;font-size:14px;letter-spacing:.08em;white-space:nowrap}
#sps .bt{border-radius:999px}#sps .bt.g{background:var(--ink);color:#fdf9f1}#sps .bt.ol{border:1px solid var(--ink);color:var(--ink)}#sps .bt.k{background:var(--ink);color:#fff}
#sps .hero{position:relative;background:var(--paper);color:var(--ink);padding:30px 0 90px}
#sps .hero .w{display:grid;grid-template-columns:1.05fr .95fr;gap:56px;align-items:center}
#sps .hero .ph{border-radius:260px 260px 20px 20px;overflow:hidden;aspect-ratio:4/5;box-shadow:0 40px 80px -40px #8a6a3a55}#sps .hero .ph img{width:100%;height:100%;object-fit:cover}
#sps .hero .tag{display:inline-block;margin-top:34px;background:#f5ead2;border-radius:999px;padding:10px 18px;font-size:14px;color:#6b5a44}
#sps .hero h1{font-family:'Playfair Display',serif;font-size:min(13vw,150px);line-height:.92;letter-spacing:-.02em;font-weight:700;color:var(--ink);margin-top:18px}
#sps .hero h1 em{font-style:italic;font-weight:400;color:var(--gold)}
#sps .hero .row{margin-top:26px}
#sps .hero p{font-size:18px;max-width:440px;color:#6b5f52}
#sps .hero .bts{display:flex;gap:10px;margin-top:30px}
#sps section{padding:110px 0}
#sps .ey{font-size:12px;letter-spacing:.4em;color:var(--gold);font-weight:700}
#sps h2{font-family:'Noto Serif KR',serif;font-size:42px;line-height:1.3;font-weight:900;margin-top:12px;color:inherit}
#sps h2 em{font-family:'Playfair Display',serif;font-style:italic;font-weight:400}
#sps .sh{display:flex;justify-content:space-between;align-items:flex-end;gap:30px;margin-bottom:46px}#sps .sh p{color:var(--sub);max-width:380px}
#sps .svc{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
#sps .sv{background:#fff;display:flex;flex-direction:column;border-radius:22px;overflow:hidden;box-shadow:0 20px 50px -34px #8a6a3a66}
#sps .sv .im{aspect-ratio:4/5;overflow:hidden}#sps .sv img{width:100%;height:100%;object-fit:cover;transition:transform .6s}#sps .sv:hover img{transform:scale(1.04)}
#sps .sv .t{padding:26px 26px 30px}#sps .sv .n{font-family:'Playfair Display',serif;font-size:13px;color:var(--gold);letter-spacing:.2em}
#sps .sv b{display:block;font-size:22px;margin:6px 0}#sps .sv p{color:var(--sub);font-size:14px}
#sps .sv .m{display:flex;justify-content:space-between;margin-top:16px;padding-top:14px;border-top:1px solid #efe5d3;font-size:14px}#sps .sv .m strong{font-size:16px}
#sps .dark{background:var(--bk);color:var(--ink)}#sps .dark .sh p{color:#7a6c5a}
#sps .pr{display:grid;grid-template-columns:1fr 1fr;gap:0 80px}
#sps .pg h3{font-family:'Playfair Display',serif;font-size:28px;font-weight:400;font-style:italic;color:var(--gold);margin:26px 0 8px}
#sps .pi{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:16px 0;border-bottom:1px solid #e4d5b8;font-size:16px}
#sps .pi small{display:block;color:#8a7f72;font-size:13px}#sps .pi b{font-size:17px;white-space:nowrap}
#sps .pnote{margin-top:30px;font-size:13px;color:#8a7f72}
#sps .ds{display:grid;grid-template-columns:repeat(3,1fr);gap:26px}
#sps .d{background:#fff;border-radius:22px;padding:30px}
#sps .d .mo{width:84px;height:84px;border-radius:50%;background:#f5ead2;color:var(--gold);display:grid;place-items:center;font-family:'Playfair Display',serif;font-size:30px;font-style:italic;margin-bottom:20px}
#sps .d b{font-size:20px}#sps .d span{display:block;font-size:13px;color:var(--gold);letter-spacing:.12em;margin:4px 0 12px;font-weight:700}#sps .d p{color:var(--sub);font-size:14px}
#sps .gal{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}#sps .gal img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:18px}
#sps .gal div:nth-child(2){margin-top:60px}#sps .gal div:nth-child(4){margin-top:60px}
#sps .bk{background:#f1dfb4;color:var(--ink);padding:80px 0}
#sps .bk .w{display:flex;justify-content:space-between;align-items:center;gap:30px;flex-wrap:wrap}
#sps .bk h2{margin:0}#sps .bk p{margin-top:10px}
#sps .bk dl{display:grid;grid-template-columns:80px 1fr;gap:8px;font-size:15px;margin-top:20px}#sps .bk dt{font-weight:700}
#sps .ft{background:#fbf6ec;color:#8a7f72;font-size:13px;padding:34px 0 50px}
#sps .mbar{display:none}
@media(max-width:900px){#sps .mn{display:none}#sps .w{padding:0 22px}#sps .hero .w{grid-template-columns:1fr;gap:30px}#sps .hero .ph{order:-1;aspect-ratio:1/1}#sps .hero h1{font-size:22vw}
 #sps section{padding:70px 0}#sps h2{font-size:30px}#sps .sh{display:block}#sps .sh p{margin-top:10px}
 #sps .svc,#sps .pr,#sps .ds{grid-template-columns:1fr}#sps .gal{grid-template-columns:1fr 1fr}#sps .gal div{margin-top:0!important}
 #sps .hd .bt{display:none}#sps .hero .bts{width:100%}#sps .hero .bts .bt{flex:1}
 #sps .mbar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:80;background:var(--ink);color:#fdf9f1;justify-content:center;padding:17px;font-weight:700;letter-spacing:.06em}#sps .ft{padding-bottom:90px}}
"""
css+='#sps img{filter:var(--butter)}#sps .bk .ey{color:var(--ink)!important}'
def sv(n,i,t,d,dur,p): return f'<div class="sv"><div class="im"><img src="{img(i)}" alt="{t}" loading="lazy"></div><div class="t"><div class="n">{n}</div><b>{t}</b><p>{d}</p><div class="m"><span>약 {dur}</span><strong>{p}</strong></div></div></div>'
def pi(n,p,d=''): return f'<div class="pi"><span>{n}{f"<small>{d}</small>" if d else ""}</span><b>{p}</b></div>'
html=f'''<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&amp;family=Noto+Serif+KR:wght@700;900&amp;family=Noto+Sans+KR:wght@400;500;700&amp;display=swap" rel="stylesheet"><style>{css}</style>
<div id="sps">{ribbon(I)}
<div style="position:relative"><div class="hd"><div class="w"><a class="lg" href="#sps">MONO</a><div class="mn"><a href="#sps-svc">SERVICE</a><a href="#sps-price">PRICE</a><a href="#sps-team">DESIGNER</a><a href="#sps-book">BOOKING</a></div><a class="bt ol" href="#sps-book">예약하기</a></div></div>
<div class="hero"><div class="w"><div><div class="ey">HAIR STUDIO · 1:1 PRIVATE</div><h1>MONO<br><em>hair</em></h1>
<div class="row"><p>한 번에 한 손님만. 상담부터 마무리까지 같은 디자이너가 처음부터 끝까지 맡아요.</p><div class="bts"><a class="bt g" href="#sps-book">예약하기</a><a class="bt ol" href="#sps-price">가격 보기</a></div><span class="tag">☀ 오늘 오후 3시 · 5시 예약 가능 (예시)</span></div></div><div class="ph"><img src="IMGH" alt="밝은 MONO hair 매장"></div></div></div></div>
<section id="sps-svc"><div class="w"><div class="sh"><div><div class="ey">SIGNATURE</div><h2>모노가 잘하는 <em>세 가지</em></h2></div><p>얼굴형과 머릿결을 먼저 보고, 집에서도 손질하기 쉬운 스타일을 제안해요.</p></div>
<div class="svc">{sv('01','1580618672591-eb180b1a973f','디자인 컷','두상과 가르마를 살리는 맞춤 커트, 손질법까지 알려 드려요','60분','35,000~')}{sv('02','1629397685944-7073f5589754','볼륨 매직 · 펌','뿌리 볼륨은 살리고 끝은 자연스럽게, 손상은 줄이는 펌','150분','120,000~')}{sv('03','1560869713-bf165a9cfac1','톤 다운 컬러','피부 톤에 맞춘 차분한 컬러, 6주 뒤 리터치 안내','120분','95,000~')}</div></div></section>
<section id="sps-price" class="dark"><div class="w"><div class="sh"><div><div class="ey">PRICE LIST</div><h2>가격표</h2></div><p>기장과 숱에 따라 달라질 수 있어요. 시술 전에 최종 가격을 꼭 먼저 말씀드려요.</p></div>
<div class="pr"><div class="pg"><h3>Cut</h3>{pi('디자인 컷','35,000','샴푸 · 드라이 포함')}{pi('앞머리 컷','10,000')}{pi('남성 컷','28,000')}<h3>Perm</h3>{pi('볼륨 매직','120,000~','어깨 기장 기준')}{pi('셋팅 펌','140,000~')}</div>
<div class="pg"><h3>Color</h3>{pi('톤 다운 컬러','95,000~')}{pi('뿌리 염색','60,000~')}{pi('탈색 1회','70,000~')}<h3>Care</h3>{pi('두피 스케일링','40,000')}{pi('단백질 클리닉','50,000~','시술과 함께 받으면 −10,000')}</div></div>
<p class="pnote">* 견본 홈페이지라 가격은 예시예요.</p></div></section>
<section id="sps-team"><div class="w"><div class="sh"><div><div class="ey">DESIGNER</div><h2>디자이너</h2></div><p>원하는 디자이너를 골라 예약하실 수 있어요.</p></div>
<div class="ds"><div class="d"><div class="mo">J</div><b>제이 원장</b><span>CUT · STYLING</span><p>경력 12년. 손질이 쉬운 단발과 레이어드 컷을 가장 좋아해요.</p></div>
<div class="d"><div class="mo">S</div><b>소라 실장</b><span>PERM · VOLUME</span><p>가는 머릿결 볼륨 펌 전문. 손상 적은 약제만 써요.</p></div>
<div class="d"><div class="mo">H</div><b>하루 디자이너</b><span>COLOR</span><p>피부 톤 진단 후 컬러 제안. 톤 다운·애쉬 계열이 특기예요.</p></div></div></div></section>
<section style="padding-top:0"><div class="w"><div class="sh"><div><div class="ey">STYLE BOOK</div><h2>스타일 북</h2></div></div>
<div class="gal"><div><img src="{img('1633681926022-84c23e8cb2d6')}" alt="" loading="lazy"></div><div><img src="{img('1560869713-7d0a29430803')}" alt="" loading="lazy"></div><div><img src="{img('1521590832167-7bcbfaa6381f')}" alt="" loading="lazy"></div><div><img src="{img('1633681926019-03bd9325ec20')}" alt="" loading="lazy"></div></div></div></section>
<div id="sps-book" class="bk"><div class="w"><div><div class="ey">BOOKING</div><h2>원하는 시간에<br>예약하세요</h2>
<dl><dt>영업</dt><dd>화–토 10:00 – 20:00 · 일 11:00 – 18:00</dd><dt>휴무</dt><dd>매주 월요일</dd><dt>위치</dt><dd>서울 ○○구 ○○로 34, 2층 (견본)</dd></dl></div>
<div style="display:flex;flex-direction:column;gap:10px"><a class="bt k" href="#sps-book">온라인 예약하기</a><a class="bt k" style="background:transparent;color:var(--ink);border:1px solid var(--ink)" href="#sps-book">카카오톡 문의</a></div></div></div>
<div class="ft"><div class="w">MONO hair studio · 견본 홈페이지 (사진: Unsplash) · <a href="/studio/" style="color:#8a6a3a;font-weight:700">에이프릴숨 디자인이 만들었어요</a></div></div>
<a class="mbar" href="#sps-book">예약하기</a>
</div>'''
html=html.replace('IMGH',img('1626383137804-ff908d2753a2'))
open('sample-salon.html','w').write(html)
