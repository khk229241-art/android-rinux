import React from 'react';
import { Check, FolderOpen, Globe, Moon, RotateCcw, Sun, Terminal } from 'lucide-react';
import { DISTRO_LABELS } from '../../data/installerScripts';
import { WALLPAPERS } from '../../data/packages';
import { DistroId, SystemState } from '../../types/os';
import { getIconPackClasses, getIconShapeClass, ICON_PACKS, ICON_SHAPES } from '../../utils/iconTheme';

interface SettingsAppProps {
  systemState: SystemState;
  onUpdateState: (patch: Partial<SystemState>) => void;
  onResetOs: () => void;
}

export const SettingsApp: React.FC<SettingsAppProps> = ({
  systemState,
  onUpdateState,
  onResetOs,
}) => {
  const distros: DistroId[] = ['ubuntu', 'debian', 'arch', 'alpine'];

  return (
    <div className="os-scroll h-full overflow-y-auto bg-stone-50 px-4 py-3 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <h2 className="mb-3 text-base font-bold tracking-tight">설정</h2>

      {/* Appearance & Wallpaper */}
      <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-semibold">테마 및 배경화면</span>
          <button
            type="button"
            onClick={() => onUpdateState({ darkMode: !systemState.darkMode })}
            className="min-h-[34px] flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 text-xs font-medium text-slate-800 dark:bg-zinc-800 dark:text-zinc-100"
          >
            {systemState.darkMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span>{systemState.darkMode ? '다크 모드' : '라이트 모드'}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {WALLPAPERS.map((wp) => {
            const active = systemState.wallpaperId === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => onUpdateState({ wallpaperId: wp.id })}
                className={`group relative overflow-hidden rounded-xl border-2 text-left transition-all ${
                  active ? 'border-blue-600' : 'border-transparent'
                }`}
              >
                <div className="relative aspect-[9/14] w-full overflow-hidden bg-slate-900">
                  <img
                    src={wp.src}
                    alt={wp.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-1.5">
                    <div className="truncate text-[10px] font-medium text-white">{wp.name}</div>
                  </div>
                  {active && (
                    <div className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                      <Check className="h-3 w-3" />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Icon Pack & Shape */}
      <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-semibold">아이콘 팩 & 모양</span>
          <div className="flex items-center gap-1.5">
            {[
              { icon: Globe, gradient: 'from-orange-500 to-rose-600' },
              { icon: Terminal, gradient: 'from-zinc-700 to-zinc-950' },
              { icon: FolderOpen, gradient: 'from-sky-500 to-blue-600' },
            ].map((sample, idx) => {
              const Icon = sample.icon;
              const themed = getIconPackClasses(systemState.iconPack, sample.gradient);
              return (
                <div
                  key={idx}
                  className={`flex h-7 w-7 items-center justify-center ${getIconShapeClass(systemState.iconShape)} ${themed.container}`}
                >
                  <Icon className={`h-3.5 w-3.5 ${themed.icon}`} />
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {ICON_PACKS.map((pack) => {
            const active = systemState.iconPack === pack.id;
            return (
              <button
                key={pack.id}
                type="button"
                onClick={() => onUpdateState({ iconPack: pack.id })}
                className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 text-blue-900 dark:bg-blue-950/40 dark:text-blue-200'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800/50'
                }`}
              >
                <div className="text-xs font-semibold">{pack.name}</div>
                <div className="text-[10px] opacity-75">{pack.subtitle}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
          {ICON_SHAPES.map((shape) => {
            const active = systemState.iconShape === shape.id;
            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => onUpdateState({ iconShape: shape.id })}
                className={`flex-1 rounded-lg py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                {shape.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Distro & Identity */}
      <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 text-xs font-semibold">리눅스 배포판 (ARM64)</div>
        <div className="grid grid-cols-2 gap-1.5">
          {distros.map((d) => {
            const active = systemState.distro === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onUpdateState({ distro: d })}
                className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 text-blue-900 dark:bg-blue-950/40 dark:text-blue-200'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800/50'
                }`}
              >
                <div className="text-xs font-semibold truncate">{DISTRO_LABELS[d].name}</div>
                <div className="text-[10px] opacity-75 font-mono">{DISTRO_LABELS[d].pkgMgr}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* System Bridges */}
      <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100 px-3.5 dark:border-zinc-800 dark:bg-zinc-900 dark:divide-zinc-800">
        <div className="flex items-center justify-between py-3">
          <div>
            <div className="text-xs font-medium">Android /sdcard 브리지</div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">다운로드 및 사진 폴더를 리눅스와 공유</div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateState({ androidStorageMounted: !systemState.androidStorageMounted })}
            className={`h-7 w-12 rounded-full p-0.5 transition-colors ${
              systemState.androidStorageMounted ? 'bg-blue-600' : 'bg-slate-300 dark:bg-zinc-700'
            }`}
            aria-label="Android 저장소 브리지 토글"
          >
            <div
              className={`h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                systemState.androidStorageMounted ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between py-3">
          <div>
            <div className="text-xs font-medium">OpenSSH 서버 (:8022)</div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">원격 터미널 및 SFTP 파일 전송</div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateState({ sshEnabled: !systemState.sshEnabled })}
            className={`h-7 w-12 rounded-full p-0.5 transition-colors ${
              systemState.sshEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-zinc-700'
            }`}
            aria-label="OpenSSH 토글"
          >
            <div
              className={`h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                systemState.sshEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Reset */}
      <button
        type="button"
        onClick={onResetOs}
        className="min-h-[44px] flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>가상 파일시스템 및 OS 설정 초기화</span>
      </button>
    </div>
  );
};
