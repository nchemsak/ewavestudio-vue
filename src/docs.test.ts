import { describe, expect, it } from 'vitest';

// CLAUDE.md is the short guide every session reads, and each feature's notes are in docs/ (the
// plan's item 47). Its table ("These notes, and docs/") names every docs file and the sections
// it holds, so a session can find a section a note refers to ("see "The tape pedal""). This
// keeps the table and the files in step: a section added, renamed or moved shows up here.

const guide = Object.values(
	import.meta.glob('../CLAUDE.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>,
)[0];
const docs = Object.fromEntries(
	Object.entries(
		import.meta.glob('../docs/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>,
	).map(([path, text]) => [path.replace('../', ''), text]),
);

/** The table's rows: a docs file and the sections it lists, in order */
function tableRows(): { file: string; sections: string[] }[] {
	const lines = guide.split('\n');
	const head = lines.findIndex((l) => l.startsWith('| File | Its sections |'));
	expect(head, 'the table of docs files in CLAUDE.md').toBeGreaterThan(-1);
	const rows: { file: string; sections: string[] }[] = [];
	for (const line of lines.slice(head + 2)) {
		if (!line.startsWith('|')) break;
		const cells = line.split('|').slice(1, -1).map((c) => c.trim());
		rows.push({ file: cells[0], sections: cells[1].split('; ') });
	}
	return rows;
}

/** A docs file's sections: its "## " headings, in order */
function sectionsOf(text: string): string[] {
	return text.split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3).trim());
}

describe('CLAUDE.md and docs/', () => {
	it('the table names every docs file, once, and only files that exist', () => {
		const named = tableRows().map((r) => r.file);
		expect(new Set(named).size).toBe(named.length);
		expect([...named].sort()).toEqual(Object.keys(docs).sort());
	});

	it("each file's sections are the ones the table lists, in order", () => {
		for (const { file, sections } of tableRows()) {
			expect(sectionsOf(docs[file]), file).toEqual(sections);
		}
	});

	it('each docs file has a title', () => {
		for (const [file, text] of Object.entries(docs)) {
			expect(text.startsWith('# '), file).toBe(true);
		}
	});

	it('the guide stays short: every session reads all of it', () => {
		// About 470 lines when the notes moved (PR 164; 4,192 before). Past 600, move a part of
		// it into docs/ rather than raise this.
		expect(guide.split('\n').length).toBeLessThan(600);
	});
});
