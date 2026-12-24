// src/lib/storage/albums.ts
// Three albums for the saves (item 84, the maintainer's note 1 after PR 206: "assign songs to 3
// different project albums that can be named. This will also help with save file management"). A save
// is in one of them or in none: a number on its record beside its ☆ (setAlbum() in projects.ts), so
// it's the save that is in an album, not the song: a share link or Save to a file says nothing of it.
// The names are this browser's, in one small setting. Back up writes both into each save's file, and
// Open a file finds the album by its name (albumFor()), as this browser may have others.
// An order, playing one through and exporting one as a set wait for v3 (docs/plan.md).
// The keys, covers and names on the screen: components/albums/, a chunk of its own.

import type { Album } from './db';
import { storageKey } from './namespace';

export type { Album };
export const ALBUMS: readonly Album[] = [1, 2, 3];
export const isAlbum = (v: unknown): v is Album => v === 1 || v === 2 || v === 3;

const KEY = storageKey('albums');
/** As long as fits over a list */
export const ALBUM_NAME_MAX = 40;
const unnamed = (n: Album) => `Album ${n}`;
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The three names; "Album 1" for one that hasn't been given any */
export function albumNames(): string[] {
    let given: unknown;
    try { given = JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { /* private mode, or damaged */ }
    return ALBUMS.map((n) => {
        const name = Array.isArray(given) ? given[n - 1] : '';
        return (typeof name === 'string' && name.trim().slice(0, ALBUM_NAME_MAX)) || unnamed(n);
    });
}

/** Keeps them (one left empty is "Album 1" again), and gives them back as they are now */
export function setAlbumNames(names: string[]): string[] {
    const given = ALBUMS.map((n) => (sameName(names[n - 1] ?? '', unnamed(n)) ? '' : (names[n - 1] ?? '').trim()));
    try { localStorage.setItem(KEY, JSON.stringify(given)); } catch { /* private mode: not kept */ }
    return albumNames();
}

/** Where a save from a backup goes: the album here with its album's name, else one nobody has used
    (its own number's first), which takes the name; null with none free. `names` are this browser's
    and `used` the albums with a save in them: both are brought up to date */
export function albumFor(was: { album?: unknown; albumName?: unknown }, names: string[], used: Set<Album>): Album | null {
    if (!isAlbum(was.album)) return null;
    const name = (typeof was.albumName === 'string' && was.albumName.trim().slice(0, ALBUM_NAME_MAX)) || unnamed(was.album);
    const free = (n: Album) => !used.has(n) && sameName(names[n - 1], unnamed(n));
    let n = ALBUMS.find((a) => sameName(names[a - 1], name)) ?? null;
    if (!n) {
        n = [was.album, ...ALBUMS].find(free) ?? null;
        if (n) names[n - 1] = name;
    }
    if (n) used.add(n);
    return n;
}
