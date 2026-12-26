import { describe, expect, it } from 'vitest';
import { NOTICES, nextNotice, type NoticeId } from './useNotices';

describe('the messages, one at a time (item 88)', () => {
	const next = (ids: NoticeId[], busy = false) => nextNotice(new Set(ids), busy);

	it('the first in the list first, whatever order they came in', () => {
		expect(next([])).toBeNull();
		expect(next(['backup', 'update', 'left'])).toBe('left');
		for (const [i, a] of NOTICES.entries()) for (const b of NOTICES.slice(i + 1)) expect(next([b, a])).toBe(a);
	});

	it('over a menu or the tour, only an answer to what was just done', () => {
		expect(NOTICES.filter((id) => next([id], true) === id)).toEqual(['copied', 'undo', 'nothing', 'told', 'learn']);
		expect(next(['update', 'left', 'shared', 'backup'], true)).toBeNull();
		expect(next(['update', 'undo'], true)).toBe('undo');
	});
});
