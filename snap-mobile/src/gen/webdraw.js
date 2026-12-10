/* 자동 생성: snap/app.js 의 그리기 코드를 그대로 가져옴(scripts/gen-from-web.js). 직접 고치지 말 것 */
/* eslint-disable */
export function makeDraw(ENV){
var document=ENV.document,CFG=ENV.CFG,T=ENV.T,LANG=ENV.LANG,FB=ENV.FB,FD=ENV.FD,FDW=ENV.FDW,SERIF='"Instrument Serif"';
var media=ENV.media,result=ENV.result,cardStyle=ENV.cardStyle||'auto',thumbStyle=ENV.thumbStyle||'impact';
var LOOKS=[
  {id:'none',k:'lkNone'},
  {id:'butter',k:'lkButter',temp:28,tint:3,exp:9,con:-4,fade:10,sat:1.06,vib:.1,glow:.24,hi:[255,232,190],hiA:.2,grain:3},
  {id:'milk',k:'lkMilk',temp:4,tint:7,exp:17,con:-14,fade:20,sat:.9,glow:.36,hi:[255,244,240],hiA:.16,grain:2},
  {id:'tasty',k:'lkTasty',temp:10,tint:-1,exp:4,con:10,fade:2,sat:1.12,vib:.18,glow:.08,vig:.16},
  {id:'fresh',k:'lkFresh',temp:-24,tint:-5,exp:11,con:8,fade:4,sat:1.16,vib:.25,glow:.14,hi:[236,248,255],hiA:.12},
  {id:'film',k:'lkFilm',temp:8,tint:-6,exp:2,con:6,fade:26,sat:.86,glow:.08,sh:[24,70,66],shA:.26,hi:[255,222,176],hiA:.14,grain:12,vig:.2}
];
var VIVID=[{h:52,c:'#FFE135',ink:'#111'},{h:28,c:'#FF7A1A',ink:'#111'},{h:350,c:'#FF3D7F',ink:'#fff'},{h:150,c:'#2EF0A0',ink:'#111'},{h:200,c:'#38D6FF',ink:'#111'},{h:262,c:'#9B6BFF',ink:'#fff'}];
var SERIFK={ko:'Noto Serif KR',ja:'Noto Serif JP','zh-CN':'Noto Serif SC','zh-TW':'Noto Serif TC'}[LANG]||'Noto Serif';
var MOOD_TPL={cozy:'edit',retro:'film',fresh:'mini',calm:'mini',vivid:'full',luxe:'full'};
function cover(ctx,src,x,y,w,h,zoom,px,py){
  var sw=src.naturalWidth||src.videoWidth||src.width,sh=src.naturalHeight||src.videoHeight||src.height;if(!sw||!sh)return;
  var s=Math.max(w/sw,h/sh)*(zoom||1);var dw=sw*s,dh=sh*s;
  var dx=x+(w-dw)*(px==null?.5:px),dy=y+(h-dh)*(py==null?.5:py);
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(src,dx,dy,dw,dh);ctx.restore();
}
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
function bwrap(ctx,text,maxW){var l=wrap(ctx,text,maxW),n=l.length;if(n<2)return l;var w=maxW,mw=Math.max.apply(null,String(text).split(/\s+/).map(function(t){return ctx.measureText(t).width}));while(w-12>=mw&&w>maxW*.45){var t=wrap(ctx,text,w-12);if(t.length!==n)break;w-=12;l=t}return l}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function srcOf(i){var m=media[i%media.length];return m?m.el:null}
function lookOf(id){for(var i=0;i<LOOKS.length;i++)if(LOOKS[i].id===id)return LOOKS[i];return LOOKS[0]}
function starPath(x,cx,cy,r){x.beginPath();x.moveTo(cx,cy-r);x.quadraticCurveTo(cx+r*.14,cy-r*.14,cx+r,cy);x.quadraticCurveTo(cx+r*.14,cy+r*.14,cx,cy+r);x.quadraticCurveTo(cx-r*.14,cy+r*.14,cx-r,cy);x.quadraticCurveTo(cx-r*.14,cy-r*.14,cx,cy-r);x.closePath()}
function markText(x,W,dark,y){if(CFG.MARK===false||!CFG.MARK_TEXT)return;x.font='500 22px "'+FB+'"';x.fillStyle=dark?'rgba(255,255,255,.6)':'rgba(18,17,23,.45)';x.textAlign='right';x.fillText(CFG.MARK_TEXT,W-72,y);x.textAlign='left'}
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
function hlWords(cd){
  var t=String(cd.title||'').trim();if(!t)return [];
  if(cd.hl)return String(cd.hl).split(/\s+/).filter(Boolean);
  var ws=t.split(/\s+/),n=ws.filter(function(w){return /\d/.test(w)});
  return n.length?n.slice(0,2):[ws[ws.length-1]];
}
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
function curTpl(){return cardStyle==='auto'?(MOOD_TPL[((result&&result.art)||{}).mood]||'edit'):cardStyle}
function hexHsl(h){h=String(h||'').replace('#','');if(h.length!==6)return null;var r=parseInt(h.slice(0,2),16)/255,g=parseInt(h.slice(2,4),16)/255,b=parseInt(h.slice(4,6),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,s=0,hu=0,d=mx-mn;if(d){s=d/(1-Math.abs(2*l-1));hu=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;hu*=60;if(hu<0)hu+=360}return{h:hu,s:s,l:l}}
function hsl(h,s,l){return 'hsl('+Math.round(h)+','+Math.round(s*100)+'%,'+Math.round(l*100)+'%)'}
function photoHue(src){try{var c=document.createElement('canvas');c.width=c.height=40;var g=c.getContext('2d');g.drawImage(src,0,0,40,40);var d=g.getImageData(0,0,40,40).data,sx=0,sy=0,wt=0;for(var i=0;i<d.length;i+=4){var r=d[i]/255,gg=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),s=mx-mn;if(s<.12||mx<.2)continue;var h=mx===r?((gg-b)/s)%6:mx===gg?(b-r)/s+2:(r-gg)/s+4;h*=60;if(h<0)h+=360;var a=h*Math.PI/180;sx+=Math.cos(a)*s;sy+=Math.sin(a)*s;wt+=s}if(wt<1)return 30;var hu=Math.atan2(sy,sx)*180/Math.PI;return hu<0?hu+360:hu}catch(e){return 30}}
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
function easeOut(t){t=Math.max(0,Math.min(1,t));return 1-Math.pow(1-t,3)}
function easeBack(t){t=Math.max(0,Math.min(1,t));var c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)}
function ytData(){var y=result.yt||{};return {title:y.title||result.title||'',shorts:y.shorts_title||'',desc:y.desc||'',tags:y.tags||result.tags||[],thumb:y.thumb||(result.reel||{}).hook||result.title||'',sub:y.thumb_sub||'',n:y.n||1,lines:(y.lines&&y.lines.some(Boolean))?y.lines:((result.reel||{}).lines||[])}}
function renderCards(){
  var outC=[];
  var cards=(result.cards||[]).slice(0,9).map(function(c){return c}),W=1080,H=1350,place=(ENV.place||'').trim(),st=curTpl(),prem=['edit','mini','full','film'].indexOf(st)>=0;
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
    outC.push(c);
  });
  return outC;
}
function makeVideo(o){
  var cv=o.cv,x=cv.getContext('2d'),W=cv.width,H=cv.height,land=W>H,st={stop:false};
  var hk=media[o.hookI||0],ac=accentOf((hk&&hk.el)||document.createElement('canvas'));
  var segs=[{t:'hook',d:land?2.6:2.0,i:(o.hookI||0)}];
  media.forEach(function(m,i){var base=land?3.4:(o.tpl?2.3:1.9);segs.push({t:'clip',i:i,d:m.kind==='video'?Math.min(land?6:4,Math.max(2,(m.dur||3))):base,txt:o.lines[i]||''})});
  segs[0].d=land?2.6:(o.tpl?2.6:2.0);segs.push({t:'outro',d:land?2.6:(o.tpl?3.0:2.4),i:(o.hookI||0)});
  var total=segs.reduce(function(a,s){return a+s.d},0);
  st.total=total;st.segs=segs;
  st.drawAt=function(t){var acc=0,k=0;for(;k<segs.length;k++){if(t<acc+segs[k].d)break;acc+=segs[k].d}if(k>=segs.length){k=segs.length-1;acc=total-segs[k].d}
    var s=segs[k],p=Math.min(1,(t-acc)/s.d);var mm=media[s.i];if(s.t==='clip'&&mm&&mm.kind==='video'&&mm.el&&mm.el.__seek)mm.el.__seek(t-acc);
    if(land)drawLand(s,p);else if(o.tpl)drawReelPrem(s,p,(t-acc),t,k);else drawReel(s,p,(t-acc),t);};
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
function renderThumb(y){
  if(thumbStyle==='clean')return renderThumbClean(y);
  var c=ENV.thumbCanvas(),x=c.getContext('2d'),W=c.width,H=c.height,pi=Math.max(0,Math.min(media.length-1,(y.n||1)-1)),src=srcOf(pi);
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
  return c;
}
function renderThumbClean(y){
  var c=ENV.thumbCanvas(),x=c.getContext('2d'),W=c.width,H=c.height,pi=Math.max(0,Math.min(media.length-1,(y.n||1)-1)),src=srcOf(pi),band=230;
  x.fillStyle='#121117';x.fillRect(0,0,W,H);if(src)smart(x,src,0,0,W,H-band+60,1.0,pi);
  var g=x.createLinearGradient(0,H-band-90,0,H-band+60);g.addColorStop(0,'rgba(18,17,23,0)');g.addColorStop(1,'#121117');x.fillStyle=g;x.fillRect(0,H-band-90,W,150);
  x.fillStyle='#121117';x.fillRect(0,H-band+60,W,band);
  var size=88;x.font='800 '+size+'px "'+FB+'"';while(size>56&&x.measureText(y.thumb).width>W-150){size-=4;x.font='800 '+size+'px "'+FB+'"'}
  x.fillStyle='#fff';x.fillText(y.thumb,72,H-70);
  starPath(x,86,H-70-size-26,14);x.fillStyle='#e9cf8f';x.fill();
  if(y.sub){x.font='700 32px "'+FB+'"';x.fillStyle='#e9cf8f';x.fillText(y.sub,112,H-70-size-14)}
  return c;
}
return {LOOKS:LOOKS,lookOf:lookOf,renderCards:renderCards,makeVideo:makeVideo,renderThumb:renderThumb,ytData:ytData,curTpl:curTpl,premPal:premPal,srcOf:srcOf,smart:smart,wrap:wrap,bwrap:bwrap,rr:rr};
}
