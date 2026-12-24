// src/lib/storage/draft.ts
// The safety copy (item 84): work that isn't saved is kept a moment after each change, in a small
// database of its own, so a tab closed by accident, or dropped by the browser (a phone or tablet does
// it to make room), doesn't take the song with it. The next start opens it as it was, still not saved
// (useProjectSync), and its copy goes once it's saved or given up (useSafetyCopy).
//
// - **One copy for each tab**, under an id the tab keeps (sessionStorage: a reload has it, and so has a
//   tab the browser dropped), so two tabs never write over each other's. A start opens its own tab's,
//   else the newest whose tab is closed: a tab that's open holds a Web Lock on its id.
// - **Apart from the saves**: no list or backup shows it, and it never touches a save.
// - **It says nothing when it can't be kept.** The work is still in the tab, and Save has the words for
//   a browser that's full.

import { openDB, type IDBPDatabase } from 'idb';
import { answered, NoAnswerError } from './db';
import { STORAGE_NS, storageKey } from './namespace';
import { newProjectId, getProjectRecord } from './projects';
import { isSaved } from './saveList';
import { CURRENT_VERSION, validateAndMigrate } from '../schema/projectSchema';

export type Work = { projectId: string; name: string; fromLink: boolean; data: any };
export type Draft = Work & {
    tab: string;
    version: number; // the project's
    at: number;      // when it was kept
    tries?: number;  // how many starts have opened it since (below)
};

const NAME = `${STORAGE_NS}-draft`;
const lockOf = (tab: string) => `${NAME}:${tab}`;

// TAB START
let tab = '';
function thisTab(fresh = false): string {
    if (tab && !fresh) return tab;
    const KEY = storageKey('tab');
    let id: string | null = null;
    try { id = fresh ? null : sessionStorage.getItem(KEY); } catch { /* private mode: this page only */ }
    tab = id || newProjectId();
    try { sessionStorage.setItem(KEY, tab); } catch { /* as above */ }
    // Held as long as the page is open (never let go: the promise doesn't end)
    navigator.locks?.request(lockOf(tab), { mode: 'shared' }, () => new Promise(() => { })).catch(() => { });
    return tab;
}
/** The page opened something else (a share link): a copy this tab had stays for a later start */
export const leaveDraft = () => { thisTab(true); };

// The locks held now, by every open tab (none in a browser without them: Safari before 15.4)
async function openTabs(): Promise<Set<string>> {
    const held = (await navigator.locks?.query().catch(() => null))?.held ?? [];
    return new Set(held.map((l) => l.name ?? ''));
}
// TAB END

// (a storage that doesn't answer, db.ts, holds nothing up for longer)
const ANSWER_MS = 3000;
// One connection, kept, so the copy made as the page is hidden is on its way at once
let db: Promise<IDBPDatabase> | null = null;
const open = () => (db ??= openDB(NAME, 1, {
    upgrade(d) { d.createObjectStore('drafts', { keyPath: 'tab' }); },
    blocking(_from, _to, event) { (event.target as IDBDatabase).close(); db = null; },
    terminated() { db = null; },
}));

type Store = { put(d: Draft): Promise<unknown>; delete(tab: string): Promise<unknown> };
async function write(work: (store: Store) => unknown) {
    const go = async () => {
        const tx = (await answered(open(), ANSWER_MS)).transaction('drafts', 'readwrite');
        const asked = work(tx.store as unknown as Store);
        tx.commit?.(); // now: left to itself it waits for the page, and a page that's being left never answers
        await Promise.all([asked, tx.done]);
    };
    // (a page back from a long sleep can find its connection gone: once more, with a new one)
    try { await go(); } catch (err) {
        if (err instanceof NoAnswerError) throw err;
        db = null;
        await go();
    }
}

/** Keeps the open project's work as this tab's copy */
export const keepDraft = (work: Work): Promise<void> =>
    write((s) => s.put({ ...work, tab: thisTab(), version: CURRENT_VERSION, at: Date.now() }));
/** The work is saved, or given up */
export const dropDraft = (): Promise<void> => write((s) => s.delete(thisTab()));

/** The copies a start may open, in order: its own tab's, then those of tabs that are closed, the
    newest first. A later version's stay where they are, for it. */
export function draftsFor(mine: string, all: Draft[], openNow: Set<string>): Draft[] {
    return all.filter((d) => d.tab === mine || !openNow.has(lockOf(d.tab)))
        .filter((d) => !(d.version > CURRENT_VERSION))
        .sort((a, b) => Number(b.tab === mine) - Number(a.tab === mine) || b.at - a.at);
}

// A copy that stops the app as it opens would stop every start after it, so each start notes that it
// tried; the next copy (a moment after the page is up) clears that. After MAX_TRIES in a row it asks.
const MAX_TRIES = 3;
const ASK = 'The app has closed a few times while opening the song you hadn’t saved. Try it again? Cancel gives it up.';

/** The work an earlier page left unsaved, the name of the save it belongs to (null: none) and
    whether its project has a record at all; or null. From now on it's this tab's copy. */
export async function takeDraft(): Promise<{ draft: Draft; savedName: string | null; stored: boolean } | null> {
    let all: Draft[], openNow: Set<string>;
    try {
        [all, openNow] = await answered(Promise.all([open().then((d) => d.getAll('drafts') as Promise<Draft[]>), openTabs()]), ANSWER_MS);
    } catch (err) {
        console.warn('Safety copy not read:', err);
        leaveDraft();
        return null;
    }
    // A duplicate of an open tab starts with that tab's id: it opens the same work, then keeps a copy
    // of its own. And a later version's copy isn't this one's to write over.
    const mine = thisTab();
    const twin = openNow.has(lockOf(mine));
    if (twin || all.some((d) => d.tab === mine && d.version > CURRENT_VERSION)) leaveDraft();
    for (const d of draftsFor(mine, all, openNow)) {
        const theirs = twin && d.tab === mine;
        const record = await getProjectRecord(d.projectId).catch(() => null);
        const save = record && isSaved(record) ? record : null;
        // Saved since, or damaged: not worth keeping
        const done = !!save && save.meta.updatedAt >= d.at;
        if (done || !opens(d) || ((d.tries ?? 0) >= MAX_TRIES && !confirm(ASK))) {
            if (!theirs) await write((s) => s.delete(d.tab)).catch(() => { });
            continue;
        }
        const here = thisTab();
        await write((s) => Promise.all([
            !theirs && d.tab !== here && s.delete(d.tab),
            s.put({ ...d, tab: here, tries: (d.tries ?? 0) + 1 }),
        ])).catch(() => { });
        return { draft: d, savedName: save ? save.meta.name : null, stored: !!record };
    }
    return null;
}

function opens(d: Draft): boolean {
    try { validateAndMigrate(d); return !!d.projectId && !!d.data; } catch { return false; }
}
