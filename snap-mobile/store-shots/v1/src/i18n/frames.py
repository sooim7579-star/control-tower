F={}
def mk(h,s,c,boxT,box): return [dict(eb="PHOTO TO CONTENT",h=h[0],s=s[0],c=c[0]),dict(eb="AI MOOD",h=h[1],s=s[1],c=c[1],boxT=boxT,box=box),dict(eb="INSTAGRAM CARDS",h=h[2],s=s[2],c=c[2]),dict(eb="REELS · YOUTUBE",h=h[3],s=s[3],c=c[3]),dict(eb="VIDEO TO SHORTS",nw="NEW",h=h[4],s=s[4],c=c[4]),dict(eb="SPLIT SCREEN",nw="NEW",h=h[5],s=s[5],c=c[5])]
F['en']=mk(
 ["Pick your photos.<br><g>Be the star</g> today.","AI reads your photos<br>and sets the <g>mood</g>","Just post it.<br>A full <g>card set</g>","<g>Reels & thumbnails</g><br>with captions","One long video,<br>many <g>Shorts</g>","Two videos, one screen:<br><g>split Shorts</g>"],
 ["Instagram cards, Reels, blog posts and YouTube —<br>ready to post in about 30 seconds","Layout, color and copy picked to match your photos","1080×1350 · up to 8 cards · captions & hashtags","A vertical video and a YouTube set from a few photos","AI listens, picks the best moments<br>and adds captions and titles","Landscape stacks top and bottom, portrait side by side —<br>always full screen"],
 [["Instagram cards","Reels","Card news","YouTube thumbnail"],["Cozy · Magazine","Vivid · Full photo","Fresh · Minimal"],["#weekendbrunch","Ad label included"],["Reel","YouTube thumbnail"],["Auto captions","Highlights"],["Top & bottom","Side by side"]],
 "THE STORY AI CHOSE","Colorful plates in morning light — a <b style=\"color:#fff\">full-photo layout</b> with a 'tasty' look to capture a slow weekend brunch.")
F['ja']=mk(
 ["写真を選ぶだけ。<br>今日の<g>主役</g>はあなた","AIが写真を読んで<br><g>雰囲気</g>まで決める","投稿するだけ。<br><g>カード</g>がひとそろい","字幕入りの<br><g>リールとサムネ</g>まで","長い動画ひとつから<br><g>ショート</g>をいくつも","2本の動画をひと画面に<br><g>分割ショート</g>"],
 ["インスタカード・リール・ブログ・YouTubeまで<br>約30秒で投稿の準備が完了","写真に合わせてデザイン・色・文章を自動で","1080×1350 最大8枚・キャプションとハッシュタグ付き","数枚の写真から縦動画とYouTubeセットを一度に","AIが話を聞いて、反応が良さそうな場面を選び<br>字幕とタイトルまで","横動画は上下、縦動画は左右に<br>画面いっぱいに自動配置"],
 [["インスタカード","リール","カード","YouTubeサムネ"],["くつろぎ・マガジン","鮮やか・全面写真","爽やか・ミニマル"],["#週末ブランチ","PR表記も自動"],["リール","YouTubeサムネ"],["自動字幕","ハイライト"],["上下分割","左右分割"]],
 "AIが決めたストーリー","色とりどりのお皿と朝の光 — 色を生かした<b style=\"color:#fff\">全面写真デザイン</b>と「おいしそう」補正で、週末ブランチのゆとりを表現。")
F['zh-CN']=mk(
 ["只需选照片，<br>今天的<g>主角</g>就是你","AI读懂照片，<br>连<g>氛围</g>都帮你定","直接发布，<br>整套<g>图文卡片</g>","带字幕的<br><g>Reels 和封面</g>","一个长视频，<br>剪出多条<g>短视频</g>","两段视频同屏，<br><g>分屏短视频</g>"],
 ["Instagram 卡片、Reels、博客文章到 YouTube<br>约 30 秒即可发布","根据照片自动选择版式、色调和文案","1080×1350 · 最多 8 张 · 含文案和话题标签","几张照片一次生成竖屏视频和 YouTube 套装","AI 听懂内容，挑出最吸睛的片段<br>并加上字幕和标题","横屏视频上下排，竖屏视频左右排<br>自动铺满画面"],
 [["Instagram 卡片","Reels","图文卡片","YouTube 封面"],["温馨 · 杂志","鲜艳 · 满版照片","清新 · 极简"],["#周末早午餐","自动标注广告"],["Reels 视频","YouTube 封面"],["自动字幕","精彩片段"],["上下分屏","左右分屏"]],
 "AI 选定的故事","缤纷餐盘与晨光——用突出色彩的<b style=\"color:#fff\">满版照片版式</b>和“美味”调色，呈现周末早午餐的惬意。")
F['zh-TW']=mk(
 ["只要選照片，<br>今天的<g>主角</g>就是你","AI 讀懂照片，<br>連<g>氛圍</g>都幫你定","直接發布，<br>整套<g>圖文卡片</g>","附字幕的<br><g>Reels 和封面</g>","一支長影片，<br>剪出多支<g>短影音</g>","兩段影片同一畫面，<br><g>分割短影音</g>"],
 ["Instagram 卡片、Reels、部落格文章到 YouTube<br>約 30 秒就能發布","依照片自動挑選版型、色調與文案","1080×1350 · 最多 8 張 · 含文案與主題標籤","幾張照片一次做好直式影片與 YouTube 套組","AI 聽懂內容，挑出最吸睛的片段<br>並加上字幕與標題","橫式影片上下排，直式影片左右排<br>自動填滿畫面"],
 [["Instagram 卡片","Reels","圖文卡片","YouTube 封面"],["溫馨 · 雜誌","鮮豔 · 滿版照片","清新 · 極簡"],["#週末早午餐","自動標示廣告"],["Reels 影片","YouTube 封面"],["自動字幕","精華片段"],["上下分割","左右分割"]],
 "AI 選定的故事","繽紛餐盤與晨光——用突顯色彩的<b style=\"color:#fff\">滿版照片版型</b>和「美味」調色，呈現週末早午餐的愜意。")
F['es']=mk(
 ["Elige tus fotos.<br>Hoy <g>la estrella</g> eres tú","La IA lee tus fotos<br>y elige el <g>ambiente</g>","Solo publícalo.<br>Un <g>carrusel</g> completo","<g>Reels y miniaturas</g><br>con subtítulos","Un video largo,<br>muchos <g>Shorts</g>","Dos videos en una pantalla:<br><g>Shorts divididos</g>"],
 ["Carruseles, Reels, blog y YouTube:<br>listo para publicar en unos 30 segundos","Diseño, color y texto según tus fotos","1080×1350 · hasta 8 tarjetas · texto y hashtags","Un video vertical y un set de YouTube con pocas fotos","La IA escucha, elige los mejores momentos<br>y añade subtítulos y título","Horizontal arriba y abajo, vertical lado a lado:<br>siempre a pantalla completa"],
 [["Tarjetas Instagram","Reels","Carrusel","Miniatura YouTube"],["Acogedor · Revista","Vivo · Foto completa","Fresco · Minimal"],["#brunchdefinde","Aviso de publicidad incluido"],["Reel","Miniatura YouTube"],["Subtítulos automáticos","Mejores momentos"],["Arriba y abajo","Lado a lado"]],
 "LA HISTORIA QUE ELIGIÓ LA IA","Platos de colores y luz de mañana: un <b style=\"color:#fff\">diseño a foto completa</b> con filtro 'apetitoso' para un brunch sin prisas.")
F['pt']=mk(
 ["Escolha suas fotos.<br>Hoje <g>a estrela</g> é você","A IA lê suas fotos<br>e define o <g>clima</g>","É só postar.<br>Um <g>carrossel</g> completo","<g>Reels e thumbnails</g><br>com legendas","Um vídeo longo,<br>vários <g>Shorts</g>","Dois vídeos, uma tela:<br><g>Shorts divididos</g>"],
 ["Carrosséis, Reels, blog e YouTube:<br>pronto para postar em cerca de 30 segundos","Layout, cores e texto de acordo com suas fotos","1080×1350 · até 8 cards · legenda e hashtags","Vídeo vertical e kit do YouTube com poucas fotos","A IA ouve, escolhe os melhores momentos<br>e coloca legendas e título","Horizontal em cima e embaixo, vertical lado a lado:<br>sempre em tela cheia"],
 [["Cards do Instagram","Reels","Carrossel","Thumbnail YouTube"],["Aconchegante · Revista","Vibrante · Foto cheia","Leve · Minimal"],["#brunchdedomingo","Aviso de publi incluído"],["Reel","Thumbnail YouTube"],["Legendas automáticas","Destaques"],["Em cima e embaixo","Lado a lado"]],
 "A HISTÓRIA QUE A IA ESCOLHEU","Pratos coloridos e luz da manhã: um <b style=\"color:#fff\">layout de foto cheia</b> com filtro 'apetitoso' para um brunch sem pressa.")
F['fr']=mk(
 ["Choisissez vos photos.<br>La <g>star</g>, c'est vous","L'IA lit vos photos<br>et choisit l'<g>ambiance</g>","Il n'y a qu'à publier.<br>Un <g>carrousel</g> complet","<g>Reels et miniatures</g><br>avec sous-titres","Une longue vidéo,<br>plusieurs <g>Shorts</g>","Deux vidéos, un écran :<br><g>Shorts partagés</g>"],
 ["Carrousels, Reels, article de blog et YouTube :<br>prêt à publier en 30 secondes environ","Mise en page, couleurs et textes selon vos photos","1080×1350 · jusqu'à 8 cartes · légende et hashtags","Une vidéo verticale et un kit YouTube en quelques photos","L'IA écoute, choisit les meilleurs moments<br>et ajoute sous-titres et titre","Paysage en haut et en bas, portrait côte à côte :<br>toujours plein écran"],
 [["Cartes Instagram","Reels","Carrousel","Miniature YouTube"],["Cosy · Magazine","Vif · Pleine photo","Frais · Minimal"],["#brunchduweekend","Mention pub incluse"],["Reel","Miniature YouTube"],["Sous-titres auto","Temps forts"],["Haut et bas","Côte à côte"]],
 "L'HISTOIRE CHOISIE PAR L'IA","Assiettes colorées et lumière du matin : une <b style=\"color:#fff\">mise en page pleine photo</b> et un filtre « gourmand » pour un brunch sans hâte.")
F['de']=mk(
 ["Fotos auswählen.<br>Heute bist du der <g>Star</g>","KI liest deine Fotos<br>und wählt die <g>Stimmung</g>","Einfach posten.<br>Ein ganzes <g>Karussell</g>","<g>Reels & Thumbnails</g><br>mit Untertiteln","Ein langes Video,<br>viele <g>Shorts</g>","Zwei Videos, ein Bild:<br><g>Split-Shorts</g>"],
 ["Instagram-Karten, Reels, Blogpost und YouTube –<br>in etwa 30 Sekunden bereit zum Posten","Layout, Farben und Text passend zu deinen Fotos","1080×1350 · bis zu 8 Karten · Caption & Hashtags","Hochformat-Video und YouTube-Set aus wenigen Fotos","Die KI hört zu, wählt die besten Momente<br>und ergänzt Untertitel und Titel","Querformat oben und unten, Hochformat nebeneinander –<br>immer bildfüllend"],
 [["Instagram-Karten","Reels","Karussell","YouTube-Thumbnail"],["Gemütlich · Magazin","Lebendig · Vollbild","Frisch · Minimal"],["#wochenendbrunch","Werbehinweis inklusive"],["Reel","YouTube-Thumbnail"],["Auto-Untertitel","Highlights"],["Oben & unten","Nebeneinander"]],
 "DIE GESCHICHTE DER KI","Bunte Teller im Morgenlicht – ein <b style=\"color:#fff\">Vollbild-Layout</b> mit „lecker“-Filter für einen entspannten Wochenend-Brunch.")
F['id']=mk(
 ["Pilih fotomu.<br>Hari ini kamu <g>bintangnya</g>","AI membaca fotomu<br>dan menentukan <g>suasananya</g>","Tinggal posting.<br>Satu set <g>carousel</g>","<g>Reels & thumbnail</g><br>lengkap dengan teks","Satu video panjang,<br>banyak <g>Shorts</g>","Dua video, satu layar:<br><g>Shorts terbagi</g>"],
 ["Kartu Instagram, Reels, blog, sampai YouTube —<br>siap posting sekitar 30 detik","Tata letak, warna, dan teks disesuaikan fotomu","1080×1350 · hingga 8 kartu · caption & hashtag","Video vertikal dan paket YouTube dari beberapa foto","AI mendengarkan, memilih momen terbaik,<br>lalu menambah teks dan judul","Video lanskap atas-bawah, potret kiri-kanan —<br>selalu penuh layar"],
 [["Kartu Instagram","Reels","Carousel","Thumbnail YouTube"],["Hangat · Majalah","Cerah · Foto penuh","Segar · Minimalis"],["#brunchakhirpekan","Label iklan otomatis"],["Reel","Thumbnail YouTube"],["Teks otomatis","Highlight"],["Atas & bawah","Kiri & kanan"]],
 "CERITA PILIHAN AI","Piring warna-warni dan cahaya pagi — <b style=\"color:#fff\">tata letak foto penuh</b> dengan filter 'menggugah selera' untuk brunch akhir pekan yang santai.")
F['vi']=mk(
 ["Chọn ảnh thôi,<br>hôm nay bạn là <g>ngôi sao</g>","AI đọc ảnh của bạn<br>và chọn cả <g>cảm xúc</g>","Chỉ việc đăng,<br>trọn bộ <g>ảnh carousel</g>","<g>Reels và thumbnail</g><br>có sẵn phụ đề","Một video dài,<br>nhiều <g>Shorts</g>","Hai video, một màn hình:<br><g>Shorts chia đôi</g>"],
 ["Thẻ Instagram, Reels, bài blog và YouTube —<br>sẵn sàng đăng trong khoảng 30 giây","Bố cục, màu sắc và lời văn theo đúng ảnh của bạn","1080×1350 · tối đa 8 thẻ · caption & hashtag","Video dọc và bộ YouTube chỉ từ vài tấm ảnh","AI nghe nội dung, chọn đoạn hấp dẫn nhất<br>và thêm phụ đề, tiêu đề","Video ngang xếp trên dưới, video dọc xếp hai bên —<br>luôn kín màn hình"],
 [["Thẻ Instagram","Reels","Carousel","Thumbnail YouTube"],["Ấm áp · Tạp chí","Rực rỡ · Ảnh tràn","Tươi mát · Tối giản"],["#brunchcuoituan","Tự ghi nhãn quảng cáo"],["Reel","Thumbnail YouTube"],["Phụ đề tự động","Điểm nhấn"],["Trên & dưới","Hai bên"]],
 "CÂU CHUYỆN AI CHỌN","Đĩa ăn rực rỡ và nắng sớm — <b style=\"color:#fff\">bố cục ảnh tràn</b> cùng bộ lọc 'ngon mắt' cho bữa brunch cuối tuần thong thả.")
F['th']=mk(
 ["แค่เลือกรูป<br>วันนี้คุณคือ<g>ตัวเอก</g>","AI อ่านรูปของคุณ<br>แล้วเลือก<g>บรรยากาศ</g>ให้","แค่โพสต์ก็จบ<br>ได้<g>การ์ด</g>ครบชุด","<g>รีลส์และภาพปก</g><br>พร้อมซับไตเติล","วิดีโอยาวหนึ่งคลิป<br>ได้<g>ช็อตส์</g>หลายคลิป","สองวิดีโอในจอเดียว<br><g>ช็อตส์แบ่งจอ</g>"],
 ["การ์ดอินสตาแกรม รีลส์ บล็อก จนถึง YouTube<br>พร้อมโพสต์ในราว 30 วินาที","เลือกเลย์เอาต์ สี และข้อความให้เข้ากับรูป","1080×1350 · สูงสุด 8 ใบ · พร้อมแคปชันและแฮชแท็ก","วิดีโอแนวตั้งและชุด YouTube จากรูปไม่กี่ใบ","AI ฟังเนื้อหา เลือกช่วงที่น่าดูที่สุด<br>แล้วใส่ซับและชื่อเรื่องให้","วิดีโอแนวนอนแบ่งบน-ล่าง แนวตั้งแบ่งซ้าย-ขวา<br>เต็มจอเสมอ"],
 [["การ์ดอินสตา","รีลส์","การ์ด","ภาพปก YouTube"],["อบอุ่น · นิตยสาร","สดใส · เต็มภาพ","สดชื่น · มินิมอล"],["#บรันช์วันหยุด","ระบุโฆษณาให้อัตโนมัติ"],["รีลส์","ภาพปก YouTube"],["ซับอัตโนมัติ","ไฮไลต์"],["บน-ล่าง","ซ้าย-ขวา"]],
 "เรื่องราวที่ AI เลือก","จานสีสดกับแสงเช้า — <b style=\"color:#fff\">เลย์เอาต์ภาพเต็ม</b> และฟิลเตอร์ 'น่ากิน' ถ่ายทอดบรันช์วันหยุดแสนสบาย")
