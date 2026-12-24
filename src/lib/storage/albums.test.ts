import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALBUM_NAME_MAX, albumFor, albumNames, isAlbum, setAlbumNames, type Album } from './albums';

const storage = () => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } });
    return kept;
};
afterEach(() => vi.unstubAllGlobals());

describe('the three albums (item 84)', () => {
    it('are called Album 1 to 3 until they are named, and again with the name emptied', () => {
        const kept = storage();
        expect(albumNames()).toEqual(['Album 1', 'Album 2', 'Album 3']);
        expect(setAlbumNames([' Night drives ', 'Album 2', 'album 3'])).toEqual(['Night drives', 'Album 2', 'Album 3']);
        expect(JSON.parse([...kept.values()][0])).toEqual(['Night drives', '', '']); // (only what was given)
        expect(setAlbumNames(['  ', 'By the sea', ''])).toEqual(['Album 1', 'By the sea', 'Album 3']);
        expect(setAlbumNames(['x'.repeat(200), '', ''])[0]).toHaveLength(ALBUM_NAME_MAX);
    });

    it('come up with no storage, or a damaged setting', () => {
        const names = ['Album 1', 'Album 2', 'Album 3'];
        expect(albumNames()).toEqual(names); // (Node has no localStorage)
        expect(setAlbumNames(['Night drives', '', ''])).toEqual(names); // nowhere to keep it
        const kept = storage();
        for (const bad of ['{', '{"0":"x"}', '[1,null,{}]', '"Night"']) {
            kept.set('ewave-studio2:albums', bad);
            expect(albumNames()).toEqual(names);
        }
        expect([1, 2, 3].every(isAlbum)).toBe(true);
        expect([0, 4, '1', null, undefined].some(isAlbum)).toBe(false);
    });

    it("a backup's album finds its name here, whatever its number, else a free one", () => {
        const names = ['Night drives', 'Album 2', 'Album 3'], used = new Set<Album>([1]);
        const to = (album: unknown, albumName?: unknown) => albumFor({ album, albumName }, names, used);
        expect(to(3, 'night drives')).toBe(1);
        // its own number, free: it takes the name...
        expect(to(2, 'By the sea')).toBe(2);
        expect(names).toEqual(['Night drives', 'By the sea', 'Album 3']);
        // ...and the next save of that album finds it
        expect(to(2, 'By the sea')).toBe(2);
        expect(to(1, 'Demos')).toBe(3);
        expect(names[2]).toBe('Demos');
        // none left
        expect(to(1, 'One more')).toBeNull();
        // in no album, or not one of the three
        expect([to(undefined), to(7, 'Demos')]).toEqual([null, null]);
    });

    it('an album without a name of its own goes by its number', () => {
        const names = ['Album 1', 'By the sea', 'Album 3'], used = new Set<Album>([1]); // (songs in Album 1 here too)
        expect(albumFor({ album: 1 }, names, used)).toBe(1);
        expect(albumFor({ album: 2, albumName: 'Album 2' }, names, used)).toBe(3);
        expect(names).toEqual(['Album 1', 'By the sea', 'Album 2']);
    });
});
