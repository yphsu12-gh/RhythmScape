// 故事旁白播放器
// ------------------------------------------------------------
// 優先順序：預錄音檔（StoryLine.audioUrl）→ 瀏覽器語音合成（TTS）→ 只顯示字幕（依字數估算時間）
//
// 已處理的 TTS 問題：
// - 不支援 speechSynthesis：自動改為字幕模式。
// - 沒有中文語音：仍嘗試以 lang=zh-TW 播放，並在介面提示。
// - pause()/resume() 在部分瀏覽器（特別是 Android Chrome）不可靠：
//   改以「取消並記住目前句子，恢復時重念該句」的方式實作。
// - Chrome 長句會在約 15 秒後中斷：以逐句播放避免。
// - onend 有時不觸發：加上看門狗計時器。
// 限制：TTS 不經過 Web Audio，音量只能在每一句開始時套用（調整後於下一句生效）。
import type { StoryLine } from '../data/types';
import { engine } from './engine';

export type NarrationMode = 'tts' | 'recorded' | 'subtitle';

export function ttsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

let cachedVoice: SpeechSynthesisVoice | null | undefined;

export function pickChineseVoice(): SpeechSynthesisVoice | null {
  if (!ttsSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const norm = (s: string) => s.toLowerCase().replace('_', '-');
  const prefs = ['zh-tw', 'cmn-hant-tw', 'zh-hant', 'zh-hk', 'yue-hant-hk', 'zh-cn', 'cmn-hans-cn', 'zh'];
  for (const p of prefs) {
    const v = voices.find((x) => norm(x.lang).startsWith(p));
    if (v) return v;
  }
  return null;
}

export function onVoicesReady(cb: () => void) {
  if (!ttsSupported()) return () => {};
  const h = () => {
    cachedVoice = pickChineseVoice();
    cb();
  };
  window.speechSynthesis.addEventListener?.('voiceschanged', h);
  h();
  return () => window.speechSynthesis.removeEventListener?.('voiceschanged', h);
}

/** 須在使用者點擊時呼叫一次，讓 iOS Safari 允許後續的 TTS */
export function unlockTTS() {
  if (!ttsSupported()) return;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}

interface NarratorOpts {
  onLine: (line: StoryLine | null) => void;
  onIdle?: () => void;
  rate?: () => number;
}

export class Narrator {
  private queue: StoryLine[] = [];
  private idx = 0;
  private active = false;
  private token = 0;
  private timers: number[] = [];
  private audioEl: HTMLAudioElement | null = null;
  private audioSrcNode: MediaElementAudioSourceNode | null = null;
  lastMode: NarrationMode = 'subtitle';

  constructor(private opts: NarratorOpts) {}

  get speaking() {
    return this.active;
  }

  /** 播放一組句子（取代目前佇列） */
  play(lines: StoryLine[]) {
    this.halt();
    this.queue = [...lines];
    this.idx = 0;
    this.active = true;
    this.speakCurrent();
  }

  /** 排好一組句子但不立即播放（暫停狀態下切換章節用） */
  prepare(lines: StoryLine[]) {
    this.halt();
    this.queue = [...lines];
    this.idx = 0;
    this.active = false;
    this.paused = true;
    this.opts.onLine(lines[0] ?? null);
  }

  /** 插入提示句：若正在念，排在目前句子之後；否則立即念 */
  interject(line: StoryLine) {
    if (this.active) this.queue.splice(this.idx + 1, 0, line);
    else this.play([line]);
  }

  /** 暫停：取消目前句子，恢復時從該句重新開始 */
  pause() {
    if (!this.active) return;
    this.active = false;
    this.halt();
    this.paused = true;
  }
  private paused = false;

  resume() {
    if (!this.paused) return;
    this.paused = false;
    if (this.idx < this.queue.length) {
      this.active = true;
      this.speakCurrent();
    }
  }

  stop() {
    this.active = false;
    this.paused = false;
    this.halt();
    this.queue = [];
    this.opts.onLine(null);
  }

  private halt() {
    this.token++;
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];
    if (ttsSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }
    if (this.audioEl) this.audioEl.pause();
  }

  private estimateMs(text: string) {
    return Math.max(1500, text.length * 280);
  }

  private speakCurrent() {
    const my = ++this.token;
    if (this.idx >= this.queue.length) {
      this.active = false;
      this.opts.onLine(null);
      this.opts.onIdle?.();
      return;
    }
    const line = this.queue[this.idx];
    this.opts.onLine(line);
    let finished = false;
    const done = () => {
      if (my !== this.token || finished) return;
      finished = true;
      this.idx++;
      this.timers.push(window.setTimeout(() => my === this.token && this.speakCurrent(), 600));
    };
    const vol = engine.getVolume('voice');

    if (line.audioUrl && engine.ctx) {
      this.lastMode = 'recorded';
      if (!this.audioEl) {
        this.audioEl = new Audio();
        this.audioEl.crossOrigin = 'anonymous';
        this.audioSrcNode = engine.ctx.createMediaElementSource(this.audioEl);
        this.audioSrcNode.connect(engine.buses.voice); // 預錄音檔走「故事旁白」音軌，音量即時生效
      }
      this.audioEl.src = line.audioUrl;
      this.audioEl.onended = done;
      this.audioEl.onerror = () => this.subtitleOnly(line, my, done);
      this.audioEl.play().catch(() => this.subtitleOnly(line, my, done));
      return;
    }

    if (ttsSupported() && vol > 0.01) {
      this.lastMode = 'tts';
      const u = new SpeechSynthesisUtterance(line.text);
      const voice = cachedVoice ?? pickChineseVoice();
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? 'zh-TW';
      u.volume = Math.min(1, vol);
      u.rate = (line.rate ?? 0.95) * (this.opts.rate?.() ?? 1);
      u.pitch = line.pitch ?? 1;
      u.onend = done;
      u.onerror = (e) => {
        if (e.error === 'interrupted' || e.error === 'canceled') return;
        this.subtitleOnly(line, my, done);
      };
      try {
        window.speechSynthesis.speak(u);
      } catch {
        this.subtitleOnly(line, my, done);
        return;
      }
      // 看門狗：若 onend 沒有觸發，依估計時間自動前進
      this.timers.push(window.setTimeout(done, this.estimateMs(line.text) * 2.2 + 3000));
      return;
    }

    this.subtitleOnly(line, my, done);
  }

  private subtitleOnly(line: StoryLine, my: number, done: () => void) {
    if (my !== this.token) return;
    this.lastMode = 'subtitle';
    this.timers.push(window.setTimeout(done, this.estimateMs(line.text)));
  }
}
