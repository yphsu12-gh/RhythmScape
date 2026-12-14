import { useState } from 'react';
import { Button, Card, Modal, Notice, Screen, TopBar } from '../components/ui';
import { ACTIVITY_MAP } from '../data/activities';
import { STORY_MAP } from '../data/stories';
import { fmtMinutes } from '../lib/hooks';
import { clearRecords, loadRecords, storageAvailable } from '../lib/storage';
import { STATUS_LABEL } from './Summary';

export function Records({ onBack }: { onBack: () => void }) {
  const [records, setRecords] = useState(loadRecords);
  const [confirm, setConfirm] = useState(false);
  const [copied, setCopied] = useState<'' | 'ok' | 'fail'>('');
  const [showJson, setShowJson] = useState(false);

  const total = records.reduce((s, r) => s + r.durationSec, 0);
  const json = JSON.stringify(records, null, 2);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied('ok');
    } catch {
      setCopied('fail');
      setShowJson(true);
    }
  };

  return (
    <Screen>
      <TopBar title="我的活動紀錄" sub="資料只存在這台裝置的瀏覽器" onBack={onBack} />
      {!storageAvailable() && <Notice tone="warn">此瀏覽器無法使用本機儲存，紀錄不會保留。</Notice>}

      <div className="grid grid-cols-2 gap-3">
        <Card className="text-center">
          <div className="font-serif text-3xl font-bold text-ink">{records.length}</div>
          <div className="text-sm text-ink-soft">活動次數</div>
        </Card>
        <Card className="text-center">
          <div className="font-serif text-3xl font-bold text-ink">{Math.round(total / 60)}</div>
          <div className="text-sm text-ink-soft">累計分鐘</div>
        </Card>
      </div>

      <div className="mt-4 space-y-3">
        {records.length === 0 && <p className="py-10 text-center text-ink-soft">還沒有紀錄。完成一次活動後，就會出現在這裡。</p>}
        {records.map((r) => (
          <Card key={r.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-bold text-ink">
                  {r.participantId ? `${r.participantId}・` : ''}
                  {r.mode === 'indoor' ? '室內' : '戶外'}・
                  {r.mode === 'indoor' && r.activityId ? ACTIVITY_MAP[r.activityId].name : '地景散步'}
                </div>
                <div className="text-sm text-ink-soft">{new Date(r.startedAt).toLocaleString('zh-TW', { dateStyle: 'medium', timeStyle: 'short' })}</div>
              </div>
              <div className="text-right text-sm font-semibold text-ink">{fmtMinutes(r.durationSec)}</div>
            </div>
            <div className="mt-2 text-sm text-ink-soft">
              {r.storyId && `${STORY_MAP[r.storyId]?.code} ${STORY_MAP[r.storyId]?.title}・`}
              {r.baseBpm} BPM・{STATUS_LABEL[r.status]}
            </div>
            {(r.feedback.effort || r.feedback.motivation || r.feedback.again) && (
              <div className="mt-2 flex flex-wrap gap-1 text-xs">
                {r.feedback.effort && <span className="rounded-full bg-mist px-2 py-0.5">感受：{r.feedback.effort}</span>}
                {r.feedback.motivation && <span className="rounded-full bg-mist px-2 py-0.5">動機：{r.feedback.motivation}</span>}
                {r.feedback.again && <span className="rounded-full bg-mist px-2 py-0.5">再次體驗：{r.feedback.again}</span>}
              </div>
            )}
          </Card>
        ))}
      </div>

      {records.length > 0 && (
        <Card className="mt-6">
          <h2 className="font-bold text-ink">研究資料（原型測試用）</h2>
          <p className="mt-1 text-sm text-ink-soft">可複製 JSON 格式資料，貼到試算表或分析工具中檢視。</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={copy}>
              {copied === 'ok' ? '✓ 已複製' : '複製 JSON'}
            </Button>
            <Button variant="secondary" onClick={() => setShowJson(!showJson)}>
              {showJson ? '隱藏資料' : '顯示資料'}
            </Button>
          </div>
          {copied === 'fail' && <p className="mt-2 text-sm text-amber-deep">無法自動複製，請從下方手動選取複製。</p>}
          {showJson && (
            <textarea readOnly value={json} className="mt-3 h-56 w-full rounded-2xl bg-white p-3 font-mono text-xs ring-1 ring-line" />
          )}
          <Button variant="ghost" className="mt-3 w-full text-danger" onClick={() => setConfirm(true)}>
            清除所有紀錄
          </Button>
        </Card>
      )}

      <Modal open={confirm} title="清除所有紀錄？" onClose={() => setConfirm(false)}>
        <p className="mb-4 text-ink-soft">這會刪除這台裝置上的 {records.length} 筆紀錄，無法復原。</p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => setConfirm(false)}>
            取消
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              clearRecords();
              setRecords([]);
              setConfirm(false);
            }}
          >
            清除
          </Button>
        </div>
      </Modal>
    </Screen>
  );
}
