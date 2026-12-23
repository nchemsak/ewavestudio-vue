// src/lib/storage/backup.ts
// File → Back up all projects (item 74, from the maintainer's note 26): every saved project as
// its own .json file, the same file File → Export file makes (buildExportFile), in one .zip
// (src/lib/export/zip.ts). And bringing them back (item 81): File → Import file given that .zip,
// or several files at once. The projects live only in this browser's IndexedDB, which the browser
// can clear (with its history and site data, if asked to; Safari does by itself after weeks
// without a visit, for a site not added to the Home Screen), and another browser has its own; a
// backup is a copy outside it. A chunk of its own, fetched as a menu opens (ProjectControls).

import { buildExportFile, importedName } from './exportImport';
import { getDb, type ProjectSnapshot } from './db';
import { newProjectId } from './projects';
import { isNamed } from './saveList';
import { CURRENT_VERSION, validateAndMigrate } from '../schema/projectSchema';
import { comparableProject } from '../patterns/slots';
import { safeName } from '../export/names';
import { zipFiles, type ZipEntry } from '../export/zip';
import { unzipFiles, isZip } from '../export/unzip';

type SavedRecord = {
	projectId: string;
	meta?: { name?: string; starred?: boolean; createdAt?: number; updatedAt?: number };
	data: unknown;
};

/** One .json file per project, named after it (made safe for a file name, never twice the same) */
export function backupEntries(records: SavedRecord[]): ZipEntry[] {
	const used = new Set<string>();
	const enc = new TextEncoder();
	return records.map((r) => {
		const base = safeName(r.meta?.name ?? '');
		let name = `${base}.json`;
		for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base} (${n}).json`;
		used.add(name.toLowerCase());
		// Its ☆ (item 78) and dates (item 81) too: Import file brings them back
		const { name: title, starred, createdAt, updatedAt } = r.meta ?? {};
		const file = buildExportFile({ projectId: r.projectId, name: title, data: r.data, starred: starred === true, createdAt, updatedAt });
		return { name, data: enc.encode(JSON.stringify(file, null, 2)) };
	});
}

/** The backup's .zip, or null with nothing to back up */
export function backupZip(records: SavedRecord[]): Uint8Array | null {
	const entries = backupEntries(records.filter(isNamed));
	return entries.length ? zipFiles(entries) : null;
}

/** "Ephemeral Wave projects 2026-12-17.zip", the day in local time */
export function backupFileName(now: Date): string {
	const p = (n: number) => String(n).padStart(2, '0');
	return `Ephemeral Wave projects ${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.zip`;
}

// RESTORE START
/** A save read from a file */
export type FileSave = { projectId?: string; name: string; createdAt: number; updatedAt: number; starred: boolean; data: any };

/** What came of it: how many saves were added, how many were here already just the same, the names
    of those here in another version (left alone), and the files that couldn't be read */
export type Restored = { added: number; same: number; kept: string[]; failed: string[] };

type Bytes = { name: string; data: Uint8Array | null };
const isDate = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
const fileOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

// The project files of a zip: not its folders, nor what macOS adds when Finder packs one again
const isProjectFile = (path: string) => /\.json$/i.test(path) && !path.startsWith('__MACOSX/') && !fileOf(path).startsWith('.');

function readSave(file: Bytes): any {
	if (!file.data) return null;
	try {
		const raw = JSON.parse(new TextDecoder().decode(file.data));
		// (validateAndMigrate() takes a file without settings for an empty project)
		return raw?.data && typeof raw.data === 'object' ? validateAndMigrate(raw) : null;
	} catch {
		return null;
	}
}

/** Every save in the files: .json files, and .zip files of them */
export async function readSaves(files: { name: string; arrayBuffer(): Promise<ArrayBuffer> }[], now = Date.now()) {
	const saves: FileSave[] = [];
	const failed: string[] = [];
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
			if (!project) { failed.push(file); return; }
			const { createdAt, updatedAt, starred } = project.meta ?? {};
			const saved = isDate(updatedAt) ? updatedAt : made - i;
			saves.push({
				projectId: typeof project.projectId === 'string' && project.projectId ? project.projectId : undefined,
				name: importedName(project, file),
				createdAt: isDate(createdAt) ? createdAt : saved,
				updatedAt: saved,
				starred: starred === true,
				data: project.data,
			});
		});
	}
	return { saves, failed };
}

const hashOf = (data: unknown) => { try { return JSON.stringify(comparableProject(data)); } catch { return ''; } };
const opens = (record: unknown) => { try { validateAndMigrate(record); return true; } catch { return false; } };

/** What to add to the saves here. One already here (the same project, or one of the same name with
    the same settings) is left as it is, whatever the file has. Of two copies of one project in the
    files, the newest. */
export function planRestore(saves: FileSave[], here: ProjectSnapshot[], newId = newProjectId) {
	const all = [...here];
	const add: ProjectSnapshot[] = [];
	const kept = new Set<string>();
	let same = 0;
	for (const s of [...saves].sort((a, b) => b.updatedAt - a.updatedAt)) {
		const hash = hashOf(s.data);
		const mine = all.find((r) => r.projectId === s.projectId);
		// (one that isn't listed, or can't be opened, doesn't stand in the way: a new id beside it)
		const usable = !!mine && isNamed(mine) && opens(mine);
		if (all.some((r) => (r === mine ? usable : r.meta?.name === s.name) && hashOf(r.data) === hash)) { same++; continue; }
		if (usable) { kept.add(mine!.meta.name); continue; }
		const record: ProjectSnapshot = {
			version: CURRENT_VERSION,
			projectId: s.projectId && !mine ? s.projectId : newId(),
			meta: { name: s.name, createdAt: s.createdAt, updatedAt: s.updatedAt, ...(s.starred ? { starred: true as const } : {}) },
			data: s.data,
		};
		add.push(record);
		all.push(record);
	}
	return { add, same, kept: [...kept] };
}

/** Adds the files' saves to those in this browser: all of them, or none if there's no room */
export async function restoreSaves(files: File[]): Promise<Restored> {
	const { saves, failed } = await readSaves(files);
	const tx = (await getDb()).transaction('projects', 'readwrite');
	const { add, same, kept } = planRestore(saves, await tx.store.getAll());
	await Promise.all([...add.map((r) => tx.store.put(r)), tx.done]);
	return { added: add.length, same, kept, failed };
}

/** What Import file says about it, over the list: "12 saves added. 3 were here already." */
export function restoreMessage(r: Restored): string {
	const say: string[] = [];
	if (r.added) say.push(`${r.added} ${r.added === 1 ? 'save' : 'saves'} added.`);
	if (r.same) say.push(`${r.same}${r.added ? '' : r.same === 1 ? ' save' : ' saves'} ${r.same === 1 ? 'was' : 'were'} here already.`);
	if (r.kept.length === 1) say.push(`“${r.kept[0]}” is here in another version, which was left alone.`);
	if (r.kept.length > 1) say.push(`${r.kept.length} are here in another version, which was left alone.`);
	if (r.failed.length === 1) say.push(`“${r.failed[0]}” couldn't be read.`);
	if (r.failed.length > 1) say.push(`${r.failed.length} files couldn't be read.`);
	return say.join(' ');
}
// RESTORE END
