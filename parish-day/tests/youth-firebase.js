const {chromium}=require('playwright');
const U='http://localhost:8766/index.html';
const ok=(c,m)=>{ console.log((c?'ok  ':'FAIL')+' '+m); if(!c) process.exitCode=1; };
(async()=>{const b=await chromium.launch();
const mk=async()=>{const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'#/');await p.waitForTimeout(1500);return p;};
const A=await mk();
await A.goto(U+'#/setup');await A.waitForTimeout(1000);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
const call=(p,api,a,r)=>p.evaluate(([api,a,r])=>window[api].call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[api,a,r]);
const G={code:'246810',pin:'1357'};
const rows=Array.from({length:30},(_,i)=>({id:String(1000+i),name:'사람'+i,zone:((i%3)+1)+'구역'}));
await call(A,'FBAPI','setSec',Object.assign({newSec:'908172'},G)); let r=await call(A,'FBAPI','saveRoster',Object.assign({rows},G)); ok(r.ok,'roster');
r=await call(A,'FBAPI_Y','boot',G); ok(r.ok,'youth ready (admin boot makes y/config) '+(r.e||''));
r=await call(A,'FBAPI','setYouthCode',Object.assign({youthCode:'246810'},G)); ok(!r.ok,'ycode same as code rejected');
r=await call(A,'FBAPI','setYouthCode',Object.assign({youthCode:'1357'},G)); ok(!r.ok,'ycode bad');
r=await call(A,'FBAPI','setYouthCode',Object.assign({youthCode:'777777'},G)); ok(r.ok,'set ycode '+(r.e||''));
const Y={code:'777777',pin:'1357'};
r=await call(A,'FBAPI_Y','boot',Y); ok(r.ok && r.x.programs.length===0 && r.x.isYouth && r.x.settings.eventName==='청년 프로그램' && r.x.roster.length===30,'youth boot '+(r.e||''));
r=await call(A,'FBAPI','boot',Y); ok(r.ok && r.x.programs.length===14 && r.x.isYouth,'main boot with ycode: 14 progs, isYouth');
r=await call(A,'FBAPI_Y','savePrograms',Object.assign({programs:[{name:'청년 피정',points:30,date:'2027-03-01'},{name:'청년 봉사',points:20,date:'2027-05-01'},{name:'청년 모임',points:5}]},Y)); ok(r.ok && r.x.programs.length===3,'youth programs');
const YP=r.x.programs;
r=await call(A,'FBAPI','boot',Y); const MP=r.x.programs; ok(MP.length===14 && !MP.some(p=>/청년 피정/.test(p.name)),'main list untouched');
// checks
for(const id of ['1001','1002']){ for(const p of YP){ r=await call(A,'FBAPI_Y','check',Object.assign({pid:p.id,personId:id,method:'번호 입력'},Y)); ok(r.ok&&!r.x.already,'ycheck '+id+' '+p.name+' '+(r.e||'')); } }
r=await call(A,'FBAPI_Y','check',Object.assign({pid:YP[0].id,personId:'1001',method:'번호 입력'},Y)); ok(r.ok&&r.x.already,'youth dup');
r=await call(A,'FBAPI','check',Object.assign({pid:MP[0].id,personId:'1001',method:'번호 입력'},Y)); ok(r.ok&&!r.x.already,'main check from youth device');
// settings both checks youth
r=await call(A,'FBAPI_Y','saveSettings',Object.assign({settings:{drawAll:true,drawPts:true,drawMin:50}},Y)); ok(r.ok&&r.x.settings.drawAll&&r.x.settings.drawPts&&r.x.settings.drawMin===50,'youth draw both checks');
r=await call(A,'FBAPI_Y','stats',Y); 
if(r.ok){ const t=r.x.totals; ok(t && t.completers===2,'youth completers 2 ('+(t&&t.completers)+') rule '+(t&&t.drawRule)); const pr=r.x.people.find(x=>x.id==='1001'); ok(pr&&pr.points===55,'youth points 55 got '+(pr&&pr.points)); } else ok(false,'stats '+r.e);
r=await call(A,'FBAPI','stats',Y); if(r.ok){const pr=r.x.people.find(x=>x.id==='1001'); ok(pr&&pr.points===MP[0].points,'main points only main: '+(pr&&pr.points)+' vs '+MP[0].points);} else ok(false,'mstats '+r.e);
r=await call(A,'FBAPI_Y','draw',Object.assign({label:'1등'},Y)); ok(r.ok,'youth draw '+(r.e||JSON.stringify(r.x).slice(0,80)));
r=await call(A,'FBAPI','stats',Y); ok(r.ok && (r.x.draws||[]).length===0,'main draws empty: '+(r.ok&&(r.x.draws||[]).length));
// general staff device
const S=await mk();
r=await call(S,'FBAPI','boot',{code:'246810'}); ok(r.ok && r.x.isYouth===true && r.x.programs.length===14,'general staff main ok, youth visible (12/27 age rule)');
r=await call(S,'FBAPI_Y','boot',{code:'246810'}); ok(r.ok,'general staff youth allowed (12/27) '+(r.e||''));
const raw=await S.evaluate(()=>{const s=window.__PDFB;return Promise.all(['y/config','ysc/s0','y/tokens'].map(x=>s.F.getDoc(s.F.doc(s.db,x)).then(()=>'READ',e=>e.code)));}); ok(raw.every(x=>x==='READ'),'staff reads youth docs '+raw);
const raw2=await S.evaluate(()=>{const s=window.__PDFB;return s.F.getDocs(s.F.collection(s.db,'ydraws')).then(()=>'READ',e=>e.code)}); ok(raw2==='READ','staff reads ydraws');
const w=await S.evaluate(()=>{const s=window.__PDFB;return s.F.setDoc(s.F.doc(s.db,'staff/'+s.auth.currentUser.uid),{code:'246810',at:s.F.serverTimestamp(),y:true}).then(()=>'WROTE',e=>e.code)}); ok(w==='permission-denied','cannot self-promote to youth with main code');
// UI: home card
await S.goto(U+'#/');await S.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'))});await S.reload();await S.waitForTimeout(3000);
ok((await S.innerText('body')).includes('청년 프로그램'),'general home shows 청년 card');
const Yd=await mk(); await Yd.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('777777'))});await Yd.goto(U+'#/');await Yd.reload();await Yd.waitForTimeout(3500);
ok((await Yd.innerText('body')).includes('청년 프로그램'),'youth device home shows card');
await Yd.click('a.ybar');await Yd.waitForTimeout(3000);
ok(Yd.url().includes('#/y/') && (await Yd.innerText('body')).includes('청년 프로그램 출석체크'),'youth home '+Yd.url());
const links=await Yd.evaluate(()=>Array.from(document.querySelectorAll('.menu a')).map(a=>a.getAttribute('href'))); ok(links.every(h=>h.startsWith('#/y/')),'youth links '+links);
await Yd.screenshot({path:'/tmp/xt/yhome.png'});
await Yd.goto(U+'#/y/scan');await Yd.waitForTimeout(3000); const sc=await Yd.innerText('body'); ok(sc.includes('청년 피정')||sc.includes('청년 모임')||sc.includes('청년 봉사'),'youth scan shows youth programs'); ok(!sc.includes('재의'),'youth scan has no main programs');
await Yd.goto(U+'#/y/board');await Yd.waitForTimeout(3500); ok((await Yd.innerText('body')).includes('청년'),'youth board');
await Yd.screenshot({path:'/tmp/xt/yboard.png'});
await Yd.goto(U+'#/');await Yd.waitForTimeout(3000); await Yd.screenshot({path:'/tmp/xt/yhome_main.png'});
// admin youth view
await A.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('777777'));localStorage.setItem('pd_pin',JSON.stringify('1357'))});
await A.goto(U+'#/y/admin');await A.reload();await A.waitForTimeout(4000); const at=await A.innerText('body');
ok(!at.includes('신자 명단') && !at.includes('본당 50주년 목록 넣기') && !at.includes('행사 코드 · 관리자'),'youth admin hides roster/secrets/preset');
await A.screenshot({path:'/tmp/xt/yadmin.png',fullPage:true});
await A.goto(U+'#/admin');await A.waitForTimeout(4000); ok(!(await A.innerText('body')).includes('청년 나이 기준'),'main admin has no age card');
console.log('errs',A.errs,S.errs,Yd.errs);await b.close()})();
