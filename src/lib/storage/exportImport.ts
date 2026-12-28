// src/lib/storage/exportImport.ts
import { CURRENT_VERSION, validateAndMigrate } from '../schema/projectSchema';
import { isName } from './saveList';
import type { Album } from './db';
import type { Cover } from './albums';

export type ExportFile = {
    version: number;                     // always CURRENT_VERSION
    projectId?: string;
    // starred, createdAt, updatedAt, album, its name and its picture: only in Back up's files, so a save
    // brought back keeps its ☆ (item 78), its dates (item 81) and its album (items 84 and 100)
    meta?: {
        name?: string; exportedAt?: number; appVersion?: string; starred?: true; createdAt?: number; updatedAt?: number;
        album?: Album; albumName?: string; albumCover?: Cover;
    };
    data: unknown;                       // the snapshot (buildSnapshot())
};

/** Build a well-formed export payload that always has version: CURRENT_VERSION */
export function buildExportFile(args: {
    projectId?: string;
    name?: string;
    data: unknown;
    appVersion?: string;
    starred?: boolean;
    createdAt?: number;
    updatedAt?: number;
    album?: Album;
    albumName?: string;
    albumCover?: Cover;
}): ExportFile {
    return {
        version: CURRENT_VERSION,
        projectId: args.projectId,
        meta: {
            name: args.name, exportedAt: Date.now(), appVersion: args.appVersion,
            ...(args.starred ? { starred: true as const } : {}),
            ...(args.updatedAt ? { createdAt: args.createdAt, updatedAt: args.updatedAt } : {}),
            ...(args.album ? { album: args.album, albumName: args.albumName, ...(args.albumCover ? { albumCover: args.albumCover } : {}) } : {}),
        },
        data: args.data,
    };
}

/** Hands a file to the browser's downloads */
export function downloadFile(name: string, data: Uint8Array | Blob | string, type: string) {
    const url = URL.createObjectURL(new Blob([data as BlobPart], { type }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    // In the page, and its address kept a while: some browsers read it only after the click
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Save any object (usually the ExportFile) to disk as JSON */
export function downloadJson(obj: unknown, filename = 'project.json') {
    downloadFile(filename, JSON.stringify(obj, null, 2), 'application/json');
}

/** Read a .json file from disk and normalize it via validateAndMigrate */
export async function importJson(file: File) {
    const text = await file.text();
    let raw: any;
    try {
        raw = JSON.parse(text);
    } catch {
        throw new Error('Selected file is not valid JSON.');
    }
    return validateAndMigrate(raw);
}

/** The name a file's project gets: its own, else the file's ("Untitled" is no name) */
export function importedName(project: any, fileName: string): string {
    const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
    return [text(project?.meta?.name), fileName.replace(/\.json$/i, '').trim(), text(project?.data?.meta?.name)]
        .find(isName) ?? 'Imported';
}
