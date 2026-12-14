// 原創合成聲音工具：所有節拍音色與佔位聲景皆在瀏覽器內即時合成，非實地錄音。
import type { TimbreId } from '../data/types';

const noiseCache = new WeakMap<BaseAudioContext, Record<string, AudioBuffer>>();

export function noiseBuffer(ctx: BaseAudioContext, kind: 'white' | 'pink' | 'brown' = 'white'): AudioBuffer {
  let cache = noiseCache.get(ctx);
  if (!cache) {
    cache = {};
    noiseCache.set(ctx, cache);
  }
  if (cache[kind]) return cache[kind];
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'white') d[i] = w;
    else if (kind === 'pink') {
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
    } else {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
  }
  // 頭尾淡化以避免循環時爆音
  const fade = 2000;
  for (let i = 0; i < fade; i++) {
    d[i] *= i / fade;
    d[len - 1 - i] *= i / fade;
  }
  cache[kind] = buf;
  return buf;
}

/** 單次噪音爆發 */
export function noiseBurst(
  ctx: BaseAudioContext,
  dest: AudioNode,
  t: number,
  opts: { dur: number; gain: number; type?: BiquadFilterType; freq: number; q?: number; attack?: number; kind?: 'white' | 'pink' | 'brown' },
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, opts.kind ?? 'white');
  const f = ctx.createBiquadFilter();
  f.type = opts.type ?? 'bandpass';
  f.frequency.value = opts.freq;
  f.Q.value = opts.q ?? 1;
  const g = ctx.createGain();
  const a = opts.attack ?? 0.002;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.gain), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + opts.dur);
  src.connect(f).connect(g).connect(dest);
  const offset = Math.random() * 3;
  src.start(t, offset);
  src.stop(t + a + opts.dur + 0.05);
}

/** 單次音調（含音高滑動） */
export function tone(
  ctx: BaseAudioContext,
  dest: AudioNode,
  t: number,
  opts: { freq: number; freqEnd?: number; dur: number; gain: number; type?: OscillatorType; attack?: number; glide?: number },
) {
  const o = ctx.createOscillator();
  o.type = opts.type ?? 'sine';
  o.frequency.setValueAtTime(opts.freq, t);
  if (opts.freqEnd) o.frequency.exponentialRampToValueAtTime(opts.freqEnd, t + (opts.glide ?? opts.dur));
  const g = ctx.createGain();
  const a = opts.attack ?? 0.003;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.gain), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + opts.dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + a + opts.dur + 0.05);
}

/** 節拍音色。level：重音 1，一般拍約 0.55 */
export function playTimbre(ctx: BaseAudioContext, dest: AudioNode, id: TimbreId, t: number, level: number, accent: boolean) {
  switch (id) {
    case 'drum': {
      tone(ctx, dest, t, { freq: accent ? 150 : 125, freqEnd: 52, glide: 0.18, dur: accent ? 0.38 : 0.26, gain: 0.95 * level });
      noiseBurst(ctx, dest, t, { dur: 0.04, gain: 0.25 * level, type: 'lowpass', freq: 1800 });
      break;
    }
    case 'muyu': {
      // 木魚感：圓潤的中頻共鳴敲擊（合成模擬）
      const f = accent ? 520 : 440;
      tone(ctx, dest, t, { freq: f * 1.25, freqEnd: f, glide: 0.02, dur: 0.16, gain: 0.7 * level });
      tone(ctx, dest, t, { freq: f * 2.7, dur: 0.05, gain: 0.12 * level });
      noiseBurst(ctx, dest, t, { dur: 0.02, gain: 0.18 * level, type: 'bandpass', freq: 1600, q: 2 });
      break;
    }
    case 'wood': {
      const f = accent ? 2000 : 1600;
      tone(ctx, dest, t, { freq: f, dur: 0.045, gain: 0.55 * level, type: 'triangle' });
      noiseBurst(ctx, dest, t, { dur: 0.015, gain: 0.25 * level, type: 'highpass', freq: 3000 });
      break;
    }
    case 'soft': {
      tone(ctx, dest, t, { freq: accent ? 880 : 660, dur: 0.18, gain: 0.35 * level, attack: 0.012 });
      tone(ctx, dest, t, { freq: accent ? 1320 : 990, dur: 0.08, gain: 0.06 * level, attack: 0.012 });
      break;
    }
  }
}

/** 寺廟鐘聲感（非諧和泛音） */
export function bell(ctx: BaseAudioContext, dest: AudioNode, t: number, f: number, gain: number) {
  const partials = [1, 2.0, 2.76, 4.07, 5.4];
  partials.forEach((p, i) => {
    tone(ctx, dest, t, { freq: f * p, dur: 3.5 / (i + 1) + 0.6, gain: gain / (i + 1.4), attack: 0.004 });
  });
}

/** 結束提示音 */
export function chime(ctx: BaseAudioContext, dest: AudioNode, t: number) {
  [523.25, 659.25, 783.99].forEach((f, i) => tone(ctx, dest, t + i * 0.18, { freq: f, dur: 1.2, gain: 0.25 }));
}
