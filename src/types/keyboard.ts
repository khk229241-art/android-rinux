export type KeyboardEngineId = 'gboard-mod' | 'gboard-stock' | 'aosp';

export interface ClipboardItem {
  id: string;
  text: string;
  createdAt: number;
  pinned: boolean;
}

export interface GboardModSettings {
  defaultKeyboard: KeyboardEngineId;
  numberDefaultMode: boolean;
  alwaysNumberRow: boolean;
  clipboardUnlimited: boolean;
  clipboardItems: ClipboardItem[];
}

export const GBOARD_STORAGE_KEY = 'linos_gboard_mod_v2';
const LEGACY_GBOARD_STORAGE_KEY = 'linos_gboard_mod_v1';

const NOW = Date.now();

export const DEFAULT_CLIPBOARD_ITEMS: ClipboardItem[] = [
  {
    id: 'clip-seed-1',
    text: 'proot-distro login ubuntu',
    createdAt: NOW - 1000 * 60 * 60 * 28,
    pinned: true,
  },
  {
    id: 'clip-seed-2',
    text: 'https://github.com/khk229241-art/android-rinux',
    createdAt: NOW - 1000 * 60 * 60 * 5,
    pinned: false,
  },
  {
    id: 'clip-seed-3',
    text: 'pkg update && pkg upgrade -y',
    createdAt: NOW - 1000 * 60 * 95,
    pinned: false,
  },
];

export const DEFAULT_GBOARD_SETTINGS: GboardModSettings = {
  defaultKeyboard: 'gboard-mod',
  numberDefaultMode: false,
  alwaysNumberRow: true,
  clipboardUnlimited: true,
  clipboardItems: DEFAULT_CLIPBOARD_ITEMS,
};

export function loadGboardSettings(): GboardModSettings {
  try {
    const raw =
      localStorage.getItem(GBOARD_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_GBOARD_STORAGE_KEY);
    if (!raw) return DEFAULT_GBOARD_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GboardModSettings>;
    const rawItems = Array.isArray(parsed.clipboardItems)
      ? parsed.clipboardItems
      : DEFAULT_CLIPBOARD_ITEMS;
    const unlimited = parsed.clipboardUnlimited ?? true;
    const isV2 = Boolean(localStorage.getItem(GBOARD_STORAGE_KEY));
    const oneHourAgo = Date.now() - 1000 * 60 * 60;
    const filteredItems = unlimited
      ? rawItems
      : rawItems.filter((item) => item.pinned || item.createdAt >= oneHourAgo);

    return {
      defaultKeyboard: parsed.defaultKeyboard ?? 'gboard-mod',
      numberDefaultMode: isV2 ? (parsed.numberDefaultMode ?? false) : false,
      alwaysNumberRow: parsed.alwaysNumberRow ?? true,
      clipboardUnlimited: unlimited,
      clipboardItems: filteredItems,
    };
  } catch {
    return DEFAULT_GBOARD_SETTINGS;
  }
}

export function saveGboardSettings(next: GboardModSettings): void {
  try {
    localStorage.setItem(GBOARD_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function formatClipAge(createdAt: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - createdAt) / 60000));
  if (diffMin < 1) return '방금 전';
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}시간 전`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}일 전`;
}

export function getKeyboardLabel(id: KeyboardEngineId): string {
  switch (id) {
    case 'gboard-mod':
      return 'Gboard (개조 · 숫자 행 고정 · 무제한 클립보드)';
    case 'gboard-stock':
      return 'Gboard (순정)';
    case 'aosp':
      return 'AOSP 기본 키보드';
  }
}
