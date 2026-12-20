const {chromium}=require('playwright');
const U='http://localhost:8766/index.html';
const ok=(c,m)=>{ if(!c){console.log('FAIL',m); process.exitCode=1;} else console.log('ok  ',m); };
(async()=>{
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844}});
const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto(U+'#/setup'); await p.waitForTimeout(1500);
await p.fill('#c1','246810'); await p.fill('#c2','1357'); await p.click('#ok');
await p.waitForTimeout(4000);
console.log('after setup hash', await p.evaluate(()=>location.hash), await p.evaluate(()=>document.querySelector('#msg')&&document.querySelector('#msg').textContent));
const call=(a,r)=>p.evaluate(([a,r])=>FBAPI.call(a,Object.assign({code:'246810',pin:'1357'},r)).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]);
// second setup must fail
ok((await p.evaluate(()=>FBAPI.setup('111111','2222').then(()=>'ok',e=>e.message))).includes('이미'),'second setup blocked');
const progs=Array.from({length:20},(_,i)=>({name:'프로그램'+(i+1),points:(i%5)+1}));
let r=await call('savePrograms',{programs:progs}); ok(r.ok && r.x.programs.length===20,'save programs');
const rows=Array.from({length:120},(_,i)=>({id:String(20260001+i),name:['김마리아','이바오로','박요셉','최안나'][i%4]+(i>3?i:''),zone:((i%12)+1)+'구역'}));
r=await call('saveRoster',{rows}); ok(r.ok && r.x.count===120,'save roster '+JSON.stringify(r).slice(0,100));
r=await call('boot',{}); ok(r.ok && r.x.isAdmin && r.x.roster.length===120 && r.x.programs[0].token,'boot admin');
const P=r.x.programs;
r=await call('check',{pid:P[0].id,personId:'20260005',method:'번호 입력'}); ok(r.ok && !r.x.already && r.x.progress && r.x.progress.points===1,'staff check '+JSON.stringify(r).slice(0,200));
r=await call('check',{pid:P[0].id,personId:'20260005',method:'번호 입력'}); ok(r.ok && r.x.already,'duplicate detected');
r=await call('check',{pid:P[0].id,personId:'99999',method:'번호 입력'}); ok(!r.ok && r.e.includes('명단'),'unknown number');
r=await call('check',{pid:P[1].id,personId:'20260005',method:'바코드'}); ok(r.ok,'method normalised');
r=await call('cancel',{pid:P[1].id,personId:'20260005'}); ok(r.ok,'cancel');
r=await call('check',{pid:P[1].id,personId:'20260005',method:'이름 찾기'}); ok(r.ok && !r.x.already,'re-check after cancel');
r=await call('boot',{code:'000000'}); ok(!r.ok,'wrong code rejected: '+(r.e||''));
// participant in fresh context
const c2=await b.newContext({viewport:{width:390,height:844}}); const q=await c2.newPage(); q.on('pageerror',e=>errs.push(e.message));
await q.goto(U); await q.waitForTimeout(1500);
const pc=(a,r)=>q.evaluate(([a,r])=>FBAPI.call(a,r).then(x=>({ok:1,x}),e=>({ok:0,e:e.message,c:e.code})),[a,r]);
r=await pc('publicProgram',{token:P[3].token}); ok(r.ok && r.x.program.name==='프로그램4','public program');
r=await pc('self',{token:P[3].token,personId:'20260007',name:rows[6].name}); ok(r.ok && !r.x.check.already && r.x.me.stamps.filter(s=>s.done).length===1,'self check '+JSON.stringify(r).slice(0,200));
r=await pc('self',{token:P[3].token,personId:'20260007',name:rows[6].name}); ok(r.ok && r.x.check.already,'self dup');
r=await pc('self',{token:P[4].token,personId:'20260008',name:'엉뚱이'}); ok(!r.ok && r.e.includes('맞지'),'self wrong name');
r=await pc('self',{token:P[4].token,personId:'2026 0009'.replace(' ',''),name:rows[8].name.split('').join(' ')}); ok(r.ok && !r.x.check.already,'self spaced name');
r=await pc('boot',{code:'',pin:''}); ok(!r.ok,'participant cannot boot');
// raw rule probes as participant
const probe=await q.evaluate(async()=>{const F=window.FB; const out={};
  const dbi=null;
  return out;});
// direct rules probes using FB with fresh app
const pr=await q.evaluate(async([tok,pid0])=>{
  const F=window.FB; const app=F.initializeApp({apiKey:'demo-key',projectId:'demo-parish'},'probe'+Math.random());
  const d=F.initializeFirestore(app,{}); F.connectFirestoreEmulator(d,'localhost',8080);
  const a=F.getAuth(app); F.connectAuthEmulator(a,'http://localhost:9099',{disableWarnings:true}); await F.signInAnonymously(a);
  const res={};
  const t=async(n,f)=>{try{await f();res[n]='ALLOWED'}catch(e){res[n]=e.code}};
  await t('readSecrets',()=>F.getDoc(F.doc(d,'priv/secrets')));
  await t('readRoster',()=>F.getDoc(F.doc(d,'priv/roster')));
  await t('readTokens',()=>F.getDoc(F.doc(d,'priv/tokens')));
  await t('listQr',()=>F.getDocs(F.collection(d,'qr')));
  await t('writeConfig',()=>F.setDoc(F.doc(d,'pub/config'),{eventName:'x'},{merge:true}));
  await t('staffWithBadCode',()=>F.setDoc(F.doc(d,'staff/'+a.currentUser.uid),{code:'123456'}));
  const k='20260010__'+pid0; const sh=FBAPI.shardOf('20260010');
  await t('fakeStaffCheck',()=>{const b=F.writeBatch(d); b.update(F.doc(d,'sc/'+sh),new F.FieldPath(k),{p:'20260010',g:pid0,t:F.serverTimestamp(),b:'번호 입력'},'last',k); return b.commit();});
  await t('selfWithoutHash',()=>{const b=F.writeBatch(d); b.update(F.doc(d,'sc/'+sh),new F.FieldPath(k),{p:'20260010',g:pid0,t:F.serverTimestamp(),b:'본인QR'},'last',k,'lh','x','lt',tok); return b.commit();});
  await t('wipeShard',()=>F.setDoc(F.doc(d,'sc/'+sh),{last:''}));
  await t('readShard',()=>F.getDoc(F.doc(d,'sc/'+sh)));
  return res;},[P[0].token,P[0].id]);
console.log(pr);
ok(pr.readSecrets==='permission-denied'&&pr.readRoster==='permission-denied'&&pr.readTokens==='permission-denied'&&pr.listQr==='permission-denied'&&pr.writeConfig==='permission-denied'&&pr.staffWithBadCode==='permission-denied'&&pr.fakeStaffCheck==='permission-denied'&&pr.selfWithoutHash==='permission-denied'&&pr.wipeShard==='permission-denied'&&pr.readShard==='ALLOWED','rules probes');
// stats + draw
r=await call('stats',{}); ok(r.ok && r.x.totals.totalChecks===4 && r.x.people[0].id,'stats '+JSON.stringify(r.x&&r.x.totals));
r=await call('draw',{label:'1등'}); ok(!r.ok && r.e.includes('추첨할'),'draw empty pool');
r=await call('export',{}); ok(r.ok && r.x.attendance.length===4,'export');
console.log('errors',errs); await b.close();})();
