// src/lib/storage/db.ts
import { openDB, DBSchema } from 'idb';
import { STORAGE_NS } from './namespace';
import { NewerVersionError } from '../schema/projectSchema';

/** The three albums a save can be in (item 84: albums.ts) */
export type Album = 1 | 2 | 3;

export interface ProjectSnapshot {
    version: number;
    projectId: string;
    // Beside its name and dates, what's said of the save, not of the song: starred, the ☆ in the
    // Open lists (item 78), and its album (item 84), each only when set. A field this version
    // doesn't know stays as it is (saveProject).
    meta: { name: string; createdAt: number; updatedAt: number; appVersion?: string; starred?: true; album?: Album };
    data: unknown;
}

interface EWaveDb extends DBSchema {
    projects: {
        key: string; // projectId
        value: ProjectSnapshot;
        indexes: { 'by-updatedAt': number; 'by-name': string };
    };
}

// Its own database per folder; see namespace.ts
const DB_NAME = `${STORAGE_NS}-db`;
const DB_VER = 1;

// A browser can leave a page without an answer from its storage, for good: Safari's engine does, on
// every page of the site until it's closed, once a very first visit was left as its database was being
// made. So nothing waits longer than this, and Save and the start can say so (item 84; until then the
// key said "Saving…" for ever). Once it has been silent, it's asked for less long.
const ANSWER_MS = 5000, SILENT_MS = 1000;
let silent = false;
export class NoAnswerError extends Error {
    constructor() { super('The browser’s storage gave no answer'); this.name = 'NoAnswerError'; }
}
/** `p`, or a NoAnswerError once `ms` have passed */
export const answered = <T>(p: Promise<T>, ms: number): Promise<T> =>
    Promise.race([p, new Promise<never>((_, no) => { setTimeout(() => no(new NoAnswerError()), ms); })]);

export async function getDb() {
    const db = openIt();
    db.then(() => { silent = false; }, () => { });
    try {
        return await answered(db, silent ? SILENT_MS : ANSWER_MS);
    } catch (err) {
        silent = err instanceof NoAnswerError;
        throw err;
    }
}

async function openIt() {
    try {
        return await openDB<EWaveDb>(DB_NAME, DB_VER, {
            upgrade(db) {
                const store = db.createObjectStore('projects', { keyPath: 'projectId' });
                store.createIndex('by-updatedAt', 'meta.updatedAt');
                store.createIndex('by-name', 'meta.name');
            },
            // A later version of the app, open beside this one, wants to change the database: this
            // copy lets go of it, or that one would wait until this page is closed (item 84)
            blocking(_from, _to, event) { (event.target as IDBDatabase).close(); },
        });
    } catch (err) {
        // ...and once it has, this copy can't open it any more
        throw (err as any)?.name === 'VersionError' ? new NewerVersionError() : err;
    }
}
