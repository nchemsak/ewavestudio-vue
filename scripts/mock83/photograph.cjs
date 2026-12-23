// Item 83's mockups (no PR): the pick page's photos and clips, from two running copies of the app:
//   today's (npm run build on main, vite preview) and this branch's.
// NODE_PATH=$(npm root -g) node scripts/mock83/photograph.cjs OUT NOW_PORT MOCK_PORT [part]
// Every photo has the same song (Math.random is seeded), 2x zoom, as PNG; the page's are WebP.
const { chromium } = require('playwright');
const [,, OUT, NOW, MOCK, part = '0'] = process.argv;
// name, port, query, theme, machine, ms playing, width, height (0: the whole page), Sound's lid…
const SHOTS = [
    ['now-1600', NOW, '', '', '', 1700, 1600, 0],
    ['a-1600', MOCK, '?mock83=a', '', '', 1700, 1600, 0],
    ['b-1600', MOCK, '?mock83=b', '', '', 1700, 1600, 0],
    ['c-1600', MOCK, '?mock83=c', '', '', 1700, 1600, 0],
    ['c-sound-1600', MOCK, '?mock83=c&lids=sound', '', '', 1700, 1600, 0],
    ['b-dark-1600', MOCK, '?mock83=b', 'dark', 'Drums', 1700, 1600, 0],
    ['c-analog-1600', MOCK, '?mock83=c', 'analog', 'Drift', 2100, 1600, 0],
    ['now-1280', NOW, '', '', '', 1700, 1280, 720],
    ['c-1280', MOCK, '?mock83=c', '', '', 1700, 1280, 720],
    ['b-1280', MOCK, '?mock83=b', '', '', 1700, 1280, 0],
    ['b-1024', MOCK, '?mock83=b', '', '', 1700, 1024, 0],
    ['b-390', MOCK, '?mock83=b', '', '', 1700, 390, 0],
];
const seed = (theme) => {
    let x = 7;
    Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    localStorage.setItem('ewave-studio2:visited', '1');
    localStorage.setItem('ewave-studio2:view', 'full');
    if (theme) localStorage.setItem('ewave-studio2:ui-theme', theme);
};
(async () => {
    const [i, n] = part.split('/').map(Number);
    const mine = SHOTS.filter((_, k) => !n || k % n === i);
    const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    for (const [name, port, q, theme, machine, play, w, h] of mine) {
        const p = await b.newPage({ viewport: { width: w, height: h || 1000 }, deviceScaleFactor: 2 });
        p.on('pageerror', (e) => console.log('ERR', name, e.message));
        await p.addInitScript(seed, theme);
        await p.goto(`http://localhost:${port}/studio2/${q}`);
        await p.waitForTimeout(1200);
        await p.getByRole('button', { name: /^Roll a song/ }).first().click();
        await p.waitForTimeout(3300);
        if (machine) { await p.getByRole('button', { name: `Show ${machine}` }).click(); await p.waitForTimeout(300); }
        await p.locator('[aria-label="Play"]:visible').first().click();
        await p.mouse.move(2, 2);
        await p.waitForTimeout(play);
        await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: !h });
        await p.close();
        console.log(name);
    }
    await b.close();
})();
