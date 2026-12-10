import sys; sys.path.insert(0,'/home/user/promo')
from scenes import *
S=SRC+'cafe/'
ph=[S+'photos/%d.jpg'%i for i in range(1,7)]
v7=['/tmp/ws/rf_cafe/%04d.jpg'%i for i in range(20,500,2)][:120]
r=Reel(sys.argv[1])
r.add(2.6, s_hook(ph,'사진은 많은데','올릴 콘텐츠가 없었어요','콘텐츠'))
r.add(2.1, s_made('그래서\n직접 만들었어요','WannaStar'))
r.add(3.0, s_pick(ph,'카페 사진 6장만 골랐어요'))
r.add(2.8, s_story(S+'result_top.png','사진을 읽고','이야기·분위기까지'))
r.add(0.78*7, s_cards([S+'card_%d.jpg'%i for i in range(7)],'카드뉴스 7장 완성'))
if v7: r.add(4.0, s_reel(v7,'릴스도 자동으로','블로그 글·캡션까지 한 번에'))
r.add(3.4, s_cta())
prev=[int(x*30) for x in [0.3,3.2,6.0,9.5,16.0,18.0,19.5,21.5,23.5]]
print(r.render('/tmp/ws/prev_cafe',prev))
