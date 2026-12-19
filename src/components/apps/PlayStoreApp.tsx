import React, { useState } from 'react';
import { Check, Search, ShoppingBag, Terminal } from 'lucide-react';
import { AppId, InstalledShortcut } from '../../types/os';

interface PlayStoreAppProps {
  onOpenApp: (appId: AppId) => void;
  onRunInTerminal: (cmd: string) => void;
  onAddShortcut?: (shortcut: InstalledShortcut) => void;
}

interface StoreAppItem {
  id: string;
  name: string;
  vendor: string;
  category: string;
  pkg: string;
  color: string;
  defaultInstalled: boolean;
  launchApp?: AppId;
}

const STORE_APPS: StoreAppItem[] = [
  {
    id: 'firefox-android',
    name: 'Firefox 브라우저',
    vendor: 'Mozilla',
    category: '브라우저 · 기본 포함',
    pkg: 'org.mozilla.firefox',
    color: '#ea580c',
    defaultInstalled: true,
    launchApp: 'firefox',
  },
  {
    id: 'termux-app',
    name: 'Termux',
    vendor: 'Fredrik Fornwall',
    category: '리눅스 터미널',
    pkg: 'com.termux',
    color: '#18181b',
    defaultInstalled: true,
    launchApp: 'terminal',
  },
  {
    id: 'aurora',
    name: 'Aurora Store',
    vendor: 'Aurora OSS',
    category: 'Play 호환 스토어',
    pkg: 'com.aurora.store',
    color: '#0284c7',
    defaultInstalled: false,
  },
  {
    id: 'kakaotalk',
    name: 'KakaoTalk',
    vendor: 'Kakao Corp.',
    category: '메신저',
    pkg: 'com.kakao.talk',
    color: '#ca8a04',
    defaultInstalled: false,
  },
  {
    id: 'vscode-bridge',
    name: 'VSCodium / code-server',
    vendor: 'OSS Community',
    category: '개발 도구',
    pkg: 'com.termux.code',
    color: '#2563eb',
    defaultInstalled: false,
    launchApp: 'editor',
  },
  {
    id: 'youtube-bridge',
    name: 'YouTube',
    vendor: 'Google LLC',
    category: '미디어',
    pkg: 'com.google.android.youtube',
    color: '#dc2626',
    defaultInstalled: false,
  },
];

export const PlayStoreApp: React.FC<PlayStoreAppProps> = ({
  onOpenApp,
  onRunInTerminal,
  onAddShortcut,
}) => {
  const [query, setQuery] = useState('');
  const [installedIds, setInstalledIds] = useState<string[]>(
    STORE_APPS.filter((a) => a.defaultInstalled).map((a) => a.id),
  );
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = STORE_APPS.filter(
    (app) =>
      !query.trim() ||
      app.name.toLowerCase().includes(query.toLowerCase()) ||
      app.pkg.toLowerCase().includes(query.toLowerCase()),
  );

  const handleInstall = (item: StoreAppItem) => {
    if (!installedIds.includes(item.id)) {
      setInstalledIds((prev) => [...prev, item.id]);
      if (onAddShortcut) {
        onAddShortcut({
          id: `play-${item.id}`,
          name: item.name,
          kind: 'play',
          accentColor: item.color,
          command: `linos-playstore ${item.pkg}`,
          subtitle: `${item.vendor} · Play 스토어`,
          targetApp: item.launchApp,
        });
      }
      setNotice(`${item.name} 설치 완료 — 홈 화면에 아이콘이 추가되었습니다`);
      window.setTimeout(() => setNotice(null), 2600);
    } else if (item.launchApp) {
      onOpenApp(item.launchApp);
    } else {
      onRunInTerminal(`linos-playstore ${item.pkg}`);
    }
  };

  return (
    <div className="flex h-full flex-col bg-stone-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="border-b border-slate-200/80 px-4 pt-3 pb-2.5 dark:border-zinc-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 via-sky-500 to-blue-600 text-white">
              <ShoppingBag className="h-3.5 w-3.5" />
            </div>
            <h2 className="text-sm font-bold">Google Play 브리지</h2>
          </div>
          <button
            type="button"
            onClick={() => onRunInTerminal('setup-waydroid-playstore')}
            className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[10.5px] font-medium text-slate-700 dark:bg-zinc-800 dark:text-zinc-200 whitespace-nowrap"
          >
            <Terminal className="h-3 w-3" />
            <span>GAPPS 설정</span>
          </button>
        </div>

        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="앱 또는 패키지명 검색 (예: com.kakao.talk)"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-8 text-xs focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
          />
        </div>
      </div>

      <div className="os-scroll flex-1 space-y-2 overflow-y-auto px-3.5 py-3">
        <div className="rounded-2xl border border-blue-200/80 bg-blue-50/70 p-3 text-[11px] leading-relaxed text-blue-950 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
          실제 안드로이드 폰(Termux/PRoot)에서는 <code className="font-mono font-semibold">linos-playstore</code> 명령으로
          호스트 Google Play 스토어를 바로 호출하며, 네이티브 리눅스(PostmarketOS/Droidian)에서는{' '}
          <code className="font-mono font-semibold">Waydroid + GAPPS</code>로 실행합니다.
        </div>

        {notice && (
          <div className="rounded-xl bg-emerald-600 px-3 py-2 text-[11px] font-medium text-white">
            {notice}
          </div>
        )}

        {filtered.map((app) => {
          const isInstalled = installedIds.includes(app.id);
          return (
            <div
              key={app.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: app.color }}
                >
                  {app.name.slice(0, 1)}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{app.name}</div>
                  <div className="truncate text-[10.5px] text-slate-500 dark:text-zinc-400">
                    {app.vendor} · {app.category}
                  </div>
                  <div className="truncate font-mono text-[10px] text-slate-400">{app.pkg}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleInstall(app)}
                className={`min-h-[36px] shrink-0 rounded-xl px-3 text-xs font-medium whitespace-nowrap flex items-center gap-1 ${
                  isInstalled
                    ? 'bg-slate-100 text-slate-800 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'bg-blue-600 text-white'
                }`}
              >
                {isInstalled ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>열기</span>
                  </>
                ) : (
                  <span>설치</span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
