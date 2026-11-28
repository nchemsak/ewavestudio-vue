<template>
	<!-- MOCKUP for the plan's item 22 (?m22=a|b|c, &menu=1, &open=1): the phone's ☰ menu as one
		 flat list of big rows, Open as a page inside it. Static: the rows do nothing yet. Kept on
		 the branch for the mockups only; the item's PR builds the one picked. -->
	<div class="mm-scrim"></div>
	<div class="mm-menu" :class="[`v-${variant}`, { open: openPage }]" role="dialog" aria-label="Menu">
		<!-- Head: the name (rename), Save with its dot, ✕ -->
		<div class="mm-head">
			<template v-if="!openPage || variant === 'c'">
				<input class="mm-name" value="Night drive" aria-label="Project name" />
				<button type="button" class="mm-save">Save<i class="mm-dot"></i></button>
			</template>
			<template v-else>
				<button type="button" class="mm-back">← Open</button>
				<span class="mm-sub">5 projects</span>
			</template>
			<button type="button" class="mm-x" aria-label="Close menu">✕</button>
		</div>

		<!-- A and B: the rows in two columns; Open replaces them with its page -->
		<div v-if="variant !== 'c' && !openPage" class="mm-grid">
			<button class="mm-row"><b>＋</b>New</button>
			<button class="mm-row"><b>⤓</b>Export file</button>
			<button class="mm-row"><b>▤</b>Open<em>›</em></button>
			<button class="mm-row"><b>⤒</b>Import file</button>
			<button class="mm-row"><b>⎘</b>Save as…</button>
			<div class="mm-themes" role="radiogroup" aria-label="Theme">
				<button :class="{ on: theme === 'synthwave' }">Synthwave</button>
				<button :class="{ on: theme === 'analog' }">Analog</button>
				<button :class="{ on: theme === 'dark' }">Dark</button>
			</div>
			<button class="mm-row"><b>↗</b>Share link…</button>
			<button class="mm-row"><b>▭</b>Desktop View</button>
			<button class="mm-row"><b>♫</b>Export audio…</button>
			<button class="mm-row danger"><b>↺</b>Reset…</button>
		</div>

		<!-- The Open page (A, B): each project with its date, and delete; two columns -->
		<div v-if="variant !== 'c' && openPage" class="mm-projects">
			<div v-for="p in PROJECTS" :key="p.name" class="mm-proj" :class="{ cur: p.cur }">
				<button class="mm-pname"><span>{{ p.name }}</span><small>{{ p.date }}</small></button>
				<button class="mm-del" aria-label="Delete">🗑</button>
			</div>
			<button class="mm-clear">Clear all saves…</button>
		</div>

		<!-- C: the whole screen; actions on the left, the projects always shown on the right -->
		<div v-if="variant === 'c'" class="mm-split">
			<div class="mm-tiles">
				<button class="mm-tile"><b>＋</b>New</button>
				<button class="mm-tile"><b>⎘</b>Save as…</button>
				<button class="mm-tile"><b>↗</b>Share</button>
				<button class="mm-tile"><b>♫</b>Export audio</button>
				<button class="mm-tile"><b>⤓</b>Export file</button>
				<button class="mm-tile"><b>⤒</b>Import file</button>
				<button class="mm-tile"><b>▭</b>Desktop</button>
				<button class="mm-tile danger"><b>↺</b>Reset…</button>
				<div class="mm-themes wide" role="radiogroup" aria-label="Theme">
					<button :class="{ on: theme === 'synthwave' }">Synthwave</button>
					<button :class="{ on: theme === 'analog' }">Analog</button>
					<button :class="{ on: theme === 'dark' }">Dark</button>
				</div>
			</div>
			<div class="mm-side">
				<span class="mm-cap">Open</span>
				<div class="mm-projects one">
					<div v-for="p in PROJECTS" :key="p.name" class="mm-proj" :class="{ cur: p.cur }">
						<button class="mm-pname"><span>{{ p.name }}</span><small>{{ p.date }}</small></button>
						<button class="mm-del" aria-label="Delete">🗑</button>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { useTheme } from '../composables/useTheme';

defineProps<{ variant: string; openPage: boolean }>();
const { theme } = useTheme() as any;
const PROJECTS = [
	{ name: 'Night drive', date: 'Today 14:02', cur: true },
	{ name: 'Acid test 2', date: 'Yesterday', cur: false },
	{ name: 'Tresillo sketch', date: 'Nov 24', cur: false },
	{ name: 'Drift pads in F', date: 'Nov 19', cur: false },
	{ name: 'Kick study', date: 'Nov 3', cur: false },
];
</script>

<style scoped>
.mm-scrim {
	position: fixed;
	inset: 0;
	z-index: 60;
	background: rgba(5, 2, 15, .5);
}

.mm-menu {
	position: fixed;
	z-index: 61;
	left: 0;
	top: 0;
	bottom: 0;
	width: min(560px, 80vw);
	padding: 8px 10px 10px max(10px, env(safe-area-inset-left, 0px));
	border-radius: 0 14px 14px 0;
	background: var(--pt-panel);
	color: var(--pt-text);
	border-right: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 40%);
	box-shadow: 10px 0 30px rgba(0, 0, 0, .5);
	display: flex;
	flex-direction: column;
	gap: 8px;
	font-family: monospace;
}

/* B: the drawer comes out of the rail, beside it */
.mm-menu.v-b {
	left: 58px;
	border-radius: 0 14px 14px 0;
}

/* C: the whole screen */
.mm-menu.v-c {
	width: auto;
	right: 0;
	border-radius: 0;
}

.mm-head {
	display: flex;
	align-items: center;
	gap: 8px;
	flex: none;
}

.mm-name {
	flex: 1;
	min-width: 0;
	height: 36px;
	padding: 0 10px;
	border-radius: 9px;
	border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 40%);
	background: var(--pt-inset);
	color: var(--pt-text);
	font: inherit;
	font-size: 14px;
}

.mm-save {
	position: relative;
	height: 36px;
	padding: 0 16px;
	border: 0;
	border-radius: 9px;
	font: inherit;
	font-weight: 700;
	color: #fff;
	background: hsl(var(--pt-accent) 70% 50%);
}

.mm-dot {
	position: absolute;
	top: 5px;
	right: 5px;
	width: 7px;
	height: 7px;
	border-radius: 50%;
	background: #ffb547;
}

.mm-x,
.mm-back {
	height: 36px;
	min-width: 36px;
	border-radius: 9px;
	background: var(--pt-inset);
	color: var(--pt-text);
	border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 55%);
	font: inherit;
	font-size: 14px;
}

.mm-back {
	padding: 0 14px;
	font-weight: 700;
}

.mm-sub {
	flex: 1;
	font-size: 12px;
	color: var(--pt-muted);
}

.mm-grid {
	flex: 1;
	min-height: 0;
	display: grid;
	grid-template-columns: 1fr 1fr;
	grid-template-rows: repeat(5, 1fr);
	gap: 6px 8px;
}

.mm-col {
	display: grid;
	grid-auto-rows: 1fr;
	gap: 6px;
	min-height: 0;
}

.mm-row,
.mm-tile {
	display: flex;
	align-items: center;
	gap: 10px;
	min-height: 40px;
	padding: 0 12px;
	border-radius: 10px;
	border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 60%);
	background: var(--pt-inset);
	color: var(--pt-text);
	font: inherit;
	font-size: 14px;
	text-align: left;
}

.mm-row b,
.mm-tile b {
	width: 18px;
	text-align: center;
	opacity: .75;
	font-weight: 400;
}

.mm-row em {
	margin-left: auto;
	font-style: normal;
	opacity: .6;
	font-size: 18px;
}

.danger {
	color: #ff7a7a;
}

.mm-pair {
	display: grid;
	grid-template-columns: 1.4fr 1fr;
	gap: 6px;
}

.mm-pair .mm-row {
	padding: 0 8px;
	gap: 6px;
	justify-content: center;
}

.mm-themes {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 4px;
	padding: 4px;
	border-radius: 10px;
	background: var(--pt-inset);
	box-shadow: inset 0 0 0 1px var(--pt-hairline);
}

.mm-themes button {
	border: 0;
	border-radius: 7px;
	background: transparent;
	color: var(--pt-text);
	font: inherit;
	font-size: 11px;
	opacity: .75;
}

.mm-themes button.on {
	opacity: 1;
	font-weight: 700;
	background: hsl(var(--pt-accent) 70% 50% / .28);
	box-shadow: inset 0 0 0 1px hsl(var(--pt-accent) 75% 60% / .8);
}

.mm-projects {
	flex: 1;
	min-height: 0;
	display: grid;
	grid-template-columns: 1fr 1fr;
	grid-auto-rows: 44px;
	align-content: start;
	gap: 6px;
	overflow-y: auto;
}

.mm-projects.one {
	grid-template-columns: 1fr;
	grid-auto-rows: 42px;
}

.mm-proj {
	display: flex;
	gap: 4px;
	border-radius: 10px;
	background: var(--pt-inset);
	border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 60%);
}

.mm-proj.cur {
	box-shadow: inset 3px 0 0 var(--hw-led, #6fe3b4);
}

.mm-pname {
	flex: 1;
	min-width: 0;
	display: flex;
	flex-direction: column;
	justify-content: center;
	padding: 0 10px;
	border: 0;
	background: transparent;
	color: var(--pt-text);
	font: inherit;
	text-align: left;
}

.mm-pname span {
	font-size: 13px;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.mm-pname small {
	font-size: 10px;
	color: var(--pt-muted);
}

.mm-del {
	width: 40px;
	border: 0;
	background: transparent;
	font-size: 14px;
}

.mm-clear {
	grid-column: 1 / -1;
	justify-self: start;
	padding: 8px 12px;
	border: 0;
	border-radius: 9px;
	background: transparent;
	color: #ff7a7a;
	font: inherit;
	font-size: 12px;
}

/* C */
.mm-split {
	flex: 1;
	min-height: 0;
	display: grid;
	grid-template-columns: 1.5fr 1fr;
	gap: 12px;
}

.mm-tiles {
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	grid-template-rows: 1fr 1fr 40px;
	gap: 6px;
	min-height: 0;
}

.mm-tile {
	flex-direction: column;
	justify-content: center;
	gap: 4px;
	padding: 4px;
	font-size: 12px;
	text-align: center;
}

.mm-tile b {
	width: auto;
	font-size: 20px;
}

.mm-themes.wide {
	grid-column: 1 / -1;
}

.mm-side {
	display: flex;
	flex-direction: column;
	gap: 4px;
	min-height: 0;
}

.mm-cap {
	font-size: 10px;
	letter-spacing: .14em;
	text-transform: uppercase;
	color: var(--pt-muted);
}
</style>
