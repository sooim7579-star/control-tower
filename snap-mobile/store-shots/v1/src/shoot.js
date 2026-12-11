const { chromium } = require('playwright');
(async()=>{const [dir,out,h]=process.argv.slice(2);const b=await chromium.launch();
const p=await (await b.newContext({viewport:{width:360,height:+h},deviceScaleFactor:+(process.argv[5]||3)})).newPage();
const dpr=+(process.argv[5]||3);for(let i=1;i<=6;i++){await p.goto('file://'+dir+'/f'+i+'.html');await p.waitForTimeout(500);await p.screenshot({path:out+'/'+i+'.png'});}
await b.close();})();
