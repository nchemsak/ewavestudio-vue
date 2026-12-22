import { describe, it, expect } from 'vitest';
import { orderSaves, filterSaves, matchesSearch } from './saveList';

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
});
