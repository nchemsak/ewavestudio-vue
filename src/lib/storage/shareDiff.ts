// src/lib/storage/shareDiff.ts
// What a 'd' share link carries (item 78, the maintainer's note 8: a texted link was long, and
// some phones cut it short): a project as its changes from a new project, so what equals a new
// project's settings is left out. The new project it's measured from is a frozen copy
// (shareBaseD.json, read by share.ts), never today's factory settings, which can change in a later
// version: a link keeps opening as it was made.
//
// The changes are a plain JSON value, read against the base:
// - an object for an object: only its keys that differ, each a change of its own; `'-'` lists the
//   base's keys that the project doesn't have;
// - an object for a list of objects or lists (the lanes, the pattern slots, a slot's tracks): only
//   the items that differ, by their place (`'0'`, `'1'`…), and `'l'`, its length if that differs;
// - `{ '=': value }` for an object or a list: the value itself (an object using '-' or '=' as a
//   key, never in a project, or an object where the base has a list: so nothing means two things);
// - anything else is the value itself, a list of numbers, words or on/off whole. (Those by place
//   came out longer once deflated: a rolled song changes most of every row it touches.)
// Then each list of on/off (true/false) is written as one string of 1s and 0s after a '!', and a
// string that starts with '!' gets another in front.
// Measured on 24 rolled songs: links 3,560 characters on average, 2,710 as changes, 2,500 with
// lists of objects by place and on/off as 1s and 0s; four pads and a tempo: 2,100, then 190.
// Unit-tested in shareDiff.test.ts, with random values.

const isObj = (v: unknown): v is Record<string, unknown> =>
    v !== null && typeof v === 'object' && !Array.isArray(v);
const isBox = (v: unknown) => v !== null && typeof v === 'object';
// The longest list a link may ask for (a project's are at most 64 long)
const MAX_LENGTH = 4096;
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The changes from `base` to `value` (both plain JSON), or undefined when they're the same */
export function diffFrom(value: unknown, base: unknown): unknown {
    if (same(value, base)) return undefined;
    if (Array.isArray(base)) {
        if (isObj(value)) return { '=': value };
        if (!Array.isArray(value) || ![...value, ...base].some(isBox)) return value;
        const changes: Record<string, unknown> = {};
        if (value.length !== base.length) changes.l = value.length;
        value.forEach((v, i) => {
            const d = i < base.length ? diffFrom(v, base[i]) : v;
            if (d !== undefined) changes[i] = d;
        });
        return changes;
    }
    if (!isObj(value) || !isObj(base)) return value;
    if (['-', '='].some((k) => own(value, k) || own(base, k))) return { '=': value };
    const changes: Record<string, unknown> = {};
    for (const k of Object.keys(value)) {
        const d = own(base, k) ? diffFrom(value[k], base[k]) : value[k];
        if (d !== undefined) changes[k] = d;
    }
    const gone = Object.keys(base).filter((k) => !own(value, k));
    if (gone.length) changes['-'] = gone;
    return Object.keys(changes).length ? changes : undefined;
}

/** `base` with `changes` (from diffFrom) made: a new value, `base` untouched */
export function applyDiff(base: unknown, changes: unknown): unknown {
    if (changes === undefined) return clone(base);
    if (!isObj(changes) || !(isObj(base) || Array.isArray(base))) return changes;
    if (own(changes, '=')) return changes['='];
    if (Array.isArray(base)) {
        const n = own(changes, 'l') ? changes.l : base.length;
        if (!Number.isInteger(n) || (n as number) < 0 || (n as number) > MAX_LENGTH) throw new Error('Not a share code');
        return Array.from({ length: n as number }, (_, i) => applyDiff(base[i], own(changes, String(i)) ? changes[i] : undefined));
    }
    const gone = new Set(Array.isArray(changes['-']) ? changes['-'] : []);
    const out: Record<string, unknown> = {};
    // (never '__proto__': a link is anyone's, and a project has no such key)
    for (const k of Object.keys(base)) if (!gone.has(k) && k !== '__proto__') out[k] = clone(base[k]);
    for (const k of Object.keys(changes)) {
        if (k === '-' || k === '__proto__') continue;
        out[k] = applyDiff(own(base, k) ? base[k] : undefined, changes[k]);
    }
    return out;
}

const clone = (v: unknown) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

/** Lists of on/off as '!' and 1s and 0s; a string that starts with '!' gets another '!' */
export function packBools(v: unknown): unknown {
    if (typeof v === 'string') return v.startsWith('!') ? '!' + v : v;
    if (Array.isArray(v)) {
        if (v.length && v.every((x) => typeof x === 'boolean')) return '!' + v.map((x) => (x ? '1' : '0')).join('');
        return v.map(packBools);
    }
    if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, packBools(x)]));
    return v;
}

/** packBools() undone */
export function unpackBools(v: unknown): unknown {
    if (typeof v === 'string') {
        if (!v.startsWith('!')) return v;
        const rest = v.slice(1);
        if (rest.startsWith('!')) return rest;
        return /^[01]+$/.test(rest) ? [...rest].map((c) => c === '1') : v;
    }
    if (Array.isArray(v)) return v.map(unpackBools);
    if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unpackBools(x)]));
    return v;
}
