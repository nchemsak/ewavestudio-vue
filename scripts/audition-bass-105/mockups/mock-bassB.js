(()=>{
const $=(s,r=document)=>r.querySelector(s), all=(s,r=document)=>[...r.querySelectorAll(s)];
const big=$('.bs-big'), row=document.createElement('div'); row.style.cssText='display:flex;gap:8px;align-items:center;flex:none';
const cap=t=>`<span style="font:700 10px var(--pt-font);letter-spacing:.1em;color:var(--pt-text-dim)">${t}</span>`;
row.innerHTML=cap('MOVE')+['OFF','CHURN','GROWL','TALK','WOBBLE'].map(n=>`<button class="hw-cap hw-cap-sm hw-led-left ${n==='GROWL'?'hw-down':''}" style="padding:0 9px;height:32px;font-size:11px;flex:1">${n}</button>`).join('')+cap('SPEED')+'<span style="background:#160f05;color:#ffcf8a;font:700 12px var(--pt-font);border-radius:4px;padding:8px 10px;box-shadow:inset 0 1px 4px #000">Mixed</span>';
const k=$('.bs-subtile .bs-kcell').cloneNode(true); $('.knob-label',k).textContent='Depth'; $('.bs-kval',k).remove(); k.style.cssText='transform:scale(.8);margin:-12px -2px'; row.append(k); big.append(row);
const src=document.createElement('i');
const w=$('.bs-wave'), N=1400; w.setAttribute('d',Array.from({length:N},(_,i)=>{const x=i/(N-1),o=.5-.5*Math.cos(2*Math.PI*(x<.5?x*4:x*8)),e=Math.exp(-x*.9)*Math.min(1,x*60),ph=x*2*Math.PI*17; let v=0; for(let h=1;h<=14;h++) v+=Math.sin(h*ph)/h*Math.exp(-((h-1.5-8*o)**2)/22)*(1+.5*o); return `${i?'L':'M'}${(x*400).toFixed(2)} ${(75-52*Math.tanh(1.5*v)*e).toFixed(1)}`}).join(' '));
$('.bs-env').setAttribute('d',''); $('.bs-cutline').setAttribute('d',Array.from({length:200},(_,i)=>{const x=i/199,o=.5-.5*Math.cos(2*Math.PI*(x<.5?x*4:x*8));return `${i?'L':'M'}${(x*400).toFixed(1)} ${(134-112*o).toFixed(1)}`}).join(' '));
const rd=all('.bs-read'); rd[0].textContent='SAW, GROWL + SUB · A1'; rd[1].innerHTML='<b class="cut">— HOW OPEN, MIXED SPEEDS</b>'; for(const a of rd[1].querySelectorAll('b')) for(const x of rd[0].getAttributeNames()) if(x.startsWith('data-v')) a.setAttribute(x,'');
return 'ok';})()
