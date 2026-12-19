import React, { useEffect, useMemo, useState } from 'react';
import { Cpu, HardDrive, Layers, MemoryStick, Server, ShieldCheck, Terminal, Zap } from 'lucide-react';
import { DISTRO_LABELS } from '../../data/installerScripts';
import { SystemState } from '../../types/os';
import {
  calculateUnifiedMemoryPlan,
  MAX_UNIFIED_VRAM_GB,
  PHYSICAL_RAM_OPTIONS,
  UNIFIED_VRAM_PRESETS,
} from '../../utils/vramPool';

interface MonitorAppProps {
  systemState: SystemState;
  onToggleSsh: () => void;
  onToggleWayland: () => void;
  onUpdateState?: (patch: Partial<SystemState>) => void;
  onRunInTerminal?: (cmd: string) => void;
}

export const MonitorApp: React.FC<MonitorAppProps> = ({
  systemState,
  onToggleSsh,
  onToggleWayland,
  onUpdateState,
  onRunInTerminal,
}) => {
  const [cores, setCores] = useState<number[]>([28, 34, 22, 19, 46, 52, 14, 16]);
  const [zramEnabled, setZramEnabled] = useState(true);
  const [optimizeDone, setOptimizeDone] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCores((prev) =>
        prev.map((val, idx) => {
          const base = idx >= 4 && idx <= 5 ? 42 : 20;
          const delta = Math.round((Math.random() - 0.48) * 14);
          return Math.max(6, Math.min(92, Math.round(val * 0.6 + (base + delta) * 0.4)));
        }),
      );
    }, 1500);
    return () => window.clearInterval(id);
  }, []);

  const avgCpu = Math.round(cores.reduce((a, b) => a + b, 0) / cores.length);
  const distro = DISTRO_LABELS[systemState.distro];
  const physicalRamGb = systemState.physicalRamGb ?? 12;
  const unifiedVramGb = systemState.unifiedVramGb ?? 16;
  const vramPlan = useMemo(
    () => calculateUnifiedMemoryPlan(physicalRamGb, unifiedVramGb),
    [physicalRamGb, unifiedVramGb],
  );
  const physPct = Math.round((vramPlan.physicalRamGb / vramPlan.targetTotalGb) * 100);
  const zramPct = Math.round((vramPlan.zramGb / vramPlan.targetTotalGb) * 100);
  const swapPct = Math.max(0, 100 - physPct - zramPct);

  return (
    <div className="os-scroll h-full overflow-y-auto bg-stone-50 px-4 py-3 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-base font-bold tracking-tight">시스템 모니터</h2>
        <span className="text-xs text-slate-500 dark:text-zinc-400">aarch64 · {distro.name}</span>
      </div>

      {/* Summary Metric Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
            <span>CPU 사용률</span>
            <Cpu className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums">{avgCpu}%</div>
          <div className="mt-0.5 text-[11px] text-slate-400 dark:text-zinc-500">8코어 ARM64 big.LITTLE</div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
            <span>통합 메모리</span>
            <MemoryStick className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums">{vramPlan.targetTotalGb} GB</div>
          <div className="mt-0.5 text-[11px] text-slate-400 dark:text-zinc-500 tabular-nums">
            물리 {vramPlan.physicalRamGb}GB · 사용 3.4GB
          </div>
        </div>
      </div>

      {/* Unified Memory / AI VRAM Pool (up to 60GB) */}
      <div className="mt-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Layers className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>AI 통합 메모리 · VRAM 풀</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
              RAM + ZRAM(zstd) + UFS 스왑/mmap 통합 (최대 {MAX_UNIFIED_VRAM_GB}GB)
            </p>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <div className="text-lg font-bold leading-none text-blue-700 dark:text-blue-400">
              {vramPlan.targetTotalGb}G
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500 dark:text-zinc-400">
              유효 VRAM {vramPlan.effectiveVramGb}G
            </div>
          </div>
        </div>

        {/* Physical Phone RAM Selection */}
        <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-600 dark:text-zinc-400 whitespace-nowrap">휴대폰 물리 RAM</span>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-zinc-800">
            {PHYSICAL_RAM_OPTIONS.map((gb) => (
              <button
                key={gb}
                type="button"
                onClick={() => {
                  onUpdateState?.({
                    physicalRamGb: gb,
                    unifiedVramGb: Math.max(gb, unifiedVramGb),
                  });
                }}
                className={`rounded-md px-2 py-1 font-mono text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                  physicalRamGb === gb
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                    : 'text-slate-500 dark:text-zinc-400'
                }`}
              >
                {gb}G
              </button>
            ))}
          </div>
        </div>

        {/* Target Unified Pool Slider (physicalRamGb .. 60GB) */}
        <div className="mt-3">
          <input
            type="range"
            min={physicalRamGb}
            max={MAX_UNIFIED_VRAM_GB}
            step={2}
            value={vramPlan.targetTotalGb}
            onChange={(e) => onUpdateState?.({ unifiedVramGb: Number(e.target.value) })}
            className="w-full accent-blue-600"
            aria-label="통합 AI VRAM 용량 슬라이더"
          />
          <div className="mt-1.5 grid grid-cols-5 gap-1">
            {UNIFIED_VRAM_PRESETS.map((preset) => {
              const target = Math.max(physicalRamGb, preset);
              const active = vramPlan.targetTotalGb === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  disabled={preset < physicalRamGb}
                  onClick={() => onUpdateState?.({ unifiedVramGb: target })}
                  className={`min-h-[30px] rounded-lg font-mono text-[11px] font-medium transition-colors disabled:opacity-40 whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {preset}G
                </button>
              );
            })}
          </div>
        </div>

        {/* Stacked Allocation Bar */}
        <div className="mt-3">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
            <div className="h-full bg-emerald-600 transition-all duration-200" style={{ width: `${physPct}%` }} />
            {vramPlan.zramGb > 0 && (
              <div className="h-full bg-blue-500 transition-all duration-200" style={{ width: `${zramPct}%` }} />
            )}
            {vramPlan.swapfileGb > 0 && (
              <div className="h-full bg-slate-400 transition-all duration-200 dark:bg-zinc-500" style={{ width: `${swapPct}%` }} />
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10.5px] text-slate-600 dark:text-zinc-400 tabular-nums">
            <span>물리 RAM {vramPlan.physicalRamGb}G</span>
            <span>ZRAM {vramPlan.zramGb}G</span>
            <span>UFS 스왑·mmap {vramPlan.swapfileGb}G</span>
          </div>
        </div>

        {/* Allocation Summary Rows */}
        <div className="mt-2.5 divide-y divide-slate-100 border-t border-slate-100 text-[11px] dark:divide-zinc-800 dark:border-zinc-800">
          <div className="flex items-center justify-between py-1.5">
            <span className="text-slate-500 dark:text-zinc-400">실행 가능 모델 (GGUF)</span>
            <span className="font-mono font-medium text-slate-800 dark:text-zinc-200">
              {vramPlan.modelRecommendation}
            </span>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span className="text-slate-500 dark:text-zinc-400">속도 특성</span>
            <span className="font-medium text-slate-700 dark:text-zinc-300">{vramPlan.speedProfile}</span>
          </div>
          {vramPlan.diskRequiredGb > 0 && (
            <div className="flex items-center justify-between py-1.5 tabular-nums">
              <span className="text-slate-500 dark:text-zinc-400">필요 저장 공간 (UFS)</span>
              <span className="font-mono text-slate-700 dark:text-zinc-300">약 {vramPlan.diskRequiredGb} GB</span>
            </div>
          )}
        </div>

        <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-500 dark:text-zinc-400">
          실제 안드로이드 기기의 물리 RAM을 초과하는 영역은 zstd ZRAM과 UFS 4.0 스왑/mmap으로 확장됩니다.
        </p>

        {onRunInTerminal && (
          <button
            type="button"
            onClick={() => onRunInTerminal(`linos-vram-pool ${vramPlan.targetTotalGb}`)}
            className="mt-2.5 min-h-[38px] flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-900 whitespace-nowrap"
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>터미널에서 {vramPlan.targetTotalGb}GB 통합 풀 적용</span>
          </button>
        )}
      </div>

      {/* 8-Core Load Chart */}
      <div className="mt-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold">코어별 실시간 부하</span>
          <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">120Hz Compositor</span>
        </div>
        <div className="grid grid-cols-8 items-end gap-1.5 h-20">
          {cores.map((load, i) => (
            <div key={i} className="flex h-full flex-col items-center justify-end gap-1">
              <div className="relative w-full flex-1 overflow-hidden rounded-md bg-slate-100 dark:bg-zinc-800">
                <div
                  className="absolute right-0 bottom-0 left-0 rounded-md bg-blue-600 transition-all duration-500 dark:bg-blue-500"
                  style={{ height: `${load}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-slate-400 tabular-nums">C{i}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Storage Partitions */}
      <div className="mt-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-semibold">마운트 파티션</span>
          <HardDrive className="h-3.5 w-3.5 text-slate-400" />
        </div>
        <div className="space-y-2.5">
          <div>
            <div className="flex justify-between text-xs tabular-nums">
              <span className="font-mono text-[11.5px]">/ (rootfs)</span>
              <span className="text-slate-500 dark:text-zinc-400">6.8 / 24.0 GB</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
              <div className="h-full w-[29%] rounded-full bg-slate-900 dark:bg-zinc-200" />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs tabular-nums">
              <span className="font-mono text-[11.5px]">/sdcard (Android)</span>
              <span className="text-slate-500 dark:text-zinc-400">
                {systemState.androidStorageMounted ? '84 / 218 GB' : '마운트 해제됨'}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
              <div
                className={`h-full rounded-full ${systemState.androidStorageMounted ? 'w-[39%] bg-blue-600' : 'w-0'}`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Running Daemons */}
      <div className="mt-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold">리눅스 시스템 서비스</span>
          <Server className="h-3.5 w-3.5 text-slate-400" />
        </div>
        <div className="divide-y divide-slate-100 dark:divide-zinc-800">
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="font-mono text-xs font-medium">sshd (port 8022)</div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">PC 원격 터미널 접속 허용</div>
            </div>
            <button
              type="button"
              onClick={onToggleSsh}
              className={`min-h-[32px] rounded-lg px-2.5 text-xs font-medium transition-colors ${
                systemState.sshEnabled
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
              }`}
            >
              {systemState.sshEnabled ? '실행 중' : '중지됨'}
            </button>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="font-mono text-xs font-medium">termux-x11 / wayland</div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">120Hz 터치 컴포지터 브리지</div>
            </div>
            <button
              type="button"
              onClick={onToggleWayland}
              className={`min-h-[32px] rounded-lg px-2.5 text-xs font-medium transition-colors ${
                systemState.waylandDisplay
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
              }`}
            >
              {systemState.waylandDisplay ? '활성' : '비활성'}
            </button>
          </div>
        </div>
      </div>

      {/* Compatibility & Optimization */}
      <div className="mt-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs font-semibold">호환성 · 안정성 · 최적화</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setZramEnabled(true);
              setOptimizeDone('ZRAM·Phantom보호·APK 속도 최적화 완료');
              window.setTimeout(() => setOptimizeDone(null), 2600);
            }}
            className="min-h-[30px] flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-medium text-white"
          >
            <Zap className="h-3 w-3" />
            <span>최적화 실행</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100 text-xs dark:divide-zinc-800">
          <div className="flex items-center justify-between py-2">
            <span>ZRAM 메모리 압축 (lz4)</span>
            <button
              type="button"
              onClick={() => setZramEnabled((v) => !v)}
              className={`font-medium ${zramEnabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}`}
            >
              {zramEnabled ? '활성' : '꺼짐'}
            </button>
          </div>
          <div className="flex items-center justify-between py-2">
            <span>Phantom Process Killer 차단</span>
            <span className="font-medium text-emerald-700 dark:text-emerald-400">보호됨</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span>Wine + Box64 (ARM64 → x86_64)</span>
            <span className="font-mono text-[11px] text-slate-600 dark:text-zinc-300">ESync · DXVK</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span>APK 런타임 (Firefox 포함)</span>
            <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">speed-profile</span>
          </div>
        </div>

        {optimizeDone && (
          <div className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            {optimizeDone}
          </div>
        )}
      </div>
    </div>
  );
};
