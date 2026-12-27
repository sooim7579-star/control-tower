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
let r0;const call=(a,r)=>p.evaluate(([a,r])=>FBAPI.call(a,Object.assign({code:'246810',pin:'1357'},r)).then(x=>({ok:1,x}),e=>({ok:0,e:e.message})),[a,r]);
r0=await p.evaluate(()=>FBAPI.call('boot',{code:'246810',pin:'1357'}).then(x=>x.programs.length+'|'+x.settings.eventName,e=>e.message)); ok(r0==='14|본당설립 50주년 기념행사','auto preset on first admin: '+r0);
// second setup must fail
ok((await p.evaluate(()=>FBAPI.setup('111111','2222').then(()=>'ok',e=>e.message))).includes('이미'),'second setup blocked');
const progs=Array.from({length:20},(_,i)=>({name:'프로그램'+(i+1),points:(i%5)+1}));
let r=await call('savePrograms',{programs:progs}); ok(r.ok && r.x.programs.filter(x=>x.active).length===20,'save programs '+(r.ok?r.x.programs.length:r.e));
const rows=Array.from({length:120},(_,i)=>({id:String(20260001+i),name:['김마리아','이바오로','박요셉','최안나'][i%4]+(i>3?i:''),zone:((i%12)+1)+'구역',ban:((i%3)+1)+'반'}));
await call('setSec',{newSec:'908172'}); r=await call('saveRoster',{rows}); ok(r.ok && r.x.count===120,'save roster '+JSON.stringify(r).slice(0,100));
r=await call('boot',{}); ok(r.ok && r.x.isAdmin && r.x.roster.length===120 && r.x.roster[0].ban==='1반' && r.x.programs[0].token,'boot admin (ban '+(r.ok&&r.x.roster[0].ban)+')');
if(!r.ok)console.log("BOOTERR",r.e);const P=r.x.programs;
r=await call('check',{pid:P[0].id,personId:'20260005',method:'번호 입력'}); ok(r.ok && !r.x.already && r.x.progress && r.x.progress.points===1,'staff check '+JSON.stringify(r).slice(0,200));
r=await call('check',{pid:P[0].id,personId:'20260005',method:'번호 입력'}); ok(r.ok && r.x.already,'duplicate detected');
r=await call('check',{pid:P[0].id,personId:'99999',method:'번호 입력'}); ok(!r.ok && r.e.includes('명단'),'unknown number');
r=await call('check',{pid:P[1].id,personId:'20260005',method:'바코드'}); ok(r.ok,'method normalised');
r=await call('cancel',{pid:P[1].id,personId:'20260005'}); ok(r.ok,'cancel');
r=await call('check',{pid:P[1].id,personId:'20260005',method:'이름 찾기'}); ok(r.ok && !r.x.already,'re-check after cancel');
r=await call('boot',{code:'000000'}); ok(!r.ok,'wrong code rejected: '+(r.e||''));
// 참여자 QR 출석은 기본 꺼짐 → 켜야 됨
r=await call('publicProgram',{token:P[3].token}); ok(!r.ok,'qr off by default');
r=await call('saveSettings',{settings:{qrOn:true}}); ok(r.ok && r.x.settings.qrOn===true,'qr on');
// 매번 인정(하루 1번) + 쿠폰 칸
const progs2=P.map(x=>({id:x.id,name:x.name,points:x.points}));
progs2[19]=Object.assign({},progs2[19],{repeat:true}); progs2[18]=Object.assign({},progs2[18],{coupon:true,couponText:'즉석쿠폰',date:'2027-04-18'});
r=await call('savePrograms',{programs:progs2}); ok(r.ok && r.x.programs[19].repeat && r.x.programs[18].coupon && r.x.programs[18].couponText==='즉석쿠폰' && r.x.programs[18].required,'save repeat/coupon');
r=await call('check',{pid:P[19].id,personId:'20260020',method:'번호 입력'}); ok(r.ok && !r.x.already,'repeat check 1');
r=await call('check',{pid:P[19].id,personId:'20260020',method:'번호 입력'}); ok(r.ok && r.x.already,'repeat same day dup');
r=await call('check',{pid:P[18].id,personId:'20260020',method:'번호 입력'}); ok(r.ok && r.x.program.coupon && r.x.program.couponText==='즉석쿠폰','coupon in result');
r=await call('cancel',{pid:P[19].id,personId:'20260020'}); ok(r.ok,'repeat cancel');
r=await call('check',{pid:P[19].id,personId:'20260020',method:'번호 입력'}); ok(r.ok && !r.x.already,'repeat re-check');
const rprobe=await p.evaluate(async([pid])=>{
  const F=window.FB; const app=F.initializeApp({apiKey:'demo-key',projectId:'demo-parish'},'rp'+Math.random());
  const d=F.initializeFirestore(app,{}); F.connectFirestoreEmulator(d,'localhost',8080);
  const a=F.getAuth(app); F.connectAuthEmulator(a,'http://localhost:9099',{disableWarnings:true}); await F.signInAnonymously(a);
  await F.setDoc(F.doc(d,'staff/'+a.currentUser.uid),{code:'246810',at:F.serverTimestamp()});
  let sh=null; for(let i=0;i<64&&!sh;i++){const x=await F.getDoc(F.doc(d,'sc/s'+i)); if(x.exists()&&Object.keys(x.data()).some(k=>k.startsWith('20260020__'+pid+'__')))sh='s'+i;}
  if(!sh) return 'noshard';
  const res={};
  const t=async(n,k,v)=>{try{const b=F.writeBatch(d); b.update(F.doc(d,'sc/'+sh),new F.FieldPath(k),v,'last',k); await b.commit(); res[n]='ALLOWED'}catch(e){res[n]=e.code}};
  await t('undated','20260020__'+pid,{p:'20260020',g:pid,t:F.serverTimestamp(),b:'번호 입력'});
  await t('wrongDay','20260020__'+pid+'__20200101',{p:'20260020',g:pid,t:F.serverTimestamp(),b:'번호 입력',d:20200101});
  return JSON.stringify(res);},[P[19].id]);
ok(rprobe.includes('"undated":"permission-denied"') && rprobe.includes('"wrongDay":"permission-denied"'),'repeat key rules '+rprobe);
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
r=await call('stats',{}); ok(r.ok && r.x.totals.totalChecks===6 && r.x.totals.requiredPrograms===1 && r.x.totals.completers===1 && r.x.people[0].id,'stats '+JSON.stringify(r.x&&r.x.totals));
r=await call('draw',{label:'1등'}); ok(r.ok && JSON.stringify(r.x).includes('20260020'),'draw from completers (dated programs only) '+JSON.stringify(r).slice(0,160));
r=await call('saveSettings',{settings:{drawMode:'points',drawMin:2}}); ok(r.ok && r.x.settings.drawMode==='points' && r.x.settings.drawMin===2,'draw rule: points');
r=await call('stats',{}); ok(r.ok && r.x.totals.drawRule==='2점 이상' && r.x.completers.every(c=>r.x.people.find(p=>p.id===c.id).points>=2) && r.x.totals.completers>1,'points pool '+r.x.totals.completers);
r=await call('saveSettings',{settings:{drawMode:'all'}}); r=await call('stats',{}); ok(r.ok && r.x.totals.drawRule==='1개 행사 모두 참여','draw rule back to all');
r=await call('saveSettings',{settings:{drawAll:true,drawPts:true,drawMin:2}}); r=await call('stats',{}); ok(r.ok && r.x.totals.drawRule==='1개 행사 모두 참여 + 2점 이상' && r.x.totals.drawAll && r.x.totals.drawPts,'draw both checks '+(r.x&&r.x.totals.drawRule));
r=await call('saveSettings',{settings:{drawAll:true,drawPts:false}});
// 개인정보: QR 끄면 코드 없는 사람은 출석 묶음·순위를 못 읽고, 공개 설정에 개인번호→구역 목록이 없어야 함
r=await call('saveSettings',{settings:{qrOn:false}});
const pv=await p.evaluate(async()=>{
  const F=window.FB; const app=F.initializeApp({apiKey:'demo-key',projectId:'demo-parish'},'pv'+Math.random());
  const d=F.initializeFirestore(app,{}); F.connectFirestoreEmulator(d,'localhost',8080);
  const a=F.getAuth(app); F.connectAuthEmulator(a,'http://localhost:9099',{disableWarnings:true}); await F.signInAnonymously(a);
  const res={}; const t=async(n,f)=>{try{const x=await f();res[n]=x===undefined?'ALLOWED':x}catch(e){res[n]=e.code}};
  await t('shard',()=>F.getDoc(F.doc(d,'sc/s0')).then(()=>'ALLOWED'));
  await t('rank',()=>F.getDoc(F.doc(d,'pub/rank')).then(()=>'ALLOWED'));
  await t('zones',()=>F.getDoc(F.doc(d,'pub/config')).then(s=>'zones:'+Object.keys(s.data().zones||{}).length));
  return res;});
console.log(pv); ok(pv.shard==='permission-denied' && pv.rank==='permission-denied' && pv.zones==='zones:0','private when qr off');
r=await call('export',{}); ok(r.ok && r.x.attendance.length===6,'export');
// 코드·비밀번호 바꾸기
r=await call('changeSecrets',{newCode:'135790',newPin:'135790'}); ok(!r.ok,'reject same-ish bad? '+(r.e||''));
r=await call('changeSecrets',{newCode:'135790',newPin:'8642'}); ok(r.ok,'change secrets '+(r.e||''));
r=await p.evaluate(()=>FBAPI.call('boot',{code:'135790',pin:'8642'}).then(x=>x.isAdmin,e=>e.message)); ok(r===true,'admin with new pin');
const q2=await ctx.browser().newContext(); const p2=await q2.newPage(); await p2.goto(U); await p2.waitForTimeout(2500);
r=await p2.evaluate(()=>FBAPI.call('boot',{code:'246810',pin:'1357'}).then(x=>'ok',e=>e.message)); ok(r!=='ok','old code rejected for new device: '+r);
r=await p2.evaluate(()=>FBAPI.call('boot',{code:'135790',pin:'1357'}).then(x=>x.isAdmin,e=>e.message)); ok(r===false,'old pin not admin');
r=await p2.evaluate(()=>FBAPI.call('boot',{code:'135790',pin:'8642'}).then(x=>x.isAdmin,e=>e.message)); ok(r===true,'new device admin with new pin');
await q2.close();
console.log('errors',errs); await b.close();})();
