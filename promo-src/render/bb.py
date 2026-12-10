import sys; sys.path.insert(0,'/home/user/promo')
from scenes import *
B=SRC+'brunch/'; E=SRC+'beach/'
pb=[B+'photos/%d.jpg'%i for i in range(1,6)]; pe=[E+'photos/%d.jpg'%i for i in range(1,7)]
mix=[pb[0],pe[0],pb[1],pe[1],pb[3],pe[5]]
v7=['/tmp/ws/rf_brunch/%04d.jpg'%i for i in range(20,260,2)][:60]+['/tmp/ws/rf_beach/%04d.jpg'%i for i in range(20,300,2)][:60]
r=Reel(sys.argv[1])
r.add(2.5, s_hook(mix,'맛집 사진, 여행 사진','갤러리에만 쌓여 있죠?','갤러리',per=0.42))
r.add(2.0, s_made('사진만 고르면\n분위기까지 알아서','WannaStar'))
r.add(2.6, s_story(B+'result_top.png','브런치 사진 5장은','선명하고 생생하게',strip=pb,accent=(214,52,80)))
r.add(0.6*8, s_cards([B+'card_%d.jpg'%i for i in range(8)],'브런치 카드뉴스',per=0.6))
r.add(2.6, s_story(E+'result_top.png','바다 사진 6장은','맑고 산뜻하게',strip=pe,accent=(18,150,166)))
r.add(0.6*8, s_cards([E+'card_%d.jpg'%i for i in range(8)],'바다 카드뉴스',per=0.6))
if v7: r.add(4.0, s_reel(v7,'릴스도 자동으로','블로그 글·캡션까지 한 번에'))
r.add(3.4, s_cta())
prev=[int(x*30) for x in [0.2,6.0,15.0,20.5,21.8,23.5,25.5]]
print(r.render('/tmp/ws/prev_bb',prev))
