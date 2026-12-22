// src/lib/storage/backup.ts
// File → Back up all projects (item 74, from the maintainer's note 26): every saved project as
// its own .json file, the same file File → Export file makes (buildExportFile), so each one opens
// with File → Import file. ProjectControls zips them (src/lib/export/zip.ts) into one download.
// The projects live only in this browser's IndexedDB, which the browser can clear (Safari does,
// after weeks without a visit, for a site not added to the Home Screen); a backup is a copy
// outside it.

import { buildExportFile } from './exportImport';
import { safeName } from '../export/names';
import type { ZipEntry } from '../export/zip';

type SavedRecord = { projectId: string; meta?: { name?: string; starred?: boolean }; data: unknown };

/** One .json file per project, named after it (made safe for a file name, never twice the same) */
export function backupEntries(records: SavedRecord[]): ZipEntry[] {
	const used = new Set<string>();
	const enc = new TextEncoder();
	return records.map((r) => {
		const base = safeName(r.meta?.name ?? '');
		let name = `${base}.json`;
		for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base} (${n}).json`;
		used.add(name.toLowerCase());
		// Its ☆ too (item 78): Import file brings it back
		const file = buildExportFile({ projectId: r.projectId, name: r.meta?.name, data: r.data, starred: r.meta?.starred === true });
		return { name, data: enc.encode(JSON.stringify(file, null, 2)) };
	});
}

/** "Ephemeral Wave projects 2026-12-17.zip", the day in local time */
export function backupFileName(now: Date): string {
	const p = (n: number) => String(n).padStart(2, '0');
	return `Ephemeral Wave projects ${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.zip`;
}
