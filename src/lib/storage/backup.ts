// src/lib/storage/backup.ts
// File → Song files → Back up every song (item 74, from the maintainer's note 26; "Back up all projects"
// until item 110): every saved project as its own .json file, the same file Download this song makes
// (buildExportFile), in one .zip
// (src/lib/export/zip.ts). And bringing them back (item 81): Open a song file given that .zip,
// or several files at once. The projects live only in this browser's IndexedDB, which the browser
// can clear (with its history and site data, if asked to; Safari does by itself after seven days of
// browsing without a visit here, unless the app is on the Home Screen), and another browser has its
// own; a backup is a copy outside it. A chunk of its own, fetched as a menu opens (ProjectControls).

import { COVERS, albumCovers, albumFor, albumNames, isAlbum, isFull, setAlbumCovers, setAlbumNames, type Album, type Cover } from './albums';
import { buildExportFile, importedName } from './exportImport';
import { getDb, type ProjectSnapshot } from './db';
import { newProjectId, setAlbum, setStarred } from './projects';
import { isName, isSaved } from './saveList';
import { CURRENT_VERSION, NewerVersionError, validateAndMigrate } from '../schema/projectSchema';
import { comparableProject } from '../patterns/slots';
import { safeName } from '../export/names';
import { zipFiles, type ZipEntry } from '../export/zip';
import { unzipFiles, isZip } from '../export/unzip';

type SavedRecord = {
	projectId: string;
	meta?: { name?: string; starred?: boolean; album?: Album; createdAt?: number; updatedAt?: number };
	data: unknown;
};

// (only a picture that was chosen: one that wasn't is its number's, here or anywhere)
const changed = (covers: Cover[], n: Album) => (covers[n - 1] === COVERS[n - 1] ? undefined : covers[n - 1]);

/** One .json file per project, named after it (made safe for a file name, never twice the same) */
export function backupEntries(records: SavedRecord[], albums = albumNames(), covers = albumCovers()): ZipEntry[] {
	const used = new Set<string>();
	const enc = new TextEncoder();
	return records.map((r) => {
		const base = safeName(r.meta?.name ?? '');
		let name = `${base}.json`;
		for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base} (${n}).json`;
		used.add(name.toLowerCase());
		// Its ☆ (item 78), dates (item 81) and album (item 84) too: Open a song file brings them back
		const { name: title, starred, album, createdAt, updatedAt } = r.meta ?? {};
		const file = buildExportFile({
			projectId: r.projectId, name: title, data: r.data, starred: starred === true, createdAt, updatedAt,
			...(isAlbum(album) ? { album, albumName: albums[album - 1], albumCover: changed(covers, album) } : {}),
		});
		return { name, data: enc.encode(JSON.stringify(file, null, 2)) };
	});
}

/** The backup's .zip, or null with nothing to back up */
export function backupZip(records: SavedRecord[]): Uint8Array | null {
	const entries = backupEntries(records.filter(isSaved));
	return entries.length ? zipFiles(entries) : null;
}

/** "Ephemeral Wave Studio songs 2026-12-17.zip", the day in local time */
export function backupFileName(now: Date): string {
	const p = (n: number) => String(n).padStart(2, '0');
	return `Ephemeral Wave Studio songs ${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.zip`;
}

// RESTORE START
/** A save read from a file */
export type FileSave = {
	projectId?: string; name: string; createdAt: number; updatedAt: number; starred: boolean; data: any;
	album?: unknown; albumName?: unknown; albumCover?: unknown;
};

/** What came of it: how many saves were added, how many were here already just the same, the names
    of those here in another version (left alone), the files that couldn't be read, how many of them
    a later version of the app made, the albums there was no room for, and those that were full before
    all of theirs were in (item 115) */
export type Restored = { added: number; same: number; kept: string[]; failed: string[]; newer: number; noAlbum: string[]; full: string[] };

type Bytes = { name: string; data: Uint8Array | null };
const isDate = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
const fileOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

// The project files of a zip: not its folders, nor what macOS adds when Finder packs one again
const isProjectFile = (path: string) => /\.json$/i.test(path) && !path.startsWith('__MACOSX/') && !fileOf(path).startsWith('.');

// null: it can't be read; 'newer': a later version of the app made it (item 84)
function readSave(file: Bytes): any {
	if (!file.data) return null;
	try {
		const raw = JSON.parse(new TextDecoder().decode(file.data));
		// (validateAndMigrate() takes a file without settings for an empty project)
		return raw?.data && typeof raw.data === 'object' ? validateAndMigrate(raw) : null;
	} catch (err) {
		return err instanceof NewerVersionError ? 'newer' : null;
	}
}

/** Every save in the files: .json files, and .zip files of them */
export async function readSaves(files: { name: string; arrayBuffer(): Promise<ArrayBuffer> }[], now = Date.now()) {
	const saves: FileSave[] = [];
	const failed: string[] = [];
	let newer = 0;
	for (const f of files) {
		const bytes = new Uint8Array(await f.arrayBuffer());
		let group: Bytes[] = [{ name: f.name, data: bytes }];
		if (isZip(bytes)) {
			try { group = (await unzipFiles(bytes)).filter((e) => isProjectFile(e.name)); } catch { group[0].data = null; }
		}
		const read = group.map((g) => ({ file: fileOf(g.name), project: readSave(g) }));
		// A backup made before item 81 has no dates of its saves, only its own day, but its files are
		// in their order, the newest first: a moment apart, they stay so
		const made = Math.min(...read.map((r) => r.project?.meta?.exportedAt).filter(isDate), now);
		read.forEach(({ file, project }, i) => {
			if (project === 'newer') { newer++; return; }
			if (!project) { failed.push(file); return; }
			const { name, createdAt, updatedAt, starred, album, albumName, albumCover } = project.meta ?? {};
			const saved = isDate(updatedAt) ? updatedAt : made - i;
			saves.push({
				projectId: typeof project.projectId === 'string' && project.projectId ? project.projectId : undefined,
				// (with its own date it's a save as the list had it, "Untitled" where nobody named it)
				name: isDate(updatedAt) && !isName(name) ? 'Untitled' : importedName(project, file),
				createdAt: isDate(createdAt) ? createdAt : saved,
				updatedAt: saved,
				starred: starred === true,
				...(isAlbum(album) ? { album, albumName, albumCover } : {}),
				data: project.data,
			});
		});
	}
	return { saves, failed, newer };
}

const hashOf = (data: unknown) => { try { return JSON.stringify(comparableProject(data)); } catch { return ''; } };
const opens = (record: unknown) => { try { validateAndMigrate(record); return true; } catch { return false; } };

/** The albums that have a save in them */
const usedAlbums = (records: { meta?: { album?: unknown } }[]) => new Set(records.map((r) => r.meta?.album).filter(isAlbum));

/** What to add to the saves here. One already here (the same project, or one of the same name with
    the same settings) is left as it is, whatever the file has. Of two copies of one project in the
    files, the newest. `albums` and `covers`: this browser's names and pictures, brought up to date with
    those that come along. */
export function planRestore(saves: FileSave[], here: ProjectSnapshot[], newId = newProjectId, albums = albumNames(), covers = albumCovers()) {
	const all = [...here];
	const used = usedAlbums(here);
	const add: ProjectSnapshot[] = [];
	const kept = new Set<string>(), noAlbum = new Set<string>(), full = new Set<string>();
	let same = 0;
	for (const s of [...saves].sort((a, b) => b.updatedAt - a.updatedAt)) {
		const hash = hashOf(s.data);
		const mine = all.find((r) => r.projectId === s.projectId);
		// (one that isn't listed, or can't be opened, doesn't stand in the way: a new id beside it)
		const usable = !!mine && isSaved(mine) && opens(mine);
		if (all.some((r) => (r === mine ? usable : r.meta?.name === s.name) && hashOf(r.data) === hash)) { same++; continue; }
		if (usable) { kept.add(mine!.meta.name); continue; }
		let album = albumFor(s, albums, used, covers);
		if (s.album && !album) noAlbum.add(String(s.albumName));
		// (an album takes ten, the newest of the files'; the rest are under All: item 115)
		if (album && isFull(all, album)) { full.add(albums[album - 1]); album = null; }
		const record: ProjectSnapshot = {
			version: CURRENT_VERSION,
			projectId: s.projectId && !mine ? s.projectId : newId(),
			meta: {
				name: s.name, createdAt: s.createdAt, updatedAt: s.updatedAt,
				...(s.starred ? { starred: true as const } : {}), ...(album ? { album } : {}),
			},
			data: s.data,
		};
		add.push(record);
		all.push(record);
	}
	return { add, same, kept: [...kept], noAlbum: [...noAlbum], full: [...full], albums, covers };
}

/** Adds the files' saves to those in this browser: all of them, or none if there's no room */
export async function restoreSaves(files: File[]): Promise<Restored> {
	const { saves, failed, newer } = await readSaves(files);
	const tx = (await getDb()).transaction('projects', 'readwrite');
	const { add, same, kept, noAlbum, full, albums, covers } = planRestore(saves, await tx.store.getAll());
	await Promise.all([...add.map((r) => tx.store.put(r)), tx.done]);
	setAlbumNames(albums);
	setAlbumCovers(covers);
	return { added: add.length, same, kept, failed, newer, noAlbum, full };
}

/** One file of a backup opened by itself: the save it became gets its ☆ and album too */
export async function restoreMarks(projectId: string, meta: any) {
	if (meta?.starred === true) await setStarred(projectId, true);
	if (!isAlbum(meta?.album)) return;
	const names = albumNames(), covers = albumCovers();
	const album = albumFor(meta, names, usedAlbums(await (await getDb()).getAll('projects')), covers);
	if (!album || !(await setAlbum(projectId, album))) return;
	setAlbumNames(names);
	setAlbumCovers(covers);
}

/** What Open a song file says about it, over the list: "12 saves added. 3 were here already." */
export function restoreMessage(r: Restored): string {
	const say: string[] = [];
	if (r.added) say.push(`${r.added} ${r.added === 1 ? 'save' : 'saves'} added.`);
	if (r.same) say.push(`${r.same}${r.added ? '' : r.same === 1 ? ' save' : ' saves'} ${r.same === 1 ? 'was' : 'were'} here already.`);
	if (r.kept.length === 1) say.push(`“${r.kept[0]}” is here in another version, which was left alone.`);
	if (r.kept.length > 1) say.push(`${r.kept.length} are here in another version, which was left alone.`);
	if (r.failed.length === 1) say.push(`“${r.failed[0]}” couldn't be read.`);
	if (r.failed.length > 1) say.push(`${r.failed.length} files couldn't be read.`);
	if (r.newer) say.push(`${r.newer} ${r.newer === 1 ? 'was' : 'were'} made with a newer version of the app: close the app and open it again to get it.`);
	if (r.noAlbum.length) say.push(`There was no free album for ${r.noAlbum.map((n) => `“${n}”`).join(' and ')}: ${r.noAlbum.length === 1 ? 'its' : 'their'} songs are under All.`);
	if (r.full.length) say.push(`${r.full.map((n) => `“${n}”`).join(' and ')} ${r.full.length === 1 ? 'is' : 'are'} full: the other songs are under All.`);
	return say.join(' ');
}
// RESTORE END
