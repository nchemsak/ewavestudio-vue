import { describe, expect, it } from 'vitest';
import { backupEntries, backupFileName } from './backup';
import { buildExportFile } from './exportImport';
import { validateAndMigrate } from '../schema/projectSchema';
import { buildSnapshot } from '../project/snapshot';
import { makeState } from '../project/testState';

const dec = new TextDecoder();

describe('Back up all projects (item 74)', () => {
	it('makes one Export file per project, each readable by Import', () => {
		const data = buildSnapshot(makeState());
		const files = backupEntries([
			{ projectId: 'a', meta: { name: 'Night drive' }, data },
			{ projectId: 'b', meta: { name: 'Beat: 2/4?' }, data },
		]);
		expect(files.map((f) => f.name)).toEqual(['Night drive.json', 'Beat- 2-4-.json']);
		const file = JSON.parse(dec.decode(files[0].data));
		expect(file.meta.name).toBe('Night drive');
		expect(file.projectId).toBe('a');
		// What File → Import file does with it
		expect(validateAndMigrate(file).data).toEqual(data);
	});

	it("keeps a save's star (item 78), which Export file leaves out", () => {
		const files = backupEntries([
			{ projectId: 'a', meta: { name: 'Starred', starred: true }, data: {} },
			{ projectId: 'b', meta: { name: 'Plain' }, data: {} },
		]);
		expect(JSON.parse(dec.decode(files[0].data)).meta.starred).toBe(true);
		expect('starred' in JSON.parse(dec.decode(files[1].data)).meta).toBe(false);
		expect('starred' in buildExportFile({ name: 'Starred', data: {} }).meta!).toBe(false);
		// Import file reads it (validateAndMigrate keeps the file's meta)
		expect(validateAndMigrate(JSON.parse(dec.decode(files[0].data))).meta.starred).toBe(true);
	});

	it('never gives two files the same name', () => {
		const files = backupEntries([
			{ projectId: 'a', meta: { name: 'Song' }, data: {} },
			{ projectId: 'b', meta: { name: 'song' }, data: {} },
			{ projectId: 'c', meta: { name: 'Song' }, data: {} },
		]);
		expect(files.map((f) => f.name)).toEqual(['Song.json', 'song (2).json', 'Song (3).json']);
	});

	it('names the zip after the day', () => {
		expect(backupFileName(new Date(2026, 11, 7, 23, 59))).toBe('Ephemeral Wave projects 2026-12-07.zip');
	});
});
