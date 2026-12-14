// ===== 共用型別：研究原型的四類資料（Landscape / Rhythm / Story / Activity） =====

/** 資料核實狀態：區分已驗證、待田野核實、虛構情節與示範佔位 */
export type FactStatus = 'verified' | 'to-verify' | 'fiction' | 'placeholder' | 'general';

export type LandscapeId = 'shenjiang' | 'yonglian' | 'market' | 'street' | 'park' | 'home';
export type AmbienceKind = 'drumCulture' | 'temple' | 'market' | 'street' | 'park' | 'home';
export type TimbreId = 'drum' | 'muyu' | 'wood' | 'soft';
export type AccentPattern = 'none' | '2' | '3' | '4';

/** Landscape Data：地景 */
export interface Landscape {
  id: LandscapeId;
  name: string;
  nameEn: string;
  /** 一句文化介紹 */
  intro: string;
  introStatus: FactStatus;
  /** 節奏特徵（文化聲音的節奏，不等於步頻） */
  rhythmFeature: string;
  /** 聲音風格 */
  soundStyle: string;
  /** 建議活動模式 */
  activityMode: string;
  /** 建議步頻調整（相對於使用者舒適步頻的比例，僅作建議，不自動套用） */
  suggestedCadenceFactor: number;
  /** 合成聲景類型（田野錄音尚未提供時使用） */
  ambience: AmbienceKind;
  /** 未來田野錄音：填入音檔網址或相對路徑即會優先播放（循環） */
  ambienceAudioUrl?: string;
  ambienceStatus: FactStatus;
  /** 預設節拍音色與重音 */
  defaultTimbre: TimbreId;
  defaultAccent: AccentPattern;
  /** 路段屬性（示意，未經核實） */
  segment: { surface: string; note: string; status: FactStatus };
  /** 戶外模式是否顯示 */
  outdoor: boolean;
}

/** Rhythm Data：節拍音色 */
export interface Timbre {
  id: TimbreId;
  label: string;
  labelEn: string;
  description: string;
}

export interface CadenceLimit {
  min: number;
  max: number;
  default: number;
  step: number;
}

/** Story Data */
export interface StoryLine {
  speaker: string;
  text: string;
  kind: 'narration' | 'dialogue' | 'cue';
  status: FactStatus;
  /** TTS 音高與速度微調（區分角色） */
  pitch?: number;
  rate?: number;
  /** 未來預錄音檔：填入即取代 TTS */
  audioUrl?: string;
}

export interface ChapterRhythm {
  /** 相對於使用者舒適節拍的比例 */
  bpmFactor: number;
  label: string;
  /** 章節轉換時節拍漸變的秒數，避免突然改變運動速度 */
  rampSec: number;
}

export interface Chapter {
  id: string;
  title: string;
  /** 在整段活動中的位置（0–1 的比例，依使用者設定時間自動縮放） */
  range: [number, number];
  landscape: LandscapeId;
  rhythm: ChapterRhythm;
  lines: StoryLine[];
  /** 章節中段的提示（0–1 表示章節內的位置） */
  cues?: { at: number; line: StoryLine }[];
}

export interface Story {
  id: string;
  code: string;
  title: string;
  titleEn: string;
  summary: string;
  contents: string;
  lengthLabel: string;
  cover: LandscapeId;
  /** true：完整示範；false：概念試聽 */
  fullDemo: boolean;
  chapters: Chapter[];
}

/** Activity Data */
export type IndoorActivityId = 'jog' | 'march' | 'seated';

export interface BeatMapping {
  id: string;
  label: string;
  /** 每一拍對應幾個動作（0.5 表示兩拍一個動作） */
  movesPerBeat: number;
}

export interface IndoorActivity {
  id: IndoorActivityId;
  name: string;
  nameEn: string;
  description: string;
  intensity: string;
  cadence: CadenceLimit;
  beatMappings: BeatMapping[];
  defaultTimbre: TimbreId;
  safety: string[];
}

export type ActivityStatus = 'completed' | 'ended-early' | 'stopped-discomfort';

export interface Feedback {
  effort?: '很輕鬆' | '剛剛好' | '有點累';
  motivation?: '是' | '普通' | '否';
  again?: '願意' | '不確定' | '不願意';
}

export interface ActivityRecord {
  id: string;
  /** 受測者代號；未填為空字串 */
  participantId?: string;
  mode: 'indoor' | 'outdoor';
  startedAt: string;
  durationSec: number;
  targetSec?: number;
  activityId?: IndoorActivityId;
  storyId?: string;
  landscapes: LandscapeId[];
  baseBpm: number;
  beatMapping?: string;
  timbre: TimbreId;
  status: ActivityStatus;
  feedback: Feedback;
  appVersion: string;
}
