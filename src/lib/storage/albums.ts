// src/lib/storage/albums.ts
// Three albums for the saves (item 84, the maintainer's note 1 after PR 206: "assign songs to 3
// different project albums that can be named. This will also help with save file management"). A save
// is in one of them or in none: a number on its record beside its ☆ (setAlbum() in projects.ts), so
// it's the save that is in an album, not the song: a share link or Download this song says nothing of it.
// The names are this browser's, in one small setting, and their pictures in another (item 100). Back up
// writes all three into each save's file, and Open a song file finds the album by its name (albumFor()), as
// this browser may have others.
// An order, playing one through and exporting one as a set wait for v3 (docs/plan.md).
// The keys, covers and names on the screen: components/albums/, a chunk of its own.

import type { Album } from './db';
import { storageKey } from './namespace';

export type { Album };
export const ALBUMS: readonly Album[] = [1, 2, 3];
export const isAlbum = (v: unknown): v is Album => v === 1 || v === 2 || v === 3;

const KEY = storageKey('albums');
/** The pictures an album can have (item 100, the maintainer's note 9 after PR 220): the first three are
    what they have to begin with. Saved: never rename one. Drawn in components/albums/ */
export const COVERS = ['sun', 'sea', 'hills', 'beach', 'moon', 'planet', 'city-day', 'city-night', 'night-drive', 'fire', 'cassette', 'swirl', 'jellyfish', 'blossom'] as const;
export type Cover = (typeof COVERS)[number];
const isCover = (v: unknown): v is Cover => COVERS.includes(v as Cover);
// (a setting of its own: a page of an older version still open writes the names back without them)
const COVER_KEY = storageKey('album-covers');
/** The most songs an album takes (item 115, the maintainer's note 6 after PR 232: "force a user to only save 10
    per album"). Nothing is ever taken out of one: an album that had more keeps them all, and takes a song again
    once it has fewer. Saving is never in the way, as a new save is in no album */
export const ALBUM_MAX = 10;
type Marked = { meta?: { album?: unknown } };
export const songsIn = (saves: Marked[], n: Album): number => saves.filter((p) => p.meta?.album === n).length;
export const isFull = (saves: Marked[], n: Album): boolean => songsIn(saves, n) >= ALBUM_MAX;
/** As long as fits over a list */
export const ALBUM_NAME_MAX = 40;
const unnamed = (n: Album) => `Album ${n}`;
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** What's kept of each of the three, whatever it is */
function kept(key: string): unknown[] {
    let given: unknown;
    try { given = JSON.parse(localStorage.getItem(key) ?? '[]'); } catch { /* private mode, or damaged */ }
    return ALBUMS.map((n) => (Array.isArray(given) ? given[n - 1] : undefined));
}

/** The three names; "Album 1" for one that hasn't been given any */
export function albumNames(): string[] {
    const given = kept(KEY);
    return ALBUMS.map((n) => {
        const name = given[n - 1];
        return (typeof name === 'string' && name.trim().slice(0, ALBUM_NAME_MAX)) || unnamed(n);
    });
}

/** Keeps them (one left empty is "Album 1" again), and gives them back as they are now */
export function setAlbumNames(names: string[]): string[] {
    const given = ALBUMS.map((n) => (sameName(names[n - 1] ?? '', unnamed(n)) ? '' : (names[n - 1] ?? '').trim()));
    try { localStorage.setItem(KEY, JSON.stringify(given)); } catch { /* private mode: not kept */ }
    return albumNames();
}

/** The three pictures: its own to begin with for one that hasn't been changed (or is one this version hasn't got) */
export function albumCovers(): Cover[] {
    return kept(COVER_KEY).map((v, i) => (isCover(v) ? v : COVERS[i]));
}

/** Keeps them, and gives them back as they are now */
export function setAlbumCovers(covers: Cover[]): Cover[] {
    try { localStorage.setItem(COVER_KEY, JSON.stringify(covers)); } catch { /* private mode: not kept */ }
    return albumCovers();
}

// The list an Open menu was left on, which it opens on the next time (item 115): an album, or 0, every save.
// This browser's, whichever view it was chosen in
const SHOWN_KEY = storageKey('album-shown');
export function albumShown(): 0 | Album {
    try { const n = Number(localStorage.getItem(SHOWN_KEY)); return isAlbum(n) ? n : 0; } catch { return 0; }
}
export function setAlbumShown(n: number): void {
    try { localStorage.setItem(SHOWN_KEY, String(n)); } catch { /* private mode: it opens on All */ }
}

/** Where a save from a backup goes: the album here with its album's name, else one nobody has used
    (its own number's first), which takes the name; null with none free. One with nothing in it here, its
    picture never changed, takes the picture too. `names` and `covers` are this browser's and `used` the
    albums with a save in them: all are brought up to date */
export function albumFor(was: { album?: unknown; albumName?: unknown; albumCover?: unknown }, names: string[], used: Set<Album>, covers: Cover[] = []): Album | null {
    if (!isAlbum(was.album)) return null;
    const name = (typeof was.albumName === 'string' && was.albumName.trim().slice(0, ALBUM_NAME_MAX)) || unnamed(was.album);
    const free = (n: Album) => !used.has(n) && sameName(names[n - 1], unnamed(n));
    let n = ALBUMS.find((a) => sameName(names[a - 1], name)) ?? null;
    if (!n) {
        n = [was.album, ...ALBUMS].find(free) ?? null;
        if (n) names[n - 1] = name;
    }
    if (n && !used.has(n) && isCover(was.albumCover) && covers[n - 1] === COVERS[n - 1]) covers[n - 1] = was.albumCover;
    if (n) used.add(n);
    return n;
}
