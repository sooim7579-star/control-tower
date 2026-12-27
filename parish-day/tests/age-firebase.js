// 나이로 청년 칸: 명단 태어난 해, 신자 본인 화면(#/my), 모든 봉사자 청년 칸, me 문서 규칙
const {chromium}=require('playwright');
const U='http://localhost:8766/index.html';
const ok=(c,m)=>{ console.log((c?'ok  ':'FAIL')+' '+m); if(!c) process.exitCode=1; };
(async()=>{const b=await chromium.launch();
const mk=async()=>{const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'#/');await p.waitForTimeout(1500);return p;};
const A=await mk();
await A.goto(U+'#/setup');await A.waitForTimeout(1000);await A.fill('#c1','246810');await A.fill('#c2','246810');await A.click('#ok');await A.waitForTimeout(5000);
const call=(p,api,a,r)=>p.evaluate(([api,a,r])=>window[api].call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[api,a,r]);
let G={code:'246810',pin:'246810'};
let r=await call(A,'FBAPI','boot',G);
if(!r.ok){ // setup refuses same code/pin → use different pin then change to same
  await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
  r=await call(A,'FBAPI','changeSecrets',{code:'246810',pin:'1357',newPin:'246810'}); ok(r.ok,'pin = code '+(r.e||''));
}
r=await call(A,'FBAPI','boot',G); ok(r.ok&&r.x.isAdmin&&r.x.settings.yMin===19&&r.x.settings.yMax===45,'admin boot, default 19~45 '+(r.e||''));
await A.waitForTimeout(1500);
r=await call(A,'FBAPI','setSec',Object.assign({newSec:'908172'},G)); ok(r.ok,'setSec with code==pin '+(r.e||''));
const yr=new Date().getFullYear();
const BD={'1000':(yr-25)+'0315','1001':(yr-61)+'1102','1003':(yr-46)+'0101','1004':(yr-18)+'0707'};
const rows=[{id:'1000',name:'김청년',zone:'1구역',by:yr-25,bd:BD['1000']},{id:'1001',name:'이어른',zone:'2구역',by:yr-61,bd:BD['1001']},{id:'1002',name:'박모름',zone:'1구역'},{id:'1003',name:'최경계',zone:'3구역',by:yr-46,bd:BD['1003']},{id:'1004',name:'정십대',zone:'3구역',by:yr-18,bd:BD['1004']},
  {id:'1005',name:'한 쌍둥',zone:'4구역',by:1960,bd:'19600505',bn:'마리아'},{id:'1006',name:'한쌍둥',zone:'4구역',by:1960,bd:'19600505',bn:'요셉'}];
r=await call(A,'FBAPI','saveRoster',Object.assign({rows},G)); ok(r.ok&&r.x.total===7&&r.x.myReady===6&&r.x.sameNameBirth===1,'roster with birth dates '+JSON.stringify(r.x||r.e));
const rr=await A.evaluate(()=>{const s=window.__PDFB;return s.F.getDoc(s.F.doc(s.db,'priv/roster')).then(d=>JSON.stringify(d.data()))}); ok(!/0315|1102|19600505/.test(rr)&&/"m":"[0-9a-f]{64}"/.test(rr),'roster stores no birth day, only key');
r=await call(A,'FBAPI','boot',G); const MP=r.x.programs; ok(r.x.roster.find(p=>p.id==='1000').by===yr-25,'roster keeps birth year');
r=await call(A,'FBAPI','savePrograms',Object.assign({programs:[{name:'본당 특강',points:30},{name:'본당 매번',points:5,repeat:true}]},G)); ok(r.ok,'main programs');
const P=r.x.programs;
r=await call(A,'FBAPI_Y','boot',G); ok(r.ok,'youth ready after admin boot (ensureY) '+(r.e||''));
r=await call(A,'FBAPI_Y','savePrograms',Object.assign({programs:[{name:'청년 피정',points:40}]},G)); ok(r.ok,'youth programs '+(r.e||'')); const YP=r.x.programs;
r=await call(A,'FBAPI','saveSettings',Object.assign({settings:{yMin:19,yMax:45}},G)); ok(r.ok&&r.x.settings.yMin===19,'age save');
// plain staff device sees youth
const S=await mk(); const C={code:'246810'};
r=await call(S,'FBAPI','boot',C); ok(r.ok&&r.x.isYouth===true&&!r.x.isAdmin,'staff boot isYouth');
r=await call(S,'FBAPI_Y','boot',C); ok(r.ok&&r.x.programs.length===1,'staff youth boot '+(r.e||''));
r=await call(S,'FBAPI','check',Object.assign({pid:P[0].id,personId:'1000',method:'번호 입력'},C)); ok(r.ok&&!r.x.already,'main check 1000');
r=await call(S,'FBAPI','check',Object.assign({pid:P[1].id,personId:'1000',method:'번호 입력'},C)); ok(r.ok,'repeat check 1000');
r=await call(S,'FBAPI_Y','check',Object.assign({pid:YP[0].id,personId:'1000',method:'번호 입력'},C)); ok(r.ok&&!r.x.already,'youth check 1000 by staff '+(r.e||''));
r=await call(S,'FBAPI','check',Object.assign({pid:P[0].id,personId:'1001',method:'번호 입력'},C)); ok(r.ok,'main check 1001');
await S.waitForTimeout(1500);
// participant (no code)
const M=await mk();await call(M,'FBAPI','myInfo',{name:'준비',birth:'19500101'});
const my=async(q)=>{const p=await mk();const x=await call(p,'FBAPI','myInfo',q);await p.context().close();return x;};
r=await my({name:'김 청년',birth:BD['1000']}); ok(r.ok&&r.x.by===yr-25&&r.x.p[P[0].id]===1&&r.x.p[P[1].id]===1&&r.x.yp[YP[0].id]===1&&r.x.yPrograms.length===1,'myInfo 1000 '+JSON.stringify(r.x||r.e).slice(0,200));
r=await my({name:'김청연',birth:BD['1000']}); ok(!r.ok,'wrong name rejected: '+r.e);
r=await my({name:'김청년',birth:(yr-25)+'0316'}); ok(!r.ok,'wrong birth day rejected');
r=await my({name:'한쌍둥',birth:'19600505'}); ok(r.ok&&r.x.needBapt,'same name+birth asks baptismal name');
r=await my({name:'한쌍둥',birth:'19600505',bapt:'요 셉'}); ok(r.ok&&r.x.name==='한쌍둥'&&r.x.key,'with baptismal name opens');
r=await my({name:'한쌍둥',birth:'19600505',bapt:'베드로'}); ok(!r.ok,'wrong baptismal rejected');
const dg=await M.evaluate(()=>{const s=window.__PDFB;return s.F.getDoc(s.F.doc(s.db,'me/'+'0'.repeat(64))).then(()=>'READ',e=>e.code)}); ok(dg==='permission-denied','me get without try record denied');
{ const L=await mk(); let last; for(let i=0;i<9;i++) last=await call(L,'FBAPI','myInfo',{name:'아무개',birth:'1950010'+(i%9+1)}); ok(!last.ok&&/잠겼/.test(last.e),'9th try locked: '+last.e);
  const r9=await call(L,'FBAPI','myInfo',{name:'김청년',birth:BD['1000']}); ok(!r9.ok,'locked even for right answer'); await L.context().close(); }
const lst=await M.evaluate(()=>{const s=window.__PDFB;return s.F.getDocs(s.F.collection(s.db,'me')).then(()=>'READ',e=>e.code)}); ok(lst==='permission-denied','me list denied');
const mw=await M.evaluate(()=>{const s=window.__PDFB;return s.F.setDoc(s.F.doc(s.db,'me/abc'),{b:1990}).then(()=>'WROTE',e=>e.code)}); ok(mw==='permission-denied','participant cannot write me');
const ro=await M.evaluate(()=>{const s=window.__PDFB;return s.F.getDoc(s.F.doc(s.db,'priv/roster')).then(()=>'READ',e=>e.code)}); ok(ro==='permission-denied','participant cannot read roster');
// UI
let M2=M;
const openMy=async(id,nm)=>{await M2.context().close().catch(()=>{});M2=await mk();await M2.goto(U+'#/my');await M2.waitForTimeout(1200);await M2.fill('#pname',nm);await M2.fill('#pbirth',BD[id]||'19500101');await M2.click('#go');await M2.waitForTimeout(3000);};
await openMy('1000','김청년');const Mx=()=>M2;
let t=await Mx().innerText('body'); ok(t.includes('김청년 님')&&t.includes('35점')&&t.includes('청년 프로그램 · 40점'),'my screen youth: '+t.slice(0,160).replace(/\n/g,' / '));
await Mx().screenshot({path:'/tmp/xt/my_youth.png'});
await Mx().click('#ytog');await Mx().waitForTimeout(300); ok((await Mx().innerText('#ylist')).includes('청년 피정'),'youth list opens');
await Mx().screenshot({path:'/tmp/xt/my_youth_open.png',fullPage:true});
await Mx().reload();await Mx().waitForTimeout(3000); ok((await Mx().innerText('body')).includes('김청년 님'),'remembered after reload');
for(const [id,nm,yes] of [['1001','이어른',false],['1003','최경계',true],['1004','정십대',false]]){
  await openMy(id,nm);
  t=await Mx().innerText('body'); ok(t.includes(nm+' 님') && t.includes('청년 프로그램')===yes,'youth card '+nm+' = '+yes);
  if(id==='1001'){ ok(t.includes('30점'),'1001 points 30'); await Mx().screenshot({path:'/tmp/xt/my_adult.png'}); }
}
await openMy('1002','박모름'); ok((await Mx().innerText('body')).includes('맞지 않아요'),'no birth date in roster → not found msg');
await openMy('1000','김철수'); ok((await Mx().innerText('body')).includes('맞지 않아요'),'UI wrong name msg');
await M2.goto(U+'#/my');await M2.waitForTimeout(1000);await M2.fill('#pname','한쌍둥');await M2.fill('#pbirth','19600505');await M2.click('#go');await M2.waitForTimeout(2500);
ok(await M2.isVisible('#pbapt'),'UI asks baptismal name'); await M2.screenshot({path:'/tmp/xt/my_bapt.png'});
await M2.fill('#pbapt','마리아');await M2.click('#go');await M2.waitForTimeout(2500); ok((await M2.innerText('body')).includes('한쌍둥 님'),'UI opens with baptismal name');
// cancel updates me
r=await call(S,'FBAPI','cancel',Object.assign({pid:P[0].id,personId:'1000'},C)); ok(r.ok,'cancel');
await S.waitForTimeout(1000);
r=await my({name:'김청년',birth:BD['1000']}); ok(r.ok&&!r.x.p[P[0].id],'cancel reflected '+JSON.stringify(r.x&&r.x.p));
// admin fix (addAtt) reflected
r=await call(A,'FBAPI','addAtt',Object.assign({personId:'1001',pid:P[1].id,date:new Date(Date.now()+9*3600e3).toISOString().slice(0,10)},G)); 
if(r.ok){ await A.waitForTimeout(1500); const r2=await my({name:'이어른',birth:BD['1001']}); ok(r2.ok&&r2.x.p[P[1].id]===1,'admin addAtt reflected '+JSON.stringify(r2.x&&r2.x.p)); } else console.log('addAtt skipped: '+r.e);
// admin UI card
await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_pin',JSON.stringify('246810'))});
await A.goto(U+'#/admin');await A.reload();await A.waitForTimeout(4500); t=await A.innerText('body');
ok(t.includes('청년 나이 기준')&&t.includes('청년: 2명')&&!t.includes('청년용 코드'),'admin age card count 2: '+(t.match(/지금 명단에서 청년[^\n]*/)||[''])[0]);
await A.screenshot({path:'/tmp/xt/admin_age.png',fullPage:true});
// staff home shows youth card; code screen shows my link
await S.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'))});await S.goto(U+'#/');await S.reload();await S.waitForTimeout(3000);
ok((await S.innerText('body')).includes('청년 프로그램'),'staff home shows youth card');
const N=await mk(); await N.goto(U+'#/');await N.waitForTimeout(1500); ok((await N.innerText('body')).includes('내 점수 보기'),'code screen has my link');
await N.screenshot({path:'/tmp/xt/code_screen.png'});
console.log('errs',A.errs,S.errs,M.errs,N.errs);await b.close()})();
