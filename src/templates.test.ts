import { describe, expect, it } from 'vitest';
import { compileStyle, parse } from 'vue/compiler-sfc';

// Every attribute a template writes must have a name WebKit takes. Vue sets each one with
// setAttribute(), and WebKit (Safari, and every browser on an iPhone or iPad, Chrome included)
// throws on a name that isn't an XML name; Chromium lets some through. A stray quote in
// DrumSequencer.vue (`v-model:mode="pitchMode"" />`, from PR 135 to PR 186) made an attribute
// named `"`: the first render threw, and on iPhones and iPads the page stayed its background
// colour. The browser tests run in Chromium, which didn't notice (docs/checks.md, "WebKit in a
// cloud session").

const sources = import.meta.glob('./**/*.vue', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

// The template's nodes, as @vue/compiler-core numbers them (its NodeTypes)
const ELEMENT = 1, SIMPLE_EXPRESSION = 4, ATTRIBUTE = 6, IF = 9;
type Node = { type: number; props?: any[]; children?: Node[]; branches?: { children: Node[] }[] };

// An XML name, as WebKit checks it (letters of any script, then letters, digits, - _ . :)
const XML_NAME = /^[\p{L}_:][\p{L}\p{N}_:.\-\u00B7]*$/u;

/** Each element's attribute names: static ones, and a v-bind's with a fixed name (`:title`) */
function attributeNames(children: Node[], out: { name: string; line: number }[] = []) {
	for (const node of children) {
		if (node.type === ELEMENT) {
			for (const p of node.props ?? []) {
				if (p.type === ATTRIBUTE) out.push({ name: p.name, line: p.loc.start.line });
				else if (p.name === 'bind' && p.arg?.type === SIMPLE_EXPRESSION && p.arg.isStatic) {
					out.push({ name: p.arg.content, line: p.loc.start.line });
				}
			}
		}
		if (Array.isArray(node.children)) attributeNames(node.children, out);
		if (node.type === IF) for (const b of node.branches ?? []) attributeNames(b.children, out);
	}
	return out;
}

describe('templates', () => {
	it('finds the components', () => {
		expect(Object.keys(sources).length).toBeGreaterThan(50);
		expect(Object.keys(sources)).toContain('./components/DrumSequencer.vue');
	});

	it('parse without errors', () => {
		const failing = Object.entries(sources).flatMap(([file, text]) =>
			parse(text, { filename: file }).errors.map((e) => `${file}: ${String((e as Error).message ?? e)}`));
		expect(failing).toEqual([]);
	});

	it("write only attribute names WebKit takes (a stray quote blanks the page on an iPhone)", () => {
		const bad: string[] = [];
		for (const [file, text] of Object.entries(sources)) {
			const ast = parse(text, { filename: file }).descriptor.template?.ast;
			if (!ast) continue;
			for (const { name, line } of attributeNames(ast.children as unknown as Node[])) {
				if (!XML_NAME.test(name)) bad.push(`${file}:${line} ${JSON.stringify(name)}`);
			}
		}
		expect(bad).toEqual([]);
	});
});

// A scoped style that writes `:global(.theme-analog) .sd` gets `.theme-analog` alone from Vue:
// whatever follows `:global()` is dropped, so the rule lands on <html>, which carries the theme's
// class. Item 50's display and preset steppers did that (PR 167 to item 77): Analog's page was
// painted the display's flat brown below the app, and the display and steppers kept Synthwave's
// navy. Write `.theme-analog .sd` (docs/conventions.md, "Themes and colours").
describe('scoped styles', () => {
	it("Vue drops what follows :global() (so it's never written)", () => {
		const css = compileStyle({ source: ':global(.theme-analog) .sd { color: red }', id: 'data-v-x', scoped: true, filename: 'x.vue' }).code;
		expect(css.replace(/\s+/g, ' ').trim()).toBe('.theme-analog { color: red }');
	});

	it('never follow :global() with more of a selector', () => {
		const bad: string[] = [];
		for (const [file, text] of Object.entries(sources)) {
			for (const style of parse(text, { filename: file }).descriptor.styles) {
				if (!style.scoped) continue;
				const css = style.content.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
				for (const m of css.matchAll(/:global\([^)]*\)\s*[^\s,{]/g)) {
					const line = style.loc.start.line + css.slice(0, m.index).split('\n').length - 1;
					bad.push(`${file}:${line} ${m[0]}`);
				}
			}
		}
		expect(bad).toEqual([]);
	});
});
