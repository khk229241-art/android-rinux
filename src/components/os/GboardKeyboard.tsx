import React, { useState } from 'react';
import {
  ChevronDown,
  ClipboardList,
  CornerDownLeft,
  Delete,
  Infinity as InfinityIcon,
  Pin,
  PinOff,
  Plus,
  Trash2,
} from 'lucide-react';
import { formatClipAge, GboardModSettings } from '../../types/keyboard';

interface GboardKeyboardProps {
  settings: GboardModSettings;
  onUpdateSettings: (patch: Partial<GboardModSettings>) => void;
  onInsertText: (text: string) => void;
  onBackspace: () => void;
  onEnter: () => void;
  onClose: () => void;
  isLandscape?: boolean;
  darkMode?: boolean;
  onNotify?: (msg: string) => void;
}

type KbTab = 'text' | 'clipboard';

const NUMBER_ROW = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const QWERTY_ROWS_KO = [
  ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'],
  ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'],
  ['ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ'],
];
const QWERTY_ROWS_EN = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];
const SYMBOLS_ROW = ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'];

export const GboardKeyboard: React.FC<GboardKeyboardProps> = ({
  settings,
  onUpdateSettings,
  onInsertText,
  onBackspace,
  onEnter,
  onClose,
  isLandscape = false,
  darkMode = true,
  onNotify,
}) => {
  const [tab, setTab] = useState<KbTab>('text');
  const [lang, setLang] = useState<'ko' | 'en'>('ko');
  const [showSymbols, setShowSymbols] = useState(false);
  const [newClipText, setNewClipText] = useState('');

  const activeItems = settings.clipboardUnlimited
    ? settings.clipboardItems
    : settings.clipboardItems.filter(
        (item) => item.pinned || Date.now() - item.createdAt < 1000 * 60 * 60,
      );

  const sortedItems = [...activeItems].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.createdAt - a.createdAt;
  });

  const handleAddClip = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const deduped = settings.clipboardItems.filter((item) => item.text !== trimmed);
    onUpdateSettings({
      clipboardItems: [
        {
          id: `clip-${Date.now()}`,
          text: trimmed,
          createdAt: Date.now(),
          pinned: false,
        },
        ...deduped,
      ],
    });
    setNewClipText('');
    onNotify?.('클립보드에 영구 저장됨');
  };

  const handlePasteFromSystem = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt.trim()) {
        handleAddClip(txt);
        return;
      }
      onNotify?.('시스템 클립보드가 비어 있습니다');
    } catch {
      onNotify?.('아래 입력창에 붙여넣어 저장해 주세요');
    }
  };

  const togglePin = (id: string) => {
    onUpdateSettings({
      clipboardItems: settings.clipboardItems.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : item,
      ),
    });
  };

  const deleteClip = (id: string) => {
    onUpdateSettings({
      clipboardItems: settings.clipboardItems.filter((item) => item.id !== id),
    });
  };

  const surfaceCls = darkMode
    ? 'bg-zinc-900/98 text-zinc-100 border-zinc-700/80'
    : 'bg-slate-200/98 text-slate-900 border-slate-300';
  const keyCls = darkMode
    ? 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700 active:bg-zinc-600'
    : 'bg-white text-slate-900 hover:bg-slate-50 active:bg-slate-100 shadow-xs';
  const fnKeyCls = darkMode
    ? 'bg-zinc-700/90 text-zinc-100 hover:bg-zinc-600 active:bg-zinc-500'
    : 'bg-slate-300/90 text-slate-800 hover:bg-slate-300 active:bg-slate-400';

  const keyHeight = isLandscape ? 'h-8' : 'h-10';

  return (
    <div
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => e.stopPropagation()}
      className={`border-t backdrop-blur-2xl select-none ${surfaceCls}`}
    >
      {/* Gboard Top Suggestion / Tool Bar */}
      <div className="flex items-center justify-between gap-1 px-2 py-1.5 border-b border-black/10 dark:border-white/10">
        <div className="flex items-center gap-1 min-w-0">
          <span
            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white ${
              settings.defaultKeyboard === 'gboard-mod' ? 'bg-blue-600' : 'bg-zinc-600'
            }`}
            title="기본 키보드"
          >
            G
          </span>
          <button
            type="button"
            onClick={() => setTab('text')}
            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
              tab === 'text'
                ? 'bg-blue-600 text-white'
                : darkMode
                  ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                  : 'bg-white/80 text-slate-700 hover:bg-white'
            }`}
          >
            {lang === 'ko' ? '한글/ABC' : 'ABC/한글'}
          </button>
          <button
            type="button"
            onClick={() => setTab('clipboard')}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
              tab === 'clipboard'
                ? 'bg-emerald-600 text-white'
                : darkMode
                  ? 'bg-zinc-800 text-emerald-300 hover:bg-zinc-700'
                  : 'bg-white/80 text-emerald-700 hover:bg-white'
            }`}
          >
            <ClipboardList className="h-3 w-3" />
            <span>{sortedItems.length}</span>
            {settings.clipboardUnlimited && <InfinityIcon className="h-3 w-3" />}
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${fnKeyCls}`}
          aria-label="키보드 닫기"
          title="키보드 닫기"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {/* Main Key Area */}
      <div className="px-1.5 pt-1.5 pb-2">
        {tab === 'text' && (
          <div className="space-y-1.5">
            {(settings.alwaysNumberRow || showSymbols) && (
              <div className="grid grid-cols-10 gap-1">
                {(showSymbols ? SYMBOLS_ROW : NUMBER_ROW).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => onInsertText(ch)}
                    className="h-7 rounded-lg text-[12px] font-semibold tabular-nums active:scale-95 transition-transform bg-blue-600/15 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300"
                  >
                    {ch}
                  </button>
                ))}
              </div>
            )}

            {(lang === 'ko' ? QWERTY_ROWS_KO : QWERTY_ROWS_EN).map((row, rIdx) => (
              <div key={rIdx} className="flex justify-center gap-1">
                {row.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => onInsertText(ch)}
                    className={`${keyHeight} flex-1 max-w-[36px] rounded-lg text-[13px] font-medium active:scale-95 transition-transform ${keyCls}`}
                  >
                    {ch}
                  </button>
                ))}
                {rIdx === 2 && (
                  <button
                    type="button"
                    onClick={onBackspace}
                    className={`${keyHeight} flex w-11 items-center justify-center rounded-lg active:scale-95 transition-transform ${fnKeyCls}`}
                    aria-label="지우기"
                  >
                    <Delete className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setShowSymbols((s) => !s)}
                className={`${keyHeight} w-12 rounded-lg text-[11px] font-semibold ${fnKeyCls}`}
              >
                {showSymbols ? '123' : '#@'}
              </button>
              <button
                type="button"
                onClick={() => setLang((l) => (l === 'ko' ? 'en' : 'ko'))}
                className={`${keyHeight} w-11 rounded-lg text-[11px] font-semibold ${fnKeyCls}`}
              >
                {lang === 'ko' ? 'EN' : '한'}
              </button>
              <button
                type="button"
                onClick={() => onInsertText(' ')}
                className={`${keyHeight} flex-1 rounded-lg text-[11px] font-medium ${keyCls}`}
              >
                {settings.defaultKeyboard === 'gboard-mod' ? 'Gboard 개조' : 'Space'}
              </button>
              <button
                type="button"
                onClick={onEnter}
                className={`${keyHeight} flex w-12 items-center justify-center rounded-lg bg-blue-600 text-white active:scale-95 transition-transform`}
                aria-label="입력"
              >
                <CornerDownLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'clipboard' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <InfinityIcon
                  className={`h-3.5 w-3.5 ${
                    settings.clipboardUnlimited ? 'text-emerald-500' : 'text-amber-500'
                  }`}
                />
                <span>
                  {settings.clipboardUnlimited
                    ? '클립보드 시간 무제한 보관 중'
                    : '기본 모드 (1시간 후 자동 삭제)'}
                </span>
              </div>
              <button
                type="button"
                onClick={handlePasteFromSystem}
                className="rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-500 whitespace-nowrap"
              >
                복사본 가져오기
              </button>
            </div>

            <div className="flex gap-1.5 px-1">
              <input
                type="text"
                value={newClipText}
                onChange={(e) => setNewClipText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddClip(newClipText);
                }}
                placeholder="여기에 자주 쓰는 텍스트·명령어 추가..."
                className={`min-h-[32px] flex-1 rounded-lg border px-2 text-[11px] focus:outline-none ${
                  darkMode
                    ? 'border-zinc-700 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500'
                    : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400'
                }`}
              />
              <button
                type="button"
                onClick={() => handleAddClip(newClipText)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white"
                aria-label="클립 추가"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="os-scroll max-h-[132px] space-y-1.5 overflow-y-auto px-1">
              {sortedItems.length === 0 ? (
                <div className="py-5 text-center text-[11px] opacity-60">
                  저장된 클립보드 항목이 없습니다.
                </div>
              ) : (
                sortedItems.map((item) => {
                  const olderThanHour = Date.now() - item.createdAt >= 1000 * 60 * 60;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 ${
                        darkMode ? 'bg-zinc-800/90' : 'bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onInsertText(item.text);
                          onNotify?.('클립보드 텍스트 입력됨');
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate font-mono text-[11px] font-medium">{item.text}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[9.5px] opacity-65">
                          <span>{formatClipAge(item.createdAt)}</span>
                          {olderThanHour && settings.clipboardUnlimited && (
                            <span className="font-semibold text-emerald-500">
                              만료 안 됨 · 무제한
                            </span>
                          )}
                          {item.pinned && <span className="font-semibold text-sky-500">고정됨</span>}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePin(item.id)}
                        className={`rounded-lg p-1 ${
                          item.pinned ? 'text-sky-500' : 'opacity-55 hover:opacity-100'
                        }`}
                        aria-label={item.pinned ? '고정 해제' : '고정'}
                      >
                        {item.pinned ? (
                          <PinOff className="h-3.5 w-3.5" />
                        ) : (
                          <Pin className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteClip(item.id)}
                        className="rounded-lg p-1 text-rose-500 opacity-75 hover:opacity-100"
                        aria-label="삭제"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
