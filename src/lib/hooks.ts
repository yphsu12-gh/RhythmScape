import { useEffect, useRef, useState } from 'react';
import { engine } from '../audio/engine';

export const fmtTime = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const fmtMinutes = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m > 0 ? `${m} 分 ${s} 秒` : `${s} 秒`;
};

/** 活動計時器：以實際經過時間累計，不受計時器節流影響 */
export function useActivityClock(running: boolean, onTick?: (deltaSec: number) => void) {
  const [elapsed, setElapsed] = useState(0);
  const last = useRef<number | null>(null);
  const tickRef = useRef(onTick);
  tickRef.current = onTick;
  useEffect(() => {
    if (!running) {
      last.current = null;
      return;
    }
    last.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const d = (now - (last.current ?? now)) / 1000;
      last.current = now;
      setElapsed((e) => e + d);
      tickRef.current?.(d);
    }, 250);
    return () => window.clearInterval(id);
  }, [running]);
  return [elapsed, setElapsed] as const;
}

/** 訂閱節拍事件（用於視覺化） */
export function useBeat() {
  const [beat, setBeat] = useState<{ i: number; accent: boolean; at: number }>({ i: -1, accent: false, at: 0 });
  useEffect(() => {
    let off: (() => void) | undefined;
    const attach = () => {
      if (engine.metronome && !off) off = engine.metronome.onBeat((i, accent) => setBeat({ i, accent, at: performance.now() }));
    };
    attach();
    const id = window.setInterval(attach, 500);
    return () => {
      window.clearInterval(id);
      off?.();
    };
  }, []);
  return beat;
}

/** 螢幕常亮（若瀏覽器支援且允許；在內嵌框架中可能被拒絕） */
export function useWakeLock(active: boolean) {
  const [status, setStatus] = useState<'unsupported' | 'on' | 'off' | 'denied'>(
    typeof navigator !== 'undefined' && 'wakeLock' in navigator ? 'off' : 'unsupported',
  );
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: any = null;
    let cancelled = false;
    const req = async () => {
      try {
        lock = await (navigator as any).wakeLock.request('screen');
        if (!cancelled) setStatus('on');
      } catch {
        if (!cancelled) setStatus('denied');
      }
    };
    req();
    const vis = () => document.visibilityState === 'visible' && req();
    document.addEventListener('visibilitychange', vis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', vis);
      lock?.release?.().catch(() => {});
      setStatus('off');
    };
  }, [active]);
  return status;
}
