(()=>{
const $=(s,r=document)=>r.querySelector(s), all=(s,r=document)=>[...r.querySelectorAll(s)];
const deck=$('.pedalboard .tape-pedal.is-deck'); let host=deck; while(!host.parentElement.classList.contains('pedalboard')) host=host.parentElement;
const c=host.cloneNode(true), r=host.getBoundingClientRect(), pr=$('.pedalboard').getBoundingClientRect();
const p=$('.tape-pedal',c); p.style.setProperty('--pedal-hi','#6f9fc4'); p.style.setProperty('--pedal-lo','#47759c'); c.style.setProperty('--pedal-hi','#6f9fc4'); c.style.setProperty('--pedal-lo','#47759c');
$('.effect-label span:nth-child(2)',c).textContent='pump'; $('.check-led',c).classList.add('on'); p.classList.remove('disabled');
const win=$('.tape-window',c); win.innerHTML='<svg viewBox="0 0 120 44" preserveAspectRatio="none" style="position:absolute;inset:4px 6px;width:calc(100% - 12px);height:calc(100% - 8px)">'+[0,1,2,3].map(k=>`<path d="M${k*30} 4 L${k*30+1} 38 ${Array.from({length:12},(_,i)=>{const x=(i+1)/12;return `L${(k*30+1+26*x).toFixed(1)} ${(38-34*x**1.6).toFixed(1)}`}).join(' ')} L${k*30+30} 4" fill="none" stroke="#ffcf8a" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join('')+'</svg>'; if(getComputedStyle(win).position==='static') win.style.position='relative';
$('.wobble',c).remove(); $('.mode-switch.phone-switch',c).remove(); const ms=$('.mode-switch',c); if(ms) ms.remove();
$('.age .knob-label',c).textContent='AMOUNT';
all('.disabled',c).forEach(e=>e.classList.remove('disabled')); all('[disabled]',c).forEach(e=>e.removeAttribute('disabled'));
const note=document.createElement('div');
c.style.position='absolute'; c.style.left=(r.left-pr.left)+'px'; c.style.top=(r.top-pr.top+58)+'px'; c.style.width=r.width+'px';
$('.pedalboard').style.position='relative'; host.style.transform='translateY(-54px)'; $('.pedalboard').append(c); c.style.margin='0'; const d0=deck.getBoundingClientRect(), cp=$('.tape-pedal',c); cp.style.width=d0.width+'px'; c.style.maxWidth='none'; c.style.width='auto'; cp.style.width=(d0.width*d0.width/cp.getBoundingClientRect().width)+'px';
const pads=$('.reverb-pedal').getBoundingClientRect(); let L=0,T=0; c.style.left='0px'; c.style.top='0px'; for(let n=0;n<8;n++){ const q=cp.getBoundingClientRect(); L+=(d0.left-q.left)*.7; T+=(pads.bottom-q.bottom-10)*.7; c.style.left=L+'px'; c.style.top=T+'px'; }
const k=$('.drive-pedal .knob-cell, .overdrive-pedal .knob-cell')||[...document.querySelectorAll('.pedalboard .knob-cell')].find(e=>/DRIVE/.test(e.textContent)); const age=$('.age',c), kc=$('.knob, .knob-wrap, .knob-container',k)||k.firstElementChild; const nk=kc.cloneNode(true); age.replaceChildren(nk); $('.knob-label',age).textContent='AMOUNT';
return c.outerHTML.length;})()
