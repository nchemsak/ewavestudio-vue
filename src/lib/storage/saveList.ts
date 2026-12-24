// src/lib/storage/saveList.ts
// The Open lists (File → Open, the Simple view's and the phone's ☰ menus) since item 78, the
// maintainer's note 6 (quick songs pile up): starred saves first, then the newest first; the
// Starred filter; and a search box once the list is long. The star is kept on the save's record
// (setStarred() in projects.ts). ProjectControls orders the list as it opens and leaves each row
// where it is until it opens again, so a row starred doesn't jump from under the pointer. And since
// item 84 the albums' filter (albums.ts), and which records are saves at all.

/** The search box shows from this many saves */
export const SEARCH_FROM = 10;
/** With this many saves and no backup made, one reminder (item 81) */
export const REMIND_FROM = 10;

type Save = { projectId: string; meta?: { name?: string; updatedAt?: unknown; starred?: boolean; album?: number } };

const time = (v: unknown) => (typeof v === 'number' ? v : Date.parse(String(v)) || 0);

/** A name someone gave it: "Untitled" is what a first visit's project is called */
export function isName(name: string | null | undefined): boolean {
    const n = (name ?? '').trim();
    return n.length > 0 && n.toLowerCase() !== 'untitled';
}

/** A save someone made, which the lists show and Back up copies. The others are new projects nobody
    has saved, whose records the app writes as it makes them. Until item 84 a save had to have a name,
    and a first visit's Save didn't ask for one: it said "Saved", and no list ever showed the song. It's
    called "Untitled", and its date is later than the day it was made, so now it's back. (With no name
    at all it was never saved, as Save asked for one, whatever its dates: until item 74 the app wrote
    each File → New twice.) */
export function isSaved(p: { meta?: { name?: string; createdAt?: unknown; updatedAt?: unknown } } | null | undefined): boolean {
    const { name, createdAt, updatedAt } = p?.meta ?? {};
    return isName(name) || (!!name?.trim() && time(updatedAt) > time(createdAt));
}

/** The name a first Save offers, so that OK is enough: "My song 1", or the first number that's free */
export function freshName(saves: { meta?: { name?: string } }[]): string {
    const taken = new Set(saves.map((p) => (p.meta?.name ?? '').trim().toLowerCase()));
    let n = 1;
    while (taken.has(`my song ${n}`)) n++;
    return `My song ${n}`;
}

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

/** The saves the list shows: an album's only (0: all of them) and those moved out of it since
    (`moved`), the starred ones only with the Starred filter, and what's searched for */
export function filterSaves<T extends Save>(saves: T[], query = '', starredOnly = false, album = 0, moved?: Set<string>): T[] {
    return saves.filter((p) => (!album || p.meta?.album === album || !!moved?.has(p.projectId)) &&
        (!starredOnly || !!p.meta?.starred) && matchesSearch(p.meta?.name || 'Untitled', query));
}
