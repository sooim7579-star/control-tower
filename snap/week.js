/* WannaStar — 일주일치 포스팅 + 내 가게 정보 (2026-12-11)
   - 사진 최대 10장 → 월~일 7개 포스팅(카드·릴스·캡션·해시태그·추천 시각), 날짜별 미리보기, 하루만 다시 만들기, 캘린더 알림
   - 내 가게: 가게·메뉴·가격·주소·영업시간·기본 말투·해시태그·광고 표기를 한 번 저장 → 다음부터 자동 채우기 */
(function(){
'use strict';
var B=window.WSW;if(!B)return;
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var CFG=window.SNAP_CONFIG||{};
var WEEK_COST=CFG.WEEK_COST||5,REDO_FREE=CFG.REDO_FREE==null?2:CFG.REDO_FREE;
var LI=['ko','en','ja','zh-CN','zh-TW','es','pt','fr','de','id','vi','th'].indexOf(B.LANG);if(LI<0)LI=1;

/* ---------- 문구 (12개 언어: ko en ja zh-CN zh-TW es pt fr de id vi th) ---------- */
var W={
mOne:['한 세트','One set','1セット','一套','一套','Un set','Um kit','Un lot','Ein Set','Satu set','Một bộ','1 ชุด'],
mOneS:['블로그·카드·릴스·유튜브를 한 번에','Blog, cards, Reel & YouTube at once','ブログ・カード・リール・YouTubeを一度に','博客·卡片·短视频·YouTube 一次完成','部落格·卡片·短影音·YouTube 一次完成','Blog, carrusel, Reel y YouTube','Blog, carrossel, Reel e YouTube','Blog, carrousel, Reel et YouTube','Blog, Karussell, Reel & YouTube','Blog, kartu, Reels & YouTube','Blog, thẻ, Reels & YouTube','บล็อก การ์ด รีลส์ และ YouTube'],
mWeek:['일주일치','One week','1週間分','一周份','一週份','Una semana','Uma semana','Une semaine','Eine Woche','Satu minggu','Một tuần','1 สัปดาห์'],
mWeekS:['월~일 7개 포스팅을 한 번에','7 posts, Mon to Sun, in one go','月〜日の7投稿をまとめて','周一到周日 7 篇一次完成','週一到週日 7 篇一次完成','7 posts de lunes a domingo','7 posts de segunda a domingo','7 posts du lundi au dimanche','7 Posts von Mo bis So','7 posting Senin–Minggu','7 bài từ T2 đến CN','7 โพสต์ จันทร์–อาทิตย์'],
cost1:['1회','1 credit','1回','1 次','1 次','1 crédito','1 crédito','1 crédit','1 Credit','1 kredit','1 lượt','1 เครดิต'],
cost:['{n}회','{n} credits','{n}回','{n} 次','{n} 次','{n} créditos','{n} créditos','{n} crédits','{n} Credits','{n} kredit','{n} lượt','{n} เครดิต'],
isNew:['NEW','NEW','NEW','NEW','NEW','NEW','NEW','NEW','NEW','NEW','NEW','NEW'],
wHint:['최대 10장. AI가 사진을 날짜별로 나눠 월요일부터 일요일까지 하루 1개씩 배정해요.','Up to 10. AI splits them across the week, one post a day from Monday to Sunday.','最大10枚。AIが写真を日ごとに分け、月曜から日曜まで1日1投稿に割り振ります。','最多 10 张。AI 会按日期分配照片，周一到周日每天一篇。','最多 10 張。AI 會依日期分配照片，週一到週日每天一篇。','Hasta 10. La IA las reparte en la semana, un post al día de lunes a domingo.','Até 10. A IA distribui na semana, um post por dia de segunda a domingo.','Jusqu’à 10. L’IA les répartit sur la semaine, un post par jour du lundi au dimanche.','Bis zu 10. Die KI verteilt sie auf die Woche, ein Post pro Tag von Mo bis So.','Maks. 10. AI membaginya ke 7 hari, satu posting per hari Senin–Minggu.','Tối đa 10. AI chia ảnh theo ngày, mỗi ngày một bài từ T2 đến CN.','สูงสุด 10 รูป AI แบ่งเป็นวันละ 1 โพสต์ ตั้งแต่จันทร์ถึงอาทิตย์'],
start:['시작하는 날','Start on','開始日','开始日期','開始日期','Empieza el','Começa em','Commence le','Start am','Mulai','Bắt đầu','เริ่มวันที่'],
stNextMon:['다음 월요일','Next Monday','次の月曜','下周一','下週一','Próximo lunes','Próxima segunda','Lundi prochain','Nächster Montag','Senin depan','Thứ Hai tới','จันทร์หน้า'],
stTomorrow:['내일','Tomorrow','明日','明天','明天','Mañana','Amanhã','Demain','Morgen','Besok','Ngày mai','พรุ่งนี้'],
stToday:['오늘','Today','今日','今天','今天','Hoy','Hoje','Aujourd’hui','Heute','Hari ini','Hôm nay','วันนี้'],
goWeek:['일주일치 만들기 · {n}회','Make a week · {n} credits','1週間分を作る · {n}回','生成一周份 · {n} 次','產生一週份 · {n} 次','Crear la semana · {n} créditos','Criar a semana · {n} créditos','Créer la semaine · {n} crédits','Woche erstellen · {n} Credits','Buat seminggu · {n} kredit','Tạo cả tuần · {n} lượt','สร้าง 1 สัปดาห์ · {n} เครดิต'],
outsW:['일주일치로 받는 것','What you get for the week','1週間分で受け取るもの','一周份内容','一週份內容','Lo que recibes','O que você recebe','Ce que vous recevez','Das bekommst du','Yang kamu dapat','Bạn nhận được','สิ่งที่ได้รับ'],
ow1:['7일 × 카드뉴스','7 days × carousel','7日 × カード','7 天 × 卡片','7 天 × 卡片','7 días × carrusel','7 dias × carrossel','7 jours × carrousel','7 Tage × Karussell','7 hari × kartu','7 ngày × thẻ','7 วัน × การ์ด'],
ow1s:['날마다 다른 주제, 1080×1350','A new angle every day, 1080×1350','毎日ちがうテーマ、1080×1350','每天不同主题，1080×1350','每天不同主題，1080×1350','Un tema nuevo cada día, 1080×1350','Um tema novo por dia, 1080×1350','Un sujet par jour, 1080×1350','Jeden Tag ein Thema, 1080×1350','Tema beda tiap hari, 1080×1350','Mỗi ngày một chủ đề, 1080×1350','ธีมใหม่ทุกวัน 1080×1350'],
ow2:['7일 × 릴스 영상','7 days × Reel','7日 × リール','7 天 × 短视频','7 天 × 短影音','7 días × Reel','7 dias × Reel','7 jours × Reel','7 Tage × Reel','7 hari × Reels','7 ngày × Reels','7 วัน × รีลส์'],
ow2s:['그날 사진으로 만든 세로 영상','A vertical video from that day’s photos','その日の写真で作る縦動画','用当天照片做的竖屏视频','用當天照片做的直式影片','Video vertical con las fotos del día','Vídeo vertical com as fotos do dia','Vidéo verticale avec les photos du jour','Hochkant-Video aus den Fotos des Tages','Video vertikal dari foto hari itu','Video dọc từ ảnh của ngày','วิดีโอแนวตั้งจากรูปของวันนั้น'],
ow3:['7일 × 캡션·해시태그','7 days × caption & hashtags','7日 × キャプション・ハッシュタグ','7 天 × 文案·话题','7 天 × 文案·主題標籤','7 días × texto y hashtags','7 dias × legenda e hashtags','7 jours × légende et hashtags','7 Tage × Caption & Hashtags','7 hari × caption & hashtag','7 ngày × caption & hashtag','7 วัน × แคปชัน & แฮชแท็ก'],
ow3s:['겹치지 않게, 올리기 좋은 시각까지','No repeats, plus the best time to post','重複なし、投稿におすすめの時間つき','不重复，还附推荐发布时间','不重複，還附推薦發布時間','Sin repetir, con la mejor hora','Sem repetir, com o melhor horário','Sans répétition, avec la meilleure heure','Ohne Wiederholung, mit bester Uhrzeit','Tanpa duplikat, plus jam terbaik','Không trùng lặp, kèm giờ đăng tốt nhất','ไม่ซ้ำ พร้อมเวลาโพสต์ที่ดีที่สุด'],
ow4:['캘린더 알림','Calendar reminders','カレンダー通知','日历提醒','行事曆提醒','Recordatorios','Lembretes na agenda','Rappels agenda','Kalender-Erinnerungen','Pengingat kalender','Nhắc lịch','แจ้งเตือนในปฏิทิน'],
ow4s:['올릴 시간이 되면 휴대폰이 알려 줘요','Your phone reminds you when it’s time','投稿時間になるとスマホがお知らせ','到时间手机会提醒你','到時間手機會提醒你','Tu móvil te avisa cuando toca','O celular avisa na hora','Votre téléphone vous prévient','Dein Handy erinnert dich','HP mengingatkan saat waktunya','Điện thoại nhắc khi đến giờ','มือถือเตือนเมื่อถึงเวลา'],
ldW1:['사진 {n}장으로 일주일을 짜는 중…','Planning a week from {n} photos…','{n}枚の写真で1週間を組み立て中…','正在用 {n} 张照片规划一周…','正在用 {n} 張照片規劃一週…','Planificando la semana con {n} fotos…','Planejando a semana com {n} fotos…','Je planifie la semaine avec {n} photos…','Plane die Woche aus {n} Fotos…','Menyusun seminggu dari {n} foto…','Đang lên kế hoạch tuần từ {n} ảnh…','กำลังวางแผน 1 สัปดาห์จาก {n} รูป…'],
ldW1s:['7개를 서로 겹치지 않게 쓰고 있어요. 보통 1~2분 걸려요.','Writing 7 posts that don’t repeat. Usually 1–2 minutes.','重ならない7投稿を作成中。通常1〜2分。','正在写 7 篇不重复的内容，通常 1~2 分钟。','正在寫 7 篇不重複的內容，通常 1~2 分鐘。','Escribiendo 7 posts distintos. Suele tardar 1–2 min.','Escrevendo 7 posts diferentes. Leva 1–2 min.','7 posts différents en cours. 1 à 2 min.','7 verschiedene Posts. Dauert meist 1–2 Min.','Menulis 7 posting berbeda. Biasanya 1–2 menit.','Đang viết 7 bài khác nhau. Thường 1–2 phút.','กำลังเขียน 7 โพสต์ไม่ซ้ำกัน ราว 1–2 นาที'],
needW:['일주일치는 {n}회가 필요해요. 지금 {left}회 남았어요.','A week needs {n} credits. You have {left}.','1週間分は{n}回必要です。残り{left}回。','一周份需要 {n} 次，目前剩 {left} 次。','一週份需要 {n} 次，目前剩 {left} 次。','Una semana necesita {n} créditos. Te quedan {left}.','Uma semana precisa de {n} créditos. Restam {left}.','Une semaine nécessite {n} crédits. Il vous en reste {left}.','Eine Woche braucht {n} Credits. Du hast {left}.','Seminggu butuh {n} kredit. Sisa {left}.','Một tuần cần {n} lượt. Còn {left}.','1 สัปดาห์ใช้ {n} เครดิต เหลือ {left}'],
wkRange:['{a} ~ {b}','{a} – {b}','{a}〜{b}','{a} ~ {b}','{a} ~ {b}','{a} – {b}','{a} – {b}','{a} – {b}','{a} – {b}','{a} – {b}','{a} – {b}','{a} – {b}'],
wkHead:['이번 주 포스팅 7개','Your 7 posts this week','今週の投稿7つ','本周 7 篇','本週 7 篇','Tus 7 posts de la semana','Seus 7 posts da semana','Vos 7 posts de la semaine','Deine 7 Posts der Woche','7 posting minggu ini','7 bài tuần này','7 โพสต์ของสัปดาห์นี้'],
wkTip:['날짜를 누르면 카드·릴스·캡션을 보고 저장할 수 있어요. 마음에 안 드는 날만 다시 만들 수 있어요.','Tap a day to see, save or share its cards, Reel and caption. Remake only the days you don’t like.','日付をタップするとカード・リール・キャプションを確認・保存できます。気に入らない日だけ作り直せます。','点日期可查看并保存卡片、视频和文案，不满意的那天可以单独重做。','點日期可查看並儲存卡片、影片和文案，不滿意的那天可以單獨重做。','Toca un día para ver y guardar. Rehaz solo los días que no te gusten.','Toque um dia para ver e salvar. Refaça só os dias que não gostar.','Touchez un jour pour voir et enregistrer. Refaites seulement les jours qui ne plaisent pas.','Tippe auf einen Tag zum Ansehen und Speichern. Erstelle nur einzelne Tage neu.','Ketuk hari untuk melihat & menyimpan. Buat ulang hanya hari yang kurang pas.','Chạm vào ngày để xem và lưu. Chỉ làm lại ngày bạn chưa ưng.','แตะวันเพื่อดูและบันทึก ทำใหม่เฉพาะวันที่ไม่ชอบได้'],
best:['추천 {t}','Post at {t}','おすすめ {t}','推荐 {t}','推薦 {t}','A las {t}','Às {t}','À {t}','Um {t}','Jam {t}','Lúc {t}','เวลา {t}'],
nCards:['카드 {n}장','{n} cards','カード{n}枚','{n} 张卡片','{n} 張卡片','{n} tarjetas','{n} cards','{n} visuels','{n} Karten','{n} kartu','{n} thẻ','{n} การ์ด'],
reel:['릴스','Reel','リール','视频','影片','Reel','Reel','Reel','Reel','Reels','Reels','รีลส์'],
redo:['다시 만들기','Remake','作り直す','重做','重做','Rehacer','Refazer','Refaire','Neu','Ulang','Làm lại','ทำใหม่'],
redoH:['{d} 포스팅만 다시 만들까요?','Remake only {d}?','{d}の投稿だけ作り直しますか？','只重做 {d} 的内容？','只重做 {d} 的內容？','¿Rehacer solo {d}?','Refazer só {d}?','Refaire seulement {d} ?','Nur {d} neu erstellen?','Buat ulang {d} saja?','Chỉ làm lại {d}?','ทำใหม่เฉพาะ {d}?'],
redoFree:['무료로 {n}번 더 다시 만들 수 있어요.','You can remake {n} more time(s) for free.','あと{n}回無料で作り直せます。','还可免费重做 {n} 次。','還可免費重做 {n} 次。','Puedes rehacer gratis {n} vez/veces más.','Você pode refazer grátis mais {n} vez(es).','Encore {n} refonte(s) gratuite(s).','Noch {n}× kostenlos neu erstellen.','Masih bisa ulang gratis {n} kali.','Còn {n} lần làm lại miễn phí.','ทำใหม่ฟรีได้อีก {n} ครั้ง'],
redoPaid:['무료 다시 만들기를 다 썼어요. 이번엔 1회가 차감돼요.','Free remakes used up. This one uses 1 credit.','無料の作り直しは使い切りました。今回は1回分を使います。','免费重做已用完，这次扣 1 次。','免費重做已用完，這次扣 1 次。','Ya usaste las gratis. Esta usa 1 crédito.','As grátis acabaram. Esta usa 1 crédito.','Plus de refontes gratuites : 1 crédit.','Gratis-Neuerstellungen aufgebraucht: 1 Credit.','Ulang gratis habis. Ini pakai 1 kredit.','Hết lượt miễn phí. Lần này dùng 1 lượt.','ใช้สิทธิ์ฟรีหมดแล้ว ครั้งนี้ใช้ 1 เครดิต'],
redoPh:['이렇게 바꿔 주세요 (선택) 예) 메뉴 가격 위주로, 더 짧게','How to change it (optional) e.g. focus on prices, shorter','どう変えたいか（任意）例）価格中心に、短く','想怎么改（选填）例：多讲价格、短一点','想怎麼改（選填）例：多講價格、短一點','Qué cambiar (opcional) p. ej. más corto','O que mudar (opcional) ex.: mais curto','Quoi changer (facultatif) ex. plus court','Was ändern (optional) z. B. kürzer','Ubah seperti apa (opsional) mis. lebih singkat','Muốn đổi thế nào (tùy chọn) vd. ngắn hơn','อยากให้เปลี่ยนแบบไหน (ไม่บังคับ) เช่น สั้นลง'],
redoGo:['다시 만들기','Remake','作り直す','重做','重做','Rehacer','Refazer','Refaire','Neu erstellen','Buat ulang','Làm lại','ทำใหม่'],
cancel:['취소','Cancel','キャンセル','取消','取消','Cancelar','Cancelar','Annuler','Abbrechen','Batal','Hủy','ยกเลิก'],
redoing:['{d} 포스팅을 새로 쓰는 중…','Rewriting {d}…','{d}を書き直し中…','正在重写 {d}…','正在重寫 {d}…','Reescribiendo {d}…','Reescrevendo {d}…','Réécriture de {d}…','{d} wird neu geschrieben…','Menulis ulang {d}…','Đang viết lại {d}…','กำลังเขียน {d} ใหม่…'],
redone:['{d} 포스팅을 새로 만들었어요.','{d} has been remade.','{d}を作り直しました。','{d} 已重做。','{d} 已重做。','{d} rehecho.','{d} refeito.','{d} refait.','{d} neu erstellt.','{d} sudah dibuat ulang.','Đã làm lại {d}.','ทำ {d} ใหม่แล้ว'],
backWeek:['일주일 보기','Week view','1週間を見る','返回一周','返回一週','Ver semana','Ver semana','Voir la semaine','Wochenansicht','Lihat minggu','Xem cả tuần','ดูทั้งสัปดาห์'],
copyAll:['캡션 7개 복사','Copy all 7 captions','キャプション7つをコピー','复制 7 篇文案','複製 7 篇文案','Copiar 7 textos','Copiar 7 legendas','Copier les 7 légendes','Alle 7 Captions kopieren','Salin 7 caption','Sao chép 7 caption','คัดลอก 7 แคปชัน'],
ics:['캘린더 알림 받기','Add reminders to calendar','カレンダーに通知を追加','加入日历提醒','加入行事曆提醒','Añadir recordatorios','Adicionar lembretes','Ajouter des rappels','Erinnerungen hinzufügen','Tambah pengingat','Thêm nhắc lịch','เพิ่มการแจ้งเตือน'],
icsDone:['캘린더 파일을 받았어요. 열면 7일 알림이 들어가요.','Calendar file downloaded. Open it to add 7 reminders.','カレンダーファイルを保存しました。開くと7日分の通知が入ります。','已下载日历文件，打开即可加入 7 天提醒。','已下載行事曆檔，打開即可加入 7 天提醒。','Archivo descargado. Ábrelo para añadir 7 avisos.','Arquivo baixado. Abra para adicionar 7 lembretes.','Fichier téléchargé. Ouvrez-le pour 7 rappels.','Datei geladen. Öffnen fügt 7 Erinnerungen hinzu.','File diunduh. Buka untuk menambah 7 pengingat.','Đã tải tệp. Mở để thêm 7 nhắc nhở.','ดาวน์โหลดแล้ว เปิดเพื่อเพิ่ม 7 การแจ้งเตือน'],
icsT:['오늘 올릴 포스팅: {t}','Today’s post: {t}','今日の投稿：{t}','今日发布：{t}','今日發布：{t}','Post de hoy: {t}','Post de hoje: {t}','Post du jour : {t}','Heutiger Post: {t}','Posting hari ini: {t}','Bài hôm nay: {t}','โพสต์วันนี้: {t}'],
copiedAll:['캡션 7개를 복사했어요.','Copied all 7 captions.','7つのキャプションをコピーしました。','已复制 7 篇文案。','已複製 7 篇文案。','7 textos copiados.','7 legendas copiadas.','7 légendes copiées.','7 Captions kopiert.','7 caption disalin.','Đã sao chép 7 caption.','คัดลอก 7 แคปชันแล้ว'],
dayN:['{n}일차','Day {n}','{n}日目','第 {n} 天','第 {n} 天','Día {n}','Dia {n}','Jour {n}','Tag {n}','Hari {n}','Ngày {n}','วันที่ {n}'],
prevD:['이전 날','Previous day','前の日','前一天','前一天','Día anterior','Dia anterior','Jour précédent','Vorheriger Tag','Hari sebelumnya','Ngày trước','วันก่อนหน้า'],
nextD:['다음 날','Next day','次の日','后一天','後一天','Día siguiente','Próximo dia','Jour suivant','Nächster Tag','Hari berikutnya','Ngày sau','วันถัดไป'],
/* 내 가게 */
shopH:['내 가게','My shop','マイショップ','我的店铺','我的店家','Mi negocio','Meu negócio','Ma boutique','Mein Laden','Toko saya','Cửa hàng của tôi','ร้านของฉัน'],
shopAdd:['내 가게 정보 저장하기','Save my shop info','お店の情報を保存','保存店铺信息','儲存店家資訊','Guardar mi negocio','Salvar meu negócio','Enregistrer ma boutique','Meinen Laden speichern','Simpan info toko','Lưu thông tin cửa hàng','บันทึกข้อมูลร้าน'],
shopAddS:['메뉴·가격·주소를 한 번만 넣으면, 다음부터 이름만 골라도 자동으로 채워져요.','Enter menu, prices and address once. Next time, just pick the name.','メニュー・価格・住所を一度入れれば、次からは名前を選ぶだけ。','菜单、价格、地址只填一次，之后选店名就自动填好。','菜單、價格、地址只填一次，之後選店名就自動填好。','Menú, precios y dirección una sola vez. Luego solo eliges el nombre.','Cardápio, preços e endereço uma vez só. Depois é só escolher o nome.','Menu, prix et adresse une seule fois. Ensuite, choisissez juste le nom.','Menü, Preise, Adresse einmal eingeben. Danach nur noch den Namen wählen.','Isi menu, harga, alamat sekali. Berikutnya cukup pilih nama.','Nhập menu, giá, địa chỉ một lần. Lần sau chỉ cần chọn tên.','ใส่เมนู ราคา ที่อยู่ครั้งเดียว ครั้งหน้าแค่เลือกชื่อร้าน'],
shopPick:['이번에 소개할 메뉴','Menu items to feature','今回紹介するメニュー','这次介绍的菜单','這次介紹的菜單','Platos a destacar','Itens em destaque','Plats à mettre en avant','Diese Gerichte zeigen','Menu yang ditampilkan','Món giới thiệu lần này','เมนูที่จะแนะนำ'],
shopPickS:['고른 메뉴는 이름·가격이 그대로 들어가요. AI가 가격을 지어내지 않아요.','Selected items go in with their exact name and price. AI never makes up prices.','選んだメニューは名前と価格がそのまま入ります。AIが価格を作ることはありません。','选中的菜单按原名和原价写入，AI 不会编价格。','選中的菜單按原名和原價寫入，AI 不會編價格。','Van con su nombre y precio exactos. La IA no inventa precios.','Entram com nome e preço exatos. A IA não inventa preços.','Nom et prix exacts. L’IA n’invente jamais de prix.','Name und Preis exakt übernommen. Die KI erfindet keine Preise.','Nama & harga persis. AI tidak mengarang harga.','Giữ nguyên tên và giá. AI không tự bịa giá.','ใช้ชื่อและราคาตามจริง AI ไม่แต่งราคาเอง'],
shopPhotos:['메뉴 사진도 함께 넣기','Add menu photos too','メニュー写真も入れる','一起放入菜单照片','一起放入菜單照片','Añadir fotos del menú','Incluir fotos do cardápio','Ajouter les photos du menu','Menüfotos mit einfügen','Sertakan foto menu','Thêm ảnh món','ใส่รูปเมนูด้วย'],
shopEdit:['수정','Edit','編集','编辑','編輯','Editar','Editar','Modifier','Bearbeiten','Ubah','Sửa','แก้ไข'],
shopNew:['새 가게','New shop','新しいお店','新店铺','新店家','Nuevo','Novo','Nouvelle','Neuer Laden','Toko baru','Cửa hàng mới','ร้านใหม่'],
shopNone:['선택 안 함','None','選ばない','不选','不選','Ninguno','Nenhum','Aucun','Keiner','Tidak ada','Không chọn','ไม่เลือก'],
sfH:['내 가게 정보','My shop info','お店の情報','店铺信息','店家資訊','Datos del negocio','Dados do negócio','Infos boutique','Ladeninfos','Info toko','Thông tin cửa hàng','ข้อมูลร้าน'],
sfS:['한 번만 저장하면 다음 포스팅부터 자동으로 들어가요. 로그인하면 휴대폰·PC 어디서나 그대로예요.','Save once and it fills in automatically next time. Log in to use it on any device.','一度保存すれば次から自動入力。ログインすればどの端末でも使えます。','保存一次，之后自动填入。登录后手机、电脑都能用。','儲存一次，之後自動填入。登入後手機、電腦都能用。','Guárdalo una vez y se rellena solo. Inicia sesión para usarlo en cualquier dispositivo.','Salve uma vez e preenche sozinho. Entre para usar em qualquer aparelho.','Enregistrez une fois, c’est rempli automatiquement. Connectez-vous pour tous vos appareils.','Einmal speichern, danach automatisch. Mit Login auf allen Geräten.','Simpan sekali, berikutnya otomatis. Masuk untuk pakai di perangkat mana pun.','Lưu một lần, lần sau tự điền. Đăng nhập để dùng trên mọi thiết bị.','บันทึกครั้งเดียว ครั้งต่อไปเติมให้อัตโนมัติ เข้าสู่ระบบเพื่อใช้ทุกเครื่อง'],
sfName:['가게 이름','Shop name','店名','店名','店名','Nombre','Nome','Nom','Name','Nama toko','Tên cửa hàng','ชื่อร้าน'],
sfNamePh:['예) 연남동 오늘의빵','e.g. Sunday Bakery','例）サンデーベーカリー','例：周日面包店','例：週日麵包店','p. ej. Panadería Sol','ex.: Padaria Sol','ex. Boulangerie Soleil','z. B. Sonntagsbäckerei','mis. Toko Roti Minggu','vd. Tiệm Bánh Chủ Nhật','เช่น ร้านขนมปังวันอาทิตย์'],
sfKind:['종류','Type','業種','类型','類型','Tipo','Tipo','Type','Art','Jenis','Loại','ประเภท'],
sfKinds:['식당|카페|베이커리|술집|뷰티|숙소|쇼핑몰|기타','Restaurant|Cafe|Bakery|Bar|Beauty|Stay|Online shop|Other','飲食店|カフェ|ベーカリー|バー|美容|宿泊|ネットショップ|その他','餐厅|咖啡店|面包店|酒吧|美容|住宿|网店|其他','餐廳|咖啡店|麵包店|酒吧|美容|住宿|網店|其他','Restaurante|Café|Panadería|Bar|Belleza|Alojamiento|Tienda online|Otro','Restaurante|Café|Padaria|Bar|Beleza|Hospedagem|Loja online|Outro','Restaurant|Café|Boulangerie|Bar|Beauté|Hébergement|E-shop|Autre','Restaurant|Café|Bäckerei|Bar|Beauty|Unterkunft|Onlineshop|Sonstiges','Restoran|Kafe|Bakeri|Bar|Kecantikan|Penginapan|Toko online|Lainnya','Nhà hàng|Cà phê|Tiệm bánh|Quán bar|Làm đẹp|Lưu trú|Shop online|Khác','ร้านอาหาร|คาเฟ่|เบเกอรี่|บาร์|ความงาม|ที่พัก|ร้านออนไลน์|อื่นๆ'],
sfAddr:['주소','Address','住所','地址','地址','Dirección','Endereço','Adresse','Adresse','Alamat','Địa chỉ','ที่อยู่'],
sfHours:['영업시간','Opening hours','営業時間','营业时间','營業時間','Horario','Horário','Horaires','Öffnungszeiten','Jam buka','Giờ mở cửa','เวลาเปิด'],
sfHoursPh:['예) 매일 11:00~21:00 (월 휴무)','e.g. Daily 11:00–21:00, closed Mon','例）毎日11:00〜21:00（月休）','例：每天 11:00~21:00（周一休息）','例：每天 11:00~21:00（週一公休）','p. ej. 11:00–21:00, lunes cerrado','ex.: 11h–21h, fecha seg.','ex. 11h–21h, fermé lundi','z. B. 11–21 Uhr, Mo Ruhetag','mis. 11.00–21.00, Senin tutup','vd. 11:00–21:00, nghỉ T2','เช่น 11:00–21:00 ปิดวันจันทร์'],
sfTel:['전화','Phone','電話','电话','電話','Teléfono','Telefone','Téléphone','Telefon','Telepon','Điện thoại','โทร'],
sfLink:['예약·주문 링크','Booking / order link','予約・注文リンク','预约/订购链接','預約/訂購連結','Enlace de reserva','Link de reserva','Lien de réservation','Buchungslink','Link pesan','Link đặt chỗ','ลิงก์จอง/สั่ง'],
sfMenus:['메뉴','Menu','メニュー','菜单','菜單','Menú','Cardápio','Menu','Menü','Menu','Thực đơn','เมนู'],
sfMenuS:['이름·가격·한 줄 설명·사진(선택). 가격은 적은 그대로만 들어가요.','Name, price, one-line note, photo (optional). Prices are used exactly as written.','名前・価格・一言・写真（任意）。価格は書いた通りに入ります。','名称、价格、一句话介绍、照片（选填）。价格按原样写入。','名稱、價格、一句話介紹、照片（選填）。價格按原樣寫入。','Nombre, precio, nota, foto (opcional). Precios tal cual.','Nome, preço, nota, foto (opcional). Preços como escritos.','Nom, prix, note, photo (facultatif). Prix tels quels.','Name, Preis, Notiz, Foto (optional). Preise wie eingegeben.','Nama, harga, catatan, foto (opsional). Harga apa adanya.','Tên, giá, mô tả, ảnh (tùy chọn). Giá giữ nguyên.','ชื่อ ราคา คำอธิบาย รูป (ไม่บังคับ) ราคาตามที่เขียน'],
sfMName:['메뉴 이름','Item name','メニュー名','菜名','菜名','Nombre','Nome','Nom','Name','Nama menu','Tên món','ชื่อเมนู'],
sfMPrice:['가격','Price','価格','价格','價格','Precio','Preço','Prix','Preis','Harga','Giá','ราคา'],
sfMDesc:['한 줄 설명 (선택)','One-line note (optional)','一言（任意）','一句话介绍（选填）','一句話介紹（選填）','Nota (opcional)','Nota (opcional)','Note (facultatif)','Notiz (optional)','Catatan (opsional)','Mô tả ngắn (tùy chọn)','คำอธิบายสั้น (ไม่บังคับ)'],
sfMAdd:['＋ 메뉴 추가','＋ Add item','＋ メニュー追加','＋ 添加菜单','＋ 新增菜單','＋ Añadir','＋ Adicionar','＋ Ajouter','＋ Hinzufügen','＋ Tambah menu','＋ Thêm món','＋ เพิ่มเมนู'],
sfDef:['기본으로 쓸 설정','Defaults','いつもの設定','默认设置','預設設定','Predeterminado','Padrão','Par défaut','Standard','Bawaan','Mặc định','ค่าเริ่มต้น'],
sfTone:['말투','Tone','口調','语气','語氣','Tono','Tom','Ton','Ton','Gaya','Giọng','น้ำเสียง'],
sfAd:['광고 표기','Ad label','広告表記','广告标注','廣告標註','Etiqueta','Aviso','Mention','Kennzeichnung','Label iklan','Nhãn QC','ป้ายโฆษณา'],
sfTags:['늘 넣는 해시태그','Hashtags I always use','いつものハッシュタグ','常用话题','常用標籤','Hashtags fijos','Hashtags fixas','Hashtags habituels','Feste Hashtags','Hashtag tetap','Hashtag luôn dùng','แฮชแท็กประจำ'],
sfTagsPh:['예) 연남동빵집 오늘의빵 소금빵','e.g. sundaybakery saltbread','例）サンデーベーカリー 塩パン','例：周日面包店 盐面包','例：週日麵包店 鹽麵包','p. ej. panaderiasol panartesanal','ex.: padariasol pãocaseiro','ex. boulangeriesoleil','z. B. sonntagsbaeckerei','mis. tokorotiminggu','vd. tiembanhchunhat','เช่น ร้านขนมปังวันอาทิตย์'],
sfSave:['저장하기','Save','保存','保存','儲存','Guardar','Salvar','Enregistrer','Speichern','Simpan','Lưu','บันทึก'],
sfDel:['이 가게 지우기','Delete this shop','このお店を削除','删除此店铺','刪除此店家','Eliminar','Excluir','Supprimer','Löschen','Hapus toko','Xóa cửa hàng','ลบร้านนี้'],
sfSaved:['가게 정보를 저장했어요. 다음부터 자동으로 채워져요.','Shop saved. It’ll fill in automatically next time.','保存しました。次から自動で入ります。','已保存，之后会自动填入。','已儲存，之後會自動填入。','Guardado. Se rellenará solo.','Salvo. Vai preencher sozinho.','Enregistré. Rempli automatiquement.','Gespeichert. Wird künftig automatisch ausgefüllt.','Tersimpan. Berikutnya otomatis.','Đã lưu. Lần sau tự điền.','บันทึกแล้ว ครั้งหน้าเติมให้อัตโนมัติ'],
sfNeed:['가게 이름을 적어 주세요.','Please enter the shop name.','店名を入力してください。','请填写店名。','請填寫店名。','Escribe el nombre.','Digite o nome.','Indiquez le nom.','Bitte Namen eingeben.','Isi nama toko.','Nhập tên cửa hàng.','กรอกชื่อร้าน'],
close:['닫기','Close','閉じる','关闭','關閉','Cerrar','Fechar','Fermer','Schließen','Tutup','Đóng','ปิด'],
photo:['사진','Photo','写真','照片','照片','Foto','Foto','Photo','Foto','Foto','Ảnh','รูป']
};
function wt(k,v){var a=W[k];var s=a?(a[LI]||a[1]||a[0]):k;if(v)for(var x in v)s=s.split('{'+x+'}').join(v[x]);return s}
var T=B.T,esc=B.esc,toast=B.toast;

/* ---------- 스타일 ---------- */
var css=`
.modes{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
.mode{position:relative;text-align:left;border:1px solid var(--line);background:var(--card);border-radius:var(--r2);padding:16px 15px 15px;box-shadow:var(--e1);transition:transform .15s var(--ease),box-shadow .2s,border-color .2s}
.mode:active{transform:scale(.985)}
.mode b{display:block;font-size:16px;letter-spacing:-.03em;margin:0 0 4px}
.mode small{display:block;color:var(--sub);font-size:12.5px;line-height:1.45}
.mode .c{display:inline-block;margin-top:10px;font-size:11.5px;font-weight:700;color:var(--sub);background:var(--paper);border-radius:999px;padding:3px 9px}
.mode .nw{position:absolute;right:12px;top:12px;font-size:10px;font-weight:800;letter-spacing:.08em;color:#1b1407;background:linear-gradient(100deg,#f3dca3,#c8a35a);border-radius:999px;padding:3px 7px}
.mode.on{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink),var(--e2)}
.mode.on .c{background:var(--ink);color:#fff}
.mode .wkdots{display:flex;gap:3px;margin:2px 0 8px}.mode .wkdots i{width:14px;height:5px;border-radius:3px;background:#e4dfd6}.mode.on .wkdots i{background:var(--gold)}
.stw{margin-top:14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.stw .lb{font-size:13px;font-weight:600;color:var(--ink2)}
.stw .seg{flex:1;min-width:220px}
.stw .dt{font-size:12.5px;color:var(--sub);width:100%;margin-top:-2px}
/* 내 가게 */
.shopw{margin:18px 0 0;padding:16px;border-radius:var(--r2);background:linear-gradient(135deg,#FBF7EF,#F3ECE0);border:1px solid #ECE3D3}
.shopw .hd{display:flex;align-items:center;justify-content:space-between;gap:8px}
.shopw .hd b{font-size:14px;letter-spacing:-.02em;display:flex;align-items:center;gap:7px}
.shopw .hd b:before{content:'';width:9px;height:9px;background:var(--gold);clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)}
.shopw .ed{border:0;background:none;color:var(--goldInk);font-weight:700;font-size:12.5px;padding:4px}
.shopw .add{display:flex;align-items:center;gap:12px;width:100%;margin-top:10px;border:1px dashed #d8c9ad;background:rgba(255,255,255,.6);border-radius:14px;padding:13px;text-align:left}
.shopw .add .pl{width:36px;height:36px;border-radius:11px;background:var(--ink);color:var(--gold2);display:grid;place-items:center;font-size:20px;font-weight:300;flex:none}
.shopw .add b{display:block;font-size:14px;margin-bottom:2px}.shopw .add small{display:block;color:#7a7166;font-size:12px;line-height:1.45}
.schips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-top:10px;padding-bottom:2px}.schips::-webkit-scrollbar{display:none}
.schips button{flex:none;border:1px solid #e0d4bd;background:#fff;border-radius:999px;padding:8px 13px;font-size:13px;font-weight:600;color:var(--ink2);white-space:nowrap}
.schips button.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.schips .pl{color:var(--goldInk);border-style:dashed}
.sinfo{margin-top:10px;font-size:12.5px;color:#6d6458;line-height:1.55}
.sinfo span{display:inline-block;margin-right:10px}
.mlbl{margin:14px 0 8px;font-size:12.5px;font-weight:700;color:var(--ink2)}
.mlbl small{display:block;font-weight:500;color:#8a8073;margin-top:2px}
.mchips{display:flex;flex-wrap:wrap;gap:7px}
.mchip{display:flex;align-items:center;gap:8px;border:1px solid #e0d4bd;background:#fff;border-radius:14px;padding:5px 11px 5px 5px;font-size:13px;font-weight:600;color:var(--ink2);text-align:left}
.mchip.np{padding-left:11px}
.mchip img{width:32px;height:32px;border-radius:9px;object-fit:cover}
.mchip em{font-style:normal;font-weight:700;color:var(--goldInk);font-variant-numeric:tabular-nums}
.mchip.on{background:var(--ink);border-color:var(--ink);color:#fff}.mchip.on em{color:var(--gold2)}
.mswitch{display:flex;align-items:center;justify-content:space-between;margin-top:12px;font-size:12.5px;font-weight:600;color:var(--ink2)}
.mswitch input{width:42px;height:25px;appearance:none;-webkit-appearance:none;background:#d8cfbf;border-radius:99px;position:relative;margin:0;transition:.25s}
.mswitch input:checked{background:var(--ink)}.mswitch input::after{content:'';position:absolute;left:3px;top:3px;width:19px;height:19px;border-radius:50%;background:#fff;transition:.25s;box-shadow:0 1px 3px rgba(0,0,0,.2)}.mswitch input:checked::after{left:20px}
/* 가게 편집 */
.sf label.f{margin:18px 0 8px}
.sf .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.sf .kinds{display:flex;flex-wrap:wrap;gap:6px}
.sf .kinds button{border:1px solid var(--line2);background:#fff;border-radius:999px;padding:8px 12px;font-size:13px;font-weight:600;color:var(--sub)}
.sf .kinds button.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.mrow{display:grid;grid-template-columns:56px 1fr;gap:10px;align-items:start;background:#fff;border:1px solid var(--line);border-radius:16px;padding:10px;margin-bottom:8px;position:relative}
.mrow .ph{width:56px;height:56px;border-radius:12px;background:var(--paper);border:1px dashed var(--line2);display:grid;place-items:center;color:var(--mute);font-size:11px;overflow:hidden;padding:0}
.mrow .ph img{width:100%;height:100%;object-fit:cover}
.mrow .fl{display:grid;grid-template-columns:1fr 86px;gap:6px}
.mrow input{border:1px solid var(--line2);border-radius:10px;padding:9px 10px;font:inherit;font-size:14px;width:100%;min-width:0;background:#fff;color:var(--ink)}
.mrow input:focus{outline:0;border-color:var(--ink)}
.mrow .ds{grid-column:1/3}
.mrow .x{position:absolute;right:-6px;top:-6px;width:22px;height:22px;border-radius:50%;border:0;background:var(--ink);color:#fff;font-size:11px;line-height:22px;padding:0}
.sf .madd{width:100%;border:1px dashed var(--line2);background:transparent;border-radius:14px;padding:12px;font-weight:700;font-size:13.5px;color:var(--ink2)}
.sf .del{display:block;margin:16px auto 0;border:0;background:none;color:#c0392b;font-size:13px;text-decoration:underline}
/* 일주일 보기 */
#vWeek .whead{position:relative;border-radius:var(--r3);background:radial-gradient(120% 70% at 80% 0%,#3a2f52 0%,transparent 55%),var(--night);color:#fff;padding:22px 20px 18px;box-shadow:var(--e3);overflow:hidden}
#vWeek .whead .ey{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--gold2)}
#vWeek .whead h2{margin:10px 0 4px;font-size:24px;letter-spacing:-.04em;line-height:1.25}
#vWeek .whead .rg{font-family:var(--serif);font-style:italic;font-size:19px;color:rgba(255,255,255,.75)}
#vWeek .whead .st{margin:10px 0 0;font-size:13.5px;color:rgba(255,255,255,.66);line-height:1.6}
#vWeek .strip{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:16px}
#vWeek .strip button{border:0;padding:0;background:none;color:#fff;text-align:center}
#vWeek .strip i{display:block;aspect-ratio:4/5;border-radius:9px;background-size:cover;background-position:center;box-shadow:0 0 0 1px rgba(255,255,255,.12) inset}
#vWeek .strip span{display:block;font-size:10.5px;font-weight:700;margin-top:5px;color:rgba(255,255,255,.7)}
#vWeek .acts{display:flex;gap:8px;margin:12px 0 4px}
#vWeek .acts button{flex:1;border:1px solid var(--line2);background:var(--card);border-radius:14px;padding:12px 8px;font-weight:700;font-size:13.5px;display:flex;align-items:center;justify-content:center;gap:6px}
#vWeek .tip{font-size:12.5px;color:var(--sub);line-height:1.6;margin:10px 4px 12px}
.dcard{display:grid;grid-template-columns:52px 84px 1fr;gap:12px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:12px;margin-bottom:10px;box-shadow:var(--e1);text-align:left;width:100%;position:relative;animation:pop .35s var(--ease) both}
.dcard .dd{text-align:center}
.dcard .dd b{display:block;font-family:var(--serif);font-style:italic;font-weight:400;font-size:28px;line-height:1;color:var(--ink)}
.dcard .dd small{display:block;font-size:11px;color:var(--sub);margin-top:5px;font-weight:600;font-variant-numeric:tabular-nums}
.dcard .dd.we b{color:#b4572e}
.dcard .tb{position:relative;width:84px;aspect-ratio:4/5;border-radius:12px;overflow:hidden;background:var(--paper)}
.dcard .tb img{width:100%;height:100%;object-fit:cover;display:block}
.dcard .tb .k{position:absolute;right:5px;bottom:5px;font-size:10px;font-weight:800;color:#fff;background:rgba(18,17,23,.55);backdrop-filter:blur(6px);border-radius:999px;padding:2px 6px}
.dcard .tx{min-width:0}
.dcard .dth{display:inline-block;max-width:calc(100% - 84px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:top;font-size:11px;font-weight:800;color:var(--goldInk);background:#f7efdd;border-radius:999px;padding:3px 8px;margin-bottom:6px;letter-spacing:-.01em}
.dcard .tt{display:block;font-size:15px;font-weight:700;letter-spacing:-.03em;line-height:1.35;color:var(--ink);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.dcard .cp{display:block;font-size:12.5px;color:var(--sub);margin-top:4px;line-height:1.45;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.dcard .mt{display:flex;align-items:center;gap:6px;margin-top:8px;flex-wrap:wrap}
.dcard .mt i{font-style:normal;font-size:11px;font-weight:700;color:var(--ink2);background:var(--paper);border-radius:6px;padding:3px 6px}
.dcard .mt .tm{color:#fff;background:var(--ink)}
.dcard .rd{position:absolute;right:10px;top:10px;border:1px solid var(--line2);background:#fff;border-radius:999px;padding:5px 9px;font-size:11.5px;font-weight:700;color:var(--sub)}
.dcard.busy{opacity:.55;pointer-events:none}
.dcard.fresh{animation:glow 1.6s var(--ease)}
@keyframes glow{0%{box-shadow:0 0 0 3px var(--gold2),var(--e1)}100%{box-shadow:var(--e1)}}
/* 하루 보기 */
body.wkDay #tabs [data-t=blog],body.wkDay #tabs [data-t=yt],body.wkDay #artNote{display:none}
.dnav{display:flex;align-items:center;gap:8px;margin:0 0 12px}
.dnav .bk{border:0;background:var(--night);color:#fff;border-radius:999px;padding:10px 14px;font-weight:700;font-size:13px;display:flex;align-items:center;gap:6px;flex:none}
.dnav .md{flex:1;min-width:0;text-align:center}
.dnav .md b{display:block;font-size:14.5px;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dnav .md small{display:block;font-size:11.5px;color:var(--sub);margin-top:1px}
.dnav .ar{width:38px;height:38px;border-radius:50%;border:1px solid var(--line2);background:#fff;font-size:16px;font-weight:700;flex:none}
.dnav .ar:disabled{opacity:.3}
.gsh .rdin{width:100%;box-sizing:border-box;border:1px solid var(--line2);border-radius:12px;padding:11px 12px;font:inherit;font-size:14px;background:var(--paper);margin-top:4px}
.gsh .row2{display:flex;gap:8px;margin-top:14px}.gsh .row2 button{flex:1;border-radius:999px;padding:13px;font:inherit;font-weight:800;font-size:14.5px;border:1px solid var(--line2);background:var(--paper);color:var(--ink)}
.gsh .row2 .pri{background:var(--ink);color:#fff;border-color:var(--ink)}
`;
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- 상태 ---------- */
var mode=localStorage.getItem('ws_mode')==='week'?'week':'one';
var startKind=localStorage.getItem('ws_wstart')||'mon';
var week=null,all=[],dayIdx=-1,shops=[],shopSel=localStorage.getItem('ws_shop')||'',pick={},withPhotos=localStorage.getItem('ws_mph')!=='0';

/* ---------- 날짜 ---------- */
var DOW=[['일','월','화','수','목','금','토'],['Sun','Mon','Tue','Wed','Thu','Fri','Sat']];
function dowName(d){try{return new Intl.DateTimeFormat(B.LANG,{weekday:'short'}).format(d)}catch(e){return DOW[LI===0?0:1][d.getDay()]}}
function mdName(d){return (d.getMonth()+1)+'/'+d.getDate()}
function startDate(kind){var d=new Date();d.setHours(0,0,0,0);if(kind==='today')return d;if(kind==='tomorrow'){d.setDate(d.getDate()+1);return d}var k=(8-d.getDay())%7;if(k===0)k=7;if(d.getDay()===1)k=0;d.setDate(d.getDate()+k);return d}
function ymd(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function dayDate(i){var s=week&&week.start?new Date(week.start+'T00:00:00'):startDate(startKind);s.setDate(s.getDate()+i);return s}
function dayLabel(i){var d=dayDate(i);return dowName(d)+' '+mdName(d)}

/* ---------- 만들기 화면: 한 세트 / 일주일치 ---------- */
var sec1=$$('.sec')[0];
var modes=document.createElement('div');modes.className='modes';modes.id='modes';
modes.innerHTML='<button class="mode" data-m="one"><b>'+wt('mOne')+'</b><small>'+wt('mOneS')+'</small><span class="c">'+wt('cost1')+'</span></button>'+
  '<button class="mode" data-m="week"><span class="nw">'+wt('isNew')+'</span><b>'+wt('mWeek')+'</b><span class="wkdots"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><small>'+wt('mWeekS')+'</small><span class="c">'+wt('cost',{n:WEEK_COST})+'</span></button>';
sec1.parentNode.insertBefore(modes,sec1);
var stw=document.createElement('div');stw.className='stw hide';stw.id='stw';
stw.innerHTML='<span class="lb">'+wt('start')+'</span><div class="seg" id="segStart"><button data-v="mon">'+wt('stNextMon')+'</button><button data-v="tomorrow">'+wt('stTomorrow')+'</button><button data-v="today">'+wt('stToday')+'</button></div><span class="dt" id="stDt"></span>';
$('#thumbs').parentNode.appendChild(stw);
$$('#segStart button').forEach(function(b){b.onclick=function(){startKind=b.dataset.v;localStorage.setItem('ws_wstart',startKind);drawMode()}});
var hint1=$('[data-i="s1hint"]'),outs=$('.outs'),outsHtml=outs?outs.innerHTML:'';
function svg(p){return '<svg class="i" viewBox="0 0 24 24">'+p+'</svg>'}
var outsWeek='<h3>'+wt('outsW')+'</h3>'+
  '<div class="out"><span class="oi">'+svg('<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M5 15l3.5-3.5L12 15l2.5-2.5L19 17"/>')+'</span><div><b>'+wt('ow1')+'</b><small>'+wt('ow1s')+'</small></div></div>'+
  '<div class="out"><span class="oi">'+svg('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 9.5v5l4-2.5z"/>')+'</span><div><b>'+wt('ow2')+'</b><small>'+wt('ow2s')+'</small></div></div>'+
  '<div class="out"><span class="oi">'+svg('<path d="M4.5 6.5h15M4.5 11.5h15M4.5 16.5h9"/>')+'</span><div><b>'+wt('ow3')+'</b><small>'+wt('ow3s')+'</small></div></div>'+
  '<div class="out"><span class="oi">'+svg('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M12 13v3l2 1"/>')+'</span><div><b>'+wt('ow4')+'</b><small>'+wt('ow4s')+'</small></div></div>';
function drawMode(){
  $$('#modes .mode').forEach(function(b){b.classList.toggle('on',b.dataset.m===mode)});
  var wk=mode==='week';stw.classList.toggle('hide',!wk);
  $$('#segStart button').forEach(function(b){b.classList.toggle('on',b.dataset.v===startKind)});
  var a=startDate(startKind),z=new Date(a);z.setDate(z.getDate()+6);$('#stDt').textContent=wt('wkRange',{a:dowName(a)+' '+mdName(a),b:dowName(z)+' '+mdName(z)});
  if(hint1)hint1.textContent=wk?wt('wHint'):T('s1hint');
  if(outs)outs.innerHTML=wk?outsWeek:outsHtml;
  goLabel();
}
function goLabel(){var g=$('#go');if(!g)return;var n=B.media().length,t=(mode==='week'&&n)?wt('goWeek',{n:WEEK_COST}):(n?T('goReady'):T('goEmpty'));if(g.textContent!==t)g.textContent=t}
$$('#modes .mode').forEach(function(b){b.onclick=function(){mode=b.dataset.m;localStorage.setItem('ws_mode',mode);drawMode()}});
new MutationObserver(function(){if(mode==='week')goLabel()}).observe($('#go'),{childList:true,characterData:true,subtree:true});
drawMode();

/* ---------- 내 가게 ---------- */
var placeLbl=$('label[for="place"]');
var shopw=document.createElement('div');shopw.className='shopw';shopw.id='shopw';
placeLbl.parentNode.insertBefore(shopw,placeLbl);
function curShop(){for(var i=0;i<shops.length;i++)if(shops[i].id===shopSel)return shops[i];return null}
function loadShops(){
  try{shops=JSON.parse(localStorage.getItem('ws_shops')||'[]')}catch(e){shops=[]}
  drawShop();
  if(B.DEMO)return;
  B.api('shopGet',{}).then(function(j){if(j&&j.shops){shops=j.shops;localStorage.setItem('ws_shops',JSON.stringify(shops));if(shopSel&&!curShop())shopSel='';drawShop()}}).catch(function(){});
}
function saveShops(){
  localStorage.setItem('ws_shops',JSON.stringify(shops));
  if(B.DEMO)return Promise.resolve({shops:shops});
  return B.api('shopSave',{shops:shops}).then(function(j){if(j&&j.shops){shops=j.shops;localStorage.setItem('ws_shops',JSON.stringify(shops))}return j});
}
function setSeg(id,key,v){if(!v)return;B.opts[key]=v;$$(id+' button').forEach(function(b){b.classList.toggle('on',b.dataset.v===v)})}
function selectShop(id,apply){
  shopSel=id||'';localStorage.setItem('ws_shop',shopSel);pick={};
  var s=curShop();
  if(s&&apply){$('#place').value=s.name;setSeg('#segUse','use',s.use||'shop');setSeg('#segTone','tone',s.tone);setSeg('#segAd','ad',s.ad);B.saveDraft()}
  drawShop();
}
function drawShop(){
  var s=curShop();
  if(!shops.length){shopw.innerHTML='<div class="hd"><b>'+wt('shopH')+'</b></div><button class="add" id="shopAdd"><span class="pl">＋</span><span><b>'+wt('shopAdd')+'</b><small>'+wt('shopAddS')+'</small></span></button>';$('#shopAdd').onclick=function(){editShop(null)};return}
  var h='<div class="hd"><b>'+wt('shopH')+'</b>'+(s?'<button class="ed" id="shopEd">'+wt('shopEdit')+'</button>':'')+'</div><div class="schips">'+
    '<button data-s=""'+(s?'':' class="on"')+'>'+wt('shopNone')+'</button>'+
    shops.map(function(x){return '<button data-s="'+esc(x.id)+'"'+(x.id===shopSel?' class="on"':'')+'>'+esc(x.name)+'</button>'}).join('')+
    '<button class="pl" id="shopNew">＋ '+wt('shopNew')+'</button></div>';
  if(s){
    var inf=[s.addr&&'📍 '+esc(s.addr),s.hours&&'⏰ '+esc(s.hours),s.tel&&'📞 '+esc(s.tel)].filter(Boolean);
    if(inf.length)h+='<div class="sinfo">'+inf.map(function(x){return '<span>'+x+'</span>'}).join('')+'</div>';
    if((s.menus||[]).length){
      h+='<div class="mlbl">'+wt('shopPick')+'<small>'+wt('shopPickS')+'</small></div><div class="mchips">'+s.menus.map(function(m){return '<button class="mchip'+(m.photo?'':' np')+(pick[m.id]?' on':'')+'" data-m="'+esc(m.id)+'">'+(m.photo?'<img src="'+m.photo+'" alt="">':'')+'<span>'+esc(m.name)+(m.price?' <em>'+esc(m.price)+'</em>':'')+'</span></button>'}).join('')+'</div>';
      if(s.menus.some(function(m){return m.photo}))h+='<label class="mswitch"><span>'+wt('shopPhotos')+'</span><input type="checkbox" id="mph"'+(withPhotos?' checked':'')+'></label>';
    }
  }
  shopw.innerHTML=h;
  $$('.schips [data-s]',shopw).forEach(function(b){b.onclick=function(){selectShop(b.dataset.s,true)}});
  $('#shopNew').onclick=function(){editShop(null)};
  if($('#shopEd'))$('#shopEd').onclick=function(){editShop(s)};
  $$('.mchip',shopw).forEach(function(b){b.onclick=function(){var id=b.dataset.m;pick[id]=!pick[id];b.classList.toggle('on',!!pick[id]);menuPhoto(s,id,pick[id])}});
  if($('#mph'))$('#mph').onchange=function(){withPhotos=this.checked;localStorage.setItem('ws_mph',withPhotos?'1':'0');Object.keys(pick).forEach(function(id){if(pick[id])menuPhoto(s,id,withPhotos)})};
}
/* 메뉴 사진을 사진 목록에 넣고 빼기 */
function dataFile(u,name){var b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new File([a],name,{type:'image/jpeg'})}
function menuPhoto(s,id,on){
  var m=(s.menus||[]).filter(function(x){return x.id===id})[0];if(!m||!m.photo)return;
  var list=B.media(),k=-1;list.forEach(function(x,i){if(x.menu===id)k=i});
  if(on&&withPhotos&&k<0){if(list.length>=10){toast(T('maxN',{n:10}));return}
    var f=dataFile(m.photo,'menu_'+id+'.jpg'),o={file:f,kind:'image',url:URL.createObjectURL(f),menu:id};
    o.ready=new Promise(function(res){var im=new Image();im.onload=function(){o.el=im;res(o)};im.onerror=function(){res(o)};im.src=o.url});
    list.push(o);B.media(list)}
  else if((!on||!withPhotos)&&k>=0){list.splice(k,1);B.media(list)}
}
function shopForApi(){var s=curShop();if(!s)return null;var o=JSON.parse(JSON.stringify(s));o.menus.forEach(function(m){m.photo=''});o.pick=Object.keys(pick).filter(function(k){return pick[k]});if(!o.pick.length)o.pick=null;return o}

/* 가게 편집 화면 */
var sf=document.createElement('div');sf.className='ov hide sf';sf.id='sf';document.body.appendChild(sf);
function shrink(file){return new Promise(function(res){var u=URL.createObjectURL(file),im=new Image();im.onload=function(){var s=Math.min(1,600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);var q=.82,d=c.toDataURL('image/jpeg',q);while(d.length>150000&&q>.4){q-=.1;d=c.toDataURL('image/jpeg',q)}res(d)};im.onerror=function(){res('')};im.src=u})}
function rid(){return Math.random().toString(36).slice(2,9)}
function editShop(s){
  var d=s?JSON.parse(JSON.stringify(s)):{id:'s'+Date.now().toString(36),name:'',kind:'',addr:'',hours:'',tel:'',link:'',menus:[],tags:[],tone:B.opts.tone||'friendly',ad:'none',use:'shop'};
  if(!d.menus.length)d.menus.push({id:rid(),name:'',price:'',desc:'',photo:''});
  var kinds=wt('sfKinds').split('|');
  function segH(id,val,items){return '<div class="seg" id="'+id+'">'+items.map(function(it){return '<button data-v="'+it[0]+'"'+(it[0]===val?' class="on"':'')+'>'+it[1]+'</button>'}).join('')+'</div>'}
  function menusH(){return d.menus.map(function(m,i){return '<div class="mrow" data-k="'+i+'"><button class="ph" data-ph="'+i+'">'+(m.photo?'<img src="'+m.photo+'">':wt('photo'))+'</button><div class="fl"><input data-f="name" placeholder="'+wt('sfMName')+'" value="'+esc(m.name)+'"><input data-f="price" placeholder="'+wt('sfMPrice')+'" value="'+esc(m.price)+'" inputmode="text"><input class="ds" data-f="desc" placeholder="'+wt('sfMDesc')+'" value="'+esc(m.desc)+'"></div><button class="x" data-x="'+i+'" aria-label="x">✕</button></div>'}).join('')}
  sf.innerHTML='<div class="ovin"><div class="ovtop"><b class="ovt">'+wt('sfH')+'</b><button class="pill" id="sfClose">'+wt('close')+'</button></div><p class="ovs">'+wt('sfS')+'</p>'+
    '<div class="sec" style="margin-top:6px">'+
    '<label class="f">'+wt('sfName')+'</label><input class="t" id="sfName" placeholder="'+wt('sfNamePh')+'" value="'+esc(d.name)+'">'+
    '<label class="f">'+wt('sfKind')+'</label><div class="kinds">'+kinds.map(function(k){return '<button data-k="'+esc(k)+'"'+(k===d.kind?' class="on"':'')+'>'+esc(k)+'</button>'}).join('')+'</div>'+
    '<label class="f">'+wt('sfAddr')+'</label><input class="t" id="sfAddr" value="'+esc(d.addr)+'">'+
    '<label class="f">'+wt('sfHours')+'</label><input class="t" id="sfHours" placeholder="'+wt('sfHoursPh')+'" value="'+esc(d.hours)+'">'+
    '<div class="two"><div><label class="f">'+wt('sfTel')+'</label><input class="t" id="sfTel" inputmode="tel" value="'+esc(d.tel)+'"></div><div><label class="f">'+wt('sfLink')+'</label><input class="t" id="sfLink" inputmode="url" value="'+esc(d.link)+'"></div></div>'+
    '</div><div class="sec"><h2>'+wt('sfMenus')+'</h2><p class="hint">'+wt('sfMenuS')+'</p><div id="sfMenus">'+menusH()+'</div><button class="madd" id="sfMAdd">'+wt('sfMAdd')+'</button></div>'+
    '<div class="sec"><h2>'+wt('sfDef')+'</h2>'+
    '<label class="f">'+wt('sfTone')+'</label>'+segH('sfTone',d.tone,[['friendly',T('tone_friendly')],['calm',T('tone_calm')],['pro',T('tone_pro')],['cute',T('tone_cute')]])+
    '<label class="f">'+wt('sfAd')+'</label>'+segH('sfAd',d.ad,[['none',T('ad_none')],['sponsored',T('ad_sponsored')],['own',T('ad_own')]])+
    '<label class="f">'+wt('sfTags')+'</label><input class="t" id="sfTags" placeholder="'+wt('sfTagsPh')+'" value="'+esc((d.tags||[]).map(function(t){return '#'+t}).join(' '))+'">'+
    '</div><button class="btn" id="sfSave" style="margin-top:16px">'+wt('sfSave')+'</button>'+(s?'<button class="del" id="sfDel">'+wt('sfDel')+'</button>':'')+'</div>';
  sf.classList.remove('hide');document.body.style.overflow='hidden';sf.scrollTop=0;
  var file=document.createElement('input');file.type='file';file.accept='image/*';var phK=-1;
  file.onchange=function(){var f=file.files[0];file.value='';if(!f||phK<0)return;shrink(f).then(function(u){if(!u)return;sync();d.menus[phK].photo=u;$('#sfMenus').innerHTML=menusH();bindM()})};
  function sync(){$$('#sfMenus .mrow').forEach(function(r){var m=d.menus[+r.dataset.k];if(!m)return;$$('input',r).forEach(function(i){m[i.dataset.f]=i.value.trim()})})}
  function bindM(){$$('#sfMenus [data-ph]').forEach(function(b){b.onclick=function(){phK=+b.dataset.ph;file.click()}});$$('#sfMenus [data-x]').forEach(function(b){b.onclick=function(){sync();d.menus.splice(+b.dataset.x,1);if(!d.menus.length)d.menus.push({id:rid(),name:'',price:'',desc:'',photo:''});$('#sfMenus').innerHTML=menusH();bindM()}})}
  bindM();
  $('#sfMAdd').onclick=function(){sync();d.menus.push({id:rid(),name:'',price:'',desc:'',photo:''});$('#sfMenus').innerHTML=menusH();bindM();var r=$$('#sfMenus .mrow');r[r.length-1].querySelector('input').focus()};
  $$('.kinds button',sf).forEach(function(b){b.onclick=function(){d.kind=d.kind===b.dataset.k?'':b.dataset.k;$$('.kinds button',sf).forEach(function(x){x.classList.toggle('on',x.dataset.k===d.kind)})}});
  ['sfTone','sfAd'].forEach(function(id){$$('#'+id+' button').forEach(function(b){b.onclick=function(){$$('#'+id+' button').forEach(function(x){x.classList.toggle('on',x===b)});d[id==='sfTone'?'tone':'ad']=b.dataset.v}})});
  function close(){sf.classList.add('hide');document.body.style.overflow=''}
  $('#sfClose').onclick=close;
  if($('#sfDel'))$('#sfDel').onclick=function(){shops=shops.filter(function(x){return x.id!==d.id});if(shopSel===d.id)shopSel='';saveShops().catch(function(e){toast(e.message||T('fail'))});drawShop();close()};
  $('#sfSave').onclick=function(){
    sync();d.name=$('#sfName').value.trim();if(!d.name){toast(wt('sfNeed'));$('#sfName').focus();return}
    d.addr=$('#sfAddr').value.trim();d.hours=$('#sfHours').value.trim();d.tel=$('#sfTel').value.trim();d.link=$('#sfLink').value.trim();
    d.tags=$('#sfTags').value.split(/[\s,]+/).map(function(t){return t.replace(/^#/,'').trim()}).filter(Boolean).slice(0,15);
    d.menus=d.menus.filter(function(m){return m.name}).map(function(m){if(!m.id)m.id=rid();return m});
    var k=-1;shops.forEach(function(x,i){if(x.id===d.id)k=i});if(k>=0)shops[k]=d;else shops.push(d);
    var btn=this;btn.disabled=true;
    saveShops().then(function(){btn.disabled=false;close();selectShop(d.id,true);toast(wt('sfSaved'))}).catch(function(e){btn.disabled=false;toast((e&&e.message)||T('fail'))});
  };
}
loadShops();

/* ---------- 일주일치 만들기 ---------- */
var go0=$('#go').onclick;
$('#go').onclick=function(){
  if(mode!=='week')return go0.apply(this,arguments);
  var media=B.media();
  if(!media.length){$('#file').click();return}
  var place=$('#place').value.trim();if(!place){toast(T('needPlace'));$('#place').focus();return}
  var style=$('#styleOn').checked?$('#styleTxt').value.trim().slice(0,3000):'';
  var sd=startDate(startKind),days=[];for(var i=0;i<7;i++){var x=new Date(sd);x.setDate(x.getDate()+i);days.push(dowName(x)+' '+mdName(x))}
  B.loading(true,wt('ldW1',{n:media.length}),wt('ldW1s'));
  Promise.all(media.map(function(m){return m.ready})).then(function(){
    media.forEach(function(m){m.up=m.kind==='image'?(m.el?B.snap(m.el,768):null):m.frame});
    media=media.filter(function(m){return m.up});B.media(media);if(!media.length)throw new Error('no media');
    var args={images:media.map(function(m){return m.up}),kinds:media.map(function(m){return m.kind}),use:B.opts.use,tone:B.opts.tone,ad:B.opts.ad,place:place,lang:B.LANG,memo:$('#memo').value.trim().slice(0,500),style:style,start:ymd(sd),days:days,shop:shopForApi()};
    return B.DEMO?demoWeek(args):B.api('week',args);
  }).then(function(j){
    B.loading(false);
    if(j.credits!=null)B.setCredit(j.credits);
    if(j.need_pay){B.openShop();toast(wt('needW',{n:j.need||WEEK_COST,left:j.credits||0}));return}
    week=j.result;all=B.media().slice();B.setWork(j.work||'');localStorage.removeItem('ws_draft');
    var id=j.work||'';B.showSaved(!!id);
    if(id){B.uploadHQ(id);B.wcSaveWork(id,{result:week,opts:optsNow(),kinds:all.map(function(m){return m.kind}),n:all.length},all.slice())}
    showWeek();
  }).catch(function(e){B.loading(false);toast((e&&e.message&&!/no media/.test(e.message))?e.message:T('fail'));console.error(e)});
};
function optsNow(){return {use:B.opts.use,tone:B.opts.tone,ad:B.opts.ad,place:$('#place').value,memo:$('#memo').value,shop:shopForApi()}}

/* ---------- 일주일 보기 ---------- */
var vw=document.createElement('section');vw.id='vWeek';vw.className='hide';
$('#vResult').parentNode.insertBefore(vw,$('#vResult'));
var dnav=document.createElement('div');dnav.className='dnav hide';dnav.id='dnav';
$('#vResult').insertBefore(dnav,$('#vResult .tabs'));
function thumbOf(n){var m=all[(n||1)-1];return m?(m.lookUrl||(m.kind==='image'?m.url:(m.frame||''))):''}
function capLine(c){return String(c||'').replace(/^\[[^\]]+\]\s*/,'').split('\n').filter(function(x){return x.trim()})[0]||''}
function showWeek(){
  document.body.classList.remove('wkDay');B.stopJobs();dayIdx=-1;dnav.classList.add('hide');
  $('#vMake').classList.add('hide');$('#vResult').classList.add('hide');vw.classList.remove('hide');
  $('#stickyMake').classList.add('hide');$('#stickyRes').classList.remove('hide');
  var a=dayDate(0),z=dayDate(6),art=week.art||{};
  vw.innerHTML='<div class="whead"><span class="ey">WannaStar · Weekly</span><h2>'+esc(week.title||wt('wkHead'))+'</h2><span class="rg">'+wt('wkRange',{a:mdName(a),b:mdName(z)})+'</span>'+(art.story?'<p class="st">'+esc(art.story)+'</p>':'')+
    '<div class="strip">'+week.days.map(function(d,i){return '<button data-d="'+i+'"><i style="background-image:url(\''+thumbOf(d.n[0])+'\')"></i><span>'+esc(dowName(dayDate(i)))+'</span></button>'}).join('')+'</div></div>'+
    '<div class="acts"><button id="wkCopy">'+svg('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>')+wt('copyAll')+'</button><button id="wkIcs">'+svg('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>')+wt('ics')+'</button></div>'+
    '<p class="tip">'+wt('wkTip')+'</p><div id="wkDays"></div>';
  drawDays();
  $$('.strip button',vw).forEach(function(b){b.onclick=function(){openDay(+b.dataset.d)}});
  $('#wkCopy').onclick=function(){B.copyText(week.days.map(function(d,i){return '【'+dayLabel(i)+(d.time?' '+d.time:'')+'】\n'+capText(d)}).join('\n\n\n'));setTimeout(function(){toast(wt('copiedAll'))},300)};
  $('#wkIcs').onclick=ics;
  window.scrollTo(0,0);
}
function capText(d){return ((d.ig_caption||'')+'\n\n'+(d.hashtags||[]).map(function(t){return '#'+String(t).replace(/^#/,'')}).join(' ')).trim()}
function drawDays(){
  var box=$('#wkDays');if(!box)return;
  box.innerHTML=week.days.map(function(d,i){var dt=dayDate(i),we=dt.getDay()===0||dt.getDay()===6,cv=(d.cards||[])[0]||{};
    return '<button class="dcard" data-d="'+i+'" style="animation-delay:'+(i*40)+'ms"><span class="dd'+(we?' we':'')+'"><b>'+esc(dowName(dt))+'</b><small>'+mdName(dt)+'</small></span>'+
      '<span class="tb"><img src="'+thumbOf(d.n[0])+'" alt=""><span class="k">'+d.n.length+'</span></span>'+
      '<span class="tx"><span class="dth">'+esc(d.theme||wt('dayN',{n:i+1}))+'</span><span class="tt">'+esc(String(cv.title||d.reel.hook||'').replace(/\n/g,' '))+'</span><span class="cp">'+esc(capLine(d.ig_caption))+'</span>'+
      '<span class="mt">'+(d.time?'<i class="tm">'+wt('best',{t:d.time})+'</i>':'')+'<i>'+wt('nCards',{n:(d.cards||[]).length})+'</i><i>'+wt('reel')+'</i></span></span>'+
      '<span class="rd" data-r="'+i+'">↻ '+wt('redo')+'</span></button>'}).join('');
  $$('.dcard',box).forEach(function(b){b.onclick=function(e){if(e.target.closest('[data-r]'))return redoAsk(+b.dataset.d);openDay(+b.dataset.d)}});
}
/* 하루 열기: 기존 결과 화면(카드·릴스·캡션)을 그날 사진만으로 */
function dayResult(i){
  var d=week.days[i],map={};d.n.forEach(function(n,k){map[n]=k+1});
  var foc=(week.focus||[]);
  return {title:d.theme,art:Object.assign({},week.art||{},d.art||{},{why:''}),cta:d.cta,cards:(d.cards||[]).map(function(c){return Object.assign({},c,{n:map[c.n]||1})}),
    reel:d.reel,ig_caption:d.ig_caption,hashtags:d.hashtags,threads:d.threads,blog:[],tags:[],yt:{},focus:d.n.map(function(n){return foc[n-1]||{x:0,y:0,w:1,h:1}}),_day:i};
}
function openDay(i){
  dayIdx=i;document.body.classList.add('wkDay');vw.classList.add('hide');
  var sub=week.days[i].n.map(function(n){return all[n-1]}).filter(Boolean);
  B.openDay(dayResult(i),sub);
  var d=week.days[i];
  dnav.innerHTML='<button class="bk" id="dBack">‹ '+wt('backWeek')+'</button><button class="ar" id="dPrev" aria-label="'+wt('prevD')+'"'+(i?'':' disabled')+'>‹</button><span class="md"><b>'+esc(dayLabel(i))+' · '+esc(d.theme||'')+'</b><small>'+(d.time?wt('best',{t:d.time})+(d.why_time?' · '+esc(d.why_time):''):'')+'</small></span><button class="ar" id="dNext" aria-label="'+wt('nextD')+'"'+(i<6?'':' disabled')+'>›</button>';
  dnav.classList.remove('hide');
  $('#dBack').onclick=showWeek;$('#dPrev').onclick=function(){if(i>0)openDay(i-1)};$('#dNext').onclick=function(){if(i<6)openDay(i+1)};
  window.scrollTo(0,0);
}
/* 하루만 다시 만들기 */
function redoAsk(i){
  var left=Math.max(0,REDO_FREE-(week.redo||0)),g=document.createElement('div');g.className='gsh';
  g.innerHTML='<div class="in"><h3>'+wt('redoH',{d:esc(dayLabel(i))})+'</h3><p class="sub">'+(left>0&&(B.work()||B.DEMO)?wt('redoFree',{n:left}):wt('redoPaid'))+'</p><input class="rdin" id="rdHint" placeholder="'+wt('redoPh')+'"><div class="row2"><button class="no">'+wt('cancel')+'</button><button class="pri">'+wt('redoGo')+'</button></div></div>';
  g.onclick=function(e){if(e.target===g||e.target.classList.contains('no'))g.remove()};
  g.querySelector('.pri').onclick=function(){var h=$('#rdHint').value.trim();g.remove();redo(i,h)};
  document.body.appendChild(g);
}
function redo(i,hint){
  var card=$('.dcard[data-d="'+i+'"]');if(card)card.classList.add('busy');
  B.loading(true,wt('redoing',{d:dayLabel(i)}),wt('ldW1s').split('.')[0]);
  var d=week.days[i],imgs=all.map(function(m){return m.up||(m.el?B.snap(m.el,768):null)});
  var args={id:B.work(),day:i,hint:hint,days:week.days.map(function(_,k){return dayLabel(k)}),shop:week.shop||shopForApi()};
  if(!B.work()){args.images=imgs;args.week=week;args.kinds=all.map(function(m){return m.kind});Object.assign(args,optsNow(),{lang:B.LANG})}
  (B.DEMO?demoDay(i):B.api('weekDay',args)).then(function(j){
    B.loading(false);if(card)card.classList.remove('busy');
    if(j.credits!=null)B.setCredit(j.credits);
    if(j.need_pay){B.openShop();toast(wt('needW',{n:1,left:j.credits||0}));return}
    week.days[i]=j.day;week.redo=j.redo!=null?j.redo:(week.redo||0)+1;
    if(B.work())B.wcSaveWork(B.work(),{result:week,opts:optsNow(),kinds:all.map(function(m){return m.kind}),n:all.length},all.slice());
    if(dayIdx===i){openDay(i)}else{drawDays();var c=$('.dcard[data-d="'+i+'"]');if(c)c.classList.add('fresh')}
    toast(wt('redone',{d:dayLabel(i)}));
  }).catch(function(e){B.loading(false);if(card)card.classList.remove('busy');toast((e&&e.message)||T('fail'))});
}
/* 캘린더 알림(.ics): 7일, 추천 시각에 10분 전 알림 */
function ics(){
  var p=function(x){return ('0'+x).slice(-2)},L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//WannaStar//Week//'+B.LANG.toUpperCase(),'CALSCALE:GREGORIAN'];
  var link=location.origin+location.pathname;
  week.days.forEach(function(d,i){var dt=dayDate(i),tm=(d.time||'19:00').split(':');dt.setHours(+tm[0],+tm[1],0,0);var e=new Date(dt.getTime()+15*60000);
    var f=function(x){return x.getFullYear()+p(x.getMonth()+1)+p(x.getDate())+'T'+p(x.getHours())+p(x.getMinutes())+'00'};
    var tx=function(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/[,;]/g,function(c){return '\\'+c})};
    L.push('BEGIN:VEVENT','UID:ws-'+(B.work()||'local')+'-'+i+'@wannastar','DTSTAMP:'+f(new Date()),'DTSTART:'+f(dt),'DTEND:'+f(e),'SUMMARY:'+tx(wt('icsT',{t:d.theme||''})),'DESCRIPTION:'+tx(capLine(d.ig_caption)+'\n\n'+link),'BEGIN:VALARM','TRIGGER:-PT10M','ACTION:DISPLAY','DESCRIPTION:'+tx(d.theme||'WannaStar'),'END:VALARM','END:VEVENT')});
  L.push('END:VCALENDAR');
  B.dl(new Blob([L.join('\r\n')],{type:'text/calendar'}),'wannastar-week.ics');toast(wt('icsDone'));
}

/* 새로 만들기 → 일주일 상태도 비움 */
$('#newOne').addEventListener('click',function(){week=null;all=[];dayIdx=-1;document.body.classList.remove('wkDay');vw.classList.add('hide');dnav.classList.add('hide');setTimeout(goLabel,0)});

/* 작업함에서 일주일치 열기 (app.js showWork 에서 부름) */
window.WSWEEK={
  shop:function(){return shopForApi()},
  active:function(){return !!week},
  open:function(id,meta,list){week=meta.result;all=list.slice();var o=meta.opts||{};if(o.shop&&o.shop.id){shopSel=o.shop.id}showWeek()},
  setAll:function(list){all=list.slice();if(dayIdx>=0)openDay(dayIdx);else if(week)showWeek()}
};

/* ---------- 체험 모드(서버 없이 화면 확인) ---------- */
function demoWeek(a){
  return new Promise(function(res){setTimeout(function(){var n=a.images.length,pl=a.place,sh=a.shop||{};
    var info='\n\n📍 '+(sh.addr||pl)+(sh.hours?'\n⏰ '+sh.hours:'');
    var D=[
     ['첫인상','11:30','점심 전 검색이 많아요',[1,2],'cozy','butter',[['연남동','골목 끝,\n햇살 드는 테이블','문 열면 바로 보이는 창가','햇살'],['통창 너머 초록','오전 10시부터 해가 가장 예쁘게 들어와요.','초록'],['첫 잔은 라떼로','고소한 우유 향이 공간이랑 잘 어울려요.','라떼'],['이번 주, 하루씩','일주일 동안 저희 이야기를 하나씩 올릴게요.','하루씩']],'햇살 드는 창가부터 소개해요','골목 끝에 이런 곳이 있었네요',['들어오자마자 이 창가','첫 잔은 라떼로'],'저장해 두고\n꼭 와 보세요','연남동 골목 끝, 햇살이 제일 먼저 드는 테이블이 있어요.\n\n통창 너머 초록을 보면서 천천히 하루를 시작하는 곳.\n이번 주는 저희 가게를 하루에 하나씩 보여 드릴게요.\n오늘은 첫인상부터.'],
     ['시그니처 메뉴','12:00','점심시간 피드 노출',[9,4],'vivid','tasty',[['시그니처','노른자가\n터지는 순간','에그 베네딕트 14,500원','노른자'],['홀랜다이즈는 매일 아침','버터와 노른자로 직접 만들어요. 그래서 더 고소해요.','매일'],['바삭한 해시브라운','해시브라운 플레이트 15,900원. 겉은 바삭, 속은 포슬.','바삭한'],['같이 오면 둘 다','하나씩 시켜 나눠 드시는 분이 제일 많아요.','둘 다']],'노른자 터지는 걸 보러 오세요','같이 갈 사람 태그해요',['이게 노른자 컷','바삭한 해시브라운'],'점심 메뉴\n고민 끝','점심 메뉴 고민이라면 이 한 접시.\n\n저희 에그 베네딕트는 홀랜다이즈 소스를 매일 아침 직접 만들어요.\n포크로 살짝 누르면 노른자가 천천히 흘러내려요.\n\n에그 베네딕트 14,500원\n해시브라운 플레이트 15,900원'],
     ['라떼 한 잔','15:00','오후 휴식 시간대',[3,2],'calm','milk',[['오후 3시','라떼 아트\n한 잔의 여유','라떼 5,500원','여유'],['우유 거품은 곱게','한 잔 한 잔 손으로 그려요. 매번 조금씩 달라요.','곱게'],['창가에 앉으면','오후 햇살이 컵 위로 떨어져요.','창가'],['잠깐 쉬어 가기','노트북보다 책 한 권이 어울리는 자리예요.','쉬어']],'오후 3시의 라떼 한 잔','오후에 쉬고 싶을 때 저장',['라떼 아트 한 잔','오후 3시 창가'],'오늘은\n쉬어 가요','오후 3시, 잠깐 쉬어 가기 좋은 시간.\n\n라떼 아트는 한 잔씩 손으로 그려서 매번 모양이 조금씩 달라요.\n오늘의 하트는 어떤 모양일까요.\n\n라떼 5,500원'],
     ['나눠 먹는 한 상','11:00','주말 약속 잡는 시간',[5,8],'vivid','tasty',[['둘이라면','나눠 먹기\n좋은 한 상','브런치 플레이트','한 상'],['색이 먼저 맛있어요','제철 채소를 듬뿍 올려 접시가 화사해요.','색이'],['두 접시면 충분','둘이 오시면 메인 두 개로 배부르게 드실 수 있어요.','충분'],['친구랑 오기 좋은 곳','자리 간격이 넓어서 이야기 나누기 편해요.','친구랑']],'친구랑 나눠 먹는 한 상','같이 갈 친구 태그해요',['색이 먼저 맛있는 접시','두 접시면 충분'],'친구랑\n같이 와요','이번 주말 약속, 아직 장소 못 정했다면.\n\n저희 브런치는 둘이 나눠 먹기 좋게 넉넉히 담아요.\n제철 채소를 듬뿍 올려서 사진도 예쁘게 나와요.'],
     ['디저트 타임','15:30','달달한 게 당기는 시간',[10,7],'cozy','butter',[['금요일','한 주 끝엔\n티라미수','티라미수 7,000원','티라미수'],['마스카포네 듬뿍','매일 조금씩만 만들어요. 오후엔 품절될 때도 있어요.','듬뿍'],['커피랑 같이','쌉싸름한 커피랑 먹으면 단맛이 딱 좋아요.','커피랑'],['수고한 나에게','이번 주도 고생 많으셨어요.','나에게']],'금요일 오후의 작은 선물','이번 주 수고한 나에게',['티라미수 한 스푼','커피랑 같이'],'수고했어요\n이번 주도','한 주 끝, 금요일 오후엔 달달한 게 필요하죠.\n\n티라미수는 매일 조금씩만 만들어서 늦은 오후엔 품절될 때도 있어요.\n오늘은 넉넉히 준비했어요.\n\n티라미수 7,000원'],
     ['주말 꿀팁','09:30','주말 아침 계획 세울 때',[6,1],'fresh','fresh',[['주말 꿀팁','토요일엔\n10시 전에','웨이팅 없이 앉는 법','10시'],['소파 자리는 단 두 개','편하게 오래 앉고 싶다면 일찍 오세요.','두 개'],['디저트는 미리','오후엔 티라미수가 먼저 떨어져요.','미리'],['주말 아침 약속','친구에게 이 게시물 보내 주세요.','약속']],'주말엔 일찍 오면 좋아요','주말 리스트에 저장',['소파 자리는 두 개','오전 햇살 창가'],'토요일 아침\n만나요','주말에 오신다면 꿀팁 하나.\n\n토요일은 10시 전에 오시면 기다리지 않고 바로 앉으실 수 있어요.\n소파 자리는 두 개뿐이라 일찍 오시는 분 몫이에요.'],
     ['일주일 정리','19:00','일요일 저녁 다음 주 계획',[9,10,3],'cozy','butter',[['이번 주 정리','한 번쯤\n와 볼 만한 이유','저장해 두고 꺼내 보세요','이유'],['브런치는','에그 베네딕트 14,500원, 노른자 터지는 그 메뉴.','브런치는'],['디저트는','티라미수 7,000원, 오후엔 품절 주의.','디저트는'],['커피는','라떼 5,500원, 한 잔씩 손으로 그려요.','커피는'],['다음 주에 만나요','저장해 두고 생각날 때 와 주세요.','만나요']],'일주일 동안의 이야기 정리','저장하고 꼭 와 보세요',['브런치는 이 메뉴','디저트는 티라미수','커피는 라떼'],'저장해 두고\n꼭 와 보세요','일주일 동안 저희 가게 이야기, 봐 주셔서 고마워요.\n\n브런치는 에그 베네딕트, 디저트는 티라미수, 커피는 라떼.\n다음 주 어느 날, 생각나면 들러 주세요.']
    ];
    var days=D.map(function(t){var ns=t[3].filter(function(x){return x<=n});if(!ns.length)ns=[1];var cs=t[6].map(function(c,k){var nn=ns[k%ns.length];return k===0?{n:nn,tag:c[0],title:c[1],body:c[2],hl:c[3]}:{n:nn,title:c[0],body:c[1],hl:c[2]}});
      return {theme:t[0],time:t[1],why_time:t[2],n:ns,art:{mood:t[4],look:t[5],palette:[],story:t[7]},cards:cs,cta:t[8],reel:{hook:t[6][0][1],lines:ns.map(function(_,k){return t[9][k%t[9].length]}),outro:t[10]},ig_caption:t[11]+info,hashtags:(sh.tags&&sh.tags.length?sh.tags:[]).concat(['연남동카페','연남동브런치','브런치카페','주말브런치','카페스타그램']).slice(0,8),threads:t[11].split('\n')[0]}});
    res({credits:4,result:{week:1,title:pl+'의 일주일',art:{story:'창가 햇살로 시작해 주말 브런치로 끝나는 일주일',mood:'cozy',look:'butter',palette:['#B9824E','#EADBC4']},focus:[],days:days,redo:0,start:a.start},work:''})},1400)});
}
function demoDay(i){return new Promise(function(res){setTimeout(function(){var d=JSON.parse(JSON.stringify(week.days[i]));d.theme=d.theme+' (새 버전)';d.cards[0].title='다시 보니 더 좋은 '+d.theme.split(' ')[0];res({day:d,redo:(week.redo||0)+1,credits:9})},900)})}
})();
/* build 2026-12-11x */
