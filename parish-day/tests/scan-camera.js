const {chromium}=require('playwright');
const U='http://localhost:8766/index.html';
const ok=(c,m)=>{ console.log((c?'ok  ':'FAIL')+' '+m); if(!c) process.exitCode=1; };
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/tmp/bc/w280.y4m']});
const A=await (await b.newContext()).newPage();
await A.goto(U+'#/setup');await A.waitForTimeout(1500);await A.fill('#c1','246810');await A.fill('#c2','1357');await A.click('#ok');await A.waitForTimeout(5000);
const call=(a,r)=>A.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]);
const G={code:'246810',pin:'1357'};
await call('boot',G);await call('setSec',Object.assign({newSec:'908172'},G));
await call('saveRoster',Object.assign({rows:[{id:'2026000000123',name:'홍길동',zone:'3구역',by:1999},{id:'2026000000124',name:'김기기',zone:'1구역'}]},G));
await call('savePrograms',Object.assign({programs:[{name:'오늘 특강',points:30}]},G));
// phone
const pc=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});const P=await pc.newPage();P.errs=[];P.on('pageerror',e=>P.errs.push(e.message));
await P.goto(U+'#/');await P.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'));localStorage.setItem('pd_scanTab',JSON.stringify('name'))});
const t0=Date.now();await P.goto(U+'#/scan');
await P.waitForFunction(()=>document.body.innerText.includes('홍길동'),null,{timeout:20000}).catch(()=>{});
const dt=Date.now()-t0; const txt=await P.innerText('body');
ok(txt.includes('홍길동'),'phone cam read in '+dt+'ms (page open → name shown)');
ok(!txt.includes('이름 찾기')&&!txt.includes('번호 입력'),'tabs: only cam + device: '+(await P.$$eval('.tabs button',x=>x.map(e=>e.textContent))));
await P.screenshot({path:'/tmp/xt/scan_phone_new.png'});
// device tab via keyboard
const kc=await b.newContext({viewport:{width:1366,height:768}});const K=await kc.newPage();K.errs=[];K.on('pageerror',e=>K.errs.push(e.message));
await K.goto(U+'#/');await K.evaluate(()=>{localStorage.setItem('pd_code',JSON.stringify('246810'))});await K.goto(U+'#/scan');await K.waitForTimeout(3500);
await K.keyboard.type('2026000000124');await K.keyboard.press('Enter');await K.waitForTimeout(2500);
ok((await K.innerText('body')).includes('김기기'),'USB scanner (keyboard) still checks in');
await K.screenshot({path:'/tmp/xt/scan_pc_new.png'});
// my screen
const mc=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const M=await mc.newPage();M.errs=[];M.on('pageerror',e=>M.errs.push(e.message));
await M.goto(U+'#/my');await M.waitForSelector('#step2:not([style*="none"])',{timeout:15000}).catch(()=>{});
ok(await M.isVisible('#pname'),'my: barcode read, name step shown'); ok(!(await M.$('#pid')),'my: no number field');
await M.fill('#pname','홍길동');await M.click('#go');await M.waitForTimeout(3000);
const mt=await M.innerText('body'); ok(mt.includes('홍길동 님')&&mt.includes('30점'),'my: opened with points');
console.log('errs',P.errs,K.errs,M.errs);await b.close()})();
