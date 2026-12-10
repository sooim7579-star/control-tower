/* WannaStar 웹앱 */
(function(){
'use strict';
var CFG = window.SNAP_CONFIG || {};
var $ = function(s){return document.querySelector(s)};
var $$ = function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
var MAX = 10;
var media = [];          // {file, kind:'image'|'video', url, el, thumb}
var result = null;       // AI 결과
var cardBlobs = [], reelBlob = null, reelExt = 'mp4';
var opts = {use:'review', tone:'friendly', ad:'sponsored'};
var DEMO = /[?&]demo=1/.test(location.search) || !CFG.API;

/* ---------- 공통 ---------- */
var LANG=I18N.lang,FB=I18N.body,FD=I18N.display,FDW=I18N.displayWeight;
function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},2200)}
function uid(){var k='snap_uid',v=localStorage.getItem(k);if(!v){v='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);localStorage.setItem(k,v)}return v}
function loading(on,t,s){$('#loading').classList.toggle('hide',!on);if(t)$('#ldT').textContent=t;if(s)$('#ldS').textContent=s}
function api(fn,args){
  if(DEMO) return demoApi(fn,args);
  return fetch(CFG.API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({app:'snap',fn:fn,uid:uid(),args:args||{}})})
    .then(function(r){return r.json()}).then(function(j){if(j&&j.error)throw new Error(j.error);return j});
}
function setCredit(n){$('#credit').innerHTML=T('credit')+' <b>'+(n==null?'-':n)+'</b>'}
function seg(id,key){$$(id+' button').forEach(function(b){b.onclick=function(){$$(id+' button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');opts[key]=b.dataset.v}})}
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
function shareFiles(files,text){
  if(NATIVE){if(text)copyText(text);return nativeFiles(files,'share')}
  if(navigator.canShare&&navigator.canShare({files:files})){
    return navigator.share({files:files,text:text||''}).catch(function(e){if(e&&e.name!=='AbortError')toast(T('shareFail'))});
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
  var g=$('#go');g.disabled=!media.length;g.textContent=media.length?T('goReady'):T('goEmpty');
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
  if(!media.length)return;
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
    return api('generate',{images:imgs,kinds:media.map(function(m){return m.kind}),use:opts.use,tone:opts.tone,ad:opts.ad,place:place,lang:LANG,memo:$('#memo').value.trim().slice(0,500),style:style});
  }).then(function(j){
    loading(false);
    if(j.credits!=null)setCredit(j.credits);
    if(j.need_pay){openShop();toast(T('noFree'));return}
    result=j.result;showResult();
  }).catch(function(e){loading(false);toast(T('fail'));console.error(e)});
};

function showResult(){
  $('#vMake').classList.add('hide');$('#vResult').classList.remove('hide');
  $('#stickyMake').classList.add('hide');$('#stickyRes').classList.remove('hide');
  window.scrollTo(0,0);tab('blog');
  renderBlog();renderCaptions();
  ensureFonts().then(function(){renderCards();renderReel();renderYt()});
}
$$('#tabs button').forEach(function(b){b.onclick=function(){tab(b.dataset.t)}});
var TABS=['blog','cards','reel','yt','caption'],curTab='blog';
function tab(t){curTab=t;var on=null;$$('#tabs button').forEach(function(b){var o=b.dataset.t===t;b.classList.toggle('on',o);if(o)on=b});$$('[data-p]').forEach(function(p){p.classList.toggle('hide',p.dataset.p!==t)});
  var ind=$('#tabInd');if(ind&&on){ind.style.width=on.offsetWidth+'px';ind.style.transform='translateX('+on.offsetLeft+'px)'}}
(function(){var sx=0,sy=0,box=$('#vResult');if(!box)return;box.addEventListener('touchstart',function(e){var t=e.touches[0];sx=t.clientX;sy=t.clientY},{passive:true});
  box.addEventListener('touchend',function(e){var t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*.6)return;if(e.target.closest('#cardsBox,.styles,textarea,video'))return;var k=TABS.indexOf(curTab)+(dx<0?1:-1);if(k>=0&&k<TABS.length)tab(TABS[k])},{passive:true});
  window.addEventListener('resize',function(){tab(curTab)})})();
$('#newOne').onclick=function(){
  media=[];result=null;cardBlobs=[];reelBlob=null;if(reelJob)reelJob.stop=true;if(ytJob)ytJob.stop=true;drawThumbs();$('#place').value='';$('#memo').value='';
  $('#vResult').classList.add('hide');$('#vMake').classList.remove('hide');$('#stickyRes').classList.add('hide');$('#stickyMake').classList.remove('hide');window.scrollTo(0,0);
};

/* ---------- 블로그 ---------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function renderBlog(){
  var r=result,h='<h3>'+esc(r.title)+'</h3>';
  (r.blog||[]).forEach(function(b){
    if(b.type==='photo'){var m=media[(b.n||1)-1];if(m)h+= m.kind==='image'?'<img src="'+m.url+'">':'<video src="'+m.url+'" controls playsinline style="width:100%;border-radius:12px;margin:4px 0 14px"></video>'}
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
  if(result){var r=result,rl=r.reel||{},yy=r.yt||{};txt+=(yy.thumb||'')+(yy.thumb_sub||'')+(yy.lines||[]).join('')+r.title+(r.cards||[]).map(function(c){return c.tag+c.title+c.body}).join('')+rl.hook+rl.outro+(rl.lines||[]).join('')}
  return Promise.all(['italic 40px "Instrument Serif"','800 40px "'+FB+'"','900 40px "'+FB+'"','700 40px "'+FB+'"','500 40px "'+FB+'"','400 40px "'+FB+'"',FDW+'40px "'+FD+'"'].map(function(f){return document.fonts.load(f,txt)})).then(function(){return document.fonts.ready}).catch(function(){});
}
function cover(ctx,src,x,y,w,h,zoom,px,py){
  var sw=src.naturalWidth||src.videoWidth,sh=src.naturalHeight||src.videoHeight;if(!sw||!sh)return;
  var s=Math.max(w/sw,h/sh)*(zoom||1);var dw=sw*s,dh=sh*s;
  var dx=x+(w-dw)*(px==null?.5:px),dy=y+(h-dh)*(py==null?.5:py);
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(src,dx,dy,dw,dh);ctx.restore();
}
/* 스마트 자르기: AI가 알려 준 주인공 영역(얼굴·머리·음식)을 기준으로 잘라서 꽉 채움. 주인공이 칸보다 크면 위(머리)를 살림 */
function smart(ctx,src,x,y,w,h,zoom,fi){
  var sw=src.naturalWidth||src.videoWidth,sh=src.naturalHeight||src.videoHeight;if(!sw||!sh)return;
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
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function srcOf(i){var m=media[i%media.length];return m?m.el:null}

/* ---------- 인스타 카드 1080x1350 ---------- */
var cardStyle=localStorage.getItem('ws_card')||'editorial',thumbStyle=localStorage.getItem('ws_thumb')||'impact',SERIF='"Instrument Serif"';
function starPath(x,cx,cy,r){x.beginPath();x.moveTo(cx,cy-r);x.quadraticCurveTo(cx+r*.14,cy-r*.14,cx+r,cy);x.quadraticCurveTo(cx+r*.14,cy+r*.14,cx,cy+r);x.quadraticCurveTo(cx-r*.14,cy+r*.14,cx-r,cy);x.quadraticCurveTo(cx-r*.14,cy-r*.14,cx,cy-r);x.closePath()}
function markText(x,W,dark,y){if(CFG.MARK===false||!CFG.MARK_TEXT)return;x.font='500 22px "'+FB+'"';x.fillStyle=dark?'rgba(255,255,255,.55)':'rgba(18,17,23,.34)';x.textAlign='right';x.fillText(CFG.MARK_TEXT,W-80,y);x.textAlign='left'}
function renderCards(){
  var box=$('#cardsBox');box.innerHTML='';cardBlobs=[];
  var cards=(result.cards||[]).slice(0,10),W=1080,H=1350,N=cards.length,place=($('#place').value||'').trim(),st=cardStyle;
  cards.forEach(function(cd,i){
    var c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');
    /* 사진 번호(n)가 있으면 그 사진, 없으면 표지=1번, 본문 i장=i번째 사진 */
    var pi=(cd.n>0?cd.n-1:(i===0?0:i-1))%Math.max(1,media.length),src=srcOf(pi),num=String(i).padStart(2,'0'),tot=String(Math.max(1,N-1)).padStart(2,'0');
    if(st==='bold'){
      x.fillStyle='#121117';x.fillRect(0,0,W,H);if(src)smart(x,src,0,0,W,H,1.0,pi);
      var g=x.createLinearGradient(0,H*(i===0?.3:.4),0,H);g.addColorStop(0,'rgba(10,9,14,0)');g.addColorStop(.55,'rgba(10,9,14,.6)');g.addColorStop(1,'rgba(10,9,14,.93)');x.fillStyle=g;x.fillRect(0,0,W,H);
      var gt=x.createLinearGradient(0,0,0,260);gt.addColorStop(0,'rgba(10,9,14,.45)');gt.addColorStop(1,'rgba(10,9,14,0)');x.fillStyle=gt;x.fillRect(0,0,W,260);
      if(i===0){
        x.font='800 100px "'+FB+'"';var ls=wrap(x,cd.title||'',W-160).slice(0,3);x.font='500 38px "'+FB+'"';var bl=wrap(x,cd.body||'',W-160).slice(0,2);
        var y=H-130-(bl.length-1)*56;x.fillStyle='rgba(255,255,255,.8)';bl.forEach(function(l,k){x.fillText(l,80,y+k*56)});
        var ty=y-(bl.length?86:24)-(ls.length-1)*114;x.fillStyle='#fff';x.font='800 100px "'+FB+'"';ls.forEach(function(l,k){x.fillText(l,80,ty+k*114)});
        if(cd.tag){x.font='800 30px "'+FB+'"';var tw=x.measureText(cd.tag).width+48,tgy=ty-100-62;x.fillStyle='#e9cf8f';rr(x,80,tgy,tw,58,29);x.fill();x.fillStyle='#1b1407';x.fillText(cd.tag,104,tgy+40)}
        starPath(x,96,104,18);x.fillStyle='#e9cf8f';x.fill();
        if(N>1){x.font='700 27px "'+FB+'"';x.fillStyle='rgba(255,255,255,.92)';x.textAlign='right';x.fillText(T('swipe'),W-80,114);x.textAlign='left'}
      }else{
        x.font='italic 140px '+SERIF;x.fillStyle='#e9cf8f';x.fillText(num,70,180);var nw2=x.measureText(num).width;
        x.font='italic 36px '+SERIF;x.fillStyle='rgba(255,255,255,.6)';x.fillText('/ '+tot,70+nw2+14,178);
        x.font='800 66px "'+FB+'"';var tl=wrap(x,cd.title||'',W-160).slice(0,2);x.font='400 38px "'+FB+'"';var bd=wrap(x,cd.body||'',W-160).slice(0,4);
        var by=H-120-(bd.length-1)*58;x.fillStyle='rgba(255,255,255,.84)';bd.forEach(function(l,k){x.fillText(l,80,by+k*58)});
        var ty2=by-82-(tl.length-1)*80;x.fillStyle='#fff';x.font='800 66px "'+FB+'"';tl.forEach(function(l,k){x.fillText(l,80,ty2+k*80)});
        x.fillStyle='#e9cf8f';x.fillRect(80,ty2-66-40,64,4);
      }
      markText(x,W,true,H-52);
    }else if(st==='minimal'){
      x.fillStyle='#ffffff';x.fillRect(0,0,W,H);var m=110,ph=i===0?860:820;
      x.fillStyle='#efece6';x.fillRect(m,m,W-m*2,ph);if(src)smart(x,src,m,m,W-m*2,ph,1.0,pi);
      x.textAlign='center';var cy=m+ph;
      if(i===0){
        if(cd.tag){x.font='700 24px "'+FB+'"';x.fillStyle='#9a7a3a';x.fillText(String(cd.tag),W/2,cy+84)}
        x.font='800 64px "'+FB+'"';x.fillStyle='#121117';var ls2=wrap(x,cd.title||'',W-260).slice(0,2);ls2.forEach(function(l,k){x.fillText(l,W/2,cy+168+k*78)});
        x.font='400 32px "'+FB+'"';x.fillStyle='#77737d';var b2=wrap(x,cd.body||'',W-300).slice(0,1);b2.forEach(function(l){x.fillText(l,W/2,cy+168+ls2.length*78+20)});
        if(N>1){x.font='500 24px "'+FB+'"';x.fillStyle='rgba(18,17,23,.4)';x.fillText(T('swipe'),W/2,H-52)}
      }else{
        x.font='800 50px "'+FB+'"';var tl2=wrap(x,cd.title||'',W-260).slice(0,2);x.font='400 32px "'+FB+'"';var bd2=wrap(x,cd.body||'',W-300).slice(0,Math.max(1,4-tl2.length));
        var bh2=40+74+(tl2.length-1)*64+30+bd2.length*48,c0=cy+Math.max(40,(H-70-cy-bh2)/2)+36;
        x.font='italic 40px '+SERIF;x.fillStyle='#b8924a';x.fillText(num+' — '+tot,W/2,c0);
        x.font='800 50px "'+FB+'"';x.fillStyle='#121117';tl2.forEach(function(l,k){x.fillText(l,W/2,c0+74+k*64)});
        x.font='400 32px "'+FB+'"';x.fillStyle='#6f6b76';bd2.forEach(function(l,k){x.fillText(l,W/2,c0+74+(tl2.length-1)*64+60+k*48)});
      }
      x.textAlign='left';
      if(CFG.MARK!==false&&CFG.MARK_TEXT){x.font='500 20px "'+FB+'"';x.fillStyle='rgba(18,17,23,.3)';x.textAlign='right';x.fillText(CFG.MARK_TEXT,W-m,m-30);x.textAlign='left'}
      if(place){x.font='500 20px "'+FB+'"';x.fillStyle='rgba(18,17,23,.4)';x.fillText(place.slice(0,24),m,m-30)}
    }else{ /* editorial (기본) */
      x.fillStyle='#f5f2ec';x.fillRect(0,0,W,H);
      if(i===0){
        var ph0=850;x.fillStyle='#e6e1d8';x.fillRect(0,0,W,ph0);if(src)smart(x,src,0,0,W,ph0,1.0,pi);
        if(cd.tag){x.font='800 26px "'+FB+'"';var tw2=x.measureText(cd.tag).width+46;x.fillStyle='#121117';rr(x,80,72,tw2,54,27);x.fill();x.fillStyle='#e9cf8f';x.fillText(cd.tag,103,108)}
        var yy=ph0+90;x.font='italic 40px '+SERIF;x.fillStyle='#a8823c';x.fillText('No. 01'+(place?'  ·  '+place.slice(0,22):''),80,yy);
        x.font='800 80px "'+FB+'"';x.fillStyle='#121117';var lsE=wrap(x,cd.title||'',W-160).slice(0,2);lsE.forEach(function(l,k){x.fillText(l,80,yy+100+k*94)});
        x.font='400 34px "'+FB+'"';x.fillStyle='#6f6b76';var bE=wrap(x,cd.body||'',W-160).slice(0,lsE.length>1?1:2);bE.forEach(function(l,k){x.fillText(l,80,yy+100+(lsE.length-1)*94+76+k*50)});
        if(N>1){x.font='600 24px "'+FB+'"';x.fillStyle='rgba(18,17,23,.5)';x.textAlign='right';x.fillText(T('swipe'),W-80,H-56);x.textAlign='left'}
        else markText(x,W,false,H-56);
      }else{
        var mE=80,ph1=800;x.fillStyle='#e6e1d8';x.fillRect(mE,mE,W-mE*2,ph1);if(src)smart(x,src,mE,mE,W-mE*2,ph1,1.0,pi);
        var tx=mE+210;x.font='800 54px "'+FB+'"';var tlE=wrap(x,cd.title||'',W-tx-mE).slice(0,2);x.font='400 34px "'+FB+'"';var bdE=wrap(x,cd.body||'',W-tx-mE).slice(0,tlE.length>1?2:3);
        var bh=40+(tlE.length-1)*66+30+bdE.length*52,top=mE+ph1,y1=top+Math.max(30,(H-110-top-bh)/2)+40;
        x.font='italic 132px '+SERIF;x.fillStyle='#c8a35a';x.fillText(num,mE-8,y1+62);
        x.font='800 54px "'+FB+'"';x.fillStyle='#121117';tlE.forEach(function(l,k){x.fillText(l,tx,y1+k*66)});
        x.font='400 34px "'+FB+'"';x.fillStyle='#55525c';var by2=y1+(tlE.length-1)*66+62;bdE.forEach(function(l,k){x.fillText(l,tx,by2+k*52)});
        x.fillStyle='rgba(18,17,23,.14)';x.fillRect(mE,H-100,W-mE*2,2);
        x.font='italic 28px '+SERIF;x.fillStyle='rgba(18,17,23,.5)';x.fillText(num+' / '+tot+(place?'   '+place.slice(0,24):''),mE,H-52);
        markText(x,W,false,H-52);
      }
    }
    box.appendChild(c);
    c.toBlob(function(b){cardBlobs[i]=b},'image/jpeg',0.92);
  });
}
$$('#cardStyles .sty').forEach(function(b){b.classList.toggle('on',b.dataset.s===cardStyle);b.onclick=function(){cardStyle=b.dataset.s;localStorage.setItem('ws_card',cardStyle);$$('#cardStyles .sty').forEach(function(z){z.classList.toggle('on',z===b)});if(result)renderCards()}});
function cardFiles(){return cardBlobs.filter(Boolean).map(function(b,i){return new File([b],'card_'+(i+1)+'.jpg',{type:'image/jpeg'})})}
$('#saveCards').onclick=function(){if(NATIVE){nativeFiles(cardFiles(),'save');return}cardFiles().forEach(function(f){dl(f,f.name)});toast(T('saved'))};
$('#shareCards').onclick=function(){shareFiles(cardFiles(),$('#capIg').textContent)};

/* ---------- 릴스 영상 720x1280 ---------- */
var stopReel=false;
function pickMime(){
  var c=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
  for(var i=0;i<c.length;i++){if(window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(c[i]))return c[i]}return '';
}
/* 영상 엔진: 릴스(9:16)·유튜브 가로(16:9) 공용. 브라우저 안에서 합성(무료) */
function makeVideo(o){
  var cv=o.cv,x=cv.getContext('2d'),W=cv.width,H=cv.height,land=W>H,st={stop:false};
  var segs=[{t:'hook',d:land?2.6:2.2,i:(o.hookI||0)}];
  media.forEach(function(m,i){var base=land?3.4:2.3;segs.push({t:'clip',i:i,d:m.kind==='video'?Math.min(land?6:4,Math.max(2,(m.dur||3))):base,txt:o.lines[i]||''})});
  segs.push({t:'outro',d:land?2.6:2.2,i:(o.hookI||0)});
  var total=segs.reduce(function(a,s){return a+s.d},0);
  var mime=pickMime();
  if(!mime||!cv.captureStream){o.msg.textContent=T('reelNo');return st}
  var ext=/mp4/.test(mime)?'mp4':'webm';
  var stream=cv.captureStream(30),rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:land?6000000:5000000}),chunks=[];
  rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};
  rec.onstop=function(){if(st.stop)return;o.done(new Blob(chunks,{type:mime.split(';')[0]}),ext,total)};
  o.msg.textContent=T('reelMaking');rec.start(500);
  var t0=performance.now(),cur=-1;
  function frame(now){
    if(st.stop){try{rec.stop()}catch(e){}return}
    var t=(now-t0)/1000;if(t>=total){o.bar.style.width='100%';rec.stop();return}
    o.bar.style.width=(t/total*100)+'%';
    var acc=0,k=0;for(;k<segs.length;k++){if(t<acc+segs[k].d)break;acc+=segs[k].d}
    var s=segs[k],p=(t-acc)/s.d;
    if(k!==cur){cur=k;var mm=media[s.i];if(s.t==='clip'&&mm&&mm.kind==='video'&&mm.el){try{mm.el.currentTime=0;mm.el.play()}catch(e){}}}
    drawSeg(s,p);requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function drawSeg(s,p){
    x.fillStyle='#000';x.fillRect(0,0,W,H);
    var m=media[s.i],src=m&&m.el;
    if(s.t==='clip'&&src){var z=m.kind==='image'?1.0+0.06*p:1.0;smart(x,src,0,0,W,H,z,s.i)}
    else if(src){smart(x,src,0,0,W,H,1.12,s.i);x.fillStyle='rgba(0,0,0,.45)';x.fillRect(0,0,W,H)}
    if(s.t==='hook'){
      x.textAlign='center';x.fillStyle='#fff';x.font=FDW+'76px "'+FD+'"';
      var ls=wrap(x,o.hook,W-(land?240:120)).slice(0,3),y0=H/2-(ls.length-1)*46;
      x.globalAlpha=Math.min(1,p*4);ls.forEach(function(l,i){stroke(l,W/2,y0+i*92)});x.globalAlpha=1;x.textAlign='left';
    }else if(s.t==='outro'){
      x.textAlign='center';x.fillStyle='#fff';x.font=FDW+'60px "'+FD+'"';
      var lo=wrap(x,o.outro,W-(land?260:140)).slice(0,3),yo=H/2-(lo.length-1)*38;
      lo.forEach(function(l,i){stroke(l,W/2,yo+i*78)});x.textAlign='left';
    }else if(s.txt){
      x.font='900 '+(land?46:44)+'px "'+FB+'"';var tl=wrap(x,s.txt,W-(land?320:160)).slice(0,2);
      var a=Math.min(1,p*6),sc=0.92+0.08*a,by=land?H-70-(tl.length-1)*62:H*0.70;
      x.save();x.globalAlpha=a;x.translate(W/2,by);x.scale(sc,sc);x.textAlign='center';
      tl.forEach(function(l,i){var w=x.measureText(l).width+44,yy=i*(land?62:70);x.fillStyle=land?'rgba(0,0,0,.72)':'#fff';rr(x,-w/2,yy-(land?46:50),w,land?60:66,14);x.fill();x.fillStyle=land?'#fff':'#17130f';x.fillText(l,0,yy)});
      x.restore();x.textAlign='left';
    }
    if(CFG.MARK!==false&&CFG.MARK_TEXT){x.font='500 20px "'+FB+'"';x.fillStyle='rgba(255,255,255,.5)';x.textAlign='right';x.fillText(CFG.MARK_TEXT,W-28,land?36:H-30);x.textAlign='left'}
  }
  function stroke(t,X,Y){x.lineWidth=10;x.strokeStyle='rgba(0,0,0,.55)';x.lineJoin='round';x.strokeText(t,X,Y);x.fillStyle='#fff';x.fillText(t,X,Y)}
  return st;
}
function showVideo(box,cv,blob){var old=box.querySelector('video');if(old)old.remove();var v=document.createElement('video');v.src=URL.createObjectURL(blob);v.controls=true;v.playsInline=true;v.loop=true;v.muted=true;cv.classList.add('hide');box.insertBefore(v,box.firstChild);v.play().catch(function(){})}
var reelJob=null;
function renderReel(){
  if(reelJob)reelJob.stop=true;reelBlob=null;$('#saveReel').disabled=true;$('#shareReel').disabled=true;
  var box=$('#reelBox'),old=box.querySelector('video');if(old)old.remove();
  var cv=$('#reelCv');cv.classList.remove('hide');var rl=result.reel||{};
  reelJob=makeVideo({cv:cv,bar:$('#reelBar'),msg:$('#reelMsg'),lines:rl.lines||[],hook:rl.hook||result.title,outro:rl.outro||T('outro'),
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
$('#shareYt').onclick=function(){if(ytBlob)shareFiles([new File([ytBlob],'youtube.'+ytExt,{type:ytBlob.type})],ytData().title)};
$('#copyYtTitle').onclick=function(){copyText(ytData().title)};
$('#copyYtShorts').onclick=function(){copyText(ytData().shorts)};
$('#copyYtDesc').onclick=function(){copyText(ytData().desc)};
$('#copyYtTags').onclick=function(){copyText(ytData().tags.join(', '))};
function reelFile(){return new File([reelBlob],'reel.'+reelExt,{type:reelBlob.type})}
$('#saveReel').onclick=function(){if(reelBlob){dl(reelFile(),'reel.'+reelExt);toast(T('saved'))}};
$('#shareReel').onclick=function(){if(reelBlob)shareFiles([reelFile()],$('#capIg').textContent)};
$('#remakeReel').onclick=function(){renderReel()};

/* ---------- 이용권 ---------- */
function openShop(){
  $('#vMake').classList.add('hide');$('#vResult').classList.add('hide');$('#vShop').classList.remove('hide');
  $('#stickyMake').classList.add('hide');$('#stickyRes').classList.add('hide');
  var ps=CFG.PLANS||[];
  $('#plans').innerHTML=ps.length?ps.map(function(p,i){return '<div class="plan"><div><b>'+esc(p.name)+'</b><small>'+esc(p.desc)+'</small></div><button class="btn" style="width:auto;padding:11px 16px;font-size:15px" data-k="'+i+'">'+esc(p.price)+'</button></div>'}).join(''):'<p class="hint">'+T('shopSoon')+'</p>';
  $$('#plans [data-k]').forEach(function(b){b.onclick=function(){var p=ps[+b.dataset.k];if(p&&p.url)location.href=p.url.replace('{uid}',encodeURIComponent(uid()))}});
}
$('#credit').onclick=openShop;
$('#backFromShop').onclick=function(){$('#vShop').classList.add('hide');if(result){$('#vResult').classList.remove('hide');$('#stickyRes').classList.remove('hide')}else{$('#vMake').classList.remove('hide');$('#stickyMake').classList.remove('hide')}};

/* ---------- 시작 ---------- */
if(LANG!=='ko'){var nv=document.getElementById('openNaver');if(nv)nv.classList.add('hide')}
api('credits',{}).then(function(j){setCredit(j.credits)}).catch(function(){setCredit(null)});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});

/* ---------- 체험용(서버 없이 화면 확인) ---------- */
function demoApi(fn,args){
  var n=+(localStorage.getItem('snap_demo_n')||3);
  if(fn==='credits')return Promise.resolve({credits:n});
  return new Promise(function(res){setTimeout(function(){
    var cnt=(args.images||[]).length||1,pl=args.place||'성수동 작은 식당';
    var blog=[{type:'p',text:'오랜만에 친구랑 '+pl+'에 다녀왔어요. 사진 보면서 다시 떠올려 보니 또 가고 싶네요.'},{type:'photo',n:1},{type:'sub',text:'첫인상'},{type:'p',text:'문을 열자마자 고소한 냄새가 났어요. 자리 간격이 넓어서 대화하기 편했어요.'}];
    for(var i=2;i<=cnt;i++){blog.push({type:'photo',n:i});blog.push({type:'p',text:i+'번째 사진은 이날 제일 맛있었던 메뉴예요. 겉은 바삭하고 속은 촉촉했어요.'})}
    blog.push({type:'sub',text:'총평'},{type:'p',text:'재방문 의사 100%! 주말엔 웨이팅이 있으니 조금 일찍 가세요.'});
    var cards=[{tag:'솔직 후기',title:pl+' 다녀왔어요',body:'웨이팅 해도 아깝지 않았던 곳'}];
    for(var c=1;c<Math.min(cnt+1,7);c++)cards.push({title:['분위기','대표 메뉴','숨은 메뉴','가격','꿀팁','총평'][c-1],body:'사진 속 이 장면이 제일 좋았어요. 다음엔 다른 메뉴도 꼭 먹어 볼 거예요.'});
    localStorage.setItem('snap_demo_n',Math.max(0,n-1));
    res({credits:Math.max(0,n-1),result:{title:pl+' 솔직 후기 | 웨이팅 해도 아깝지 않았던 곳',blog:blog,tags:['맛집','솔직후기','데이트코스'],cards:cards,
      yt:{title:pl+' 솔직 후기 | 웨이팅 해도 아깝지 않은 이유',shorts_title:pl+' 여기 진짜예요 #shorts',desc:pl+' 다녀온 솔직 후기예요.\n분위기부터 대표 메뉴까지 사진 순서대로 보여 드릴게요.\n\n도움이 됐다면 구독과 좋아요 부탁해요!\n#'+pl.replace(/\s/g,'')+' #솔직후기 #브이로그',tags:['맛집','솔직후기','브이로그',pl],thumb:'여기 진짜 미쳤다',thumb_sub:pl,n:1,lines:(args.images||[]).map(function(_,i){return ['문을 열자마자 보이는 분위기','이게 바로 대표 메뉴예요','한 입 먹자마자 감탄','숨겨진 꿀조합 발견'][i%4]})},reel:{hook:pl+'\n여기 진짜예요',lines:(args.images||[]).map(function(_,i){return ['들어가자마자 이 분위기','대표 메뉴 비주얼','한 입 먹고 감탄','숨은 꿀조합','디저트까지 완벽'][i%5]}),outro:'저장해 두고\n꼭 가 보세요'},
      ig_caption:'['+(args.ad==='sponsored'?'협찬':'내돈내산')+'] '+pl+' 다녀왔어요\n\n웨이팅 20분, 그래도 아깝지 않았던 곳.',hashtags:['맛집추천','솔직후기','주말데이트'],threads:pl+' 다녀왔는데 웨이팅 20분이 하나도 안 아까웠어요. 사진 보고 판단해 주세요.'}});
  },1200)});
}
})();

/* build 2026-12-10a */
