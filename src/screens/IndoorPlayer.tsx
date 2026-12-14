import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { IndoorConfig, SessionResult } from '../App';
import { engine } from '../audio/engine';
import { Narrator, pickChineseVoice, ttsSupported, unlockTTS } from '../audio/narrator';
import { LandscapeArt } from '../components/Art';
import { BeatCircle, VolumeSlider } from '../components/rhythm';
import { Button, Card, Modal, Notice, Screen, StatusTag, Tag, TopBar } from '../components/ui';
import { ACTIVITY_MAP } from '../data/activities';
import { LANDSCAPE_MAP } from '../data/landscapes';
import { clampBpm } from '../data/rhythms';
import { STORY_MAP } from '../data/stories';
import type { ActivityStatus, LandscapeId, StoryLine } from '../data/types';
import { fmtTime, useActivityClock, useWakeLock } from '../lib/hooks';

type Phase = 'ready' | 'running' | 'paused';

export function IndoorPlayer({
  cfg,
  ttsRate,
  onExit,
  onFinish,
}: {
  cfg: IndoorConfig;
  ttsRate: number;
  onExit: () => void;
  onFinish: (r: SessionResult) => void;
}) {
  const story = STORY_MAP[cfg.storyId ?? 'ep01'];
  const act = ACTIVITY_MAP[cfg.activityId];
  const target = cfg.durationMin * 60;

  const [phase, setPhase] = useState<Phase>('ready');
  const [line, setLine] = useState<StoryLine | null>(null);
  const [rhythmOn, setRhythmOn] = useState(true);
  const [baseBpm, setBaseBpm] = useState(cfg.baseBpm);
  const [followChapter, setFollowChapter] = useState(true);
  const [displayBpm, setDisplayBpm] = useState(cfg.baseBpm);
  const [vol, setVol] = useState({
    voice: engine.getVolume('voice'),
    landscape: engine.getVolume('landscape'),
    rhythm: engine.getVolume('rhythm'),
  });
  const [modal, setModal] = useState<'none' | 'end' | 'stop'>('none');
  const [audioError, setAudioError] = useState(false);
  const [voiceMissing, setVoiceMissing] = useState(false);

  const storyPos = useRef(0);
  const [storyPosView, setStoryPosView] = useState(0);
  const firedCues = useRef(new Set<string>());
  const lastChapter = useRef(-1);
  const visited = useRef(new Set<LandscapeId>());
  const startedAt = useRef(new Date().toISOString());
  const finished = useRef(false);

  const narrator = useRef<Narrator | null>(null);
  if (!narrator.current) narrator.current = new Narrator({ onLine: (l) => setLine(l), rate: () => ttsRate });

  const chapterIndexAt = useCallback(
    (pos: number) => {
      const f = Math.min(0.9999, pos / target);
      const i = story.chapters.findIndex((c) => f >= c.range[0] && f < c.range[1]);
      return i < 0 ? story.chapters.length - 1 : i;
    },
    [story, target],
  );
  const chapterIdx = chapterIndexAt(storyPosView);
  const chapter = story.chapters[chapterIdx];
  const factor = followChapter ? chapter.rhythm.bpmFactor : 1;
  const effectiveBpm = clampBpm(baseBpm * factor, act.cadence);

  // ---- 計時：活動時間與故事進度 ----
  const [elapsed] = useActivityClock(phase === 'running', (d) => {
    storyPos.current = Math.min(target, storyPos.current + d);
    setStoryPosView(storyPos.current);
    // 章節中段提示
    const ci = chapterIndexAt(storyPos.current);
    const ch = story.chapters[ci];
    const local = (storyPos.current / target - ch.range[0]) / (ch.range[1] - ch.range[0]);
    ch.cues?.forEach((c, k) => {
      const key = `${ch.id}-${k}`;
      if (local >= c.at && !firedCues.current.has(key)) {
        firedCues.current.add(key);
        narrator.current!.interject(c.line);
      }
    });
  });

  const finish = useCallback(
    (status: ActivityStatus) => {
      if (finished.current) return;
      finished.current = true;
      narrator.current?.stop();
      if (status === 'completed') engine.playChime();
      engine.metronome?.stop();
      engine.stopScape();
      engine.resumeAll();
      onFinish({
        mode: 'indoor',
        startedAt: startedAt.current,
        durationSec: Math.round(elapsed),
        targetSec: target,
        activityId: cfg.activityId,
        storyId: story.id,
        landscapes: [...visited.current],
        baseBpm,
        beatMapping: act.beatMappings.find((m) => m.id === cfg.beatMappingId)?.label,
        timbre: cfg.timbre,
        status,
      });
    },
    [elapsed, target, cfg, story, baseBpm, act, onFinish],
  );

  // 到達設定時間 → 完成
  useEffect(() => {
    if (phase === 'running' && elapsed >= target) finish('completed');
  }, [elapsed, target, phase, finish]);

  // ---- 章節切換：旁白、聲景、節拍漸變 ----
  useEffect(() => {
    if (phase === 'ready') return;
    if (chapterIdx === lastChapter.current) return;
    const first = lastChapter.current === -1;
    lastChapter.current = chapterIdx;
    const ls = LANDSCAPE_MAP[chapter.landscape];
    visited.current.add(ls.id);
    engine.setScape(ls.ambience, ls.ambienceAudioUrl);
    engine.metronome.accent = ls.defaultAccent;
    // 漸進調整節拍（不會突然改變運動速度）
    engine.metronome.setBpm(effectiveBpm, first ? 0 : chapter.rhythm.rampSec);
    if (phase === 'running') narrator.current!.play(chapter.lines);
    else narrator.current!.prepare(chapter.lines); // 暫停中切換章節：排好旁白，按「繼續」才開始念
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterIdx, phase]);

  // 使用者手動調整節拍或切換「跟隨章節」：1 秒平滑過渡
  const prevEff = useRef(effectiveBpm);
  useEffect(() => {
    if (phase === 'ready' || !engine.metronome) return;
    if (prevEff.current === effectiveBpm) return;
    prevEff.current = effectiveBpm;
    engine.metronome.setBpm(effectiveBpm, 1);
  }, [baseBpm, followChapter]); // eslint-disable-line react-hooks/exhaustive-deps

  // 章節切換後更新參考值（避免上方 effect 把章節漸變縮短成 1 秒）
  useEffect(() => {
    prevEff.current = effectiveBpm;
  }, [chapterIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  // 顯示目前實際節拍（漸變中會逐步改變）
  useEffect(() => {
    if (phase === 'ready') return;
    const id = window.setInterval(() => engine.metronome && setDisplayBpm(engine.metronome.currentBpm), 250);
    return () => window.clearInterval(id);
  }, [phase]);

  // 離開畫面時清理
  useEffect(
    () => () => {
      narrator.current?.stop();
      engine.metronome?.stop();
      engine.stopScape();
      engine.resumeAll();
    },
    [],
  );

  const wake = useWakeLock(phase === 'running');

  // ---- 控制 ----
  const start = async () => {
    unlockTTS();
    const ok = await engine.unlock();
    if (!ok) {
      setAudioError(true);
      return;
    }
    setVoiceMissing(ttsSupported() && !pickChineseVoice());
    engine.metronome.timbre = cfg.timbre;
    engine.metronome.setBpm(effectiveBpm);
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

  const jumpChapter = (dir: -1 | 1) => {
    const i = Math.max(0, Math.min(story.chapters.length - 1, chapterIdx + dir));
    if (i === chapterIdx && dir === -1) {
      // 已在第一章：重新播放本章旁白
      narrator.current!.play(chapter.lines);
      if (phase === 'paused') narrator.current!.pause();
      return;
    }
    storyPos.current = story.chapters[i].range[0] * target + 0.05;
    setStoryPosView(storyPos.current);
  };

  const emergencyStop = async () => {
    // 立即停止節拍與所有聲音；若使用者稍後選擇繼續，節拍維持關閉，需手動再開啟
    narrator.current?.pause();
    engine.metronome?.stop();
    setRhythmOn(false);
    await engine.pauseAll();
    setPhase('paused');
    setModal('stop');
  };

  const ls = LANDSCAPE_MAP[chapter.landscape];
  const storyProgress = storyPosView / target;
  const actProgress = Math.min(1, elapsed / target);

  const subtitle = useMemo(() => {
    if (phase === 'ready') return null;
    return line;
  }, [line, phase]);

  return (
    <Screen>
      <TopBar
        title={story.title}
        sub={`${story.code}・第 ${chapterIdx + 1} / ${story.chapters.length} 章`}
        onBack={() => (phase === 'ready' ? onExit() : setModal('end'))}
        right={
          phase !== 'ready' && (
            <button
              onClick={emergencyStop}
              className="min-h-11 shrink-0 rounded-full bg-danger px-4 text-sm font-bold text-white shadow-sm active:scale-95"
            >
              ⚠ 不舒服，停止
            </button>
          )
        }
      />

      {/* ===== 上半部：故事 ===== */}
      <Card className="overflow-hidden p-0">
        <div className="relative">
          <LandscapeArt id={ls.id} className="h-36 w-full" />
          <div className="absolute bottom-2 left-3 flex flex-wrap gap-1">
            <span className="rounded-full bg-ink/75 px-3 py-1 text-sm font-bold text-white">{chapter.title}</span>
            <span className="rounded-full bg-cream/90 px-3 py-1 text-xs font-bold text-ink">{chapter.rhythm.label}</span>
          </div>
          <span className="absolute right-3 top-3">
            <Tag kind="placeholder">合成示意聲景</Tag>
          </span>
        </div>
        <div className="p-4">
          <div className="min-h-[6.5rem] rounded-2xl bg-white p-4 ring-1 ring-line" aria-live="polite">
            {subtitle ? (
              <>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className={`text-sm font-bold ${subtitle.kind === 'cue' ? 'text-clay-deep' : 'text-sage-deep'}`}>
                    {subtitle.speaker}
                  </span>
                  <StatusTag status={subtitle.status} />
                </div>
                <p className="font-serif text-lg leading-relaxed text-ink">{subtitle.text}</p>
              </>
            ) : (
              <p className="text-base leading-relaxed text-ink-soft">
                {phase === 'ready' ? '按下「開始」後，故事旁白、地景聲與節拍會一起出現。' : '（旁白暫歇，地景聲與節拍持續中）'}
              </p>
            )}
          </div>
          {/* 故事進度與章節標記 */}
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs text-ink-soft">
              <span>故事進度</span>
              <span>{Math.round(storyProgress * 100)}%</span>
            </div>
            <div className="relative h-3 rounded-full bg-sand">
              <div className="h-3 rounded-full bg-clay transition-[width] duration-300" style={{ width: `${storyProgress * 100}%` }} />
              {story.chapters.slice(1).map((c) => (
                <span key={c.id} className="absolute top-0 h-3 w-0.5 bg-paper" style={{ left: `${c.range[0] * 100}%` }} />
              ))}
            </div>
            {story.fullDemo && (
              <div className="mt-1 flex text-[11px] text-ink-soft">
                {story.chapters.map((c, i) => (
                  <span
                    key={c.id}
                    className={`truncate ${i === chapterIdx ? 'font-bold text-clay-deep' : ''}`}
                    style={{ width: `${(c.range[1] - c.range[0]) * 100}%` }}
                  >
                    {c.title}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* ===== 中間：節奏 ===== */}
      <Card className="mt-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-ink-soft">活動時間</div>
            <div className="font-serif text-2xl font-bold tabular-nums text-ink">
              {fmtTime(elapsed)} <span className="text-base font-normal text-ink-soft">/ {fmtTime(target)}</span>
            </div>
          </div>
          <div className="text-right text-sm text-ink-soft">
            {act.name}
            <br />
            {act.beatMappings.find((m) => m.id === cfg.beatMappingId)?.label}
          </div>
        </div>
        <div className="mt-2 h-2 rounded-full bg-sand">
          <div className="h-2 rounded-full bg-sage-deep transition-[width] duration-300" style={{ width: `${actProgress * 100}%` }} />
        </div>

        <div className="mt-5">
          <BeatCircle bpm={phase === 'ready' ? effectiveBpm : displayBpm} active={phase === 'running' && rhythmOn} />
        </div>
        <p className="mt-2 text-center text-sm text-ink-soft">
          你的舒適節拍 {baseBpm}
          {followChapter && chapter.rhythm.bpmFactor !== 1 && ` × 本章建議 ${Math.round(chapter.rhythm.bpmFactor * 100)}%`}
          {Math.abs(displayBpm - effectiveBpm) > 0.6 && phase !== 'ready' && <span className="text-clay-deep">（漸進調整中…）</span>}
        </p>

        <div className="mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-3">
          <button
            onClick={() => setBaseBpm((b) => Math.max(act.cadence.min, b - act.cadence.step))}
            aria-label="節拍減慢"
            className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl font-bold text-ink ring-1 ring-line active:scale-95"
          >
            −
          </button>
          <Button variant={rhythmOn ? 'secondary' : 'primary'} onClick={toggleRhythm}>
            {rhythmOn ? '🔇 關閉節拍（故事繼續）' : '🔊 開啟節拍'}
          </Button>
          <button
            onClick={() => setBaseBpm((b) => Math.min(act.cadence.max, b + act.cadence.step))}
            aria-label="節拍加快"
            className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl font-bold text-ink ring-1 ring-line active:scale-95"
          >
            ＋
          </button>
        </div>
        <label className="mt-3 flex items-center gap-3 text-sm text-ink">
          <input type="checkbox" className="h-5 w-5 accent-sage-deep" checked={followChapter} onChange={(e) => setFollowChapter(e.target.checked)} />
          依章節建議漸進調整節拍（暖身、放慢與緩和）
        </label>
      </Card>

      {/* ===== 下半部：聲音控制 ===== */}
      <Card className="mt-4 space-y-4">
        <VolumeSlider bus="voice" icon="🗣" label="故事旁白" sub="Story Voice" value={vol.voice} onChange={(v) => setVol({ ...vol, voice: v })} />
        <VolumeSlider bus="landscape" icon="🌳" label="地景背景聲" sub="Landscape Sound" value={vol.landscape} onChange={(v) => setVol({ ...vol, landscape: v })} />
        <VolumeSlider bus="rhythm" icon="🥁" label="運動節拍" sub="Exercise Rhythm" value={vol.rhythm} onChange={(v) => setVol({ ...vol, rhythm: v })} />
        {ttsSupported() && <p className="text-xs text-ink-soft">註：瀏覽器語音（TTS）的音量會在下一句開始時生效；調到 0 時只顯示字幕。</p>}
      </Card>

      <div className="mt-4 space-y-2">
        {!ttsSupported() && <Notice tone="warn">此瀏覽器不支援語音合成，旁白將以字幕呈現。</Notice>}
        {voiceMissing && <Notice tone="warn">找不到中文語音，旁白可能以其他語音朗讀；可於系統設定安裝中文語音。</Notice>}
        {audioError && <Notice tone="warn">無法啟動音訊。請確認裝置未靜音，並再按一次「開始」。</Notice>}
        <Notice>
          📱 請保持螢幕開啟。手機鎖定螢幕或切換到其他 App 時，瀏覽器可能暫停聲音（背景播放：尚未支援）。
          {wake === 'on' && ' 已啟用螢幕常亮。'}
        </Notice>
      </div>

      <Button variant="ghost" className="mt-4 w-full" onClick={() => (phase === 'ready' ? onExit() : setModal('end'))}>
        結束活動
      </Button>

      {/* ===== 底部固定控制列 ===== */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pb-4 pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <Button variant="secondary" onClick={() => jumpChapter(-1)} disabled={phase === 'ready'} ariaLabel="上一章">
            ⏮ 上一章
          </Button>
          {phase === 'ready' ? (
            <Button big variant="clay" className="flex-1" onClick={start}>
              ▶ 開始
            </Button>
          ) : phase === 'running' ? (
            <Button big className="flex-1" onClick={pause}>
              ❚❚ 暫停
            </Button>
          ) : (
            <Button big variant="clay" className="flex-1" onClick={resume}>
              ▶ 繼續
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={() => jumpChapter(1)}
            disabled={phase === 'ready' || chapterIdx >= story.chapters.length - 1}
            ariaLabel="下一章"
          >
            下一章 ⏭
          </Button>
        </div>
      </div>

      <Modal open={modal === 'end'} title="要結束這次活動嗎？" onClose={() => setModal('none')}>
        <p className="mb-4 text-ink-soft">已活動 {fmtTime(elapsed)}。結束後可以填寫簡單回饋。</p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => setModal('none')}>
            繼續活動
          </Button>
          <Button onClick={() => finish(elapsed >= target ? 'completed' : 'ended-early')}>結束活動</Button>
        </div>
      </Modal>

      <Modal open={modal === 'stop'} title="已停止運動">
        <div className="space-y-2 text-ink">
          <p className="font-bold">請先停下來，坐下或扶著穩固的地方休息。</p>
          <p className="text-ink-soft">慢慢呼吸。若出現胸痛、胸悶、呼吸困難、嚴重頭暈或意識不清，請立即就醫或撥打 119。</p>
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
