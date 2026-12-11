// build-plugins/goatCounter.js
// Adds GoatCounter's script (a cookieless counter; item 56, in Google Analytics' place) to
// index.html in production builds only, so `npm run dev` (and anyone running the app from
// source) counts nothing. The script counts the page view (its path, never the share link's
// #fragment); src/lib/analytics.ts counts what gets used. The deployed site, `npm run preview`
// and the browser tests use the build and so have the tag; the browser tests stub it out.
// With no site code it adds nothing.

/** The site's code on goatcounter.com: it counts at https://<code>.goatcounter.com */
export const GOATCOUNTER_CODE = '';

export const GOATCOUNTER_SCRIPT = 'https://gc.zgo.at/count.js';

/** @returns {import('vite').Plugin} */
export function goatCounter(code = GOATCOUNTER_CODE) {
  return {
    name: 'goatcounter',
    apply: 'build',
    transformIndexHtml() {
      if (!code) return [];
      return [
        {
          tag: 'script',
          attrs: { id: 'goatcounter', 'data-goatcounter': `https://${code}.goatcounter.com/count`, async: true, src: GOATCOUNTER_SCRIPT },
          injectTo: 'head',
        },
      ];
    },
  };
}
