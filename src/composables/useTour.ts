// src/composables/useTour.ts
// Whether the quick tour is on the page (item 57: QuickTour.vue; its steps are src/lib/tour.ts's), and
// whether this browser still owes one. Apart from both, so the page's own file doesn't carry their words.
//
// It shows by itself once, on someone's first visit (useProjectSync.ts), and again when it's asked for
// (Show me, in About & help). It's owed from the very first visit on, however that came about, until it has
// been on the screen: someone who came by a friend's link, or never turned an upright phone, gets it the
// next time the app opens plainly. A browser that has had the app since before the tour isn't owed one, nor
// is one that keeps nothing: it would show at every visit.
import { ref } from 'vue';
import { remember, remembered } from '../lib/storage/namespace';

/** On the page: 'first', by itself on a first visit; 'again', asked for; '' when it isn't */
export const tour = ref<'' | 'first' | 'again'>('');

const KEY = 'tour'; // 'due', then 'seen'
export const oweTour = () => { if (remembered(KEY) === null) remember(KEY, 'due'); };
export const tourOwed = () => remembered(KEY) === 'due';
export const tourSeen = () => remember(KEY, 'seen');
