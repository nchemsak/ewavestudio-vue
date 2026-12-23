// src/lib/storage/projects.ts
import { getDb } from './db';
import { CURRENT_VERSION, validateAndMigrate } from '../schema/projectSchema';

/** An id for a new project */
export const newProjectId = (): string =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export async function saveProject(snapshot: {
    projectId: string;
    // allow either shape:
    name?: string;
    meta?: { name?: string; createdAt?: number | string; updatedAt?: number | string; appVersion?: string; starred?: boolean };
    data: unknown;
    appVersion?: string;
}) {
    const db = await getDb();
    const now = Date.now();

    // prefer top-level name; fall back to meta.name
    const name = snapshot.name ?? snapshot.meta?.name ?? 'Untitled';

    const existing = await db.get('projects', snapshot.projectId);
    const createdAt = existing?.meta.createdAt
        ?? (typeof snapshot.meta?.createdAt === 'number' ? snapshot.meta!.createdAt : now);
    // A save keeps its star (item 78); a backup's file brings one back
    const starred = snapshot.meta?.starred === true || existing?.meta.starred === true;

    await db.put('projects', {
        version: CURRENT_VERSION,
        projectId: snapshot.projectId,
        meta: {
            name,
            createdAt,
            updatedAt: now,
            appVersion: snapshot.appVersion ?? snapshot.meta?.appVersion,
            ...(starred ? { starred: true as const } : {}),
        },
        data: snapshot.data,
    });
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

// The ☆ on a save in the Open lists (item 78, the maintainer's note 6: quick songs pile up). Kept
// on its record beside its name and dates, never in the project's settings, so a share link or
// Export file doesn't carry it (Back up does: backup.ts). Its date stays: a star isn't a change.
export async function setStarred(projectId: string, starred: boolean) {
    const db = await getDb();
    const row = await db.get('projects', projectId);
    if (!row) return false;
    const { starred: _was, ...meta } = row.meta;
    await db.put('projects', { ...row, meta: starred ? { ...meta, starred: true } : meta });
    return true;
}

export async function deleteProject(projectId: string) {
    const db = await getDb();
    await db.delete('projects', projectId);
}

export async function clearAllProjects() {
  const db = await getDb();
  await db.clear('projects'); // wipes the entire 'projects' object store
}