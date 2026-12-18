# python3 build.py <img_sha>  -> apps.html, apps-page.json (WP page body)
import json,sys
SHA=sys.argv[1]
CDN=f'https://cdn.jsdelivr.net/gh/sooim7579-star/control-tower@{SHA}/apps-portfolio/img/'
M='https://is1-ssl.mzstatic.com/image/thumb/'
def ic(p): return M+p+'/256x256bb.jpg'
IC={
 'rest':'Purple221/v4/f8/79/55/f879556c-b57b-b037-6c83-a8536643a3fd/AppIcon-0-0-1x_U007epad-0-1-85-220.png',
 'moa':'Purple221/v4/ce/38/aa/ce38aad3-8dee-0931-8c6a-04f07a642640/AppIcon-0-0-1x_U007epad-0-1-85-220.png',
 'med':'Purple221/v4/2a/d2/76/2ad276a6-6d18-5093-ed36-cfc2e2c83b24/AppIcon-0-0-1x_U007epad-0-1-85-220.png',
 'myeo':'Purple211/v4/db/03/c7/db03c763-8c65-2494-e3be-9acd882cd4a0/AppIcon-0-0-1x_U007epad-0-1-85-220.png',
 'bakery':'Purple221/v4/43/fe/69/43fe69be-e342-7064-055d-cbb4be2db184/AppIcon-0-0-1x_U007ephone-0-1-85-220.png',
 'macaron':'Purple221/v4/03/2b/ee/032bee23-4228-5e0c-bfa1-a044f5419b40/AppIcon-0-0-1x_U007ephone-0-1-85-220.png',
 'malang':'Purple211/v4/57/b8/28/57b828cb-8df5-e25e-4d21-55e3295b8f57/AppIcon-0-0-1x_U007ephone-0-1-85-220.png',
 'farm':'Purple211/v4/a6/9c/03/a69c032d-4dc3-615e-54e2-d1d16394189c/AppIcon-0-0-1x_U007ephone-0-1-85-220.png',
 'stairs':'Purple221/v4/96/69/14/96691447-3c6d-403d-9727-e2a2f522bf8f/AppIcon-0-0-1x_U007ephone-0-1-85-220.png',
 'cat':'Purple211/v4/49/eb/0c/49eb0cea-6e1a-431d-38b9-643e9efd4bc4/AppIcon-0-0-1x_U007ephone-0-1-85-220.png',
 'block':'Purple221/v4/e9/73/3b/e9733b35-9d69-56aa-ae46-20f74de08894/AppIcon-0-0-1x_U007ephone-0-1-85-220.png',
 'tile':'Purple211/v4/53/b4/8e/53b48e8a-5dcf-e49a-e55a-727e27e469c2/AppIcon-0-0-1x_U007ephone-0-1-85-220.png',
 'ripple':'Purple221/v4/db/20/8f/db208f30-829a-9c47-f85d-c92bf5b74dd0/AppIcon-0-0-1x_U007ephone-0-1-85-220.png',
 'fish':'Purple221/v4/ab/4d/64/ab4d642b-87c5-2e16-59be-c2be74dd4256/AppIcon-0-0-1x_U007ephone-0-1-85-220.png',
 'cafe':'Purple221/v4/87/2c/06/872c0680-9080-5b33-96a5-1c4e9ae939b0/AppIcon-0-0-1x_U007ephone-0-1-85-220.png'}
def icon(k):
    if k=='wanna': return 'https://wannastar.sumandshim.com/icon-512.png'
    if k=='chapel': return CDN+'chapel-online.jpg'
    return ic(IC[k])
AS=lambda i:f'https://apps.apple.com/kr/app/id{i}'
GP=lambda p:f'https://play.google.com/store/apps/details?id=com.aprilsoom.{p}'
# key, name, line, color a, color b, art, links
APPS=[
 ('rest','나의 쉼','감정 일기와 힐링 명상','#7fae96','#2f5a4b',None,[('App Store',AS(6777056869)),('Google Play',GP('mindbloomretreat')),('웹','https://sumandshim.com/my-rest/')]),
 ('moa','모아숨','차곡차곡 내일설계 가계부','#f4b0c2','#c4668a',None,[('App Store',AS(6833932507)),('Google Play',GP('moasoom')),('웹','https://moasoom-a1249.web.app')]),
 ('med','쉼성당 묵상','묵주기도와 매일 말씀','#c9b8f4','#6f58c9','muse-chapel.jpg',[('App Store',AS(6835324434)),('Google Play',GP('shimchapel')),('웹','https://shimchapel.sumandshim.com')]),
 ('chapel','온라인 쉼성당','언제든 들어가 초를 켜는 온라인 성당','#f5d199','#c3873f',None,[('웹','https://chapel.sumandshim.com')]),
 ('wanna','워나스타','사진으로 만드는 카드뉴스·릴스','#ffa8c0','#7a5ae0','muse-shop.jpg',[('Google Play',GP('wannastar')),('웹','https://wannastar.sumandshim.com')]),
 ('myeo','며느리는 다 알고 있다','이야기로 풀어 가는 선택 게임','#a48fb8','#3f3150',None,[('App Store',AS(6840029043)),('Google Play',GP('myeoneuri'))]),
]
GAMES=[('bakery','숨결 베이커리',6839485700,'soomgyeolbakery'),('macaron','마카롱 정리',6839485308,'macaronsort'),('malang','말랑 반죽',6839485916,'malangdough'),
 ('farm','느린 텃밭',6839486169,'neurinteotbat'),('stairs','구름 계단',6839486042,'cloudstairs'),('cat','냥이 꽃집',6839486320,'catflower'),
 ('block','블록 정원',6844542210,'blockgarden'),('tile','숨 타일',6844542482,'soomtile'),('ripple','잔물결 상점',6844542909,'rippleshop'),
 ('fish','붕어빵 노점',6844543139,'bungeostall'),('cafe','한모금 카페',6844543127,'hanmogeumcafe')]

CSS=open('style.css').read()
def links(ls,cls='pl'):
    return ''.join(f'<a class="{cls}" href="{u}" target="_blank" rel="noopener">{t}</a>' for t,u in ls)
cards=[]
for i,(k,n,l,a,b,art,ls) in enumerate(APPS):
    bg=(f'<img class="bg" src="{CDN}{art}" alt="" loading="lazy"><span class="sh" style="background:linear-gradient(180deg,{a}30 0%,{b}f0 72%)"></span>' if art
        else f'<span class="sh" style="background:linear-gradient(160deg,{a},{b})"></span><img class="gh" src="{icon(k)}" alt="" loading="lazy">')
    cards.append(f'<div class="cd" style="--d:{i}">{bg}<div class="in"><img class="ico" src="{icon(k)}" alt="{n} 아이콘" width="60" height="60"><h3>{n}</h3><p>{l}</p><div class="ft">{links(ls)}</div></div></div>')
gi=''.join(f'<img class="ico" src="{icon(g[0])}" alt="" loading="lazy">' for g in GAMES)
cards.append(f'<div class="cd gm" style="--d:6"><span class="sh"></span><div class="in"><span class="ey">GAMES</span><h3>힐링 게임 11종</h3><p>빵 굽기, 정리 퍼즐, 텃밭, 카페</p><div class="gi">{gi}</div><div class="ft"><a class="pl dk" href="#ap-all">전체 보기 ↓</a></div></div></div>')
def btn(k,n,sub,ls):
    first=ls[0][1]
    sh=[({'App Store':'iOS','Google Play':'Android'}.get(t,t),u) for t,u in ls]
    return f'<div class="bt"><a href="{first}" target="_blank" rel="noopener" class="bi"><img class="ico" src="{icon(k)}" alt="" loading="lazy"></a><div class="bx"><b>{n}</b><span>{links(sh,"tl")}</span></div></div>'
row1=''.join(btn(k,n,l,ls) for k,n,l,a,b,art,ls in APPS)
row2=''.join(f'<div class="bt g"><a href="{AS(i)}" target="_blank" rel="noopener" class="bi"><img class="ico" src="{icon(k)}" alt="" loading="lazy"></a><b>{n}</b><span><a class="tl" href="{AS(i)}" target="_blank" rel="noopener">iOS</a><a class="tl" href="{GP(p)}" target="_blank" rel="noopener">Android</a></span></div>' for k,n,i,p in GAMES)

HTML=f'''<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,500;1,600&display=swap">
<style>{CSS}</style>
<div id="ap"><div class="aur"></div>
<nav class="nv"><a class="lg" href="#ap-top">에이프릴숨 <i>apps</i></a><div><a href="https://sumandshim.com/">홈</a><a href="#ap-feat">대표 앱</a><a href="#ap-all">전체 목록</a><a class="cta" href="#ap-talk">문의하기</a></div></nav>
<header class="hr" id="ap-top"><div class="ht">
 <p class="ey">APRILSOOM APPS</p>
 <h1>쉼이 필요한 순간마다,<br><em>a little app</em> 하나씩</h1>
 <p class="sb">에이프릴숨이 직접 기획하고 디자인해 출시한 앱을 한곳에 모았어요. <br>마음 일기부터 가계부, 묵상, 가게 홍보, 쉬어 가는 게임까지.</p>
 <div class="hb"><a class="b1" href="#ap-all">앱 전체 보기</a><a class="b2" href="#ap-talk">앱·웹 제작 문의</a></div>
 <ul class="st"><li><b>6</b>앱·웹</li><li><b>11</b>게임</li><li><b>iOS · Android · 웹</b>어디서나</li></ul>
</div>
<div class="ha"><figure class="f1"><img src="{CDN}muse-chapel.jpg" alt=""></figure><figure class="f2"><img src="{CDN}muse-shop.jpg" alt=""></figure>
 <div class="fl i1"><img class="ico" src="{icon('rest')}" alt=""></div><div class="fl i2"><img class="ico" src="{icon('moa')}" alt=""></div><div class="fl i3"><img class="ico" src="{icon('bakery')}" alt=""></div><div class="fl i4"><img class="ico" src="{icon('wanna')}" alt=""></div></div>
</header>
<section class="fe" id="ap-feat"><div class="hd"><div><p class="ey">FEATURED</p><h2>에이프릴숨이 만든 <em>apps</em></h2></div><p class="hint">옆으로 넘겨 보세요 →</p></div>
<div class="rl">{''.join(cards)}</div></section>
<section class="al" id="ap-all"><div class="hd"><div><p class="ey">ALL APPS</p><h2>한눈에 보는 <em class="k">전체 목록</em></h2></div><p class="hint">아이콘을 누르면 스토어로 이동해요</p></div>
<div class="pn"><p class="lb">앱 · 웹</p><div class="r1">{row1}</div><hr><p class="lb">게임 11</p><div class="r2">{row2}</div></div></section>
<section class="tk" id="ap-talk"><div class="tb"><p class="ey">MAKE WITH US</p><h2>이런 앱, <br class="mb"><em class="k">함께 만들어 볼까요?</em></h2><p>기획부터 디자인, 스토어 출시까지 한 번에 상담해 드려요. 작업 범위를 듣고 맞춤 견적으로 안내해 드립니다.</p><a class="b1" href="mailto:support@sumandshim.com?subject=%EC%95%B1%C2%B7%EC%9B%B9%20%EC%A0%9C%EC%9E%91%20%EB%AC%B8%EC%9D%98">메일로 문의하기</a></div></section>
<footer class="fo">에이프릴숨(Aprilsoom) · 대표 양수임 · 사업자등록번호 121-66-64646 · 통신판매업 제2026-부산수영-0558호 · 문의 support@sumandshim.com</footer>
</div>'''
open('apps.html','w').write('<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>에이프릴숨 앱</title></head><body style="margin:0">'+HTML+'</body></html>')
json.dump({'title':'에이프릴숨 앱 포트폴리오','slug':'apps','status':'publish','password':'','comment_status':'closed','content':'<!-- wp:html -->\n'+HTML+'\n<!-- /wp:html -->'},open('apps-page.json','w'),ensure_ascii=False)
print('ok',len(HTML))
