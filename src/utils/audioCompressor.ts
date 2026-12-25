// Fast client-side audio optimizer for devotional radio uploads.
// Adaptively compresses audio to crisp mono MP3 so even 10-15 MB files shrink
// to ~0.9-1.8 MB and upload completely within seconds on mobile networks.

export interface CompressionResult {
  blob: Blob;
  wasCompressed: boolean;
  originalBytes: number;
  finalBytes: number;
  durationSec?: number;
}

// Files already <= 900 KB skip compression and upload immediately as 1-2 tiny chunks
const MIN_BYTES_TO_COMPRESS = 900 * 1024;
const MP3_BLOCK_SIZE = 1152;
const SAMPLES_PER_BATCH = MP3_BLOCK_SIZE * 24; // 27,648 samples per encoder step for fewer loop iterations
const UI_YIELD_INTERVAL_MS = 120; // Time-based yielding avoids Chrome's 4ms timer clamping overhead

interface EncodingPreset {
  sampleRate: 16000 | 22050;
  bitrateKbps: 24 | 32 | 40;
}

function choosePreset(durationSec: number): EncodingPreset {
  // Adaptive target keeps normal songs (~3-6 min) around 0.9-1.4 MB and
  // even long 10+ min tracks small enough to finish uploading within 1 minute on mobile 4G.
  if (durationSec > 420) {
    return { sampleRate: 16000, bitrateKbps: 24 };
  }
  if (durationSec > 240) {
    return { sampleRate: 16000, bitrateKbps: 32 };
  }
  return { sampleRate: 22050, bitrateKbps: 40 };
}

export async function compressAudioForRadio(
  inputBlob: Blob,
  onProgress?: (percent: number) => void
): Promise<CompressionResult> {
  const originalBytes = inputBlob.size;

  if (originalBytes <= MIN_BYTES_TO_COMPRESS) {
    return {
      blob: inputBlob,
      wasCompressed: false,
      originalBytes,
      finalBytes: originalBytes,
    };
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const OfflineCtx =
      window.OfflineAudioContext ||
      (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext })
        .webkitOfflineAudioContext;

    if (!AudioCtx || !OfflineCtx) {
      return { blob: inputBlob, wasCompressed: false, originalBytes, finalBytes: originalBytes };
    }

    onProgress?.(6);
    // Start loading MP3 encoder in parallel with file read & decode so there is zero extra wait
    const lamePromise = import('@breezystack/lamejs');
    const arrayBuffer = await inputBlob.arrayBuffer();

    const decodeCtx = new AudioCtx();
    let decoded: AudioBuffer;
    try {
      decoded = await decodeCtx.decodeAudioData(arrayBuffer.slice(0));
    } finally {
      decodeCtx.close().catch(() => {});
    }

    const durationSec = decoded.duration;
    if (!durationSec || !isFinite(durationSec) || durationSec <= 0) {
      return { blob: inputBlob, wasCompressed: false, originalBytes, finalBytes: originalBytes };
    }

    const { sampleRate, bitrateKbps } = choosePreset(durationSec);
    onProgress?.(18);

    // Hardware-accelerated mono downmix & resample
    const targetFrameCount = Math.max(1, Math.ceil(durationSec * sampleRate));
    const offlineCtx = new OfflineCtx(1, targetFrameCount, sampleRate);
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    source.connect(offlineCtx.destination);
    source.start(0);
    const rendered = await offlineCtx.startRendering();
    const floatSamples = rendered.getChannelData(0);

    onProgress?.(32);

    // Fast Float32 -> Int16 PCM conversion
    const totalSamples = floatSamples.length;
    const pcm16 = new Int16Array(totalSamples);
    for (let i = 0; i < totalSamples; i++) {
      const v = floatSamples[i];
      if (v >= 1) {
        pcm16[i] = 32767;
      } else if (v <= -1) {
        pcm16[i] = -32768;
      } else {
        pcm16[i] = v < 0 ? (v * 32768) | 0 : (v * 32767) | 0;
      }
    }

    const lame = await lamePromise;
    const encoder = new lame.Mp3Encoder(1, sampleRate, bitrateKbps);
    const mp3Chunks: BlobPart[] = [];

    let lastYield = performance.now();
    for (let offset = 0; offset < totalSamples; offset += SAMPLES_PER_BATCH) {
      const end = Math.min(offset + SAMPLES_PER_BATCH, totalSamples);
      const slice = pcm16.subarray(offset, end);
      const encoded = encoder.encodeBuffer(slice);
      if (encoded.length > 0) {
        // Copy only the encoded slice so pooled internal encoder buffers aren't mutated
        mp3Chunks.push(new Uint8Array(encoded));
      }

      const now = performance.now();
      if (now - lastYield >= UI_YIELD_INTERVAL_MS) {
        lastYield = now;
        const pct = 32 + Math.round((end / totalSamples) * 63);
        onProgress?.(Math.min(95, pct));
        await new Promise<void>((r) => setTimeout(r, 0));
      }
    }

    const tail = encoder.flush();
    if (tail.length > 0) {
      mp3Chunks.push(new Uint8Array(tail));
    }

    const compressedBlob = new Blob(mp3Chunks, { type: 'audio/mpeg' });
    onProgress?.(100);

    // Keep compressed file whenever it reduces size meaningfully
    if (compressedBlob.size > 0 && compressedBlob.size < originalBytes * 0.9) {
      return {
        blob: compressedBlob,
        wasCompressed: true,
        originalBytes,
        finalBytes: compressedBlob.size,
        durationSec: Math.round(durationSec),
      };
    }

    return {
      blob: inputBlob,
      wasCompressed: false,
      originalBytes,
      finalBytes: originalBytes,
      durationSec: Math.round(durationSec),
    };
  } catch (err) {
    console.warn('Audio optimization skipped, uploading original file:', err);
    return {
      blob: inputBlob,
      wasCompressed: false,
      originalBytes,
      finalBytes: originalBytes,
    };
  }
}
