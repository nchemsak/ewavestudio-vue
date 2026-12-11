export { };

declare global {
    interface Window {
        // GoatCounter's script (build-plugins/goatCounter.js; src/lib/analytics.ts counts through it)
        goatcounter?: { count: (v: { path: string; title?: string; event?: boolean }) => void };
    }
}
