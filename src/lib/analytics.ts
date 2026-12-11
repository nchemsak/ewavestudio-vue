// src/lib/analytics.ts
// The counter (item 56): GoatCounter, cookieless, in Google Analytics' place (docs/conventions.md,
// "Analytics"). Its script (build-plugins/goatCounter.js) counts the page view; count() here
// counts what was used, each at most once a visit (a page load), so the numbers read "visits
// that used it". Nothing identifies the visitor: no cookie and no ID; a return is worked out on
// the device (countReturn). Under `npm run dev`, or with no site code set, there's no script and
// nothing is sent.
//
// The paths are kind/what: visit/, device/, view/, machine/, dice/, preset/, export/, share/,
// app/, midi/, theme/, about/, song/, tool/, project/ (docs/conventions.md lists them).

type Counter = { count: (v: { path: string; title?: string; event?: boolean }) => void };

const sent = new Set<string>();
let waiting: string[] = [];

function counter(): Counter | null {
	const gc = typeof window !== 'undefined' ? (window as any).goatcounter : null;
	return gc && typeof gc.count === 'function' ? gc : null;
}

function send(path: string) {
	const gc = counter();
	if (gc) {
		try { gc.count({ path, title: path, event: true }); } catch { /* counting never stops the app */ }
		return;
	}
	// The script loads after the page (async): what's counted before it waits for it
	waiting.push(path);
	if (waiting.length === 1) {
		const tag = typeof document !== 'undefined' ? document.getElementById('goatcounter') : null;
		tag?.addEventListener('load', () => { const list = waiting; waiting = []; list.forEach(send); }, { once: true });
	}
}

/** Counts something used (a path such as 'dice/roll_a_song'), at most once a visit */
export function count(path: string): void {
	if (sent.has(path)) return;
	sent.add(path);
	send(path);
}

/** What this visit has counted (for the unit tests) */
export function counted(): string[] {
	return [...sent];
}

const DAY = 86_400_000;

/** A return's bucket from the days since the last visit; null the same day or with no last visit
 *  (a first visit is counted where the app opens its starter beat: visit/first) */
export function returnPath(lastDay: number | null, today: number): string | null {
	if (lastDay == null || !Number.isFinite(lastDay)) return null;
	const days = today - lastDay;
	if (days <= 0) return null;
	if (days <= 7) return 'visit/back_within_a_week';
	if (days <= 30) return 'visit/back_within_a_month';
	return 'visit/back_later';
}

/** Counts a return: the day of the last visit is kept on the device (`key`) and never sent */
export function countReturn(storage: Pick<Storage, 'getItem' | 'setItem'> | null, key: string, now = Date.now()): void {
	const today = Math.floor(now / DAY);
	let last: number | null = null;
	try {
		const raw = storage?.getItem(key);
		last = raw == null ? null : Number(raw);
		storage?.setItem(key, String(today));
	} catch { /* private mode: no returns counted */ }
	const path = returnPath(last, today);
	if (path) count(path);
}
