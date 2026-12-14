// 音訊引擎：三條獨立音軌（故事旁白／地景背景聲／運動節拍）＋精確排程的節拍器
import type { AccentPattern, AmbienceKind, TimbreId } from '../data/types';
import { chime, playTimbre } from './synth';
import { startScape, type RunningScape } from './soundscapes';

export type BusName = 'voice' | 'landscape' | 'rhythm';

type BeatListener = (beatIndex: number, accent: boolean) => void;

/**
 * 節拍器：採「前瞻排程」(look-ahead scheduling)。
 * 計時器只負責喚醒，每一拍的實際發聲時間由 AudioContext 的音訊時鐘精確排定，
 * 因此不會像單純 setInterval 一樣產生節拍漂移。
 */
class Metronome {
  running = false;
  timbre: TimbreId = 'wood';
  accent: AccentPattern = 'none';
  private bpm = 96;
  private ramp: { from: number; to: number; start: number; dur: number } | null = null;
  private nextTime = 0;
  private beat = 0;
  private timer = 0;
  private listeners = new Set<BeatListener>();

  constructor(private ctx: AudioContext, private dest: AudioNode) {}

  onBeat(fn: BeatListener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  bpmAt(t: number) {
    if (!this.ramp) return this.bpm;
    const { from, to, start, dur } = this.ramp;
    const p = (t - start) / dur;
    if (p >= 1) {
      this.bpm = to;
      this.ramp = null;
      return to;
    }
    if (p <= 0) return from;
    return from + (to - from) * p;
  }

  get currentBpm() {
    return this.bpmAt(this.ctx.currentTime);
  }

  get targetBpm() {
    return this.ramp ? this.ramp.to : this.bpm;
  }

  /** 設定節拍；rampSec > 0 時於該秒數內漸變，避免突然改變運動速度 */
  setBpm(v: number, rampSec = 0) {
    const now = this.ctx.currentTime;
    const cur = this.bpmAt(now);
    if (rampSec > 0 && Math.abs(cur - v) > 0.5) this.ramp = { from: cur, to: v, start: now, dur: rampSec };
    else {
      this.ramp = null;
      this.bpm = v;
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.beat = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.loop();
  }

  stop() {
    this.running = false;
    window.clearTimeout(this.timer);
  }

  private isAccent(i: number) {
    if (this.accent === 'none') return false;
    const n = Number(this.accent);
    return i % n === 0;
  }

  private loop = () => {
    if (!this.running) return;
    // 背景分頁的計時器會被瀏覽器節流，因此在背景時排程更遠，降低斷拍
    const ahead = document.hidden ? 1.5 : 0.15;
    while (this.nextTime < this.ctx.currentTime + ahead) {
      const t = this.nextTime;
      const i = this.beat;
      const acc = this.isAccent(i);
      const strong = this.accent === '4' && i % 4 === 2;
      const level = acc ? 1 : strong ? 0.75 : this.accent === 'none' ? 0.8 : 0.55;
      playTimbre(this.ctx, this.dest, this.timbre, t, level, acc);
      const delay = Math.max(0, (t - this.ctx.currentTime) * 1000);
      window.setTimeout(() => this.listeners.forEach((fn) => fn(i, acc)), delay);
      this.nextTime += 60 / this.bpmAt(t);
      this.beat++;
    }
    this.timer = window.setTimeout(this.loop, 25);
  };
}

export class AudioEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  buses!: Record<BusName, GainNode>;
  metronome!: Metronome;
  private scape: RunningScape | null = null;
  private scapeKey = '';
  private volumes: Record<BusName, number> = { voice: 0.9, landscape: 0.5, rhythm: 0.7 };

  get supported() {
    return typeof window !== 'undefined' && !!(window.AudioContext || (window as any).webkitAudioContext);
  }

  /** 必須在使用者點擊事件中呼叫，以符合瀏覽器的音訊啟動限制 */
  async unlock(): Promise<boolean> {
    if (!this.supported) return false;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      const ctx = this.ctx!;
      this.master = ctx.createGain();
      this.master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 4;
      this.master.connect(comp).connect(ctx.destination);
      this.buses = {
        voice: ctx.createGain(),
        landscape: ctx.createGain(),
        rhythm: ctx.createGain(),
      };
      (Object.keys(this.buses) as BusName[]).forEach((b) => {
        this.buses[b].gain.value = this.curve(this.volumes[b]);
        this.buses[b].connect(this.master);
      });
      this.metronome = new Metronome(ctx, this.buses.rhythm);
    }
    if (this.ctx.state !== 'running') {
      try {
        await this.ctx.resume();
      } catch {
        /* ignore */
      }
    }
    return this.ctx.state === 'running';
  }

  /** 感知上較自然的音量曲線 */
  private curve(v: number) {
    return v * v;
  }

  setVolume(bus: BusName, v: number) {
    this.volumes[bus] = v;
    if (!this.ctx) return;
    this.buses[bus].gain.setTargetAtTime(this.curve(v), this.ctx.currentTime, 0.05);
  }

  getVolume(bus: BusName) {
    return this.volumes[bus];
  }

  setScape(kind: AmbienceKind, audioUrl?: string) {
    if (!this.ctx) return;
    const key = kind + (audioUrl ?? '');
    if (key === this.scapeKey && this.scape) return;
    this.scape?.stop();
    this.scape = startScape(this.ctx, this.buses.landscape, kind, audioUrl);
    this.scapeKey = key;
  }

  stopScape() {
    this.scape?.stop();
    this.scape = null;
    this.scapeKey = '';
  }

  async pauseAll() {
    if (this.ctx && this.ctx.state === 'running') await this.ctx.suspend();
  }

  async resumeAll() {
    if (this.ctx && this.ctx.state !== 'running') await this.ctx.resume();
  }

  playChime() {
    if (this.ctx) chime(this.ctx, this.master, this.ctx.currentTime + 0.05);
  }

  /** 結束活動：停止節拍與聲景（AudioContext 保留以便下次快速啟動） */
  stopAll() {
    this.metronome?.stop();
    this.stopScape();
    this.resumeAll();
  }

  /** 試聽單一音色 */
  preview(timbre: TimbreId) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.05;
    playTimbre(this.ctx, this.buses.rhythm, timbre, t, 1, true);
    playTimbre(this.ctx, this.buses.rhythm, timbre, t + 0.5, 0.55, false);
  }
}

export const engine = new AudioEngine();
