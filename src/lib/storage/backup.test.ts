import { describe, expect, it } from 'vitest';
import { backupEntries, backupFileName, backupZip, planRestore, readSaves, restoreMessage, type FileSave } from './backup';
import { crc32, zipFiles } from '../export/zip';
import { unzipFiles } from '../export/unzip';
import { UNPACK_MAX } from './inflate';
import { buildExportFile } from './exportImport';
import { validateAndMigrate } from '../schema/projectSchema';
import { buildSnapshot } from '../project/snapshot';
import { makeState } from '../project/testState';

const dec = new TextDecoder();

describe('Back up every song (item 74)', () => {
	it('makes one file per project, as Download this song does, each readable by Open a song file', () => {
		const data = buildSnapshot(makeState());
		const files = backupEntries([
			{ projectId: 'a', meta: { name: 'Night drive' }, data },
			{ projectId: 'b', meta: { name: 'Beat: 2/4?' }, data },
		]);
		expect(files.map((f) => f.name)).toEqual(['Night drive.json', 'Beat- 2-4-.json']);
		const file = JSON.parse(dec.decode(files[0].data));
		expect(file.meta.name).toBe('Night drive');
		expect(file.projectId).toBe('a');
		// What File → Open a song file does with it
		expect(validateAndMigrate(file).data).toEqual(data);
	});

	it("keeps a save's star (item 78), which Download this song leaves out", () => {
		const files = backupEntries([
			{ projectId: 'a', meta: { name: 'Starred', starred: true }, data: {} },
			{ projectId: 'b', meta: { name: 'Plain' }, data: {} },
		]);
		expect(JSON.parse(dec.decode(files[0].data)).meta.starred).toBe(true);
		expect('starred' in JSON.parse(dec.decode(files[1].data)).meta).toBe(false);
		expect('starred' in buildExportFile({ name: 'Starred', data: {} }).meta!).toBe(false);
		// Open a song file reads it (validateAndMigrate keeps the file's meta)
		expect(validateAndMigrate(JSON.parse(dec.decode(files[0].data))).meta.starred).toBe(true);
	});

	it('never gives two files the same name', () => {
		const files = backupEntries([
			{ projectId: 'a', meta: { name: 'Song' }, data: {} },
			{ projectId: 'b', meta: { name: 'song' }, data: {} },
			{ projectId: 'c', meta: { name: 'Song' }, data: {} },
		]);
		expect(files.map((f) => f.name)).toEqual(['Song.json', 'song (2).json', 'Song (3).json']);
	});

	it('names the zip after the day', () => {
		expect(backupFileName(new Date(2026, 11, 7, 23, 59))).toBe('Ephemeral Wave Studio songs 2026-12-07.zip');
	});
});

// Item 81: a backup brought back with File → Open a song file
const enc = new TextEncoder();
const asFile = (name: string, data: Uint8Array | string) => {
	const bytes = typeof data === 'string' ? enc.encode(data) : data;
	return { name, arrayBuffer: async () => bytes.slice().buffer as ArrayBuffer };
};
const project = (tempo: number) => ({ transport: { tempo }, instruments: [] });
const saved = (projectId: string, name: string, updatedAt: number, data: any, meta: any = {}) =>
	({ version: 2, projectId, meta: { name, createdAt: updatedAt - 5, updatedAt, ...meta }, data });
const fileSave = (o: Partial<FileSave>): FileSave => ({ name: 'Song', createdAt: 1, updatedAt: 1, starred: false, data: project(100), ...o });

// A zip as Finder makes one: a folder, its files deflated, their sizes only in the central
// directory, macOS' own files beside them, and a comment at the end
const joined = (parts: Uint8Array[]) => {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let at = 0;
	for (const p of parts) { out.set(p, at); at += p.length; }
	return out;
};
const deflated = async (b: Uint8Array) => new Uint8Array(await new Response(
	new Blob([b as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw') as any)).arrayBuffer());
// A header of `size` bytes with these numbers in it: [where, bytes, value]
const header = (size: number, ...fields: [number, 2 | 4, number][]) => {
	const v = new DataView(new ArrayBuffer(size));
	for (const [at, bytes, value] of fields) if (bytes === 2) v.setUint16(at, value, true); else v.setUint32(at, value, true);
	return new Uint8Array(v.buffer);
};
async function finderZip(files: Record<string, string>) {
	const parts: Uint8Array[] = [], central: Uint8Array[] = [];
	let offset = 0;
	const entries = [['Backup/', ''], ...Object.entries(files), ['__MACOSX/Backup/._x.json', 'not json']];
	for (const [name, text] of entries) {
		const n = enc.encode(name), raw = enc.encode(text), folder = name.endsWith('/');
		const packed = folder ? raw : await deflated(raw);
		// (flag 8: the sizes follow the data; an extra field of 4 bytes the central directory lacks)
		parts.push(header(30, [0, 4, 0x04034b50], [6, 2, 8], [26, 2, n.length], [28, 2, 4]), n, new Uint8Array(4), packed);
		central.push(header(46, [0, 4, 0x02014b50], [8, 2, 8], [10, 2, folder ? 0 : 8], [16, 4, crc32(raw)],
			[20, 4, packed.length], [24, 4, raw.length], [28, 2, n.length], [42, 4, offset]), n);
		offset += 34 + n.length + packed.length;
	}
	const dir = joined(central);
	return joined([...parts, dir, header(22, [0, 4, 0x06054b50], [10, 2, entries.length], [12, 4, dir.length], [16, 4, offset], [20, 2, 7]), enc.encode('comment')]);
}

describe('Bringing saves back (item 81)', () => {
	it('a backup restores every save as it was: its id, name, dates and star', async () => {
		const data = buildSnapshot(makeState());
		const records = [saved('a', 'Night drive', 3000, data, { starred: true }), saved('b', 'Café 2/4?', 2000, project(90)), saved('c', '', 1000, project(80))];
		const { saves, failed } = await readSaves([asFile('b.zip', backupZip(records)!)]);
		expect(failed).toEqual([]);
		const { add, same, kept } = planRestore(saves, []);
		// (a project with no name isn't in a backup, as it isn't in the Open lists)
		expect(add).toEqual([records[0], records[1]]);
		expect([same, kept]).toEqual([0, []]);
		expect(backupZip([records[2]])).toBeNull();
	});

	it('a save already here is left alone: the same one, one changed since, and one brought in alone', () => {
		const here = [
			saved('a', 'Same', 5000, project(100)),
			saved('b', 'Renamed since', 5000, project(101)),
			saved('x', 'Imported alone', 5000, project(102)), // the same song under its own id
		] as any;
		const { add, same, kept } = planRestore([
			fileSave({ projectId: 'a', name: 'Same', data: project(100) }),
			fileSave({ projectId: 'b', name: 'Changed', data: project(140) }),
			fileSave({ projectId: 'c', name: 'Imported alone', data: project(102) }),
			fileSave({ projectId: 'd', name: 'Same', data: project(77) }), // another song of that name
		], here);
		expect(add.map((r) => [r.projectId, r.meta.name])).toEqual([['d', 'Same']]);
		expect(same).toBe(2);
		expect(kept).toEqual(['Renamed since']);
	});

	it('of two copies of a project, the newest; one here that has no name or is damaged gets it beside it', () => {
		let n = 0;
		const newId = () => `new${++n}`;
		const twice = planRestore([
			fileSave({ projectId: 'a', name: 'Old', updatedAt: 10, data: project(80) }),
			fileSave({ projectId: 'a', name: 'New', updatedAt: 20, data: project(90) }),
		], [], newId);
		expect(twice.add.map((r) => r.meta.name)).toEqual(['New']);
		expect(twice.kept).toEqual(['New']);
		const beside = planRestore([
			fileSave({ projectId: 'a', name: 'Mine' }),
			fileSave({ projectId: 'b', name: 'Broken' }),
			fileSave({ projectId: undefined, name: 'No id' }),
		], [saved('a', '', 1, project(100)), saved('b', 'Broken', 1, { instruments: 'gone' })] as any, newId);
		expect(beside.add.map((r) => [r.projectId, r.meta.name])).toEqual([['new1', 'Mine'], ['new2', 'Broken'], ['new3', 'No id']]);
	});

	it('reads a zip packed again by Finder, several files at once, and names what it can\'t read', async () => {
		const file = (id: string, name: string) => JSON.stringify({ version: 2, projectId: id, meta: { name, exportedAt: 5000 }, data: project(100) });
		const zip = await finderZip({ 'Backup/One.json': file('1', 'One'), 'Backup/Two.json': file('2', ''), 'Backup/notes.txt': 'hello', 'Backup/Bad.json': '{' });
		const { saves, failed } = await readSaves([asFile('Backup.zip', zip), asFile('Three.json', file('3', 'Untitled')), asFile('list.json', '{"a":1}'), asFile('cut.zip', zip.slice(0, 60))]);
		// (no name of its own: the file's)
		expect(saves.map((s) => [s.projectId, s.name])).toEqual([['1', 'One'], ['2', 'Two'], ['3', 'Three']]);
		expect(failed).toEqual(['Bad.json', 'list.json', 'cut.zip']);
	});

	it('a backup from before item 81 has no dates of its saves: they keep its day and their order', async () => {
		const old = (id: string, at: number) => ({ name: `${id}.json`, data: enc.encode(JSON.stringify({ version: 2, projectId: id, meta: { name: id, exportedAt: at }, data: project(100) })) });
		// (each file was made a moment after the one before it, the newest save first)
		const { saves } = await readSaves([asFile('old.zip', zipFiles([old('newest', 7000), old('middle', 7004), old('oldest', 7009)]))]);
		expect(saves.map((s) => s.updatedAt)).toEqual([7000, 6999, 6998]);
	});

	it('a damaged file in a zip is refused, not brought in wrong', async () => {
		const zip = zipFiles([{ name: 'a.json', data: enc.encode('{"data":{"x":1}}') }, { name: 'b.json', data: enc.encode('{"data":{}}') }]);
		zip[30 + 6 + 13] ^= 1; // the 1 of the first file
		expect((await unzipFiles(zip)).map((f) => !!f.data)).toEqual([false, true]);
		await expect(unzipFiles(enc.encode('{"not":"a zip"}'))).rejects.toThrow('Not a .zip');
		// One that unpacks to more than any project holds is left out, the others read (item 86)
		const zeros = await finderZip({ 'huge.json': '0'.repeat(UNPACK_MAX + 1), 'fine.json': '{"data":{}}' });
		const read = Object.fromEntries((await unzipFiles(zeros)).map((f) => [f.name, !!f.data]));
		expect([read['huge.json'], read['fine.json']]).toEqual([false, true]);
	});

	it('an album takes ten: the newest of them, and the rest come under All (item 115)', () => {
		const files = Array.from({ length: 12 }, (_, i) => fileSave({ projectId: `f${i}`, name: `Song ${i}`, updatedAt: 100 + i, album: 1, albumName: 'Night drives', data: project(60 + i) }));
		const fresh = planRestore(files, []);
		expect(fresh.add).toHaveLength(12);
		expect(fresh.add.filter((r) => r.meta.album).map((r) => r.meta.name)).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2].map((i) => `Song ${i}`));
		expect([fresh.full, fresh.noAlbum]).toEqual([['Night drives'], []]);
		// With some in it already: as many as there's room for
		const here = Array.from({ length: 9 }, (_, i) => saved(`h${i}`, `Mine ${i}`, 1, project(200 + i), { album: 1 })) as any;
		const some = planRestore(files.slice(0, 3).map((f) => ({ ...f, albumName: 'Album 1' })), here);
		expect(some.add.map((r) => r.meta.album)).toEqual([1, undefined, undefined]);
		expect(some.full).toEqual(['Album 1']);
	});

	it('says what came of it in plain words', () => {
		const say = (o: object) => restoreMessage({ added: 0, same: 0, kept: [], failed: [], newer: 0, noAlbum: [], full: [], ...o });
		expect(say({ added: 12, same: 3 })).toBe('12 saves added. 3 were here already.');
		expect(say({ added: 1, same: 1 })).toBe('1 save added. 1 was here already.');
		expect(say({ same: 4 })).toBe('4 saves were here already.');
		expect(say({ added: 2, kept: ['Night drive'], failed: ['x.json'] }))
			.toBe('2 saves added. “Night drive” is here in another version, which was left alone. “x.json” couldn\'t be read.');
		expect(say({ kept: ['a', 'b'], failed: ['x', 'y'] })).toBe('2 are here in another version, which was left alone. 2 files couldn\'t be read.');
		expect(say({ added: 1, newer: 2 }))
			.toBe('1 save added. 2 were made with a newer version of the app: close the app and open it again to get it.');
		expect(say({ added: 3, noAlbum: ['Demos'] })).toBe('3 saves added. There was no free album for “Demos”: its songs are under All.');
		expect(say({ added: 3, noAlbum: ['Demos', 'Old'] }))
			.toBe('3 saves added. There was no free album for “Demos” and “Old”: their songs are under All.');
		expect(say({ added: 12, full: ['Night drives'] })).toBe('12 saves added. “Night drives” is full: the other songs are under All.');
	});
});

describe('A backup keeps the albums, and what nobody named (item 84)', () => {
	const mine = ['Night drives', 'Album 2', 'Album 3']; // the names here

	it('a save comes back into the album of the same name, or into a free one that takes the name', async () => {
		const records = [
			saved('a', 'One', 4000, project(100), { album: 2 }), saved('b', 'Two', 3000, project(101), { album: 1 }),
			saved('c', 'Three', 2000, project(102), { album: 2 }), saved('d', 'Four', 1000, project(103)),
		];
		// (written on another device, whose albums are called these)
		const zip = zipFiles(backupEntries(records, ['By the sea', 'Night drives', 'Album 3']));
		const { saves } = await readSaves([asFile('b.zip', zip)]);
		const { add, albums, noAlbum } = planRestore(saves, [], undefined, [...mine]);
		expect(add.map((r) => [r.meta.name, r.meta.album])).toEqual([['One', 1], ['Two', 2], ['Three', 1], ['Four', undefined]]);
		expect('album' in add[3].meta).toBe(false);
		expect([albums, noAlbum]).toEqual([['Night drives', 'By the sea', 'Album 3'], []]);
	});

	it("an album's picture goes along once it was changed, and only into an album nobody has used here (item 100)", async () => {
		const records = [saved('a', 'One', 3000, project(100), { album: 1 }), saved('b', 'Two', 2000, project(101), { album: 2 })];
		const entries = backupEntries(records, ['By the sea', 'Night drives', 'Album 3'], ['sun', 'planet', 'hills']);
		const metas = entries.map((e) => JSON.parse(new TextDecoder().decode(e.data)).meta);
		expect(metas.map((m) => m.albumCover)).toEqual([undefined, 'planet']);
		expect('albumCover' in metas[0]).toBe(false);
		const { saves } = await readSaves([asFile('b.zip', zipFiles(entries))]);
		// (Night drives is the first album here)
		expect(planRestore(saves, [], undefined, [...mine], ['sun', 'sea', 'hills']).covers).toEqual(['planet', 'sea', 'hills']);
		const here = [saved('x', 'Mine', 1, project(90), { album: 2 })] as any;
		const { covers, add } = planRestore(saves, here, undefined, ['Album 1', 'Night drives', 'Album 3'], ['sun', 'sea', 'hills']);
		expect([covers, add.map((r) => r.meta.album)]).toEqual([['sun', 'sea', 'hills'], [1, 2]]);
		// (a file of an older version has none)
		expect(planRestore(saves.map(({ albumCover: _, ...s }) => s), [], undefined, [...mine], ['sun', 'sea', 'hills']).covers).toEqual(['sun', 'sea', 'hills']);
	});

	it('with every album taken here, its saves are in none, and that is said', () => {
		const here = [saved('x', 'Mine', 1, project(90), { album: 3 })] as any;
		const { add, albums, noAlbum } = planRestore([
			fileSave({ projectId: 'a', name: 'One', album: 1, albumName: 'Demos', data: project(100) }),
			fileSave({ projectId: 'b', name: 'Two', album: 1, albumName: 'Demos', data: project(101) }),
		], here, undefined, ['Night drives', 'By the sea', 'Album 3']);
		expect(add.map((r) => r.meta.album)).toEqual([undefined, undefined]);
		expect([albums, noAlbum]).toEqual([['Night drives', 'By the sea', 'Album 3'], ['Demos']]);
	});

	it('Download this song says nothing of the album', () => {
		const { meta } = buildExportFile({ name: 'Song', data: {} });
		expect(['album' in meta!, 'albumName' in meta!]).toEqual([false, false]);
	});

	it('a song saved without a name is in the backup, and keeps being called Untitled', async () => {
		const record = saved('a', 'Untitled', 3000, project(100));
		const { saves } = await readSaves([asFile('b.zip', backupZip([record])!)]);
		expect(planRestore(saves, [], undefined, [...mine]).add).toEqual([record]);
	});

	it('a file a later version of the app made is counted, not read as this one\'s', async () => {
		const file = (version: number) => JSON.stringify({ version, projectId: `v${version}`, meta: { name: `v${version}` }, data: project(100) });
		const { saves, failed, newer } = await readSaves([asFile('a.json', file(2)), asFile('b.json', file(3))]);
		expect([saves.map((s) => s.name), failed, newer]).toEqual([['v2'], [], 1]);
	});
});
