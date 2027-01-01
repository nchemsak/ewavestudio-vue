const L = require('../mockups-233/lib.cjs'), S = process.env.OUT ?? '.';
(async () => { const X = await L.start(); const which = process.argv[2] ? process.argv[2].split(',') : ['c1', 'c2', 'c3', 'c4', 'c5'];
	await Promise.all(which.map(async (m) => { const p = await X.open(1440, 900, { port: 4181, q: `?m=${m}`, dsf: 2, theme: process.argv[3] ? { theme: process.argv[3] } : undefined }); await p.waitForTimeout(1500); await X.roll(p, 'Club');
		await p.addStyleTag({ content: 'vite-error-overlay{display:none}' }); await p.screenshot({ path: `${S}/cord-${m}${process.argv[3] ? '-' + process.argv[3] : ''}.png`, clip: { x: 240, y: 30, width: 960, height: 180 } }); }));
	await X.b.close(); })();
