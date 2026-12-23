// src/lib/export/unzip.ts
// The files in a .zip (item 81: File → Import file opens a whole backup). It reads what zipFiles()
// writes and what other tools make of the same files: a zip packed again by Finder or Windows has
// its files deflated, in folders. `data` is null for a file that can't be read (damaged, locked
// with a password, packed some other way). Throws if it isn't a .zip.

import { crc32 } from './zip';

export type UnzippedFile = { name: string; data: Uint8Array | null };

/** Whether the bytes start as a .zip's do ("PK") */
export const isZip = (b: Uint8Array) => b.length > 3 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 3 || b[2] === 5);

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
	const out = new Blob([bytes as BlobPart]).stream()
		.pipeThrough(new DecompressionStream('deflate-raw') as unknown as TransformStream<Uint8Array, Uint8Array>);
	return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function unzipFiles(bytes: Uint8Array): Promise<UnzippedFile[]> {
	const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	// The end record, from the back: a comment of up to 64 kB can follow it
	let end = bytes.length - 22;
	const last = Math.max(0, end - 0xffff);
	while (end >= last && v.getUint32(end, true) !== 0x06054b50) end--;
	if (end < last) throw new Error('Not a .zip file');
	const out: UnzippedFile[] = [];
	let at = v.getUint32(end + 16, true);
	for (let i = v.getUint16(end + 10, true); i > 0; i--) {
		if (at + 46 > bytes.length || v.getUint32(at, true) !== 0x02014b50) throw new Error('A damaged .zip file');
		const nameLen = v.getUint16(at + 28, true);
		const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
		out.push({ name, data: await entryData(at).catch(() => null) });
		at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
	}
	return out;

	// The sizes come from the central directory: a zip written as a stream has none beside the file
	async function entryData(entry: number): Promise<Uint8Array | null> {
		const method = v.getUint16(entry + 10, true);
		if (v.getUint16(entry + 8, true) & 1) return null; // locked with a password
		const local = v.getUint32(entry + 42, true);
		const from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
		const packed = bytes.subarray(from, from + v.getUint32(entry + 20, true));
		const data = method === 0 ? packed : method === 8 ? await inflateRaw(packed) : null;
		return data && crc32(data) === v.getUint32(entry + 16, true) ? data : null;
	}
}
