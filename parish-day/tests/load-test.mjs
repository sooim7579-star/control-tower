import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
import { setLogLevel, updateDoc, initializeFirestore, connectFirestoreEmulator, doc, getDoc, writeBatch, FieldPath, serverTimestamp, setDoc } from 'firebase/firestore';
import { createHash } from 'crypto';
const N = Number(process.argv[2]||300); setLogLevel('silent');
const shardOf = pid => { let h=0; for (const c of pid) h=(h*31+c.charCodeAt(0))>>>0; return 's'+(h%64); };
function client(i){ const app=initializeApp({apiKey:'demo-key',projectId:'demo-parish'},'c'+i+'_'+Math.random()); const d=initializeFirestore(app,{}); connectFirestoreEmulator(d,'127.0.0.1',8080); const a=getAuth(app); connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true}); return {d,a}; }
// admin client reads config/tokens
const adm=client('adm'); await signInAnonymously(adm.a);
await setDoc(doc(adm.d,'staff/'+adm.a.currentUser.uid),{code:'246810'});
await setDoc(doc(adm.d,'admins/'+adm.a.currentUser.uid),{pin:'1357'});
{ const people={}, zones={}; const RN=Number(process.argv[4]||N); for(let i=0;i<RN;i++){ const id=String(30000001+i), n='신자'+i; people[id]={n,z:((i%24)+1)+'구역',h:createHash('sha256').update(id+'|'+n).digest('hex')}; zones[id]=people[id].z; }
  await setDoc(doc(adm.d,'priv/roster'),{people}); await updateDoc(doc(adm.d,'pub/config'),{zones}); }
const cfg=(await getDoc(doc(adm.d,'pub/config'))).data();
const tokens=(await getDoc(doc(adm.d,'priv/tokens'))).data();
const roster=(await getDoc(doc(adm.d,'priv/roster'))).data().people;
const pids=Object.keys(roster); const prog=cfg.programs[Number(process.argv[3]||12)];
console.log('people',pids.length,'program',prog.name);
// N participants, cycling through roster, each a separate anonymous device, all at once on the same QR
const clients=[]; for(let i=0;i<N;i++) clients.push(client(i));
await Promise.all(clients.map(c=>signInAnonymously(c.a)));
const t0=Date.now(); const lat=[]; let okc=0, dup=0, fail=0; const errs={};
await Promise.all(clients.map(async (c,i)=>{
  const pid=pids[i%pids.length], nm=roster[pid].n.replace(/\s+/g,'');
  const h=createHash('sha256').update(pid+'|'+nm).digest('hex'); const k=pid+'__'+prog.id;
  const s=Date.now();
  try{ const b=writeBatch(c.d); b.update(doc(c.d,'sc/'+shardOf(pid)),new FieldPath(k),{p:pid,g:prog.id,t:serverTimestamp(),b:'본인QR'},'last',k,'lh',h,'lt',tokens[prog.id]); await b.commit(); okc++; }
  catch(e){ if(e.code==='permission-denied') dup++; else {fail++; errs[e.code]=(errs[e.code]||0)+1;} }
  lat.push(Date.now()-s);
}));
lat.sort((a,b)=>a-b);
console.log(JSON.stringify({N, seconds:(Date.now()-t0)/1000, saved:okc, rejectedAsDuplicate:dup, failed:fail, errs, p50:lat[Math.floor(N*.5)], p95:lat[Math.floor(N*.95)], max:lat[N-1]}));
// verify stored count
let stored=0; for(let i=0;i<64;i++){ const d=(await getDoc(doc(adm.d,'sc/s'+i))).data(); stored+=Object.keys(d).filter(k=>k.endsWith('__'+prog.id)).length; }
console.log('stored for program', stored, 'expected unique', Math.min(N,pids.length));
process.exit(0);
