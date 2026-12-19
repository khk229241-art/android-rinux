import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Cpu,
  HardDrive,
  Pause,
  Play,
  RotateCcw,
  Terminal,
  Trash2,
} from 'lucide-react';
import { DESKTOP_LABELS, DISTRO_LABELS } from '../../data/installerScripts';
import { AppId, SystemState } from '../../types/os';

export interface VmSnapshot {
  id: string;
  label: string;
  distro: string;
  createdAt: string;
  ramGb: number;
  cores: number;
}

interface VmAppProps {
  systemState: SystemState;
  onUpdateState: (patch: Partial<SystemState>) => void;
  onOpenApp: (appId: AppId) => void;
  onEnterLiveVmDesktop: () => void;
}

const BOOT_SEQUENCE = (distroName: string, deName: string, cores: number, ramGb: number) => [
  `[    0.000000] Booting Linux on physical CPU 0x0 (aarch64)`,
  `[    0.142108] Linux version 6.6.32-android14-linos (clang 18) #1 SMP PREEMPT`,
  `[    0.310442] Memory: ${ramGb * 1024}MB unified pool (${cores} vCPU online)`,
  `[    0.440891] unified_vram: ${ramGb}GB AI pool ready (LPDDR + zstd ZRAM + UFS mmap)`,
  `[    0.580912] virtio_blk: mounted rootfs (${distroName}) on /dev/vda1 [ext4]`,
  `[    0.842310] systemd[1]: Starting LinOS Mobile (${deName})...`,
  `[    1.095122] systemd[1]: Mounted /sdcard Android Shared Storage Bridge.`,
  `[    1.310401] wayland-compositor[412]: 120Hz touch input & swipe gestures ready.`,
  `[    1.522890] plank[455]: Cupertino frosted dock initialized.`,
  `[    1.701120] waydroid[512]: Android APK bridge & Google Play GAPPS standby.`,
  `[    1.815442] llama-vulkan[548]: Native AI runtime bound (${ramGb}GB VRAM max).`,
  `[    1.884209] firefox[580]: Default Gecko browser preloaded in warm cache.`,
  `[    2.040112] sshd[604]: Listening on 0.0.0.0 port 8022.`,
  `[    2.180004] LinOS Mobile VM ready! Launching interactive touch desktop...`,
];

const SNAPSHOT_KEY = 'linos_vm_snapshots_v1';

export const VmApp: React.FC<VmAppProps> = ({
  systemState,
  onUpdateState,
  onOpenApp,
  onEnterLiveVmDesktop,
}) => {
  const [vmCores, setVmCores] = useState<number>(4);
  const [vmRamGb, setVmRamGb] = useState<number>(systemState.unifiedVramGb ?? 16);
  const [vmStatus, setVmStatus] = useState<'idle' | 'booting' | 'running' | 'paused'>('idle');
  const [bootLogs, setBootLogs] = useState<string[]>([]);
  const [bootProgress, setBootProgress] = useState(0);
  const [snapshots, setSnapshots] = useState<VmSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(SNAPSHOT_KEY);
      if (raw) return JSON.parse(raw) as VmSnapshot[];
    } catch {
      // ignore
    }
    return [
      {
        id: 'snap-clean',
        label: '초기 설치 상태 (Firefox 포함)',
        distro: DISTRO_LABELS[systemState.distro].name,
        createdAt: '기본 스냅샷',
        ramGb: 6,
        cores: 4,
      },
    ];
  });

  const timerRef = useRef<number | null>(null);
  const logBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots));
    } catch {
      // ignore
    }
  }, [snapshots]);

  useEffect(() => {
    if (logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
    }
  }, [bootLogs]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const startVmBoot = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setVmStatus('booting');
    setBootLogs([]);
    setBootProgress(0);

    const lines = BOOT_SEQUENCE(
      DISTRO_LABELS[systemState.distro].name,
      DESKTOP_LABELS[systemState.desktopEnv].name,
      vmCores,
      vmRamGb,
    );
    let idx = 0;

    timerRef.current = window.setInterval(() => {
      if (idx < lines.length) {
        setBootLogs((prev) => [...prev, lines[idx]]);
        setBootProgress(Math.round(((idx + 1) / lines.length) * 100));
        idx += 1;
      } else {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setVmStatus('running');
      }
    }, 180);
  };

  const handlePauseToggle = () => {
    setVmStatus((prev) => (prev === 'running' ? 'paused' : 'running'));
  };

  const handleReset = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setVmStatus('idle');
    setBootLogs([]);
    setBootProgress(0);
  };

  const handleCreateSnapshot = () => {
    const snap: VmSnapshot = {
      id: `snap-${Date.now()}`,
      label: `스냅샷 #${snapshots.length + 1} (${systemState.distro})`,
      distro: DISTRO_LABELS[systemState.distro].name,
      createdAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      ramGb: vmRamGb,
      cores: vmCores,
    };
    setSnapshots((prev) => [snap, ...prev]);
  };

  const handleRestoreSnapshot = (snap: VmSnapshot) => {
    setVmCores(snap.cores);
    setVmRamGb(snap.ramGb);
    startVmBoot();
  };

  const handleDeleteSnapshot = (id: string) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="os-scroll h-full overflow-y-auto bg-stone-50 px-4 py-3 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold">리눅스 VM 미리보기</h2>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              실제 설치 전 ARM64 부팅과 모바일 OS를 맛보기 체험
            </p>
          </div>
        </div>
        <span className="font-mono text-[10.5px] font-semibold text-slate-500 dark:text-zinc-400">
          {vmStatus === 'idle'
            ? '대기 중'
            : vmStatus === 'booting'
              ? `부팅 ${bootProgress}%`
              : vmStatus === 'paused'
                ? '일시 정지'
                : '실행 중'}
        </span>
      </div>

      {/* Hardware Spec Picker */}
      <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <div className="mb-1.5 font-semibold text-slate-700 dark:text-zinc-300">가상 CPU 코어</div>
            <div className="grid grid-cols-3 gap-1">
              {[2, 4, 8].map((c) => (
                <button
                  key={c}
                  type="button"
                  disabled={vmStatus === 'booting'}
                  onClick={() => setVmCores(c)}
                  className={`rounded-lg py-1.5 font-mono text-[11px] font-medium transition-colors ${
                    vmCores === c
                      ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {c}C
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 font-semibold text-slate-700 dark:text-zinc-300">통합 VRAM/RAM</div>
            <div className="grid grid-cols-4 gap-1">
              {[8, 16, 32, 60].map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={vmStatus === 'booting'}
                  onClick={() => {
                    setVmRamGb(r);
                    onUpdateState({ unifiedVramGb: Math.max(systemState.physicalRamGb ?? 12, r) });
                  }}
                  className={`rounded-lg py-1.5 font-mono text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                    vmRamGb === r
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {r}G
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
          <span>배포판: {DISTRO_LABELS[systemState.distro].name}</span>
          <button
            type="button"
            onClick={() => onUpdateState({ distro: systemState.distro === 'ubuntu' ? 'arch' : 'ubuntu' })}
            className="font-medium text-blue-600 dark:text-blue-400"
          >
            배포판 전환
          </button>
        </div>
      </div>

      {/* Primary VM Controls */}
      <div className="mb-3 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={vmStatus === 'running' || vmStatus === 'paused' ? handlePauseToggle : startVmBoot}
          disabled={vmStatus === 'booting'}
          className="min-h-[42px] col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {vmStatus === 'running' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span>
            {vmStatus === 'booting'
              ? `커널 부팅 중 (${bootProgress}%)`
              : vmStatus === 'running'
                ? 'VM 일시 정지'
                : vmStatus === 'paused'
                  ? 'VM 다시 시작'
                  : 'VM 부팅 체험 시작'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="min-h-[42px] flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>리셋</span>
        </button>
      </div>

      {/* Kernel Boot Console */}
      <div
        ref={logBoxRef}
        className="os-scroll mb-3 h-44 overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-3 font-mono text-[10.5px] leading-relaxed text-emerald-400"
      >
        {bootLogs.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-zinc-500">
            <Terminal className="mb-1.5 h-5 w-5 opacity-60" />
            <span>&lsquo;VM 부팅 체험 시작&rsquo;을 누르면 ARM64 커널과 Wayland가 부팅됩니다.</span>
          </div>
        ) : (
          bootLogs.map((line, i) => (
            <div key={i} className="whitespace-pre-wrap break-words">
              {line}
            </div>
          ))
        )}
      </div>

      {/* Quick Jump into VM Session Apps when running */}
      {vmStatus === 'running' && (
        <div className="mb-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="mb-2 text-xs font-semibold text-emerald-950 dark:text-emerald-100">
            VM 부팅 완료 — 바로 체험하기
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onEnterLiveVmDesktop}
              className="min-h-[38px] rounded-xl bg-emerald-600 px-2.5 text-xs font-medium text-white"
            >
              홈 화면 열기
            </button>
            <button
              type="button"
              onClick={() => onOpenApp('firefox')}
              className="min-h-[38px] rounded-xl bg-orange-600 px-2.5 text-xs font-medium text-white"
            >
              Firefox 열기
            </button>
            <button
              type="button"
              onClick={() => onOpenApp('apk')}
              className="min-h-[38px] rounded-xl bg-white px-2.5 text-xs font-medium text-slate-800 border border-slate-200 dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-700"
            >
              APK 설치기
            </button>
            <button
              type="button"
              onClick={() => onOpenApp('playstore')}
              className="min-h-[38px] rounded-xl bg-white px-2.5 text-xs font-medium text-slate-800 border border-slate-200 dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-700"
            >
              Play 스토어
            </button>
          </div>
        </div>
      )}

      {/* VM Snapshots */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <HardDrive className="h-3.5 w-3.5 text-slate-500" />
            <span>VM 스냅샷 ({snapshots.length})</span>
          </div>
          <button
            type="button"
            onClick={handleCreateSnapshot}
            className="flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-800 dark:bg-zinc-800 dark:text-zinc-100"
          >
            <Camera className="h-3 w-3" />
            <span>저장</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-zinc-800">
          {snapshots.map((snap) => (
            <div key={snap.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <div className="truncate text-xs font-medium">{snap.label}</div>
                <div className="text-[10.5px] text-slate-500 tabular-nums dark:text-zinc-400">
                  {snap.cores}C / {snap.ramGb}GB · {snap.createdAt}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleRestoreSnapshot(snap)}
                  className="rounded-lg bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                >
                  복원
                </button>
                {snapshots.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSnapshot(snap.id)}
                    className="rounded-lg p-1 text-slate-400 hover:text-rose-600"
                    aria-label="스냅샷 삭제"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
