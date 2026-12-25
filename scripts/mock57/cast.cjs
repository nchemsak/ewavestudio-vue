// node cast.cjs PORT OUT look view : the tour done with a pointer, as a clip
const H = require('./h.cjs'); const fs = require('fs'); const { execFileSync } = require('child_process');
const [,, port, out, look, view] = process.argv; const L = __dirname, dir = `${L}/cast/${out}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
H.VIEWS.film = { width: 1240, height: 775 }; H.VIEWS.tab = { width: 1024, height: 768, touch: true };
const CTRL = ['.ds-transport .tk-play, .pv-play', 'PAD', '.ik-key[data-machine="drums"] .ik-pick, .pv-mcard[data-machine="drums"] .pv-mpick', '.tk-song, .pv-song', '.qt-next'];
(async () => {
  const p = await H.open(+port, view, { query: `?mock57=${look}&rest=0.6` });
  await p.evaluate(([w, h]) => { const c = document.createElement('div'); c.id = 'ptr'; c.innerHTML = '<svg width="32" height="32" viewBox="0 0 24 24"><path d="M4 2 L4 19 L8.6 15 L11.6 21.6 L14.6 20.2 L11.6 13.8 L17.4 13.4 Z" fill="#fff" stroke="#160a2b" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    c.style.cssText = `position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(${w * .52}px,${h * .62}px);transition:transform .55s cubic-bezier(.4,.1,.3,1);filter:drop-shadow(0 2px 3px rgb(0 0 0/.5))`; document.body.append(c);
    window.ptr = (x, y) => { c.style.transform = `translate(${x - 5}px,${y - 3}px)`; };
    window.pressed = (x, y) => { const r = document.createElement('div'); r.style.cssText = `position:fixed;left:${x - 20}px;top:${y - 20}px;width:40px;height:40px;border:3px solid #fff;border-radius:50%;z-index:2147483646;pointer-events:none`; document.body.append(r); r.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], 450).onfinish = () => r.remove(); }; }, [H.VIEWS[view].width, H.VIEWS[view].height]);
  const c = await p.context().newCDPSession(p); const frames = [];
  c.on('Page.screencastFrame', (f) => { frames.push([f.metadata.timestamp, f.data]); c.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await c.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 }); const t0 = Date.now();
  for (let i = 0; i < 5; i++) {
    await p.waitForFunction((i) => document.querySelector('.qt.on') && document.querySelectorAll('.qt-dots i')[i]?.classList.contains('now'), i, { timeout: 20000 });
    console.log(out, 'step', i + 1, 'at', Date.now() - t0); await p.waitForTimeout(i === 4 ? 2300 : 1700);
    const at = await p.evaluate(([q]) => { let e; if (q === 'PAD') { const r = (document.querySelector('.qt-ring') ?? document.querySelector('.qt-glow')).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
      e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [CTRL[i]]);
    await p.evaluate(([x, y]) => window.ptr(x, y), at); await p.waitForTimeout(650); await p.evaluate(([x, y]) => window.pressed(x, y), at); await p.mouse.click(...at);
  }
  await p.waitForTimeout(900); await c.send('Page.stopScreencast'); await H.close();
  let list = ''; frames.forEach(([t, d], i) => { const f = `${dir}/${String(i).padStart(4, '0')}.jpg`; fs.writeFileSync(f, Buffer.from(d, 'base64')); list += `file '${f}'\nduration ${Math.max(0.005, (frames[i + 1]?.[0] ?? t + 0.3) - t).toFixed(4)}\n`; });
  fs.writeFileSync(`${dir}.txt`, list); const span = frames.at(-1)[0] - frames[0][0];
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}.txt`, '-vf', 'fps=30,scale=1240:-2:flags=lanczos', '-c:v', 'libx264', '-crf', '24', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${L}/page/img/${out}.mp4`]);
  console.log(out, frames.length, 'frames', span.toFixed(1), 's', (frames.length / span).toFixed(0), 'a second', Math.round(fs.statSync(`${L}/page/img/${out}.mp4`).size / 1024), 'kB');
})().catch((e) => { console.log('ERR', e.message); H.close(); });
