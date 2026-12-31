(()=>{
const $=(s,r=document)=>r.querySelector(s), all=(s,r=document)=>[...r.querySelectorAll(s)];
const P={SAW:'M2 26 L20 4 L20 26 L39 4 L39 26 L58 4',SQUARE:'M2 26 L2 4 L16 4 L16 26 L30 26 L30 4 L44 4 L44 26 L58 26'};
const line=f=>Array.from({length:113},(_,i)=>{const x=i/112;return `${i?'L':'M'}${(2+56*x).toFixed(1)} ${(15-f(x)).toFixed(1)}`}).join(' ');
P.CHURN=line(x=>11*Math.sin(x*44)*(.35+.65*Math.abs(Math.sin(x*4.2+.5))));
P.GROWL=line(x=>12*Math.sign(Math.sin(x*38))*Math.abs(Math.sin(x*38))**.35*(.35+.65*Math.abs(Math.sin(x*6.28)))*(1-.25*Math.abs(Math.sin(x*150))));
P.TALK=line(x=>12*Math.sin(x*Math.PI)*Math.sin(x*30)*.55+6*Math.sin(x*62)*Math.sin(x*Math.PI*2)**2);
P.WOBBLE=line(x=>-11+22*Math.abs(Math.sin(x*Math.PI*3))**1.3);
const box=$('.bs-tiles'), t0=all('.bs-tile',box)[0], sub=$('.bs-subtile',box);
all('.bs-tile:not(.bs-subtile)',box).forEach(e=>e!==t0&&e.remove());
const g=document.createElement('div'); g.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:9px;flex:1';
for(const n of Object.keys(P)){const c=t0.cloneNode(true); const on=n==='GROWL'; c.classList.toggle('hw-down',on); c.style.cssText='flex-direction:column;justify-content:center;gap:5px;padding:6px 4px'; $('svg',c).style.cssText='width:52px;height:26px'; $('path',c).setAttribute('d',P[n]); $('path',c).style.strokeWidth=n==='SAW'||n==='SQUARE'||n==='WOBBLE'?3:2; const s=$('span',c); const led=$('.bs-led',c); led.classList.toggle('lit',on); s.lastChild.textContent=n; g.append(c);}
t0.remove(); box.style.cssText='display:flex;flex-direction:column;gap:9px;height:100%'; box.prepend(g); sub.style.cssText='flex:none;height:66px;padding:4px 14px'; sub.querySelector('.bs-kcell').style.transform='scale(.86)';
// The knobs: a third group
const card=$('.bs-knobcard'), gs=all('.bs-kgroup',card), m=gs[1].cloneNode(true); $('.bs-kcap',m).textContent='Move';
const cells=all('.bs-kcell',m); cells[2].remove(); 
const dk=$('.bs-knobcard').ownerDocument.querySelector('.bs-subtile .bs-kcell').cloneNode(true); $('.knob-label',dk).textContent='Depth'; dk.removeAttribute('style'); dk.style.zoom=1.18; cells[1].replaceWith(dk);
cells[0].innerHTML='<span style="font:500 11px var(--pt-font);margin-bottom:9px">Speed</span><span style="display:flex;gap:4px;align-items:center"><button class="hw-cap hw-cap-sm" style="width:22px;height:24px;padding:0;font-size:9px">◂</button><span style="background:#160f05;color:#ffcf8a;font:700 12px var(--pt-font);border-radius:4px;padding:6px 0;width:62px;text-align:center;box-shadow:inset 0 1px 4px #000">Mixed</span><button class="hw-cap hw-cap-sm" style="width:22px;height:24px;padding:0;font-size:9px">▸</button></span>';
$('.bs-kgrid',m).style.gridTemplateColumns='2fr 1fr';
card.append(m); card.style.gap='7px'; card.style.justifyContent='space-between';
all('.bs-kcell',card).forEach(c=>{ c.style.transform='scale(.86)'; c.style.margin='-7px 0'; });
// The screen: a growl, opening and shutting
const w=$('.bs-wave'), N=1400; w.setAttribute('d',Array.from({length:N},(_,i)=>{const x=i/(N-1),o=.5-.5*Math.cos(2*Math.PI*(x<.5?x*4:x*8)),e=Math.exp(-x*.9)*Math.min(1,x*60),ph=x*2*Math.PI*17; let v=0; for(let h=1;h<=14;h++) v+=Math.sin(h*ph)/h*Math.exp(-((h-1.5-8*o)**2)/22)*(1+.5*o); return `${i?'L':'M'}${(x*400).toFixed(2)} ${(75-52*Math.tanh(1.5*v)*e).toFixed(1)}`}).join(' '));
$('.bs-env').setAttribute('d',''); $('.bs-cutline').setAttribute('d',Array.from({length:200},(_,i)=>{const x=i/199,o=.5-.5*Math.cos(2*Math.PI*(x<.5?x*4:x*8));return `${i?'L':'M'}${(x*400).toFixed(1)} ${(134-112*o).toFixed(1)}`}).join(' '));
const rd=all('.bs-read'); rd[0].textContent='GROWL + SUB · A1'; rd[1].innerHTML='<b class="cut">— HOW OPEN, MIXED SPEEDS</b>'; for(const a of rd[1].querySelectorAll('b')) for(const x of rd[0].getAttributeNames()) if(x.startsWith('data-v')) a.setAttribute(x,'');
return 'ok';})()
