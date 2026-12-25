// src/lib/storage/inflate.ts
// Unpacks deflated bytes: a share link's code and a file in a .zip. It stops at a limit (item 86), so
// a damaged one is refused instead of read to its end.

/** The most one project may unpack to: about ten times the largest the app makes (a recording and
 * eight kept sounds) */
export const UNPACK_MAX = 20 * 1024 * 1024;

export async function inflateRaw(bytes: Uint8Array, max = UNPACK_MAX): Promise<Uint8Array> {
    const reader = new Blob([bytes as BlobPart]).stream()
        .pipeThrough(new DecompressionStream('deflate-raw') as unknown as TransformStream<Uint8Array, Uint8Array>).getReader();
    const parts: Uint8Array[] = [];
    let length = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > max) {
            reader.cancel().catch(() => { });
            throw new Error('It unpacks to more than a project holds');
        }
        parts.push(value);
    }
    const out = new Uint8Array(length);
    let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
}
