// OUT.png: the settings panel with the guitar helper's switch, and its key in the top bar, drawn onto the built app
const { start } = require('../mockups-220/lib.cjs');
(async () => { const { b, open, roll } = await start(); const p = await open(1440, 900, { dsf: 2 });
	await roll(p, 'Daydream');
	await p.getByRole('button', { name: 'Settings' }).first().click(); await p.waitForTimeout(300);
	await p.evaluate(() => {
		const panel = document.querySelector('.sm-panel'), rule = panel.querySelector('.sm-rule').cloneNode(), cap = panel.querySelector('.sm-cap').cloneNode(); cap.textContent = 'Extras';
		const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px';
		row.innerHTML = '<span>Guitar helper</span>'; const k = document.createElement('button'); k.className = 'hw-cap hw-led-left hw-down pt-btn on active'; k.setAttribute('aria-pressed', 'true'); k.style.cssText = 'padding:.35rem .7rem;font-size:12px'; k.textContent = 'On'; row.append(k);
		const home = panel.querySelector('.sm-home'); home.before(rule, cap, row);
		const about = document.querySelector('.about-key'), g = about.cloneNode(); g.setAttribute('aria-label', 'Guitar'); g.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;color:var(--hw-led)'; g.id = 'gkey';
		g.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 3.5l-7.2 7.2M18.6 2.6l2.8 2.8"/><path d="M13.6 10.4c-1.3-1.5-3.4-1.3-4.4 0-.7 1-1.5 1.3-2.7 1.5-3.6.7-4.6 4.6-2.2 7.2 2.6 2.6 6.700 1.500 7.300-2.200.2-1.200.5-2 1.500-2.700 1.500-1 1.700-2.600.5-3.800z"/><circle cx="8.700" cy="15.300" r="1.500"/></svg>'; about.before(g);
	});
	await p.waitForTimeout(200); const g = await p.locator('#gkey').boundingBox(), s = await p.locator('.sm-panel').first().boundingBox();
	const x = Math.max(0, s.x - 190), y = Math.max(0, g.y - 12); await p.screenshot({ path: process.argv[2], clip: { x, y, width: Math.min(1440 - x, s.x + s.width + 14 - x), height: s.y + s.height + 16 - y } });
	await b.close(); })();
