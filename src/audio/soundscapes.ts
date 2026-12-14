// 佔位聲景（Placeholder Soundscapes）
// ------------------------------------------------------------
// 以下皆為「原創合成的示意聲景」，用來代表各地景的聲音風格。
// 並非蘆洲實地錄音。取得田野錄音後，於 landscapes.ts 的 ambienceAudioUrl 填入即可取代。
import type { AmbienceKind } from '../data/types';
import { bell, noiseBuffer, noiseBurst, playTimbre, tone } from './synth';

export interface RunningScape {
  out: GainNode;
  stop(): void;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** 以音訊時鐘排程的隨機事件迴圈 */
function eventLoop(ctx: AudioContext, first: number, fn: (t: number) => number) {
  let next = ctx.currentTime + first;
  const id = window.setInterval(() => {
    const ahead = document.hidden ? 2 : 0.6;
    let guard = 0;
    while (next < ctx.currentTime + ahead && guard++ < 50) {
      const dt = fn(next);
      next += Math.max(0.05, dt);
    }
  }, 150);
  return () => window.clearInterval(id);
}

function loopNoise(ctx: AudioContext, dest: AudioNode, kind: 'white' | 'pink' | 'brown', filter: BiquadFilterType, freq: number, gain: number, q = 0.7) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, kind);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(dest);
  src.start(ctx.currentTime, Math.random() * 3);
  return { src, f, g };
}

function lfo(ctx: AudioContext, target: AudioParam, rate: number, depth: number) {
  const o = ctx.createOscillator();
  o.frequency.value = rate;
  const g = ctx.createGain();
  g.gain.value = depth;
  o.connect(g).connect(target);
  o.start();
  return o;
}

type Builder = (ctx: AudioContext, out: GainNode) => () => void;

const builders: Record<AmbienceKind, Builder> = {
  // 湧蓮寺：低沉持續音、空氣聲、偶爾的鐘聲與帶停頓的溫和敲擊
  temple(ctx, out) {
    const nodes: AudioScheduledSourceNode[] = [];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 400;
    const dg = ctx.createGain();
    dg.gain.value = 0.05;
    lp.connect(dg).connect(out);
    [98, 147.5].forEach((f) => {
      const o = ctx.createOscillator();
      o.frequency.value = f;
      o.connect(lp);
      o.start();
      nodes.push(o);
    });
    nodes.push(lfo(ctx, dg.gain, 0.07, 0.02));
    const air = loopNoise(ctx, out, 'pink', 'bandpass', 500, 0.05);
    nodes.push(air.src);
    const stopBell = eventLoop(ctx, 1.5, (t) => {
      bell(ctx, out, t, rand(380, 440), 0.12);
      return rand(8, 15);
    });
    const knock = ctx.createGain();
    knock.gain.value = 0.25;
    knock.connect(out);
    const stopKnock = eventLoop(ctx, 4, (t) => {
      const n = Math.floor(rand(3, 7));
      for (let i = 0; i < n; i++) playTimbre(ctx, knock, 'muyu', t + i * 0.55, 0.5, i === 0);
      return n * 0.55 + rand(5, 10); // 敲擊後的停頓
    });
    return () => {
      stopBell();
      stopKnock();
      nodes.forEach((n) => { try { n.stop(); } catch { /* noop */ } });
    };
  },

  // 神將文化：遠方鼓陣（強弱拍、樂句與休止）＋人群聲。文化鼓速獨立於使用者步頻。
  drumCulture(ctx, out) {
    const crowd = loopNoise(ctx, out, 'brown', 'lowpass', 700, 0.08);
    const far = ctx.createBiquadFilter();
    far.type = 'lowpass';
    far.frequency.value = 1400;
    const fg = ctx.createGain();
    fg.gain.value = 0.45;
    far.connect(fg).connect(out);
    const culturalBpm = 138; // 示意的文化鼓速（不會改變使用者的運動節拍）
    const beat = 60 / culturalBpm;
    const pattern = [1, 0.5, 0.8, 0.5, 1, 0.5, 0.9, 0.7, 0.7, 0.7];
    const stop = eventLoop(ctx, 1, (t) => {
      pattern.forEach((lv, i) => {
        const tt = t + (i < 8 ? i * beat : 8 * beat + (i - 8) * beat * 0.5);
        playTimbre(ctx, far, 'drum', tt, lv, lv >= 0.9);
      });
      noiseBurst(ctx, far, t, { dur: 0.8, gain: 0.08, type: 'highpass', freq: 5000 }); // 鈸
      return 9 * beat + rand(1.5, 4); // 樂句之間的休止
    });
    return () => {
      stop();
      try { crowd.src.stop(); } catch { /* noop */ }
    };
  },

  // 傳統市場：嘈雜人聲底噪、不規則的叫賣音節、器物碰撞聲
  market(ctx, out) {
    const murmur = loopNoise(ctx, out, 'brown', 'bandpass', 650, 0.12, 0.6);
    const osc = lfo(ctx, murmur.g.gain, 0.15, 0.04);
    const formant = (t: number, f0: number, dur: number, g: number) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f0 * rand(0.8, 1.25), t + dur);
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.value = rand(600, 900);
      f1.Q.value = 5;
      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = rand(1100, 1700);
      f2.Q.value = 6;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(g, t + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f1).connect(env);
      o.connect(f2).connect(env);
      env.connect(out);
      o.start(t);
      o.stop(t + dur + 0.05);
    };
    const stopVoices = eventLoop(ctx, 0.5, (t) => {
      const syll = Math.floor(rand(1, 4));
      const f0 = rand(150, 320);
      for (let i = 0; i < syll; i++) formant(t + i * 0.22, f0 * (1 + i * 0.06), rand(0.12, 0.3), 0.05);
      return rand(0.4, 2.2);
    });
    const stopClatter = eventLoop(ctx, 2, (t) => {
      const n = Math.floor(rand(1, 4));
      for (let i = 0; i < n; i++) noiseBurst(ctx, out, t + i * rand(0.06, 0.15), { dur: 0.03, gain: 0.08, type: 'bandpass', freq: rand(2000, 4500), q: 4 });
      if (Math.random() < 0.25) tone(ctx, out, t + 0.5, { freq: 2600, dur: 0.25, gain: 0.04 }); // 腳踏車鈴
      return rand(1.5, 5);
    });
    return () => {
      stopVoices();
      stopClatter();
      try { murmur.src.stop(); osc.stop(); } catch { /* noop */ }
    };
  },

  // 商業街道：低頻車流、機車經過的音量起伏
  street(ctx, out) {
    const hum = loopNoise(ctx, out, 'pink', 'lowpass', 450, 0.09);
    const stop = eventLoop(ctx, 1, (t) => {
      const dur = rand(2, 3.5);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(ctx, 'brown');
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(300, t);
      f.frequency.linearRampToValueAtTime(rand(900, 1500), t + dur / 2);
      f.frequency.linearRampToValueAtTime(300, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + dur / 2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(out);
      src.start(t, Math.random() * 2);
      src.stop(t + dur + 0.05);
      tone(ctx, out, t, { freq: rand(70, 100), freqEnd: rand(60, 80), dur, gain: 0.02, type: 'sawtooth', attack: dur / 2 });
      return rand(3, 8);
    });
    return () => {
      stop();
      try { hum.src.stop(); } catch { /* noop */ }
    };
  },

  // 公園：風聲、鳥鳴、樹葉沙沙聲
  park(ctx, out) {
    const wind = loopNoise(ctx, out, 'pink', 'lowpass', 500, 0.07);
    const l1 = lfo(ctx, wind.f.frequency, 0.08, 250);
    const l2 = lfo(ctx, wind.g.gain, 0.11, 0.03);
    const stopBirds = eventLoop(ctx, 1, (t) => {
      const n = Math.floor(rand(2, 6));
      const base = rand(2400, 3600);
      for (let i = 0; i < n; i++) {
        tone(ctx, out, t + i * rand(0.09, 0.16), { freq: base, freqEnd: base * rand(1.2, 1.6), glide: 0.07, dur: 0.07, gain: 0.05 });
      }
      return rand(1.5, 5);
    });
    const stopLeaves = eventLoop(ctx, 3, (t) => {
      noiseBurst(ctx, out, t, { dur: rand(0.8, 1.6), gain: 0.04, type: 'highpass', freq: 4000, attack: 0.5 });
      return rand(3, 7);
    });
    return () => {
      stopBirds();
      stopLeaves();
      try { wind.src.stop(); l1.stop(); l2.stop(); } catch { /* noop */ }
    };
  },

  // 家中：安靜的室內底噪與偶爾的風鈴
  home(ctx, out) {
    const room = loopNoise(ctx, out, 'brown', 'lowpass', 220, 0.04);
    const stop = eventLoop(ctx, 3, (t) => {
      [1568, 1760, 2093].forEach((f, i) => tone(ctx, out, t + i * rand(0.15, 0.35), { freq: f, dur: 1.4, gain: 0.025 }));
      return rand(10, 18);
    });
    return () => {
      stop();
      try { room.src.stop(); } catch { /* noop */ }
    };
  },
};

/** 啟動一個聲景（合成或田野錄音），回傳可淡出的控制物件 */
export function startScape(
  ctx: AudioContext,
  dest: AudioNode,
  kind: AmbienceKind,
  audioUrl?: string,
  fadeIn = 2,
): RunningScape {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, ctx.currentTime);
  out.gain.exponentialRampToValueAtTime(1, ctx.currentTime + fadeIn);
  out.connect(dest);
  let cleanup: () => void;
  if (audioUrl) {
    // 田野錄音：以 <audio> 循環播放並接入同一個地景音軌（音量控制仍有效）
    const el = new Audio(audioUrl);
    el.loop = true;
    el.crossOrigin = 'anonymous';
    const src = ctx.createMediaElementSource(el);
    src.connect(out);
    el.play().catch(() => { /* 音檔無法播放時保持靜音 */ });
    cleanup = () => { el.pause(); el.src = ''; };
  } else {
    cleanup = builders[kind](ctx, out);
  }
  return {
    out,
    stop() {
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t);
      out.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      window.setTimeout(() => {
        cleanup();
        out.disconnect();
      }, 1700);
    },
  };
}
