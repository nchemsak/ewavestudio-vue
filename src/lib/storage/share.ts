// src/lib/storage/share.ts
// Share links: a project packed into the URL's fragment, `#p=<code>`. The fragment is never
// sent to the server, so this works on static hosting and the server sees nothing.
//
// The code is the export file's shape ({ version, meta: { name }, data }, as File → Export
// file writes it, without the project id and `ui`: the theme and open panels are the
// recipient's own; and without the recorded sound, synth.sample), as JSON, compressed with deflate (CompressionStream) and written in
// base64url. Its first letter says how:
// - 'd' (since item 78): `data` as its changes from a new project, a frozen copy of one
//   (shareBaseD.json, fetched with the first link made or opened), deflated: shareDiff.ts. A
//   rolled song's link about 28 % shorter (3,560 characters to 2,550), a new project's about 80.
//   NEVER change shareBaseD.json: every 'd' link is read against it. A later version whose new
//   project differs can keep it (its links are a little longer) or bring a base of its own
//   under a new letter, keeping this one for the links already sent.
// - 'z' (PR 84 to item 78): the whole of it, deflated. Still opened.
// - 'j': plain JSON (a browser without CompressionStream).
// Opening one goes through validateAndMigrate(), as an import does.

import { CURRENT_VERSION, validateAndMigrate } from '../schema/projectSchema';
import { diffFrom, applyDiff, packBools, unpackBools } from './shareDiff';

// The project version shareBaseD.json is in: only a payload in it is written as 'd'
const BASE_D_VERSION = 2;
// The frozen new project, a chunk of its own (7.7 kB) fetched once
let baseD: Promise<Record<string, unknown>> | null = null;
const loadBaseD = () => (baseD ??= import('./shareBaseD.json').then((m: any) => m.default));
/** Fetches what making or reading a 'd' link needs, ahead of a tap (a phone's share sheet wants one
 *  that's recent) */
export function preloadShare() { loadBaseD().catch(() => { baseD = null; }); }

// Where a code sits in a link, and the link itself: shareCode.ts, in the main chunk (this module is
// fetched when a menu opens or a link is opened: item 78)
export { SHARE_PREFIX, shareCodeFrom, shareUrl } from './shareCode';

export type SharePayload = {
    version: number;
    meta: { name?: string };
    data: Record<string, unknown>;
};

// What a link carries: the project's settings without `ui` and without the recordings (too big
// for a link): the microphone's (about 128 kB: pads on the 'sample' wave play a sine there) and
// the Drums machine's kept sounds (a slot playing one plays its own kit sound there); and its name
export function buildSharePayload(name: string, data: any): SharePayload {
    const { ui: _ui, ...rest } = (data ?? {}) as Record<string, unknown>;
    const synth = rest.synth as Record<string, unknown> | undefined;
    if (synth && 'sample' in synth) rest.synth = { ...synth, sample: null };
    const drums = rest.drums as Record<string, unknown> | undefined;
    if (drums && Array.isArray(drums.kept)) rest.drums = { ...drums, kept: [] };
    // "Untitled" is no name (File → Open lists only named projects; the recipient's Save asks)
    const trimmed = (name ?? '').trim();
    const clean = trimmed.toLowerCase() === 'untitled' ? '' : trimmed;
    return { version: CURRENT_VERSION, meta: clean ? { name: clean } : {}, data: rest };
}

function toBase64Url(bytes: Uint8Array): string {
    let bin = '';
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
        bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array {
    if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('Not a share code');
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
    const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream as TransformStream<Uint8Array, Uint8Array>);
    return new Uint8Array(await new Response(out).arrayBuffer());
}

const canCompress = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

const deflate = (o: unknown) => pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw'));
const inflate = async (bytes: Uint8Array) => {
    if (typeof DecompressionStream !== 'function') throw new Error('This browser can’t unpack share links');
    return JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw'))));
};

// The project as a share code (without the '#p='): 'd' (its changes from a new project), or 'j'
// where the browser can't compress
export async function encodeShare(payload: { version?: number; meta?: object; data?: unknown }, compress = canCompress()): Promise<string> {
    if (!compress) return 'j' + toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
    if (payload?.version !== BASE_D_VERSION || !payload.data || typeof payload.data !== 'object') {
        return 'z' + toBase64Url(await deflate(payload)); // (none yet: every payload is version 2)
    }
    const changes = diffFrom(JSON.parse(JSON.stringify(payload.data)), await loadBaseD()) ?? {};
    return 'd' + toBase64Url(await deflate({ ...payload, data: packBools(changes) }));
}

// A share code back to the object it was made from (not yet checked). Throws when the code
// is damaged (cut short by a chat app, mistyped) or this browser can't unpack it.
export async function decodeShare(code: string): Promise<unknown> {
    const kind = code.charAt(0);
    const bytes = fromBase64Url(code.slice(1));
    if (kind === 'j') return JSON.parse(new TextDecoder().decode(bytes));
    if (kind === 'z') return inflate(bytes);
    if (kind === 'd') {
        const raw = await inflate(bytes);
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Not a share code');
        return { ...raw, data: applyDiff(await loadBaseD(), unpackBools(raw.data)) };
    }
    throw new Error('Not a share code');
}

// A share code, unpacked and checked as an import is: { name, data }. Throws if it isn't a
// project this version can open.
export async function readShare(code: string): Promise<{ name: string; data: any }> {
    const raw: any = await decodeShare(code);
    const normalized: any = validateAndMigrate(raw);
    const top = typeof normalized?.meta?.name === 'string' ? normalized.meta.name.trim() : '';
    const inner = typeof normalized?.data?.meta?.name === 'string' ? normalized.data.meta.name.trim() : '';
    const name = top || inner;
    return { name: name.toLowerCase() === 'untitled' ? '' : name, data: normalized.data };
}
