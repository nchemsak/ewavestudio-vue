// src/lib/patterns/songKit.ts
// What makes a song (song.ts, arrange.ts, changes.ts, and a part's own pedals and ambient sounds), as one
// chunk of its own (item 90: the page's first load was at its limit). Fetched a moment after the page
// opens; a Song dice, a pattern die or Roll a song pressed before it arrives waits for it.
type Kit = typeof import('./songMaker');
let kit: Kit | null = null;
let loading: Promise<Kit> | null = null;
export function loadSongKit(): Promise<Kit> {
	// (one that couldn't be fetched is asked for again the next time, as the styles' recipes are)
	loading ??= import('./songMaker').then((m) => (kit = m), (err) => { loading = null; throw err; });
	return loading;
}
export const songKit = (): Kit | null => kit;
