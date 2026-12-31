const { chromium } = require('playwright');setTimeout(()=>{console.log('TIME');process.exit(1);},55000);const E=process.env,fs=require('fs');
(async()=>{const b=await chromium.launch();const jobs=(E.J||'Bass:sound,Drums:sound,Synth:effects,Synth:song').split(',');await Promise.all(jobs.map(async j=>{const [m,k,mock]=j.split(':');
const p=await (await b.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:+(E.D||1),serviceWorkers:'block'})).newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{localStorage.setItem('ewave-studio2:ui-theme','analog');localStorage.setItem('ewave-studio2:tour','done');localStorage.setItem('ewave-studio2:visited','1');});
await p.goto('http://localhost:4193/studio2/');await p.waitForTimeout(1300);
await p.locator('input[type="file"][accept*="json"]').setInputFiles({name:'a.json',mimeType:'application/json',buffer:fs.readFileSync(__dirname+'/v/b-heavy-now.json')});await p.waitForTimeout(1200);
await p.locator('.ik-pick',{hasText:m}).first().click().catch(e=>console.log(e.message.split('\n')[0]));
const t=p.getByRole('tablist',{name:'Parts'}).getByRole('tab');const names={sound:/sound/i,effects:/pedals/i,song:/song/i};await t.filter({hasText:names[k]}).first().click();await p.waitForTimeout(900);
if(mock){console.log(await p.evaluate(fs.readFileSync(`${__dirname}/mock-${mock}.js`,'utf8')));await p.waitForTimeout(900);}
await p.screenshot({path:`${__dirname}/c-${mock||m+'-'+k}.png`});}));await b.close();process.exit(0)})();
