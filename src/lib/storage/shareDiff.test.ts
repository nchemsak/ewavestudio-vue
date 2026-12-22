import { describe, it, expect } from 'vitest';
import { diffFrom, applyDiff, packBools, unpackBools } from './shareDiff';

// A value made of what a project is made of, and of what it never has ('-' and '=' as keys,
// strings starting with '!'), from a seeded random source
function rng(seed: number) {
    return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const KEYS = ['a', 'b', 'c', 'steps', '-', '=', '0', 'l', '!x'];
const STRINGS = ['', 'sine', '!', '!!', '!01', '!1', 'kit:metal', '1010'];
function value(r: () => number, depth = 0): any {
    const k = Math.floor(r() * (depth > 3 ? 5 : 8));
    if (k === 0) return null;
    if (k === 1) return r() < 0.5;
    if (k === 2) return Math.floor(r() * 5) / 4 + (r() < 0.2 ? 1e-16 : 0);
    if (k === 3) return STRINGS[Math.floor(r() * STRINGS.length)];
    if (k === 4) return Array.from({ length: Math.floor(r() * 5) }, () => r() < 0.6);
    if (k === 5 || k === 6) {
        const o: any = {};
        for (let i = Math.floor(r() * 5); i > 0; i--) o[KEYS[Math.floor(r() * KEYS.length)]] = value(r, depth + 1);
        return o;
    }
    return Array.from({ length: Math.floor(r() * 4) }, () => value(r, depth + 1));
}
// A value near `base`: some of it kept, some changed, some keys gone or added
function nearby(r: () => number, base: any, depth = 0): any {
    if (r() < 0.15) return value(r, depth);
    if (Array.isArray(base)) {
        const a = base.map((x) => (r() < 0.7 ? x : nearby(r, x, depth + 1)));
        if (r() < 0.2) a.pop();
        if (r() < 0.2) a.push(value(r, depth + 1));
        return a;
    }
    if (base && typeof base === 'object') {
        const o: any = {};
        for (const k of Object.keys(base)) if (r() > 0.15) o[k] = r() < 0.7 ? base[k] : nearby(r, base[k], depth + 1);
        if (r() < 0.3) o[KEYS[Math.floor(r() * KEYS.length)]] = value(r, depth + 1);
        return o;
    }
    return r() < 0.7 ? base : value(r, depth);
}
function deepFreeze<T>(v: T): T {
    if (v && typeof v === 'object') { Object.values(v).forEach(deepFreeze); Object.freeze(v); }
    return v;
}
// Through the link: the changes, their on/off lists packed, as JSON and back
const through = (value: unknown, base: unknown) => {
    const d = diffFrom(value, base);
    return applyDiff(base, d === undefined ? undefined : unpackBools(JSON.parse(JSON.stringify(packBools(d)))));
};

describe('share links: changes from a new project (item 78)', () => {
    it('gives back exactly the value it was made from, 5,000 random ones, the base untouched', () => {
        const r = rng(78);
        for (let i = 0; i < 5000; i++) {
            const base = deepFreeze({ x: value(r), y: value(r), z: { a: value(r), b: [true, false] }, rows: [{ s: [true] }, [1, 2], 'w'] });
            const v = nearby(r, base);
            const back = through(v, base);
            expect(back, `case ${i}`).toStrictEqual(v); // (its keys perhaps in another order)
            // A new object, sharing nothing with the base (a frozen one would throw on a change)
            if (back && typeof back === 'object') expect(Object.isFrozen(back)).toBe(false);
        }
    });

    it('leaves out what is the same, and marks what is gone', () => {
        const base = { tempo: 120, steps: [true, false], fx: { delay: 0.2, reverb: 0.3 }, gone: 1 };
        expect(diffFrom(base, base)).toBeUndefined();
        const v = { tempo: 97, steps: [true, false], fx: { delay: 0.2, reverb: 0.5 }, extra: 'x' };
        expect(diffFrom(v, base)).toEqual({ tempo: 97, fx: { reverb: 0.5 }, extra: 'x', '-': ['gone'] });
        expect(applyDiff(base, {})).toEqual(base);
        // An object using '-' or '=' as a key is written whole
        expect(diffFrom({ '-': 1 }, { a: 1 })).toEqual({ '=': { '-': 1 } });
    });

    it('gives a list of objects (lanes, slots, tracks) by place, a list of values whole', () => {
        const lanes = [{ steps: [false, false], pitch: 220 }, { steps: [false, false], pitch: 55 }];
        const v = [{ steps: [true, false], pitch: 220 }, lanes[1], { steps: [], pitch: 1 }];
        expect(diffFrom(v, lanes)).toEqual({ l: 3, 0: { steps: [true, false] }, 2: { steps: [], pitch: 1 } });
        expect(applyDiff(lanes, { l: 1 })).toEqual([lanes[0]]);
        expect(diffFrom([1, 2, 4], [1, 2, 3])).toEqual([1, 2, 4]);
        // A list's length from a link is checked
        expect(() => applyDiff(lanes, { l: 1e9 })).toThrow();
        expect(() => applyDiff(lanes, { l: -1 })).toThrow();
    });

    it('writes on/off lists as 1s and 0s, and a string starting with ! with another', () => {
        expect(packBools({ s: [true, false, true], e: [], m: [true, 1], n: '!x', w: 'sine' }))
            .toEqual({ s: '!101', e: [], m: [true, 1], n: '!!x', w: 'sine' });
        expect(unpackBools({ s: '!101', n: '!!x', bang: '!!', odd: '!ab' }))
            .toEqual({ s: [true, false, true], n: '!x', bang: '!', odd: '!ab' });
    });

    it("never sets an object's prototype from a link", () => {
        const out: any = applyDiff({ a: 1 }, JSON.parse('{"__proto__": {"polluted": true}, "b": 2}'));
        expect(out).toEqual({ a: 1, b: 2 });
        expect(out.polluted).toBeUndefined();
        expect(({} as any).polluted).toBeUndefined();
    });
});
