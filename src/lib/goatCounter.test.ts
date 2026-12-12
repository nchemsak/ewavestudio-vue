import { describe, it, expect } from 'vitest';
import { goatCounter, GOATCOUNTER_SCRIPT } from '../../build-plugins/goatCounter.js';

describe('GoatCounter tag (item 56)', () => {
	it('is added by builds only, so `npm run dev` counts nothing', () => {
		const plugin = goatCounter('ewave');
		expect(plugin.apply).toBe('build');
		const tags = (plugin.transformIndexHtml as any)() as any[];
		expect(tags).toHaveLength(1);
		expect(tags[0].attrs).toEqual({ id: 'goatcounter', 'data-goatcounter': 'https://ewave.goatcounter.com/count', async: true, src: GOATCOUNTER_SCRIPT });
		expect(tags[0].injectTo).toBe('head');
	});

	it('adds nothing without a site code', () => {
		expect((goatCounter('').transformIndexHtml as any)()).toEqual([]);
	});
});
