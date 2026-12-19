import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, FileBox, Play, Smartphone, Upload, Zap } from 'lucide-react';
import { getNodeAtPath } from '../../data/initialFs';
import { VfsNode } from '../../types/os';

export interface InstalledApk {
  id: string;
  name: string;
  sizeLabel: string;
  runtime: 'Android 브리지 (Termux)' | 'Waydroid 컨테이너' | 'Wine + Box64 (.exe)';
  installedAt: string;
}

interface ApkBridgeAppProps {
  fsRoot: VfsNode;
  installedApks: InstalledApk[];
  onInstallApk: (apk: InstalledApk) => void;
  onRunInTerminal: (cmd: string) => void;
  selectedApkPath: string | null;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const ApkBridgeApp: React.FC<ApkBridgeAppProps> = ({
  fsRoot,
  installedApks,
  onInstallApk,
  onRunInTerminal,
  selectedApkPath,
}) => {
  const [runtimeMode, setRuntimeMode] = useState<'android-bridge' | 'waydroid' | 'wine'>('android-bridge');
  const [lastStatus, setLastStatus] = useState<string | null>(null);
  const [apkOptimized, setApkOptimized] = useState(true);
  const [exeInput, setExeInput] = useState('notepad.exe');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sdcardApks = useMemo(() => {
    const dir = getNodeAtPath(fsRoot, '/sdcard/Download');
    if (!dir || dir.type !== 'dir' || !dir.children) return [];
    return Object.values(dir.children).filter((n) => n.name.toLowerCase().endsWith('.apk'));
  }, [fsRoot]);

  const handleInstallEntry = (name: string, sizeBytes: number) => {
    const label =
      runtimeMode === 'wine'
        ? 'Wine + Box64 (.exe)'
        : runtimeMode === 'waydroid'
          ? 'Waydroid 컨테이너'
          : 'Android 브리지 (Termux)';
    onInstallApk({
      id: `pkg-${Date.now()}-${name}`,
      name,
      sizeLabel: formatBytes(sizeBytes),
      runtime: label,
      installedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    });
    setLastStatus(`${name} → ${label} 실행 등록 완료`);
    window.setTimeout(() => setLastStatus(null), 2800);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleInstallEntry(file.name, file.size);
    e.target.value = '';
  };

  const handleOptimizeApks = () => {
    setApkOptimized(true);
    setLastStatus('ART speed-profile 컴파일 · HWUI GPU 가속 · 메모리 보호 적용 완료');
    window.setTimeout(() => setLastStatus(null), 3000);
  };

  return (
    <div className="os-scroll h-full overflow-y-auto bg-stone-50 px-4 py-3 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <FileBox className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold">APK · Wine 호환 실행기</h2>
            <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
              Android APK 최적화 & ARM64 Wine+Box64
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleOptimizeApks}
          className="min-h-[34px] shrink-0 flex items-center gap-1 rounded-xl bg-blue-600 px-2.5 text-[11px] font-medium text-white whitespace-nowrap"
        >
          <Zap className="h-3 w-3" />
          <span>최적화</span>
        </button>
      </div>

      {/* 3-Way Runtime Mode Switcher */}
      <div className="mb-3 flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-zinc-900">
        {(
          [
            { id: 'android-bridge', label: 'Android 브리지' },
            { id: 'waydroid', label: 'Waydroid' },
            { id: 'wine', label: 'Wine (.exe)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setRuntimeMode(tab.id)}
            className={`flex-1 rounded-lg py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              runtimeMode === tab.id
                ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* APK Optimization Status Summary */}
      <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white px-3 py-2.5 text-[11px] dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <span className="font-semibold">APK 실행 최적화 상태</span>
          <span className="font-medium text-emerald-700 dark:text-emerald-400">
            {apkOptimized ? '적용됨 (speed-profile)' : '대기 중'}
          </span>
        </div>
        <div className="mt-1 text-slate-500 dark:text-zinc-400">
          ART 사전 컴파일 · Phantom Process 보호 · VirGL/HWUI GPU 가속
        </div>
      </div>

      {runtimeMode === 'wine' ? (
        <div className="mb-3 rounded-2xl border border-orange-200/80 bg-white p-3.5 dark:border-orange-900/50 dark:bg-zinc-900">
          <div className="text-xs font-bold">Wine 9.22 + Box64 (ARM64 → x86_64)</div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-zinc-400">
            ESync, DXVK 및 Dynarec 최적화 옵션이 적용된 상태로 Windows <code className="font-mono">.exe</code> /{' '}
            <code className="font-mono">.msi</code> 프로그램을 실행합니다.
          </p>
          <div className="mt-2.5 flex items-center gap-1.5">
            <input
              type="text"
              value={exeInput}
              onChange={(e) => setExeInput(e.target.value)}
              placeholder="실행할 .exe 파일명"
              className="flex-1 rounded-xl border border-slate-200 bg-stone-50 px-3 py-2 font-mono text-xs focus:border-orange-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
            />
            <button
              type="button"
              onClick={() => onRunInTerminal(`linos-wine-run ${exeInput || 'notepad.exe'}`)}
              className="min-h-[38px] shrink-0 rounded-xl bg-orange-600 px-3 text-xs font-medium text-white whitespace-nowrap"
            >
              실행
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {['notepad.exe', 'calc.exe', 'winecfg'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setExeInput(preset);
                  onRunInTerminal(`linos-wine-run ${preset}`);
                }}
                className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-[10.5px] text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept=".apk,.exe,.msi,application/vnd.android.package-archive"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mb-3 flex min-h-[70px] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-400/70 bg-emerald-50/60 p-3 text-center hover:bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30"
          >
            <Upload className="mb-1 h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              내 기기에서 .apk 또는 .exe 파일 선택
            </span>
            <span className="mt-0.5 text-[10.5px] text-emerald-700/80 dark:text-emerald-300/75">
              기본 포함: firefox-android.apk (Mozilla 공식 빌드)
            </span>
          </button>
        </>
      )}

      {selectedApkPath && (
        <div className="mb-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-[11px] text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200">
          선택된 파일: <span className="font-mono font-semibold">{selectedApkPath}</span>
        </div>
      )}

      {lastStatus && (
        <div className="mb-3 flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-[11px] font-medium text-white">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{lastStatus}</span>
        </div>
      )}

      {/* /sdcard/Download APKs */}
      <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold">/sdcard/Download 내 APK</span>
          <span className="font-mono text-[10.5px] text-slate-400">{sdcardApks.length}개</span>
        </div>
        <div className="space-y-2">
          {sdcardApks.map((apk) => (
            <div
              key={apk.name}
              className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2 dark:bg-zinc-950"
            >
              <div className="min-w-0">
                <div className="truncate font-mono text-xs font-medium">{apk.name}</div>
                <div className="text-[10.5px] text-slate-500 tabular-nums">{formatBytes(apk.size)}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleInstallEntry(apk.name, apk.size)}
                  className="min-h-[34px] rounded-lg bg-emerald-600 px-2.5 text-[11px] font-medium text-white"
                >
                  설치
                </button>
                <button
                  type="button"
                  onClick={() => onRunInTerminal(`linos-apk-install /sdcard/Download/${apk.name}`)}
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"
                  title="터미널 명령으로 실행"
                >
                  <Play className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Installed APK / Wine List */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
          <Smartphone className="h-3.5 w-3.5 text-slate-500" />
          <span>등록된 APK · Wine 앱 ({installedApks.length})</span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-zinc-800">
          {installedApks.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-2 text-xs">
              <div className="min-w-0">
                <div className="truncate font-medium">{item.name}</div>
                <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                  {item.runtime} · {item.sizeLabel} · {item.installedAt}
                </div>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                최적화됨
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
