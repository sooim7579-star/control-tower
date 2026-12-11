const fs=require('fs');
const T=JSON.parse(fs.readFileSync(process.argv[2],'utf8')); // texts
const W=360,H=+(process.argv[4]||720);
const LF=T.lf?[500,700,900].map(w=>`@font-face{font-family:L;font-weight:${w};src:url(${T.lf}_${w}.ttf)}`).join('')+(T.lf2?[500,700,900].map(w=>`@font-face{font-family:L2;font-weight:${w};src:url(${T.lf2}_${w}.ttf)}`).join(''):''):'';
const css=LF+`
@font-face{font-family:K;font-weight:500;src:url(NotoSansKR_500Medium.ttf)}
@font-face{font-family:K;font-weight:700;src:url(NotoSansKR_700Bold.ttf)}
@font-face{font-family:K;font-weight:900;src:url(NotoSansKR_900Black.ttf)}
@font-face{font-family:IS;src:url(InstrumentSerif_400Regular_Italic.ttf)}
*{margin:0;padding:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;font-family:${T.lf?(T.lf2?'L2,L,':'L,'):''}K,sans-serif;color:#fff;
 background:radial-gradient(120% 60% at 80% 0%,#3a2d6b 0%,rgba(58,45,107,0) 60%),radial-gradient(90% 50% at 0% 100%,#2a1f4f 0%,rgba(0,0,0,0) 70%),linear-gradient(180deg,#1a1533,#0e0b1d);position:relative}
.top{position:absolute;left:26px;right:22px;top:${Math.round(H*0.055)}px}
.brand{display:flex;align-items:center;gap:7px;font-family:IS;font-size:17px;color:#fff;opacity:.9;margin-bottom:${Math.round(H*0.03)}px}
.brand i{width:20px;height:20px;border-radius:6px;background:#0b0918;border:1px solid rgba(232,194,122,.5);display:grid;place-items:center;color:#e8c27a;font-style:normal;font-size:11px}
.eb{font-size:9.5px;letter-spacing:2.6px;color:#e8c27a;font-weight:700;margin-bottom:10px;display:flex;align-items:center;gap:8px}
.eb:before{content:'';width:18px;height:1px;background:#e8c27a}
.eb b{background:#e8c27a;color:#1a1533;font-size:8px;letter-spacing:1px;padding:2px 6px;border-radius:9px}
h1{font-size:${T.hs||31}px;line-height:1.22;font-weight:900;letter-spacing:-.6px;word-break:keep-all}
h1 g{color:#f0c97e}
p.sub{margin-top:12px;font-size:13px;line-height:1.55;color:rgba(255,255,255,.72);font-weight:500;word-break:keep-all}
.vis{position:absolute;left:0;right:0;bottom:0;top:${Math.round(H*0.37)}px}
.ph{position:absolute;border-radius:30px;background:#07060f;padding:7px;box-shadow:0 24px 50px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08)}
.ph img{display:block;width:100%;border-radius:24px}
.cd{position:absolute;border-radius:12px;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.5)}
.cd img{display:block;width:100%}
.chip{position:absolute;background:rgba(255,255,255,.95);color:#1a1533;font-size:11px;font-weight:700;padding:6px 11px;border-radius:20px;box-shadow:0 8px 20px rgba(0,0,0,.35);white-space:nowrap}
.chip.d{background:#f0c97e}
`;
const ph=(src,l,t,w,rot=0,z=1)=>`<div class=ph style="left:${l}px;top:${t}px;width:${w}px;transform:rotate(${rot}deg);z-index:${z}"><img src="${src}"></div>`;
const cd=(src,l,t,w,rot=0,z=1,r=12)=>`<div class=cd style="left:${l}px;top:${t}px;width:${w}px;transform:rotate(${rot}deg);z-index:${z};border-radius:${r}px"><img src="${src}"></div>`;
const chip=(s,l,t,d,z=9)=>`<div class="chip${d?' d':''}" style="${l<0?'right:'+(-l):'left:'+l}px;top:${t}px;z-index:${z}">${s}</div>`;
const F=T.f;
const vis=[
 ()=>cd('cafe1.jpg',16,56,132,-8,1)+cd('br1.jpg',212,56,132,8,1)+ph('reel_1.jpg',98,0,164,0,3)+cd('thumb_be.jpg',46,292,268,0,4,10)+chip(F[0].c[0],14,36,1)+chip(F[0].c[1],150,-14,1)+chip(F[0].c[2],262,36,1)+chip(F[0].c[3],34,276,1),
 ()=>cd('cafe1.jpg',18,40,150,-7,1)+cd('br1.jpg',105,10,150,0,3)+cd('beach1.jpg',192,40,150,7,2)+chip(F[1].c[0],22,250)+chip(F[1].c[1],118,225,1)+chip(F[1].c[2],210,250)+
   `<div style="position:absolute;left:30px;right:30px;top:300px;background:rgba(255,255,255,.07);border:1px solid rgba(240,201,126,.35);border-radius:16px;padding:14px 16px;font-size:12px;line-height:1.6;color:rgba(255,255,255,.85)"><div style="color:#f0c97e;font-size:9px;letter-spacing:2px;font-weight:700;margin-bottom:6px">${F[1].boxT}</div>${F[1].box}</div>`,
 ()=>cd('br1.jpg',26,0,150,-3,4)+cd('br2.jpg',186,22,150,3,3)+cd('br3.jpg',26,198,150,2,2)+cd('br4.jpg',186,218,150,-2,1)+chip(F[2].c[0],44,400,1)+chip(F[2].c[1],170,400),
 ()=>ph('reel_1.jpg',24,0,150,-4,2)+ph('reel_8.jpg',186,14,150,4,1)+cd('thumb_br.jpg',40,262,280,0,3,10)+chip(F[3].c[0],30,248,1)+chip(F[3].c[1],-14,248),
 ()=>ph('shorts.png',20,10,190,-3,1)+ph('sh_title_bold.jpg',196,40,148,5,2)+chip(F[4].c[0],200,24,1)+chip(F[4].c[1],30,0),
 ()=>ph('sh_duo_stack_bold.jpg',14,0,168,-3,1)+ph('sh_duo_side_serif.jpg',180,18,168,3,2)+chip(F[5].c[0],40,320,1)+chip(F[5].c[1],206,336,1),
];
F.forEach((f,i)=>{
 const html=`<!doctype html><html><head><meta charset=utf-8><style>${css}</style></head><body>
<div class=top><div class=brand><i>✦</i>WannaStar</div><div class=eb>${f.eb}${f.nw?'<b>'+f.nw+'</b>':''}</div><h1>${f.h}</h1><p class=sub>${f.s}</p></div>
<div class=vis>${vis[i]()}</div><script>document.fonts.ready.then(function(){var t=document.querySelector('.top'),v=document.querySelector('.vis');var b=t.getBoundingClientRect().bottom+16;if(b>v.offsetTop)v.style.top=b+'px';})</script></body></html>`;
 fs.writeFileSync(`${process.argv[3]}/f${i+1}.html`,html);
});
