from common import *
I='spa'
css=hide(I,'#ffffff')+ribbon_css(I)+r"""
#spa{--nv:#14213d;--ink:#18223a;--sub:#5d6782;--sky:#eef3ff;--y:#ffc845;--bl:#2f5bea;--line:#e9e6d8;--butter:brightness(1.07) contrast(.93) saturate(1.08) sepia(.16);background:#fff;color:var(--ink);font-family:'Noto Sans KR',sans-serif;word-break:keep-all;-webkit-font-smoothing:antialiased;line-height:1.6;text-align:left}
#spa *{box-sizing:border-box;margin:0;padding:0}#spa a{color:inherit;text-decoration:none}#spa img{display:block;max-width:100%}
#spa .w{max-width:1180px;margin:0 auto;padding:0 28px}
#spa .hd{position:sticky;top:0;z-index:50;background:#fffffff0;backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
#spa .hd .w{display:flex;justify-content:space-between;align-items:center;height:72px}
#spa .lg{display:flex;align-items:center;gap:10px;font-weight:900;font-size:20px}#spa .lg i{width:36px;height:36px;border-radius:10px;background:var(--nv);color:var(--y);display:grid;place-items:center;font-style:normal;font-size:18px}
#spa .mn{display:flex;gap:30px;font-size:15px;color:var(--sub);font-weight:500}
#spa .bt{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:14px;padding:15px 24px;font-weight:700;font-size:15px;white-space:nowrap}
#spa .bt.y{background:var(--y);color:var(--nv)}#spa .bt.n{background:var(--nv);color:#fff}#spa .bt.o{border:1.5px solid var(--line);background:#fff}
#spa .hero{background:linear-gradient(160deg,#fff6d6 0%,#fffbef 55%,#eef4ff 100%);color:var(--ink);overflow:hidden}
#spa .hero .w{display:grid;grid-template-columns:1.1fr .9fr;gap:50px;align-items:center;padding-top:80px;padding-bottom:80px}
#spa .pill{display:inline-block;background:#fff;border:1px solid #f3dc9a;border-radius:999px;padding:7px 14px;font-size:13px;font-weight:700;color:#8a6200}
#spa h1{font-size:54px;line-height:1.28;font-weight:900;margin:22px 0 20px;letter-spacing:-.02em;color:var(--nv)}#spa h1 em{font-style:normal;color:var(--nv);background:linear-gradient(transparent 58%,#ffd666 58%)}
#spa .hero p{font-size:17px;color:var(--sub);max-width:500px}
#spa .hero .bts{display:flex;gap:10px;margin-top:32px;flex-wrap:wrap}
#spa .hero .bt.o{background:#fff;color:var(--nv);border-color:#e3dcc4}#spa .hero .bt.y{box-shadow:0 14px 30px -14px #e0a80088}
#spa .hi{position:relative}#spa .hi img{border-radius:28px;width:100%;aspect-ratio:4/5;object-fit:cover}
#spa .badge{position:absolute;left:-28px;bottom:40px;background:#fff;color:var(--nv);border-radius:20px;padding:18px 22px;box-shadow:0 24px 44px -22px #14213d55}
#spa .badge b{display:block;font-size:22px;font-weight:900}#spa .badge span{font-size:13px;color:var(--sub)}
#spa section{padding:100px 0}
#spa .ey{font-size:13px;font-weight:800;color:var(--bl);letter-spacing:.06em}
#spa h2{font-size:38px;line-height:1.35;font-weight:900;margin-top:10px;letter-spacing:-.02em;color:var(--ink)}
#spa .sh{display:flex;justify-content:space-between;align-items:flex-end;gap:30px;margin-bottom:42px}#spa .sh p{color:var(--sub);max-width:400px}
#spa .how{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
#spa .hw{background:#fff8e3;border-radius:24px;padding:32px 28px}
#spa .hw .no{width:48px;height:48px;border-radius:14px;background:var(--nv);color:var(--y);display:grid;place-items:center;font-weight:900;font-size:20px;margin-bottom:20px}
#spa .hw b{font-size:20px}#spa .hw p{color:var(--sub);font-size:15px;margin-top:8px}
#spa .cls{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
#spa .cl{border:1px solid var(--line);border-radius:24px;padding:30px 28px;display:flex;flex-direction:column}
#spa .cl .lv{display:inline-block;font-size:12px;font-weight:800;border-radius:8px;padding:5px 10px;background:var(--sky);color:var(--bl);align-self:flex-start}
#spa .cl b{font-size:22px;margin:14px 0 6px}#spa .cl p{color:var(--sub);font-size:14px;flex:1}
#spa .cl ul{list-style:none;margin:18px 0;font-size:14px;line-height:2}#spa .cl li:before{content:'✓ ';color:var(--bl);font-weight:900}
#spa .cl .fee{border-top:1px dashed var(--line);padding-top:14px;font-size:14px;color:var(--sub)}#spa .cl .fee strong{color:var(--ink);font-size:18px}
#spa .tt{background:#fffaeb}
#spa table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border-radius:20px;overflow:hidden;font-size:15px;border:1px solid var(--line)}
#spa th,#spa td{padding:16px 14px;text-align:center;border-bottom:1px solid var(--line)}#spa th{background:var(--nv);color:#fff;font-weight:700}
#spa td:first-child{font-weight:800;text-align:left;padding-left:22px}#spa tr:last-child td{border-bottom:0}
#spa .c{display:inline-block;background:#fff4d1;color:#8a6200;border-radius:8px;padding:3px 9px;font-weight:700;font-size:13px}
#spa .tnote{margin-top:14px;font-size:13px;color:var(--sub)}
#spa .tc{display:grid;grid-template-columns:1fr 1fr;gap:20px}
#spa .t{display:flex;gap:22px;border:1px solid var(--line);border-radius:24px;padding:28px}
#spa .t .av{flex:none;width:76px;height:76px;border-radius:22px;background:var(--nv);color:var(--y);display:grid;place-items:center;font-size:28px;font-weight:900}
#spa .t b{font-size:19px}#spa .t span{display:block;color:var(--bl);font-weight:700;font-size:13px;margin:2px 0 8px}#spa .t p{color:var(--sub);font-size:14px}
#spa .ph2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:20px}#spa .ph2 img{border-radius:20px;width:100%;aspect-ratio:16/10;object-fit:cover}
#spa .faq{display:grid;gap:12px}#spa details{border:1px solid var(--line);border-radius:18px;padding:20px 24px}#spa summary{font-weight:800;cursor:pointer;font-size:16px}#spa details p{color:var(--sub);margin-top:10px;font-size:15px}
#spa .cta{background:var(--y);border-radius:30px;padding:56px;display:flex;justify-content:space-between;align-items:center;gap:30px}
#spa .cta h2{margin:0}#spa .cta p{color:#5a4a10;margin-top:8px}
#spa .ft{border-top:1px solid var(--line);padding:36px 0 56px;font-size:13px;color:var(--sub);line-height:1.9}
#spa .mbar{display:none}
@media(max-width:900px){#spa .mn{display:none}#spa .w{padding:0 22px}#spa .hero .w{grid-template-columns:1fr;padding-top:50px;padding-bottom:50px}#spa h1{font-size:36px}
 #spa .badge{left:14px}#spa section{padding:64px 0}#spa h2{font-size:28px}#spa .sh{display:block}#spa .sh p{margin-top:10px}
 #spa .how,#spa .cls,#spa .tc{grid-template-columns:1fr}#spa .tbl{overflow-x:auto}#spa table{min-width:560px}
 #spa .cta{display:block;padding:34px 26px}#spa .cta .bt{margin-top:20px;width:100%}#spa .hd .bt{padding:11px 14px;font-size:13px}
 #spa .mbar{display:grid;grid-template-columns:1fr 1.4fr;position:fixed;left:0;right:0;bottom:0;z-index:80;font-weight:800;text-align:center}
 #spa .mbar a{padding:17px 0}#spa .mbar a:first-child{background:var(--nv);color:#fff}#spa .mbar a:last-child{background:var(--y);color:var(--nv)}#spa .ft{padding-bottom:90px}}
#spa img{filter:var(--butter)}
"""
html=f'''<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800;900&amp;display=swap" rel="stylesheet"><style>{css}</style>
<div id="spa">{ribbon(I)}
<div class="hd"><div class="w"><a class="lg" href="#spa"><i>∑</i>온새 수학</a><div class="mn"><a href="#spa-how">수업 방식</a><a href="#spa-class">반 안내</a><a href="#spa-time">시간표</a><a href="#spa-faq">자주 묻는 질문</a></div><a class="bt y" href="#spa-apply">레벨테스트 신청</a></div></div>
<div class="hero"><div class="w"><div><span class="pill">초5 – 고2 · 소수 정예 8명</span><h1>개념이 쌓이면<br>점수는 <em>따라와요</em></h1>
<p>진도를 빨리 빼는 대신, 아이가 혼자 설명할 수 있을 때까지 같이 가요. 매주 개념 테스트와 오답 노트로 빈칸을 바로 메워요.</p>
<div class="bts"><a class="bt y" href="#spa-apply">무료 레벨테스트 신청</a><a class="bt o" href="#spa-time">시간표 보기</a></div></div>
<div class="hi"><img src="{img('1514369118554-e20d93546b30')}" alt="공부하는 학생"><div class="badge"><b>매주 1회</b><span>학부모님께 학습 리포트 발송</span></div></div></div></div>
<section id="spa-how"><div class="w"><div class="sh"><div><div class="ey">HOW WE TEACH</div><h2>수업은 이렇게 진행돼요</h2></div><p>한 반 8명까지만 받아요. 질문이 많은 아이도, 조용한 아이도 놓치지 않으려고요.</p></div>
<div class="how"><div class="hw"><div class="no">1</div><b>개념 설명 20분</b><p>교과서 순서대로, 왜 그렇게 되는지부터 짚어요.</p></div><div class="hw"><div class="no">2</div><b>직접 풀고 말로 설명</b><p>푼 문제를 친구에게 설명하듯 말해 보며 진짜 이해했는지 확인해요.</p></div><div class="hw"><div class="no">3</div><b>오답 노트 · 주간 테스트</b><p>틀린 문제는 그 주 안에 다시 풀고, 결과는 리포트로 보내 드려요.</p></div></div></div></section>
<section id="spa-class" style="padding-top:0"><div class="w"><div class="sh"><div><div class="ey">CLASSES</div><h2>학년별 반 안내</h2></div><p>레벨테스트 결과에 맞춰 반을 배정해요.</p></div>
<div class="cls"><div class="cl"><span class="lv">초등 5–6</span><b>기초 다지기반</b><p>분수·도형처럼 중등에서 흔들리는 부분을 미리 단단하게.</p><ul><li>주 2회 · 90분</li><li>연산 습관 점검</li><li>교과 개념 + 사고력</li></ul><div class="fee">월 수강료 <strong>220,000원</strong></div></div>
<div class="cl"><span class="lv">중등 1–3</span><b>내신 · 선행반</b><p>학교별 기출 분석으로 내신을 챙기고, 한 학기 선행을 함께.</p><ul><li>주 3회 · 120분</li><li>학교별 내신 대비</li><li>시험 4주 전 집중반</li></ul><div class="fee">월 수강료 <strong>320,000원</strong></div></div>
<div class="cl"><span class="lv">고등 1–2</span><b>수능 기초 · 내신반</b><p>수학Ⅰ·Ⅱ 개념 정리와 내신, 모의고사 유형까지.</p><ul><li>주 3회 · 150분</li><li>모의고사 분석</li><li>1:1 질문 시간</li></ul><div class="fee">월 수강료 <strong>420,000원</strong></div></div></div>
<p class="tnote">* 견본 홈페이지라 수강료는 예시예요. 실제 학원은 교육청에 신고한 수강료를 표시해야 해요.</p></div></section>
<section id="spa-time" class="tt"><div class="w"><div class="sh"><div><div class="ey">TIMETABLE</div><h2>이번 학기 시간표</h2></div><p>빈자리가 있는 반은 노란색으로 표시했어요.</p></div>
<div class="tbl"><table><tr><th>반</th><th>월</th><th>화</th><th>수</th><th>목</th><th>금</th></tr>
<tr><td>초등 기초</td><td>16:00</td><td>–</td><td>16:00</td><td>–</td><td>–</td></tr>
<tr><td>중1 내신 · 선행</td><td>17:30</td><td>–</td><td>17:30</td><td>–</td><td>17:30 <span class="c">2자리</span></td></tr>
<tr><td>중2 내신 · 선행</td><td>–</td><td>17:30</td><td>–</td><td>17:30</td><td>17:30</td></tr>
<tr><td>중3 내신 · 선행</td><td>19:30</td><td>–</td><td>19:30</td><td>–</td><td>19:30 <span class="c">1자리</span></td></tr>
<tr><td>고1–2 수능 · 내신</td><td>–</td><td>19:30</td><td>–</td><td>19:30</td><td>토 14:00</td></tr></table></div></div></section>
<section><div class="w"><div class="sh"><div><div class="ey">TEACHERS</div><h2>선생님 소개</h2></div></div>
<div class="tc"><div class="t"><div class="av">김</div><div><b>김온새 원장</b><span>중·고등 수학</span><p>수학교육 전공. 개념을 말로 설명하게 하는 수업을 10년째 하고 있어요.</p></div></div>
<div class="t"><div class="av">이</div><div><b>이하늘 선생님</b><span>초등 · 중등 기초</span><p>연산 습관과 문장제 풀이를 차근차근, 아이 속도에 맞춰 가요.</p></div></div></div>
<div class="ph2"><img src="{img('1761208662734-fb46f1398551')}" alt="" loading="lazy"><img src="{img('1751987884820-2d604c6300b4')}" alt="" loading="lazy"></div></div></section>
<section id="spa-faq" style="padding-top:0"><div class="w"><div class="sh"><div><div class="ey">FAQ</div><h2>자주 묻는 질문</h2></div></div>
<div class="faq"><details open><summary>레벨테스트는 어떻게 보나요?</summary><p>학원에서 40분 동안 보고, 결과는 다음 날 상담 때 같이 봐요. 비용은 없어요.</p></details>
<details><summary>중간에 들어가도 따라갈 수 있나요?</summary><p>처음 2주는 보충 시간을 따로 잡아 빈 부분을 채워 드려요.</p></details>
<details><summary>결석하면 보강이 되나요?</summary><p>미리 알려 주시면 같은 주 안에 다른 반 수업으로 보강해요.</p></details>
<details><summary>학습 리포트는 어떻게 받나요?</summary><p>매주 금요일 저녁, 테스트 점수와 오답 유형을 문자로 보내 드려요.</p></details></div></div></section>
<section id="spa-apply" style="padding-top:0"><div class="w"><div class="cta"><div><h2>우리 아이 지금 어디쯤일까요?</h2><p>무료 레벨테스트로 시작해요. 상담 후 등록하지 않으셔도 괜찮아요.</p></div><a class="bt n" href="#spa-apply">레벨테스트 신청하기</a></div></div></section>
<div class="ft"><div class="w">온새 수학학원 · 서울 ○○구 ○○로 56, 3층 (견본) · 학원 등록번호 제○○○호(견본)<br>견본 홈페이지 (사진: Unsplash) · <a href="/studio/" style="font-weight:700;color:#2f5bea">에이프릴숨 디자인이 만들었어요</a></div></div>
<div class="mbar"><a href="#spa-time">시간표</a><a href="#spa-apply">레벨테스트 신청</a></div>
</div>'''
open('sample-academy.html','w').write(html)
