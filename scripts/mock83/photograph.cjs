// Item 83's mockups (no PR): the pick page's photos and clips, from two running copies of the app:
//   today's (npm run build on main, vite preview) and this branch's.
// NODE_PATH=$(npm root -g) node scripts/mock83/photograph.cjs OUT NOW_PORT MOCK_PORT [i/n]
// Every photo has the same song (Math.random is seeded), 2x zoom, as PNG; the page's are WebP.
const { chromium } = require('playwright');
const [,, OUT, NOW, MOCK, part = '0', only = ''] = process.argv;
// name, port, query, theme, machine, ms playing, width, height, how: 'page' (the whole page) or 'window';
// and what's clicked first (a CSS selector each)
const SHOTS = [
    ['now-1600', NOW, '', '', '', 1700, 1600, 1000, 'page'],
    ['a-1600', MOCK, '?mock83=a', '', '', 1700, 1600, 1000, 'page'],
    ['b-1600', MOCK, '?mock83=b', '', '', 1700, 1600, 1000, 'page'],
    ['c-1600', MOCK, '?mock83=c', '', '', 1700, 1600, 1000, 'page'],
    ['d-1600', MOCK, '?mock83=d', '', '', 1700, 1600, 1000, 'page'],
    // (a window as tall as the page: a whole-page photo draws a turned piece where it no longer is)
    ['e-back-1600', MOCK, '?mock83=e', '', '', 1700, 1600, 1435, 'window', ['.m83-turn', 1500, '.m83b-mix [data-machine="bass"]', 1200]],
    ['f-sound-1600', MOCK, '?mock83=f&open=sound', '', '', 1700, 1600, 1000, 'page'],
    ['f-song-1600', MOCK, '?mock83=f&open=song', '', '', 1700, 1600, 1000, 'page'],
    ['f-compose-1600', MOCK, '?mock83=f&open=compose', '', '', 1700, 1600, 1000, 'page'],
    ['f-fx-1600', MOCK, '?mock83=f&open=fx', '', '', 1700, 1600, 1000, 'page'],
    ['d-analog-1600', MOCK, '?mock83=d', 'analog', 'Drift', 2100, 1600, 1000, 'page'],
    ['f-dark-1600', MOCK, '?mock83=f&open=sound', 'dark', 'Drums', 1700, 1600, 1000, 'page'],
    // (G and H: a click on a socket plugs the cable in there)
    ['g-front-1600', MOCK, '?mock83=g&open=sound', '', '', 1900, 1600, 1180, 'window'],
    ['g-back-1600', MOCK, '?mock83=g&open=sound', '', '', 1700, 1600, 1180, 'window', ['.m83w-key', 1500, '[data-jack="mix-drums"]', 300, '[data-jack="delay"]', 900]],
    ['h-front-1600', MOCK, '?mock83=h&open=sound', '', '', 1900, 1600, 1180, 'window'],
    ['h-sound-1600', MOCK, '?mock83=h&open=sound', '', '', 1700, 1600, 1180, 'window', ['.m83f-part.on', 1500, '[data-jack="w-uni"]', 900]],
    ['h-fx-1600', MOCK, '?mock83=h&open=fx', '', '', 1700, 1600, 1180, 'window', ['.m83f-part.on', 1500, '[data-jack="drive-in"]', 250, '[data-jack="delay-in"]', 250, '[data-jack="tape-in"]', 250, '[data-jack="pp-bass"]', 900]],
    ['h-song-1600', MOCK, '?mock83=h&open=song', '', '', 1700, 1600, 1180, 'window', ['.m83f-part.on', 1500, '[data-jack="chop"]', 900]],
    ['h-compose-1600', MOCK, '?mock83=h&open=compose', '', '', 1700, 1600, 1180, 'window', ['.m83f-part.on', 2200]],
    ['g-analog-1600', MOCK, '?mock83=g&open=sound', 'analog', 'Drift', 2100, 1600, 1180, 'window', ['.m83w-key', 1500, '[data-jack="mix-bass"]', 900]],
    ['h-dark-1600', MOCK, '?mock83=h&open=sound', 'dark', 'Drums', 1700, 1600, 1180, 'window', ['.m83f-part.on', 1500, '[data-jack="snap-1"]', 900]],
    ['g-1280', MOCK, '?mock83=g&open=sound', '', '', 1700, 1280, 720, 'window', ['.m83w-key', 2200]],
    ['h-1280', MOCK, '?mock83=h&open=sound', '', '', 1700, 1280, 720, 'window', ['.m83f-part.on', 2200]],
    ['now-1280', NOW, '', '', '', 1700, 1280, 720, 'window'],
    ['f-1280', MOCK, '?mock83=f&open=sound', '', '', 1700, 1280, 720, 'window'],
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
    const mine = SHOTS.filter(([name]) => !only || only.split(',').includes(name)).filter((_, k) => !n || k % n === i);
    const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    for (const [name, port, q, theme, machine, play, w, h, how, first = []] of mine) {
        const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
        p.on('pageerror', (e) => console.log('ERR', name, e.message));
        await p.addInitScript(seed, theme);
        await p.goto(`http://localhost:${port}/studio2/${q}`);
        await p.waitForTimeout(1200);
        await p.getByRole('button', { name: /^Roll a song/ }).first().click();
        await p.waitForTimeout(3300);
        if (machine) { await p.locator(`.mr-name[aria-label="Show ${machine}"]:visible, .m83f-pick:has-text("${machine}")`).first().click(); await p.waitForTimeout(300); }
        await p.locator('[aria-label="Play"]:visible').first().click();
        for (const f of first) { if (typeof f === 'number') await p.waitForTimeout(f); else await p.locator(f).first().click(); }
        await p.mouse.move(2, 2);
        await p.waitForTimeout(play);
        await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: how === 'page' });
        await p.close();
        console.log(name);
    }
    await b.close();
})();
