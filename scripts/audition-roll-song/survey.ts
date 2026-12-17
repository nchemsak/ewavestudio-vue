// Item 69's audition: which rows each flavour's recipe asks for (the share of its grids with each):
// npx tsx survey.ts DIR (writes DIR/survey.json, for make_page.py)
import { RECIPES } from '../../src/lib/styles/recipes';
import { DRIFT_SOUNDS } from '../../src/lib/machines/driftPresets';
const share = (grids: readonly string[], re: RegExp) => grids.length ? Math.round(100 * grids.filter((g) => re.test(g)).length / grids.length) : 0;
const out: any = {};
for (const [id, { recipe: rc }] of Object.entries(RECIPES)) {
	const sp = rc.synthPattern, b = rc.bass, d = rc.drums, dr = rc.drift;
	const drums = d ? d.grooves.map((g) => [g.k, g.s, g.p, g.h].join('|')) : [];
	const sounds = dr.sounds.map((s) => DRIFT_SOUNDS.find((x) => x.id === s)?.sound).filter(Boolean) as any[];
	const v = (k: string) => [...new Set(sounds.map((s) => ({ ...s, ...dr.more })[k]))];
	out[id] = {
		synth: { accent: share(sp.rhythms, /X/), repeats: share(sp.rhythms, /[rR]/), slide: sp.slide ?? 0, noise: sp.noise ?? '-' },
		bass: b ? { accent: share(b.rhythms, /[XOFLTB]/), slide: share(b.rhythms, /[szSZ]/), tie: share(b.rhythms, /-/) } : null,
		drums: d ? { ghost: share(drums, /g/), repeats: share(drums, /[234]/), every: share(drums, /[ce]/), chance: 0 } : null,
		drift: { chance: dr.chance, sounds: dr.sounds, pulse: v('pulseMode'), motion: [...new Set(sounds.map((s) => ({ ...s, ...dr.more })).map((s) => `${s.motionShape} ${s.motionDepth}`))] },
	};
}
require("fs").writeFileSync(require('path').join(process.argv[2] ?? '.', 'survey.json'), JSON.stringify(out, null, 1));
