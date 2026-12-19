import type { CSSProperties } from 'react';
import { IconPackId, IconShapeId } from '../types/os';

export const ICON_PACKS: Array<{ id: IconPackId; name: string; subtitle: string }> = [
  { id: 'ios-vibrant', name: '기본 iOS', subtitle: '생동감 있는 그라데이션' },
  { id: 'titanium-dark', name: '티타늄 다크', subtitle: '블랙 아노다이징 · 글로우' },
  { id: 'mono-minimal', name: '모노 라인', subtitle: '미니멀 글래스 단색' },
  { id: 'nordic-pastel', name: '파스텔 톤', subtitle: '부드러운 라이트 컬러' },
];

export const ICON_SHAPES: Array<{ id: IconShapeId; name: string }> = [
  { id: 'squircle', name: '스쿼클' },
  { id: 'circle', name: '원형' },
  { id: 'rounded', name: '라운드' },
  { id: 'teardrop', name: '티어드롭' },
];

export function getIconShapeClass(shape: IconShapeId): string {
  switch (shape) {
    case 'circle':
      return 'rounded-full';
    case 'rounded':
      return 'rounded-xl';
    case 'teardrop':
      return 'rounded-t-[45%] rounded-br-[45%] rounded-bl-md';
    case 'squircle':
    default:
      return 'rounded-[24%]';
  }
}

export function getIconPackClasses(
  pack: IconPackId,
  defaultGradient: string,
): { container: string; icon: string } {
  switch (pack) {
    case 'titanium-dark':
      return {
        container:
          'bg-gradient-to-br from-zinc-800 via-zinc-900 to-black ring-1 ring-white/15 shadow-lg',
        icon: 'text-sky-300',
      };
    case 'mono-minimal':
      return {
        container:
          'bg-white/20 backdrop-blur-xl ring-1 ring-white/35 shadow-sm',
        icon: 'text-white',
      };
    case 'nordic-pastel':
      return {
        container:
          'bg-gradient-to-br from-stone-100 to-sky-100 ring-1 ring-white/70 shadow-md',
        icon: 'text-slate-800',
      };
    case 'ios-vibrant':
    default:
      return {
        container: `bg-gradient-to-br ${defaultGradient} ring-1 ring-white/20 shadow-lg`,
        icon: 'text-white',
      };
  }
}

export function getShortcutPackStyle(
  pack: IconPackId,
  accentColor: string,
): { style?: CSSProperties; className: string; textClass: string } {
  switch (pack) {
    case 'titanium-dark':
      return {
        style: undefined,
        className: 'bg-gradient-to-br from-zinc-800 to-black ring-1 ring-white/20 shadow-lg',
        textClass: 'text-sky-300',
      };
    case 'mono-minimal':
      return {
        style: undefined,
        className: 'bg-white/22 backdrop-blur-xl ring-1 ring-white/35 shadow-sm',
        textClass: 'text-white',
      };
    case 'nordic-pastel':
      return {
        style: undefined,
        className: 'bg-gradient-to-br from-stone-100 to-emerald-100 ring-1 ring-white/70 shadow-md',
        textClass: 'text-slate-800',
      };
    case 'ios-vibrant':
    default:
      return {
        style: { backgroundColor: accentColor },
        className: 'ring-1 ring-white/20 shadow-lg',
        textClass: 'text-white',
      };
  }
}
