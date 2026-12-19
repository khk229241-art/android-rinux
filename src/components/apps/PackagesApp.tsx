import React, { useState } from 'react';
import { Check, Download, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { DISTRO_LABELS } from '../../data/installerScripts';
import { DistroId, LinuxPackage } from '../../types/os';

interface PackagesAppProps {
  packages: LinuxPackage[];
  distro: DistroId;
  installingPkgId: string | null;
  onTogglePackage: (pkgId: string, install: boolean) => void;
}

const CATEGORIES: Array<{ id: 'all' | 'featured' | LinuxPackage['category']; label: string }> = [
  { id: 'all', label: '전체' },
  { id: 'featured', label: '추천' },
  { id: 'compat', label: 'Wine·APK' },
  { id: 'media', label: '앱·미디어' },
  { id: 'dev', label: '개발' },
  { id: 'system', label: '최적화' },
];

export const PackagesApp: React.FC<PackagesAppProps> = ({
  packages,
  distro,
  installingPkgId,
  onTogglePackage,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | 'featured' | LinuxPackage['category']>('all');

  const filtered = packages.filter((pkg) => {
    const matchCat =
      category === 'all'
        ? true
        : category === 'featured'
          ? Boolean(pkg.featured)
          : pkg.category === category;
    const matchQuery =
      !query.trim() ||
      pkg.name.toLowerCase().includes(query.toLowerCase()) ||
      pkg.summary.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  const installedCount = packages.filter((p) => p.installed).length;
  const pkgMgr = DISTRO_LABELS[distro].pkgMgr;

  return (
    <div className="flex h-full flex-col bg-stone-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Mint-style Software Manager Header */}
      <div className="border-b border-slate-200/80 px-4 pt-3 pb-2.5 dark:border-zinc-800">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-base font-bold tracking-tight">소프트웨어 관리자</h2>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Linux Mint 스타일 앱 모음 · APK / Wine / ARM64 검증
            </p>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums shrink-0">
            {pkgMgr} · {installedCount}개
          </span>
        </div>

        {/* Search Input */}
        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="앱 검색 (예: wine, firefox, libreoffice, vlc)"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-8 text-xs focus:border-emerald-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
          />
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-2.5 flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-200/70 p-1 dark:bg-zinc-900">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                category === cat.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Package List */}
      <div className="os-scroll flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {category === 'all' && !query && (
          <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-teal-900 p-3.5 text-white">
            <div className="text-[11px] text-emerald-100">기본 포함 & 안정성 검증 완료</div>
            <div className="mt-0.5 text-sm font-bold">Firefox APK · Wine/Box64 · Waydroid</div>
            <p className="mt-1 text-[11px] leading-relaxed text-emerald-100/90">
              리눅스 네이티브 앱, Windows(.exe), 안드로이드(.apk)를 한 곳에서 간편하게 설치하고 관리합니다.
            </p>
          </div>
        )}

        {filtered.map((pkg) => {
          const isBusy = installingPkgId === pkg.id;
          return (
            <div
              key={pkg.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: pkg.accentColor }}
                >
                  {pkg.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="truncate text-[13px] font-semibold">{pkg.name}</span>
                    {pkg.verified && (
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-slate-600 dark:text-zinc-400">
                    {pkg.summary}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-400 dark:text-zinc-500 tabular-nums">
                    <span>v{pkg.version}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pkg.sizeMb} MB</span>
                    {pkg.source && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{pkg.source}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {pkg.installed ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    설치됨
                  </span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onTogglePackage(pkg.id, false)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    aria-label={`${pkg.name} 제거`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onTogglePackage(pkg.id, true)}
                  className="min-h-[38px] shrink-0 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors whitespace-nowrap flex items-center gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{isBusy ? '설치 중' : '설치'}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
