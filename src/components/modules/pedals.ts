// src/components/modules/pedals.ts
// The five pedals, a chunk of their own (item 105: the main one had reached the build's 800 kB again;
// docs/checks.md): always mounted, so fetched at start, beside the app.
export { default as DelayEffect } from './DelayEffect.vue';
export { default as DriveEffect } from './DriveEffect.vue';
export { default as ReverbEffect } from './ReverbEffect.vue';
export { default as TapeEffect } from './TapeEffect.vue';
export { default as PumpEffect } from './PumpEffect.vue';
