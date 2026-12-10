/* 웹앱(snap/)의 글자 사전과 카드·릴스·썸네일 그리기 코드를 앱으로 가져옴.
   그리기 코드는 웹과 똑같이 두고, 캔버스만 앱의 Skia 캔버스로 바꿔 끼워 기기 안에서 그림.
   사용: node scripts/gen-from-web.js  (웹을 고친 뒤 다시 실행) */
const fs = require('fs');
const path = require('path');
const WEB = path.join(__dirname, '..', '..', 'snap');
const OUT = path.join(__dirname, '..', 'src', 'gen');
fs.mkdirSync(OUT, { recursive: true });

/* ---------- 1) 글자 사전 ---------- */
const i18n = fs.readFileSync(path.join(WEB, 'i18n.js'), 'utf8');
const ds = i18n.indexOf('var D={');
const de = i18n.indexOf('\n};', ds);
if (ds < 0 || de < 0) throw new Error('i18n D not found');
const dict = i18n.slice(ds + 6, de + 2);
fs.writeFileSync(path.join(OUT, 'dict.js'), '/* 자동 생성: snap/i18n.js 에서 가져옴. 직접 고치지 말 것 */\nexport default ' + dict + ';\n');

/* ---------- 2) 그리기 코드 ---------- */
const app = fs.readFileSync(path.join(WEB, 'app.js'), 'utf8');
function grabFn(name) {
  const re = new RegExp('\\nfunction ' + name + '\\(');
  const m = re.exec(app);
  if (!m) throw new Error('function not found: ' + name);
  let i = app.indexOf('{', m.index), depth = 0, inStr = null, esc = false;
  for (let j = i; j < app.length; j++) {
    const c = app[j];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === inStr) inStr = null; continue; }
    if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
    if (c === '/' && app[j + 1] === '*') { j = app.indexOf('*/', j + 2) + 1; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return app.slice(m.index + 1, j + 1); }
  }
  throw new Error('unbalanced: ' + name);
}
function grabLine(start) {
  const i = app.indexOf('\n' + start);
  if (i < 0) throw new Error('line not found: ' + start);
  return app.slice(i + 1, app.indexOf('\n', i + 1));
}
function grabVarBlock(start) { // var X=[ ... ]; 여러 줄
  const i = app.indexOf('\n' + start);
  if (i < 0) throw new Error('block not found: ' + start);
  const e = app.indexOf('\n];', i);
  return app.slice(i + 1, e + 3);
}

const FNS = ['cover', 'smart', 'wrap', 'bwrap', 'rr', 'srcOf', 'lookOf', 'starPath', 'markText', 'accentOf', 'hlWords', 'richLine', 'pill', 'bookmark',
  'curTpl', 'hexHsl', 'hsl', 'photoHue', 'premPal', 'sp', 'lines', 'fitTitle', 'bookmarkLine', 'grainFill', 'drawPremium', 'easeOut', 'easeBack', 'ytData'];
let out = [];
out.push(grabVarBlock('var LOOKS=['));
out.push(grabLine('var VIVID='));
out.push(grabLine('var SERIFK='));
out.push(grabLine('var MOOD_TPL='));
FNS.forEach(n => out.push(grabFn(n)));

/* 카드: DOM에 붙이는 부분만 바꿔서, 다 그린 캔버스 목록을 돌려줌 */
let rc = grabFn('renderCards');
const rcFixes = [
  [/var box=\$\('#cardsBox'\);box\.innerHTML='';cardBlobs=\[\];var gen=\+\+cardGen;\$\('#shareCards'\)\.disabled=true;\$\('#saveCards'\)\.disabled=true;/, 'var outC=[];'],
  [/place=\(\$\('#place'\)\.value\|\|''\)\.trim\(\)/, "place=(ENV.place||'').trim()"],
  [/box\.appendChild\(c\);\s*c\.toBlob\([\s\S]*?'image\/jpeg',0\.92\);\s*\}\);\s*\}$/, 'outC.push(c);\n  });\n  return outC;\n}'],
];
rcFixes.forEach(([a, b]) => { if (!a.test(rc)) throw new Error('renderCards patch failed: ' + a); rc = rc.replace(a, b); });
out.push(rc);

/* 영상: 화면 녹화 대신 한 장면씩 정확한 시각으로 그려 파일로 만듦(끊김·잘림 없음) */
let mv = grabFn('makeVideo');
const s1 = mv.indexOf('  /* 인스타·유튜브가 길이를');
const s2 = mv.indexOf('  /* ---- 세로 릴스 ---- */');
if (s1 < 0 || s2 < 0) throw new Error('makeVideo split failed');
mv = mv.slice(0, s1) +
  "  st.total=total;st.segs=segs;\n" +
  "  st.drawAt=function(t){var acc=0,k=0;for(;k<segs.length;k++){if(t<acc+segs[k].d)break;acc+=segs[k].d}if(k>=segs.length){k=segs.length-1;acc=total-segs[k].d}\n" +
  "    var s=segs[k],p=Math.min(1,(t-acc)/s.d);var mm=media[s.i];if(s.t==='clip'&&mm&&mm.kind==='video'&&mm.el&&mm.el.__seek)mm.el.__seek(t-acc);\n" +
  "    if(land)drawLand(s,p);else if(o.tpl)drawReelPrem(s,p,(t-acc),t,k);else drawReel(s,p,(t-acc),t);};\n" +
  mv.slice(s2);
out.push(mv);

let rt = grabFn('renderThumb');
rt = rt.replace("var c=$('#thumbCv')", 'var c=ENV.thumbCanvas()').replace("c.toBlob(function(b){thumbBlob=b},'image/jpeg',0.92);", 'return c;');
let rtc = grabFn('renderThumbClean');
rtc = rtc.replace("var c=$('#thumbCv')", 'var c=ENV.thumbCanvas()').replace("c.toBlob(function(b){thumbBlob=b},'image/jpeg',0.92);", 'return c;');
if (rt.indexOf('ENV.thumbCanvas') < 0 || rt.indexOf('return c;') < 0 || rtc.indexOf('return c;') < 0) throw new Error('thumb patch failed');
out.push(rt, rtc);

const body = out.join('\n');
/* 남은 화면(DOM) 참조가 있으면 실패 */
const bad = body.match(/\$\('#|\$\$\(|localStorage|requestAnimationFrame|\.toBlob|document\.(?!createElement)/g);
if (bad) throw new Error('DOM refs left: ' + [...new Set(bad)].join(', '));

const file = `/* 자동 생성: snap/app.js 의 그리기 코드를 그대로 가져옴(scripts/gen-from-web.js). 직접 고치지 말 것 */
/* eslint-disable */
export function makeDraw(ENV){
var document=ENV.document,CFG=ENV.CFG,T=ENV.T,LANG=ENV.LANG,FB=ENV.FB,FD=ENV.FD,FDW=ENV.FDW,SERIF='"Instrument Serif"';
var media=ENV.media,result=ENV.result,cardStyle=ENV.cardStyle||'auto',thumbStyle=ENV.thumbStyle||'impact';
${body}
return {LOOKS:LOOKS,lookOf:lookOf,renderCards:renderCards,makeVideo:makeVideo,renderThumb:renderThumb,ytData:ytData,curTpl:curTpl,premPal:premPal,srcOf:srcOf,smart:smart,wrap:wrap,bwrap:bwrap,rr:rr};
}
`;
fs.writeFileSync(path.join(OUT, 'webdraw.js'), file);
console.log('ok', Object.keys(eval('(' + dict.replace(/;\s*$/, '') + ')')).length, 'keys,', body.length, 'chars of drawing code');
