import { describe, it, expect } from 'vitest';
import { orderSaves, filterSaves, freshName, isName, isSaved, matchesSearch } from './saveList';

const save = (name: string, updatedAt: number, starred?: boolean) =>
    ({ projectId: name, meta: { name, updatedAt, ...(starred ? { starred } : {}) } });

describe('the Open lists: stars and search (item 78)', () => {
    const saves = [save('Old star', 1, true), save('Newest', 9), save('New star', 5, true), save('Middle', 4)];

    it('puts starred saves first, each part newest first', () => {
        expect(orderSaves(saves).map((p) => p.meta.name)).toEqual(['New star', 'Old star', 'Newest', 'Middle']);
        expect(saves[0].meta.name).toBe('Old star'); // a new list, the old one as it was
    });

    it('shows only the starred ones with the Starred filter', () => {
        expect(filterSaves(saves, '', true).map((p) => p.meta.name)).toEqual(['Old star', 'New star']);
        expect(filterSaves(saves, '', false)).toHaveLength(4);
    });

    it('finds names holding every word typed, case and accents aside', () => {
        expect(matchesSearch('Night drive 2', 'drive 2')).toBe(true);
        expect(matchesSearch('Night drive 2', '2 NIGHT')).toBe(true);
        expect(matchesSearch('Night drive 2', 'drive 3')).toBe(false);
        expect(matchesSearch('Café rouge', 'cafe')).toBe(true);
        expect(matchesSearch('Anything', '   ')).toBe(true);
        expect(filterSaves(saves, 'star').map((p) => p.meta.name)).toEqual(['Old star', 'New star']);
        expect(filterSaves(saves, 'new', true).map((p) => p.meta.name)).toEqual(['New star']);
    });

    it('shows one album, with the stars and the search inside it, and what was moved out of it since (item 84)', () => {
        const inAlbum = (name: string, album?: number, starred?: boolean) => ({ projectId: name, meta: { name, album, starred } });
        const some = [inAlbum('One', 1), inAlbum('Two', 2), inAlbum('One more', 1, true), inAlbum('None')];
        const names = (...how: any[]) => (filterSaves as any)(some, ...how).map((p: any) => p.meta.name);
        expect(names('', false, 0)).toHaveLength(4);
        expect(names('', false, 1)).toEqual(['One', 'One more']);
        expect(names('', true, 1)).toEqual(['One more']);
        expect(names('more', false, 1)).toEqual(['One more']);
        expect(names('', false, 1, new Set(['Two']))).toEqual(['One', 'Two', 'One more']);
        expect(names('', false, 3)).toEqual([]);
    });
});

describe('which records are saves (item 84)', () => {
    const record = (name: string, createdAt: number, updatedAt: number) => ({ meta: { name, createdAt, updatedAt } });

    it('a name, or a Save after it was made; not a new project nobody has saved', () => {
        expect(isSaved(record('Night bus', 5, 5))).toBe(true); // an import: a save at once
        expect(isSaved(record('Untitled', 5, 5))).toBe(false); // a first visit's, as it was made
        expect(isSaved(record('Untitled', 5, 9))).toBe(true); // ...and saved, which no list showed until item 84
        // File → New's: written twice until item 74, and a Save always asked it for a name
        expect(isSaved(record('', 5, 9))).toBe(false);
        expect(isSaved(record('  ', 5, 9))).toBe(false);
        expect(isSaved(null)).toBe(false);
        expect([isName('Night bus'), isName(' untitled '), isName(''), isName(undefined)]).toEqual([true, false, false, false]);
    });

    it('a first Save offers "My song 1", or the first number that is free', () => {
        expect(freshName([])).toBe('My song 1');
        expect(freshName([record('My song 1', 0, 0), record('my song 2 ', 0, 0), record('My song 4', 0, 0)])).toBe('My song 3');
    });
});
