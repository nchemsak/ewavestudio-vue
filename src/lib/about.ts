// src/lib/about.ts
// The About panel's links (item 56, AboutPanel.vue; docs/conventions.md, "The About panel").
// Each part shows only once its value is set: until then the panel has no Send feedback or no
// Support link. The counter's site code is GOATCOUNTER_CODE in build-plugins/goatCounter.js.

/** Send feedback's address, shown as text (a mailto link, and Copy) */
export const FEEDBACK_EMAIL = '';

/** Support's link: the maintainer's Ko-fi page (Ko-fi takes no fee on tips) */
export const SUPPORT_URL = '';

/** The footer's line */
export const VERSION = 'Version 2 · December 2026';
