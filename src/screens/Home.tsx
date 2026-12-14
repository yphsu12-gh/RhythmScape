import { useState } from 'react';
import { LandscapeArt } from '../components/Art';
import { Button, Card, Screen, Tag } from '../components/ui';
import { normalizeParticipantId, type Prefs } from '../lib/storage';

export function Home({
  prefs,
  onPrefs,
  onIndoor,
  onOutdoor,
  onRecords,
  onAbout,
}: {
  prefs: Prefs;
  onPrefs: (p: Partial<Prefs>) => void;
  onIndoor: () => void;
  onOutdoor: () => void;
  onRecords: () => void;
  onAbout: () => void;
}) {
  return (
    <Screen>
      <div className="flex items-center justify-between pt-3">
        <Tag kind="demo">研究原型 Prototype 0.2</Tag>
        <div className="flex items-center gap-1 rounded-full bg-cream p-1 text-sm ring-1 ring-line">
          <span className="rounded-full bg-sage-deep px-3 py-1 font-bold text-white">中文</span>
          <span className="px-3 py-1 text-ink-soft" title="Future Feature">EN（規劃中）</span>
        </div>
      </div>

      <header className="mb-6 mt-6">
        <p className="text-sm font-semibold tracking-widest text-sage-deep">RHYTHMSCAPE LUZHOU</p>
        <h1 className="mt-1 font-serif text-5xl font-bold text-ink">聲動蘆洲</h1>
        <p className="mt-2 text-base text-ink-soft">讓城市的聲音，成為身體的節奏。</p>
        <p className="mt-5 rounded-2xl bg-clay-soft px-4 py-3 font-serif text-xl font-bold text-clay-deep">
          今天，跟著蘆洲的節奏動一動。
        </p>
      </header>

      <div className="mb-4 rounded-2xl border-l-8 border-clay bg-cream p-4 text-base leading-relaxed text-ink shadow-sm ring-1 ring-line" role="note">
        <p className="font-bold text-clay-deep">研究原型・僅供受邀測試者使用</p>
        <p className="mt-1">本 APP 為博士班研究測試版本，不是正式產品，也不提供醫療或運動處方。</p>
        <p className="mt-1">節拍快慢請依自己的身體狀況調整；如感到胸悶、頭暈或任何不適，請立即停止並休息。</p>
      </div>

      <ParticipantCard value={prefs.participantId} onSave={(v) => onPrefs({ participantId: v })} />

      <div className="space-y-4">
        <Card className="overflow-hidden p-0">
          <LandscapeArt id="street" className="h-32 w-full" />
          <div className="p-5">
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink">戶外地景散步</h2>
              <p className="text-sm text-ink-soft">Outdoor Rhythm Walk</p>
            </div>
            <p className="mt-2 text-base leading-relaxed text-ink-soft">走進蘆洲街道，跟著地景聲音與節奏散步。</p>
            <Button big className="mt-4 w-full" onClick={onOutdoor}>
              開始戶外探索
            </Button>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <LandscapeArt id="home" className="h-32 w-full" />
          <div className="p-5">
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink">室內聲音運動</h2>
              <p className="text-sm text-ink-soft">Indoor Audio Journey</p>
            </div>
            <p className="mt-2 text-base leading-relaxed text-ink-soft">即使不出門，也能一邊聽故事，一邊跟著蘆洲的節奏活動。</p>
            <Button big variant="clay" className="mt-4 w-full" onClick={onIndoor}>
              開始室內旅程
            </Button>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="secondary" big onClick={onRecords}>
          📒 活動紀錄
        </Button>
        <Button variant="secondary" big onClick={onAbout}>
          ℹ️ 說明與設定
        </Button>
      </div>

      <label className="mt-4 flex min-h-12 items-center justify-between rounded-2xl bg-cream px-4 ring-1 ring-line">
        <span className="font-semibold text-ink">大字模式</span>
        <input
          type="checkbox"
          className="h-6 w-6 accent-sage-deep"
          checked={prefs.largeText}
          onChange={(e) => onPrefs({ largeText: e.target.checked })}
        />
      </label>

      <p className="mt-6 text-center text-xs leading-relaxed text-ink-soft">
        博士班研究與設計工作坊之初步實驗原型。
        <br />
        目前聲音皆為原創合成示意，非蘆洲實地錄音。
      </p>
    </Screen>
  );
}

/** 受測者代號：測試開始前由研究人員協助輸入，之後每筆紀錄都會帶上代號 */
function ParticipantCard({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [draft, setDraft] = useState(value);
  const [editing, setEditing] = useState(!value);
  if (!editing && value) {
    return (
      <div className="mb-4 flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-mist px-4 py-2">
        <span className="text-base text-sage-darker">
          受測者代號：<b className="text-lg">{value}</b>
        </span>
        <Button variant="secondary" onClick={() => setEditing(true)}>
          修改
        </Button>
      </div>
    );
  }
  const clean = normalizeParticipantId(draft);
  return (
    <div className="mb-4 rounded-2xl bg-mist p-4">
      <label htmlFor="pid" className="block text-base font-bold text-sage-darker">
        受測者代號
      </label>
      <p className="mt-1 text-sm text-sage-darker">請輸入研究人員提供的代號（例如 P01），不要填真實姓名。</p>
      <div className="mt-2 flex gap-2">
        <input
          id="pid"
          value={draft}
          onChange={(e) => setDraft(normalizeParticipantId(e.target.value))}
          placeholder="P01"
          autoCapitalize="characters"
          autoComplete="off"
          inputMode="text"
          className="min-h-12 w-full min-w-0 flex-1 rounded-2xl bg-white px-4 text-lg font-bold tracking-wider text-ink ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-sage-deep"
        />
        <Button
          disabled={!clean}
          onClick={() => {
            onSave(clean);
            setEditing(false);
          }}
        >
          儲存
        </Button>
      </div>
      {value && (
        <button className="mt-2 text-sm font-semibold text-sage-darker underline" onClick={() => { setDraft(value); setEditing(false); }}>
          取消
        </button>
      )}
    </div>
  );
}
