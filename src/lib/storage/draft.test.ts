import { describe, expect, it } from 'vitest';
import { draftsFor, type Draft } from './draft';
import { CURRENT_VERSION } from '../schema/projectSchema';

const draft = (tab: string, at: number, o: Partial<Draft> = {}): Draft =>
    ({ tab, at, version: CURRENT_VERSION, projectId: `song-${tab}`, name: tab, fromLink: false, data: {}, ...o });
const open = (...tabs: string[]) => new Set(tabs.map((t) => `ewave-studio2-draft:${t}`));
const tabs = (list: Draft[]) => list.map((d) => d.tab);

// (keeping, opening and dropping a copy need a browser: e2e/app.spec.ts)
describe('which safety copy a start opens (item 84)', () => {
    const all = [draft('old', 10), draft('mine', 20), draft('new', 30)];

    it("its own tab's first (a reload), then the newest of the others", () => {
        expect(tabs(draftsFor('mine', all, open()))).toEqual(['mine', 'new', 'old']);
        expect(tabs(draftsFor('another', all, open()))).toEqual(['new', 'mine', 'old']);
        expect(draftsFor('mine', [], open())).toEqual([]);
    });

    it("never one of a tab that's still open, but for its own", () => {
        expect(tabs(draftsFor('another', all, open('new', 'mine')))).toEqual(['old']);
        // (its own id is held by the tab it was duplicated from)
        expect(tabs(draftsFor('mine', all, open('mine', 'new')))).toEqual(['mine', 'old']);
    });

    it("leaves a later version's copy where it is", () => {
        expect(tabs(draftsFor('mine', [draft('mine', 20, { version: CURRENT_VERSION + 1 }), draft('old', 10)], open()))).toEqual(['old']);
    });
});
