/* WannaStar 웹앱 */
(function(){
'use strict';
var CFG = window.SNAP_CONFIG || {};
var $ = function(s){return document.querySelector(s)};
var $$ = function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
var MAX = 10;
var media = [];          // {file, kind:'image'|'video', url, el, thumb}
var result = null;       // AI 결과
var cardBlobs = [], reelBlob = null, reelExt = 'mp4', cardGen = 0, hqWait = false;
var opts = {use:'review', tone:'friendly', ad:'sponsored'};
var DEMO = /[?&]demo=1/.test(location.search) || !CFG.API;

/* ---------- 공통 ---------- */
var LANG=I18N.lang,FB=I18N.body,FD=I18N.display,FDW=I18N.displayWeight;
function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},m&&m.length>40?7000:2200)}
function uid(){var k='snap_uid',v=localStorage.getItem(k);if(!v){v='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);localStorage.setItem(k,v)}return v}
function loading(on,t,s){$('#loading').classList.toggle('hide',!on);if(t)$('#ldT').textContent=t;if(s)$('#ldS').textContent=s}
function api(fn,args){
  if(DEMO) return demoApi(fn,args);
  return fetch(CFG.API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({app:'snap',fn:fn,uid:uid(),tok:(typeof TOK!=='undefined'&&TOK)||'',args:args||{}})})
    .then(function(r){return r.json()}).then(function(j){if(j&&j.relogin&&typeof setLogin==='function'){setLogin(null)}if(j&&j.error)throw new Error(j.error);return j});
}
function setCredit(n){$('#credit').innerHTML='<span class="lbl">'+T('credit')+'</span> <b>'+(n==null?'-':n)+'</b>'}
function seg(id,key){$$(id+' button').forEach(function(b){b.onclick=function(){$$(id+' button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');opts[key]=b.dataset.v;saveDraft()}})}
function saveDraft(){try{localStorage.setItem('ws_draft',JSON.stringify({place:($('#place')||{}).value||'',memo:($('#memo')||{}).value||'',opts:opts}))}catch(e){}}
function copyText(t){
  if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(t).then(function(){toast(T('copied'))},fallback)}
  fallback();
  function fallback(){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');toast(T('copied'))}catch(e){toast(T('copyFail'))}a.remove()}
}
function dl(blob,name){if(NATIVE){nativeFiles([blob instanceof File?blob:new File([blob],name,{type:blob.type})],'save');return}var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500)}
/* 휴대폰 앱 안에서는 저장·공유를 앱 기능으로 */
var NATIVE=!!window.ReactNativeWebView,nid=0,nwait={};
window.__snapNative=function(r){var f=nwait[r.id];delete nwait[r.id];if(r.msg)toast(LANG==='ko'?r.msg:(/갤러리/.test(r.msg)?T('savedGallery'):/못|확인/.test(r.msg)?T('nativeFail'):T('saved')));if(f)f(r)};
function toB64(blob){return new Promise(function(res){var fr=new FileReader();fr.onload=function(){res(String(fr.result).split(',')[1])};fr.readAsDataURL(blob)})}
function nativeFiles(files,action){
  return Promise.all(files.map(function(f){return toB64(f).then(function(b){return{name:f.name,base64:b}})})).then(function(arr){
    var id=++nid;return new Promise(function(res){nwait[id]=res;window.ReactNativeWebView.postMessage(JSON.stringify({type:'files',action:action,id:id,files:arr}))});
  });
}
var IS_MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
/* PC: 공유 창 대신 파일 저장 + 캡션 복사 + 올릴 곳 새 탭 */
var DEST={ig:'https://www.instagram.com/',yt:'https://studio.youtube.com/'};
function shareFiles(files,text,dest){
  if(NATIVE){if(text)copyText(text);return nativeFiles(files,'share')}
  if(!IS_MOBILE&&dest){
    if(text){try{navigator.clipboard&&navigator.clipboard.writeText(text).catch(function(){})}catch(e){}}
    window.open(DEST[dest],'_blank','noopener');
    files.forEach(function(f,i){setTimeout(function(){dl(f,f.name)},i*350)});
    toast(T(dest==='yt'?'pcShareYt':'pcShareIg'));
    return Promise.resolve();
  }
  /* 글을 같이 넘기면 휴대폰이 '글 받는 앱'(복사·메모 등)만 보여 주는 경우가 있어 파일만 넘기고, 캡션은 미리 복사 */
  files=files.map(function(f){var t=(f.type||'').split(';')[0];return t===f.type?f:new File([f],f.name,{type:t})});
  if(navigator.canShare&&navigator.canShare({files:files})){
    if(text){try{navigator.clipboard&&navigator.clipboard.writeText(text).catch(function(){})}catch(e){}toast(T('capCopied'))}
    return navigator.share({files:files}).catch(function(e){if(e&&e.name!=='AbortError')toast(T('shareFail'))});
  }
  files.forEach(function(f){dl(f,f.name)});toast(T('shareNo'));
  return Promise.resolve();
}

/* ---------- 사진·영상 넣기 ---------- */
$('#drop').onclick=function(){$('#file').click()};
$('#file').onchange=function(e){addFiles(e.target.files);e.target.value=''};
function addFiles(list){
  var arr=Array.prototype.slice.call(list||[]);
  arr.forEach(function(f){
    if(media.length>=MAX){return}
    var kind=/^video\//.test(f.type)?'video':(/^image\//.test(f.type)?'image':null);
    if(!kind)return;
    var m={file:f,kind:kind,url:URL.createObjectURL(f)};
    media.push(m);
    m.ready=loadEl(m);
  });
  if(arr.length && media.length>=MAX) toast(T('maxN',{n:MAX}));
  drawThumbs();
}
function loadEl(m){
  return new Promise(function(res){
    if(m.kind==='image'){var i=new Image();i.onload=function(){m.el=i;res(m)};i.onerror=function(){res(m)};i.src=m.url}
    else{var v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=m.url;
      v.onloadeddata=function(){m.el=v;m.dur=v.duration||3;try{v.currentTime=Math.min(1,(v.duration||2)/2)}catch(e){}};
      v.onseeked=function(){if(!m.frame){m.frame=snap(v,768);res(m)}};
      v.onerror=function(){res(m)};
      setTimeout(function(){res(m)},6000);}
  });
}
function drawThumbs(){
  var box=$('#thumbs');box.innerHTML='';
  media.forEach(function(m,i){
    var d=document.createElement('div');d.className='th';
    d.innerHTML=(m.kind==='image'?'<img src="'+m.url+'">':'<video src="'+m.url+'#t=0.5" muted playsinline></video><span class="v">'+T('video')+'</span>')+'<span class="n">'+(i+1)+'</span><button class="x" aria-label="'+T('remove')+'">✕</button>';
    d.querySelector('.x').onclick=function(){media.splice(i,1);drawThumbs()};
    box.appendChild(d);
  });
  var g=$('#go');g.disabled=false;g.classList.toggle('pick',!media.length);g.textContent=media.length?T('goReady'):T('goEmpty');
}
function snap(src,max){
  var w=src.naturalWidth||src.videoWidth,h=src.naturalHeight||src.videoHeight;if(!w||!h)return null;
  var s=Math.min(1,max/Math.max(w,h));var c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);
  c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c.toDataURL('image/jpeg',0.72);
}
seg('#segUse','use');seg('#segTone','tone');seg('#segAd','ad');
$('#styleOn').onchange=function(){$('#styleTxt').classList.toggle('hide',!this.checked)};
(function(){var s=localStorage.getItem('snap_style');if(s){$('#styleOn').checked=true;$('#styleTxt').value=s;$('#styleTxt').classList.remove('hide')}})();

/* ---------- 만들기 ---------- */
$('#go').onclick=function(){
  if(!media.length){$('#file').click();return}
  var place=$('#place').value.trim();
  if(!place){toast(T('needPlace'));$('#place').focus();return}
  var style=$('#styleOn').checked?$('#styleTxt').value.trim().slice(0,3000):'';
  if(style)localStorage.setItem('snap_style',style);else localStorage.removeItem('snap_style');
  loading(true,T('ld1T'),T('ld1S'));
  Promise.all(media.map(function(m){return m.ready})).then(function(){
    media.forEach(function(m){m.up=m.kind==='image'?(m.el?snap(m.el,768):null):m.frame});
    var bad=media.filter(function(m){return !m.up}).length;
    if(bad){media=media.filter(function(m){return m.up});drawThumbs();toast(T('bad',{n:bad}))}
    if(!media.length)throw new Error('no media');
    var imgs=media.map(function(m){return m.up});
    var lt=setTimeout(function(){if(!$('#loading').classList.contains('hide'))loading(true,T('ld2T'),T('ld2S'))},6000);
    return api('generate',{images:imgs,kinds:media.map(function(m){return m.kind}),use:opts.use,tone:opts.tone,ad:opts.ad,place:place,lang:LANG,memo:$('#memo').value.trim().slice(0,500),style:style,v:2,shop:(window.WSWEEK&&WSWEEK.shop)?WSWEEK.shop():null});
  }).then(function(j){
    loading(false);
    if(j.credits!=null)setCredit(j.credits);
    if(j.need_pay){openShop();toast(T('noFree'));return}
    result=j.result;curWork=j.work||'';if(curWork)localStorage.setItem('ws_cur',curWork);localStorage.removeItem('ws_draft');showResult();showSaved(!!curWork);if(curWork){uploadHQ(curWork);wcSaveWork(curWork,{result:result,opts:{use:opts.use,tone:opts.tone,ad:opts.ad,place:$('#place').value,memo:$('#memo').value},kinds:media.map(function(m){return m.kind}),n:media.length},media.slice())}
  }).catch(function(e){loading(false);toast(T('fail'));console.error(e)});
};

function showResult(){
  $('#vMake').classList.add('hide');$('#vResult').classList.remove('hide');
  $('#stickyMake').classList.add('hide');$('#stickyRes').classList.remove('hide');
  window.scrollTo(0,0);tab('blog');
  if(result.art&&result.art.look&&!result._lk){result._lk=1;lookId=result.art.look}
  window.__r=result;renderArt();applyLookAll();renderLooks();renderBlog();renderCaptions();
  ensureFonts().then(function(){renderCards();renderReel();renderYt()});
}
$$('#tabs button').forEach(function(b){b.onclick=function(){tab(b.dataset.t)}});
var TABS=['blog','cards','reel','yt','caption'],curTab='blog';
function tab(t){curTab=t;if(result)localStorage.setItem('ws_tab',t);var on=null;$$('#tabs button').forEach(function(b){var o=b.dataset.t===t;b.classList.toggle('on',o);if(o)on=b});$$('[data-p]').forEach(function(p){p.classList.toggle('hide',p.dataset.p!==t)});
  var ind=$('#tabInd');if(ind&&on){ind.style.width=on.offsetWidth+'px';ind.style.transform='translateX('+on.offsetLeft+'px)'}}
(function(){var sx=0,sy=0,box=$('#vResult');if(!box)return;box.addEventListener('touchstart',function(e){var t=e.touches[0];sx=t.clientX;sy=t.clientY},{passive:true});
  box.addEventListener('touchend',function(e){var t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*.6)return;if(e.target.closest('#cardsBox,.styles,textarea,video'))return;var k=TABS.indexOf(curTab)+(dx<0?1:-1);if(k>=0&&k<TABS.length)tab(TABS[k])},{passive:true});
  window.addEventListener('resize',function(){tab(curTab)})})();
$('#newOne').onclick=function(){
  localStorage.removeItem('ws_cur');localStorage.removeItem('ws_tab');localStorage.removeItem('ws_draft');
  hqWait=false;media=[];result=null;curWork='';showSaved(false);cardBlobs=[];reelBlob=null;if(reelJob)reelJob.stop=true;if(ytJob)ytJob.stop=true;drawThumbs();$('#place').value='';$('#memo').value='';
  $('#vResult').classList.add('hide');$('#vMake').classList.remove('hide');$('#stickyRes').classList.add('hide');$('#stickyMake').classList.remove('hide');window.scrollTo(0,0);
};

/* ---------- 블로그 ---------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function renderBlog(){
  var r=result,h='<h3>'+esc(r.title)+'</h3>';
  (r.blog||[]).forEach(function(b){
    if(b.type==='photo'){var m=media[(b.n||1)-1];if(m)h+= m.kind==='image'?'<img src="'+(m.lookUrl||m.url)+'">':'<video src="'+m.url+'" controls playsinline style="width:100%;border-radius:12px;margin:4px 0 14px"></video>'}
    else if(b.type==='sub')h+='<div class="sub">'+esc(b.text)+'</div>';
    else h+='<p>'+esc(b.text)+'</p>';
  });
  $('#blogBody').innerHTML=h;
  $('#blogTags').innerHTML=(r.tags||[]).map(function(t){return '<span>#'+esc(String(t).replace(/^#/,''))+'</span>'}).join('');
}
function blogText(){
  var r=result,out=[r.title,''];
  (r.blog||[]).forEach(function(b){if(b.type==='photo')out.push('['+T('photoTag')+' '+b.n+']','');else if(b.type==='sub')out.push('■ '+b.text,'');else out.push(b.text,'')});
  out.push((r.tags||[]).map(function(t){return '#'+String(t).replace(/^#/,'')}).join(' '));
  return out.join('\n');
}
$('#copyBlog').onclick=function(){copyText(blogText())};
$('#savePhotos').onclick=function(){var fs=media.map(function(m,i){return new File([m.file],(i+1)+'_'+m.file.name,{type:m.file.type})});shareFiles(fs,'')};
$('#openNaver').onclick=function(){copyText(blogText());setTimeout(function(){location.href='https://m.blog.naver.com/PostWriteForm.naver'},400)};

/* ---------- 캡션 ---------- */
function renderCaptions(){
  var r=result;var ig=(r.ig_caption||'')+'\n\n'+(r.hashtags||[]).map(function(t){return '#'+String(t).replace(/^#/,'')}).join(' ');
  $('#capIg').textContent=ig.trim();$('#capTh').textContent=r.threads||'';
}
$('#copyIg').onclick=function(){copyText($('#capIg').textContent)};
$('#copyTh').onclick=function(){copyText($('#capTh').textContent)};

/* ---------- 그리기 도구 ---------- */
function ensureFonts(){
  if(!document.fonts||!document.fonts.load)return Promise.resolve();
  // 구글 글꼴은 글자 묶음별로 받아지므로, 실제로 그릴 글자를 모두 넘겨서 미리 받아 둠
  var txt='가나다Aa0123456789/●→'+T('swipe')+(CFG.MARK_TEXT||'')+(($('#place')||{}).value||'');
  if(result){var r=result,rl=r.reel||{},yy=r.yt||{};txt+=(yy.thumb||'')+(yy.thumb_sub||'')+(yy.lines||[]).join('')+r.title+(r.cards||[]).map(function(c){return c.tag+c.title+c.body}).join('')+rl.hook+rl.outro+(rl.lines||[]).join('')+(r.cta||'')}
  return Promise.all(['italic 40px "Instrument Serif"','700 40px "'+SERIFK+'"','500 40px "'+SERIFK+'"','800 40px "'+FB+'"','900 40px "'+FB+'"','700 40px "'+FB+'"','500 40px "'+FB+'"','400 40px "'+FB+'"',FDW+'40px "'+FD+'"'].map(function(f){return document.fonts.load(f,txt)})).then(function(){return document.fonts.ready}).catch(function(){});
}
function cover(ctx,src,x,y,w,h,zoom,px,py){
  var sw=src.naturalWidth||src.videoWidth||src.width,sh=src.naturalHeight||src.videoHeight||src.height;if(!sw||!sh)return;
  var s=Math.max(w/sw,h/sh)*(zoom||1);var dw=sw*s,dh=sh*s;
  var dx=x+(w-dw)*(px==null?.5:px),dy=y+(h-dh)*(py==null?.5:py);
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(src,dx,dy,dw,dh);ctx.restore();
}
/* 스마트 자르기: AI가 알려 준 주인공 영역(얼굴·머리·음식)을 기준으로 잘라서 꽉 채움. 주인공이 칸보다 크면 위(머리)를 살림 */
function smart(ctx,src,x,y,w,h,zoom,fi){
  var sw=src.naturalWidth||src.videoWidth||src.width,sh=src.naturalHeight||src.videoHeight||src.height;if(!sw||!sh)return;
  var f=(result&&result.focus&&result.focus[fi])||{x:.2,y:.12,w:.6,h:.56};
  var s=Math.max(w/sw,h/sh)*(zoom||1),dw=sw*s,dh=sh*s;
  var bw=f.w*dw,bh=f.h*dh,bx=f.x*dw,by=f.y*dh;
  var dx=bw<=w?x+w/2-(bx+bw/2):x+w/2-(bx+bw/2);
  var dy=bh<=h*0.92?y+h*0.46-(by+bh/2):y+h*0.04-by;
  dx=Math.min(x,Math.max(x+w-dw,dx));dy=Math.min(y,Math.max(y+h-dh,dy));
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(src,dx,dy,dw,dh);ctx.restore();
}
function wrap(ctx,text,maxW){
  var words=String(text||'').split(/(\s+)/),lines=[],cur='';
  words.forEach(function(w){
    var t=cur+w;if(ctx.measureText(t).width<=maxW||!cur){cur=t}else{lines.push(cur.trim());cur=w.trim()}
    while(ctx.measureText(cur).width>maxW&&cur.length>1){var k=cur.length;while(k>1&&ctx.measureText(cur.slice(0,k)).width>maxW)k--;lines.push(cur.slice(0,k));cur=cur.slice(k)}
  });
  if(cur.trim())lines.push(cur.trim());return lines;
}
/* 줄 길이를 고르게(마지막 줄에 한 단어만 남지 않게) */
function bwrap(ctx,text,maxW){var l=wrap(ctx,text,maxW),n=l.length;if(n<2)return l;var w=maxW,mw=Math.max.apply(null,String(text).split(/\s+/).map(function(t){return ctx.measureText(t).width}));while(w-12>=mw&&w>maxW*.45){var t=wrap(ctx,text,w-12);if(t.length!==n)break;w-=12;l=t}return l}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function srcOf(i){var m=media[i%media.length];return m?m.el:null}

/* ---------- 사진 색감(필터): 브라우저 안에서 처리(무료) ----------
   이름은 다른 앱과 겹치지 않게 우리 것으로(햇살·구름·먹음직·산뜻·빈티지) */
var LOOKS=[
  {id:'none',k:'lkNone'},
  {id:'butter',k:'lkButter',temp:28,tint:3,exp:9,con:-4,fade:10,sat:1.06,vib:.1,glow:.24,hi:[255,232,190],hiA:.2,grain:3},
  {id:'milk',k:'lkMilk',temp:4,tint:7,exp:17,con:-14,fade:20,sat:.9,glow:.36,hi:[255,244,240],hiA:.16,grain:2},
  {id:'tasty',k:'lkTasty',temp:10,tint:-1,exp:4,con:10,fade:2,sat:1.12,vib:.18,glow:.08,vig:.16},
  {id:'fresh',k:'lkFresh',temp:-24,tint:-5,exp:11,con:8,fade:4,sat:1.16,vib:.25,glow:.14,hi:[236,248,255],hiA:.12},
  {id:'film',k:'lkFilm',temp:8,tint:-6,exp:2,con:6,fade:26,sat:.86,glow:.08,sh:[24,70,66],shA:.26,hi:[255,222,176],hiA:.14,grain:12,vig:.2}
];
var lookId=localStorage.getItem('ws_look')||'butter';
function lookOf(id){for(var i=0;i<LOOKS.length;i++)if(LOOKS[i].id===id)return LOOKS[i];return LOOKS[0]}
function applyLook(img,L,maxS){
  var sw=img.naturalWidth||img.videoWidth||img.width,sh=img.naturalHeight||img.videoHeight||img.height,s=Math.min(1,(maxS||1800)/Math.max(sw,sh)),w=Math.round(sw*s),h=Math.round(sh*s);
  var c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d');x.drawImage(img,0,0,w,h);
  if(!L||L.id==='none')return c;
  var d=x.getImageData(0,0,w,h),p=d.data,lr=[],lg=[],lb=[],ex=1+(L.exp||0)/100,cn=1+(L.con||0)/100,fd=(L.fade||0),tp=(L.temp||0),tn=(L.tint||0);
  for(var v=0;v<256;v++){
    var f=function(val,gain){var t=Math.min(255,val*ex*gain);t=(t-128)*cn+128;t=fd+t*(255-fd)/255;return Math.max(0,Math.min(255,t))};
    lr[v]=f(v,1+tp/200+tn/400);lg[v]=f(v,1-tn/200);lb[v]=f(v,1-tp/170+tn/400);
  }
  var sat=L.sat==null?1:L.sat,vib=L.vib||0,hi=L.hi,hiA=L.hiA||0,shc=L.sh,shA=L.shA||0,gr=L.grain||0;
  for(var i=0;i<p.length;i+=4){
    var r=lr[p[i]],g=lg[p[i+1]],b=lb[p[i+2]],l=.299*r+.587*g+.114*b,mx=Math.max(r,g,b),mn=Math.min(r,g,b),sv=sat*(1+vib*(1-(mx-mn)/255));
    r=l+(r-l)*sv;g=l+(g-l)*sv;b=l+(b-l)*sv;
    if(hi){var a=hiA*Math.max(0,(l-128)/127);r+=(hi[0]-r)*a;g+=(hi[1]-g)*a;b+=(hi[2]-b)*a}
    if(shc){var a2=shA*Math.max(0,(128-l)/128);r+=(shc[0]-r)*a2;g+=(shc[1]-g)*a2;b+=(shc[2]-b)*a2}
    if(gr){var n=(Math.random()-.5)*gr*2;r+=n;g+=n;b+=n}
    p[i]=r;p[i+1]=g;p[i+2]=b;
  }
  x.putImageData(d,0,0);
  if(L.glow){ /* 빛 번짐: 작게 줄였다 키워 흐린 사진을 '스크린'으로 겹침(모든 브라우저에서 동작) */
    var sm=document.createElement('canvas');sm.width=Math.max(1,Math.round(w/14));sm.height=Math.max(1,Math.round(h/14));var sx=sm.getContext('2d');sx.imageSmoothingQuality='high';sx.drawImage(c,0,0,sm.width,sm.height);
    x.save();x.globalCompositeOperation='screen';x.globalAlpha=L.glow;x.imageSmoothingQuality='high';x.drawImage(sm,0,0,w,h);x.restore();
  }
  if(L.vig){var g2=x.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.max(w,h)*.75);g2.addColorStop(0,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,'+L.vig+')');x.fillStyle=g2;x.fillRect(0,0,w,h)}
  return c;
}
/* 모든 사진에 색감 적용(원본은 보관) → 카드·릴스·유튜브·블로그 사진이 같은 색감 */
function applyLookAll(){
  var L=lookOf(lookId);
  media.forEach(function(m){if(m.kind!=='image')return;if(!m.raw)m.raw=m.el;if(!m.raw)return;var c=applyLook(m.raw,L);m.el=c;m.lookUrl=L.id==='none'?'':c.toDataURL('image/jpeg',.9)});
}
/* AI가 사진을 보고 정한 이야기·분위기를 보여 줌 */
function renderArt(){
  var box=$('#artNote');if(!box)return;var a=result&&result.art;if(!a||!a.story){box.classList.add('hide');return}
  box.classList.remove('hide');var L=lookOf(a.look||lookId),M=T('md_'+(a.mood||'cozy'));
  box.innerHTML='';var h=document.createElement('b');h.textContent=T('artH');var st=document.createElement('p');st.className='story';st.textContent='“'+a.story+'”';
  var tags=document.createElement('div');tags.className='atags';[M,T(L.k)].forEach(function(t){var e=document.createElement('span');e.textContent=t;tags.appendChild(e)});
  (a.palette||[]).forEach(function(c){var e=document.createElement('i');e.style.background=c;tags.appendChild(e)});
  box.appendChild(h);box.appendChild(st);box.appendChild(tags);
  if(a.why){var w=document.createElement('p');w.className='why';w.textContent=a.why;box.appendChild(w)}
}
function renderLooks(){
  var box=$('#looks');if(!box)return;box.innerHTML='';var first=media.filter(function(m){return m.kind==='image'})[0];
  LOOKS.forEach(function(L){
    var b=document.createElement('button');b.className='lk'+(L.id===lookId?' on':'');
    if(first&&(first.raw||first.el)){var t=applyLook(first.raw||first.el,L,160);t.className='lkimg';b.appendChild(t)}
    var s=document.createElement('span');s.textContent=T(L.k);b.appendChild(s);
    b.onclick=function(){if(lookId===L.id)return;lookId=L.id;localStorage.setItem('ws_look',lookId);$$('#looks .lk').forEach(function(z){z.classList.toggle('on',z===b)});applyLookAll();renderBlog();renderCards();renderReel();renderYt()};
    box.appendChild(b);
  });
}

/* ---------- 인스타 카드 1080x1350 ---------- */
/* 2026-12 조사 반영: 표지는 숫자·후킹 한 줄, 아주 큰 굵은 글씨, 핵심 단어 하나만 형광 강조, 한 장에 하나, 마지막 장은 저장 한 가지만 부탁 */
var CARD_STYLES=['auto','edit','mini','full','film','pop','color'];
var cardStyle=localStorage.getItem('ws_card3')||'auto',thumbStyle=localStorage.getItem('ws_thumb')||'impact',SERIF='"Instrument Serif"';
if(CARD_STYLES.indexOf(cardStyle)<0)cardStyle='auto';
function starPath(x,cx,cy,r){x.beginPath();x.moveTo(cx,cy-r);x.quadraticCurveTo(cx+r*.14,cy-r*.14,cx+r,cy);x.quadraticCurveTo(cx+r*.14,cy+r*.14,cx,cy+r);x.quadraticCurveTo(cx-r*.14,cy+r*.14,cx-r,cy);x.quadraticCurveTo(cx-r*.14,cy-r*.14,cx,cy-r);x.closePath()}
function markText(x,W,dark,y){if(CFG.MARK===false||!CFG.MARK_TEXT)return;x.font='500 22px "'+FB+'"';x.fillStyle=dark?'rgba(255,255,255,.6)':'rgba(18,17,23,.45)';x.textAlign='right';x.fillText(CFG.MARK_TEXT,W-72,y);x.textAlign='left'}
/* 선명한 포인트 색: 사진의 주된 색조에 가장 가까운 형광 색을 고름(사진과 어울리면서 또렷하게) */
var VIVID=[{h:52,c:'#FFE135',ink:'#111'},{h:28,c:'#FF7A1A',ink:'#111'},{h:350,c:'#FF3D7F',ink:'#fff'},{h:150,c:'#2EF0A0',ink:'#111'},{h:200,c:'#38D6FF',ink:'#111'},{h:262,c:'#9B6BFF',ink:'#fff'}];
function accentOf(src){
  try{
    var c=document.createElement('canvas');c.width=c.height=40;var g=c.getContext('2d');g.drawImage(src,0,0,40,40);
    var d=g.getImageData(0,0,40,40).data,sx=0,sy=0,wt=0;
    for(var i=0;i<d.length;i+=4){var r=d[i]/255,gg=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),s=mx-mn;if(s<.18||mx<.25)continue;
      var h=mx===r?((gg-b)/s)%6:mx===gg?(b-r)/s+2:(r-gg)/s+4;h=h*60;if(h<0)h+=360;var a=h*Math.PI/180;sx+=Math.cos(a)*s;sy+=Math.sin(a)*s;wt+=s}
    if(wt<1)return VIVID[0];
    var hue=Math.atan2(sy,sx)*180/Math.PI;if(hue<0)hue+=360;
    /* 음식·노을처럼 따뜻한 사진(주황 근처)은 노랑이 가장 또렷하고 잘 읽힘 */
    if(hue<45||hue>330)return VIVID[0];
    var best=VIVID[0],bd=999;VIVID.forEach(function(v){var dd=Math.abs(v.h-hue);dd=Math.min(dd,360-dd);if(dd<bd){bd=dd;best=v}});return best;
  }catch(e){return VIVID[0]}
}
/* 강조할 단어: AI가 준 hl, 없으면 숫자 들어간 단어, 없으면 제목 마지막 단어 */
function hlWords(cd){
  var t=String(cd.title||'').trim();if(!t)return [];
  if(cd.hl)return String(cd.hl).split(/\s+/).filter(Boolean);
  var ws=t.split(/\s+/),n=ws.filter(function(w){return /\d/.test(w)});
  return n.length?n.slice(0,2):[ws[ws.length-1]];
}
/* 한 줄을 단어별로 그리되, 강조 단어는 형광펜 칠 + 글자색 바꿈 */
function richLine(x,line,X,Y,size,hl,base,ac,align,W){
  var parts=line.split(/(\s+)/),w=x.measureText(line).width,sx=align==='center'?X-w/2:X;
  x.textAlign='left';
  var on=parts.map(function(p){return !!(p.trim()&&hl.some(function(h){return h&&(p.indexOf(h)>=0||h.indexOf(p.replace(/[.,!?~]/g,''))>=0&&p.length>1)}))});
  on=on.map(function(v,k){return v||(!parts[k].trim()&&on[k-1]&&on[k+1])});
  /* 이어진 강조 단어는 형광펜 하나로 */
  var px=sx,st=-1;parts.forEach(function(p,k){var pw=x.measureText(p).width;if(on[k]&&st<0)st=px;if(on[k]&&!on[k+1]){x.save();x.fillStyle=ac.c;x.translate(st-size*.12,Y-size*.86);x.rotate(-0.012);rr(x,0,0,px+pw-st+size*.24,size*1.1,size*.12);x.fill();x.restore();st=-1}px+=pw});
  parts.forEach(function(p,k){x.fillStyle=on[k]?ac.ink:base;x.fillText(p,sx,Y);sx+=x.measureText(p).width});
}
function pill(x,txt,X,Y,h,bg,fg,font){x.font=font;var w=x.measureText(txt).width+h*.9;x.fillStyle=bg;rr(x,X,Y,w,h,h/2);x.fill();x.fillStyle=fg;x.textAlign='left';x.fillText(txt,X+h*.45,Y+h*.69);return w}
function bookmark(x,cx,cy,s,col){x.fillStyle=col;x.beginPath();x.moveTo(cx-s*.5,cy-s*.66);x.lineTo(cx+s*.5,cy-s*.66);x.lineTo(cx+s*.5,cy+s*.66);x.lineTo(cx,cy+s*.3);x.lineTo(cx-s*.5,cy+s*.66);x.closePath();x.fill()}
/* ---------- 고급 틀(AI가 고른 분위기에 맞춤): 잡지·미니멀·풀사진·필름 ----------
   원칙: 사진이 주인공, 글꼴 2개(명조 제목+고딕 본문), 바탕 한 색+포인트 한 색, 넉넉한 여백 */
var SERIFK={ko:'Noto Serif KR',ja:'Noto Serif JP','zh-CN':'Noto Serif SC','zh-TW':'Noto Serif TC'}[LANG]||'Noto Serif';
(function(){var fam=SERIFK.replace(/ /g,'+')+':wght@500;700';var lk=document.createElement('link');lk.rel='stylesheet';lk.href='https://fonts.googleapis.com/css2?family='+fam+'&display=swap';document.head.appendChild(lk)})();
function curTpl(){return cardStyle==='auto'?(MOOD_TPL[((result&&result.art)||{}).mood]||'edit'):cardStyle}
var MOOD_TPL={cozy:'edit',retro:'film',fresh:'mini',calm:'mini',vivid:'full',luxe:'full'};
function hexHsl(h){h=String(h||'').replace('#','');if(h.length!==6)return null;var r=parseInt(h.slice(0,2),16)/255,g=parseInt(h.slice(2,4),16)/255,b=parseInt(h.slice(4,6),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,s=0,hu=0,d=mx-mn;if(d){s=d/(1-Math.abs(2*l-1));hu=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;hu*=60;if(hu<0)hu+=360}return{h:hu,s:s,l:l}}
function hsl(h,s,l){return 'hsl('+Math.round(h)+','+Math.round(s*100)+'%,'+Math.round(l*100)+'%)'}
function photoHue(src){try{var c=document.createElement('canvas');c.width=c.height=40;var g=c.getContext('2d');g.drawImage(src,0,0,40,40);var d=g.getImageData(0,0,40,40).data,sx=0,sy=0,wt=0;for(var i=0;i<d.length;i+=4){var r=d[i]/255,gg=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),s=mx-mn;if(s<.12||mx<.2)continue;var h=mx===r?((gg-b)/s)%6:mx===gg?(b-r)/s+2:(r-gg)/s+4;h*=60;if(h<0)h+=360;var a=h*Math.PI/180;sx+=Math.cos(a)*s;sy+=Math.sin(a)*s;wt+=s}if(wt<1)return 30;var hu=Math.atan2(sy,sx)*180/Math.PI;return hu<0?hu+360:hu}catch(e){return 30}}
/* 포인트 색: AI가 사진에서 뽑은 색(없으면 사진 색조) → 바탕 위에서 읽히게 밝기·채도만 다듬음 */
function premPal(tpl,src){
  var art=(result&&result.art)||{},p=hexHsl((art.palette||[])[0]),h=p?p.h:photoHue(src),luxe=art.mood==='luxe';
  if(luxe)return{dark:hsl(40,.42,.58),light:hsl(40,.38,.42),h:40};
  return{dark:hsl(h,.62,.72),light:hsl(h,.5,.38),h:h};
}
function sp(x,v){try{x.letterSpacing=v}catch(e){}}
function lines(x,text,maxW,max){var out=[];String(text||'').split('\n').forEach(function(sg){bwrap(x,sg,maxW).forEach(function(l){out.push(l)})});return out.slice(0,max)}
function fitTitle(x,text,font,size,minSize,maxW,max){var s=size,l;for(;s>=minSize;s-=4){x.font=font.replace('{s}',s);l=lines(x,text,maxW,99);if(l.length<=max)return{s:s,l:l}}x.font=font.replace('{s}',minSize);return{s:minSize,l:lines(x,text,maxW,max)}}
function bookmarkLine(x,cx,cy,s,col){x.strokeStyle=col;x.lineWidth=3;x.lineJoin='round';x.beginPath();x.moveTo(cx-s*.5,cy-s*.66);x.lineTo(cx+s*.5,cy-s*.66);x.lineTo(cx+s*.5,cy+s*.66);x.lineTo(cx,cy+s*.3);x.lineTo(cx-s*.5,cy+s*.66);x.closePath();x.stroke()}
function grainFill(x,W,H,amt){var n=document.createElement('canvas');n.width=n.height=160;var g=n.getContext('2d'),d=g.createImageData(160,160);for(var i=0;i<d.data.length;i+=4){var v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=amt}g.putImageData(d,0,0);x.save();x.globalCompositeOperation='multiply';x.fillStyle=x.createPattern(n,'repeat');x.fillRect(0,0,W,H);x.restore()}
function drawPremium(x,W,H,tpl,cd,i,N,src,pi,pal,place,cards){
  var SF='"'+SERIFK+'"',SB='"'+FB+'"',pg=String(i+1).padStart(2,'0')+' / '+String(N).padStart(2,'0'),num=String(i).padStart(2,'0');
  var thumbs=function(k){var a=[];for(var j=0;j<Math.min(k,media.length);j++)a.push(j);return a};
  x.textAlign='left';x.textBaseline='alphabetic';
  if(tpl==='edit'){
    var PAPER='#F3EEE6',INK='#1E1B17',SUB='#6E665B';x.fillStyle=PAPER;x.fillRect(0,0,W,H);
    if(cd.cta){
      var ts=thumbs(3),tw=276,th=345,gap=24,tx=(W-(ts.length*tw+(ts.length-1)*gap))/2;
      ts.forEach(function(j,k){x.fillStyle='#ddd';x.fillRect(tx+k*(tw+gap),170,tw,th);smart(x,srcOf(j),tx+k*(tw+gap),170,tw,th,1,j)});
      bookmarkLine(x,W/2,660,40,pal.light);
      var ft=fitTitle(x,cd.title,'700 {s}px '+SF,68,52,W-220,3);x.fillStyle=INK;x.textAlign='center';ft.l.forEach(function(l,k){x.fillText(l,W/2,800+k*ft.s*1.32)});
      if(place){x.font='500 28px '+SB;sp(x,'6px');x.fillStyle=SUB;x.fillText(place.slice(0,24),W/2,800+ft.l.length*ft.s*1.32+50);sp(x,'0px')}
      x.textAlign='left';markText(x,W,false,H-56);return;
    }
    if(i===0){
      x.fillStyle='#ddd';x.fillRect(0,0,W,900);if(src)smart(x,src,0,0,W,900,cd._z||1,pi);
      var gt=x.createLinearGradient(0,0,0,200);gt.addColorStop(0,'rgba(0,0,0,.32)');gt.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gt;x.fillRect(0,0,W,200);
      x.font='500 24px '+SB;sp(x,'6px');x.fillStyle='rgba(255,255,255,.92)';if(place)x.fillText(place.slice(0,22),72,92);x.textAlign='right';x.fillText(pg,W-72,92);x.textAlign='left';sp(x,'0px');
      var y0=990;if(cd.tag){x.font='700 24px '+SB;sp(x,'5px');x.fillStyle=pal.light;x.fillText(cd.tag,72,y0);var tw2=x.measureText(cd.tag).width;sp(x,'0px');x.fillStyle=pal.light;x.fillRect(72+tw2+20,y0-8,W-144-tw2-20,2)}
      var f0=fitTitle(x,cd.title,'700 {s}px '+SF,76,58,W-144,2);x.fillStyle=INK;f0.l.forEach(function(l,k){x.fillText(l,72,y0+96+k*f0.s*1.3)});
      var by=y0+96+(f0.l.length-1)*f0.s*1.3;
      if(cd.body&&by<1200){x.font='400 30px '+SB;x.fillStyle=SUB;x.fillText((bwrap(x,cd.body,W-144)[0]||''),72,by+72)}
      if(N>1){x.font='500 22px '+SB;sp(x,'4px');x.fillStyle=SUB;x.textAlign='right';x.fillText(T('swipe'),W-72,H-52);x.textAlign='left';sp(x,'0px')}
      return;
    }
    var top=i%2===1;
    x.font='500 40px '+SF;x.fillStyle=pal.light;x.fillText(num,72,112);var nw=x.measureText(num).width;x.fillStyle='rgba(30,27,23,.25)';x.fillRect(72+nw+22,99,W-144-nw-22-(place?x.measureText(place.slice(0,20)).width*0+260:0),1.5);
    if(place){x.font='500 22px '+SB;sp(x,'4px');x.fillStyle=SUB;x.textAlign='right';x.fillText(place.slice(0,20),W-72,108);x.textAlign='left';sp(x,'0px')}
    var f1=fitTitle(x,cd.title,'700 {s}px '+SF,60,48,W-144,2),lh=f1.s*1.32;
    x.font='400 31px '+SB;var bl=bwrap(x,cd.body||'',W-144).slice(0,f1.l.length>1?2:3);
    var textH=(f1.l.length-1)*lh+56+bl.length*52;
    if(top){
      var ph=H-170-(textH+150);x.fillStyle='#ddd';x.fillRect(72,150,W-144,ph);if(src)smart(x,src,72,150,W-144,ph,cd._z||1,pi);
      var ty=150+ph+100;x.font='700 '+f1.s+'px '+SF;x.fillStyle=INK;f1.l.forEach(function(l,k){x.fillText(l,72,ty+k*lh)});
      x.font='400 31px '+SB;x.fillStyle=SUB;bl.forEach(function(l,k){x.fillText(l,72,ty+(f1.l.length-1)*lh+66+k*52)});
    }else{
      var ty2=250;x.font='700 '+f1.s+'px '+SF;x.fillStyle=INK;f1.l.forEach(function(l,k){x.fillText(l,72,ty2+k*lh)});
      x.font='400 31px '+SB;x.fillStyle=SUB;bl.forEach(function(l,k){x.fillText(l,72,ty2+(f1.l.length-1)*lh+66+k*52)});
      var py=ty2+textH+50,ph2=H-110-py;x.fillStyle='#ddd';x.fillRect(72,py,W-144,ph2);if(src)smart(x,src,72,py,W-144,ph2,cd._z||1,pi);
    }
    x.font='500 20px '+SB;sp(x,'4px');x.fillStyle=SUB;x.fillText(pg,72,H-48);sp(x,'0px');markText(x,W,false,H-48);return;
  }
  if(tpl==='mini'){
    var BG='#FFFFFF',INK2='#14161A',SUB2='#80858D';x.fillStyle=BG;x.fillRect(0,0,W,H);
    if(cd.cta){
      var ts2=thumbs(4),cs=300,g2=20,ox=(W-(Math.min(2,ts2.length)*cs+g2))/2;
      ts2.forEach(function(j,k){var cx=ox+(k%2)*(cs+g2),cy=150+Math.floor(k/2)*(cs+g2);x.save();rr(x,cx,cy,cs,cs,24);x.clip();x.fillStyle='#eee';x.fillRect(cx,cy,cs,cs);smart(x,srcOf(j),cx,cy,cs,cs,1,j);x.restore()});
      var yb=150+Math.ceil(ts2.length/2)*(cs+g2)+90;
      x.fillStyle=pal.light;x.beginPath();x.arc(W/2,yb,10,0,Math.PI*2);x.fill();
      var f2=fitTitle(x,cd.title,'800 {s}px '+SB,64,48,W-200,2);x.fillStyle=INK2;x.textAlign='center';f2.l.forEach(function(l,k){x.fillText(l,W/2,yb+100+k*f2.s*1.3)});
      if(place){x.font='500 28px '+SB;x.fillStyle=SUB2;x.fillText(place.slice(0,24),W/2,yb+100+f2.l.length*f2.s*1.3+30)}
      x.textAlign='left';markText(x,W,false,H-48);return;
    }
    if(i===0){
      x.save();rr(x,44,44,W-88,980,30);x.clip();x.fillStyle='#eee';x.fillRect(44,44,W-88,980);if(src)smart(x,src,44,44,W-88,980,cd._z||1,pi);x.restore();
      var yy=1100;if(cd.tag){x.fillStyle=pal.light;x.beginPath();x.arc(80,yy-9,8,0,Math.PI*2);x.fill();x.font='700 26px '+SB;x.fillText(cd.tag,100,yy)}
      var f3=fitTitle(x,cd.title,'800 {s}px '+SB,66,50,W-144,2);x.fillStyle=INK2;f3.l.forEach(function(l,k){x.fillText(l,68,yy+84+k*f3.s*1.24)});
      if(f3.l.length<2&&cd.body){x.font='400 30px '+SB;x.fillStyle=SUB2;x.fillText(bwrap(x,cd.body,W-144)[0]||'',68,yy+164)}
      x.font='600 22px '+SB;x.fillStyle=SUB2;x.textAlign='right';x.fillText(pg,W-68,yy);x.textAlign='left';return;
    }
    var f4=fitTitle(x,cd.title,'800 {s}px '+SB,58,46,W-136,2),lh4=f4.s*1.26;x.font='400 31px '+SB;var bl4=bwrap(x,cd.body||'',W-136).slice(0,f4.l.length>1?2:3);
    var tb=56+f4.s+(f4.l.length-1)*lh4+(bl4.length?40+bl4.length*50:0),ph4=Math.max(760,Math.min(1000,H-tb-190)),ty4=ph4+(H-ph4-tb)/2-20;
    x.fillStyle='#eee';x.fillRect(0,0,W,ph4);if(src)smart(x,src,0,0,W,ph4,cd._z||1,pi);
    x.font='800 28px '+SB;x.fillStyle=pal.light;x.fillText(num,68,ty4+28);x.fillStyle='rgba(20,22,26,.18)';x.fillRect(116,ty4+18,60,2);
    x.font='600 22px '+SB;x.fillStyle=SUB2;x.textAlign='right';x.fillText(pg,W-68,ty4+28);x.textAlign='left';
    var tt=ty4+56+f4.s;x.font='800 '+f4.s+'px '+SB;x.fillStyle=INK2;f4.l.forEach(function(l,k){x.fillText(l,68,tt+k*lh4)});
    x.font='400 31px '+SB;x.fillStyle=SUB2;bl4.forEach(function(l,k){x.fillText(l,68,tt+(f4.l.length-1)*lh4+60+k*50)});
    markText(x,W,false,H-40);return;
  }
  if(tpl==='film'){
    var PAPR='#EAE0CE',INK3='#2A241C',RED='#C8552A';x.fillStyle=PAPR;x.fillRect(0,0,W,H);grainFill(x,W,H,26);
    var polar=function(j,cx,cy,w,h,rot,cap,capS){x.save();x.translate(cx,cy);x.rotate(rot);x.shadowColor='rgba(60,40,20,.28)';x.shadowBlur=36;x.shadowOffsetY=14;x.fillStyle='#FBF8F1';x.fillRect(-w/2,-h/2,w,h);x.shadowColor='transparent';
      var m=w*.042,pw=w-m*2,ph=h-m-(cap?h*.19:m*3.2);x.fillStyle='#ccc';x.fillRect(-w/2+m,-h/2+m,pw,ph);var s=srcOf(j);if(s)smart(x,s,-w/2+m,-h/2+m,pw,ph,1,j);
      if(cap){x.fillStyle=INK3;cap.l.forEach(function(l,k){x.font='700 '+capS+'px '+SF;x.fillText(l,-w/2+m+4,-h/2+m+ph+capS*1.25+k*capS*1.28)})}
      x.restore()};
    if(cd.cta){
      var ts3=thumbs(3);ts3.forEach(function(j,k){polar(j,W/2+(k-1)*250,420+Math.abs(k-1)*30,330,400,(k-1)*.12,null)});
      var f5=fitTitle(x,cd.title,'700 {s}px '+SF,62,48,W-220,3);x.fillStyle=INK3;x.textAlign='center';f5.l.forEach(function(l,k){x.fillText(l,W/2,800+k*f5.s*1.34)});
      if(place){x.font='500 28px '+SB;sp(x,'5px');x.fillStyle=RED;x.fillText(place.slice(0,24),W/2,800+f5.l.length*f5.s*1.34+40);sp(x,'0px')}
      x.textAlign='left';markText(x,W,false,H-48);return;
    }
    var rot=(i%2?1:-1)*.018,pw5=880,ph5=1030;x.font='700 54px '+SF;var cap=fitTitle(x,cd.title,'700 {s}px '+SF,54,42,pw5*.9,2);
    polar(pi,W/2,96+ph5/2,pw5,ph5,rot,cap,cap.s);
    if(i===0&&cd.tag){x.save();x.translate(W-150,120);x.rotate(.06);x.font='700 26px '+SB;sp(x,'3px');var tw5=x.measureText(cd.tag).width;x.fillStyle=RED;x.fillRect(-tw5/2-20,-40,tw5+40,58);x.fillStyle='#FBF8F1';x.textAlign='center';x.fillText(cd.tag,0,-1);x.restore();sp(x,'0px')}
    x.font='400 30px '+SB;x.fillStyle='#5A4E40';x.textAlign='center';bwrap(x,cd.body||'',W-200).slice(0,2).forEach(function(l,k){x.fillText(l,W/2,1196+k*48)});
    x.font='500 22px '+SB;sp(x,'4px');x.fillStyle=RED;x.fillText(i===0?(N>1?T('swipe'):''):pg,W/2,H-36);sp(x,'0px');x.textAlign='left';return;
  }
  /* full: 사진 꽉 + 명조 흰 글씨 (선명한 음식·고급 공간) */
  var luxe=((result&&result.art)||{}).mood==='luxe',DK='#12100E';
  if(cd.cta){
    x.fillStyle=DK;x.fillRect(0,0,W,H);x.strokeStyle=pal.dark;x.lineWidth=1.5;x.strokeRect(44,44,W-88,H-88);
    var s0=srcOf(0);if(s0){x.save();x.beginPath();x.arc(W/2,420,190,0,Math.PI*2);x.clip();smart(x,s0,W/2-190,230,380,380,1,0);x.restore()}
    bookmarkLine(x,W/2,720,34,pal.dark);
    var f6=fitTitle(x,cd.title,'700 {s}px '+SF,66,50,W-220,3);x.fillStyle='#fff';x.textAlign='center';f6.l.forEach(function(l,k){x.fillText(l,W/2,850+k*f6.s*1.32)});
    if(place){x.font='500 26px '+SB;sp(x,'6px');x.fillStyle=pal.dark;x.fillText(place.slice(0,24),W/2,850+f6.l.length*f6.s*1.32+44);sp(x,'0px')}
    x.textAlign='left';markText(x,W,true,H-60);return;
  }
  x.fillStyle=DK;x.fillRect(0,0,W,H);if(src)smart(x,src,0,0,W,H,cd._z||1,pi);
  if(luxe){x.fillStyle='rgba(10,8,6,.16)';x.fillRect(0,0,W,H)}
  var gb=x.createLinearGradient(0,H*.42,0,H);gb.addColorStop(0,'rgba(8,7,6,0)');gb.addColorStop(.55,'rgba(8,7,6,.58)');gb.addColorStop(1,'rgba(8,7,6,.86)');x.fillStyle=gb;x.fillRect(0,0,W,H);
  var gt3=x.createLinearGradient(0,0,0,200);gt3.addColorStop(0,'rgba(8,7,6,.38)');gt3.addColorStop(1,'rgba(8,7,6,0)');x.fillStyle=gt3;x.fillRect(0,0,W,200);
  x.font='500 22px '+SB;sp(x,'6px');x.fillStyle='rgba(255,255,255,.88)';if(place)x.fillText(place.slice(0,22),72,90);x.textAlign='right';x.fillText(pg,W-72,90);x.textAlign='left';sp(x,'0px');
  var big=i===0,f7=fitTitle(x,cd.title,'700 {s}px '+SF,big?88:66,big?64:50,W-144,2),lh7=f7.s*1.28;
  x.font='400 31px '+SB;var bl7=cd.body?bwrap(x,cd.body,W-144).slice(0,big?1:(f7.l.length>1?2:3)):[];
  var bot=H-(big?110:96),tY=bot-(bl7.length?(bl7.length-1)*50+80:0)-(f7.l.length-1)*lh7;
  var lab=big?(cd.tag||''):num;x.fillStyle=pal.dark;x.fillRect(72,tY-f7.s-56,44,2);
  if(lab){x.font=(big?'700 24px ':'500 34px ')+(big?SB:SF);sp(x,big?'5px':'2px');x.fillText(lab,132,tY-f7.s-56+(big?9:12));sp(x,'0px')}
  x.save();x.shadowColor='rgba(0,0,0,.3)';x.shadowBlur=16;x.font='700 '+f7.s+'px '+SF;x.fillStyle='#fff';f7.l.forEach(function(l,k){x.fillText(l,72,tY+k*lh7)});
  x.font='400 31px '+SB;x.fillStyle='rgba(255,255,255,.86)';bl7.forEach(function(l,k){x.fillText(l,72,tY+(f7.l.length-1)*lh7+80+k*50)});x.restore();
  markText(x,W,true,H-40);
}
function renderCards(){
  var box=$('#cardsBox');box.innerHTML='';cardBlobs=[];var gen=++cardGen;$('#shareCards').disabled=true;$('#saveCards').disabled=true;
  var cards=(result.cards||[]).slice(0,9).map(function(c){return c}),W=1080,H=1350,place=($('#place').value||'').trim(),st=curTpl(),prem=['edit','mini','full','film'].indexOf(st)>=0;
  /* 마지막 장: 저장 부탁(한 가지 행동만) */
  /* AI가 고른 사진 번호는 그대로(글과 사진이 맞아야 함). 같은 사진이 다시 나오면 더 가까이 잘라 다른 장면처럼 */
  (function(){var seen={};cards.forEach(function(c,k){var n=c.n>0?c.n:(k===0?1:Math.min(media.length,k));c._z=seen[n]?1.32:1;seen[n]=1})})();
  if(cards.length>1)cards.push({cta:true,title:(result.cta||(result.reel||{}).outro||T('outro')),body:place});
  var N=cards.length,ac=accentOf(srcOf(cards[0]&&cards[0].n>0?cards[0].n-1:0)||document.createElement('canvas')),INK='#111014';
  var pal=premPal(st,srcOf(cards[0]&&cards[0].n>0?cards[0].n-1:0)||document.createElement('canvas'));
  cards.forEach(function(cd,i){
    var c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');
    var pi=(cd.n>0?cd.n-1:(i===0?0:i-1))%Math.max(1,media.length),src=srcOf(pi),num=String(i).padStart(2,'0'),hl=hlWords(cd),pg=(i+1)+' / '+N;
    x.textBaseline='alphabetic';
    if(prem){drawPremium(x,W,H,st,cd,i,N,src,pi,pal,place,cards)}
    else if(cd.cta){ /* ---- 마지막 장: 저장 부탁 ---- */
      var dark=st==='mag';x.fillStyle=dark?INK:ac.c;x.fillRect(0,0,W,H);
      var fg=dark?'#fff':ac.ink;
      if(src){var ps=st==='color'?420:360,px=W/2-ps/2,py=230;x.save();if(st==='color'){x.fillStyle=INK;rr(x,px+14,py+14,ps,ps,40);x.fill()}rr(x,px,py,ps,ps,st==='color'?40:ps/2);x.clip();smart(x,src,px,py,ps,ps,1,pi);x.restore();if(st==='color'){x.lineWidth=8;x.strokeStyle=INK;rr(x,px,py,ps,ps,40);x.stroke()}}
      bookmark(x,W/2,H*.58-20,64,dark?ac.c:fg);
      x.font='900 96px "'+FB+'"';var cl=[];String(cd.title).split('\n').forEach(function(sg){bwrap(x,sg,W-160).forEach(function(l){cl.push(l)})});cl=cl.slice(0,3);var cy=H*.58+124;
      cl.forEach(function(l,k){x.textAlign='center';x.fillStyle=fg;x.fillText(l,W/2,cy+k*112)});
      if(place){x.font='700 34px "'+FB+'"';x.fillStyle=dark?'rgba(255,255,255,.6)':(ac.ink==='#fff'?'rgba(255,255,255,.75)':'rgba(17,16,20,.6)');x.textAlign='center';x.fillText('📍 '+place.slice(0,24),W/2,cy+cl.length*112+40)}
      x.textAlign='left';markText(x,W,dark||ac.ink==='#fff',H-48);
    }else if(st==='color'){ /* ---- 컬러블록: 선명한 단색 배경 + 굵은 테두리 사진 + 그림자 블록 ---- */
      var bg=i===0?ac.c:(i%2?'#FFF6E6':ac.c);x.fillStyle=bg;x.fillRect(0,0,W,H);var onAc=bg===ac.c,fg2=onAc?ac.ink:INK;
      var m=72,pw2=W-m*2,ph2=i===0?760:780,py2=i===0?150:130;
      x.fillStyle=INK;rr(x,m+16,py2+16,pw2,ph2,36);x.fill();x.fillStyle='#ddd';rr(x,m,py2,pw2,ph2,36);x.fill();
      if(src){x.save();rr(x,m,py2,pw2,ph2,36);x.clip();smart(x,src,m,py2,pw2,ph2,1,pi);x.restore()}
      x.lineWidth=8;x.strokeStyle=INK;rr(x,m,py2,pw2,ph2,36);x.stroke();
      if(i===0){
        if(cd.tag){x.save();x.translate(m+30,py2-34);x.rotate(-0.05);pill(x,cd.tag,0,0,70,INK,onAc?ac.c:'#FFE135','900 34px "'+FB+'"');x.restore()}
        if(N>1){x.font='800 30px "'+FB+'"';x.fillStyle=fg2;x.textAlign='right';x.fillText(T('swipe'),W-m,90);x.textAlign='left'}
        x.font='900 104px "'+FB+'"';var lc=bwrap(x,cd.title||'',W-m*2).slice(0,3),ty=py2+ph2+150;
        if(lc.length>2){x.font='900 88px "'+FB+'"';lc=bwrap(x,cd.title||'',W-m*2).slice(0,3)}
        var lh=lc.length>2?100:120;lc.forEach(function(l,k){richLine(x,l,m,ty+k*lh,lc.length>2?88:104,hl,fg2,onAc?{c:'#fff',ink:INK}:ac,'left')});
        if(cd.body&&lc.length<3){x.font='700 38px "'+FB+'"';x.fillStyle=onAc?(ac.ink==='#fff'?'rgba(255,255,255,.85)':'rgba(17,16,20,.72)'):'rgba(17,16,20,.7)';x.fillText(wrap(x,cd.body,W-m*2)[0]||'',m,ty+lc.length*lh+10)}
      }else{
        x.save();x.translate(W-m-150,py2-40);x.rotate(0.06);x.fillStyle=onAc?INK:ac.c;rr(x,0,0,170,110,24);x.fill();x.font='900 76px "'+FB+'"';x.fillStyle=onAc?ac.c:ac.ink;x.textAlign='center';x.fillText(num,85,82);x.restore();x.textAlign='left';
        x.font='900 80px "'+FB+'"';var tl=bwrap(x,cd.title||'',W-m*2).slice(0,2),ty3=py2+ph2+150;tl.forEach(function(l,k){richLine(x,l,m,ty3+k*96,80,hl,fg2,onAc?{c:'#fff',ink:INK}:ac,'left')});
        x.font='600 38px "'+FB+'"';x.fillStyle=onAc&&ac.ink==='#fff'?'rgba(255,255,255,.88)':'rgba(17,16,20,.75)';wrap(x,cd.body||'',W-m*2).slice(0,tl.length>1?2:3).forEach(function(l,k){x.fillText(l,m,ty3+(tl.length-1)*96+80+k*56)});
        x.font='800 26px "'+FB+'"';x.fillStyle=onAc&&ac.ink==='#fff'?'rgba(255,255,255,.7)':'rgba(17,16,20,.5)';x.fillText(pg,m,H-48);
      }
      markText(x,W,onAc&&ac.ink==='#fff',H-48);
    }else if(st==='mag'){ /* ---- 매거진: 크림 바탕 + 과감한 비대칭 자르기 + 아주 큰 숫자 ---- */
      var cream='#F4EFE6';x.fillStyle=cream;x.fillRect(0,0,W,H);
      if(i===0){
        if(src)smart(x,src,0,0,W,H,1,pi);
        var g=x.createLinearGradient(0,H*.38,0,H);g.addColorStop(0,'rgba(10,9,12,0)');g.addColorStop(.6,'rgba(10,9,12,.62)');g.addColorStop(1,'rgba(10,9,12,.9)');x.fillStyle=g;x.fillRect(0,0,W,H);
        var gt=x.createLinearGradient(0,0,0,240);gt.addColorStop(0,'rgba(10,9,12,.5)');gt.addColorStop(1,'rgba(10,9,12,0)');x.fillStyle=gt;x.fillRect(0,0,W,240);
        if(cd.tag){x.font='800 30px "'+FB+'"';x.fillStyle='#fff';x.fillText(cd.tag,72,110);x.fillStyle=ac.c;x.fillRect(72,128,x.measureText(cd.tag).width,6)}
        if(place){x.font='italic 40px '+SERIF;x.fillStyle='rgba(255,255,255,.9)';x.textAlign='right';x.fillText(place.slice(0,22),W-72,110);x.textAlign='left'}
        x.font='900 112px "'+FB+'"';var lm=bwrap(x,cd.title||'',W-144).slice(0,3),sz=112;if(lm.length>2){sz=96;x.font='900 96px "'+FB+'"';lm=bwrap(x,cd.title||'',W-144).slice(0,3)}
        var bl=cd.body?wrap((x.font='500 38px "'+FB+'"',x),cd.body,W-144).slice(0,1):[],by=H-96,ty4=by-(bl.length?84:0)-(lm.length-1)*sz*1.12;
        x.font='900 '+sz+'px "'+FB+'"';lm.forEach(function(l,k){richLine(x,l,72,ty4+k*sz*1.12,sz,hl,'#fff',ac,'left')});
        x.font='500 38px "'+FB+'"';x.fillStyle='rgba(255,255,255,.85)';bl.forEach(function(l){x.fillText(l,72,by)});
        if(N>1){x.font='700 26px "'+FB+'"';x.fillStyle='rgba(255,255,255,.8)';x.textAlign='right';x.fillText(T('swipe'),W-72,H-40);x.textAlign='left'}
      }else{
        var left=i%2===1,pw3=820,ph3=860,px3=left?0:W-pw3;
        x.fillStyle='#ddd';x.fillRect(px3,0,pw3,ph3);if(src)smart(x,src,px3,0,pw3,ph3,1,pi);
        x.font='italic 300px '+SERIF;x.fillStyle=ac.c;x.textAlign=left?'right':'left';
        x.save();x.lineWidth=5;x.strokeStyle=INK;x.lineJoin='round';x.strokeText(num,left?W-40:40,ph3+70);x.fillText(num,left?W-40:40,ph3+70);x.restore();x.textAlign='left';
        x.font='900 74px "'+FB+'"';var tm=bwrap(x,cd.title||'',W-144).slice(0,2),ty5=ph3+190;tm.forEach(function(l,k){richLine(x,l,72,ty5+k*88,74,hl,INK,ac,'left')});
        x.font='500 36px "'+FB+'"';x.fillStyle='#4a4650';wrap(x,cd.body||'',W-144).slice(0,tm.length>1?2:3).forEach(function(l,k){x.fillText(l,72,ty5+(tm.length-1)*88+70+k*54)});
        x.fillStyle=INK;x.fillRect(72,H-86,W-144,3);x.font='italic 30px '+SERIF;x.fillStyle='rgba(17,16,20,.6)';x.fillText(pg+(place?'   '+place.slice(0,24):''),72,H-40);
        markText(x,W,false,H-40);
      }
    }else{ /* ---- 팝(기본): 사진 꽉 채우고 아주 큰 흰 글씨 + 형광 강조 ---- */
      x.fillStyle=INK;x.fillRect(0,0,W,H);if(src)smart(x,src,0,0,W,H,1,pi);
      var g2=x.createLinearGradient(0,H*(i===0?.34:.42),0,H);g2.addColorStop(0,'rgba(8,8,10,0)');g2.addColorStop(.5,'rgba(8,8,10,.55)');g2.addColorStop(1,'rgba(8,8,10,.92)');x.fillStyle=g2;x.fillRect(0,0,W,H);
      var gt2=x.createLinearGradient(0,0,0,220);gt2.addColorStop(0,'rgba(8,8,10,.42)');gt2.addColorStop(1,'rgba(8,8,10,0)');x.fillStyle=gt2;x.fillRect(0,0,W,220);
      x.save();x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=18;
      if(i===0){
        if(cd.tag){x.save();x.translate(72,74);x.rotate(-0.04);pill(x,cd.tag,0,0,68,ac.c,ac.ink,'900 32px "'+FB+'"');x.restore()}
        if(N>1){x.font='800 28px "'+FB+'"';x.fillStyle='#fff';x.textAlign='right';x.fillText(pg,W-72,120);x.textAlign='left'}
        x.font='900 120px "'+FB+'"';var lp=bwrap(x,cd.title||'',W-144).slice(0,3),sp=120;if(lp.length>2){sp=100;x.font='900 100px "'+FB+'"';lp=bwrap(x,cd.title||'',W-144).slice(0,3)}
        x.font='600 40px "'+FB+'"';var bp=cd.body?wrap(x,cd.body,W-144).slice(0,1):[];
        var byp=H-100,typ=byp-(bp.length?96:0)-(lp.length-1)*sp*1.12;
        x.font='900 '+sp+'px "'+FB+'"';lp.forEach(function(l,k){richLine(x,l,72,typ+k*sp*1.12,sp,hl,'#fff',ac,'left')});
        x.font='600 40px "'+FB+'"';x.fillStyle='rgba(255,255,255,.88)';bp.forEach(function(l){x.fillText(l,72,byp)});
      }else{
        x.fillStyle=ac.c;x.beginPath();x.arc(72+66,72+66,66,0,Math.PI*2);x.fill();x.font='900 64px "'+FB+'"';x.fillStyle=ac.ink;x.textAlign='center';x.fillText(String(i),138,160);x.textAlign='left';
        x.font='800 28px "'+FB+'"';x.fillStyle='#fff';x.textAlign='right';x.fillText(pg,W-72,120);x.textAlign='left';
        x.font='900 88px "'+FB+'"';var tp=bwrap(x,cd.title||'',W-144).slice(0,2);x.font='500 40px "'+FB+'"';var dp=wrap(x,cd.body||'',W-144).slice(0,tp.length>1?2:3);
        var byq=H-96-(dp.length-1)*58,tyq=byq-86-(tp.length-1)*102;
        x.font='900 88px "'+FB+'"';tp.forEach(function(l,k){richLine(x,l,72,tyq+k*102,88,hl,'#fff',ac,'left')});
        x.font='500 40px "'+FB+'"';x.fillStyle='rgba(255,255,255,.9)';dp.forEach(function(l,k){x.fillText(l,72,byq+k*58)});
      }
      x.restore();markText(x,W,true,H-40);
    }
    box.appendChild(c);
    c.toBlob(function(b){if(gen!==cardGen)return;cardBlobs[i]=b;if(cardBlobs.filter(Boolean).length>=N){$('#shareCards').disabled=false;$('#saveCards').disabled=false}},'image/jpeg',0.92);
  });
}
$$('#cardStyles .sty').forEach(function(b){b.classList.toggle('on',b.dataset.s===cardStyle);b.onclick=function(){cardStyle=b.dataset.s;localStorage.setItem('ws_card3',cardStyle);$$('#cardStyles .sty').forEach(function(z){z.classList.toggle('on',z===b)});if(result){renderCards();renderReel()}}});
function cardFiles(){return cardBlobs.filter(Boolean).map(function(b,i){return new File([b],'card_'+(i+1)+'.jpg',{type:'image/jpeg'})})}
$('#saveCards').onclick=function(){if(NATIVE){nativeFiles(cardFiles(),'save');return}cardFiles().forEach(function(f){dl(f,f.name)});toast(T('saved'))};
$('#shareCards').onclick=function(){shareFiles(cardFiles(),$('#capIg').textContent,'ig')};

/* ---------- 릴스 영상 720x1280 ---------- */
var stopReel=false;
function wcRecorder(cv,W,H,total,done){
  var FPS=30,canEnc=window.VideoEncoder&&window.VideoFrame&&window.Mp4Muxer;
  function viaRecorder(){
    var mime=pickMime();if(!mime||!cv.captureStream)return null;
    var ext=/mp4/.test(mime)?'mp4':'webm',stream=cv.captureStream(30),mr=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6000000}),chunks=[];
    mr.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};
    mr.onstop=function(){done(new Blob(chunks,{type:mime.split(';')[0]}),ext)};
    return {start:function(){mr.start(500)},stop:function(){try{mr.stop()}catch(e){}},pause:function(){try{if(mr.state==='recording')mr.pause()}catch(e){}},resume:function(){try{if(mr.state==='paused')mr.resume()}catch(e){}},state:function(){return mr.state}};
  }
  if(!canEnc)return viaRecorder();
  var codec=null,muxer,enc,next=0,n=0,dead=false,stopped=false,fb=null;
  var cands=['avc1.640028','avc1.4d0028','avc1.42e028','avc1.640033'];
  var api={start:function(){},pause:function(){},resume:function(){},state:function(){return 'recording'},
    draw:function(t){if(dead||stopped||!enc)return;if(t+1e-6<next)return;if(enc.encodeQueueSize>8)return;
      try{var f=new VideoFrame(cv,{timestamp:Math.round(next*1e6),duration:Math.round(1e6/FPS)});enc.encode(f,{keyFrame:n%(FPS*2)===0});f.close();n++;next+=1/FPS;while(next<t)next+=1/FPS}catch(e){dead=true}},
    stop:function(){if(stopped)return;stopped=true;if(fb){fb.stop();return}
      if(!enc||dead){done(new Blob([],{type:'video/mp4'}),'mp4');return}
      enc.flush().then(function(){muxer.finalize();done(new Blob([muxer.target.buffer],{type:'video/mp4'}),'mp4')}).catch(function(){done(new Blob([],{type:'video/mp4'}),'mp4')})}};
  /* 부호기 준비(비동기). 준비 전 그려진 앞 프레임은 next=0부터 다시 채움 */
  (function pick(i){
    if(i>=cands.length){fb=viaRecorder();if(fb)fb.start();return}
    var cfg={codec:cands[i],width:W,height:H,bitrate:6000000,framerate:FPS,avc:{format:'avc'}};
    VideoEncoder.isConfigSupported(cfg).then(function(r){
      if(!r.supported)return pick(i+1);
      muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width:W,height:H,frameRate:FPS},fastStart:'in-memory',firstTimestampBehavior:'offset'});
      enc=new VideoEncoder({output:function(ch,meta){try{muxer.addVideoChunk(ch,meta)}catch(e){dead=true}},error:function(){dead=true}});
      enc.configure(cfg);
    }).catch(function(){pick(i+1)});
  })(0);
  return api;
}
function pickMime(){
  var c=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
  for(var i=0;i<c.length;i++){if(window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(c[i]))return c[i]}return '';
}
/* 영상 엔진: 릴스(9:16)·유튜브 가로(16:9) 공용. 브라우저 안에서 합성(무료)
   릴스(세로)는 2026-12 조사 반영: 첫 2초 큰 글씨 후킹, 단어가 하나씩 튀어나오는 자막(흰 굵은 글씨+검은 테두리, 핵심 단어만 형광색),
   장면마다 확 당겨지는 확대와 짧은 번쩍임, 위쪽 진행 막대, 끝 장면이 첫 장면으로 이어지는 반복 */
function easeOut(t){t=Math.max(0,Math.min(1,t));return 1-Math.pow(1-t,3)}
function easeBack(t){t=Math.max(0,Math.min(1,t));var c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)}
function makeVideo(o){
  var cv=o.cv,x=cv.getContext('2d'),W=cv.width,H=cv.height,land=W>H,st={stop:false};
  var hk=media[o.hookI||0],ac=accentOf((hk&&hk.el)||document.createElement('canvas'));
  var segs=[{t:'hook',d:land?2.6:2.0,i:(o.hookI||0)}];
  media.forEach(function(m,i){var base=land?3.4:(o.tpl?2.3:1.9);segs.push({t:'clip',i:i,d:m.kind==='video'?Math.min(land?6:4,Math.max(2,(m.dur||3))):base,txt:o.lines[i]||''})});
  segs[0].d=land?2.6:(o.tpl?2.6:2.0);segs.push({t:'outro',d:land?2.6:(o.tpl?3.0:2.4),i:(o.hookI||0)});
  var total=segs.reduce(function(a,s){return a+s.d},0);
  /* 인스타·유튜브가 길이를 정확히 읽는 '보통 MP4'로 만들기: 가능하면 영상 부호기(WebCodecs)+MP4 포장, 안 되면 녹화기(MediaRecorder) */
  var rec=wcRecorder(cv,W,H,total,function(b,ext){if(!st.stop)o.done(b,ext,total)});
  if(!rec){o.msg.textContent=T('reelNo');return st}
  o.msg.textContent=T('reelMaking');rec.start();
  var t0=performance.now(),cur=-1,last=t0,hid=false;
  function vis(){if(st.stop)return;if(document.hidden){hid=true;rec.pause()}else if(hid){hid=false;rec.resume()}}
  document.addEventListener('visibilitychange',vis);
  function frame(now){
    if(st.stop){document.removeEventListener('visibilitychange',vis);rec.stop();return}
    if(hid||document.hidden){t0+=now-last;last=now;requestAnimationFrame(frame);return}
    if(now-last>250)t0+=now-last-33;last=now;
    var t=(now-t0)/1000;if(t>=total){o.bar.style.width='100%';document.removeEventListener('visibilitychange',vis);rec.stop();return}
    o.bar.style.width=(t/total*100)+'%';
    var acc=0,k=0;for(;k<segs.length;k++){if(t<acc+segs[k].d)break;acc+=segs[k].d}
    var s=segs[k],p=(t-acc)/s.d;
    if(k!==cur){cur=k;var mm=media[s.i];if(s.t==='clip'&&mm&&mm.kind==='video'&&mm.el){try{mm.el.currentTime=0;mm.el.play()}catch(e){}}}
    if(land)drawLand(s,p);else if(o.tpl)drawReelPrem(s,p,(t-acc),t,k);else drawReel(s,p,(t-acc),t);
    rec.draw&&rec.draw(t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  /* ---- 세로 릴스 ---- */
  function words(txt,font,maxW){ /* 줄바꿈(\n) 존중 + 폭에 맞춰 단어 줄 나누기 */
    x.font=font;var out=[];String(txt||'').split('\n').forEach(function(seg){bwrap(x,seg,maxW).forEach(function(l){out.push(l.split(/\s+/).filter(Boolean))})});return out;
  }
  function popText(lines,size,cy,tl,start,gap,hl,lineH,box){
    var font='900 '+size+'px "'+FB+'"';x.font=font;x.textAlign='left';x.lineJoin='round';
    var idx=0,y0=cy-(lines.length-1)*lineH/2;
    lines.forEach(function(ws,li){
      var sp=x.measureText(' ').width,tw=ws.reduce(function(a,w){return a+x.measureText(w).width},0)+sp*(ws.length-1),sx=W/2-tw/2,y=y0+li*lineH;
      var isOn=function(w){return !!w&&hl.some(function(h){return h&&(w.indexOf(h)>=0||h.indexOf(w)>=0&&w.length>1)})};
      ws.forEach(function(w,wi){
        var ww=x.measureText(w).width,ts=tl-(start+idx*gap),on=isOn(w),pOn=isOn(ws[wi-1]),nOn=isOn(ws[wi+1]);idx++;
        if(ts>0){var a=Math.min(1,ts/.08),sc=0.55+0.45*easeBack(ts/.22);
          x.save();x.globalAlpha=a;x.translate(sx+ww/2,y-size*.35);x.scale(sc,sc);x.translate(-(sx+ww/2),-(y-size*.35));
          x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=14;x.shadowOffsetY=4;if(!(on&&box)){x.lineWidth=size*.2;x.strokeStyle='#000';x.strokeText(w,sx,y)}
          if(on&&box){x.shadowColor='transparent';x.fillStyle=ac.c;var bl=sx-(pOn?0:size*.16),br=sx+ww+(nOn?sp+1:size*.16);rr(x,bl,y-size*.9,br-bl,size*1.14,(pOn||nOn)?4:size*.14);x.fill();x.fillStyle=ac.ink;x.fillText(w,sx,y);x.restore()}
          else{x.shadowColor='transparent';x.fillStyle=on?ac.c:'#fff';x.fillText(w,sx,y);x.restore()}}
        sx+=ww+sp;
      });
    });
  }
  function photo(i,z){var m=media[i],src=m&&m.el;x.fillStyle='#000';x.fillRect(0,0,W,H);if(src)smart(x,src,0,0,W,H,z,i)}
  function drawReel(s,p,tl,t){
    if(s.t==='hook'){
      photo(s.i,1.06+0.22*(1-easeOut(tl/.35))+0.03*p);
      x.fillStyle='rgba(0,0,0,.34)';x.fillRect(0,0,W,H);
      var hs=W*.115,ln=words(o.hook,'900 '+hs+'px "'+FB+'"',W-80);if(ln.length>3){hs=W*.095;ln=words(o.hook,'900 '+hs+'px "'+FB+'"',W-70).slice(0,4)}
      var segs2=String(o.hook||'').split('\n'),key=segs2.length>1?segs2[segs2.length-1].split(/\s+/):(ln[ln.length-1]||[]);popText(ln,hs,H*.46,tl,.08,.13,key,hs*1.3,true);
    }else if(s.t==='clip'){
      var m=media[s.i],z=m&&m.kind==='image'?1.0+0.16*(1-easeOut(tl/.28))+0.05*p:1.0+0.1*(1-easeOut(tl/.25));
      photo(s.i,z);
      var fl=Math.max(0,.5-tl*3.2);if(fl>0){x.fillStyle='rgba(255,255,255,'+fl+')';x.fillRect(0,0,W,H)}
      if(s.txt){var cs=W*.1,lc=words(s.txt,'900 '+cs+'px "'+FB+'"',W-90).slice(0,3);popText(lc,cs,H*.57,tl,.12,.16,hlWords({title:s.txt}),cs*1.25)}
    }else{
      x.fillStyle=ac.c;x.fillRect(0,0,W,H);
      var m2=media[s.i],src=m2&&m2.el,r=W*.24,cx=W/2,cy=H*.3,pop=easeBack(tl/.4);
      if(src){x.save();x.translate(cx,cy);x.scale(pop,pop);x.rotate(-0.06*(1-easeOut(tl/.5)));x.fillStyle='#111014';rr(x,-r+10,-r+10,r*2,r*2,28);x.fill();rr(x,-r,-r,r*2,r*2,28);x.clip();smart(x,src,-r,-r,r*2,r*2,1,s.i);x.restore();x.lineWidth=6;x.strokeStyle='#111014';x.save();x.translate(cx,cy);x.scale(pop,pop);rr(x,-r,-r,r*2,r*2,28);x.stroke();x.restore()}
      var bs=easeBack((tl-.25)/.3);if(bs>0){x.save();x.translate(W/2,H*.53);x.scale(bs,bs);bookmark(x,0,0,W*.07,ac.ink==='#fff'?'#fff':'#111014');x.restore()}
      var os=W*.1;x.font='900 '+os+'px "'+FB+'"';var lo=[];String(o.outro||'').split('\n').forEach(function(seg){wrap(x,seg,W-90).forEach(function(l){lo.push(l)})});lo=lo.slice(0,3);
      lo.forEach(function(l,k){var a=easeOut((tl-.4-k*.15)/.25);if(a<=0)return;x.save();x.globalAlpha=a;x.textAlign='center';x.fillStyle=ac.ink==='#fff'?'#fff':'#111014';x.fillText(l,W/2,H*.66+k*os*1.25+(1-a)*30);x.restore()});
      x.textAlign='left';
      var lp=(tl-(s.d-.35))/.35;if(lp>0){x.save();x.globalAlpha=Math.min(1,lp);var hm=media[o.hookI||0];if(hm&&hm.el)smart(x,hm.el,0,0,W,H,1.28,o.hookI||0);x.fillStyle='rgba(0,0,0,.34)';x.fillRect(0,0,W,H);x.restore()}
    }
    /* 위쪽 진행 막대 */
    x.fillStyle='rgba(255,255,255,.28)';x.fillRect(0,0,W,7);x.fillStyle=ac.c;x.fillRect(0,0,W*Math.min(1,t/total),7);
    if(CFG.MARK!==false&&CFG.MARK_TEXT){x.font='600 20px "'+FB+'"';x.fillStyle=s.t==='outro'&&ac.ink!=='#fff'?'rgba(17,16,20,.5)':'rgba(255,255,255,.6)';x.textAlign='right';x.fillText(CFG.MARK_TEXT,W-28,H-30);x.textAlign='left'}
  }
  /* ---- 고급 릴스: 명조 자막이 한 단어씩 부드럽게 떠오름, 느린 줌, 장면 사이 부드러운 전환, 카드와 같은 마무리 ---- */
  function fadeWords(lines,font,size,X,cy,tl,start,gap,align,lineH,col){
    x.font=font;var idx=0,y0=cy-(lines.length-1)*lineH/2;
    lines.forEach(function(ws,li){var spw=x.measureText(' ').width,tw=ws.reduce(function(a,w){return a+x.measureText(w).width},0)+spw*(ws.length-1),sx=align==='center'?X-tw/2:X,y=y0+li*lineH;
      ws.forEach(function(w){var ts=tl-(start+idx*gap);idx++;var ww=x.measureText(w).width;if(ts>0){var a=easeOut(Math.min(1,ts/.45));x.save();x.globalAlpha=a;x.textAlign='left';x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=col?0:18;x.fillStyle=col||'#fff';x.fillText(w,sx,y+(1-a)*size*.35);x.restore()}sx+=ww+spw})});
  }
  function kb(i,z,dir){var m=media[i],src=m&&m.el;x.fillStyle='#000';x.fillRect(0,0,W,H);if(!src)return;x.save();x.translate(W/2+dir*W*.2*(z-1),H/2);x.scale(z,z);x.translate(-W/2,-H/2);smart(x,src,0,0,W,H,1,i);x.restore()}
  function shade(top){var g=x.createLinearGradient(0,H*.45,0,H);g.addColorStop(0,'rgba(8,7,6,0)');g.addColorStop(1,'rgba(8,7,6,.72)');x.fillStyle=g;x.fillRect(0,0,W,H);if(top){var g2=x.createLinearGradient(0,0,0,H*.18);g2.addColorStop(0,'rgba(8,7,6,.35)');g2.addColorStop(1,'rgba(8,7,6,0)');x.fillStyle=g2;x.fillRect(0,0,W,H*.18)}}
  function sp2(v){try{x.letterSpacing=v}catch(e){}}
  function drawReelPrem(s,p,tl,t,k){
    var SF='"'+SERIFK+'"',SB='"'+FB+'"',pal=o.pal,place=o.place||'';
    if(s.t==='hook'){
      kb(s.i,1.04+0.07*p,1);shade(true);x.fillStyle='rgba(8,7,6,.2)';x.fillRect(0,0,W,H);
      var a0=easeOut(Math.min(1,tl/.5));x.save();x.globalAlpha=a0;x.font='500 '+Math.round(W*.026)+'px '+SB;sp2('6px');x.fillStyle='rgba(255,255,255,.9)';x.textAlign='center';if(place)x.fillText(place.slice(0,22),W/2,H*.36);sp2('0px');
      x.fillStyle=pal.dark;x.fillRect(W/2-24,H*.38,48*a0,2);x.restore();
      var hs=W*.1,ln=words(o.hook,'700 '+hs+'px '+SF,W-100);if(ln.length>3){hs=W*.08;ln=words(o.hook,'700 '+hs+'px '+SF,W-100).slice(0,4)}
      fadeWords(ln,'700 '+hs+'px '+SF,hs,W/2,H*.48,tl,.25,.12,'center',hs*1.34);
    }else if(s.t==='clip'){
      var dir=s.i%2?-1:1;kb(s.i,1.0+0.08*p,dir);
      var prev=segs[k-1];if(prev&&tl<.4){x.save();x.globalAlpha=1-easeOut(tl/.4);if(prev.t==='clip')kb(prev.i,1.08,prev.i%2?-1:1);else kb(prev.i,1.11,1);x.restore()}
      shade(false);
      if(s.txt){var cs=W*.084,lc=words(s.txt,'700 '+cs+'px '+SF,W-110).slice(0,2),cy=H*.8-(lc.length-1)*cs*.6,ly=cy-cs*(lc.length>1?1.95:1.3);
        var a1=easeOut(Math.min(1,tl/.4));x.save();x.globalAlpha=a1;x.fillStyle=pal.dark;x.fillRect(60,ly,40,2);x.font='500 '+Math.round(W*.026)+'px '+SF;x.fillText(String(s.i+1).padStart(2,'0')+' / '+String(media.length).padStart(2,'0'),112,ly+8);x.restore();
        fadeWords(lc,'700 '+cs+'px '+SF,cs,60,cy,tl,.15,.09,'left',cs*1.36)}
    }else{
      var tp=o.tpl,BG={edit:'#F3EEE6',mini:'#FFFFFF',film:'#EAE0CE',full:'#12100E'}[tp]||'#F3EEE6',dark=tp==='full',INK=dark?'#fff':'#1E1B17';
      x.fillStyle=BG;x.fillRect(0,0,W,H);
      var n=Math.min(3,media.length),tw=W*.25,th=tw*1.25,gp=W*.025,tx=(W-(n*tw+(n-1)*gp))/2;
      for(var j=0;j<n;j++){var a2=easeOut(Math.min(1,(tl-j*.12)/.45));if(a2<=0)continue;x.save();x.globalAlpha=a2;var yy=H*.2+(1-a2)*30;x.fillStyle='#ddd';x.fillRect(tx+j*(tw+gp),yy,tw,th);var sj=srcOf(j);if(sj)smart(x,sj,tx+j*(tw+gp),yy,tw,th,1,j);x.restore()}
      var a3=easeOut(Math.min(1,(tl-.35)/.4));if(a3>0){x.save();x.globalAlpha=a3;x.strokeStyle=dark?pal.dark:pal.light;x.lineWidth=3;x.lineJoin='round';var bx=W/2,by=H*.56,bs=W*.034;x.beginPath();x.moveTo(bx-bs*.5,by-bs*.66);x.lineTo(bx+bs*.5,by-bs*.66);x.lineTo(bx+bs*.5,by+bs*.66);x.lineTo(bx,by+bs*.3);x.lineTo(bx-bs*.5,by+bs*.66);x.closePath();x.stroke();x.restore()}
      var os=W*.072,lo=words(o.outro,'700 '+os+'px '+SF,W-140).slice(0,3);fadeWords(lo,'700 '+os+'px '+SF,os,W/2,H*.66+(lo.length-1)*os*.67,tl,.45,.09,'center',os*1.34,INK);
      if(place){var a4=easeOut(Math.min(1,(tl-.9)/.4));if(a4>0){x.save();x.globalAlpha=a4;x.font='500 '+Math.round(W*.026)+'px '+SB;sp2('6px');x.fillStyle=dark?pal.dark:pal.light;x.textAlign='center';x.fillText(place.slice(0,24),W/2,H*.66+lo.length*os*1.34+30);sp2('0px');x.restore()}}
      x.textAlign='left';
      var lp=(tl-(s.d-.45))/.45;if(lp>0){x.save();x.globalAlpha=Math.min(1,lp);kb(o.hookI||0,1.04,1);shade(true);x.fillStyle='rgba(8,7,6,.2)';x.fillRect(0,0,W,H);x.restore()}
    }
    var onLight=s.t==='outro'&&o.tpl!=='full';
    x.fillStyle=onLight?'rgba(0,0,0,.1)':'rgba(255,255,255,.25)';x.fillRect(0,0,W,3);x.fillStyle=onLight?pal.light:pal.dark;x.fillRect(0,0,W*Math.min(1,t/total),3);
    if(CFG.MARK!==false&&CFG.MARK_TEXT){x.font='500 18px '+SB;x.fillStyle=onLight?'rgba(17,16,20,.45)':'rgba(255,255,255,.55)';x.textAlign='right';x.fillText(CFG.MARK_TEXT,W-28,H-30);x.textAlign='left'}
  }
  /* ---- 유튜브 가로(기존 방식 유지) ---- */
  function drawLand(s,p){
    x.fillStyle='#000';x.fillRect(0,0,W,H);
    var m=media[s.i],src=m&&m.el;
    if(s.t==='clip'&&src){var z=m.kind==='image'?1.0+0.06*p:1.0;smart(x,src,0,0,W,H,z,s.i)}
    else if(src){smart(x,src,0,0,W,H,1.12,s.i);x.fillStyle='rgba(0,0,0,.45)';x.fillRect(0,0,W,H)}
    if(s.t==='hook'){
      x.textAlign='center';x.fillStyle='#fff';x.font=FDW+'76px "'+FD+'"';
      var ls=wrap(x,o.hook,W-240).slice(0,3),y0=H/2-(ls.length-1)*46;
      x.globalAlpha=Math.min(1,p*4);ls.forEach(function(l,i){stroke(l,W/2,y0+i*92)});x.globalAlpha=1;x.textAlign='left';
    }else if(s.t==='outro'){
      x.textAlign='center';x.fillStyle='#fff';x.font=FDW+'60px "'+FD+'"';
      var lo=wrap(x,o.outro,W-260).slice(0,3),yo=H/2-(lo.length-1)*38;
      lo.forEach(function(l,i){stroke(l,W/2,yo+i*78)});x.textAlign='left';
    }else if(s.txt){
      x.font='900 46px "'+FB+'"';var tl=wrap(x,s.txt,W-320).slice(0,2);
      var a=Math.min(1,p*6),sc=0.92+0.08*a,by=H-70-(tl.length-1)*62;
      x.save();x.globalAlpha=a;x.translate(W/2,by);x.scale(sc,sc);x.textAlign='center';
      tl.forEach(function(l,i){var w=x.measureText(l).width+44,yy=i*62;x.fillStyle='rgba(0,0,0,.72)';rr(x,-w/2,yy-46,w,60,14);x.fill();x.fillStyle='#fff';x.fillText(l,0,yy)});
      x.restore();x.textAlign='left';
    }
    if(CFG.MARK!==false&&CFG.MARK_TEXT){x.font='500 20px "'+FB+'"';x.fillStyle='rgba(255,255,255,.5)';x.textAlign='right';x.fillText(CFG.MARK_TEXT,W-28,36);x.textAlign='left'}
  }
  function stroke(t,X,Y){x.lineWidth=10;x.strokeStyle='rgba(0,0,0,.55)';x.lineJoin='round';x.strokeText(t,X,Y);x.fillStyle='#fff';x.fillText(t,X,Y)}
  return st;
}
function showVideo(box,cv,blob){var old=box.querySelector('video');if(old)old.remove();var v=document.createElement('video');v.src=URL.createObjectURL(blob);v.controls=true;v.playsInline=true;v.loop=true;v.muted=true;cv.classList.add('hide');box.insertBefore(v,box.firstChild);v.play().catch(function(){})}
var reelJob=null;
function renderReel(){
  if(reelJob)reelJob.stop=true;reelBlob=null;$('#saveReel').disabled=true;$('#shareReel').disabled=true;
  var box=$('#reelBox'),old=box.querySelector('video');if(old)old.remove();
  var cv=$('#reelCv');cv.classList.remove('hide');var rl=result.reel||{};if(hqWait){reelJob=null;$('#reelMsg').textContent=T('reelMaking');$('#reelBar').style.width='0%';return}
  var tp=curTpl(),pt=['edit','mini','full','film'].indexOf(tp)>=0;
  reelJob=makeVideo({tpl:pt?tp:'',pal:premPal(tp,srcOf(0)||document.createElement('canvas')),place:($('#place').value||'').trim(),cv:cv,bar:$('#reelBar'),msg:$('#reelMsg'),lines:rl.lines||[],hook:rl.hook||result.title,outro:rl.outro||T('outro'),
    done:function(b,ext,total){reelBlob=b;reelExt=ext;showVideo(box,cv,b);$('#reelMsg').textContent=T('reelDone',{s:Math.round(total)});$('#saveReel').disabled=false;$('#shareReel').disabled=false}});
}

/* ---------- 유튜브: 썸네일 1280x720 · 가로 영상 · 제목/설명/태그 ---------- */
var ytBlob=null,ytExt='mp4',ytJob=null,thumbBlob=null;
function ytData(){var y=result.yt||{};return {title:y.title||result.title||'',shorts:y.shorts_title||'',desc:y.desc||'',tags:y.tags||result.tags||[],thumb:y.thumb||(result.reel||{}).hook||result.title||'',sub:y.thumb_sub||'',n:y.n||1,lines:(y.lines&&y.lines.some(Boolean))?y.lines:((result.reel||{}).lines||[])}}
function renderYt(){
  var y=ytData();
  $('#ytTitle').textContent=y.title;$('#ytShorts').textContent=y.shorts;$('#ytDesc').textContent=y.desc;$('#ytTags').textContent=y.tags.join(', ');
  $('#ytShortsBox').classList.toggle('hide',!y.shorts);
  renderThumb(y);
  ytBlob=null;$('#saveYt').disabled=true;$('#shareYt').disabled=true;$('#makeYt').classList.remove('hide');
  var box=$('#ytBox'),old=box.querySelector('video');if(old)old.remove();$('#ytCv').classList.add('hide');$('#ytBarW').classList.add('hide');$('#ytMsg').textContent=T('ytLongHint');
}
function renderThumb(y){
  if(thumbStyle==='clean')return renderThumbClean(y);
  var c=$('#thumbCv'),x=c.getContext('2d'),W=c.width,H=c.height,pi=Math.max(0,Math.min(media.length-1,(y.n||1)-1)),src=srcOf(pi);
  x.fillStyle='#17130f';x.fillRect(0,0,W,H);if(src)smart(x,src,0,0,W,H,1.0,pi);
  var g=x.createLinearGradient(0,0,W*.75,0);g.addColorStop(0,'rgba(0,0,0,.78)');g.addColorStop(.55,'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
  var gb=x.createLinearGradient(0,H*.55,0,H);gb.addColorStop(0,'rgba(0,0,0,0)');gb.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=gb;x.fillRect(0,0,W,H);
  var size=132;x.font=FDW+size+'px "'+FD+'"';var ls=wrap(x,y.thumb,W*0.62).slice(0,3);
  while(size>84&&ls.some(function(l){return x.measureText(l).width>W*0.62})){size-=8;x.font=FDW+size+'px "'+FD+'"';ls=wrap(x,y.thumb,W*0.62).slice(0,3)}
  if(ls.length>1){var bw=x.measureText(y.thumb).width/ls.length*1.12,l2=wrap(x,y.thumb,bw);if(l2.length===ls.length)ls=l2}
  var lh=size*1.12,top=H/2-(ls.length*lh)/2+size*0.8-(y.sub?36:0);
  x.lineJoin='round';
  ls.forEach(function(l,i){var yy=top+i*lh;x.lineWidth=size*0.16;x.strokeStyle='#000';x.strokeText(l,64,yy);x.fillStyle=i===ls.length-1?'#ffd23f':'#fff';x.fillText(l,64,yy)});
  if(y.sub){x.font='800 42px "'+FB+'"';var tw=x.measureText(y.sub).width+48,sy=top+(ls.length-1)*lh+48;x.fillStyle='#e9cf8f';rr(x,64,sy,tw,68,34);x.fill();x.fillStyle='#14110a';x.fillText(y.sub,88,sy+48)}
  c.toBlob(function(b){thumbBlob=b},'image/jpeg',0.92);
}
function renderThumbClean(y){
  var c=$('#thumbCv'),x=c.getContext('2d'),W=c.width,H=c.height,pi=Math.max(0,Math.min(media.length-1,(y.n||1)-1)),src=srcOf(pi),band=230;
  x.fillStyle='#121117';x.fillRect(0,0,W,H);if(src)smart(x,src,0,0,W,H-band+60,1.0,pi);
  var g=x.createLinearGradient(0,H-band-90,0,H-band+60);g.addColorStop(0,'rgba(18,17,23,0)');g.addColorStop(1,'#121117');x.fillStyle=g;x.fillRect(0,H-band-90,W,150);
  x.fillStyle='#121117';x.fillRect(0,H-band+60,W,band);
  var size=88;x.font='800 '+size+'px "'+FB+'"';while(size>56&&x.measureText(y.thumb).width>W-150){size-=4;x.font='800 '+size+'px "'+FB+'"'}
  x.fillStyle='#fff';x.fillText(y.thumb,72,H-70);
  starPath(x,86,H-70-size-26,14);x.fillStyle='#e9cf8f';x.fill();
  if(y.sub){x.font='700 32px "'+FB+'"';x.fillStyle='#e9cf8f';x.fillText(y.sub,112,H-70-size-14)}
  c.toBlob(function(b){thumbBlob=b},'image/jpeg',0.92);
}
$$('#thumbStyles .sty').forEach(function(b){b.classList.toggle('on',b.dataset.s===thumbStyle);b.onclick=function(){thumbStyle=b.dataset.s;localStorage.setItem('ws_thumb',thumbStyle);$$('#thumbStyles .sty').forEach(function(z){z.classList.toggle('on',z===b)});if(result)renderThumb(ytData())}});
$('#makeYt').onclick=function(){
  $('#makeYt').classList.add('hide');var y=ytData(),cv=$('#ytCv'),box=$('#ytBox');cv.classList.remove('hide');$('#ytBarW').classList.remove('hide');
  if(ytJob)ytJob.stop=true;
  ytJob=makeVideo({cv:cv,bar:$('#ytBar'),msg:$('#ytMsg'),lines:y.lines,hook:y.thumb,outro:(result.reel||{}).outro||T('outro'),hookI:Math.max(0,(y.n||1)-1),
    done:function(b,ext,total){ytBlob=b;ytExt=ext;showVideo(box,cv,b);$('#ytMsg').textContent=T('ytDone',{s:Math.round(total)});$('#saveYt').disabled=false;$('#shareYt').disabled=false;$('#makeYt').classList.remove('hide')}});
};
$('#saveThumb').onclick=function(){if(!thumbBlob)return;var f=new File([thumbBlob],'thumbnail.jpg',{type:'image/jpeg'});if(NATIVE){nativeFiles([f],'save');return}dl(f,f.name);toast(T('saved'))};
$('#saveYt').onclick=function(){if(ytBlob){dl(new File([ytBlob],'youtube.'+ytExt,{type:ytBlob.type}),'youtube.'+ytExt);toast(T('saved'))}};
$('#shareYt').onclick=function(){if(ytBlob)shareFiles([new File([ytBlob],'youtube.'+ytExt,{type:ytBlob.type})],ytData().title,'yt')};
$('#copyYtTitle').onclick=function(){copyText(ytData().title)};
$('#copyYtShorts').onclick=function(){copyText(ytData().shorts)};
$('#copyYtDesc').onclick=function(){copyText(ytData().desc)};
$('#copyYtTags').onclick=function(){copyText(ytData().tags.join(', '))};
function reelFile(){return new File([reelBlob],'reel.'+reelExt,{type:reelBlob.type})}
$('#saveReel').onclick=function(){if(reelBlob){dl(reelFile(),'reel.'+reelExt);toast(T('saved'))}};
$('#shareReel').onclick=function(){if(reelBlob)shareFiles([reelFile()],$('#capIg').textContent,'ig')};
$('#remakeReel').onclick=function(){renderReel()};

/* ---------- 이용권 ---------- */
function openShop(){
  $('#vMake').classList.add('hide');$('#vResult').classList.add('hide');$('#vShop').classList.remove('hide');
  $('#stickyMake').classList.add('hide');$('#stickyRes').classList.add('hide');
  var ps=NATIVE?[]:(LANG==='ko'?(CFG.PLANS||[]):intlPlans());var sn=document.querySelector('[data-i=shopNote]');if(sn)sn.classList.toggle('hide',NATIVE);
  $('#plans').innerHTML=ps.length?ps.map(function(p,i){return '<div class="plan'+(p.best?' best':'')+'"><div>'+(p.best?'<span class="bestTag">'+T('planBest')+'</span>':'')+'<b>'+esc(p.name)+'</b><small>'+esc(p.desc)+'</small></div><button class="btn" style="width:auto;padding:11px 16px;font-size:15px" data-k="'+i+'">'+esc(p.price)+'</button></div>'}).join(''):'<p class="hint">'+T(NATIVE?'shopApp':'shopSoon')+'</p>';
  $$('#plans [data-k]').forEach(function(b){b.onclick=function(){var p=ps[+b.dataset.k];if(!p)return;if(p.amount)return payPlan(p);if(p.rc)return payIntl(p);if(p.url)location.href=p.url.replace('{uid}',encodeURIComponent(ownerId()))}});
}
$('#credit').onclick=openShop;$('#myBtn').onclick=openMy;

/* ---------- 내 정보(마이페이지): 남은 횟수·구독·결제 내역·개인정보 ---------- */
function fmtD(t,hm){if(!t)return '';var d=new Date(t),p=function(x){return ('0'+x).slice(-2)};return d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate()+(hm?' '+p(d.getHours())+':'+p(d.getMinutes()):'')}
function planLabel(id){var p=(CFG.PLANS||[]).filter(function(x){return x.id===id})[0];if(LANG==='ko'&&p)return p.name;var q=(CFG.PLANS_INTL||[]).filter(function(x){return x.id===id})[0];return q?T(q.sub?'planSubName':'planName',{n:q.n}):id}
function nextPay(day){var d=new Date(),y=d.getFullYear(),m=d.getMonth(),last=function(y,m){return new Date(y,m+1,0).getDate()},dd=function(y,m){return Math.min(day>28?31:day,last(y,m))};if(d.getDate()>=dd(y,m)){m++;if(m>11){m=0;y++}}return new Date(y,m,dd(y,m)).getTime()}
function money(v){v=String(v||'');return /^\d+$/.test(v)?Number(v).toLocaleString('ko-KR')+(LANG==='ko'?'원':' KRW'):v}
function openMy(){$('#mp').classList.remove('hide');document.body.style.overflow='hidden';if(!TOK||DEMO)return drawGuest();$('#mpBody').innerHTML='<p class="hint" style="text-align:center;padding:30px 0">'+T('ibxLoading')+'</p>';
  api('myInfo',{}).then(drawMy).catch(function(e){$('#mpBody').innerHTML='<p class="hint">'+esc(e.message||T('fail'))+'</p>'})}
function closeMy(){$('#mp').classList.add('hide');document.body.style.overflow=''}
$('#mpClose').onclick=closeMy;
function myOut(msg){localStorage.removeItem('ws_cur');localStorage.removeItem('ws_tab');setLogin(null);closeMy();api('credits',{}).then(function(j){setCredit(j.credits)}).catch(function(){});refreshCount();toast(T(msg))}
function helpBox(){return '<div class="box"><h4>'+T('mpHelp')+'</h4><ul class="lk">'+
  '<li data-act="ibx">'+T('mpGoWorks')+'<span>›</span></li>'+
  '<li data-go="https://sumandshim.com/wannastar-refunds/">'+T('mpRefundPol')+'<span>›</span></li>'+
  '<li data-go="/terms.html">'+T('mpTerms')+'<span>›</span></li>'+
  '<li data-go="https://sumandshim.com/wannastar-privacy/">'+T('mpPolicy')+'<span>›</span></li>'+
  '<li data-act="mail">'+T('mpAsk')+'<span>support@sumandshim.com ›</span></li></ul></div>'}
function bindHelp(){
  $$('#mpBody [data-go]').forEach(function(x){x.onclick=function(){window.open(x.dataset.go,'_blank')}});
  $$('#mpBody [data-act]').forEach(function(x){x.onclick=function(){var a=x.dataset.act;if(a==='ibx'){closeMy();openIbx()}else if(a==='mail'){location.href='mailto:support@sumandshim.com?subject='+encodeURIComponent(T('mpAskSubj'))}else if(a==='login'){closeMy();openIbx()}else if(a==='shop'){closeMy();openShop()}}});
}
function drawGuest(){
  var h='<div class="acc"><p class="k">'+T('mpGuestK')+'</p><p class="n" style="font-size:24px;margin:6px 0 8px">'+T('mpGuestT')+'</p><p class="br">'+T('mpGuestS')+'</p><button data-act="login">'+T('mpLogin')+'</button></div>';
  if(!NATIVE)h+='<div class="box"><ul class="lk"><li data-act="shop">'+T('mpBuy')+'<span>›</span></li></ul></div>';
  h+=helpBox();
  $('#mpBody').innerHTML=h;bindHelp();
}
function drawMy(j){
  setCredit(j.left);
  var h='<div class="acc"><p class="em"><span>'+esc(j.email)+'</span></p><p class="k">'+T('mpLeft')+'</p><p class="n">'+j.left+'<small>'+T('mpTimes')+'</small></p><p class="br">'+T('mpSplit',{f:j.free,p:j.paid})+'</p>'+(NATIVE?'':'<button id="mpBuy">✦ '+T('mpBuy')+'</button>')+'</div>';
  var subs=(j.subs||[]).filter(function(s){return s.state!=='해지'||s.end>Date.now()-864e5*40});
  h+='<div class="box"><h4>'+T('mpSub')+'</h4>';
  if(!subs.length)h+='<p class="empty">'+T('mpNoSub')+'</p>';
  subs.forEach(function(s){
    var on=s.state==='이용 중',wait=s.state==='해지요청';
    h+='<h4 style="margin-top:4px"><span class="sub1" style="margin:0">'+esc(planLabel(s.plan))+'</span><span class="badge'+(on?'':wait?' wait':' off')+'">'+(on?'● '+T('mpOn'):wait?T('mpWait'):T('mpOff'))+'</span></h4>';
    h+='<p class="sub2">'+(on?T('mpSubInfo',{d:s.day>28?T('mpLastDay'):s.day,p:money(s.price),next:fmtD(nextPay(s.day))}):wait?T('mpWaitInfo'):T('mpOffInfo',{d:fmtD(s.end)}))+'</p>';
    if(on&&(s.via==='apple'||s.via==='google'))h+='<p class="sub2">'+T('mpStoreSub')+'</p>';
    else if(on)h+='<div class="row2"><button data-cancel="'+esc(s.no)+'">'+T('mpCancel')+'</button></div>';
  });
  h+='</div><div class="box"><h4>'+T('mpPays')+'</h4>';
  if(!(j.pays||[]).length)h+='<p class="empty">'+T('mpNoPay')+'</p>';
  else{h+='<ul class="hist">';(j.pays||[]).forEach(function(p){var c=p.state==='취소';var RF=(!c&&p.id&&!/^(paddle|apple|google)$/.test(p.via)?'<div class="rfr">'+(p.rq?'<span class="rqs">'+T('rfState',{s:p.rq})+'</span>':'<button data-rf="'+esc(p.id)+'" data-pl="'+esc(planLabel(p.plan))+'" data-pr="'+esc(money(p.price))+'">'+T('rfBtn')+'</button>')+'</div>':'');h+='<li><div><b>'+esc(planLabel(p.plan))+(p.sub?' · '+T('mpAuto'):'')+'</b><small>'+fmtD(p.t,1)+(p.via?' · '+T('pv_'+p.via):'')+(p.no?' · '+T('mpNo')+' '+esc(p.no):'')+'</small>'+RF+'</div><div class="r"><span class="'+(c?'minus':'plus')+'">'+(p.n>0?'+':'')+p.n+T('mpTimes')+'</span><small>'+(c?T('mpRefund')+' ':'')+esc(money(p.price))+'</small></div></li>'});h+='</ul>'}
  h+='</div><div class="box"><h4>'+T('mpPriv')+'</h4><ul class="hist">';
  h+='<li><div><b>'+T('mpEmail')+'</b><small>'+esc(j.email)+(j.joined?' · '+T('mpJoined',{d:fmtD(j.joined)}):'')+'</small></div></li>';
  h+='<li><div><b>'+T('mpWorks')+'</b><small>'+T('mpWorksInfo',{n:j.works})+'</small></div></li>';
  h+='</ul><div class="row2" style="margin-top:12px"><button id="mpOut">'+T('logout')+'</button><button id="mpDel" class="danger">'+T('mpDel')+'</button></div></div>';
  h=h.replace('<div class="box"><h4>'+T('mpPriv')+'</h4>',helpBox()+'<div class="box"><h4>'+T('mpPriv')+'</h4>');
  h+='<p class="foot">'+T('mpFoot')+'</p>';
  h+='<p class="biz">상호 에이프릴숨(Aprilsoom) · 대표 양수임 · 사업자등록번호 121-66-64646 · 통신판매업 신고 제2026-부산수영-0558호<br>부산광역시 수영구 광안로16번길 52, 403호(광안동, 태경더클래스센텀) · 문의 support@sumandshim.com</p>';
  $('#mpBody').innerHTML=h;
  if($('#mpBuy'))$('#mpBuy').onclick=function(){closeMy();openShop()};
  bindHelp();
  $$('#mpBody [data-rf]').forEach(function(x){x.onclick=function(){refundSheet(x.dataset)}});
  $$('#mpBody [data-cancel]').forEach(function(x){x.onclick=function(){if(!confirm(T('mpCancelQ')))return;x.disabled=true;api('subCancel',{no:x.dataset.cancel}).then(function(r){toast(T(r.state==='해지'?'mpCancelDone':'mpCancelWait'));openMy()}).catch(function(e){x.disabled=false;toast(e.message||T('fail'))})}});
  $('#mpOut').onclick=function(){api('logout',{}).catch(function(){}).then(function(){myOut('mpOutDone')})};
  $('#mpDel').onclick=function(){if(!confirm(T('mpDelQ')))return;if(!confirm(T('mpDelQ2')))return;api('acctDelete',{}).then(function(){myOut('mpDelDone')}).catch(function(e){toast(e.message||T('fail'))})};
}

$('#backFromShop').onclick=function(){$('#vShop').classList.add('hide');if(result){$('#vResult').classList.remove('hide');$('#stickyRes').classList.remove('hide')}else{$('#vMake').classList.remove('hide');$('#stickyMake').classList.remove('hide')}};

/* ---------- 계정·내 작업함 ---------- */
var TOK=localStorage.getItem('ws_tok')||'',ACCT=null,curWork='',ibxStep='email',ibxEmail='';
try{ACCT=JSON.parse(localStorage.getItem('ws_acct')||'null')}catch(e){}
function ownerId(){return ACCT&&ACCT.id||uid()}
function setLogin(tok,acct){TOK=tok||'';ACCT=acct||null;if(TOK){localStorage.setItem('ws_tok',TOK);localStorage.setItem('ws_acct',JSON.stringify(ACCT))}else{localStorage.removeItem('ws_tok');localStorage.removeItem('ws_acct')}$('#loginNudge').classList.toggle('hide',!!TOK||DEMO)}
function b64Of(blob){return toB64(blob)}
function jpegOf(el,max,q){var w=el.naturalWidth||el.videoWidth||el.width,h=el.naturalHeight||el.videoHeight||el.height;if(!w||!h)return null;var s=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(el,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q).split(',')[1]}
function showSaved(on){$('#savedBar').classList.toggle('hide',!on)}
function refreshCount(){if(DEMO)return;api('workList',{}).then(function(j){var n=(j.works||[]).length,d=$('#ibxN');d.textContent=n;d.classList.toggle('hide',!n);if(!$('#ibx').classList.contains('hide'))drawList(j.works||[])}).catch(function(){})}
/* 만든 직후: 화질 좋은 사진·영상·썸네일을 하나씩 덧붙여 보관 */
function uploadHQ(id){
  var i=0,ms=media.slice();
  function next(){
    if(i>=ms.length)return thumb();
    var m=ms[i],k=i++;
    var src0=m.raw||m.el,p=m.kind==='image'?(src0?Promise.resolve({type:'image/jpeg',b64:jpegOf(src0,1600,.86)}):Promise.resolve(null))
      :(m.file&&m.file.size<=28*1024*1024?b64Of(m.file).then(function(b){var t=(m.file.type||'').split(';')[0];if(!/^video\/(mp4|webm|quicktime)$/.test(t))t='video/mp4';return{type:t,b64:b}}):Promise.resolve(null));
    return p.then(function(d){if(d&&d.b64)return api('workPut',{id:id,i:k,kind:'m',type:d.type,b64:d.b64})}).catch(function(){}).then(next);
  }
  function thumb(){
    var tries=0;return new Promise(function(res){(function w(){if(cardBlobs[0]||tries++>20)res();else setTimeout(w,700)})()}).then(function(){
      if(cardBlobs[0]){return new Promise(function(r){var im=new Image();im.onload=function(){r(jpegOf(im,220,.72))};im.onerror=function(){r(null)};im.src=URL.createObjectURL(cardBlobs[0])})}
      var m0=media[0],s0=m0&&(m0.raw||m0.el);return s0?jpegOf(s0,220,.72):null;
    }).then(function(b){if(b)return api('workPut',{id:id,kind:'thumb',b64:b})}).catch(function(){}).then(refreshCount);
  }
  return next();
}
function openIbx(){$('#ibx').classList.remove('hide');document.body.style.overflow='hidden';drawLogin();$('#ibxList').innerHTML='<p class="hint" style="text-align:center;padding:30px 0">'+T('ibxLoading')+'</p>';
  api('workList',{}).then(function(j){drawList(j.works||[])}).catch(function(){$('#ibxList').innerHTML='<p class="hint">'+T('fail')+'</p>'})}
function closeIbx(){$('#ibx').classList.add('hide');document.body.style.overflow=''}
function drawLogin(){
  var b=$('#ibxLogin');
  if(TOK){b.innerHTML='<div class="acct"><span>'+T('ibxAs',{e:esc(ACCT&&ACCT.email||'')})+'</span><button id="ibxMy">'+T('mpH')+'</button><button id="ibxOut">'+T('logout')+'</button></div>';
    $('#ibxMy').onclick=function(){closeIbx();openMy()};$('#ibxOut').onclick=function(){api('logout',{}).catch(function(){}).then(function(){localStorage.removeItem('ws_cur');localStorage.removeItem('ws_tab');setLogin(null);drawLogin();api('credits',{}).then(function(j){setCredit(j.credits)});refreshCount();openIbx()})};return}
  var gok=ibxStep==='email'&&gCan();
  b.innerHTML='<div class="lgc"><b>'+T('lgH')+'</b><p>'+T(gok?'lgSg':'lgS')+'</p>'+
    (gok?'<div id="gBtn" class="gbtn"></div><div class="lgor"><span>'+T('lgOr')+'</span></div>':'')+
    (ibxStep==='email'?'<input class="t" id="lgEmail" type="email" inputmode="email" autocomplete="email" placeholder="me@example.com" value="'+esc(ibxEmail)+'"><button class="btn" id="lgSend">'+T('lgSend')+'</button>'
     :'<p class="hint">'+T('lgSent',{e:esc(ibxEmail)})+'</p><input class="t code" id="lgCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"><button class="btn" id="lgGo">'+T('lgGo')+'</button><button class="lnk" id="lgBack">'+T('lgBack')+'</button>')+
    '<ul><li>'+T('lgB1')+'</li><li>'+T('lgB2')+'</li></ul><a class="lgpv" href="https://sumandshim.com/wannastar-privacy/" target="_blank" rel="noopener">'+T('privacy')+'</a></div>';
  if(gok)gRender();
  if(ibxStep==='email'){$('#lgSend').onclick=function(){var e=$('#lgEmail').value.trim();if(!e)return;var bt=this;bt.disabled=true;api('loginStart',{email:e,lang:LANG}).then(function(){ibxEmail=e;ibxStep='code';drawLogin();setTimeout(function(){var c=$('#lgCode');if(c)c.focus()},50)}).catch(function(er){bt.disabled=false;toast(er.message||T('fail'))})}}
  else{$('#lgBack').onclick=function(){ibxStep='email';drawLogin()};
    $('#lgGo').onclick=function(){var c=$('#lgCode').value.replace(/\D/g,'');if(c.length!==6)return;var bt=this;bt.disabled=true;bt.textContent=T('ibxLoading');
      api('loginVerify',{email:ibxEmail,code:c}).then(loginOk).catch(function(er){bt.disabled=false;bt.textContent=T('lgGo');toast(er.message||T('fail'))})}}
}
function loginOk(j){setLogin(j.tok,j.acct);ibxStep='email';setCredit(j.credits);var mv=j.merged&&j.merged.works||0;toast(mv?T('lgMerged',{n:mv}):T('lgOk'));openIbx();refreshCount()}
/* 구글 로그인 (Google Identity Services 팝업). 앱 안 브라우저·휴대폰 앱 화면에선 구글이 막으므로 숨김 */
var GCID='1007800123012-l30f2bmqijqs6vtqcaoa4ugca10kf20k.apps.googleusercontent.com',gInit=false;
function gCan(){if(DEMO||NATIVE)return false;var u=navigator.userAgent||'';return !/KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|NAVER\(|Line\/|DaumApps|everytimeApp|; wv\)/i.test(u)}
function gRender(t){var el=$('#gBtn');if(!el)return;var g=window.google&&google.accounts&&google.accounts.id;
  if(!g){if((t||0)<40)setTimeout(function(){gRender((t||0)+1)},250);else{el.style.display='none';var o=$('.lgor');if(o)o.style.display='none'}return}
  if(!gInit){gInit=true;g.initialize({client_id:GCID,ux_mode:'popup',auto_select:false,cancel_on_tap_outside:true,callback:function(r){
    if(!r||!r.credential)return;toast(T('ibxLoading'));api('loginGoogle',{credential:r.credential}).then(loginOk).catch(function(er){toast(er.message||T('fail'))})}})}
  g.renderButton(el,{type:'standard',theme:'outline',size:'large',shape:'pill',text:'continue_with',logo_alignment:'center',width:Math.min(400,Math.max(220,el.clientWidth||300)),locale:LANG})}
function drawList(ws){
  var box=$('#ibxList');
  if(!ws.length){box.innerHTML='<div class="empty">'+T('ibxEmpty')+'</div>';return}
  box.innerHTML='<p class="ibxCnt">'+T('ibxN',{n:ws.length})+'</p>'+ws.map(function(w){var i=w.info||{},d=new Date(w.t);
    return '<button class="wk" data-id="'+esc(w.id)+'">'+(w.thumb?'<img src="data:image/jpeg;base64,'+w.thumb+'">':'<span class="ph0"></span>')+'<span class="wt"><b>'+esc(w.title||i.place||'')+'</b><small>'+(d.getMonth()+1)+'/'+d.getDate()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+'</small><span class="chp"><i>'+T('wkCards',{n:i.cards||0})+'</i><i>'+T('wkPics',{n:i.n||0})+'</i></span></span><span class="go">›</span></button>'}).join('');
  $$('#ibxList .wk').forEach(function(b){b.onclick=function(){openWork(b.dataset.id)}});
}
/* 작업 빨리 열기: 1) 이 기기에 보관된 원본이 있으면 바로(네트워크 없이) 2) 없으면 작은 사진으로 먼저 열고 원본은 뒤에서 받아 바꿔 끼움 */
var WC='ws-works-1',WCMAX=6;
function wcKey(id,k){return location.origin+'/__ws/'+id+'/'+k}
function wcPut(id,k,blob){if(!window.caches)return Promise.resolve();return caches.open(WC).then(function(c){return c.put(wcKey(id,k),new Response(blob))}).catch(function(){})}
function wcGet(id,k){if(!window.caches)return Promise.resolve(null);return caches.open(WC).then(function(c){return c.match(wcKey(id,k))}).then(function(r){return r?r.blob():null}).catch(function(){return null})}
function wcTouch(id){try{var a=JSON.parse(localStorage.getItem('ws_wc')||'[]').filter(function(x){return x!==id});a.unshift(id);var old=a.slice(WCMAX);a=a.slice(0,WCMAX);localStorage.setItem('ws_wc',JSON.stringify(a));
  if(old.length&&window.caches)caches.open(WC).then(function(c){return c.keys().then(function(ks){ks.forEach(function(q){if(old.some(function(o){return q.url.indexOf('/__ws/'+o+'/')>=0}))c['delete'](q)})})})}catch(e){}}
function wcSaveWork(id,meta,list){
  var ps=list.map(function(m,k){return m&&m.file?wcPut(id,'m'+k,m.file):Promise.resolve()});
  return Promise.all(ps).then(function(){return wcPut(id,'meta',new Blob([JSON.stringify(meta)],{type:'application/json'}))}).then(function(){wcTouch(id)});
}
function wcLoadWork(id){return wcGet(id,'meta').then(function(b){if(!b)return null;return b.text().then(function(t){var meta=JSON.parse(t),n=meta.n||0,ps=[];
  for(var k=0;k<n;k++)ps.push(wcGet(id,'m'+k));
  return Promise.all(ps).then(function(bs){if(!n||bs.some(function(x){return !x}))return null;return {meta:meta,blobs:bs}})})}).catch(function(){return null})}
function mkMedia(blob,kind,k){var f=new File([blob],(k+1)+(kind==='video'?'.mp4':'.jpg'),{type:blob.type||(kind==='video'?'video/mp4':'image/jpeg')}),m={file:f,kind:kind,url:URL.createObjectURL(f)};m.ready=loadEl(m);return m}
function b64Blob(b64,type){var bin=atob(b64),u8=new Uint8Array(bin.length);for(var z=0;z<bin.length;z++)u8[z]=bin.charCodeAt(z);return new Blob([u8],{type:type})}
function kindOf(kinds,k,b){return kinds[k]==='video'&&b&&/^video/.test(b.type)?'video':'image'}
function showWork(id,meta,list){
  var st=localStorage.getItem('ws_tab');
  media=list;drawThumbs();
  var o=meta.opts||{};var SG={use:'#segUse',tone:'#segTone',ad:'#segAd'};['use','tone','ad'].forEach(function(key){if(o[key]){opts[key]=o[key];$$(SG[key]+' button').forEach(function(b){b.classList.toggle('on',b.dataset.v===o[key])})}});
  $('#place').value=o.place||'';$('#memo').value=o.memo||'';
  return Promise.all(media.map(function(m){return m.ready})).then(function(){
    loading(false);curWork=id;localStorage.setItem('ws_cur',id);if(meta.result&&meta.result.week&&window.WSWEEK){result=null;WSWEEK.open(id,meta,media);showSaved(true);return}
    result=meta.result;cardBlobs=[];reelBlob=null;showResult();showSaved(true);if(st&&TABS.indexOf(st)>=0)tab(st)});
}
function openWork(id){
  closeIbx();if(typeof reelJob!=='undefined'&&reelJob)reelJob.stop=true;if(typeof ytJob!=='undefined'&&ytJob)ytJob.stop=true;hqWait=false;loading(true,T('wkOpenT'),T('wkOpenS'));
  wcLoadWork(id).then(function(c){
    if(c){var kinds=c.meta.kinds||[];return showWork(id,c.meta,c.blobs.map(function(b,k){return mkMedia(b,kindOf(kinds,k,b),k)})).then(function(){wcTouch(id)})}
    return api('workGet',{id:id}).then(function(j){
      var meta=j.meta,kinds=meta.kinds||[],n=(meta.low||[]).length,hq=j.hq||[],low=[];
      for(var k=0;k<n;k++)low.push(mkMedia(b64Blob(meta.low[k].split(',')[1],'image/jpeg'),'image',k));
      var keep={result:meta.result,opts:meta.opts,kinds:kinds,n:n};hqWait=hq.length>0;
      return showWork(id,meta,low).then(function(){
        /* 원본은 뒤에서 한꺼번에 받아 바꿔 끼우고, 이 기기에 보관(다음엔 바로 열림) */
        var got=[];for(var g=0;g<n;g++)got.push(hq.indexOf(g)>=0?api('workMedia',{id:id,i:g}).then(function(r){return b64Blob(r.b64,r.type)}).catch(function(){return null}):Promise.resolve(null));
        Promise.all(got).then(function(bs){
          var full=bs.map(function(b,k){return b?mkMedia(b,kindOf(kinds,k,b),k):low[k]});
          wcSaveWork(id,keep,full);
          if(curWork!==id){hqWait=false;return}if(window.WSWEEK&&WSWEEK.active()){Promise.all(full.map(function(m){return m.ready})).then(function(){hqWait=false;if(curWork===id)WSWEEK.setAll(full)});return}if(!bs.some(Boolean)){hqWait=false;renderReel();return}
          Promise.all(full.map(function(m){return m.ready})).then(function(){hqWait=false;if(curWork!==id)return;if(window.WSWEEK&&WSWEEK.active()){WSWEEK.setAll(full);return}media=full;drawThumbs();cardBlobs=[];reelBlob=null;ensureFonts().then(function(){renderCards();renderReel();renderYt()})});
        });
      });
    });
  }).catch(function(e){loading(false);if(/찾지 못/.test(e.message||''))localStorage.removeItem('ws_cur');toast(e.message||T('fail'))});
}
$('#ibxBtn').onclick=openIbx;$('#ibxClose').onclick=closeIbx;$('#savedBar').onclick=openIbx;
$('#loginNudge').onclick=function(){openIbx()};
setLogin(TOK,ACCT);


/* 페이앱 결제: 로그인한 계정에 이용권이 들어가도록 계정 번호를 함께 보냄 */
function loadJs(src){return new Promise(function(res,rej){if(document.querySelector('script[src="'+src+'"]'))return res();var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
/* 결제 방법 고르기: 네이버페이·애플페이는 카드번호 없이 바로, 정기 구독은 카드 전용이라 바로 카드 */
var REFUND_URL='https://sumandshim.com/wannastar-refunds/';
function payPlan(p){
  if(!TOK){toast(T('payNeedLogin'));openIbx();return}
  var ap=!p.sub&&(!!window.ApplePaySession||/iPhone|iPad|iPod/.test(navigator.userAgent));
  var g=document.createElement('div');g.className='gsh pm';
  g.innerHTML='<div class="in"><h3>'+T('pmH')+'</h3><p class="sub">'+esc(p.name)+' · <b>'+esc(p.price)+'</b></p><div class="pms">'+
    (p.sub?'':'<button class="pmb nv" data-t="naverpay" disabled><i>N</i><span>'+T('pmNaver')+'</span></button>')+
    (ap?'<button class="pmb ap" data-t="applepay" disabled><i><svg viewBox="0 0 24 24" width="17" height="17" fill="#fff"><path d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.9-3-.8c-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 6.9 1.2 9.1.8 1.1 1.7 2.3 2.9 2.3 1.1 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-.9-2.5-3.6zM14.1 5.5c.6-.8 1.1-1.8 1-2.9-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.7-1.3z"/></svg></i><span>'+T('pmApple')+'</span></button>':'')+
    '<button class="pmb cd" data-t="" disabled><i>₩</i><span>'+T(p.sub?'pmCardSub':'pmCard')+'</span></button></div>'+(p.sub?'':'<p class="pmn">'+T('pmNote')+'</p>')+'</div>';
  g.querySelector('.pms').insertAdjacentHTML('beforebegin','<div class="pmk"><p>'+T(p.sub?'pmKnowSub':'pmKnow')+' <a href="'+REFUND_URL+'" target="_blank" rel="noopener">'+T('mpRefundPol')+'</a></p><label><input type="checkbox" id="pmAgree"> <span>'+T('pmAgree')+'</span></label></div>');
  g.querySelector('#pmAgree').onchange=function(){var on=this.checked;g.querySelectorAll('.pmb').forEach(function(b){b.disabled=!on})};
  g.onclick=function(e){if(e.target===g)g.remove();var b=e.target.closest&&e.target.closest('.pmb');if(b&&!b.disabled){g.remove();payGo(p,b.dataset.t)}};
  document.body.appendChild(g);
}
function refundSheet(d){
  var rs=['err','nocredit','dup','diff','change','etc'];
  var g=document.createElement('div');g.className='gsh rf';
  g.innerHTML='<div class="in"><h3>'+T('rfH')+'</h3><p class="sub">'+esc(d.pl)+' · <b>'+esc(d.pr)+'</b></p><div class="rfl">'+rs.map(function(r){return '<label><input type="radio" name="rfw" value="'+r+'"> <span>'+T('rf_'+r)+'</span></label>'}).join('')+'</div>'+
    '<textarea id="rfD" maxlength="500" placeholder="'+T('rfDetail')+'"></textarea><p class="pmn">'+T('rfRule')+' <a href="'+REFUND_URL+'" target="_blank" rel="noopener">'+T('mpRefundPol')+'</a></p>'+
    '<div class="row2"><button id="rfX">'+T('rfBack')+'</button><button id="rfGo" class="pri" disabled>'+T('rfSend')+'</button></div></div>';
  var go=g.querySelector('#rfGo'),ta=g.querySelector('#rfD');
  function chk(){var w=(g.querySelector('input[name=rfw]:checked')||{}).value;var need=w==='etc'||w==='err';ta.placeholder=T(need?'rfDetailNeed':'rfDetail');go.disabled=!w||(need&&ta.value.trim().length<2)}
  g.onchange=chk;ta.oninput=chk;
  g.onclick=function(e){if(e.target===g)g.remove()};
  g.querySelector('#rfX').onclick=function(){g.remove()};
  go.onclick=function(){var w=(g.querySelector('input[name=rfw]:checked')||{}).value;go.disabled=true;
    api('refundReq',{id:d.rf,reason:w,detail:ta.value.trim()}).then(function(){g.remove();toast(T('rfDone'));openMy()}).catch(function(e){go.disabled=false;toast(e.message||T('fail'))})};
  document.body.appendChild(g);
}
function payGo(p,ptype){
  var phone='';
  if(p.sub){ /* 정기결제는 페이앱이 휴대폰 번호를 꼭 받아야 해서 먼저 물어봄 */
    phone=(prompt(T('subPhone'),localStorage.getItem('ws_phone')||'')||'').replace(/\D/g,'');
    if(!/^01\d{8,9}$/.test(phone)){if(phone)toast(T('subPhoneBad'));return}
    localStorage.setItem('ws_phone',phone);
  }
  loadJs('https://lite.payapp.kr/public/api/v2/payapp-lite.js').then(function(){
    PayApp.setDefault('userid',CFG.PAYAPP_USER);PayApp.setDefault('shopname','WannaStar 워나스타');
    var base={goodname:'WannaStar '+p.name,var1:ownerId()+'-'+Date.now().toString(36),var2:'ws|'+p.id+'|'+ownerId(),feedbackurl:CFG.PAY_FEEDBACK,smsuse:'n',skip_cstpage:'y'};
    if(ptype)base.openpaytype=ptype;
    if(p.sub){
      /* 월 정기결제: 오늘 날짜에 매달 결제(29~31일은 말일), 2년 뒤 만료 */
      var d=new Date(),day=d.getDate(),ex=new Date(d.getFullYear()+2,d.getMonth(),d.getDate());
      base.goodprice=String(p.amount);base.rebillCycleType='Month';base.rebillCycleMonth=String(day>28?90:day);
      base.rebillExpire=ex.getFullYear()+'-'+('0'+(ex.getMonth()+1)).slice(-2)+'-'+('0'+ex.getDate()).slice(-2);
      base.recvphone=phone;PayApp.setParam(base);PayApp.rebill();
    }else{base.price=String(p.amount);PayApp.setParam(base);PayApp.payrequest();}
    toast(T('payAfter'));
  }).catch(function(){toast(T('fail'))});
}
/* 해외 결제: Paddle(RevenueCat 웹 구매 링크). 계정 id로 결제해 웹훅이 그 계정에 충전 */
function intlPlans(){return (CFG.PLANS_INTL||[]).map(function(p){return {rc:1,id:p.id,best:p.best,sub:p.sub,price:p.sub?T('perMonth',{p:p.price}):p.price,name:T(p.sub?'planSubName':'planName',{n:p.n}),desc:T(p.sub?'planSubDesc':'planDesc',{n:p.n})}})}
function payIntl(p){
  if(!TOK||!ACCT||!ACCT.id){toast(T('payNeedLogin'));openIbx();return}
  localStorage.setItem('ws_paywait',String(Date.now()));
  location.href=CFG.RC_LINK.replace('{uid}',encodeURIComponent(ACCT.id)).replace('{pkg}',encodeURIComponent(p.id)).replace('{email}',encodeURIComponent(ACCT.email||''));
}
/* 결제 후 돌아오면(?paid=web) 충전이 들어올 때까지 몇 번 확인 */
(function(){
  var q=new URLSearchParams(location.search);if(q.get('paid')!=='web')return;
  history.replaceState(null,'',location.pathname);toast(T('payAfter'));
  var before=null,n=0;
  (function poll(){api('credits',{}).then(function(j){if(before==null)before=j.credits;setCredit(j.credits);if(j.credits>before||n>=12){if(j.credits>before)toast(T('payDone'));localStorage.removeItem('ws_paywait');return}n++;setTimeout(poll,5000)}).catch(function(){if(n++<12)setTimeout(poll,5000)})})();
})();
/* 결제창에서 돌아오면 남은 횟수 새로고침 */
window.addEventListener('focus',function(){if(!$('#vShop').classList.contains('hide'))api('credits',{}).then(function(j){setCredit(j.credits)}).catch(function(){})});
/* ---------- 시작 ---------- */
if(LANG!=='ko'){var nv=document.getElementById('openNaver');if(nv)nv.classList.add('hide')}
api('credits',{}).then(function(j){setCredit(j.credits)}).catch(function(){setCredit(null)});refreshCount();
/* 일주일치·내 가게(week.js)에서 쓰는 다리 */
window.WSW={api:function(fn,a){return api(fn,a)},T:T,LANG:LANG,DEMO:DEMO,NATIVE:NATIVE,toast:toast,loading:loading,setCredit:setCredit,openShop:function(){openShop()},esc:esc,copyText:copyText,dl:dl,shareFiles:shareFiles,snap:snap,opts:opts,saveDraft:saveDraft,refreshCount:refreshCount,
  media:function(v){if(v){media=v;drawThumbs()}return media},result:function(){return result},work:function(){return curWork},showSaved:showSaved,uploadHQ:uploadHQ,wcSaveWork:wcSaveWork,tab:tab,
  setWork:function(id){curWork=id||'';if(curWork)localStorage.setItem('ws_cur',curWork);else localStorage.removeItem('ws_cur')},
  stopJobs:function(){if(reelJob)reelJob.stop=true;if(ytJob)ytJob.stop=true;hqWait=false},
  openDay:function(r,sub){if(reelJob)reelJob.stop=true;if(ytJob)ytJob.stop=true;result=r;media=sub;cardBlobs=[];reelBlob=null;showResult();tab('cards')}};
/* 새로고침해도 그대로: 보던 결과는 작업함에서 다시 열고, 만들기 전 입력은 기기에 보관 */
(function(){
  ['#place','#memo'].forEach(function(s){var e=$(s);if(e)e.addEventListener('input',saveDraft)});
  var cur=DEMO?'':localStorage.getItem('ws_cur');
  if(cur){openWork(cur);return}
  try{var d=JSON.parse(localStorage.getItem('ws_draft')||'null');if(d){if(d.place)$('#place').value=d.place;if(d.memo)$('#memo').value=d.memo;
    var SG={use:'#segUse',tone:'#segTone',ad:'#segAd'};Object.keys(SG).forEach(function(k){var v=d.opts&&d.opts[k];if(v){opts[k]=v;$$(SG[k]+' button').forEach(function(b){b.classList.toggle('on',b.dataset.v===v)})}})}}catch(e){}
})();
/* 아래로 당겨서 새로고침 (휴대폰) */
(function(){
  var ind=document.createElement('div');ind.id='ptr';ind.innerHTML='<span>↻</span>';document.body.appendChild(ind);
  var st=document.createElement('style');st.textContent='#ptr{position:fixed;left:50%;top:0;width:40px;height:40px;margin-left:-20px;border-radius:50%;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.15);display:flex;align-items:center;justify-content:center;font-size:20px;color:#1f2a44;transform:translateY(-60px);opacity:0;z-index:9999;pointer-events:none;transition:opacity .15s}#ptr.go span{display:inline-block;animation:ptrs .8s linear infinite}@keyframes ptrs{to{transform:rotate(360deg)}}';document.head.appendChild(st);
  var y0=null,dy=0,TH=80;
  function blocked(t){return !document.querySelector('.ov:not(.hide)')&&!t.closest('textarea,input,#cardsBox,video,canvas')?false:true}
  window.addEventListener('touchstart',function(e){if(window.scrollY>0||blocked(e.target)){y0=null;return}y0=e.touches[0].clientY;dy=0},{passive:true});
  window.addEventListener('touchmove',function(e){if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy<=0){ind.style.opacity=0;return}var d=Math.min(dy*.5,TH+20);ind.style.opacity=Math.min(1,d/TH);ind.style.transform='translateY('+(d-40)+'px) rotate('+(d*3)+'deg)'},{passive:true});
  window.addEventListener('touchend',function(){if(y0==null)return;y0=null;if(dy*.5>=TH){ind.classList.add('go');ind.style.transform='translateY(30px)';saveDraft();setTimeout(function(){location.reload()},250)}else{ind.style.opacity=0;ind.style.transform='translateY(-60px)'}},{passive:true});
})();
/* 홈 화면에 추가 + 앱 안 브라우저(카톡·인스타 등) 안내 */
(function(){
  if(DEMO&&!/[?&]a2=/.test(location.search)||NATIVE)return;
  var ua=navigator.userAgent||'',q=location.search;
  var standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  if(standalone)return;
  var mobile=/Android|iPhone|iPad|iPod/i.test(ua)||(navigator.maxTouchPoints>1&&/Macintosh/.test(ua));
  var ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.maxTouchPoints>1&&/Macintosh/.test(ua));
  var android=/Android/i.test(ua);
  var kakao=/KAKAOTALK/i.test(ua);
  var inapp=/KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|NAVER\(|Line\/|DaumApps|everytimeApp|; wv\)/i.test(ua);
  var moved=/[?&]a2hs=1/.test(q);
  var bip=null;
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();bip=e});
  window.addEventListener('appinstalled',function(){toast(T('a2Done'));var b=$('#a2bar');if(b)b.remove();try{localStorage.setItem('ws_a2done','1')}catch(e){}});
  if(!mobile&&!moved)return;
  try{if(localStorage.getItem('ws_a2done')||(+localStorage.getItem('ws_a2x')||0)>Date.now())return}catch(e){}
  function sheet(h,s,a,b){
    var g=document.createElement('div');g.className='gsh';
    g.innerHTML='<div class="in"><h3>'+h+'</h3><p class="sub">'+s+'</p><ol><li><em>1</em><span>'+a+'</span></li><li><em>2</em><span>'+b+'</span></li></ol><button class="ok">'+T('a2Ok')+'</button></div>';
    g.onclick=function(e){if(e.target===g||e.target.classList.contains('ok'))g.remove()};
    document.body.appendChild(g);
  }
  function go(){
    if(bip){var p=bip;bip=null;p.prompt();p.userChoice.then(function(r){if(r&&r.outcome==='accepted'){var b=$('#a2bar');if(b)b.remove()}});return}
    if(inapp){
      var u=location.origin+location.pathname+'?a2hs=1';
      if(android){
        if(kakao){location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(u);return}
        location.href='intent://'+u.replace(/^https?:\/\//,'')+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(u)+';end';return;
      }
      if(kakao){location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(u);return}
      sheet(T('a2InH'),T('a2InS'),T('a2In1'),T('a2In2'));return;
    }
    if(ios){sheet(T('a2IoH'),T('a2IoS'),T('a2Io1'),T('a2Io2'));return}
    sheet(T('a2DtH'),T('a2DtS'),T('a2Dt1'),T('a2Dt2'));
  }
  var d=document.createElement('div');d.className='ibar';d.id='a2bar';
  d.innerHTML='<span class="st"></span><p><b>'+T(moved&&!inapp?'a2MvT':'a2T')+'</b><br>'+T(moved&&!inapp?'a2MvS':'a2S')+'</p><button class="go">'+T('a2Go')+'</button><button class="x" aria-label="close">×</button>';
  d.querySelector('.go').onclick=go;
  d.querySelector('.x').onclick=function(){d.remove();try{localStorage.setItem('ws_a2x',String(Date.now()+3*864e5))}catch(e){}};
  var w=document.querySelector('.wrap');w.insertBefore(d,w.firstChild);
  if(moved)try{history.replaceState(null,'',location.pathname+location.search.replace(/[?&]a2hs=1/,'').replace(/^&/,'?')+location.hash)}catch(e){}
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});

/* 영상→쇼츠(shorts.js)에서 쓰는 공통 기능 */
window.WS={api:function(fn,a){return api(fn,a)},toast:toast,loading:loading,setCredit:setCredit,openShop:function(){openShop()},esc:esc,dl:dl,shareFiles:shareFiles,rr:rr,bwrap:bwrap,wrap:wrap,DEMO:DEMO,NATIVE:NATIVE,GCID:GCID,FB:FB,FD:FD,FDW:FDW,SERIFK:SERIFK,loadJs:loadJs,toB64:toB64,
  ensureFontsFor:function(txt){if(!document.fonts||!document.fonts.load)return Promise.resolve();txt='가나다Aa0123'+(txt||'')+(CFG.MARK_TEXT||'');return Promise.all([FDW+'40px "'+FD+'"','900 40px "'+FB+'"','500 40px "'+FB+'"','700 40px "'+SERIFK+'"'].map(function(f){return document.fonts.load(f,txt)})).catch(function(){})}};
/* ---------- 체험용(서버 없이 화면 확인) ---------- */
function demoApi(fn,args){
  var n=+(localStorage.getItem('snap_demo_n')||3);
  if(fn==='credits')return Promise.resolve({credits:n});
  return new Promise(function(res){setTimeout(function(){
    var cnt=(args.images||[]).length||1,pl=args.place||'성수동 작은 식당';
    var blog=[{type:'p',text:'오랜만에 친구랑 '+pl+'에 다녀왔어요. 사진 보면서 다시 떠올려 보니 또 가고 싶네요.'},{type:'photo',n:1},{type:'sub',text:'첫인상'},{type:'p',text:'문을 열자마자 고소한 냄새가 났어요. 자리 간격이 넓어서 대화하기 편했어요.'}];
    for(var i=2;i<=cnt;i++){blog.push({type:'photo',n:i});blog.push({type:'p',text:i+'번째 사진은 이날 제일 맛있었던 메뉴예요. 겉은 바삭하고 속은 촉촉했어요.'})}
    blog.push({type:'sub',text:'총평'},{type:'p',text:'재방문 의사 100%! 주말엔 웨이팅이 있으니 조금 일찍 가세요.'});
    var cards=[{tag:'내돈내산',title:pl+' 또 가는 이유 3가지',hl:'이유 3가지',body:'웨이팅 20분도 하나도 안 아까웠어요'}];
    var CT=[['문 열자마자 이 분위기','분위기','창가 자리는 오후 햇살이 제일 예뻐요. 자리 간격도 넓어서 편해요.'],['대표 메뉴는 무조건 이거','무조건','겉은 바삭, 속은 촉촉. 첫 입에 왜 줄 서는지 알았어요.'],['숨은 꿀조합 발견','꿀조합','소스를 하나 더 시켜서 찍어 드세요. 맛이 완전히 달라져요.'],['가격까지 착함','착함','둘이 배부르게 먹고 3만 원대. 이 동네에서 보기 드물어요.'],['웨이팅 꿀팁','꿀팁','주말엔 11시 반 전에 도착하면 바로 들어가요.'],['한 줄 총평','총평','또 갈 집 리스트에 바로 저장했어요.']];
    for(var c=1;c<Math.min(cnt+1,7);c++)cards.push({title:CT[c-1][0],hl:CT[c-1][1],body:CT[c-1][2]});
    localStorage.setItem('snap_demo_n',Math.max(0,n-1));
    res({credits:Math.max(0,n-1),result:{art:{story:'햇살 드는 창가에서 보낸 느린 오후',mood:'cozy',look:'butter',palette:['#B9824E','#EADBC4'],why:'따뜻한 나무색과 오후 빛이 많아 크림색 잡지 틀이 어울려요'},cta:'같이 갈 사람 태그해요',title:pl+' 솔직 후기 | 웨이팅 해도 아깝지 않았던 곳',blog:blog,tags:['맛집','솔직후기','데이트코스'],cards:cards,
      yt:{title:pl+' 솔직 후기 | 웨이팅 해도 아깝지 않은 이유',shorts_title:pl+' 여기 진짜예요 #shorts',desc:pl+' 다녀온 솔직 후기예요.\n분위기부터 대표 메뉴까지 사진 순서대로 보여 드릴게요.\n\n도움이 됐다면 구독과 좋아요 부탁해요!\n#'+pl.replace(/\s/g,'')+' #솔직후기 #브이로그',tags:['맛집','솔직후기','브이로그',pl],thumb:'여기 진짜 미쳤다',thumb_sub:pl,n:1,lines:(args.images||[]).map(function(_,i){return ['문을 열자마자 보이는 분위기','이게 바로 대표 메뉴예요','한 입 먹자마자 감탄','숨겨진 꿀조합 발견'][i%4]})},reel:{hook:pl.split(' ')[0]+'에서\n웨이팅 해도 되는 집',lines:(args.images||[]).map(function(_,i){return ['들어가자마자 이 분위기','대표 메뉴 비주얼 실화','한 입 먹고 바로 감탄','숨은 꿀조합 발견','디저트까지 완벽'][i%5]}),outro:'저장해 두고\n꼭 가 보세요'},
      ig_caption:'['+(args.ad==='sponsored'?'협찬':'내돈내산')+'] '+pl+' 다녀왔어요\n\n웨이팅 20분, 그래도 아깝지 않았던 곳.',hashtags:['맛집추천','솔직후기','주말데이트'],threads:pl+' 다녀왔는데 웨이팅 20분이 하나도 안 아까웠어요. 사진 보고 판단해 주세요.'}});
  },1200)});
}
})();

/* build 2026-12-11y */
