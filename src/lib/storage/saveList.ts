// src/lib/storage/saveList.ts
// The Open lists (File → Open, the Simple view's and the phone's ☰ menus) since item 78, the
// maintainer's note 6 (quick songs pile up): starred saves first, then the newest first; the
// Starred filter; and a search box once the list is long. The star is kept on the save's record
// (setStarred() in projects.ts). ProjectControls orders the list as it opens and leaves each row
// where it is until it opens again, so a row starred doesn't jump from under the pointer.

/** The search box shows from this many saves */
export const SEARCH_FROM = 10;
/** With this many saves and no backup made, one reminder (item 81) */
export const REMIND_FROM = 10;

type Save = { projectId: string; meta?: { name?: string; updatedAt?: unknown; starred?: boolean } };

/** A save with a name: the others (a new project nobody has saved yet) aren't listed or backed up */
export function isNamed(p: { meta?: { name?: string } } | null | undefined): boolean {
    const n = (p?.meta?.name ?? '').trim();
    return n.length > 0 && n.toLowerCase() !== 'untitled';
}

const time = (v: unknown) => (typeof v === 'number' ? v : Date.parse(String(v)) || 0);

/** Starred first, then the newest first */
export function orderSaves<T extends Save>(saves: T[]): T[] {
    return [...saves].sort((a, b) =>
        Number(!!b.meta?.starred) - Number(!!a.meta?.starred) || time(b.meta?.updatedAt) - time(a.meta?.updatedAt));
}

// Case and accents aside: "Café" is found by "cafe"
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Whether a name holds every word typed, in any order ("drive 2" finds "Night drive 2") */
export function matchesSearch(name: string, query: string): boolean {
    const words = fold(query).split(/\s+/).filter(Boolean);
    const n = fold(name);
    return words.every((w) => n.includes(w));
}

/** The saves the list shows: the starred ones only with the Starred filter, and what's searched for */
export function filterSaves<T extends Save>(saves: T[], query = '', starredOnly = false): T[] {
    return saves.filter((p) => (!starredOnly || !!p.meta?.starred) && matchesSearch(p.meta?.name ?? '', query));
}
