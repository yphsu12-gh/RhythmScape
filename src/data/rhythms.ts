import type { AccentPattern, CadenceLimit, Timbre } from './types';

/**
 * Rhythm Data（節奏資料）
 * - 所有音色皆為瀏覽器即時合成的原創聲音，非實地錄音。
 * - BPM 是「節拍速度」，不等於「步數」；動作與節拍的對應由使用者選擇。
 */
export const TIMBRES: Timbre[] = [
  { id: 'drum', label: '鼓聲', labelEn: 'Drum', description: '低沉鼓點，強拍較重' },
  { id: 'muyu', label: '木魚感', labelEn: 'Woodfish-like', description: '溫和、圓潤的敲擊（合成模擬）' },
  { id: 'wood', label: '木質敲擊', labelEn: 'Woodblock', description: '清脆短促，適合規律步行' },
  { id: 'soft', label: '柔和電子音', labelEn: 'Soft tone', description: '輕柔的電子提示音' },
];

export const ACCENTS: { id: AccentPattern; label: string }[] = [
  { id: 'none', label: '無重音' },
  { id: '2', label: '強・弱' },
  { id: '3', label: '強・弱・弱' },
  { id: '4', label: '強・弱・次強・弱' },
];

/** 戶外散步的步頻範圍（使用者可自行調整；非建議處方） */
export const OUTDOOR_CADENCE: CadenceLimit = { min: 50, max: 140, default: 96, step: 2 };

/** 全域安全上下限：任何自動漸變都不會超出活動自身範圍 */
export const clampBpm = (v: number, lim: CadenceLimit) =>
  Math.max(lim.min, Math.min(lim.max, Math.round(v)));

/** 章節節奏轉換：預設 30 秒漸變，避免突然改變運動速度 */
export const DEFAULT_RAMP_SEC = 30;
