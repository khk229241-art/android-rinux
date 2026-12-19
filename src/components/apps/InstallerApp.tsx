import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileArchive, FileCode2, HardDrive, Smartphone } from 'lucide-react';
import { DESKTOP_LABELS, DISTRO_LABELS, generateInstallScript } from '../../data/installerScripts';
import { DesktopEnvId, InstallMethodId, SystemState } from '../../types/os';
import {
  buildLinosOverlayFiles,
  downloadAdbAutoInstallerUnix,
  downloadAdbAutoInstallerWindows,
  downloadLinosTarGz,
  downloadRootfsImageBuilder,
  downloadSelfExtractingInstaller,
} from '../../utils/linuxBundle';

interface InstallerAppProps {
  systemState: SystemState;
  onUpdateState: (patch: Partial<SystemState>) => void;
}

export const InstallerApp: React.FC<InstallerAppProps> = ({ systemState, onUpdateState }) => {
  const [copied, setCopied] = useState(false);
  const [gpuAccel, setGpuAccel] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showFiles, setShowFiles] = useState(false);
  const [githubRepo, setGithubRepo] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);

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
      flashStatus('Termux 한 줄 설치 명령 복사됨! Termux를 길게 눌러 붙여넣으세요.');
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

  const flashStatus = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(null), 2600);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadTarGz = async () => {
    const res = await downloadLinosTarGz(cfg);
    flashStatus(`저장됨: ${res.filename} (${res.sizeKb} KB)`);
  };

  const handleDownloadRunSh = async () => {
    const res = await downloadSelfExtractingInstaller(cfg);
    flashStatus(`저장됨: ${res.filename} (${res.sizeKb} KB)`);
  };

  const handleDownloadImgBuilder = () => {
    const res = downloadRootfsImageBuilder(cfg);
    flashStatus(`저장됨: ${res.filename} (${res.sizeKb} KB)`);
  };

  const handleDownloadAdbWin = async () => {
    const res = await downloadAdbAutoInstallerWindows(cfg);
    flashStatus(`저장됨: ${res.filename} (${res.sizeKb} KB)`);
  };

  const handleDownloadAdbUnix = async () => {
    const res = await downloadAdbAutoInstallerUnix(cfg);
    flashStatus(`저장됨: ${res.filename} (${res.sizeKb} KB)`);
  };

  const methods: Array<{ id: InstallMethodId; label: string }> = [
    { id: 'proot', label: '무루팅 Termux' },
    { id: 'chroot', label: '루팅 Chroot' },
    { id: 'postmarket', label: 'PostmarketOS' },
  ];

  const desktopEnvs: DesktopEnvId[] = ['cupertino-xfce', 'phosh-ios', 'hyprland-mobile'];

  return (
    <div className="os-scroll h-full overflow-y-auto bg-stone-50 px-4 py-3 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white">
          <Smartphone className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-bold">휴대폰용 리눅스 파일 빌드</h2>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400">
            .tar.gz 패키지 · 자동 압축해제 .run.sh · .img 빌더 다운로드
          </p>
        </div>
      </div>

      {/* Beginner-Friendly Termux proot-distro Link + Setup APK Guide */}
      <div className="mb-3 space-y-2 rounded-2xl border border-emerald-200/90 bg-emerald-50/70 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
        <div className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
          완전 초보 추천 · Termux 링크 한 줄 설치 (proot-distro)
        </div>
        <p className="text-[11px] leading-relaxed text-emerald-900/85 dark:text-emerald-200/85">
          1) <strong>F-Droid</strong>에서 Termux 설치 → 2) 아래 명령 복사 → 3) Termux 화면을 꾹 눌러 붙여넣고 엔터만 치세요.
        </p>
        <input
          type="text"
          value={githubRepo}
          onChange={(e) => setGithubRepo(e.target.value)}
          placeholder="GitHub 저장소 (선택: 아이디/저장소명)"
          className="w-full rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-emerald-900 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <div className="rounded-xl bg-zinc-950 px-2.5 py-2 font-mono text-[10px] leading-relaxed text-emerald-300 break-all">
          {oneLineTermuxCmd}
        </div>
        <button
          type="button"
          onClick={handleCopyOneLine}
          className="min-h-[40px] flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white whitespace-nowrap"
        >
          {linkCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{linkCopied ? '명령어 복사 완료!' : 'Termux 한 줄 명령 복사하기'}</span>
        </button>
        <div className="pt-1 text-[10.5px] leading-relaxed text-emerald-900/80 dark:text-emerald-200/80">
          <strong>안드로이드 준비앱 APK:</strong> 저장소의 <code className="font-mono">android-bootstrap/</code>가 실제 APK 소스이며, GitHub에 게시하면 <strong>Actions → Build LinOS Setup Helper APK</strong>에서 <code className="font-mono">app-debug.apk</code>가 자동 생성됩니다.
        </div>
      </div>

      {/* Primary Downloadable Linux Package Buttons */}
      <div className="mb-3 space-y-2 rounded-2xl border border-blue-200/80 bg-white p-3 dark:border-blue-900/50 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold">실제 다운로드 파일</span>
          <span className="font-mono text-[10.5px] text-slate-500 dark:text-zinc-400">
            {bundleFiles.length}개 리눅스 파일 포함
          </span>
        </div>

        <button
          type="button"
          onClick={handleDownloadRunSh}
          className="min-h-[44px] flex w-full items-center justify-between rounded-xl bg-blue-600 px-3 py-2 text-left text-white active:scale-[0.98] transition-transform"
        >
          <div className="flex items-center gap-2 min-w-0">
            <FileCode2 className="h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold">올인원 설치 파일 (.run.sh)</div>
              <div className="truncate font-mono text-[10px] text-blue-100">
                linos-mobile-{systemState.distro}-setup.run.sh
              </div>
            </div>
          </div>
          <Download className="h-4 w-4 shrink-0" />
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleDownloadTarGz}
            className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-2.5 text-[11px] font-medium text-white dark:bg-zinc-100 dark:text-zinc-900 whitespace-nowrap"
          >
            <FileArchive className="h-3.5 w-3.5 shrink-0" />
            <span>.tar.gz 받기</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadImgBuilder}
            className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-stone-50 px-2.5 text-[11px] font-medium text-slate-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 whitespace-nowrap"
          >
            <HardDrive className="h-3.5 w-3.5 shrink-0" />
            <span>.img 빌더</span>
          </button>
        </div>

        {/* Full Automatic ADB Install (Termux + Termux:X11 + Linux) */}
        <div className="pt-2 border-t border-slate-100 dark:border-zinc-800">
          <div className="mb-1.5 text-[11px] font-semibold text-slate-800 dark:text-zinc-200">
            PC 연결 전자동 설치 (Termux까지 자동)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleDownloadAdbWin}
              className="min-h-[40px] flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-2 text-[11px] font-medium text-white whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Windows (.bat)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadAdbUnix}
              className="min-h-[40px] flex items-center justify-center gap-1 rounded-xl bg-emerald-700 px-2 text-[11px] font-medium text-white whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Mac/Linux (.sh)</span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            {statusMsg}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowFiles((v) => !v)}
          className="w-full pt-1 text-center text-[11px] font-medium text-blue-600 dark:text-blue-400"
        >
          {showFiles ? '포함된 파일 목록 닫기' : `포함된 ${bundleFiles.length}개 파일 목록 보기`}
        </button>

        {showFiles && (
          <div className="os-scroll max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-xl bg-stone-50 px-2.5 py-1 dark:divide-zinc-800 dark:bg-zinc-950">
            {bundleFiles.map((f) => (
              <div key={f.path} className="py-1.5">
                <div className="truncate font-mono text-[10.5px] font-medium text-slate-800 dark:text-zinc-200">
                  /{f.path}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-zinc-400">{f.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Method Selector */}
      <div className="mb-3 flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-zinc-900">
        {methods.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onUpdateState({ installMethod: m.id })}
            className={`flex-1 rounded-lg py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              systemState.installMethod === m.id
                ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Desktop Environment */}
      <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 text-xs font-semibold">모바일 UI 데스크톱</div>
        <div className="space-y-1.5">
          {desktopEnvs.map((de) => {
            const active = systemState.desktopEnv === de;
            return (
              <button
                key={de}
                type="button"
                onClick={() => onUpdateState({ desktopEnv: de })}
                className={`w-full rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                    : 'border-slate-200 dark:border-zinc-800'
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

        <label className="mt-2.5 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800 cursor-pointer">
          <span className="text-xs">VirGL 3D GPU 가속 활성화</span>
          <input
            type="checkbox"
            checked={gpuAccel}
            onChange={(e) => setGpuAccel(e.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
        </label>

        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span>AI 통합 VRAM 풀 (번들 포함)</span>
            <span className="font-mono font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
              {systemState.unifiedVramGb ?? 16} / 60 GB
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {[12, 24, 36, 48, 60].map((gb) => (
              <button
                key={gb}
                type="button"
                onClick={() =>
                  onUpdateState({
                    unifiedVramGb: Math.max(systemState.physicalRamGb ?? 12, gb),
                  })
                }
                className={`rounded-lg py-1 font-mono text-[10.5px] font-medium whitespace-nowrap ${
                  (systemState.unifiedVramGb ?? 16) === gb
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {gb}G
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Script Copy */}
      <button
        type="button"
        onClick={handleCopy}
        className="mb-2.5 min-h-[40px] flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 whitespace-nowrap"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? '단순 실행 명령 복사됨' : '실행 스크립트 텍스트만 복사'}</span>
      </button>

      {/* Preview */}
      <pre className="os-scroll max-h-44 overflow-auto rounded-2xl border border-slate-200/80 bg-zinc-950 p-3 font-mono text-[10.5px] leading-relaxed text-zinc-200 dark:border-zinc-800">
        {script}
      </pre>
      <div className="mt-2 text-[11px] text-slate-500 dark:text-zinc-400">
        배포판: {DISTRO_LABELS[systemState.distro].name} · 사용자: {systemState.username}
      </div>
    </div>
  );
};
