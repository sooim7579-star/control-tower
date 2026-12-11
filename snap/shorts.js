/* WannaStar · 영상 → 쇼츠 (2026-12-11)
 * 1) 영상 고르기 → 이 기기에서 소리(작게 압축)와 장면 몇 장만 뽑아 서버 AI로 보냄
 * 2) AI가 하이라이트 구간·자막·제목·설명·해시태그를 돌려줌
 * 3) 이 기기 안에서 세로(9:16) 쇼츠로 편집(원본 소리 그대로, 자막 입힘) → MP4
 * 4) 저장·보내기, 또는 사용자 구글 계정으로 유튜브에 바로 올리기(youtube.upload)
 * 비용: 편집은 기기 안에서 하므로 0원, AI 분석만 서버(기존 생성 서버) 사용
 */
(function(){
'use strict';
var W=window.WS;if(!W||!window.I18N)return;
var CFG=window.SNAP_CONFIG||{},LANG=I18N.lang;
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

/* ---------- 글자 ---------- */
var D={
modePhoto:{ko:'사진으로 만들기',en:'From photos'},
modeShorts:{ko:'영상으로 쇼츠',en:'Video to Shorts'},
h1:{ko:'긴 영상 하나로,<br>쇼츠가 <em>여러 개</em>',en:'One long video.<br><em>Many</em> Shorts.'},
lead:{ko:'AI가 영상 속 말을 듣고 반응 좋을 장면을 골라 세로 쇼츠로 잘라요. 자막·제목·해시태그까지 쓰고, 유튜브에 바로 올려요.',en:'AI listens to your video, picks the moments people will love, and cuts them into vertical Shorts with captions, titles and hashtags. Post to YouTube in one tap.'},
how1T:{ko:'영상을 넣어요',en:'Add a video'},how1S:{ko:'강의·인터뷰·브이로그·리뷰 무엇이든 좋아요.',en:'Talks, interviews, vlogs, reviews: anything works.'},
how2T:{ko:'AI가 듣고 골라요',en:'AI listens and picks'},how2S:{ko:'말과 장면을 보고 첫 3초에 멈추게 할 구간을 찾아요.',en:'It finds the parts that stop the scroll in the first 3 seconds.'},
how3T:{ko:'자막 입혀 바로 게시',en:'Captioned, ready to post'},how3S:{ko:'세로 화면·자막·제목·해시태그까지 끝. 유튜브에 바로 올려요.',en:'Vertical, captioned, titled. Straight to YouTube.'},
s1:{ko:'영상 고르기',en:'Choose a video'},
s1hint:{ko:'MP4·MOV, 30분까지. 편집은 이 기기 안에서 해요. AI 분석에는 소리와 장면 몇 장만 보내고 보관하지 않아요.',en:'MP4 or MOV, up to 30 minutes. Editing happens on this device. Only the audio and a few frames are sent for AI analysis, and they are not stored.'},
dropT:{ko:'영상 넣기',en:'Add video'},dropS:{ko:'휴대폰·카메라로 찍은 영상 그대로 넣어요',en:'Straight from your phone or camera'},
s2:{ko:'어떻게 만들까요?',en:'How should it look?'},
cnt:{ko:'쇼츠 개수',en:'How many Shorts'},cntAuto:{ko:'AI가 알아서',en:'Let AI decide'},
lay:{ko:'화면',en:'Layout'},layAuto:{ko:'자동',en:'Auto'},layFull:{ko:'꽉 채우기',en:'Full screen'},layTitle:{ko:'제목 + 영상',en:'Title + video'},
sub:{ko:'자막',en:'Captions'},subBold:{ko:'굵게',en:'Bold'},subBox:{ko:'상자',en:'Box'},subSerif:{ko:'감성',en:'Elegant'},subOff:{ko:'없음',en:'Off'},
memo:{ko:'영상 설명',en:'About this video'},opt:{ko:'(선택)',en:'(optional)'},
memoPh:{ko:'예) 성수동 카페 브이로그 / 부동산 강의 3강 / 신제품 언박싱',en:'e.g. café vlog in Seoul / lecture part 3 / unboxing'},
go:{ko:'쇼츠 만들기 · {n}회 사용',en:'Make Shorts · uses {n}'},goEmpty:{ko:'영상을 넣어 주세요',en:'Add a video'},
costNote:{ko:'영상 10분마다 1회가 차감돼요. 실패하면 차감되지 않아요.',en:'Uses 1 credit per 10 minutes of video. Nothing is used if it fails.'},
ld0:{ko:'영상을 여는 중…',en:'Opening video…'},
ld1:{ko:'영상 소리를 듣는 중…',en:'Listening to the audio…'},ld1s:{ko:'영상 길이에 따라 10초~1분 걸려요',en:'10 seconds to a minute, depending on length'},
ld2:{ko:'AI가 하이라이트를 고르는 중…',en:'AI is picking highlights…'},ld2s:{ko:'보통 30초~1분 걸려요',en:'Usually 30–60 seconds'},
resH:{ko:'쇼츠 {n}개를 골랐어요',en:'{n} Shorts picked'},
resS:{ko:'반응이 좋을 순서예요. ▶로 장면을 먼저 보고, 마음에 드는 것만 골라 만드세요.',en:'Ranked by expected reach. Preview with ▶, then pick the ones to make.'},resSD:{ko:'화면을 켜 두면 완성돼요.',en:'Keep this screen on while it renders.'},peek:{ko:'▶ 장면 보기',en:'▶ Preview'},peekStop:{ko:'■ 멈추기',en:'■ Stop'},pick:{ko:'고르기',en:'Pick'},picked:{ko:'✓ 골랐어요',en:'✓ Picked'},mkSel:{ko:'고른 쇼츠 {n}개 만들기',en:'Make {n} picked'},mkNone:{ko:'쇼츠를 골라 주세요',en:'Pick shorts to make'},mkAll:{ko:'모두 만들기',en:'Make all'},subsL:{ko:'자막 (고친 뒤 아래 다시 만들기)',en:'Subtitles (re-render after editing)'},
summary:{ko:'AI가 들은 이야기',en:'What AI heard'},
making:{ko:'만드는 중 {p}%',en:'Rendering {p}%'},queue:{ko:'차례를 기다리는 중',en:'Waiting…'},ready:{ko:'완성 · {s}초',en:'Ready · {s}s'},
save:{ko:'저장',en:'Save'},send:{ko:'보내기',en:'Share'},ytUp:{ko:'유튜브에 올리기',en:'Post to YouTube'},
titleL:{ko:'제목',en:'Title'},descL:{ko:'설명',en:'Description'},tagsL:{ko:'해시태그',en:'Hashtags'},edit:{ko:'제목·설명 고치기',en:'Edit title & description'},
remake:{ko:'고친 내용으로 다시 만들기',en:'Re-render with edits'},
ytH:{ko:'유튜브에 올리기',en:'Post to YouTube'},ytPriv:{ko:'공개 범위',en:'Visibility'},pub:{ko:'공개',en:'Public'},unl:{ko:'일부 공개',en:'Unlisted'},prv:{ko:'비공개',en:'Private'},
ytWhen:{ko:'올릴 때',en:'When'},now:{ko:'지금',en:'Now'},later:{ko:'예약',en:'Schedule'},
ytGo:{ko:'올리기',en:'Post'},cancel:{ko:'취소',en:'Cancel'},
ytAcc:{ko:'처음 한 번은 구글 계정을 고르고 유튜브 올리기를 허용해 주세요.',en:'The first time, choose your Google account and allow YouTube uploads.'},
ytConn:{ko:'유튜브 계정을 연결하는 중…',en:'Connecting YouTube…'},ytUping:{ko:'유튜브에 올리는 중 {p}%',en:'Uploading {p}%'},
ytDone:{ko:'유튜브에 올렸어요',en:'Posted to YouTube'},ytOpen:{ko:'유튜브에서 보기',en:'Open on YouTube'},
ytLocked:{ko:'유튜브 검토 전이라 비공개로 올라갔어요. 유튜브 스튜디오에서 확인해 주세요.',en:'Uploaded as private while our app is under YouTube review. Check it in YouTube Studio.'},
ytFail:{ko:'유튜브에 올리지 못했어요. 다시 시도해 주세요.',en:'Upload failed. Please try again.'},
ytNoCh:{ko:'이 구글 계정에 유튜브 채널이 없어요. 유튜브에서 채널을 먼저 만들어 주세요.',en:'This Google account has no YouTube channel yet. Create one on YouTube first.'},
ytSched:{ko:'{d}에 공개돼요',en:'Goes public {d}'},
errFmt:{ko:'MP4·MOV 영상만 넣을 수 있어요.',en:'Only MP4 or MOV videos are supported.'},
errLong:{ko:'30분 이하 영상만 가능해요.',en:'Videos up to 30 minutes only.'},
errShort:{ko:'15초보다 긴 영상을 넣어 주세요.',en:'Please use a video longer than 15 seconds.'},
errBrowser:{ko:'이 브라우저에서는 영상 편집이 안 돼요. 크롬이나 사파리 최신 버전으로 열어 주세요.',en:'This browser can’t edit video. Please open in the latest Chrome or Safari.'},
errOpen:{ko:'이 영상은 열 수 없어요. 다른 영상으로 해 주세요.',en:'This video can’t be opened. Please try another.'},
errRender:{ko:'이 쇼츠를 만들지 못했어요.',en:'Couldn’t render this Short.'},
noAudio:{ko:'소리가 없는 영상이라 장면만 보고 골랐어요.',en:'No audio found, so picks are based on visuals only.'},
keep:{ko:'이 화면을 닫으면 결과가 사라져요. 마음에 드는 쇼츠는 저장하거나 올려 두세요.',en:'Results disappear when you leave. Save or post the ones you like.'},
newOne:{ko:'다른 영상으로',en:'Another video'},
outsH:{ko:'영상 하나로 받는 것',en:'What you get'},
o1:{ko:'하이라이트 쇼츠 여러 개',en:'Several highlight Shorts'},o1d:{ko:'분할 화면 쇼츠 한 편',en:'One split-screen Short'},o1ds:{ko:'두 영상을 위아래로 동시에, 세로 9:16',en:'Two videos at once, vertical 9:16'},costNoteD:{ko:'분할 화면은 한 편에 1회가 차감돼요. 실패하면 차감되지 않아요.',en:'Uses 1 credit per split-screen Short. Nothing is used if it fails.'},o1s:{ko:'반응 좋을 구간만 골라 세로 9:16으로',en:'Best moments, vertical 9:16'},
o2:{ko:'말에 맞춘 자막',en:'Synced captions'},o2s:{ko:'핵심 단어는 색으로 강조',en:'Key words highlighted'},
o3:{ko:'제목·설명·해시태그',en:'Title, description, hashtags'},o3s:{ko:'첫 3초 후킹 문구까지',en:'Including a 3-second hook'},
o4:{ko:'유튜브 바로 올리기',en:'Post to YouTube'},o4s:{ko:'지금 올리거나 예약',en:'Now or scheduled'},
copy:{ko:'복사',en:'Copy'},
kind:{ko:'만들기 방식',en:'Format'},kHl:{ko:'하이라이트 쇼츠',en:'Highlight Shorts'},kDuo:{ko:'분할 화면',en:'Split screen'},
s1d:{ko:'영상 두 개 고르기',en:'Choose two videos'},
duoHint:{ko:'두 영상을 위아래로 동시에 틀어요. 비교·전후는 물론, 두 사람의 하루를 나란히 보여 주거나 드라마틱한 장면 연출도 돼요. 처음부터 최대 90초까지 함께 재생돼요. 가로로 찍은 영상은 위아래로, 세로로 찍은 영상은 좌우로 알아서 나눠 잘리지 않게 꽉 채워요.',en:'Plays two videos at once, stacked. Compare, before/after, two people’s day side by side, or a dramatic cut. Up to 90 seconds from the start. Landscape videos stack top and bottom, vertical videos sit side by side, so each fills its panel.'},
top:{ko:'위 영상 넣기',en:'Add top video'},topS:{ko:'예) 나의 하루 / 원본 / 전',en:'e.g. my day / original / before'},bot:{ko:'아래 영상 넣기',en:'Add bottom video'},botS:{ko:'예) 남편의 하루 / 완성본 / 후',en:'e.g. his day / final / after'},
topL:{ko:'위',en:'Top'},botL:{ko:'아래',en:'Bottom'},leftL:{ko:'왼쪽',en:'Left'},rightL:{ko:'오른쪽',en:'Right'},sndL:{ko:'왼쪽 영상 소리',en:'Left video'},sndR:{ko:'오른쪽 영상 소리',en:'Right video'},snd:{ko:'소리',en:'Sound'},sndA:{ko:'위 영상 소리',en:'Top video'},sndB:{ko:'아래 영상 소리',en:'Bottom video'},
goEmptyDuo:{ko:'영상 두 개를 넣어 주세요',en:'Add two videos'},goDuo:{ko:'분할 화면 만들기 · 1회 사용',en:'Make split screen · uses 1'},
resDuo:{ko:'분할 화면이 완성돼요',en:'Your split screen'},
toReels:{ko:'인스타 릴스',en:'Instagram Reels'},toShorts:{ko:'유튜브 쇼츠',en:'YouTube Shorts'},capL:{ko:'인스타 캡션',en:'Instagram caption'},
NEW:{ko:'NEW',en:'NEW'}
};
function t(k,v){var e=D[k];var s=e?(e[LANG]!=null?e[LANG]:e.en!=null?e.en:e.ko):k;if(v)for(var x in v)s=s.split('{'+x+'}').join(v[x]);return s}
var esc=W.esc;

/* ---------- 설정 ---------- */
var MAXDUR=1800,CPM=600;                 // 30분까지, 10분마다 1회
function costOf(d){return Math.max(1,Math.ceil((d||0)/CPM))}
var YT_ON=!W.NATIVE&&(CFG.YT_UPLOAD==='on'||(CFG.YT_UPLOAD==='test'&&(/[?&]yt=1/.test(location.search)||localStorage.getItem('ws_yt')==='1')));
if(/[?&]yt=1/.test(location.search))try{localStorage.setItem('ws_yt','1')}catch(e){}
var o={n:'auto',lay:'auto',sub:'bold'};
try{var sv=JSON.parse(localStorage.getItem('ws_sh_opts')||'null');if(sv)for(var k in sv)if(o[k]!=null)o[k]=sv[k]}catch(e){}

/* ---------- 화면 ---------- */
var CSS='.modes{display:flex;gap:6px;background:var(--card,#fff);border:1px solid var(--line,#eee);border-radius:16px;padding:5px;margin:18px 0 4px;position:relative}'+
'.modes button{flex:1;border:0;background:none;padding:12px 8px;border-radius:12px;font:inherit;font-weight:700;font-size:15px;color:var(--sub,#777);cursor:pointer}'+
'.modes button.on{background:var(--ink,#15122b);color:#fff}.modes i{font-style:normal;font-size:10px;font-weight:800;letter-spacing:.06em;background:linear-gradient(135deg,#f3dca3,#c8a35a);color:#2a2112;border-radius:6px;padding:2px 5px;margin-left:5px;vertical-align:2px}'+
'.shhow{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0 6px}.shhow div{background:var(--card,#fff);border:1px solid var(--line,#eee);border-radius:14px;padding:12px 10px}.shhow em{font-style:normal;font-weight:800;font-size:12px;color:#c8a35a}.shhow b{display:block;font-size:14px;margin:3px 0 2px}.shhow small{font-size:12px;color:var(--sub,#777);line-height:1.45;display:block}'+
'.shvid{display:flex;gap:12px;align-items:center;margin-top:12px;background:var(--card,#fff);border:1px solid var(--line,#eee);border-radius:14px;padding:10px}.shvid video{width:96px;height:96px;object-fit:cover;border-radius:10px;background:#000}.shvid b{display:block;font-size:14px;word-break:break-all}.shvid small{color:var(--sub,#777);font-size:12px}.shvid button{margin-left:auto;border:0;background:none;font-size:22px;color:var(--sub,#999);cursor:pointer}'+
'.shres h2{font-size:22px;margin:6px 0 4px}.shsum{background:var(--card,#fff);border:1px solid var(--line,#eee);border-radius:14px;padding:12px 14px;margin:12px 0;font-size:14px;line-height:1.55}.shsum b{display:block;font-size:12px;color:#c8a35a;letter-spacing:.04em;margin-bottom:4px}'+
'.shc{display:flex;flex-wrap:wrap;align-items:flex-start;gap:14px;background:var(--card,#fff);border:1px solid var(--line,#eee);border-radius:18px;padding:12px;margin:12px 0}'+
'.shc .pv{flex:0 0 38%;max-width:180px;aspect-ratio:9/16;border-radius:12px;overflow:hidden;background:#0d0c12;position:relative}.shc .pv canvas,.shc .pv video{width:100%;height:100%;display:block;object-fit:cover}'+
'.shc .in{flex:1;min-width:0;display:flex;flex-direction:column}.shc .rk{font-size:12px;color:var(--sub,#777);font-weight:600}.shc .rk em{font-style:normal;color:#c8a35a;font-weight:800;margin-right:4px}'+
'.shc .tt{font-size:16px;font-weight:800;line-height:1.35;margin:4px 0 6px;word-break:keep-all}.shc .why{font-size:13px;color:var(--sub,#666);line-height:1.5;margin:0 0 8px}'+
'.shc .bar{height:4px;border-radius:4px;background:var(--line,#eee);overflow:hidden;margin-top:auto}.shc .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#c8a35a,#f3dca3);transition:width .3s}.shc .st{font-size:12px;color:var(--sub,#777);margin:5px 0 8px}'+
'.shc .bt{display:flex;gap:6px;flex-wrap:wrap}.shc .bt button{flex:1;min-width:72px;padding:10px 6px;border-radius:11px;border:1px solid var(--line,#ddd);background:#fff;font:inherit;font-size:13px;font-weight:700;cursor:pointer;color:var(--ink,#15122b)}.shc .bt button.yt{background:#15122b;color:#fff;border-color:#15122b}.shc .bt button:disabled{opacity:.4}'+
'.shc .pk{display:flex;gap:6px;margin-top:auto}.shc .pk button{flex:1;padding:10px 6px;border-radius:11px;border:1px solid var(--line,#ddd);background:#fff;font:inherit;font-size:13px;font-weight:700;cursor:pointer;color:var(--ink,#15122b)}.shc .pk button.on{background:#15122b;color:#fff;border-color:#15122b}.shc.sel{border-color:#c8a35a;box-shadow:0 0 0 2px rgba(200,163,90,.35)}.shc .pv video.pkv{position:absolute;inset:0}.shc .sbs{display:flex;flex-direction:column;gap:4px;max-height:260px;overflow:auto}.shc .sbs div{display:flex;gap:6px;align-items:center}.shc .sbs small{flex:0 0 34px;color:var(--sub,#888);font-size:11px}'+
'#stickyShRes .row .btn{padding:13px;font-size:15px}#shMk:disabled{opacity:1;background:#cfcabf;color:#fff;box-shadow:none}'+
'.shc details{flex:0 0 100%;margin-top:-4px;font-size:13px}.shc summary{cursor:pointer;color:var(--sub,#777);font-weight:600}.shc label{display:block;font-size:12px;color:var(--sub,#777);margin:8px 0 3px}.shc input,.shc textarea{width:100%;box-sizing:border-box;border:1px solid var(--line,#ddd);border-radius:10px;padding:8px 10px;font:inherit;font-size:13px}.shc textarea{min-height:84px}'+
'.seg.kind{margin:14px 0 2px}.drop.sm{padding:14px}.duoSlot{display:flex;gap:10px;align-items:center;margin-top:10px}.duoSlot .dl{flex:0 0 38px;font-weight:800;font-size:13px;color:#c8a35a}.duoSlot>*:last-child{flex:1;margin-top:0}.lab2{display:flex;gap:6px}'+
'.ytsh{position:fixed;inset:0;background:rgba(10,9,16,.55);z-index:80;display:flex;align-items:flex-end;justify-content:center}.ytsh .in{background:#fff;width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:22px 20px 26px;box-sizing:border-box}'+
'.ytsh h3{margin:0 0 4px;font-size:19px}.ytsh p{margin:0 0 12px;color:#777;font-size:13px;line-height:1.5}.ytsh .seg{margin:6px 0 12px}.ytsh input[type=datetime-local]{width:100%;box-sizing:border-box;border:1px solid #ddd;border-radius:10px;padding:10px;font:inherit;margin-bottom:12px}.ytsh .row{display:flex;gap:8px}.ytsh .row button{flex:1}'+
'.ytsh .pg{height:6px;background:#eee;border-radius:6px;overflow:hidden;margin:10px 0}.ytsh .pg i{display:block;height:100%;width:0;background:#15122b}.ytsh a.go{display:block;text-align:center;background:#c4302b;color:#fff;border-radius:12px;padding:13px;font-weight:800;text-decoration:none;margin-top:8px}';
var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);

var vMake=$('#vMake');if(!vMake)return;
var hero=$('.hero',vMake),H1=$('h1',hero),LEAD=$('p',hero),h1o=null,leado=null;
var modes=document.createElement('div');modes.className='modes';modes.id='modes';
modes.innerHTML='<button data-m="photo">'+t('modePhoto')+'</button><button data-m="shorts">'+t('modeShorts')+'<i>'+t('NEW')+'</i></button>';
hero.parentNode.insertBefore(modes,hero.nextSibling);
function sg(id,key,items){return '<div class="seg" id="'+id+'">'+items.map(function(it){return '<button data-v="'+it[0]+'"'+(o[key]===it[0]?' class="on"':'')+'>'+it[1]+'</button>'}).join('')+'</div>'}
var mk=document.createElement('div');mk.id='shMake';mk.className='hide';
mk.innerHTML='<div class="shhow"><div><em>01</em><b>'+t('how1T')+'</b><small>'+t('how1S')+'</small></div><div><em>02</em><b>'+t('how2T')+'</b><small>'+t('how2S')+'</small></div><div><em>03</em><b>'+t('how3T')+'</b><small>'+t('how3S')+'</small></div></div>'+
'<div class="seg kind" id="shKind"><button data-v="hl"'+(localStorage.getItem('ws_sh_kind')!=='duo'?' class="on"':'')+'>'+t('kHl')+'</button><button data-v="duo"'+(localStorage.getItem('ws_sh_kind')==='duo'?' class="on"':'')+'>'+t('kDuo')+'</button></div>'+
'<div class="sec"><h2><span class="no">01</span><span id="shS1">'+t('s1')+'</span></h2><p class="hint" id="shS1h">'+t('s1hint')+'</p>'+
'<input type="file" id="shFile" accept="video/mp4,video/quicktime,video/*" hidden><div id="shVid"></div>'+
'<div class="shOnlyDuo hide"><label class="f">'+t('snd')+'</label><div class="seg" id="shSnd"><button data-v="a" class="on">'+t('sndA')+'</button><button data-v="b">'+t('sndB')+'</button></div></div></div>'+
'<div class="sec"><h2><span class="no">02</span><span>'+t('s2')+'</span></h2>'+
'<div class="shOnlyHl"><label class="f">'+t('cnt')+'</label>'+sg('shN','n',[['auto',t('cntAuto')],['1','1'],['3','3'],['5','5']])+
'<label class="f">'+t('lay')+'</label>'+sg('shLay','lay',[['auto',t('layAuto')],['full',t('layFull')],['title',t('layTitle')]])+'</div>'+
'<label class="f">'+t('sub')+'</label>'+sg('shSub','sub',[['bold',t('subBold')],['box',t('subBox')],['serif',t('subSerif')],['off',t('subOff')]])+
'<label class="f" for="shMemo">'+t('memo')+' <small>'+t('opt')+'</small></label><input class="t" id="shMemo" placeholder="'+esc(t('memoPh'))+'"></div>'+
'<div class="outs"><h3>'+t('outsH')+'</h3>'+[['o1','<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 9.5v5l4-2.5z"/>'],['o2','<path d="M4.5 15.5h15M7 19h10"/><rect x="3.5" y="4.5" width="17" height="8" rx="2"/>'],['o3','<path d="M4.5 6.5h15M4.5 11.5h15M4.5 16.5h9"/>'],['o4','<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>']].map(function(x){return '<div class="out"><span class="oi"><svg class="i" viewBox="0 0 24 24">'+x[1]+'</svg></span><div><b data-k="'+x[0]+'">'+t(x[0])+'</b><small data-k="'+x[0]+'s">'+t(x[0]+'s')+'</small></div></div>'}).join('')+'</div>'+
'<p class="foot" id="shCost">'+t('costNote')+'</p>';
modes.parentNode.insertBefore(mk,modes.nextSibling);
var res=document.createElement('section');res.id='vShorts';res.className='hide shres';
vMake.parentNode.insertBefore(res,vMake.nextSibling);
var stk=document.createElement('div');stk.className='sticky hide';stk.id='stickyShorts';stk.innerHTML='<div class="in"><button class="btn pick" id="shGo">'+t('goEmpty')+'</button></div>';
document.body.insertBefore(stk,$('#stickyRes')?$('#stickyRes').nextSibling:null);
var stk2=document.createElement('div');stk2.className='sticky hide';stk2.id='stickyShRes';stk2.innerHTML='<div class="in"><button class="btn hide" id="shMk" disabled>'+t('mkNone')+'</button><div class="row"><button class="btn ghost" id="shNew">'+t('newOne')+'</button><button class="btn ghost hide" id="shAll">'+t('mkAll')+'</button></div></div>';
document.body.insertBefore(stk2,stk.nextSibling);

var PHOTO_EL=['#how','.show','.chips','#loginNudge'],mode='photo';
function setMode(m){mode=m;try{localStorage.setItem('ws_mode',m)}catch(e){}
  $$('#modes button').forEach(function(b){b.classList.toggle('on',b.dataset.m===m)});
  var sh=m==='shorts';
  $$('#vMake > .sec, #vMake > .outs, #vMake > .foot, #vMake > #how').forEach(function(e){e.classList.toggle('hide',sh)});
  $$('.hero .show, .hero .chips',vMake).forEach(function(e){e.style.display=sh?'none':''});
  mk.classList.toggle('hide',!sh);
  if(sh&&h1o==null){h1o=H1.innerHTML;leado=LEAD.textContent}if(sh){H1.innerHTML=t('h1');LEAD.textContent=t('lead')}else if(h1o!=null){H1.innerHTML=h1o;LEAD.textContent=leado}
  var sm=$('#stickyMake');if(sm)sm.classList.toggle('hide',sh);stk.classList.toggle('hide',!sh);
  if(!sh){res.classList.add('hide');stk2.classList.add('hide')}
}
$$('#modes button').forEach(function(b){b.onclick=function(){if(!$('#vResult').classList.contains('hide'))return;setMode(b.dataset.m);if(b.dataset.m==='shorts'&&CUR)showRes()}});
function segBind(id,key){$$('#'+id+' button').forEach(function(b){b.onclick=function(){$$('#'+id+' button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');o[key]=b.dataset.v;try{localStorage.setItem('ws_sh_opts',JSON.stringify(o))}catch(e){}}})}
segBind('shN','n');segBind('shLay','lay');segBind('shSub','sub');
var startM=/[?&]mode=shorts/.test(location.search)?'shorts':(localStorage.getItem('ws_mode')||'photo');
if(!$('#vResult').classList.contains('hide'))startM='photo';
function boot(){setMode(startM);drawPicked()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else setTimeout(boot,0);

/* ---------- 영상 고르기 (하이라이트: 1개 / 비교: 위·아래 2개) ---------- */
var KIND=localStorage.getItem('ws_sh_kind')==='duo'?'duo':'hl',V={a:null,b:null},MP=null,CUR=null,SLOT='a',SND='a';
var DUO_MAX=90;
$('#shFile').onchange=function(e){var f=e.target.files&&e.target.files[0];e.target.value='';if(f)pick(f,SLOT)};
function fmtT(s){s=Math.max(0,Math.round(s));var m=Math.floor(s/60),x=s%60;return m+':'+('0'+x).slice(-2)}
function pick(f,slot){
  if(!supported()){W.toast(t('errBrowser'));return}
  if(!/\.(mp4|mov|m4v)$/i.test(f.name)&&!/mp4|quicktime/.test(f.type)){W.toast(t('errFmt'));return}
  W.loading(true,t('ld0'),'');
  openMp4(f).then(function(m){W.loading(false);
    if(m.dur>MAXDUR+5){W.toast(t('errLong'));return}
    if(KIND==='hl'&&m.dur<15){W.toast(t('errShort'));return}
    if(m.dur<3){W.toast(t('errOpen'));return}
    V[slot||'a']={file:f,mp:m,url:URL.createObjectURL(f)};MP=V.a&&V.a.mp;drawPicked();
  }).catch(function(err){W.loading(false);console.warn(err);W.toast(String(err&&err.message)==='fmt'?t('errFmt'):t('errOpen'))});
}
function vcard(v,slot){return '<div class="shvid" data-s="'+slot+'"><video muted playsinline preload="metadata" src="'+v.url+'#t=1"></video><div><b>'+esc(v.file.name)+'</b><small>'+fmtT(v.mp.dur)+' · '+v.mp.dw+'×'+v.mp.dh+'</small></div><button aria-label="remove">×</button></div>'}
function vdrop(slot,big){return '<div class="drop'+(big?'':' sm')+'" data-s="'+slot+'"><div class="ic"><svg class="i" viewBox="0 0 24 24"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 9.5v5l4-2.5z"/></svg></div><div><b>'+(KIND==='duo'?t(slot==='a'?'top':'bot'):t('dropT'))+'</b><small>'+(KIND==='duo'?t(slot==='a'?'topS':'botS'):t('dropS'))+'</small></div></div>'}
function drawPicked(){
  var b=$('#shVid'),h='';
  $$('.shOnlyHl').forEach(function(e){e.classList.toggle('hide',KIND!=='hl')});$$('.shOnlyDuo').forEach(function(e){e.classList.toggle('hide',KIND!=='duo')});
  $('#shS1').textContent=t(KIND==='duo'?'s1d':'s1');var d=KIND==='duo';$$('[data-k=o1],[data-k=o1s]').forEach(function(e){e.textContent=t(e.dataset.k.replace('o1','o1'+(d?'d':'')))});var cn=$('#shCost');if(cn)cn.textContent=t(d?'costNoteD':'costNote');$('#shS1h').textContent=t(KIND==='duo'?'duoHint':'s1hint');
  if(KIND==='hl')h=V.a?vcard(V.a,'a'):vdrop('a',1);
  else var sd=V.a&&V.b&&sideOf(V.a.mp,V.b.mp);h=['a','b'].map(function(s){return '<div class="duoSlot"><span class="dl">'+t(s==='a'?(sd?'leftL':'topL'):(sd?'rightL':'botL'))+'</span>'+(V[s]?vcard(V[s],s):vdrop(s,0))+'</div>'}).join('');
  b.innerHTML=h;
  if(KIND==='duo'){var sb=$$('#shSnd button');if(sb.length){sb[0].textContent=t(sd?'sndL':'sndA');sb[1].textContent=t(sd?'sndR':'sndB')}}
  $$('.drop',b).forEach(function(d){d.onclick=function(){SLOT=d.dataset.s;$('#shFile').click()}});
  $$('.shvid button',b).forEach(function(x){x.onclick=function(){var s=x.parentNode.dataset.s;URL.revokeObjectURL(V[s].url);V[s]=null;MP=V.a&&V.a.mp;drawPicked()}});
  goBtn();
}
function ready(){return KIND==='hl'?!!V.a:!!(V.a&&V.b)}
function sideOf(a,b){var r=function(q){return q?q.dw/q.dh:16/9};return (r(a)+r(b))/2<1}
function duoLen(){return Math.min(DUO_MAX,V.a?V.a.mp.dur:DUO_MAX,V.b?V.b.mp.dur:DUO_MAX)}
function goBtn(){var g=$('#shGo');if(!ready()){g.textContent=t(KIND==='duo'?'goEmptyDuo':'goEmpty');g.classList.add('pick')}else{g.textContent=KIND==='duo'?t('goDuo'):t('go',{n:costOf(MP.dur)});g.classList.remove('pick')}}
$('#shGo').onclick=function(){if(!ready()){SLOT=!V.a?'a':'b';$('#shFile').click();return}analyze()};
$('#shMk').onclick=function(){makeSel(false)};$('#shAll').onclick=function(){makeSel(true)};
$('#shNew').onclick=function(){CUR=null;['a','b'].forEach(function(s){if(V[s])URL.revokeObjectURL(V[s].url);V[s]=null});MP=null;stopAll();res.classList.add('hide');stk2.classList.add('hide');vMake.classList.remove('hide');stk.classList.remove('hide');drawPicked();window.scrollTo(0,0)};
$$('#shKind button').forEach(function(bt){bt.onclick=function(){$$('#shKind button').forEach(function(x){x.classList.toggle('on',x===bt)});KIND=bt.dataset.v;try{localStorage.setItem('ws_sh_kind',KIND)}catch(e){}drawPicked()}});
$$('#shSnd button').forEach(function(bt){bt.onclick=function(){$$('#shSnd button').forEach(function(x){x.classList.toggle('on',x===bt)});SND=bt.dataset.v}});

function supported(){return !!(window.VideoDecoder&&window.VideoEncoder&&window.VideoFrame&&window.EncodedVideoChunk&&window.Mp4Muxer&&window.MP4Box)}

/* ---------- MP4 열기 (mp4box: 목차만 읽고 실제 데이터는 필요한 만큼만 잘라 읽음) ---------- */
function readAB(f,s,e){return f.slice(s,e).arrayBuffer()}
function openMp4(f){
  return new Promise(function(ok,no){
    var mp4=MP4Box.createFile(),info=null,pos=0,size=f.size,bad=null;
    mp4.onReady=function(i){info=i};mp4.onError=function(e){bad=e};
    (function step(){
      if(info)return done();if(bad||pos>=size)return no(new Error('fmt'));
      var n=Math.min(4<<20,size-pos);
      readAB(f,pos,pos+n).then(function(ab){ab.fileStart=pos;var nx;try{nx=mp4.appendBuffer(ab)}catch(e){return no(new Error('fmt'))}pos=nx>pos?nx:pos+n;step()}).catch(no);
    })();
    function edit(tr,ts,mts){ // 편집 목록(elst) → 보여 줄 시각 보정
      var off=0,delay=0,el=tr.edts&&tr.edts.elst&&tr.edts.elst.entries;if(el)for(var i=0;i<el.length;i++){var e=el[i];if(e.media_time===-1)delay+=e.segment_duration/mts;else{off=e.media_time/ts;break}}
      return delay-off;
    }
    function done(){
      var vi=info.videoTracks[0],ai=info.audioTracks[0];if(!vi)return no(new Error('fmt'));
      var vt=mp4.getTrackById(vi.id),ve=vt.mdia.minf.stbl.stsd.entries[0],bx=ve.avcC||ve.hvcC||ve.vpcC||ve.av1C;
      var m=vi.matrix||[65536,0,0,0,65536],rot=((Math.round(Math.atan2(m[1],m[0])*180/Math.PI)%360)+360)%360;rot=Math.round(rot/90)*90%360;
      var cw=vi.track_width||ve.width,ch=vi.track_height||ve.height;
      if(rot===90||rot===270){/* track_width/height는 이미 돌린 크기일 수 있어 코드 크기로 계산 */cw=ve.width;ch=ve.height}
      var R={file:f,mp4:mp4,rot:rot,cw:ve.width,ch:ve.height,dw:(rot%180?ve.height:ve.width),dh:(rot%180?ve.width:ve.height),dur:info.duration/info.timescale};
      var vs=edit(vt,vi.timescale,info.timescale);
      R.v={codec:vi.codec,ts:vi.timescale,s:vt.samples.map(function(x){return {o:x.offset,z:x.size,p:x.cts/x.timescale+vs,d:x.duration/x.timescale,k:x.is_sync}})};
      R.fps=vi.nb_samples/(vi.duration/vi.timescale)||30;
      var need=[bx?readAB(f,bx.start+bx.hdr_size,bx.start+bx.size).then(function(ab){R.v.desc=new Uint8Array(ab)}):Promise.resolve()];
      if(ai){var at=mp4.getTrackById(ai.id),ae=at.mdia.minf.stbl.stsd.entries[0],as=edit(at,ai.timescale,info.timescale),es=ae.esds&&ae.esds.esd,dd=es&&es.descs&&es.descs[0];dd=dd&&dd.descs&&dd.descs[0];
        R.a={codec:ai.codec,sr:ae.samplerate||ai.audio.sample_rate,ch:ae.channel_count||ai.audio.channel_count,desc:dd&&dd.data?new Uint8Array(dd.data):null,s:at.samples.map(function(x){return {o:x.offset,z:x.size,p:x.cts/x.timescale+as,d:x.duration/x.timescale}})}}
      Promise.all(need).then(function(){
        var c={codec:R.v.codec,codedWidth:R.cw,codedHeight:R.ch};if(R.v.desc)c.description=R.v.desc;R.vcfg=c;
        return VideoDecoder.isConfigSupported(c)}).then(function(s){if(!s.supported)throw new Error('codec');ok(R)}).catch(no);
    }
  });
}
/* 연속된 샘플은 한 번에 읽기 */
function readSamples(f,list){
  var groups=[],g=null;list.forEach(function(s){if(g&&s.o===g.e&&g.e-g.s<(8<<20)){g.e+=s.z;g.l.push(s)}else{g={s:s.o,e:s.o+s.z,l:[s]};groups.push(g)}});
  var out=[];return groups.reduce(function(pr,g){return pr.then(function(){return readAB(f,g.s,g.e).then(function(ab){var u=new Uint8Array(ab),p=0;g.l.forEach(function(s){out.push(u.subarray(p,p+s.z));p+=s.z})})})},Promise.resolve()).then(function(){return out});
}
function waitQ(fn){return new Promise(function(r){(function w(){if(fn())r();else setTimeout(w,4)})()})}

/* ---------- 키프레임 하나 풀기 (장면 미리보기·AI용 장면) ---------- */
function keyAt(m,tt){var b=null;m.v.s.forEach(function(s){if(s.k&&s.p<=tt+.01&&(!b||s.p>b.p))b=s});if(!b)m.v.s.forEach(function(s){if(s.k&&!b)b=s});return b}
function keyFrame(m,s){return readSamples(m.file,[s]).then(function(d){return new Promise(function(ok){
  var got=null,dec=new VideoDecoder({output:function(fr){if(!got)got=fr;else fr.close()},error:function(){ok(null)}});
  try{dec.configure(m.vcfg);dec.decode(new EncodedVideoChunk({type:'key',timestamp:Math.round(Math.max(0,s.p)*1e6),data:d[0]}));dec.flush().then(function(){try{dec.close()}catch(e){}ok(got)},function(){ok(got)})}catch(e){ok(null)}
})})}
function frames(m,n,maxT,tag){
  maxT=maxT||m.dur;var ks=m.v.s.filter(function(s){return s.k&&s.p<=maxT}),pick=[],used={};
  for(var i=0;i<n;i++){var tt=maxT*(i+.5)/n,b=null;ks.forEach(function(s){if(!b||Math.abs(s.p-tt)<Math.abs(b.p-tt))b=s});if(b&&!used[b.o]){used[b.o]=1;pick.push(b)}}
  var out=[],cv=document.createElement('canvas'),sc=Math.min(1,384/Math.max(m.dw,m.dh));cv.width=Math.round(m.dw*sc);cv.height=Math.round(m.dh*sc);var x=cv.getContext('2d');
  return pick.reduce(function(pr,s){return pr.then(function(){return keyFrame(m,s).then(function(fr){if(!fr)return;drawRot(x,fr,m.rot,0,0,cv.width,cv.height);fr.close();var o2={t:+s.p.toFixed(1),img:cv.toDataURL('image/jpeg',.6)};if(tag)o2.src=tag;out.push(o2)})})},Promise.resolve()).then(function(){return out});
}
/* 회전 반영해서 그리기 (x,y,w,h = 보이는 모양 기준 칸) */
function drawRot(x,fr,rot,X,Y,w,h){
  var sw=fr.displayWidth||fr.videoWidth||fr.width,sh=fr.displayHeight||fr.videoHeight||fr.height;
  x.save();x.translate(X+w/2,Y+h/2);x.rotate(rot*Math.PI/180);
  if(rot%180)x.drawImage(fr,0,0,sw,sh,-h/2,-w/2,h,w);else x.drawImage(fr,0,0,sw,sh,-w/2,-h/2,w,h);
  x.restore();
}

/* ---------- 소리 → 16kHz 한 채널 → MP3 (작게) ---------- */
function audioMp3(m,prog,maxT){
  if(!m.a||!window.AudioDecoder||!/^mp4a/.test(m.a.codec))return Promise.resolve('');
  return W.loadJs('lame.min.js').then(function(){
    var enc=new lamejs.Mp3Encoder(1,16000,32),parts=[],buf=new Int16Array(1152),bn=0,acc=0,cnt=0,pos=0,ratio=m.a.sr/16000,err=null;
    function push(v){buf[bn++]=Math.max(-32768,Math.min(32767,v*32767));if(bn===1152){var b=enc.encodeBuffer(buf);if(b.length)parts.push(new Uint8Array(b));bn=0}}
    var dec=new AudioDecoder({output:function(ad){try{
      var n=ad.numberOfFrames,ch=ad.numberOfChannels,mono=new Float32Array(n),tmp=new Float32Array(n);
      for(var c=0;c<ch;c++){ad.copyTo(tmp,{planeIndex:c,format:'f32-planar'});for(var i=0;i<n;i++)mono[i]+=tmp[i]/ch}
      for(var j=0;j<n;j++){acc+=mono[j];cnt++;pos++;if(pos>=ratio){push(acc/cnt);acc=0;cnt=0;pos-=ratio}}
    }catch(e){err=e}ad.close()},error:function(e){err=e}});
    var cfg={codec:m.a.codec,sampleRate:m.a.sr,numberOfChannels:m.a.ch};if(m.a.desc)cfg.description=m.a.desc;
    dec.configure(cfg);
    var S=maxT?m.a.s.filter(function(q){return q.p<maxT}):m.a.s,B=400,i=0;
    return (function loop(){
      if(err)throw err;if(i>=S.length)return dec.flush();
      var part=S.slice(i,i+B);i+=B;prog&&prog(i/S.length);
      return readSamples(m.file,part).then(function(d){part.forEach(function(s,k){dec.decode(new EncodedAudioChunk({type:'key',timestamp:Math.max(0,s.p)*1e6,data:d[k]}))});return waitQ(function(){return dec.decodeQueueSize<50})}).then(loop);
    })().then(function(){dec.close();if(bn){var b=enc.encodeBuffer(buf.subarray(0,bn));if(b.length)parts.push(new Uint8Array(b))}var f=enc.flush();if(f.length)parts.push(new Uint8Array(f));
      return W.toB64(new Blob(parts,{type:'audio/mpeg'}))});
  }).catch(function(e){console.warn('audio',e);return ''});
}

/* ---------- 분석 요청 ---------- */
function analyze(){
  stopAll();W.loading(true,t('ld1'),t('ld1s'));
  var duo=KIND==='duo',L=duo?duoLen():MP.dur,am=duo?V[SND].mp:MP,A='',F=[];
  audioMp3(am,function(p){$('#ldS').textContent=t('ld1s')+' · '+Math.min(99,Math.round(p*100))+'%'},duo?L:0).then(function(a){A=a;
    if(!duo)return frames(MP,Math.max(8,Math.min(24,Math.ceil(MP.dur/20))));
    return frames(V.a.mp,6,L,'a').then(function(fa){return frames(V.b.mp,6,L,'b').then(function(fb){return fa.concat(fb)})});
  }).then(function(f){F=f;
    W.loading(true,t('ld2'),t('ld2s'));
    var args={v:1,mode:duo?'duo':'hl',dur:+L.toFixed(2),w:MP.dw,h:MP.dh,audio:A,frames:F,memo:($('#shMemo').value||'').slice(0,300),count:o.n,lang:LANG};
    if(duo){args.snd=SND;args.side=sideOf(V.a.mp,V.b.mp)?1:0}
    return W.DEMO?demo(args):W.api('shorts',args);
  }).then(function(j){W.loading(false);
    if(j.need_pay){W.openShop();return}
    if(j.error){W.toast(j.error);return}
    if(j.credits!=null)W.setCredit(j.credits);
    if(duo&&j.result.clips[0]){var c=j.result.clips[0];c.s=0;c.e=L}
    CUR={r:j.result,noAudio:!A,duo:duo,snd:SND,side:duo&&sideOf(V.a.mp,V.b.mp)};showRes();
  }).catch(function(e){W.loading(false);console.warn(e);W.toast(String((e&&e.message)||e))});
}

/* ---------- 결과 화면 ---------- */
var JOBS=[],RUN=null;
function layOf(){if(CUR&&CUR.duo)return 'duo';return o.lay==='auto'?(MP.dh>MP.dw*1.1?'full':'title'):o.lay}
function srcsOf(c){return CUR.duo?[{m:V.a.mp,s:0},{m:V.b.mp,s:0}]:[{m:MP,s:c.s}]}
function audOf(c){return CUR.duo?{m:V[CUR.snd].mp,s:0}:{m:MP,s:c.s}}
function showRes(){
  var r=CUR.r;vMake.classList.add('hide');stk.classList.add('hide');res.classList.remove('hide');stk2.classList.remove('hide');window.scrollTo(0,0);
  var h='<h2>'+(CUR.duo?t('resDuo'):t('resH',{n:r.clips.length}))+'</h2><p class="hint">'+t(CUR.duo?'resSD':'resS')+'</p>';
  if(r.summary)h+='<div class="shsum"><b>'+t('summary')+'</b>'+esc(r.summary)+'</div>';
  if(CUR.noAudio)h+='<p class="note">'+t('noAudio')+'</p>';
  r.clips.forEach(function(c,i){
    h+='<div class="shc" data-i="'+i+'"><div class="pv"><canvas width="270" height="480"></canvas></div><div class="in">'+
    '<span class="rk">'+(CUR.duo?'':'<em>#'+(i+1)+'</em>'+fmtT(c.s)+'–'+fmtT(c.e)+' · ')+Math.round(c.e-c.s)+(LANG==='ko'?'초':'s')+'</span>'+
    '<b class="tt">'+esc(c.title)+'</b>'+(c.why?'<p class="why">'+esc(c.why)+'</p>':'')+
    (CUR.duo?'':'<div class="pk"><button class="pe">'+t('peek')+'</button><button class="pi">'+t('pick')+'</button></div>')+
    '<div class="bar'+(CUR.duo?'':' hide')+'"><i></i></div><small class="st'+(CUR.duo?'':' hide')+'">'+t('queue')+'</small>'+
    '<div class="bt'+(CUR.duo?'':' hide')+'"><button class="sv" disabled>'+t('save')+'</button><button class="ig" disabled>'+t('toReels')+'</button>'+(YT_ON?'<button class="yt" disabled>'+t('ytUp')+'</button>':'<button class="sh" disabled>'+t('toShorts')+'</button>')+'</div>'+
    '</div><details><summary>'+t('edit')+'</summary><label>'+t('titleL')+'</label><input class="eT" maxlength="100" value="'+esc(c.title)+'">'+
    (CUR.duo?'<label>'+(CUR.side?t('leftL')+' · '+t('rightL'):t('topL')+' · '+t('botL'))+'</label><div class="lab2"><input class="eLa" maxlength="24" value="'+esc((c.labels||[])[0]||'')+'"><input class="eLb" maxlength="24" value="'+esc((c.labels||[])[1]||'')+'"></div>':'')+
    ((c.subs||[]).length?'<label>'+t('subsL')+'</label><div class="sbs">'+c.subs.map(function(q,k){return '<div><small>'+fmtT(q.s)+'</small><input class="eS" data-k="'+k+'" maxlength="60" value="'+esc(q.t)+'"></div>'}).join('')+'</div>':'')+
    '<label>'+t('descL')+'</label><textarea class="eD">'+esc(c.desc)+'</textarea><label>'+t('capL')+'</label><textarea class="eC">'+esc(c.cap||c.desc)+'</textarea><label>'+t('tagsL')+'</label><input class="eH" value="'+esc((c.hashtags||[]).map(function(x){return '#'+x}).join(' '))+'"><button class="btn ghost eR" style="margin-top:8px">'+t('remake')+'</button></details>'+
    '</div>';
  });
  h+='<p class="note" style="margin-bottom:'+(CUR.duo?60:150)+'px">'+t('keep')+'</p>';
  res.innerHTML=h;
  JOBS=r.clips.map(function(c,i){return {c:c,i:i,blob:null,sel:!!CUR.duo,go:CUR.duo?1:0,el:$('.shc[data-i="'+i+'"]',res)}});mkBar();
  W.ensureFontsFor(r.clips.map(function(c){return c.title+c.hook+(c.labels||[]).join('')+(c.subs||[]).map(function(s){return s.t}).join('')}).join('')).then(function(){JOBS.forEach(function(J){bindCard(J);poster(J)});next()});
}
function tagsOf(J){return ($('.eH',J.el).value.match(/#?[^\s#]+/g)||[]).map(function(x){return x.replace(/^#/,'')}).filter(Boolean)}
function meta(J){var el=J.el,tags=tagsOf(J);
  return {title:($('.eT',el).value||J.c.title).replace(/[<>]/g,'').slice(0,100),desc:($('.eD',el).value||'').replace(/[<>]/g,'')+(tags.length?'\n\n'+tags.map(function(x){return '#'+x}).join(' '):'')+(/(^|\s)shorts(\s|$)/i.test(tags.join(' '))?'':' #Shorts'),tags:tags.slice(0,15)}}
function igCap(J){var tags=tagsOf(J);return ($('.eC',J.el).value||'')+(tags.length?'\n\n'+tags.map(function(x){return '#'+x}).join(' '):'')}
function fileOf(J){return new File([J.blob],'wannastar_'+(J.i+1)+'.mp4',{type:'video/mp4'})}
function bindCard(J){
  var el=J.el;
  $('.sv',el).onclick=function(){if(J.blob)W.dl(J.blob,'wannastar_'+(J.i+1)+'.mp4')};
  $('.ig',el).onclick=function(){if(J.blob)W.shareFiles([fileOf(J)],igCap(J),'ig')};
  var sh=$('.sh',el);if(sh)sh.onclick=function(){if(J.blob){var M=meta(J);W.shareFiles([fileOf(J)],M.title+'\n\n'+M.desc,'yt')}};
  var yt=$('.yt',el);if(yt)yt.onclick=function(){if(J.blob)ytSheet(J)};
  $('.eT',el).oninput=function(){$('.tt',el).textContent=this.value};
  $$('.eS',el).forEach(function(inp){inp.oninput=function(){var q=J.c.subs[+inp.dataset.k],v=inp.value.replace(/[<>]/g,'').trim();if(!q||!v)return;q.t=v;if(q.k&&q.t.indexOf(q.k)<0)q.k=''}});
  var pe=$('.pe',el),pi=$('.pi',el);if(pe)pe.onclick=function(){peek(J)};if(pi)pi.onclick=function(){J.sel=!J.sel;pi.classList.toggle('on',J.sel);pi.textContent=t(J.sel?'picked':'pick');el.classList.toggle('sel',J.sel);mkBar()};
  $('.eR',el).onclick=function(){var v=$('.eT',el).value.trim();if(v){J.c.title=v;J.c.hook=v.replace(/#\S+/g,'').trim().slice(0,40);J.c.hl=''}
    if(CUR.duo){var na=[$('.eLa',el).value.trim(),$('.eLb',el).value.trim()];if(na.join('|')!==(J.c.labels||[]).join('|')){J.c.labels=na;J.c.marks=null}}
    J.blob=null;J.fail=false;J.sel=true;showMk(J);mkBar();setSt(J,t('queue'),0);$$('.bt button',el).forEach(function(b){b.disabled=true});var v2=$('.pv video',el);if(v2){v2.remove();$('.pv canvas',el).classList.remove('hide')}
    W.ensureFontsFor(J.c.title+(J.c.labels||[]).join('')+(J.c.subs||[]).map(function(q){return q.t}).join('')).then(function(){poster(J);if(!RUN)next()})};
}
function mkBar(){var mk=$('#shMk'),al=$('#shAll');if(!mk)return;var duo=CUR&&CUR.duo;mk.classList.toggle('hide',!!duo);al.classList.toggle('hide',!!duo);if(duo)return;
  var n=JOBS.filter(function(j){return j.sel&&!j.go}).length;mk.disabled=!n;mk.textContent=n?t('mkSel',{n:n}):t('mkNone');al.disabled=!JOBS.some(function(j){return !j.go})}
function showMk(J){J.go=1;['.bar','.st','.bt'].forEach(function(k){$(k,J.el).classList.remove('hide')});var pk=$('.pk',J.el);if(pk)pk.classList.add('hide');J.el.classList.remove('sel')}
function makeSel(all){JOBS.forEach(function(j){if(all)j.sel=true;if(j.sel&&!j.go){showMk(j);setSt(j,t('queue'),0)}});mkBar();next()}
function stopPeek(J){var v=$('video.pkv',J.el);if(v){v.pause();v.parentNode.removeChild(v)}var cv=$('.pv canvas',J.el);if(cv&&!$('.pv video',J.el))cv.classList.remove('hide');var pe=$('.pe',J.el);if(pe)pe.textContent=t('peek')}
function peek(J){var el=J.el,pv=$('.pv',el),v=$('video.pkv',pv),pe=$('.pe',el);
  if(v&&!v.paused){stopPeek(J);return}
  JOBS.forEach(function(j){if(j!==J)stopPeek(j)});
  if(!v){v=document.createElement('video');v.className='pkv';v.src=V.a.url;v.playsInline=true;v.preload='auto';pv.appendChild(v);v.ontimeupdate=function(){if(v.currentTime>=J.c.e-.05)stopPeek(J)}}
  $('.pv canvas',el).classList.add('hide');v.currentTime=J.c.s;var pp=v.play();if(pp&&pp.catch)pp.catch(function(){v.muted=true;v.play()});pe.textContent=t('peekStop')}
function setSt(J,txt,p){$('.st',J.el).textContent=txt;if(p!=null)$('.bar i',J.el).style.width=Math.round(p*100)+'%'}
function poster(J){ // 첫 장면 미리보기 (키프레임만)
  var cv=$('.pv canvas',J.el),x=cv.getContext('2d'),S=srcsOf(J.c);
  Promise.all(S.map(function(q){var k=keyAt(q.m,q.s+.5);return k?keyFrame(q.m,k):null})).then(function(frs){
    if(!frs[0])return;var big=document.createElement('canvas');big.width=1080;big.height=1920;
    compose(big.getContext('2d'),frs.map(function(fr,i){return {fr:fr,m:S[i].m}}),J.c.s+.5,J.c,1080,1920,layOf(),true);x.drawImage(big,0,0,cv.width,cv.height);
    frs.forEach(function(f){if(f)f.close()});
  }).catch(function(){});
}
function next(){
  if(RUN)return;var J=JOBS.filter(function(j){return j.sel&&j.go&&!j.blob&&!j.fail})[0];if(!J)return;
  RUN=J;stopPeek(J);setSt(J,t('making',{p:0}),0);
  render({srcs:srcsOf(J.c),aud:audOf(J.c),L:J.c.e-J.c.s,c:J.c,lay:layOf()},function(p){setSt(J,t('making',{p:Math.round(p*100)}),p)},$('.pv canvas',J.el)).then(function(b){
    J.blob=b;RUN=null;setSt(J,t('ready',{s:Math.round(J.c.e-J.c.s)}),1);
    $$('.bt button',J.el).forEach(function(x){x.disabled=false});
    var cv=$('.pv canvas',J.el),v=document.createElement('video');v.src=URL.createObjectURL(b);v.controls=true;v.playsInline=true;v.muted=true;v.loop=true;cv.classList.add('hide');cv.parentNode.appendChild(v);
    next();
  }).catch(function(e){console.warn('render',e);RUN=null;if(e&&e.message==='stop')return;J.fail=true;setSt(J,t('errRender'),0);next()});
}
var STOP=0;function stopAll(){STOP++;RUN=null;JOBS=[]}

/* ---------- 한 장면 그리기 ---------- */
var FW=W.FB,FDISP=W.FB,FDW='900 ',SERIF=W.SERIFK; // 쇼츠 제목은 본문 글꼴 가장 굵게(깔끔)
function subAt(c,ta){var s=c.subs||[];for(var i=0;i<s.length;i++)if(ta>=s[i].s&&ta<s[i].e)return s[i];return null}
function lines2(x,txt,maxW,max){var w=W.bwrap(x,txt,maxW);if(w.length<=max)return w;return W.wrap(x,txt,maxW).slice(0,max)}
function fitFont(x,txt,font,size,min,maxW,max){for(var s=size;s>=min;s-=4){x.font=font.replace('{s}',s);var l=lines2(x,txt,maxW,99);if(l.length<=max)return {s:s,l:l}}x.font=font.replace('{s}',min);return {s:min,l:lines2(x,txt,maxW,max)}}
function richLine(x,l,cx,y,hl,col,hc,stroke){ // 한 줄 가운데 정렬 + 강조어 색
  var w=x.measureText(l).width,X=cx-w/2,i=hl?l.indexOf(hl):-1;
  var parts=i>=0?[[l.slice(0,i),col],[hl,hc],[l.slice(i+hl.length),col]]:[[l,col]];
  x.textAlign='left';parts.forEach(function(p){if(!p[0])return;if(stroke){x.lineWidth=stroke;x.strokeStyle='rgba(0,0,0,.85)';x.lineJoin='round';x.strokeText(p[0],X,y)}x.fillStyle=p[1];x.fillText(p[0],X,y);X+=x.measureText(p[0]).width});
}
/* 칸 안에 영상 넣기: 모양이 많이 다르면(세로 영상을 가로 칸에) 잘리지 않게 통째로, 아니면 꽉 채움 */
function panel(x,fr,m,X,Y,w,h,fx,fy){ // 칸을 항상 꽉 채움: 주인공 위치(fx 가로, fy 세로) 기준으로 자름
  var dw=m.dw,dh=m.dh;x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();
  var s2=Math.max(w/dw,h/dh),cw2=dw*s2,ch2=dh*s2,f=fx==null?.5:fx,g=fy==null?(dh>dw?.4:.5):fy;
  drawRot(x,fr,m.rot,Math.min(X,Math.max(X+w-cw2,X+w/2-f*cw2)),Math.min(Y,Math.max(Y+h-ch2,Y+h/2-g*ch2)),cw2,ch2);
  x.restore();
}
function label(x,txt,X,Y,gold){if(!txt)return;x.font='800 34px "'+FW+'"';var w=x.measureText(txt).width+40;x.fillStyle=gold?'rgba(243,220,163,.96)':'rgba(10,9,16,.72)';W.rr(x,X,Y,w,58,14);x.fill();x.fillStyle=gold?'#2a2112':'#fff';x.textAlign='left';x.fillText(txt,X+20,Y+41)}
function compose(x,F,ta,c,Wd,Ht,lay,still){
  var fr=F[0].fr,m=F[0].m,tr=ta-c.s,kw=c.hl||'';
  x.fillStyle='#0d0c12';x.fillRect(0,0,Wd,Ht);
  if(lay==='duo'&&sideOf(F[0].m,F[1]&&F[1].m)){ // 좌우 분할: 세로 영상 둘을 나란히(잘림 없이 꽉)
    var g1=x.createLinearGradient(0,0,0,Ht);g1.addColorStop(0,'#17142a');g1.addColorStop(1,'#0b0a10');x.fillStyle=g1;x.fillRect(0,0,Wd,Ht);
    var PW=Math.floor((Wd-6)/2),qa=F[0].m.dw/F[0].m.dh,qb=F[1]&&F[1].m?F[1].m.dw/F[1].m.dh:qa,Y0=Math.round(Ht*.2),PH2=Math.round(Ht*.935)-Y0,X2=PW+6; // 화면을 꽉: 제목 아래부터 바닥 가까이까지, 주인공 중심으로 채움
    var tt2=(c.hook||c.title||'').replace(/#\S+/g,'').trim(),kk2=(c.kicker||'').toUpperCase(),ty3=Y0-60;
    if(tt2){var f3=fitFont(x,tt2,FDW+'{s}px "'+FDISP+'"',80,56,Wd*.88,2),l3=Math.round(f3.s*1.22);ty3=Y0-60-(f3.l.length-1)*l3;f3.l.forEach(function(l,i){richLine(x,l,Wd/2,ty3+i*l3,kw,'#ffffff','#FFE135',0)})}
    if(kk2){x.fillStyle='#c8a35a';x.font='700 30px "'+FW+'"';x.textAlign='center';try{x.letterSpacing='4px'}catch(e){}x.fillText(kk2,Wd/2,ty3-100);try{x.letterSpacing='0px'}catch(e){}}
    if(F[0].fr)panel(x,F[0].fr,F[0].m,0,Y0,PW,PH2,c.fx,c.fy);
    if(F[1]&&F[1].fr)panel(x,F[1].fr,F[1].m,X2,Y0,Wd-X2,PH2,c.fx2,c.fy2);
    var lb2=c.labels||[],mk3=(c.marks||[]).filter(function(q){return q.s<=ta+1e-3}).pop();if(mk3)lb2=[mk3.a||lb2[0],mk3.b||lb2[1]];label(x,lb2[0],22,Y0+22,false);label(x,lb2[1],X2+22,Y0+22,true);
    var gb=x.createLinearGradient(0,Y0+PH2*.62,0,Y0+PH2);gb.addColorStop(0,'rgba(0,0,0,0)');gb.addColorStop(1,'rgba(0,0,0,.5)');x.fillStyle=gb;x.fillRect(0,Y0+PH2*.62,Wd,PH2*.38+1);
    if(o.sub!=='off')drawSub(x,c,ta,Wd,Y0+PH2-Math.round(Ht*.1),still,1);
  }else if(lay==='duo'){ // 위아래 비교: 위 제목 띠 + 영상 두 칸 + 칸마다 이름표 + 가운데 자막
    var g0=x.createLinearGradient(0,0,0,Ht);g0.addColorStop(0,'#17142a');g0.addColorStop(1,'#0b0a10');x.fillStyle=g0;x.fillRect(0,0,Wd,Ht);
    var arA=F[0].m?F[0].m.dw/F[0].m.dh:16/9,arB=F[1]&&F[1].m?F[1].m.dw/F[1].m.dh:arA,PH=Math.round(Ht*.38),Y1=Math.round(Math.min(Ht*.935-2*PH-6,Math.max(Ht*.16,(Ht-2*PH-6)/2+Ht*.03))),Y2=Y1+PH+6; // 칸을 크게(가로 영상은 양옆만 살짝, 주인공 중심) 화면을 꽉
    x.fillStyle='#c8a35a';x.font='700 30px "'+FW+'"';x.textAlign='center';var kk=(c.kicker||'').toUpperCase(),tt=(c.hook||c.title||'').replace(/#\S+/g,'').trim(),ty=Y1-48;
    if(tt){var ft=fitFont(x,tt,FDW+'{s}px "'+FDISP+'"',80,56,Wd*.88,2),lh=Math.round(ft.s*1.22);ty=Y1-48-(ft.l.length-1)*lh;ft.l.forEach(function(l,i){richLine(x,l,Wd/2,ty+i*lh,kw,'#ffffff','#FFE135',0)})}
    if(kk){x.fillStyle='#c8a35a';x.font='700 30px "'+FW+'"';x.textAlign='center';try{x.letterSpacing='4px'}catch(e){}x.fillText(kk,Wd/2,ty-100);try{x.letterSpacing='0px'}catch(e){}}
    if(F[0].fr)panel(x,F[0].fr,F[0].m,0,Y1,Wd,PH,c.fx,c.fy);
    if(F[1]&&F[1].fr)panel(x,F[1].fr,F[1].m,0,Y2,Wd,PH,c.fx2,c.fy2);
    var lb=c.labels||[],mk2=(c.marks||[]).filter(function(q){return q.s<=ta+1e-3}).pop();if(mk2)lb=[mk2.a||lb[0],mk2.b||lb[1]];label(x,lb[0],28,Y1+28,false);label(x,lb[1],28,Y2+28,true);
    if(o.sub!=='off')drawSub(x,c,ta,Wd,Y2-3,still,.86);
  }else if(lay==='full'){ // 꽉 채우기: 주인공 가로 위치(fx) 기준으로 자름
    panel(x,fr,m,0,0,Wd,Ht,c.fx);
    var g=x.createLinearGradient(0,Ht*.55,0,Ht);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.45)');x.fillStyle=g;x.fillRect(0,0,Wd,Ht);
    var hk=(c.hook||c.title||'').replace(/#\S+/g,'').trim(),a=still?1:Math.max(0,Math.min(1,(3.2-tr)/.4));
    if(hk&&a>0){x.save();x.globalAlpha=a;var fh=fitFont(x,hk,FDW+'{s}px "'+FDISP+'"',80,56,Wd*.8,2),L=fh.l,lh2=Math.round(fh.s*1.25),y0=Ht*.17;
      L.forEach(function(l,i){var lw=x.measureText(l).width;x.fillStyle='rgba(255,255,255,.96)';W.rr(x,Wd/2-lw/2-28,y0+i*(lh2+12)-lh2*.8,lw+56,lh2+10,18);x.fill()});
      L.forEach(function(l,i){richLine(x,l,Wd/2,y0+i*(lh2+12),kw,'#15122b','#d9480f',0)});x.restore()}
    if(o.sub!=='off')drawSub(x,c,ta,Wd,Ht*.70,still,1);
  }else{ // 제목 + 영상: 위 제목 고정, 가운데 영상, 아래 자막
    var g2=x.createLinearGradient(0,0,0,Ht);g2.addColorStop(0,'#1b1830');g2.addColorStop(1,'#0b0a10');x.fillStyle=g2;x.fillRect(0,0,Wd,Ht);
    var vw=Wd,vh=Math.round(vw*m.dh/m.dw);if(vh>Ht*.5){vh=Math.round(Ht*.5);vw=Math.round(vh*m.dw/m.dh)}var vx=(Wd-vw)/2,vy=Math.round((Ht-vh)/2-Ht*.02);
    drawRot(x,fr,m.rot,vx,vy,vw,vh);
    var t2=(c.hook||c.title||'').replace(/#\S+/g,'').trim();
    if(t2){var f2=fitFont(x,t2,FDW+'{s}px "'+FDISP+'"',96,64,Wd*.88,2),l2=Math.round(f2.s*1.2),cy=vy/2+Ht*.03,ty2=cy-(f2.l.length-1)*l2/2+f2.s*.35;
      f2.l.forEach(function(l,i){richLine(x,l,Wd/2,ty2+i*l2,kw,'#ffffff','#FFE135',0)})}
    if(o.sub!=='off')drawSub(x,c,ta,Wd,vy+vh+Math.round(Ht*.085),still,1);
  }
  if(CFG.MARK!==false&&CFG.MARK_TEXT){x.font='500 26px "'+FW+'"';x.fillStyle='rgba(255,255,255,.5)';x.textAlign='center';x.fillText(CFG.MARK_TEXT,Wd/2,Ht-56);x.textAlign='left'}
}
function drawSub(x,c,ta,Wd,cy,still,k){
  var s=subAt(c,ta);if(!s&&still)s=(c.subs||[])[0];if(!s)return;
  var age=still?1:Math.min(1,(ta-s.s)/.12),sc=(.9+.1*age)*(k||1),sty=o.sub;
  x.save();x.translate(Wd/2,cy);x.scale(sc,sc);
  x.font=sty==='serif'?'700 70px "'+SERIF+'"':'900 76px "'+FW+'"';
  var L=lines2(x,s.t,Wd*.84/(k||1),2),lh=sty==='serif'?90:94,y0=-(L.length-1)*lh/2+lh*.32;
  if(sty==='box'){L.forEach(function(l,i){var lw=x.measureText(l).width;x.fillStyle='rgba(12,11,18,.8)';W.rr(x,-lw/2-26,y0+i*lh-lh*.74,lw+52,lh,16);x.fill()});L.forEach(function(l,i){richLine(x,l,0,y0+i*lh,s.k,'#fff','#FFE135',0)})}
  else if(sty==='serif'){x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=24;x.textAlign='left';L.forEach(function(l,i){x.lineWidth=6;x.strokeStyle='rgba(0,0,0,.35)';x.lineJoin='round';x.strokeText(l,-x.measureText(l).width/2,y0+i*lh)});L.forEach(function(l,i){richLine(x,l,0,y0+i*lh,s.k,'#fff','#F3DCA3',0)})}
  else L.forEach(function(l,i){richLine(x,l,0,y0+i*lh,s.k,'#fff','#FFE135',16)});
  x.restore();
}

/* ---------- 영상 흐름: 필요한 부분만 읽어 풀고, 시각별로 꺼내 쓰기 ---------- */
function Stream(m,s,e){
  var me=this,S=m.v.s,k=0;for(var i=0;i<S.length;i++)if(S[i].k&&S[i].p<=s+.001)k=i;
  me.m=m;me.s=s;me.e=e;me.j=k;me.q=[];me.done=false;me.fl=false;me.err=null;
  me.dec=new VideoDecoder({output:function(fr){me.q.push(fr)},error:function(x){me.err=x||new Error('dec')}});
  me.dec.configure(m.vcfg);
}
Stream.prototype.trim=function(t){var q=this.q;q.sort(function(a,b){return a.timestamp-b.timestamp});while(q.length>1&&q[1].timestamp/1e6<=t+1e-4)q.shift().close()};
Stream.prototype.need=function(t){var me=this,S=me.m.v.s;return new Promise(function(ok,no){(function go(){
  if(me.err)return no(me.err);me.trim(t);var L=me.q[me.q.length-1];
  if((L&&L.timestamp/1e6>t)||me.done)return ok();
  if(me.dec.decodeQueueSize>3)return setTimeout(go,2);
  if(me.j>=S.length||S[me.j].p>me.e+1.5){if(!me.fl){me.fl=true;me.dec.flush().then(function(){me.done=true;go()},function(e){me.done=true;go()})}else setTimeout(go,4);return}
  var part=[];while(me.j<S.length&&part.length<6&&!(S[me.j].p>me.e+1.5))part.push(S[me.j++]);
  readSamples(me.m.file,part).then(function(d){try{part.forEach(function(s,q){me.dec.decode(new EncodedVideoChunk({type:s.k?'key':'delta',timestamp:Math.round(s.p*1e6),duration:Math.round(s.d*1e6),data:d[q]}))})}catch(e){me.err=e}go()},no);
})()})};
Stream.prototype.at=function(t){this.trim(t);return this.q[0]||null};
Stream.prototype.close=function(){this.q.forEach(function(f){try{f.close()}catch(e){}});this.q=[];try{this.dec.close()}catch(e){}};

/* ---------- 한 편 만들기: 영상은 다시 그려 인코딩, 소리는 원본(AAC) 그대로 옮김 ---------- */
function pickEnc(){
  var C=[{codec:'avc1.640028',width:1080,height:1920,bitrate:6e6},{codec:'avc1.4d0028',width:1080,height:1920,bitrate:6e6},{codec:'avc1.42e01f',width:720,height:1280,bitrate:3.5e6},{codec:'avc1.4d401f',width:720,height:1280,bitrate:3.5e6}];
  return C.reduce(function(p,c){return p.then(function(f){if(f)return f;c.framerate=30;return VideoEncoder.isConfigSupported(c).then(function(r){return r.supported?c:null}).catch(function(){return null})})},Promise.resolve(null));
}
function render(job,prog,preview){
  var my=STOP,FPS=30;
  return pickEnc().then(function(ec){
    if(!ec)throw new Error('enc');
    var Wd=ec.width,Ht=ec.height,cv=document.createElement('canvas');cv.width=Wd;cv.height=Ht;var x=cv.getContext('2d'),px=preview&&preview.getContext('2d');
    var am=job.aud.m,hasA=!!(am.a&&/^mp4a/.test(am.a.codec)&&am.a.desc);
    var mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width:Wd,height:Ht,frameRate:FPS},audio:hasA?{codec:'aac',numberOfChannels:am.a.ch,sampleRate:am.a.sr}:undefined,fastStart:'in-memory',firstTimestampBehavior:'cross-track-offset'});
    var err=null,enc=new VideoEncoder({output:function(ch,mt){try{mux.addVideoChunk(ch,mt)}catch(e){err=e}},error:function(e){err=e}});
    enc.configure(ec);
    var SS=job.srcs.map(function(q){return new Stream(q.m,q.s,q.s+job.L)}),N=Math.max(1,Math.floor(job.L*FPS)),n=0,lastPrev=0,c=job.c;
    function close(){SS.forEach(function(s){s.close()})}
    function step(){
      if(err)return Promise.reject(err);if(my!==STOP)return Promise.reject(new Error('stop'));
      if(n>=N)return Promise.resolve();
      var tt=n/FPS;
      return Promise.all(SS.map(function(s){return s.need(s.s+tt)})).then(function(){
        var F=SS.map(function(s){return {fr:s.at(s.s+tt),m:s.m}});
        if(F[0].fr){compose(x,F,job.srcs[0].s+tt,c,Wd,Ht,job.lay,false);
          var vf=new VideoFrame(cv,{timestamp:Math.round(tt*1e6),duration:Math.round(1e6/FPS)});enc.encode(vf,{keyFrame:n%60===0});vf.close()}
        n++;if(px&&Date.now()-lastPrev>150){lastPrev=Date.now();px.drawImage(cv,0,0,preview.width,preview.height)}
        prog&&prog(Math.min(.98,n/N));
        return waitQ(function(){return err||enc.encodeQueueSize<6})}).then(step);
    }
    return step().then(function(){close();return enc.flush()},function(e){close();try{enc.close()}catch(x2){}throw e}).then(function(){
      if(err)throw err;try{enc.close()}catch(e){}
      if(!hasA)return;var s0=job.aud.s,as=am.a.s.filter(function(s){return s.p>=s0-.001&&s.p<s0+job.L});
      return readSamples(am.file,as).then(function(d){var meta={decoderConfig:{codec:am.a.codec,numberOfChannels:am.a.ch,sampleRate:am.a.sr,description:am.a.desc}};
        as.forEach(function(s,q){mux.addAudioChunkRaw(d[q],'key',Math.max(0,s.p-s0)*1e6,s.d*1e6,q===0?meta:undefined)})});
    }).then(function(){mux.finalize();prog&&prog(1);return new Blob([mux.target.buffer],{type:'video/mp4'})});
  });
}

/* ---------- 유튜브 올리기 (사용자 구글 계정, youtube.upload) ---------- */
var YTT=null;
function ytToken(){
  if(YTT&&YTT.exp>Date.now())return Promise.resolve(YTT.t);
  return new Promise(function(ok,no){
    var g=window.google&&google.accounts&&google.accounts.oauth2;if(!g)return no(new Error('gis'));
    var cl=g.initTokenClient({client_id:W.GCID,scope:'https://www.googleapis.com/auth/youtube.upload',
      callback:function(r){if(r&&r.access_token){YTT={t:r.access_token,exp:Date.now()+((r.expires_in||3600)-120)*1000};ok(YTT.t)}else no(new Error((r&&r.error)||'auth'))},
      error_callback:function(e){no(new Error((e&&e.type)||'auth'))}});
    cl.requestAccessToken({prompt:YTT?'':'consent'});
  });
}
function ytSheet(J){
  var g=document.createElement('div');g.className='ytsh';var M=meta(J);
  g.innerHTML='<div class="in"><h3>'+t('ytH')+'</h3><p>'+esc(M.title)+'</p>'+
  '<label class="f">'+t('ytPriv')+'</label><div class="seg" id="ytP"><button data-v="public" class="on">'+t('pub')+'</button><button data-v="unlisted">'+t('unl')+'</button><button data-v="private">'+t('prv')+'</button></div>'+
  '<label class="f">'+t('ytWhen')+'</label><div class="seg" id="ytW"><button data-v="now" class="on">'+t('now')+'</button><button data-v="later">'+t('later')+'</button></div>'+
  '<input type="datetime-local" class="hide" id="ytAt">'+(YTT?'':'<p>'+t('ytAcc')+'</p>')+
  '<div class="pg hide"><i></i></div><small class="msg"></small>'+
  '<div class="row" style="margin-top:10px"><button class="btn ghost cx">'+t('cancel')+'</button><button class="btn dark go2">'+t('ytGo')+'</button></div></div>';
  document.body.appendChild(g);
  var P='public',WH='now';
  $$('#ytP button',g).forEach(function(b){b.onclick=function(){$$('#ytP button',g).forEach(function(x){x.classList.remove('on')});b.classList.add('on');P=b.dataset.v}});
  $$('#ytW button',g).forEach(function(b){b.onclick=function(){$$('#ytW button',g).forEach(function(x){x.classList.remove('on')});b.classList.add('on');WH=b.dataset.v;$('#ytAt',g).classList.toggle('hide',WH!=='later');if(WH==='later'&&!$('#ytAt',g).value){var d=new Date(Date.now()+864e5);d.setMinutes(0,0,0);d.setHours(19);$('#ytAt',g).value=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,16)}}});
  $('.cx',g).onclick=function(){g.remove()};
  g.onclick=function(e){if(e.target===g)g.remove()};
  $('.go2',g).onclick=function(){
    var btn=this,msg=$('.msg',g);btn.disabled=true;msg.textContent=t('ytConn');
    var at=WH==='later'&&$('#ytAt',g).value?new Date($('#ytAt',g).value):null;
    ytToken().then(function(tok){$('.pg',g).classList.remove('hide');return ytUpload(tok,J.blob,M,at?'private':P,at,function(p){$('.pg i',g).style.width=Math.round(p*100)+'%';msg.textContent=t('ytUping',{p:Math.round(p*100)})})})
    .then(function(v){
      var locked=!at&&P!=='private'&&v.status&&v.status.privacyStatus==='private';
      var url='https://www.youtube.com/shorts/'+v.id;
      $('.in',g).innerHTML='<h3>'+t('ytDone')+'</h3><p>'+(locked?t('ytLocked'):at?t('ytSched',{d:at.toLocaleString()}):esc(M.title))+'</p><a class="go" href="'+(locked?'https://studio.youtube.com/video/'+v.id+'/edit':url)+'" target="_blank" rel="noopener">'+t('ytOpen')+'</a><button class="btn ghost" style="margin-top:8px;width:100%">'+t('cancel').replace(t('cancel'),LANG==='ko'?'닫기':'Close')+'</button>';
      $('.in .btn',g).onclick=function(){g.remove()};
      var yb=$('.yt',J.el);if(yb){yb.textContent=t('ytDone')+' ✓'}
      W.api&&!W.DEMO&&W.api('shortsLog',{id:v.id,priv:v.status&&v.status.privacyStatus||'',req:at?'sched':P}).catch(function(){});
    }).catch(function(e){console.warn('yt',e);btn.disabled=false;var m=String((e&&e.message)||e);msg.textContent=/youtubeSignupRequired|NoLinkedYouTubeAccount/i.test(m)?t('ytNoCh'):(/popup_closed|access_denied|popup_failed/i.test(m)?'':t('ytFail'))});
  };
}
function ytUpload(tok,blob,M,priv,at,prog){
  var body={snippet:{title:M.title,description:M.desc,tags:M.tags,categoryId:'22',defaultLanguage:LANG.split('-')[0]},status:{privacyStatus:priv,selfDeclaredMadeForKids:false,containsSyntheticMedia:false}};
  if(at)body.status.publishAt=at.toISOString();
  return fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',{method:'POST',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Length':String(blob.size),'X-Upload-Content-Type':'video/mp4'},body:JSON.stringify(body)})
  .then(function(r){if(!r.ok)return r.text().then(function(x){throw new Error(x.slice(0,300))});var loc=r.headers.get('Location');if(!loc)throw new Error('noloc');
    return new Promise(function(ok,no){var xh=new XMLHttpRequest();xh.open('PUT',loc);xh.setRequestHeader('Content-Type','video/mp4');
      xh.upload.onprogress=function(e){if(e.lengthComputable)prog(e.loaded/e.total)};
      xh.onload=function(){if(xh.status>=200&&xh.status<300){try{ok(JSON.parse(xh.responseText))}catch(e){no(e)}}else no(new Error(xh.responseText.slice(0,300)))};
      xh.onerror=function(){no(new Error('net'))};xh.send(blob)})});
}

/* ---------- 체험(서버 없이) ---------- */
function demo(a){
  if(a.mode==='duo'){var L=a.dur,subs=[],SL=['같은 아침, 다른 하루','나는 아이 등원 준비','남편은 벌써 출근길','점심은 각자 5분 컷','그래도 저녁은 같이 먹어요'];
    for(var k=0;k*L/SL.length<L-.3;k++)subs.push({s:+(k*L/SL.length).toFixed(2),e:+((k+1)*L/SL.length).toFixed(2),t:SL[k],k:k===0?'다른 하루':''});
    return new Promise(function(r){setTimeout(function(){r({credits:2,result:{summary:'부부가 같은 시간에 보내는 하루를 위아래로 나란히 보여 주는 영상이에요.',clips:[{s:0,e:L,kicker:'Same day · Two lives',title:'같은 하루, 다른 시간표 #shorts',hook:'같은 하루, 다른 시간표',hl:'다른 시간표',labels:['나 · 07:00','남편 · 07:00'],marks:[{s:0,a:'나 · 07:00',b:'남편 · 07:00'},{s:L*.4,a:'나 · 12:30',b:'남편 · 12:30'},{s:L*.8,a:'나 · 19:00',b:'남편 · 19:00'}],why:'두 사람의 같은 시간을 나란히 보여 줘 끝까지 보게 만들어요',desc:'우리 부부의 같은 하루, 다른 시간표.',cap:'같은 하루, 다른 시간표 ☀️\n여러분 집은 어때요?',hashtags:['부부일상','하루일과','브이로그'],subs:subs}]}})},900)});}
  var d=a.dur,n=a.count==='auto'?Math.min(5,Math.max(1,Math.floor(d/60))):+a.count,clips=[];
  var T=[['3초 만에 끝나는 아침 루틴','아침 루틴','이거 하나 바꾸고 아침이 달라졌어요'],['모르면 손해 보는 꿀팁','꿀팁','다들 이거 모르고 지나쳐요'],['진짜 솔직하게 말해 볼게요','솔직하게','광고 아니고 제 돈 주고 샀어요'],['여기서 다들 놀라요','놀라요','이 장면 보고 다들 다시 돌려 봐요'],['마지막이 제일 중요해요','제일 중요','끝까지 보면 이유를 알아요']];
  for(var i=0;i<n;i++){var s=Math.max(0,d*(i+.3)/(n+.3)),L=Math.min(d-s-.5,24),e=s+L,subs=[],q=T[i%T.length],SL=[q[2],'처음엔 저도 반신반의했는데요','해 보니까 확실히 다르더라고요','특히 이 부분이 핵심이에요','저장해 두고 꼭 해 보세요'];
    for(var k=0,tt=s;tt<e-.5;k++){var dd=Math.min(2.6,e-tt);subs.push({s:+tt.toFixed(2),e:+(tt+dd).toFixed(2),t:SL[k%SL.length],k:k===0?q[1]:(k===3?'핵심':'')});tt+=dd}
    clips.push({s:+s.toFixed(2),e:+e.toFixed(2),title:q[0]+' #shorts',hook:q[0],hl:q[1],why:'첫 3초에 결론을 먼저 말해 끝까지 보게 만드는 구간이에요',desc:q[2]+'\n\n영상 전체는 채널에서 볼 수 있어요.',hashtags:['쇼츠','꿀팁','일상'],fx:.5,subs:subs,score:90-i*7})}
  return new Promise(function(r){setTimeout(function(){r({credits:2,result:{summary:'아침 루틴과 생활 꿀팁을 이야기하는 영상이에요.',clips:clips}})},900)});
}
window.WS_SHORTS={still:function(srcs,c,lay,sub,ta){var old=o.sub;if(sub)o.sub=sub;var cv=document.createElement('canvas');cv.width=1080;cv.height=1920;var F=srcs.map(function(q){return {fr:q.el,m:{dw:q.w,dh:q.h,rot:0}}});if(lay!=='duo')MP=F[0].m;compose(cv.getContext('2d'),F,ta==null?c.s+.5:ta,c,1080,1920,lay,ta==null);o.sub=old;return cv.toDataURL('image/jpeg',.9)},slot:function(x){SLOT=x},state:function(){return {mp:MP&&{dur:MP.dur,dw:MP.dw,dh:MP.dh,rot:MP.rot,fps:MP.fps,a:!!MP.a},b:!!V.b,jobs:JOBS.map(function(j){return {i:j.i,done:!!j.blob,fail:!!j.fail,size:j.blob&&j.blob.size}})}},blob:function(i){return JOBS[i]&&JOBS[i].blob}};
})();
