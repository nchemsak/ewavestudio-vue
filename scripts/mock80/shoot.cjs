// Item 80's mockups (no PR): the build served by `npx vite preview --port 4174`, NODE_PATH set to
// where playwright is. node shoot.cjs <a|b|c|now> <outdir> [port]
// The Simple view at 1180 × 820 in Sunrise and Synthwave and upright at 820 × 1180: the rack (the
// levels at 75, 50, 90 and 30 %), the Song sheet while the song plays with a jump marked; the Full
// view at 1600, 1280 and 1024 px: the display while the song plays, a part under the mouse, and a
// jump marked. "now" photographs the build without the switch (port 4175).
const { chromium } = require('playwright');
const [look, OUT, PORT = '4174'] = process.argv.slice(2);
const now = look === 'now';
const url = (view) => `http://localhost:${now ? '4175' : PORT}/studio2/${now ? '' : `?mock80=${look}`}`;
const seed = ({ view, theme }) => {
    let x = 7;
    Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    localStorage.setItem('ewave-studio2:visited', '1');
    localStorage.setItem('ewave-studio2:view', view);
    if (theme) localStorage.setItem(`ewave-studio2:ui-theme-${view}`, theme);
};
const LEVELS = [0.75, 0.5, 0.9, 0.3];
(async () => {
    const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    for (const [w, h, theme] of [[1180, 820, 'sunrise'], [1180, 820, 'synthwave'], [820, 1180, 'sunrise']]) {
        const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
        p.on('pageerror', (e) => console.log('ERR', e.message));
        await p.addInitScript(seed, { view: 'simple', theme });
        await p.goto(url('simple')); await p.waitForTimeout(1200);
        await p.getByRole('button', { name: /^Roll a song/ }).first().click();
        await p.waitForTimeout(2500);
        const levels = p.locator('.pv-rack input[type="range"]');
        for (let i = 0; i < 4; i++) await levels.nth(i).fill(String(LEVELS[i]));
        await p.waitForTimeout(300);
        const t = `${look}-${theme}-${w}x${h}`;
        await p.mouse.move(1, h - 1);
        await p.locator('.pv-rack').screenshot({ path: `${OUT}/${t}-rack.png` });
        await p.screenshot({ path: `${OUT}/${t}-simple.png` });
        if (w > h) {
            await p.locator('.pv-play').click();
            await p.waitForTimeout(2200);
            await p.locator('.pv-cells').click(); await p.waitForTimeout(500);
            if (!now) {
                if (look === 'a') await p.getByRole('button', { name: 'Play from cell 6', exact: true }).click();
                if (look === 'b') await p.locator('.pv-ss-cell').nth(5).click();
                if (look === 'c') await p.getByRole('button', { name: /^Play from cell 6,/ }).click();
            }
            await p.waitForTimeout(300);
            await p.screenshot({ path: `${OUT}/${t}-sheet.png` });
            if (look === 'b') {
                await p.getByRole('radio', { name: '✎ Build' }).click(); await p.waitForTimeout(250);
                await p.screenshot({ path: `${OUT}/${t}-sheet-build.png` });
            }
        }
        await p.close();
    }
    if (look === 'now') { await b.close(); return; }
    for (const w of [1600, 1280, 1024]) {
        const p = await b.newPage({ viewport: { width: w, height: 1000 }, deviceScaleFactor: 2 });
        p.on('pageerror', (e) => console.log('ERR', e.message));
        await p.addInitScript(seed, { view: 'full', theme: '' });
        await p.goto(url('full')); await p.waitForTimeout(1200);
        await p.getByRole('button', { name: 'Roll a song', exact: true }).locator('visible=true').first().click();
        await p.waitForTimeout(800);
        await p.getByRole('button', { name: 'Play', exact: true }).locator('visible=true').first().click();
        await p.waitForTimeout(5000);
        const sd = p.locator('.sd').locator('visible=true').first();
        const strip = sd.locator('.sd-strip');
        const sb = await strip.boundingBox();
        const db = await sd.boundingBox();
        // A part about a third of the way along: hovered; then one at 60 %: marked as next
        const yHover = look === 'c' ? db.y + db.height * 0.7 : sb.y + sb.height / 2;
        const clip = { x: db.x - 8, y: db.y - 8, width: db.width + 16, height: db.height + 16 };
        await p.mouse.move(sb.x + sb.width * 0.6, yHover); await p.waitForTimeout(150);
        await p.mouse.click(sb.x + sb.width * 0.6, yHover); await p.waitForTimeout(150);
        await p.mouse.move(sb.x + sb.width * 0.34, yHover); await p.waitForTimeout(250);
        await p.screenshot({ path: `${OUT}/${look}-display-${w}-hover.png`, clip });
        await p.mouse.move(5, 995); await p.waitForTimeout(250);
        await p.screenshot({ path: `${OUT}/${look}-display-${w}-next.png`, clip });
        if (w === 1600 || w === 1024) await p.screenshot({ path: `${OUT}/${look}-full-${w}.png`, clip: { x: 0, y: 0, width: w, height: 420 } });
        await p.close();
    }
    await b.close();
})();
