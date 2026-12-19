import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { PhoneOS } from './components/os/PhoneOS';
import { DeploymentStudio } from './components/studio/DeploymentStudio';
import { createInitialFs } from './data/initialFs';
import { INITIAL_PACKAGES } from './data/packages';
import { AppId, LinuxPackage, SystemState, VfsNode } from './types/os';

const STORAGE_KEYS = {
  state: 'linos_state_v1',
  fs: 'linos_vfs_v1',
  packages: 'linos_packages_v1',
};

const DEFAULT_SYSTEM_STATE: SystemState = {
  isLocked: false,
  activeApp: null,
  recentApps: ['terminal', 'files', 'installer'],
  wallpaperId: 'alpine-frost',
  darkMode: false,
  iconPack: 'ios-vibrant',
  iconShape: 'squircle',
  wifiEnabled: true,
  sshEnabled: true,
  waylandDisplay: true,
  brightness: 100,
  volume: 70,
  username: 'mobile',
  hostname: 'android-linos',
  distro: 'ubuntu',
  androidStorageMounted: true,
  installMethod: 'proot',
  desktopEnv: 'cupertino-xfce',
  physicalRamGb: 12,
  unifiedVramGb: 16,
};

export default function App() {
  const [systemState, setSystemState] = useState<SystemState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.state);
      if (saved) return { ...DEFAULT_SYSTEM_STATE, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SYSTEM_STATE;
  });

  const [fsRoot, setFsRoot] = useState<VfsNode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.fs);
      if (saved) return JSON.parse(saved) as VfsNode;
    } catch {
      // ignore storage errors
    }
    return createInitialFs(DEFAULT_SYSTEM_STATE.username);
  });

  const [packages, setPackages] = useState<LinuxPackage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.packages);
      if (saved) return JSON.parse(saved) as LinuxPackage[];
    } catch {
      // ignore storage errors
    }
    return INITIAL_PACKAGES;
  });

  const [installingPkgId, setInstallingPkgId] = useState<string | null>(null);
  const [fullscreenPhone, setFullscreenPhone] = useState(false);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', systemState.darkMode);
  }, [systemState.darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.state, JSON.stringify(systemState));
    } catch {
      // ignore
    }
  }, [systemState]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.fs, JSON.stringify(fsRoot));
    } catch {
      // ignore
    }
  }, [fsRoot]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.packages, JSON.stringify(packages));
    } catch {
      // ignore
    }
  }, [packages]);

  const handleUpdateState = (patch: Partial<SystemState>) => {
    setSystemState((prev) => ({ ...prev, ...patch }));
  };

  const handleTogglePackage = (pkgId: string, install: boolean) => {
    setInstallingPkgId(pkgId);
    window.setTimeout(() => {
      setPackages((prev) =>
        prev.map((pkg) => (pkg.id === pkgId ? { ...pkg, installed: install } : pkg)),
      );
      setInstallingPkgId(null);
    }, 500);
  };

  const handleResetOs = () => {
    setSystemState(DEFAULT_SYSTEM_STATE);
    setFsRoot(createInitialFs(DEFAULT_SYSTEM_STATE.username));
    setPackages(INITIAL_PACKAGES);
    try {
      localStorage.removeItem(STORAGE_KEYS.state);
      localStorage.removeItem(STORAGE_KEYS.fs);
      localStorage.removeItem(STORAGE_KEYS.packages);
      localStorage.removeItem('linos_shortcuts_v1');
      localStorage.removeItem('linos_local_llms_v1');
      localStorage.removeItem('linos_installed_clis_v1');
    } catch {
      // ignore
    }
  };

  const handleLaunchAppFromStudio = (appId: AppId) => {
    setSystemState((prev) => ({
      ...prev,
      isLocked: false,
      activeApp: appId,
      recentApps: [appId, ...prev.recentApps.filter((a) => a !== appId)].slice(0, 6),
    }));
  };

  return (
    <div className="min-h-[100dvh] bg-stone-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Desktop 3-Zone Top Bar (Hidden on mobile so mobile gets full 100dvh Phone OS) */}
      <header className="hidden lg:flex items-center justify-between gap-8 border-b border-slate-200 bg-white/85 px-8 py-3.5 backdrop-blur-md sticky top-0 z-30 dark:border-zinc-800 dark:bg-zinc-950/85">
        <a href="#overview" className="text-lg font-bold tracking-tight text-slate-900 dark:text-zinc-100 whitespace-nowrap shrink-0">
          LinOS Mobile
        </a>

        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-zinc-400">
          <a href="#overview" className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0">
            환경 개요
          </a>
          <a href="#builder" className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0">
            스크립트 생성
          </a>
          <a href="#touch" className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0">
            터치·제스처
          </a>
          <a href="#steps" className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0">
            설치 안내
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setFullscreenPhone((v) => !v)}
            className="min-h-[40px] flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0"
          >
            {fullscreenPhone ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{fullscreenPhone ? '스튜디오 보기' : 'OS 단독 보기'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px]">
        {/* Mobile Viewport: Direct 100dvh iPhone-style Mobile Linux OS */}
        <div className="lg:hidden">
          <PhoneOS
            systemState={systemState}
            onUpdateState={handleUpdateState}
            fsRoot={fsRoot}
            setFsRoot={setFsRoot}
            packages={packages}
            installingPkgId={installingPkgId}
            onTogglePackage={handleTogglePackage}
            onResetOs={handleResetOs}
            isFullscreen={true}
          />
        </div>

        {/* Desktop Viewport: Side-by-Side Live PhoneOS + Android Deployment Studio (or Centered Phone Focus) */}
        <div className="hidden lg:block px-8 py-6">
          {fullscreenPhone ? (
            <div className="flex justify-center">
              <PhoneOS
                systemState={systemState}
                onUpdateState={handleUpdateState}
                fsRoot={fsRoot}
                setFsRoot={setFsRoot}
                packages={packages}
                installingPkgId={installingPkgId}
                onTogglePackage={handleTogglePackage}
                onResetOs={handleResetOs}
                isFullscreen={true}
              />
            </div>
          ) : (
            <div className="grid grid-cols-[400px_1fr] items-start gap-8">
              <div className="sticky top-20">
                <PhoneOS
                  systemState={systemState}
                  onUpdateState={handleUpdateState}
                  fsRoot={fsRoot}
                  setFsRoot={setFsRoot}
                  packages={packages}
                  installingPkgId={installingPkgId}
                  onTogglePackage={handleTogglePackage}
                  onResetOs={handleResetOs}
                  isFullscreen={false}
                />
              </div>
              <DeploymentStudio
                systemState={systemState}
                onUpdateState={handleUpdateState}
                onLaunchApp={handleLaunchAppFromStudio}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
