// src/audio/export/encodeWav.ts
// Minimal, dependency-free 32-bit float WAV encoder.

function writeString(view: DataView, offset: number, str: string) {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
}

export function audioBufferToWavFloat32(buffer: AudioBuffer): ArrayBuffer {
    const numChannels = buffer.numberOfChannels || 2;
    const channels: Float32Array[] = [];
    for (let c = 0; c < numChannels; c++) channels.push(buffer.getChannelData(Math.min(c, buffer.numberOfChannels - 1)));
    return encodeWavFloat32(channels, buffer.sampleRate);
}

// A 32-bit float WAV's 44-byte header, for `frames` frames of `numChannels` channels. A take
// (Record a take) is written as this header followed by its interleaved chunks, so its samples
// are never copied into one buffer.
export function wavHeaderFloat32(frames: number, numChannels: number, sampleRate: number): ArrayBuffer {
    const bytesPerSample = 4; // Float32
    const blockAlign = numChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = frames * blockAlign;
    const out = new ArrayBuffer(44);
    const view = new DataView(out);

    // RIFF header
    writeString(view, 0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeString(view, 8, "WAVE");

    // fmt chunk (IEEE float)
    writeString(view, 12, "fmt ");
    view.setUint32(16, 16, true);            // Subchunk1Size
    view.setUint16(20, 3, true);             // AudioFormat 3 = IEEE float
    view.setUint16(22, numChannels, true);   // NumChannels
    view.setUint32(24, sampleRate, true);    // SampleRate
    view.setUint32(28, byteRate, true);      // ByteRate
    view.setUint16(32, blockAlign, true);    // BlockAlign
    view.setUint16(34, 32, true);            // BitsPerSample

    // data chunk
    writeString(view, 36, "data");
    view.setUint32(40, dataSize, true);
    return out;
}

// The same from plain channels (one Float32Array each, all the same length)
export function encodeWavFloat32(channels: Float32Array[], sampleRate: number): ArrayBuffer {
    const numChannels = channels.length || 2;
    const frames = channels[0]?.length ?? 0;
    const out = new ArrayBuffer(44 + frames * numChannels * 4);
    new Uint8Array(out).set(new Uint8Array(wavHeaderFloat32(frames, numChannels, sampleRate)));
    const view = new DataView(out);

    // Interleave
    let offset = 44;
    for (let i = 0; i < frames; i++) {
        for (let c = 0; c < numChannels; c++) {
            view.setFloat32(offset, channels[c]?.[i] || 0, true);
            offset += 4;
        }
    }
    return out;
}
