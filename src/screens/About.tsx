import { useEffect, useState } from 'react';
import { onVoicesReady, pickChineseVoice, ttsSupported } from '../audio/narrator';
import { Card, Chip, Screen, Tag, TopBar } from '../components/ui';
import { APP_VERSION, type Prefs } from '../lib/storage';

const DONE = [
  '首頁、戶外與室內兩種模式',
  '精確排程的 Web Audio 節拍器（四種合成音色、重音型態）',
  'BPM 調整（＋/−、滑桿），章節轉換時節拍漸變',
  '故事旁白／地景背景聲／運動節拍三層獨立音量',
  'EP01 五章節示範（依 5–20 分鐘自動縮放）、EP02/EP03 概念試聽',
  '瀏覽器語音合成旁白＋字幕，不支援時自動改為字幕',
  '活動計時、進度、暫停／繼續／結束、不適時立即停止',
  '戶外：五個地景、示意路線、手動切換模擬 GPS 觸發',
  '活動結束回饋，存於本機瀏覽器；紀錄頁可複製 JSON',
  '可加入手機主畫面（PWA），安裝後可離線開啟',
];
const DEMO = [
  '所有聲景與節拍音色：原創合成示意，非實地錄音',
  '戶外路線圖：示意，未呈現實際路段、距離或座標',
  'GPS 觸發：以「抵達下一站」按鈕模擬',
  'EP02、EP03：概念試聽，完整故事尚未撰寫',
];
const FUTURE = [
  '英文介面切換',
  'GPS 地理圍欄自動觸發地景',
  '手機鎖定螢幕／背景播放',
  '步數、心率等感測器整合',
  '研究資料匯出為檔案（目前以複製 JSON 代替）',
];
const FIELD = [
  '五個地景的田野錄音（湧蓮寺、神將鼓陣、市場、商業街、公園）',
  '實際路線、路段屬性與安全性評估',
  '地景照片（取代示意插圖）',
  '神將文化與湧蓮寺相關敘述的史實核對',
  '預錄的旁白與角色配音（取代瀏覽器 TTS）',
  '地方居民訪談，作為故事素材',
];

export function About({ onBack, prefs, onPrefs }: { onBack: () => void; prefs: Prefs; onPrefs: (p: Partial<Prefs>) => void }) {
  const [voice, setVoice] = useState<string>('檢查中…');
  useEffect(
    () =>
      onVoicesReady(() => {
        const v = pickChineseVoice();
        setVoice(!ttsSupported() ? '不支援（將以字幕呈現）' : v ? `${v.name}（${v.lang}）` : '未找到中文語音');
      }),
    [],
  );

  const List = ({ items, mark }: { items: string[]; mark: string }) => (
    <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink">
      {items.map((i) => (
        <li key={i} className="flex gap-2">
          <span aria-hidden>{mark}</span>
          <span>{i}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <Screen>
      <TopBar title="說明與設定" sub="About this prototype" onBack={onBack} />

      <Card>
        <p className="font-serif text-lg font-bold leading-relaxed text-ink">地景提供節奏，故事提供動機，身體決定速度。</p>
        <p className="mt-1 text-sm text-ink-soft">The landscape provides the rhythm. The story provides the motivation. The body determines the pace.</p>
      </Card>

      <h2 className="mb-2 mt-6 text-lg font-bold text-ink">設定</h2>
      <Card className="space-y-4">
        <label className="flex items-center justify-between">
          <span className="font-semibold text-ink">大字模式</span>
          <input type="checkbox" className="h-6 w-6 accent-sage-deep" checked={prefs.largeText} onChange={(e) => onPrefs({ largeText: e.target.checked })} />
        </label>
        <div>
          <div className="mb-2 font-semibold text-ink">旁白語速</div>
          <div className="grid grid-cols-3 gap-2">
            {[
              [0.85, '慢'],
              [1, '標準'],
              [1.15, '快'],
            ].map(([v, l]) => (
              <Chip key={l} selected={prefs.ttsRate === v} onClick={() => onPrefs({ ttsRate: v as number })}>
                {l}
              </Chip>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-ink">受測者代號</span>
          <span className="flex items-center gap-2">
            <b className="text-ink">{prefs.participantId || '未填'}</b>
            {prefs.participantId && (
              <button className="text-sage-deep underline" onClick={() => onPrefs({ participantId: '' })}>
                清除
              </button>
            )}
          </span>
        </div>
        <div className="text-sm text-ink-soft">
          旁白語音：<span className="font-semibold text-ink">{voice}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-ink">介面語言</span>
          <span className="flex gap-2">
            <Tag kind="general">繁體中文</Tag>
            <Tag kind="future">English・Future Feature</Tag>
          </span>
        </div>
      </Card>

      <h2 className="mb-2 mt-6 text-lg font-bold text-ink">加入手機主畫面</h2>
      <Card className="space-y-2 text-sm leading-relaxed text-ink">
        <p><b>iPhone（Safari）</b>：點下方「分享」按鈕 →「加入主畫面」。</p>
        <p><b>Android（Chrome）</b>：點右上角「⋮」→「安裝應用程式」或「加到主畫面」。</p>
        <p className="text-ink-soft">安裝後會像一般 APP 一樣出現圖示，沒有網路也能開啟（字型會改用手機內建字型）。</p>
      </Card>

      <h2 className="mb-2 mt-6 text-lg font-bold text-ink">原型狀態</h2>
      <Card>
        <h3 className="font-bold text-sage-deep">已完成（可實際操作）</h3>
        <List items={DONE} mark="✓" />
      </Card>
      <Card className="mt-3">
        <h3 className="font-bold text-clay-deep">示範／佔位（Demo）</h3>
        <List items={DEMO} mark="◐" />
      </Card>
      <Card className="mt-3">
        <h3 className="font-bold text-ink-soft">尚未實作（Future Feature）</h3>
        <List items={FUTURE} mark="○" />
      </Card>
      <Card className="mt-3">
        <h3 className="font-bold text-amber-deep">需要真實田野素材</h3>
        <List items={FIELD} mark="🎙" />
      </Card>

      <p className="mt-6 text-center text-xs text-ink-soft">版本：{APP_VERSION}</p>

      <h2 className="mb-2 mt-6 text-lg font-bold text-ink">使用提醒</h2>
      <Card className="space-y-2 text-sm leading-relaxed text-ink">
        <p>・第一次播放需要點擊按鈕才能啟動聲音（瀏覽器限制）。若沒有聲音，請確認手機未開啟靜音模式。</p>
        <p>・請保持螢幕開啟：手機鎖定螢幕或切到其他 App 時，聲音可能暫停。</p>
        <p>・本 APP 不提供醫療或術後運動處方。如有任何不適，請立即停止。</p>
        <p>・所有紀錄只存在這台裝置的瀏覽器，不會上傳。</p>
      </Card>
    </Screen>
  );
}
