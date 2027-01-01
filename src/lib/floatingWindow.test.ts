import { describe, expect, it } from 'vitest';
import { EDGE, dragBox, fitBox, readBox } from './floatingWindow';

const room = { w: 1440, h: 900 }, min = { w: 360, h: 264 }, box = { x: 900, y: 300, w: 430, h: 306 };

describe('a small window over the page', () => {
	it('stays where it was put, and is never out of sight in a smaller window', () => {
		expect(fitBox(box, room, min)).toEqual(box);
		expect(fitBox(box, { w: 1024, h: 560 }, min)).toEqual({ ...box, x: 1024 - 430 - EDGE, y: 560 - 306 - EDGE });
		expect(fitBox({ ...box, x: -500, y: -500 }, room, min)).toEqual({ ...box, x: EDGE, y: EDGE });
		// A phone narrower than its least width: as wide as there is
		expect(fitBox(box, { w: 320, h: 250 }, min)).toEqual({ x: EDGE, y: EDGE, w: 304, h: 234 });
	});
	it('is dragged as far as the edges, and pulled no smaller than it can be read', () => {
		expect(dragBox(box, -50, 20, false, room, min)).toEqual({ ...box, x: 850, y: 320 });
		expect(dragBox(box, 5000, 5000, false, room, min)).toEqual({ ...box, x: 1440 - 430 - EDGE, y: 900 - 306 - EDGE });
		expect(dragBox(box, -5000, -5000, true, room, min)).toEqual({ ...box, ...min });
		// Its corner at the window's edge: it stops there, and its other corner stays
		expect(dragBox(box, 5000, 5000, true, room, min)).toEqual({ ...box, w: 1440 - EDGE - 900, h: 900 - EDGE - 300 });
	});
	it('reads back what was remembered, and nothing else', () => {
		expect(readBox(JSON.stringify(box))).toEqual(box);
		for (const bad of [null, '', 'x', 'null', '[]', '{"x":1}', '{"x":1,"y":2,"w":null,"h":3}']) expect(readBox(bad)).toBeNull();
	});
});
