import { describe, it, expect } from 'vitest';
import { buildSharePayload, encodeShare, decodeShare, readShare, shareCodeFrom, shareUrl, SHARE_PREFIX } from './share';
import { buildSnapshot, applySnapshot } from '../project/snapshot';
import { fresh, changeEverything } from '../project/testState';
import { NewerVersionError } from '../schema/projectSchema';
import { UNPACK_MAX } from './inflate';
import baseD from './shareBaseD.json';
import baseDText from './shareBaseD.json?raw';

// A code as PR 84 to item 78 made them: the whole payload, deflated ('z')
async function oldCode(payload: unknown) {
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    const out = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    return 'z' + btoa(String.fromCharCode(...out)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

describe('share links', () => {
    it('round-trips a project, without its ui, and keeps its name', async () => {
        const st = fresh();
        changeEverything(st);
        const snap = buildSnapshot(st);
        const code = await encodeShare(buildSharePayload('  My beat ', snap));
        expect(code[0]).toBe('d'); // its changes from a new project (item 78)
        expect(code).toMatch(/^[A-Za-z0-9_-]+$/); // safe in a URL fragment as it is
        const { name, data } = await readShare(code);
        expect(name).toBe('My beat');
        expect(data.ui).toBeUndefined();
        // The recordings stay behind (too big for a link): the sample, and Drums' kept sounds
        expect(snap.synth.sample).not.toBeNull();
        expect(data.synth.sample).toBeNull();
        expect(snap.drums.kept.length).toBeGreaterThan(0);
        expect(data.drums.kept).toEqual([]);
        // (a Homemade song's own hits do travel: only how each is made is saved, item 90)
        expect(data.drums.made).toEqual(snap.drums.made);
        const { ui: _ui, ...rest } = JSON.parse(JSON.stringify({ ...snap, synth: { ...snap.synth, sample: null }, drums: { ...snap.drums, kept: [] } }));
        expect(data).toEqual(rest);

        // Applied to fresh settings it gives the same project (ui aside)
        const other = fresh();
        applySnapshot(other, data);
        const back: any = buildSnapshot(other);
        delete back.ui;
        // A Drums slot that played a kept sound plays its own kit sound there (slot 4: the Hat,
        // 'kit:closed' since PR 135)
        rest.drums.slots[3].sound = 'kit:closed';
        expect(back).toEqual(rest);
    });

    it('keeps a new project to a few hundred characters of link', async () => {
        // A new project as the app makes it is the base: nothing but its name and version
        const none = await encodeShare({ version: 2, meta: {}, data: JSON.parse(JSON.stringify(baseD)) });
        expect(none.length).toBeLessThan(60); // 41
        // The tests' own new project (its lanes named differently), and one with every setting
        // changed. As 'z' codes (PR 84 to item 78) they were about 2,000 and 3,400 characters:
        // about 1.2 and 1.3 kB when written, the busy one 2.6 kB by item 34 (every Drums step's
        // variations set), 2.9 kB by item 68, 3.1 kB with each slot's place in a rolled song
        // (item 69), 3.4 kB with three patterns' own pedals or mix (item 73), 3.5 kB with a hit made of
        // the Synth and a part of item 90's, 3.6 kB with the key's place and pedals put aside (item 102),
        // 3.8 kB with a drummer and a sweep (item 106)
        const code = await encodeShare(buildSharePayload('Untitled', buildSnapshot(fresh())));
        const busy = fresh();
        changeEverything(busy);
        const busyCode = await encodeShare(buildSharePayload('Busy', buildSnapshot(busy)));
        expect(code.length).toBeLessThan(400);
        expect(busyCode.length).toBeLessThan(3900);
        expect(busyCode.length).toBeLessThan((await oldCode(buildSharePayload('Busy', buildSnapshot(busy)))).length);
    });

    it('still opens a link made before item 78 (a whole project, deflated)', async () => {
        const st = fresh();
        changeEverything(st);
        const payload = buildSharePayload('Old link', buildSnapshot(st));
        const old = await readShare(await oldCode(payload));
        expect(old.name).toBe('Old link');
        expect(old.data).toEqual(JSON.parse(JSON.stringify(payload.data)));
        expect(old).toEqual(await readShare(await encodeShare(payload)));
    });

    it('reads a d link against its frozen new project, whatever a new project is later', async () => {
        // shareBaseD.json is never changed: every 'd' link ever sent is read against it
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(baseDText));
        const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
        expect(hash, 'shareBaseD.json changed: put it back, and bring a new base under a new letter').toBe(
            '11e2326d69d17b89abde7250cb7652e07f5142839ef59ef7129c5ac8a6146402');
        // A link made with item 78: the base at 97 BPM, the first Drums row on each beat, "Golden"
        const golden = 'dTUo5DsMwDHtLOXtwuhTVB_oOAdFQIJYMyUmGwH8v7C4hQBI8Lhzi8TUFPROKNAZdUC4Cwse2VRQ9YeX_0Jw1qnmbQUo10Ps1Dr6XGOXGKsPdzpnzkGhSA4THknO-E33iBw';
        const { name, data } = await readShare(golden);
        expect(name).toBe('Golden');
        const want: any = JSON.parse(JSON.stringify(baseD));
        want.transport.tempo = 97;
        want.drums.lane.rows[0].steps = Array.from({ length: 16 }, (_, i) => i % 4 === 0);
        expect(data).toEqual(want);
    });

    it('keeps an old link at its tempo now that a new project starts at 90 (item 99)', async () => {
        // 120 BPM, a new project's until then, is the base's, so a link at 120 says nothing of it
        const at = async (tempo: number) => {
            const st = fresh();
            applySnapshot(st, JSON.parse(JSON.stringify(baseD)) as any);
            st.transport.tempo.value = tempo;
            const got = fresh();
            applySnapshot(got, (await readShare(await encodeShare(buildSharePayload('x', buildSnapshot(st))))).data as any);
            return got.transport.tempo.value;
        };
        expect(baseD.transport.tempo).toBe(120);
        expect(await at(120)).toBe(120);
        expect(await at(90)).toBe(90);
    });

    it('shares "Untitled" as no name, so the recipient\'s Save asks for one', async () => {
        expect(buildSharePayload('Untitled', {}).meta).toEqual({});
        const code = await encodeShare({ version: 2, meta: { name: 'untitled' }, data: {} });
        expect((await readShare(code)).name).toBe('');
    });

    it('reads a plain-JSON code (a browser without CompressionStream)', async () => {
        const payload = buildSharePayload('Ünïcode ♪', buildSnapshot(fresh()));
        const code = await encodeShare(payload, false);
        expect(code[0]).toBe('j');
        expect((await readShare(code)).name).toBe('Ünïcode ♪');
    });

    it('refuses a damaged or cut-short code', async () => {
        const code = await encodeShare(buildSharePayload('x', buildSnapshot(fresh())));
        await expect(decodeShare(code.slice(0, code.length / 2))).rejects.toThrow();
        await expect(decodeShare('x' + code.slice(1))).rejects.toThrow();
        await expect(decodeShare('z%%%')).rejects.toThrow();
        // Valid JSON that isn't a project
        const bad = await encodeShare({ version: 2, data: { instruments: [{ name: 1 }] } });
        await expect(readShare(bad)).rejects.toThrow(/Not a valid project/);
    });

    it('refuses a damaged code that holds more than any project (item 86)', async () => {
        const huge = await oldCode({ version: 2, data: { x: '0'.repeat(UNPACK_MAX) } });
        expect(huge.length).toBeLessThan(60_000);
        await expect(readShare(huge)).rejects.toThrow('more than a project holds');
    });

    it('carries what a new project has not: FM on Free', async () => {
        const st = fresh();
        st.synth.fm.ratio.value = null;
        expect((await readShare(await encodeShare(buildSharePayload('Free', buildSnapshot(st))))).data.synth.fm.ratio).toBeNull();
    });

    // (the app has words of its own for it: item 84)
    it('refuses a link a newer version of the app made, as such', async () => {
        const later = { version: 3, meta: { name: 'Later' }, data: { only: 'v3 knows' } };
        await expect(readShare(await encodeShare(later as any))).rejects.toBeInstanceOf(NewerVersionError);
        await expect(readShare(await oldCode(later))).rejects.toBeInstanceOf(NewerVersionError);
    });

    it('finds the code in a fragment and builds the link from the page', () => {
        expect(shareCodeFrom('#p=zabc')).toBe('zabc');
        expect(shareCodeFrom('#q=zabc')).toBeNull();
        expect(shareCodeFrom('')).toBeNull();
        expect(shareCodeFrom(SHARE_PREFIX)).toBeNull();
        expect(shareUrl('https://www.ephemeralwave.com/studio2/?x=1#p=old', 'zabc'))
            .toBe('https://www.ephemeralwave.com/studio2/#p=zabc');
    });
});
