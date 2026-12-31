const F = require('./fish.cjs'); const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 620 } });
	await p.setContent(`<body style="margin:0;background:#ffe9b8;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px">${Object.entries(F).map(([k, s]) => `<div>${k}<div style="display:flex;align-items:end;gap:14px"><div style="width:330px">${s}</div><div style="width:104px">${s}</div><div style="width:58px;background:#222;padding:4px">${s}</div></div></div>`).join('')}</body>`);
	await p.screenshot({ path: process.argv[2] }); await b.close(); })();
