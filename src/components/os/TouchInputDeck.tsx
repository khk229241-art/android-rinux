import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Command, CornerDownRight, Lock, MousePointer2, X } from 'lucide-react';

interface TouchInputDeckProps {
  cursorPos: { x: number; y: number };
  setCursorPos: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  onVirtualClick: (button: 'left' | 'right') => void;
  onVirtualScroll: (deltaY: number) => void;
  onShortcutAction: (action: string) => void;
  onClose: () => void;
}

export const TouchInputDeck: React.FC<TouchInputDeckProps> = ({
  cursorPos,
  setCursorPos,
  onVirtualClick,
  onVirtualScroll,
  onShortcutAction,
  onClose,
}) => {
  const [modifiers, setModifiers] = useState<{ ctrl: boolean; alt: boolean; super: boolean }>({
    ctrl: false,
    alt: false,
    super: false,
  });
  const [dragLock, setDragLock] = useState(false);

  const lastPointer = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const padRef = useRef<HTMLDivElement>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    lastPointer.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lastPointer.current || !padRef.current) return;
    const dx = e.clientX - lastPointer.current.x;
    const dy = e.clientY - lastPointer.current.y;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
      lastPointer.current.moved = true;
    }

    const rect = padRef.current.getBoundingClientRect();
    const scaleX = (dx / Math.max(160, rect.width)) * 115;
    const scaleY = (dy / Math.max(100, rect.height)) * 115;

    setCursorPos((prev) => ({
      x: Math.max(2, Math.min(98, prev.x + scaleX)),
      y: Math.max(4, Math.min(96, prev.y + scaleY)),
    }));

    lastPointer.current.x = e.clientX;
    lastPointer.current.y = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lastPointer.current && !lastPointer.current.moved) {
      onVirtualClick('left');
    }
    lastPointer.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const triggerShortcut = (keyLabel: string) => {
    const prefix = [
      modifiers.ctrl ? 'Ctrl+' : '',
      modifiers.alt ? 'Alt+' : '',
      modifiers.super ? 'Super+' : '',
    ].join('');
    onShortcutAction(`${prefix}${keyLabel}`);
    if (modifiers.ctrl || modifiers.alt || modifiers.super) {
      setModifiers({ ctrl: false, alt: false, super: false });
    }
  };

  return (
    <div className="absolute inset-x-2 bottom-9 z-40 rounded-3xl border border-white/20 bg-zinc-900/92 p-3 text-zinc-100 shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <MousePointer2 className="h-3.5 w-3.5 text-sky-400" />
          <span className="text-xs font-semibold">터치패드 & 가상 단축키</span>
          <span className="font-mono text-[10px] text-zinc-400 tabular-nums">
            {Math.round(cursorPos.x)}%, {Math.round(cursorPos.y)}%
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-full bg-white/10 text-zinc-200 hover:bg-white/20"
          aria-label="터치패드 닫기"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Virtual Keyboard Modifiers & Shortcuts */}
      <div className="mb-2 flex items-center gap-1 overflow-x-auto pb-1">
        {(
          [
            { id: 'ctrl', label: 'Ctrl' },
            { id: 'alt', label: 'Alt' },
            { id: 'super', label: 'Super' },
          ] as const
        ).map((mod) => (
          <button
            key={mod.id}
            type="button"
            onClick={() => setModifiers((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))}
            className={`min-h-[32px] shrink-0 rounded-lg px-2.5 font-mono text-[11px] font-medium transition-colors ${
              modifiers[mod.id] ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            {mod.label}
          </button>
        ))}

        {[
          { label: 'Esc', action: () => triggerShortcut('Esc') },
          { label: 'Tab', action: () => triggerShortcut('Tab') },
          { label: 'Ctrl+C', action: () => onShortcutAction('Ctrl+C') },
          { label: 'Ctrl+L', action: () => onShortcutAction('Ctrl+L') },
          { label: 'Super+Space', action: () => onShortcutAction('Super+Space') },
          { label: 'Alt+Tab', action: () => onShortcutAction('Alt+Tab') },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="min-h-[32px] shrink-0 rounded-lg bg-zinc-800 px-2.5 font-mono text-[11px] text-zinc-200 active:scale-95 transition-transform whitespace-nowrap"
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Precision Trackpad Area + Scroll Strip */}
      <div className="flex gap-2">
        <div
          ref={padRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="relative flex h-28 flex-1 touch-none select-none flex-col items-center justify-center rounded-2xl border border-white/10 bg-zinc-950/80 text-center"
        >
          <Command className="mb-1 h-4 w-4 text-zinc-500" />
          <span className="text-[11px] text-zinc-400">드래그하여 커서 이동 · 탭하여 클릭</span>
          {dragLock && (
            <span className="mt-1 font-mono text-[10px] text-sky-400">드래그 잠금 활성</span>
          )}
        </div>

        {/* Dedicated Scroll Buttons */}
        <div className="flex w-10 flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onVirtualScroll(-140)}
            className="flex flex-1 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 active:bg-zinc-700"
            aria-label="위로 스크롤"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onVirtualScroll(140)}
            className="flex flex-1 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 active:bg-zinc-700"
            aria-label="아래로 스크롤"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Left / Drag-Lock / Right Mouse Buttons */}
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => onVirtualClick('left')}
          className="min-h-[38px] rounded-xl bg-zinc-800 text-xs font-medium text-zinc-100 active:bg-zinc-700"
        >
          좌클릭
        </button>
        <button
          type="button"
          onClick={() => setDragLock((v) => !v)}
          className={`min-h-[38px] flex items-center justify-center gap-1 rounded-xl text-xs font-medium transition-colors ${
            dragLock ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-zinc-300'
          }`}
        >
          <Lock className="h-3 w-3" />
          <span>드래그</span>
        </button>
        <button
          type="button"
          onClick={() => onVirtualClick('right')}
          className="min-h-[38px] flex items-center justify-center gap-1 rounded-xl bg-zinc-800 text-xs font-medium text-zinc-100 active:bg-zinc-700"
        >
          <CornerDownRight className="h-3 w-3" />
          <span>우클릭</span>
        </button>
      </div>
    </div>
  );
};
