import type { IndoorActivity } from './types';

/**
 * Activity Data（活動資料）
 * - 三種活動強度不同，各自有獨立的節拍範圍。
 * - 不預設每分鐘 180 步；預設值偏保守，由使用者依舒適程度調整。
 * - 本 APP 不提供術後或任何醫療運動處方。
 */
export const INDOOR_ACTIVITIES: IndoorActivity[] = [
  {
    id: 'jog',
    name: '原地超慢跑',
    nameEn: 'Gentle Jogging in Place',
    description: '腳尖輕輕著地、小步原地慢跑，速度以能說話為原則。',
    intensity: '強度較高',
    cadence: { min: 100, max: 190, default: 150, step: 2 },
    beatMappings: [
      { id: 'step', label: '每 1 拍 ＝ 1 步', movesPerBeat: 1 },
      { id: 'half', label: '每 2 拍 ＝ 1 步', movesPerBeat: 0.5 },
    ],
    defaultTimbre: 'wood',
    safety: ['膝蓋或腳踝不適時請改為原地踏步', '地面請保持乾燥、穿著止滑鞋'],
  },
  {
    id: 'march',
    name: '原地踏步',
    nameEn: 'Marching in Place',
    description: '抬腿、落下，手臂自然擺動，可扶著椅背或牆面。',
    intensity: '中等強度',
    cadence: { min: 60, max: 140, default: 96, step: 2 },
    beatMappings: [
      { id: 'step', label: '每 1 拍 ＝ 1 步', movesPerBeat: 1 },
      { id: 'half', label: '每 2 拍 ＝ 1 步', movesPerBeat: 0.5 },
    ],
    defaultTimbre: 'drum',
    safety: ['平衡不穩時請扶著穩固的椅背或牆面'],
  },
  {
    id: 'seated',
    name: '坐姿節奏活動',
    nameEn: 'Seated Rhythmic Movement',
    description: '坐在穩固的椅子上，跟著節拍抬腳、踏地或擺手。',
    intensity: '強度較低',
    cadence: { min: 40, max: 120, default: 72, step: 2 },
    beatMappings: [
      { id: 'move', label: '每 1 拍 ＝ 1 個動作', movesPerBeat: 1 },
      { id: 'half', label: '每 2 拍 ＝ 1 個動作', movesPerBeat: 0.5 },
    ],
    defaultTimbre: 'muyu',
    safety: ['請使用沒有輪子、穩固的椅子'],
  },
];

export const ACTIVITY_MAP = Object.fromEntries(INDOOR_ACTIVITIES.map((a) => [a.id, a])) as Record<
  IndoorActivity['id'],
  IndoorActivity
>;

export const DURATIONS = [5, 10, 15, 20];

export const GENERAL_SAFETY = [
  '若出現胸悶、胸痛、頭暈、呼吸困難或任何不適，請立即停止並休息，必要時就醫。',
  '術後或行動受限者，請先依醫師或物理治療師指示確認適合的活動。本 APP 不提供術後運動處方。',
  '節拍只是引導，不是目標。請依自己的舒適程度調整速度。',
];
