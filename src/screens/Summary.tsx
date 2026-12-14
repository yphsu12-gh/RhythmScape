import { useState } from 'react';
import type { SessionResult } from '../App';
import { Button, Card, Chip, Notice, Screen, TopBar } from '../components/ui';
import { ACTIVITY_MAP } from '../data/activities';
import { LANDSCAPE_MAP } from '../data/landscapes';
import { STORY_MAP } from '../data/stories';
import { TIMBRES } from '../data/rhythms';
import type { ActivityStatus, Feedback } from '../data/types';
import { fmtMinutes } from '../lib/hooks';
import { APP_VERSION, loadPrefs, saveRecord, storageAvailable, uid } from '../lib/storage';

export const STATUS_LABEL: Record<ActivityStatus, string> = {
  completed: '✅ 完成設定時間',
  'ended-early': '⏹ 提前結束',
  'stopped-discomfort': '⚠ 因不適停止',
};

export function Summary({ result, onHome, onRecords }: { result: SessionResult; onHome: () => void; onRecords: () => void }) {
  const [fb, setFb] = useState<Feedback>({});
  const [saved, setSaved] = useState<'no' | 'yes' | 'memory'>('no');
  const indoor = result.mode === 'indoor';
  const participantId = loadPrefs().participantId;

  const Q = <K extends keyof Feedback>({ k, q, opts }: { k: K; q: string; opts: NonNullable<Feedback[K]>[] }) => (
    <div className="mt-5">
      <div className="mb-2 font-bold text-ink">{q}</div>
      <div className="grid grid-cols-3 gap-2">
        {opts.map((o) => (
          <Chip key={o} selected={fb[k] === o} onClick={() => setFb({ ...fb, [k]: o })}>
            {o}
          </Chip>
        ))}
      </div>
    </div>
  );

  const rows: [string, string][] = [
    ['受測者代號', participantId || '未填'],
    ['活動模式', indoor ? '室內聲音運動' : '戶外地景散步'],
    ['本次活動時間', fmtMinutes(result.durationSec) + (result.targetSec ? `（設定 ${result.targetSec / 60} 分鐘）` : '')],
    ['活動方式', indoor && result.activityId ? ACTIVITY_MAP[result.activityId].name : '散步'],
    indoor
      ? ['聆聽的故事', result.storyId ? `${STORY_MAP[result.storyId].code} ${STORY_MAP[result.storyId].title}` : '—']
      : ['經過的地景', result.landscapes.map((l) => LANDSCAPE_MAP[l].name).join('、') || '—'],
    ['設定的節奏', `${result.baseBpm} BPM・${TIMBRES.find((t) => t.id === result.timbre)?.label ?? ''}${result.beatMapping ? `・${result.beatMapping}` : ''}`],
    ['完成狀態', STATUS_LABEL[result.status]],
  ];

  const save = () => {
    const ok = saveRecord({ ...result, id: uid(), participantId, feedback: fb, appVersion: APP_VERSION });
    setSaved(ok && storageAvailable() ? 'yes' : 'memory');
  };

  return (
    <Screen>
      <TopBar title="活動結束" sub="Exercise Summary" />
      <div className="mb-4 rounded-3xl bg-clay-soft p-5 text-center">
        <div className="text-4xl">{result.status === 'stopped-discomfort' ? '🌿' : '🎉'}</div>
        <p className="mt-2 font-serif text-2xl font-bold text-clay-deep">
          {result.status === 'stopped-discomfort' ? '好好休息，身體最重要。' : '辛苦了！謝謝你跟著蘆洲的節奏動一動。'}
        </p>
      </div>

      <Card>
        <dl className="divide-y divide-line">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 text-ink-soft">{k}</dt>
              <dd className="text-right font-semibold text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-ink-soft">本原型未連接步數或心率感測器，因此不顯示步數、熱量或健康成效。</p>
      </Card>

      <Card className="mt-4">
        <h2 className="font-serif text-xl font-bold text-ink">簡單回饋</h2>
        {Q({ k: "effort", q: "今天的運動感覺如何？", opts: ['很輕鬆', '剛剛好', '有點累'] })}
        {Q({ k: "motivation", q: indoor ? '故事是否讓你更願意持續活動？' : '地景聲音是否讓你更願意持續活動？', opts: ['是', '普通', '否'] })}
        {Q({ k: "again", q: "是否願意再次體驗？", opts: ['願意', '不確定', '不願意'] })}

        {saved === 'no' ? (
          <Button big className="mt-6 w-full" onClick={save}>
            儲存紀錄與回饋
          </Button>
        ) : (
          <div className="mt-6">
            <Notice tone={saved === 'yes' ? 'info' : 'warn'}>
              {saved === 'yes'
                ? '已儲存在這台裝置的瀏覽器中（不會上傳到任何伺服器）。'
                : '此瀏覽器無法長期儲存，紀錄只保留到關閉頁面為止。'}
            </Notice>
          </div>
        )}
      </Card>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button variant="secondary" big onClick={onRecords}>
          查看紀錄
        </Button>
        <Button variant="clay" big onClick={onHome}>
          回首頁
        </Button>
      </div>
    </Screen>
  );
}
