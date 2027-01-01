// src/lib/storage/projects.ts
import { getDb, type Album } from './db';
import { isFull } from './albums';
import { CURRENT_VERSION, NewerVersionError, newerMessage, validateAndMigrate } from '../schema/projectSchema';

/** An id for a new project */
export const newProjectId = (): string =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

// Writes a project's record. `fresh`: a new project's first one, which the app writes by itself, so
// nobody has saved it yet
export async function saveProject(snapshot: {
    projectId: string;
    // allow either shape:
    name?: string;
    meta?: { name?: string; createdAt?: number | string; updatedAt?: number | string; appVersion?: string; starred?: boolean };
    data: unknown;
    appVersion?: string;
}, fresh = false) {
    const tx = (await getDb()).transaction('projects', 'readwrite');
    const now = Date.now();

    // prefer top-level name; fall back to meta.name
    const name = snapshot.name ?? snapshot.meta?.name ?? 'Untitled';

    const existing = await tx.store.get(snapshot.projectId);
    // Saved since by a later version of the app, in another tab: left alone (item 84)
    if (existing && existing.version > CURRENT_VERSION) throw new NewerVersionError();
    const createdAt = existing?.meta.createdAt
        ?? (typeof snapshot.meta?.createdAt === 'number' ? snapshot.meta!.createdAt : now);

    await Promise.all([tx.store.put({
        version: CURRENT_VERSION,
        projectId: snapshot.projectId,
        // A save keeps what its record says of it, its ☆ (item 78), its album and whatever a later
        // version adds (item 84; until then a Save dropped all but the ☆)
        meta: {
            ...existing?.meta,
            name,
            // Someone's save is always later than its project was made: how the lists tell one
            // called "Untitled" from a new project nobody has saved (isSaved() in saveList.ts)
            createdAt: fresh ? createdAt : Math.min(createdAt, now - 1),
            updatedAt: now,
            appVersion: snapshot.appVersion ?? snapshot.meta?.appVersion,
            ...(snapshot.meta?.starred ? { starred: true as const } : {}),
        },
        data: snapshot.data,
    }), tx.done]);
}


// A saved project that fails the project check (damaged, or not readable by this version).
// Carries its name, so the message can say which project it is; `cause` is the check's error.
export class BrokenProjectError extends Error {
    constructor(public projectId: string, public projectName: string, cause: unknown) {
        super(`Project ${projectId} failed the project check: ${(cause as any)?.message ?? cause}`);
        this.name = 'BrokenProjectError';
        (this as any).cause = cause;
    }
}

// What to tell the user about a project that can't be opened. `unnamed` is used when the
// record has no name; `after` says what happens next.
export function brokenProjectMessage(err: BrokenProjectError, unnamed: string, after: string) {
    const name = err.projectName ? `"${err.projectName}"` : unnamed;
    if ((err as any).cause instanceof NewerVersionError) return `${newerMessage(name)} ${after}`;
    return `${name} couldn't be opened: it is damaged, or this version of the app can't read it. ${after}`;
}

// The saved project, checked and upgraded; null if there's none with this id. Throws a
// BrokenProjectError if it fails the check.
export async function loadProject(projectId: string) {
    const db = await getDb();
    const row = await db.get('projects', projectId);
    if (!row) return null;
    try {
        return validateAndMigrate(row);
    } catch (err) {
        const raw: any = row;
        const name = typeof raw?.meta?.name === 'string' ? raw.meta.name : typeof raw?.name === 'string' ? raw.name : '';
        throw new BrokenProjectError(projectId, name, err);
    }
}

export async function listProjects() {
    const db = await getDb();
    const all = await db.getAll('projects');
    // sort newest first
    return all.sort((a, b) => b.meta.updatedAt - a.meta.updatedAt);
}

// A saved project's record as it is stored (dates included), or null: what Undo after a delete
// puts back (restoreProject)
export async function getProjectRecord(projectId: string) {
    const db = await getDb();
    return (await db.get('projects', projectId)) ?? null;
}

// Puts a record from getProjectRecord() back as it was
export async function restoreProject(record: any) {
    const db = await getDb();
    await db.put('projects', record);
}

// What a record says of its save, changed on it alone: what's said of it in the Open lists, its ☆ (item 78, the maintainer's note 6: quick songs pile
// up) and its album (item 84, their note 1 after PR 206: albums.ts). Kept on its record beside its
// name and dates, never in the project's settings, so a share link or Download this song doesn't carry
// them (Back up does: backup.ts). And its name (item 115, File → Rename). Its date stays: none of them is a
// change to the song.
async function mark(projectId: string, field: 'starred' | 'album' | 'name', value: true | Album | string | null) {
    const tx = (await getDb()).transaction('projects', 'readwrite');
    const row = await tx.store.get(projectId);
    if (!row) return false;
    // An album takes ten (item 115), counted here, as another tab may have put one in it since
    if (field === 'album' && value && isFull((await tx.store.getAll()).filter((p) => p.projectId !== projectId), value as Album)) return false;
    const meta: Record<string, unknown> = { ...row.meta };
    if (value) meta[field] = value; else delete meta[field];
    await Promise.all([tx.store.put({ ...row, meta: meta as typeof row.meta }), tx.done]);
    return true;
}
export const setStarred = (projectId: string, starred: boolean) => mark(projectId, 'starred', starred || null);
/** false: it couldn't be, as the album is full */
export const setAlbum = (projectId: string, album: Album | null) => mark(projectId, 'album', album);
export const renameProject = (projectId: string, name: string) => mark(projectId, 'name', name);

export async function deleteProject(projectId: string) {
    const db = await getDb();
    await db.delete('projects', projectId);
}

export async function clearAllProjects() {
  const db = await getDb();
  await db.clear('projects'); // wipes the entire 'projects' object store
}