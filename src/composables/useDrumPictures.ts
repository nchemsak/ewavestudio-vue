// src/composables/useDrumPictures.ts
// The four slots' pictures, for Drums' Sound section (DrumSound.vue) and the Simple view's drum keys
// (simple/DrumKeys.vue): each slot's sound, or while the drummer plays (item 106) one of its own takes
// of that drum, at its Tune and Decay. `takes`: the drummer's kit, once it's here.
import { computed, shallowRef, watch } from 'vue';
import type { KitId } from '../audio/drums';
import type { DrummerDrum } from '../audio/drummer';
import type { DrummerTakes } from '../audio/drummerKit';
import type { SampleData } from '../audio/sample';
import { drumPicture, samplesPicture } from '../lib/drumPicture';
import { drummerPart, knobsOf } from '../lib/machines/drummer';
import { slotData, type Drums } from '../lib/machines/drums';

/** The takes each of its three has */
export const PART_TAKES: readonly (readonly DrummerDrum[])[] = [['kick'], ['snare', 'rimshot'], ['closed', 'half', 'open', 'ride']];

export function useDrumPictures(drums: () => Drums, kit: () => Record<KitId, SampleData> | null, state: () => string | undefined, cols = 100) {
    const takes = shallowRef<DrummerTakes | null>(null);
    watch(() => [state(), drums().drummer.kit, drums().drummer.on], async () => {
        const { on, kit: id } = drums().drummer;
        takes.value = on && state() === 'ready' ? (await import('../audio/drummerKit')).drummerKitNow(id) : null;
    }, { immediate: true });
    const pictures = computed(() => drums().slots.map((s, k) => {
        const d = drums(), part = d.drummer.on ? drummerPart(k) : null, half = part === 2 && ['dusty', 'heavy'].includes(d.drummer.style);
        const take = part == null ? null : takes.value?.drums[half ? 'half' : PART_TAKES[part]![0]!]?.at(-1);
        if (!take) return drumPicture(slotData(d, k, kit()), s.tune, s.decay, cols);
        const { buffer } = takes.value!, rate = buffer.sampleRate, from = Math.round(take.close.at * rate), knobs = knobsOf(d, k);
        return samplesPicture(buffer.getChannelData(0).subarray(from, from + Math.round(take.close.seconds * rate)), rate, knobs.tune, knobs.decay, cols);
    }));
    return { takes, pictures };
}
