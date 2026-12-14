// 本機儲存：所有紀錄只存在使用者自己的瀏覽器（localStorage），不上傳任何伺服器。
import type { ActivityRecord } from '../data/types';

export const APP_VERSION = 'prototype-0.2';
const KEY = 'rhythmscape.records.v1';
const PREF = 'rhythmscape.prefs.v1';

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

// localStorage 不可用時（例如部分隱私模式），退回記憶體暫存
let memRecords: ActivityRecord[] = [];

export function loadRecords(): ActivityRecord[] {
  const raw = safeGet(KEY);
  if (raw == null) return memRecords;
  try {
    return JSON.parse(raw) as ActivityRecord[];
  } catch {
    return [];
  }
}

export function saveRecord(r: ActivityRecord): boolean {
  const list = [r, ...loadRecords().filter((x) => x.id !== r.id)];
  memRecords = list;
  return safeSet(KEY, JSON.stringify(list));
}

export function clearRecords() {
  memRecords = [];
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export interface Prefs {
  largeText: boolean;
  safetyAck: boolean;
  ttsRate: number;
  /** 受測者代號（例如 P01），只存在本機 */
  participantId: string;
}
const defaultPrefs: Prefs = { largeText: false, safetyAck: false, ttsRate: 1, participantId: '' };

/** 受測者代號只允許英數字與 - _，最多 12 字，統一大寫 */
export const normalizeParticipantId = (v: string) => v.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12);

export function loadPrefs(): Prefs {
  const raw = safeGet(PREF);
  if (!raw) return defaultPrefs;
  try {
    return { ...defaultPrefs, ...JSON.parse(raw) };
  } catch {
    return defaultPrefs;
  }
}
export function savePrefs(p: Prefs) {
  safeSet(PREF, JSON.stringify(p));
}

export const storageAvailable = () => {
  try {
    const k = '__rs_test';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
