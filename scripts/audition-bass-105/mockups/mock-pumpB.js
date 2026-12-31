(()=>{
const $=(s,r=document)=>r.querySelector(s), all=(s,r=document)=>[...r.querySelectorAll(s)];
const kept=[...document.querySelectorAll('*')].filter(e=>e.children.length<4&&/^\s*KEPT FROM SYNTH/i.test(e.textContent)&&e.getBoundingClientRect().width>0).pop(); let host=kept.parentElement;
const k=all('.drum-sound .knob, .ds-drums .knob')[0]||[...document.querySelectorAll('*')].find(e=>e.children.length===0&&e.textContent.trim()==='Tune'&&e.getBoundingClientRect().width>0).parentElement;
const cell=k.cloneNode(true); const wk=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT); for(let t;t=wk.nextNode();){ if(t.data.trim()==='Tune') t.data='Amount'; else if(/st/.test(t.data)) t.data='50%'; }
const box=document.createElement('div'); box.style.cssText='display:flex;gap:16px;align-items:center;margin-top:16px;padding:10px 14px;border-radius:9px;background:rgb(0 0 0 / .25);width:max-content';
box.innerHTML='<div style="font:700 11px var(--pt-font);letter-spacing:.1em">PUMP<div style="font:500 11px/1.4 var(--pt-font);letter-spacing:0;opacity:.75;margin-top:3px">The rest dips<br>on each hit of slot 1</div></div>'; box.append(cell); const h2=[...document.querySelectorAll('*')].filter(e=>/^None yet/.test(e.textContent.trim())&&e.getBoundingClientRect().width>0).pop(); h2.after(box);
return [host.className,cell.className,cell.textContent].join('|');})()
