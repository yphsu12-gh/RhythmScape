import { useEffect, useRef, useState } from 'react';
import type { OutdoorConfig, SessionResult } from '../App';
import { engine } from '../audio/engine';
import { Narrator, unlockTTS } from '../audio/narrator';
import { LandscapeArt } from '../components/Art';
import { BeatCircle, BpmStepper, TimbrePicker, VolumeSlider } from '../components/rhythm';
import { Button, Card, Modal, Notice, Screen, StatusTag, Tag, TopBar } from '../components/ui';
import { OUTDOOR_LANDSCAPES } from '../data/landscapes';
import { clampBpm, OUTDOOR_CADENCE, TIMBRES } from '../data/rhythms';
import type { ActivityStatus, LandscapeId, StoryLine, TimbreId } from '../data/types';
import { fmtTime, useActivityClock, useWakeLock } from '../lib/hooks';

type Phase = 'ready' | 'running' | 'paused';

export function OutdoorPlayer({ cfg, onExit, onFinish }: { cfg: OutdoorConfig; onExit: () => void; onFinish: (r: SessionResult) => void }) {
  const startIdx = Math.max(0, OUTDOOR_LANDSCAPES.findIndex((l) => l.id === cfg.startLandscape));
  const [idx, setIdx] = useState(startIdx);
  const [phase, setPhase] = useState<Phase>('ready');
  const [bpm, setBpm] = useState(cfg.baseBpm);
  const [timbreOverride, setTimbreOverride] = useState<TimbreId | null>(null);
  const [rhythmOn, setRhythmOn] = useState(true);
  const [guide, setGuide] = useState(true);
  const [line, setLine] = useState<StoryLine | null>(null);
  const [vol, setVol] = useState({ landscape: engine.getVolume('landscape'), rhythm: engine.getVolume('rhythm'), voice: engine.getVolume('voice') });
  const [modal, setModal] = useState<'none' | 'end' | 'stop'>('none');
  const [showSound, setShowSound] = useState(false);
  const [displayBpm, setDisplayBpm] = useState(bpm);

  const ls = OUTDOOR_LANDSCAPES[idx];
  const timbre = timbreOverride ?? ls.defaultTimbre;
  const visited = useRef(new Set<LandscapeId>());
  const startedAt = useRef(new Date().toISOString());
  const narrator = useRef<Narrator | null>(null);
  if (!narrator.current) narrator.current = new Narrator({ onLine: setLine });

  const [elapsed] = useActivityClock(phase === 'running');
  const wake = useWakeLock(phase === 'running');

  // 切換地景：更換聲景與節拍「音色／重音」，但不改變使用者步頻
  useEffect(() => {
    if (phase === 'ready') return;
    visited.current.add(ls.id);
    engine.setScape(ls.ambience, ls.ambienceAudioUrl);
    engine.metronome.accent = ls.defaultAccent;
    if (guide) {
      const l: StoryLine = { speaker: '地景導覽', text: `抵達${ls.name}。${ls.intro}`, kind: 'narration', status: ls.introStatus };
      if (phase === 'running') narrator.current!.play([l]);
      else narrator.current!.prepare([l]);
    }
  }, [idx, phase === 'ready']); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (engine.metronome) engine.metronome.timbre = timbre;
  }, [timbre]);

  const nextRamp = useRef(1);
  useEffect(() => {
    if (phase !== 'ready' && engine.metronome) engine.metronome.setBpm(bpm, nextRamp.current);
    nextRamp.current = 1;
  }, [bpm]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase === 'ready') return;
    const id = window.setInterval(() => engine.metronome && setDisplayBpm(engine.metronome.currentBpm), 250);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(
    () => () => {
      narrator.current?.stop();
      engine.metronome?.stop();
      engine.stopScape();
      engine.resumeAll();
    },
    [],
  );

  const start = async () => {
    unlockTTS();
    if (!(await engine.unlock())) return;
    engine.metronome.timbre = timbre;
    engine.metronome.setBpm(bpm);
    if (rhythmOn) engine.metronome.start();
    setPhase('running');
  };
  const pause = async () => {
    narrator.current!.pause();
    await engine.pauseAll();
    setPhase('paused');
  };
  const resume = async () => {
    await engine.resumeAll();
    narrator.current!.resume();
    setPhase('running');
  };
  const toggleRhythm = () => {
    if (rhythmOn) engine.metronome?.stop();
    else if (phase !== 'ready') engine.metronome.start();
    setRhythmOn(!rhythmOn);
  };
  const next = () => {
    setTimbreOverride(null);
    setIdx((i) => (i + 1) % OUTDOOR_LANDSCAPES.length);
  };

  const applySuggestion = () => {
    // 20 秒漸進調整，不突然改變步伐
    nextRamp.current = 20;
    setBpm(clampBpm(cfg.baseBpm * ls.suggestedCadenceFactor, OUTDOOR_CADENCE));
  };

  const finish = (status: ActivityStatus) => {
    narrator.current?.stop();
    engine.metronome?.stop();
    engine.stopScape();
    engine.resumeAll();
    onFinish({
      mode: 'outdoor',
      startedAt: startedAt.current,
      durationSec: Math.round(elapsed),
      landscapes: [...visited.current],
      baseBpm: bpm,
      timbre,
      status,
    });
  };

  const emergencyStop = async () => {
    narrator.current?.pause();
    engine.metronome?.stop();
    setRhythmOn(false);
    await engine.pauseAll();
    setPhase('paused');
    setModal('stop');
  };

  const nextLs = OUTDOOR_LANDSCAPES[(idx + 1) % OUTDOOR_LANDSCAPES.length];
  const suggested = clampBpm(cfg.baseBpm * ls.suggestedCadenceFactor, OUTDOOR_CADENCE);

  return (
    <Screen>
      <TopBar
        title="散步節奏播放器"
        sub={`第 ${visited.current.size || 1} 站・${ls.name}`}
        onBack={() => (phase === 'ready' ? onExit() : setModal('end'))}
        right={
          phase !== 'ready' && (
            <button onClick={emergencyStop} className="min-h-11 shrink-0 rounded-full bg-danger px-4 text-sm font-bold text-white shadow-sm active:scale-95">
              ⚠ 不舒服，停止
            </button>
          )
        }
      />

      <Card className="overflow-hidden p-0">
        <div className="relative">
          <LandscapeArt id={ls.id} className="h-40 w-full" />
          <span className="absolute right-3 top-3">
            <Tag kind="placeholder">合成示意聲景</Tag>
          </span>
        </div>
        <div className="p-4">
          <div className="text-sm text-ink-soft">目前地景</div>
          <h2 className="font-serif text-2xl font-bold text-ink">{ls.name}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            <span className="rounded-full bg-sand px-2 py-0.5">🎵 聲音風格：{ls.soundStyle}</span>
            <span className="rounded-full bg-mist px-2 py-0.5 text-sage-darker">🚶 {ls.activityMode}</span>
          </div>
          {line && (
            <div className="mt-3 rounded-2xl bg-white p-3 ring-1 ring-line" aria-live="polite">
              <div className="mb-1 flex items-center gap-2 text-xs font-bold text-sage-deep">
                {line.speaker} <StatusTag status={line.status} />
              </div>
              <p className="leading-relaxed text-ink">{line.text}</p>
            </div>
          )}
        </div>
      </Card>

      <Card className="mt-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-sm text-ink-soft">活動時間</div>
            <div className="font-serif text-3xl font-bold tabular-nums text-ink">{fmtTime(elapsed)}</div>
          </div>
          <div className="text-right text-sm text-ink-soft">
            節拍音色
            <br />
            <b className="text-ink">{TIMBRES.find((t) => t.id === timbre)?.label}</b>
          </div>
        </div>
        <div className="mt-4">
          <BeatCircle bpm={phase === 'ready' ? bpm : displayBpm} active={phase === 'running' && rhythmOn} label="步頻 BPM" />
        </div>
        <div className="mt-4">
          <BpmStepper value={bpm} limit={OUTDOOR_CADENCE} onChange={setBpm} showSlider={false} />
        </div>
        <div className="mt-4 rounded-2xl bg-mist p-3 text-sm leading-relaxed text-sage-darker">
          <b>文化節奏 ≠ 你的步頻。</b>地景的鼓聲或人聲有自己的速度，你只要跟著自己的步頻走。
          {suggested !== bpm && (
            <>
              {' '}
              此地景建議「{ls.activityMode}」，約 {suggested} BPM。
              <button onClick={applySuggestion} disabled={phase === 'ready'} className="ml-1 font-bold text-clay-deep underline disabled:opacity-40">
                20 秒內漸進套用
              </button>
            </>
          )}
        </div>
        <Button variant={rhythmOn ? 'secondary' : 'primary'} className="mt-3 w-full" onClick={toggleRhythm}>
          {rhythmOn ? '🔇 關閉節拍（聲景繼續）' : '🔊 開啟節拍'}
        </Button>
      </Card>

      <Card className="mt-4 space-y-4">
        <VolumeSlider bus="landscape" icon="🌳" label="聲景音量" sub="Landscape" value={vol.landscape} onChange={(v) => setVol({ ...vol, landscape: v })} />
        <VolumeSlider bus="rhythm" icon="🥁" label="節拍音量" sub="Rhythm" value={vol.rhythm} onChange={(v) => setVol({ ...vol, rhythm: v })} />
        <VolumeSlider bus="voice" icon="🗣" label="到站導覽" sub="Guide" value={vol.voice} onChange={(v) => setVol({ ...vol, voice: v })} />
        <label className="flex items-center gap-3 text-sm text-ink">
          <input type="checkbox" className="h-5 w-5 accent-sage-deep" checked={guide} onChange={(e) => setGuide(e.target.checked)} />
          抵達地景時播放簡短語音導覽
        </label>
        <button onClick={() => setShowSound(!showSound)} className="text-sm font-bold text-sage-deep underline">
          {showSound ? '收起音色設定' : '更換節拍音色'}
        </button>
        {showSound && <TimbrePicker value={timbre} onChange={setTimbreOverride} />}
      </Card>

      <Card className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm text-ink-soft">下一個地景</div>
            <div className="truncate font-bold text-ink">{nextLs.name}</div>
          </div>
          <Button variant="secondary" onClick={next} disabled={phase === 'ready'}>
            📍 模擬抵達下一站
          </Button>
        </div>
        <p className="mt-2 text-xs text-ink-soft">
          <Tag kind="demo">Demo</Tag> 目前以按鈕模擬 GPS 觸發；未來將以地理圍欄自動切換（Future Feature）。
        </p>
      </Card>

      <div className="mt-4">
        <Notice>
          📱 請保持螢幕開啟並注意路況。鎖定螢幕或切換 App 時，聲音可能暫停（背景播放：尚未支援）。{wake === 'on' && ' 已啟用螢幕常亮。'}
        </Notice>
      </div>

      <Button variant="ghost" className="mt-4 w-full" onClick={() => (phase === 'ready' ? onExit() : setModal('end'))}>
        結束活動
      </Button>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pb-4 pt-3 backdrop-blur">
        <div className="mx-auto max-w-xl">
          {phase === 'ready' ? (
            <Button big variant="clay" className="w-full" onClick={start}>
              ▶ 開始散步
            </Button>
          ) : phase === 'running' ? (
            <Button big className="w-full" onClick={pause}>
              ❚❚ 暫停
            </Button>
          ) : (
            <Button big variant="clay" className="w-full" onClick={resume}>
              ▶ 繼續
            </Button>
          )}
        </div>
      </div>

      <Modal open={modal === 'end'} title="要結束這次散步嗎？" onClose={() => setModal('none')}>
        <p className="mb-4 text-ink-soft">已散步 {fmtTime(elapsed)}，經過 {visited.current.size} 個地景。</p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => setModal('none')}>
            繼續散步
          </Button>
          <Button onClick={() => finish('completed')}>結束活動</Button>
        </div>
      </Modal>

      <Modal open={modal === 'stop'} title="已停止">
        <div className="space-y-2 text-ink">
          <p className="font-bold">請先移到安全的地方，坐下或扶著穩固的物體休息。</p>
          <p className="text-ink-soft">若出現胸痛、胸悶、呼吸困難、嚴重頭暈或意識不清，請立即就醫或撥打 119。</p>
        </div>
        <div className="mt-4 grid gap-3">
          <Button variant="danger" onClick={() => finish('stopped-discomfort')}>
            結束並記錄
          </Button>
          <Button variant="secondary" onClick={() => setModal('none')}>
            我好多了，回到播放器（目前為暫停）
          </Button>
        </div>
      </Modal>
    </Screen>
  );
}
