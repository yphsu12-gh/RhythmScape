import { useEffect, useState } from 'react';
import type { IndoorConfig } from '../App';
import { engine } from '../audio/engine';
import { ActivityArt } from '../components/Art';
import { BeatCircle, BpmStepper, TimbrePicker } from '../components/rhythm';
import { Button, Card, Chip, Notice, Screen, SectionTitle, TopBar } from '../components/ui';
import { ACTIVITY_MAP, DURATIONS, GENERAL_SAFETY, INDOOR_ACTIVITIES } from '../data/activities';
import type { IndoorActivityId, TimbreId } from '../data/types';
import type { Prefs } from '../lib/storage';

export function IndoorSetup({
  initial,
  prefs,
  onPrefs,
  onBack,
  onNext,
}: {
  initial: IndoorConfig | null;
  prefs: Prefs;
  onPrefs: (p: Partial<Prefs>) => void;
  onBack: () => void;
  onNext: (cfg: IndoorConfig) => void;
}) {
  const [activityId, setActivityId] = useState<IndoorActivityId | null>(initial?.activityId ?? null);
  const [duration, setDuration] = useState(initial?.durationMin ?? 15);
  const [bpm, setBpm] = useState(initial?.baseBpm ?? 96);
  const [mapping, setMapping] = useState(initial?.beatMappingId ?? 'step');
  const [timbre, setTimbre] = useState<TimbreId>(initial?.timbre ?? 'wood');
  const [previewing, setPreviewing] = useState(false);

  const act = activityId ? ACTIVITY_MAP[activityId] : null;

  const chooseActivity = (id: IndoorActivityId) => {
    const a = ACTIVITY_MAP[id];
    setActivityId(id);
    setBpm(a.cadence.default);
    setMapping(a.beatMappings[0].id);
    setTimbre(a.defaultTimbre);
  };

  useEffect(() => {
    if (previewing && engine.metronome) {
      engine.metronome.timbre = timbre;
      engine.metronome.setBpm(bpm);
    }
  }, [bpm, timbre, previewing]);

  useEffect(() => () => engine.metronome?.stop(), []);

  const togglePreview = async () => {
    if (previewing) {
      engine.metronome.stop();
      setPreviewing(false);
      return;
    }
    if (!(await engine.unlock())) return;
    engine.metronome.timbre = timbre;
    engine.metronome.accent = 'none';
    engine.metronome.setBpm(bpm);
    engine.metronome.start();
    setPreviewing(true);
  };

  const movesPerMin = act ? Math.round(bpm * (act.beatMappings.find((m) => m.id === mapping)?.movesPerBeat ?? 1)) : 0;
  const unit = activityId === 'seated' ? '個動作' : '步';

  return (
    <Screen>
      <TopBar title="室內聲音運動" sub="Indoor Audio Journey・活動設定" onBack={onBack} />

      <SectionTitle step="1">選擇活動方式</SectionTitle>
      <div className="grid gap-3">
        {INDOOR_ACTIVITIES.map((a) => (
          <button
            key={a.id}
            onClick={() => chooseActivity(a.id)}
            aria-pressed={activityId === a.id}
            className={`flex items-center gap-4 rounded-3xl p-4 text-left transition active:scale-[0.99] ${
              activityId === a.id ? 'bg-sage-deep text-white shadow-md' : 'bg-cream text-ink ring-1 ring-line'
            }`}
          >
            <ActivityArt id={a.id} className="h-20 w-20 shrink-0" />
            <div className="min-w-0">
              <div className="text-xl font-bold">{a.name}</div>
              <div className={`text-sm ${activityId === a.id ? 'text-white/80' : 'text-ink-soft'}`}>{a.nameEn}</div>
              <div className={`mt-1 text-sm leading-snug ${activityId === a.id ? 'text-white/90' : 'text-ink-soft'}`}>{a.description}</div>
              <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-bold ${activityId === a.id ? 'bg-white/20' : 'bg-sand text-ink'}`}>
                {a.intensity}
              </span>
            </div>
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-ink-soft">三種活動的運動強度不同，請依身體狀況選擇。</p>

      {act && (
        <>
          <SectionTitle step="2">選擇活動時間</SectionTitle>
          <div className="grid grid-cols-4 gap-2">
            {DURATIONS.map((d) => (
              <Chip key={d} selected={duration === d} onClick={() => setDuration(d)}>
                {d} 分
              </Chip>
            ))}
          </div>

          <SectionTitle step="3">調整個人節奏</SectionTitle>
          <Card>
            <BeatCircle bpm={bpm} active={previewing} size="md" />
            <div className="mt-4">
              <BpmStepper value={bpm} limit={act.cadence} onChange={setBpm} />
            </div>
            <Button variant={previewing ? 'secondary' : 'primary'} className="mt-4 w-full" onClick={togglePreview}>
              {previewing ? '■ 停止試聽' : '▶ 試聽節拍'}
            </Button>

            <div className="mt-5">
              <div className="mb-2 font-bold text-ink">節拍與動作的對應</div>
              <div className="grid grid-cols-2 gap-2">
                {act.beatMappings.map((m) => (
                  <Chip key={m.id} selected={mapping === m.id} onClick={() => setMapping(m.id)}>
                    {m.label}
                  </Chip>
                ))}
              </div>
              <p className="mt-3 rounded-2xl bg-white p-3 text-sm leading-relaxed text-ink-soft ring-1 ring-line">
                節拍 <b className="text-ink">{bpm} BPM</b>，依你選的對應方式，約為每分鐘 <b className="text-ink">{movesPerMin} {unit}</b>。
                <br />
                這是依設定推算的引導值，<b>不是</b>實際量測。
              </p>
            </div>

            <div className="mt-4 rounded-2xl bg-mist p-3 text-sm leading-relaxed text-sage-darker">
              💡 <b>舒適節奏</b>：活動時仍能自然說話、呼吸不急促。覺得太快就按「−」。
              {act.id === 'jog' && ' 不需要追求每分鐘 180 步。'}
            </div>
          </Card>

          <SectionTitle>節拍音色</SectionTitle>
          <TimbrePicker value={timbre} onChange={setTimbre} />

          <SectionTitle>安全提醒</SectionTitle>
          <Notice tone="warn">
            <ul className="list-disc space-y-1 pl-5">
              {[...GENERAL_SAFETY, ...act.safety].map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </Notice>
          <label className="mt-3 flex min-h-12 items-center gap-3 rounded-2xl bg-cream px-4 ring-1 ring-line">
            <input
              type="checkbox"
              className="h-6 w-6 accent-sage-deep"
              checked={prefs.safetyAck}
              onChange={(e) => onPrefs({ safetyAck: e.target.checked })}
            />
            <span className="font-semibold text-ink">我已了解，會依自己的身體狀況調整</span>
          </label>

          <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-paper via-paper to-paper/0 px-4 pb-4 pt-6">
            <div className="mx-auto max-w-xl">
              <Button
                big
                variant="clay"
                className="w-full"
                disabled={!prefs.safetyAck}
                onClick={() => {
                  engine.metronome?.stop();
                  onNext({ activityId: act.id, durationMin: duration, baseBpm: bpm, beatMappingId: mapping, timbre });
                }}
              >
                下一步：選擇聲音故事 →
              </Button>
            </div>
          </div>
        </>
      )}
    </Screen>
  );
}
