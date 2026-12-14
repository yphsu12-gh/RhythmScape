import { useState } from 'react';
import type { OutdoorConfig } from '../App';
import { LandscapeArt } from '../components/Art';
import { Button, Card, Notice, Screen, StatusTag, Tag, TopBar } from '../components/ui';
import { OUTDOOR_LANDSCAPES } from '../data/landscapes';
import { OUTDOOR_CADENCE } from '../data/rhythms';
import type { LandscapeId } from '../data/types';

// 示意路線圖上的節點位置（純示意，非實際座標）
const NODE_POS: Record<string, [number, number]> = {
  shenjiang: [60, 95],
  yonglian: [145, 65],
  market: [215, 120],
  street: [130, 175],
  park: [255, 200],
};

export function OutdoorRoutes({ onBack, onStart }: { onBack: () => void; onStart: (cfg: OutdoorConfig) => void }) {
  const [sel, setSel] = useState<LandscapeId>('shenjiang');
  const path = OUTDOOR_LANDSCAPES.map((l) => NODE_POS[l.id]);

  return (
    <Screen>
      <TopBar title="戶外地景散步" sub="Outdoor Rhythm Walk・選擇起點" onBack={onBack} />

      <Card className="p-0">
        <div className="relative">
          <svg viewBox="0 0 320 240" className="h-auto w-full rounded-t-3xl bg-mist">
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M20 0H0V20" fill="none" stroke="#C9D4CB" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="320" height="240" fill="url(#grid)" />
            <path
              d={path.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')}
              fill="none"
              stroke="#C0703F"
              strokeWidth="4"
              strokeDasharray="8 7"
              strokeLinecap="round"
            />
            {OUTDOOR_LANDSCAPES.map((l, i) => {
              const [x, y] = NODE_POS[l.id];
              const on = sel === l.id;
              return (
                <g key={l.id} onClick={() => setSel(l.id)} className="cursor-pointer">
                  <circle cx={x} cy={y} r={on ? 17 : 13} fill={on ? '#4F6B58' : '#FBF8F2'} stroke="#4F6B58" strokeWidth="3" />
                  <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill={on ? '#fff' : '#4F6B58'}>
                    {i + 1}
                  </text>
                  <text x={x} y={y + (y > 190 ? -24 : 32)} textAnchor="middle" fontSize="11" fontWeight="700" fill="#2E3230">
                    {l.name.replace('蘆洲', '')}
                  </text>
                </g>
              );
            })}
          </svg>
          <span className="absolute left-3 top-3">
            <Tag kind="demo">示意圖・非實際路線與距離</Tag>
          </span>
        </div>
        <p className="px-4 py-3 text-sm text-ink-soft">點選圖上的地景作為起點。路線順序、距離與座標尚待田野確認。</p>
      </Card>

      <div className="mt-4 space-y-3">
        {OUTDOOR_LANDSCAPES.map((l, i) => (
          <button
            key={l.id}
            onClick={() => setSel(l.id)}
            aria-pressed={sel === l.id}
            className={`w-full overflow-hidden rounded-3xl text-left transition ${sel === l.id ? 'bg-cream shadow-md ring-4 ring-sage-deep' : 'bg-cream ring-1 ring-line'}`}
          >
            <div className="flex">
              <LandscapeArt id={l.id} className="h-auto w-28 shrink-0 sm:w-36" />
              <div className="min-w-0 flex-1 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sage-deep text-xs font-bold text-white">{i + 1}</span>
                  <h3 className="text-lg font-bold text-ink">{l.name}</h3>
                </div>
                <p className="mt-1 text-sm leading-snug text-ink">
                  {l.intro} <StatusTag status={l.introStatus} />
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  <span className="rounded-full bg-sand px-2 py-0.5 text-ink">🎵 {l.rhythmFeature}</span>
                  <span className="rounded-full bg-mist px-2 py-0.5 text-sage-darker">🚶 {l.activityMode}</span>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="mt-4">
        <Notice tone="warn">戶外散步請注意交通與路面安全，避免邊走邊盯著螢幕。如有不適請立即停下休息。</Notice>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-paper via-paper to-paper/0 px-4 pb-4 pt-6">
        <div className="mx-auto max-w-xl">
          <Button big className="w-full" onClick={() => onStart({ startLandscape: sel, baseBpm: OUTDOOR_CADENCE.default })}>
            從「{OUTDOOR_LANDSCAPES.find((l) => l.id === sel)?.name}」開始散步 →
          </Button>
        </div>
      </div>
    </Screen>
  );
}
