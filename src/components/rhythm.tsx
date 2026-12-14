import { engine, type BusName } from '../audio/engine';
import { TIMBRES } from '../data/rhythms';
import type { CadenceLimit, TimbreId } from '../data/types';
import { useBeat } from '../lib/hooks';

/** 跟著節拍跳動的圓形動畫 */
export function BeatCircle({ bpm, active, label, size = 'lg' }: { bpm: number; active: boolean; label?: string; size?: 'lg' | 'md' }) {
  const beat = useBeat();
  const dim = size === 'lg' ? 'h-44 w-44' : 'h-32 w-32';
  return (
    <div className={`relative mx-auto flex items-center justify-center ${dim}`}>
      <div className="absolute inset-0 rounded-full bg-sage/20" />
      {active && beat.i >= 0 && (
        <div
          key={beat.i}
          className={`absolute inset-0 rounded-full ${beat.accent ? 'bg-clay/45' : 'bg-sage/45'} animate-beat`}
        />
      )}
      <div className="relative flex h-[78%] w-[78%] flex-col items-center justify-center rounded-full bg-cream shadow-md ring-1 ring-line">
        <span className={`font-serif font-bold tabular-nums text-ink ${size === 'lg' ? 'text-5xl' : 'text-4xl'}`}>{Math.round(bpm)}</span>
        <span className="text-sm font-semibold text-ink-soft">{label ?? 'BPM'}</span>
      </div>
    </div>
  );
}

export function BpmStepper({
  value,
  limit,
  onChange,
  showSlider = true,
}: {
  value: number;
  limit: CadenceLimit;
  onChange: (v: number) => void;
  showSlider?: boolean;
}) {
  const set = (v: number) => onChange(Math.max(limit.min, Math.min(limit.max, v)));
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => set(value - limit.step)}
          aria-label="節拍減慢"
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl font-bold text-ink ring-1 ring-line active:scale-95"
        >
          −
        </button>
        <div className="text-center">
          <div className="font-serif text-4xl font-bold tabular-nums text-ink">{value}</div>
          <div className="text-sm text-ink-soft">BPM（每分鐘節拍數）</div>
        </div>
        <button
          onClick={() => set(value + limit.step)}
          aria-label="節拍加快"
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl font-bold text-ink ring-1 ring-line active:scale-95"
        >
          ＋
        </button>
      </div>
      {showSlider && (
        <div className="mt-3">
          <input
            type="range"
            min={limit.min}
            max={limit.max}
            step={limit.step}
            value={value}
            onChange={(e) => set(Number(e.target.value))}
            aria-label="節拍速度"
            className="rs-range w-full"
          />
          <div className="flex justify-between text-xs text-ink-soft">
            <span>慢 {limit.min}</span>
            <span>快 {limit.max}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function VolumeSlider({ bus, label, sub, value, onChange, icon }: { bus: BusName; label: string; sub: string; value: number; onChange: (v: number) => void; icon: string }) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between">
        <span className="flex items-center gap-2 font-bold text-ink">
          <span aria-hidden>{icon}</span>
          {label}
          <span className="text-xs font-normal text-ink-soft">{sub}</span>
        </span>
        <span className="text-sm tabular-nums text-ink-soft">{Math.round(value * 100)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        onChange={(e) => {
          const v = Number(e.target.value);
          engine.setVolume(bus, v);
          onChange(v);
        }}
        aria-label={`${label}音量`}
        className="rs-range w-full"
      />
    </label>
  );
}

export function TimbrePicker({ value, onChange }: { value: TimbreId; onChange: (t: TimbreId) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {TIMBRES.map((t) => (
        <button
          key={t.id}
          onClick={async () => {
            onChange(t.id);
            if (await engine.unlock()) engine.preview(t.id);
          }}
          aria-pressed={value === t.id}
          className={`rounded-2xl p-3 text-left transition active:scale-95 ${
            value === t.id ? 'bg-sage-deep text-white shadow-sm' : 'bg-white text-ink ring-1 ring-line'
          }`}
        >
          <div className="font-bold">{t.label}</div>
          <div className={`text-xs ${value === t.id ? 'text-white/80' : 'text-ink-soft'}`}>{t.description}</div>
        </button>
      ))}
    </div>
  );
}
