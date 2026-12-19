import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  Globe,
  HardDrive,
  MousePointer2,
  Smartphone,
  Terminal,
  X,
} from 'lucide-react';
import { DESKTOP_LABELS, DISTRO_LABELS, generateInstallScript } from '../../data/installerScripts';
import { AppId, DesktopEnvId, DistroId, InstallMethodId, SystemState } from '../../types/os';
import {
  buildLinosOverlayFiles,
  downloadAdbAutoInstallerUnix,
  downloadAdbAutoInstallerWindows,
  downloadLinosTarGz,
  downloadRootfsImageBuilder,
  downloadSelfExtractingInstaller,
} from '../../utils/linuxBundle';

interface DeploymentStudioProps {
  systemState: SystemState;
  onUpdateState: (patch: Partial<SystemState>) => void;
  onLaunchApp: (appId: AppId) => void;
}

export const DeploymentStudio: React.FC<DeploymentStudioProps> = ({
  systemState,
  onUpdateState,
  onLaunchApp,
}) => {
  const [gpuAccel, setGpuAccel] = useState(true);
  const [copied, setCopied] = useState(false);
  const [downloadToast, setDownloadToast] = useState<string | null>(null);
  const [selectedPreviewPath, setSelectedPreviewPath] = useState<string>('install-overlay.sh');
  const [githubRepo, setGithubRepo] = useState('khk229241-art/android-rinux');
  const [linkCopied, setLinkCopied] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);

  const installScriptUrl = useMemo(() => {
    const clean = githubRepo.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '');
    if (clean && clean.includes('/')) {
      return `https://raw.githubusercontent.com/${clean}/main/public/install.sh`;
    }
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return origin ? `${origin}/install.sh` : 'https://raw.githubusercontent.com/아이디/저장소/main/public/install.sh';
  }, [githubRepo]);

  const oneLineTermuxCmd = `curl -fsSL ${installScriptUrl} | LINOS_DISTRO=${systemState.distro} bash`;

  const handleCopyOneLine = async () => {
    try {
      await navigator.clipboard.writeText(oneLineTermuxCmd);
      setLinkCopied(true);
      flashDownload('Termux proot-distro 한 줄 설치 명령이 복사되었습니다!');
      window.setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const cfg = useMemo(
    () => ({
      method: systemState.installMethod,
      distro: systemState.distro,
      desktopEnv: systemState.desktopEnv,
      username: systemState.username,
      enableSsh: systemState.sshEnabled,
      mountSdcard: systemState.androidStorageMounted,
      gpuAccel,
      physicalRamGb: systemState.physicalRamGb ?? 12,
      unifiedVramGb: systemState.unifiedVramGb ?? 16,
    }),
    [
      systemState.installMethod,
      systemState.distro,
      systemState.desktopEnv,
      systemState.username,
      systemState.sshEnabled,
      systemState.androidStorageMounted,
      gpuAccel,
      systemState.physicalRamGb,
      systemState.unifiedVramGb,
    ],
  );

  const script = useMemo(() => generateInstallScript(cfg), [cfg]);
  const bundleFiles = useMemo(() => buildLinosOverlayFiles(cfg), [cfg]);
  const activePreviewFile = useMemo(
    () => bundleFiles.find((f) => f.path === selectedPreviewPath) || bundleFiles[0],
    [bundleFiles, selectedPreviewPath],
  );

  const flashDownload = (msg: string) => {
    setDownloadToast(msg);
    window.setTimeout(() => setDownloadToast(null), 3200);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadRunSh = async () => {
    const res = await downloadSelfExtractingInstaller(cfg);
    flashDownload(`다운로드 완료: ${res.filename} (${res.sizeKb} KB)`);
  };

  const handleDownloadTarGz = async () => {
    const res = await downloadLinosTarGz(cfg);
    flashDownload(`다운로드 완료: ${res.filename} (${res.sizeKb} KB)`);
  };

  const handleDownloadImgBuilder = () => {
    const res = downloadRootfsImageBuilder(cfg);
    flashDownload(`다운로드 완료: ${res.filename} (${res.sizeKb} KB)`);
  };

  const handleDownloadAdbWin = async () => {
    const res = await downloadAdbAutoInstallerWindows(cfg);
    flashDownload(`다운로드 완료: ${res.filename} (${res.sizeKb} KB) — USB 디버깅 연결 후 더블클릭 실행`);
  };

  const handleDownloadAdbUnix = async () => {
    const res = await downloadAdbAutoInstallerUnix(cfg);
    flashDownload(`다운로드 완료: ${res.filename} (${res.sizeKb} KB) — bash로 실행`);
  };

  const distros: DistroId[] = ['ubuntu', 'debian', 'arch', 'alpine'];
  const methods: Array<{ id: InstallMethodId; label: string; note: string }> = [
    { id: 'proot', label: 'Termux + PRoot', note: '루팅 불필요' },
    { id: 'chroot', label: 'Chroot 네이티브', note: 'Magisk 루팅' },
    { id: 'postmarket', label: 'PostmarketOS', note: '부트로더 플래싱' },
  ];
  const desktopEnvs: DesktopEnvId[] = ['cupertino-xfce', 'phosh-ios', 'hyprland-mobile'];

  return (
    <div className="space-y-6">
      {/* Real Downloadable Mobile Linux Package Center */}
      <section id="overview" className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance dark:text-zinc-100">
              안드로이드 휴대폰용 리눅스 파일 패키지
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
              <strong>Firefox Android APK</strong> 기본 탑재, <strong>Wine + Box64</strong>(Windows .exe 호환), <strong>Linux Mint 스타일 소프트웨어 관리자</strong>,
              <strong>APK speed-profile 최적화</strong> 및 <strong>Google Play 스토어(Android 브리지 / Waydroid GAPPS)</strong>까지 한 패키지로 내려받을 수 있습니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onLaunchApp('vm')}
              className="min-h-[40px] flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 whitespace-nowrap"
            >
              <Terminal className="h-3.5 w-3.5" />
              <span>VM 부팅 체험</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchApp('firefox')}
              className="min-h-[40px] flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-medium text-white hover:bg-orange-700 whitespace-nowrap"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Firefox</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchApp('localai')}
              className="min-h-[40px] flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
            >
              <span>로컬 AI · HF</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchApp('monitor')}
              className="min-h-[40px] flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 whitespace-nowrap tabular-nums"
            >
              <span>AI VRAM {systemState.unifiedVramGb ?? 16}G</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchApp('apk')}
              className="min-h-[40px] flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 whitespace-nowrap"
            >
              <MousePointer2 className="h-3.5 w-3.5" />
              <span>APK 실행기</span>
            </button>
          </div>
        </div>

        {/* 3 Real File Download Cards */}
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <button
            type="button"
            onClick={handleDownloadRunSh}
            className="flex flex-col justify-between rounded-2xl border border-blue-600 bg-blue-600 p-4 text-left text-white hover:bg-blue-700 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between">
                <FileCode2 className="h-5 w-5" />
                <Download className="h-4 w-4 opacity-90" />
              </div>
              <div className="mt-3 text-sm font-bold">올인원 설치 파일 (.run.sh)</div>
              <p className="mt-1 text-xs leading-snug text-blue-100">
                모든 리눅스 설정 파일(.tar.gz)을 내부에 내장한 단일 실행 파일. 휴대폰 Termux에서 한 번에 설치합니다.
              </p>
            </div>
            <div className="mt-3 truncate font-mono text-[11px] text-blue-100">
              linos-mobile-{systemState.distro}-setup.run.sh
            </div>
          </button>

          <button
            type="button"
            onClick={handleDownloadTarGz}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-stone-50 p-4 text-left text-slate-900 hover:border-slate-400 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-100 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between">
                <FileArchive className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <Download className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-3 text-sm font-bold">리눅스 오버레이 (.tar.gz)</div>
              <p className="mt-1 text-xs leading-snug text-slate-600 dark:text-zinc-400">
                POSIX ustar 압축 패키지({bundleFiles.length}개 파일). 기존 Ubuntu/Debian/Arch에 직접 풀어 덮어쓸 수 있습니다.
              </p>
            </div>
            <div className="mt-3 truncate font-mono text-[11px] text-slate-500 dark:text-zinc-400">
              linos-mobile-{systemState.distro}-arm64.tar.gz
            </div>
          </button>

          <button
            type="button"
            onClick={handleDownloadImgBuilder}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-stone-50 p-4 text-left text-slate-900 hover:border-slate-400 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-100 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between">
                <HardDrive className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <Download className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-3 text-sm font-bold">ext4 이미지 빌더 (.sh)</div>
              <p className="mt-1 text-xs leading-snug text-slate-600 dark:text-zinc-400">
                PC(Linux/WSL)에서 부팅용 4GB ARM64 <code className="font-mono">.img</code> 루트 이미지를 직접 빌드합니다.
              </p>
            </div>
            <div className="mt-3 truncate font-mono text-[11px] text-slate-500 dark:text-zinc-400">
              build-linos-{systemState.distro}-img.sh
            </div>
          </button>
        </div>

        {/* Beginner-Friendly Termux proot-distro Link + Setup APK Info */}
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
            <div className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              Termux 링크 한 줄 설치 (proot-distro)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
              F-Droid에서 Termux를 연 뒤 아래 한 줄을 꾹 눌러 붙여넣고 엔터만 치면 <strong>proot-distro · {DISTRO_LABELS[systemState.distro].name} · Firefox · 독</strong>이 자동 설치됩니다.
            </p>
            <input
              type="text"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value)}
              placeholder="GitHub 저장소 입력 시 Raw 링크 자동 변환 (예: myid/linos-mobile)"
              className="mt-2.5 w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-blue-900 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <div className="mt-2 rounded-xl bg-zinc-950 px-3 py-2 font-mono text-[11px] leading-relaxed text-emerald-300 break-all">
              {oneLineTermuxCmd}
            </div>
            <button
              type="button"
              onClick={handleCopyOneLine}
              className="mt-2.5 min-h-[40px] flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
            >
              {linkCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{linkCopied ? '복사 완료! Termux에 붙여넣으세요' : 'Termux 한 줄 설치 명령 복사'}</span>
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-stone-50 p-4 dark:border-zinc-700 dark:bg-zinc-800/60">
            <div className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              안드로이드 초기 설치 준비앱 (APK 프로젝트)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
              브라우저에서는 APK 바이너리를 직접 서명·컴파일할 수 없어, <strong>바로 빌드되는 Kotlin 앱 소스</strong>(<code className="font-mono">android-bootstrap/</code>)와 <strong>GitHub Actions 자동 APK 빌드 설정</strong>(<code className="font-mono">.github/workflows/build-apk.yml</code>)을 넣어 두었습니다.
            </p>
            <ol className="mt-2.5 space-y-1 text-xs text-slate-700 dark:text-zinc-300 list-decimal list-inside">
              <li>이 프로젝트를 GitHub에 푸시합니다.</li>
              <li>약 3~5분 뒤 저장소 오른쪽 <strong>Releases → Latest</strong>를 엽니다.</li>
              <li><strong>LinOS-Setup-Helper.apk</strong>를 휴대폰에 바로 받아 설치합니다.</li>
            </ol>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setManualModalOpen(true)}
                className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-900 whitespace-nowrap"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>설명서 페이지 바로 열기</span>
              </button>
              <a
                href="/manual.html"
                download="LinOS-Mobile-Manual.html"
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 whitespace-nowrap"
                title="오프라인 HTML 파일 저장"
              >
                <Download className="h-3.5 w-3.5" />
                <span>저장</span>
              </a>
            </div>
          </div>
        </div>

        {/* Full PC-to-Android ADB Auto-Installer (Termux + Termux:X11 + Linux) */}
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-xl">
              <div className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                Termux + Termux:X11 + 리눅스 전자동 설치기 (ADB)
              </div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900/80 dark:text-emerald-200/80">
                안드로이드 보안 정책상 브라우저나 스크립트 혼자서 앱을 몰래 설치할 수는 없습니다. 대신 휴대폰을 PC에 연결(USB 디버깅 켜기)하고 아래 파일을 실행하면
                최신 <strong>Termux</strong>·<strong>Termux:X11</strong> 자동 설치, Android 12+ 백그라운드 종료 해제, 리눅스 설치 파일 전송 및 실행까지 한 번에 진행됩니다.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadAdbWin}
                className="min-h-[42px] flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Windows 자동 설치 (.bat)</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadAdbUnix}
                className="min-h-[42px] flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-900 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>macOS / Linux (.sh)</span>
              </button>
            </div>
          </div>
        </div>

        {downloadToast && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            {downloadToast}
          </div>
        )}
      </section>

      {/* Builder Controls + Included Files Inspector */}
      <section id="builder" className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">
              패키지 구성 및 내부 파일 미리보기
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              설정을 바꾸면 다운로드할 .tar.gz 및 .run.sh 안의 실제 설정 파일이 즉시 재생성됩니다
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[38px] flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? '복사됨' : '간단 명령 복사'}</span>
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          {/* Left Configuration Column */}
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300">설치 방식</div>
              <div className="grid grid-cols-3 gap-1.5">
                {methods.map((m) => {
                  const active = systemState.installMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateState({ installMethod: m.id })}
                      className={`rounded-xl border p-2 text-left transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 text-blue-950 dark:bg-blue-950/40 dark:text-blue-100'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800/60'
                      }`}
                    >
                      <div className="text-[11px] font-semibold truncate">{m.label}</div>
                      <div className="mt-0.5 text-[10px] text-slate-500 dark:text-zinc-400">{m.note}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300">리눅스 배포판</div>
              <div className="grid grid-cols-2 gap-1.5">
                {distros.map((d) => {
                  const active = systemState.distro === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onUpdateState({ distro: d })}
                      className={`rounded-xl border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 text-blue-950 dark:bg-blue-950/40 dark:text-blue-100'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800/60'
                      }`}
                    >
                      <div className="text-xs font-semibold truncate">{DISTRO_LABELS[d].name}</div>
                      <div className="text-[10.5px] font-mono text-slate-500 dark:text-zinc-400">
                        {DISTRO_LABELS[d].pkgMgr}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300">모바일 UI 테마</div>
              <div className="space-y-1.5">
                {desktopEnvs.map((de) => {
                  const active = systemState.desktopEnv === de;
                  return (
                    <button
                      key={de}
                      type="button"
                      onClick={() => onUpdateState({ desktopEnv: de })}
                      className={`w-full rounded-xl border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800/60'
                      }`}
                    >
                      <div className="text-xs font-semibold">{DESKTOP_LABELS[de].name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                        {DESKTOP_LABELS[de].summary}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  사용자 계정명
                </span>
                <input
                  type="text"
                  value={systemState.username}
                  onChange={(e) => onUpdateState({ username: e.target.value || 'mobile' })}
                  className="w-full rounded-xl border border-slate-200 bg-stone-50 px-3 py-2 font-mono text-xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
                />
              </label>

              <div className="space-y-2 pt-5 text-xs">
                <label className="flex items-center justify-between cursor-pointer">
                  <span>VirGL 3D 가속</span>
                  <input
                    type="checkbox"
                    checked={gpuAccel}
                    onChange={(e) => setGpuAccel(e.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>/sdcard 공유</span>
                  <input
                    type="checkbox"
                    checked={systemState.androidStorageMounted}
                    onChange={(e) => onUpdateState({ androidStorageMounted: e.target.checked })}
                    className="h-4 w-4 accent-blue-600"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Right Package File Browser & Code Preview */}
          <div className="flex flex-col min-w-0">
            <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-1">
              {bundleFiles.map((f) => {
                const label = f.path.split('/').pop() || f.path;
                const active = f.path === activePreviewFile.path;
                return (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => setSelectedPreviewPath(f.path)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
              <span className="font-mono truncate">/{activePreviewFile.path}</span>
              <span className="shrink-0 ml-2">권한 {activePreviewFile.mode}</span>
            </div>
            <pre className="os-scroll flex-1 max-h-[340px] overflow-auto rounded-2xl border border-slate-200 bg-zinc-950 p-4 font-mono text-[11.5px] leading-relaxed text-zinc-200 dark:border-zinc-800">
              {activePreviewFile.content}
            </pre>
            <div className="mt-1.5 text-xs text-slate-500 dark:text-zinc-400">
              {activePreviewFile.description}
            </div>
          </div>
        </div>
      </section>

      {/* Gestures & Actual Execution Steps */}
      <div className="grid gap-6 md:grid-cols-2">
        <section id="touch" className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">
            패키지에 내장된 터치 & 제스처 파일
          </h2>
          <dl className="mt-4 divide-y divide-slate-100 text-xs dark:divide-zinc-800">
            <div className="flex justify-between gap-2 py-2.5">
              <dt className="font-mono font-semibold">linos-touchpad</dt>
              <dd className="text-slate-600 dark:text-zinc-400">Python GTK3 플로팅 터치패드 & 단축키</dd>
            </div>
            <div className="flex justify-between gap-2 py-2.5">
              <dt className="font-mono font-semibold">touchegg.conf</dt>
              <dd className="text-slate-600 dark:text-zinc-400">3손가락 스와이프 홈·앱 전환 제스처</dd>
            </div>
            <div className="flex justify-between gap-2 py-2.5">
              <dt className="font-mono font-semibold">termux.properties</dt>
              <dd className="text-slate-600 dark:text-zinc-400">ESC/TAB/CTRL/ALT/화살표 가상 키 바</dd>
            </div>
            <div className="flex justify-between gap-2 py-2.5">
              <dt className="font-mono font-semibold">gtk.css + plank</dt>
              <dd className="text-slate-600 dark:text-zinc-400">iOS 스타일 44px 터치 타겟 & 유리 독</dd>
            </div>
          </dl>
        </section>

        <section id="steps" className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">
              내려받은 파일 실행 방법
            </h2>
          </div>
          <div className="mt-4 space-y-2.5 text-xs">
            <div className="rounded-xl bg-zinc-950 p-3 font-mono text-[11px] leading-relaxed text-zinc-200">
              <div className="text-zinc-400"># Termux (안드로이드 폰)에서 실행</div>
              <div>termux-setup-storage</div>
              <div>bash ~/storage/downloads/linos-mobile-{systemState.distro}-setup.run.sh</div>
              <div className="mt-1.5 text-emerald-400"># 설치 완료 후 GUI 실행</div>
              <div>start-linos</div>
            </div>
            <p className="text-slate-500 dark:text-zinc-400 leading-relaxed">
              실제 4GB 부팅용 ARM64 <code className="font-mono">.img</code> 파일은 Linux PC/WSL에서{' '}
              <code className="font-mono">sudo bash build-linos-{systemState.distro}-img.sh</code> 로 생성할 수 있습니다.
            </p>
          </div>
        </section>
      </div>

      {manualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-stone-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                  LinOS Mobile 사용 설명서 웹 페이지
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/manual.html"
                  download="LinOS-Mobile-Manual.html"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>오프라인 저장</span>
                </a>
                <button
                  type="button"
                  onClick={() => setManualModalOpen(false)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-900 whitespace-nowrap"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>닫기</span>
                </button>
              </div>
            </div>
            <iframe
              src="/manual.html"
              title="LinOS Mobile 사용 설명서 웹 페이지"
              className="h-full w-full flex-1 border-0 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};
