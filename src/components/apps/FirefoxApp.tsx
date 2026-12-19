import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Globe, Plus, RotateCw, ShieldCheck, X } from 'lucide-react';

interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  summary: string;
  color: string;
}

const BOOKMARKS: BookmarkItem[] = [
  {
    id: 'mozilla',
    title: 'Firefox 모바일',
    url: 'https://www.mozilla.org/ko/firefox/',
    summary: 'LinOS Mobile 기본 내장 Gecko 브라우저. 추적 차단 및 터치 스크롤 최적화 적용.',
    color: '#ea580c',
  },
  {
    id: 'fdroid',
    title: 'F-Droid 저장소',
    url: 'https://f-droid.org/packages/com.termux/',
    summary: '안드로이드 Termux 및 오픈소스 APK 공식 저장소.',
    color: '#0284c7',
  },
  {
    id: 'waydroid',
    title: 'Waydroid 문서',
    url: 'https://waydro.id/',
    summary: '순정 ARM64 리눅스에서 안드로이드 APK와 Google Play 스토어를 구동하는 컨테이너.',
    color: '#16a34a',
  },
  {
    id: 'linux',
    title: 'Ubuntu ARM64',
    url: 'https://ubuntu.com/download/arm',
    summary: '모바일 ARM64(aarch64) 환경용 장기 지원(LTS) 리눅스 배포판 포털.',
    color: '#c2410c',
  },
  {
    id: 'github',
    title: 'Termux:X11',
    url: 'https://github.com/termux/termux-x11',
    summary: '안드로이드 네이티브 120Hz X11/Wayland 디스플레이 서버 릴리스.',
    color: '#18181b',
  },
];

interface BrowserTab {
  id: string;
  title: string;
  url: string;
}

export const FirefoxApp: React.FC = () => {
  const [tabs, setTabs] = useState<BrowserTab[]>([
    { id: 'tab-1', title: 'Firefox 새 탭', url: 'about:home' },
  ]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const [addressInput, setAddressInput] = useState('');
  const [showTabs, setShowTabs] = useState(false);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const matchedBookmark = BOOKMARKS.find(
    (b) => activeTab.url === b.url || activeTab.url.includes(b.id),
  );

  const navigateTo = (raw: string, titleOverride?: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    let finalUrl = trimmed;
    if (trimmed !== 'about:home' && !/^https?:\/\//i.test(trimmed)) {
      if (trimmed.includes('.') && !trimmed.includes(' ')) {
        finalUrl = `https://${trimmed}`;
      } else {
        finalUrl = `https://duckduckgo.com/?q=${encodeURIComponent(trimmed)}`;
      }
    }
    const nextTitle =
      titleOverride ||
      (finalUrl === 'about:home'
        ? 'Firefox 새 탭'
        : finalUrl.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]);

    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, url: finalUrl, title: nextTitle } : t)),
    );
    setAddressInput(finalUrl === 'about:home' ? '' : finalUrl);
    setShowTabs(false);
  };

  const addNewTab = () => {
    const id = `tab-${Date.now()}`;
    setTabs((prev) => [...prev, { id, title: 'Firefox 새 탭', url: 'about:home' }]);
    setActiveTabId(id);
    setAddressInput('');
    setShowTabs(false);
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) {
      navigateTo('about:home', 'Firefox 새 탭');
      return;
    }
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      setActiveTabId(remaining[0].id);
    }
  };

  return (
    <div className="flex h-full flex-col bg-stone-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Top Firefox Brand & Privacy Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 px-3.5 py-2 dark:border-zinc-800">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-rose-600 text-[11px] font-bold text-white">
            F
          </div>
          <span className="truncate text-xs font-bold">Firefox</span>
          <span className="text-[10.5px] text-slate-400 dark:text-zinc-500">기본 브라우저</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>추적 보호</span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="os-scroll flex-1 overflow-y-auto px-3.5 py-3">
        {showTabs ? (
          <div className="space-y-2">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold">열린 탭 ({tabs.length})</span>
              <button
                type="button"
                onClick={addNewTab}
                className="flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1 text-xs font-medium text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>새 탭</span>
              </button>
            </div>
            {tabs.map((tab) => (
              <div
                key={tab.id}
                className={`flex items-center justify-between rounded-2xl border p-3 ${
                  tab.id === activeTab.id
                    ? 'border-orange-500 bg-orange-50/60 dark:bg-orange-950/30'
                    : 'border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveTabId(tab.id);
                    setAddressInput(tab.url === 'about:home' ? '' : tab.url);
                    setShowTabs(false);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="truncate text-xs font-semibold">{tab.title}</div>
                  <div className="truncate font-mono text-[10.5px] text-slate-500 dark:text-zinc-400">
                    {tab.url}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => closeTab(tab.id)}
                  className="ml-2 rounded-full p-1.5 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-zinc-800"
                  aria-label="탭 닫기"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : activeTab.url === 'about:home' ? (
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-orange-500 via-amber-500 to-rose-600 p-4 text-white shadow-sm">
              <div className="text-xs font-medium text-white/85">LinOS Mobile 기본 브라우저</div>
              <div className="mt-1 text-lg font-bold tracking-tight">Firefox 133 ARM64</div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-white/90">
                실제 안드로이드 리눅스 패키지(.run.sh / .tar.gz / .img)에도 Firefox가 기본 설치되며 하단 독에 고정됩니다.
              </p>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-zinc-300">
                바로가기 북마크
              </div>
              <div className="grid grid-cols-2 gap-2">
                {BOOKMARKS.map((bm) => (
                  <button
                    key={bm.id}
                    type="button"
                    onClick={() => navigateTo(bm.url, bm.title)}
                    className="rounded-2xl border border-slate-200/80 bg-white p-3 text-left hover:border-orange-400 transition-colors dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div
                      className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold text-white"
                      style={{ backgroundColor: bm.color }}
                    >
                      {bm.title.slice(0, 1)}
                    </div>
                    <div className="truncate text-xs font-semibold">{bm.title}</div>
                    <div className="mt-0.5 line-clamp-2 text-[10.5px] text-slate-500 dark:text-zinc-400">
                      {bm.summary}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2 text-xs font-semibold text-orange-600 dark:text-orange-400">
                <Globe className="h-4 w-4" />
                <span>{activeTab.title}</span>
              </div>
              <div className="mt-1 break-all font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                {activeTab.url}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                {matchedBookmark
                  ? matchedBookmark.summary
                  : '보안 정책(X-Frame-Options) 때문에 시뮬레이터 내부에는 요약 리더 카드로 표시됩니다. 실제 휴대폰의 Firefox에서는 모든 웹페이지가 네이티브로 열립니다.'}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigateTo('about:home', 'Firefox 새 탭')}
                  className="min-h-[38px] rounded-xl bg-slate-100 px-3 text-xs font-medium text-slate-800 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  홈으로 돌아가기
                </button>
                <a
                  href={activeTab.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3 text-xs font-medium text-white"
                >
                  <span>새 창에서 열기</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Firefox Mobile Thumb Address Bar */}
      <div className="border-t border-slate-200/80 bg-white/95 px-2.5 py-2 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateTo(addressInput);
          }}
          className="flex items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => navigateTo('about:home', 'Firefox 새 탭')}
            className="min-h-[36px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            aria-label="뒤로"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="검색 또는 웹 주소 입력"
            className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 bg-stone-50 px-3 text-xs focus:border-orange-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
          />

          <button
            type="button"
            onClick={() => navigateTo(activeTab.url, activeTab.title)}
            className="min-h-[36px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            aria-label="새로고침"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowTabs((v) => !v)}
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border-2 border-slate-700 text-[11px] font-bold tabular-nums dark:border-zinc-300"
            aria-label="탭 목록"
          >
            {tabs.length}
          </button>

          <button
            type="submit"
            className="hidden sm:flex min-h-[36px] min-w-[32px] items-center justify-center rounded-lg bg-orange-600 text-white"
            aria-label="이동"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
