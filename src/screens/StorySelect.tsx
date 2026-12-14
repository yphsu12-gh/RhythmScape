import type { IndoorConfig } from '../App';
import { LandscapeArt } from '../components/Art';
import { Button, Card, Screen, Tag, TopBar } from '../components/ui';
import { ACTIVITY_MAP } from '../data/activities';
import { STORIES } from '../data/stories';

export function StorySelect({ cfg, onBack, onStart }: { cfg: IndoorConfig; onBack: () => void; onStart: (storyId: string) => void }) {
  const act = ACTIVITY_MAP[cfg.activityId];
  return (
    <Screen>
      <TopBar title="聲音故事" sub={`${act.name}・${cfg.durationMin} 分鐘・${cfg.baseBpm} BPM`} onBack={onBack} />
      <p className="mb-4 text-base text-ink-soft">選一個故事，讓蘆洲的聲音陪你活動。</p>
      <div className="space-y-4">
        {STORIES.map((s) => (
          <Card key={s.id} className="overflow-hidden p-0">
            <div className="relative">
              <LandscapeArt id={s.cover} className="h-36 w-full" />
              <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-sm font-bold text-white">{s.code}</span>
              <span className="absolute right-3 top-3">
                {s.fullDemo ? <Tag kind="general">完整示範</Tag> : <Tag kind="demo">概念試聽 Demo</Tag>}
              </span>
            </div>
            <div className="p-5">
              <h2 className="font-serif text-2xl font-bold text-ink">{s.title}</h2>
              <p className="text-sm text-ink-soft">{s.titleEn}</p>
              <p className="mt-2 leading-relaxed text-ink">{s.summary}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                <span>🎧 {s.contents}</span>
                <span>⏱ {s.lengthLabel}</span>
                {s.fullDemo && <span>📖 {s.chapters.length} 個章節</span>}
              </div>
              <Button big variant={s.fullDemo ? 'clay' : 'primary'} className="mt-4 w-full" onClick={() => onStart(s.id)}>
                開始體驗
              </Button>
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-center text-xs leading-relaxed text-ink-soft">
        故事中的人物對話為虛構情節；涉及地方文化的描述標示為「待田野核實」。
      </p>
    </Screen>
  );
}
