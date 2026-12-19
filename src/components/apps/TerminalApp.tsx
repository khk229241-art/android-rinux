import React, { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Trash2 } from 'lucide-react';
import { DISTRO_LABELS } from '../../data/installerScripts';
import { cloneFs, formatTimeStamp, getNodeAtPath, getParentAndName, normalizePath } from '../../data/initialFs';
import { LinuxPackage, SystemState, TerminalEntry, VfsNode } from '../../types/os';
import { calculateUnifiedMemoryPlan, MAX_UNIFIED_VRAM_GB } from '../../utils/vramPool';

interface TerminalAppProps {
  fsRoot: VfsNode;
  setFsRoot: React.Dispatch<React.SetStateAction<VfsNode>>;
  packages: LinuxPackage[];
  onTogglePackage: (pkgId: string, install: boolean) => void;
  systemState: SystemState;
  onUpdateState?: (patch: Partial<SystemState>) => void;
  pendingCommand: string | null;
  onConsumePendingCommand: () => void;
  onCloseApp: () => void;
}

export const TerminalApp: React.FC<TerminalAppProps> = ({
  fsRoot,
  setFsRoot,
  packages,
  onTogglePackage,
  systemState,
  onUpdateState,
  pendingCommand,
  onConsumePendingCommand,
  onCloseApp,
}) => {
  const homePath = `/home/${systemState.username}`;
  const [cwd, setCwd] = useState<string>(homePath);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 'boot-1',
      type: 'info',
      text: `LinOS Mobile 24.04 LTS (${DISTRO_LABELS[systemState.distro].name} · aarch64)`,
    },
    {
      id: 'boot-2',
      type: 'info',
      text: `명령어 도움말: 'help' · 시스템 정보: 'neofetch' · 종료: 'exit'`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const shortCwd = cwd === homePath ? '~' : cwd.startsWith(homePath + '/') ? '~' + cwd.slice(homePath.length) : cwd;
  const promptStr = `${systemState.username}@${systemState.hostname}:${shortCwd}$`;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  const executeCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    const nextEntries: TerminalEntry[] = [
      {
        id: `in-${Date.now()}-${Math.random()}`,
        type: 'input',
        prompt: promptStr,
        text: rawCmd,
      },
    ];

    if (!trimmed) {
      setEntries((prev) => [...prev, ...nextEntries]);
      return;
    }

    setHistory((prev) => [trimmed, ...prev.slice(0, 49)]);
    setHistoryIdx(-1);

    const parts = trimmed.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? [];
    const cmd = parts[0] || '';
    const args = parts.slice(1).map((a) => a.replace(/^['"]|['"]$/g, ''));

    const pushOutput = (text: string, type: TerminalEntry['type'] = 'output') => {
      nextEntries.push({
        id: `out-${Date.now()}-${Math.random()}`,
        type,
        text,
      });
    };

    switch (cmd) {
      case 'clear':
      case 'cls': {
        setEntries([]);
        return;
      }

      case 'exit': {
        onCloseApp();
        return;
      }

      case 'help': {
        pushOutput(
          [
            '사용 가능한 리눅스 셸 명령어:',
            '  ls [-la] [경로]      디렉토리 목록 보기',
            '  cd [경로]            작업 디렉토리 이동 (예: cd /sdcard)',
            '  pwd                  현재 작업 경로 출력',
            '  cat <파일>           파일 내용 출력',
            '  mkdir <폴더>         새 디렉토리 생성',
            '  touch <파일>         빈 파일 생성',
            '  rm <대상>            파일 또는 빈 폴더 삭제',
            '  bash <스크립트.sh>   셸 스크립트 실행',
            '  python3 <파일.py>    Python 스크립트 실행',
            '  apt search / install 패키지 검색 및 설치',
            '  neofetch             ARM64 시스템 사양 출력',
            '  free -h / df -h      메모리 / 통합 VRAM / 저장소 확인',
            '  linos-vram-pool <GB> AI 통합 메모리/VRAM 설정 (최대 60GB)',
            '  linos-hf-pull [repo] Hugging Face GGUF 자동 다운로드',
            '  linos-cli-install    Antigravity 등 AI/개발 CLI 설치',
            '  linos-ai-serve       로컬 AI UI(:8080)용 llama-server 실행',
            '  llama-cli / ollama   네이티브 AI 모델 실행 안내',
            '  uname -a / ps        커널 및 실행 프로세스 확인',
            '  clear / exit         화면 지우기 / 홈으로 복귀',
          ].join('\n'),
        );
        break;
      }

      case 'pwd': {
        pushOutput(cwd);
        break;
      }

      case 'whoami': {
        pushOutput(systemState.username);
        break;
      }

      case 'hostname': {
        pushOutput(systemState.hostname);
        break;
      }

      case 'date': {
        pushOutput(new Date().toString());
        break;
      }

      case 'uname': {
        if (args.includes('-a')) {
          pushOutput(
            `Linux ${systemState.hostname} 6.6.32-android14-aarch64 #1 SMP PREEMPT aarch64 GNU/Linux`,
          );
        } else {
          pushOutput('Linux');
        }
        break;
      }

      case 'echo': {
        pushOutput(args.join(' '));
        break;
      }

      case 'ls':
      case 'll': {
        const showAll = cmd === 'll' || args.some((a) => a.startsWith('-') && (a.includes('a') || a.includes('l')));
        const longFmt = cmd === 'll' || args.some((a) => a.startsWith('-') && a.includes('l'));
        const pathArg = args.find((a) => !a.startsWith('-'));
        const targetPath = pathArg ? normalizePath(pathArg, cwd, systemState.username) : cwd;
        const node = getNodeAtPath(fsRoot, targetPath);

        if (!node) {
          pushOutput(`ls: '${pathArg || targetPath}'에 접근할 수 없습니다: 그런 파일이나 디렉토리가 없습니다`, 'error');
        } else if (node.type === 'file') {
          pushOutput(
            longFmt
              ? `${node.permissions} 1 ${node.owner} ${String(node.size).padStart(6)} ${node.updatedAt} ${node.name}`
              : node.name,
          );
        } else {
          const items = Object.values(node.children || {}).filter((item) => showAll || !item.name.startsWith('.'));
          if (items.length === 0) {
            pushOutput('(비어 있음)');
          } else if (longFmt) {
            pushOutput(
              items
                .map(
                  (item) =>
                    `${item.permissions} 1 ${item.owner.padEnd(8)} ${String(item.size).padStart(6)} ${item.updatedAt} ${item.name}${item.type === 'dir' ? '/' : ''}`,
                )
                .join('\n'),
            );
          } else {
            pushOutput(items.map((item) => (item.type === 'dir' ? `${item.name}/` : item.name)).join('  '));
          }
        }
        break;
      }

      case 'cd': {
        const dest = args[0] || '~';
        const targetPath = normalizePath(dest, cwd, systemState.username);
        const node = getNodeAtPath(fsRoot, targetPath);
        if (!node) {
          pushOutput(`bash: cd: ${dest}: 그런 파일이나 디렉토리가 없습니다`, 'error');
        } else if (node.type !== 'dir') {
          pushOutput(`bash: cd: ${dest}: 디렉토리가 아닙니다`, 'error');
        } else {
          setCwd(targetPath);
        }
        break;
      }

      case 'cat': {
        if (!args[0]) {
          pushOutput('cat: 파일 이름을 입력하세요', 'error');
          break;
        }
        const targetPath = normalizePath(args[0], cwd, systemState.username);
        const node = getNodeAtPath(fsRoot, targetPath);
        if (!node) {
          pushOutput(`cat: ${args[0]}: 그런 파일이나 디렉토리가 없습니다`, 'error');
        } else if (node.type === 'dir') {
          pushOutput(`cat: ${args[0]}: 디렉토리입니다`, 'error');
        } else {
          pushOutput(node.content ?? '');
        }
        break;
      }

      case 'mkdir': {
        if (!args[0]) {
          pushOutput('mkdir: 피연산자가 누락되었습니다', 'error');
          break;
        }
        const targetPath = normalizePath(args[0], cwd, systemState.username);
        const parsed = getParentAndName(targetPath);
        if (!parsed) {
          pushOutput('mkdir: 루트 디렉토리를 생성할 수 없습니다', 'error');
          break;
        }
        const nextFs = cloneFs(fsRoot);
        const parentNode = getNodeAtPath(nextFs, parsed.parentPath);
        if (!parentNode || parentNode.type !== 'dir') {
          pushOutput(`mkdir: '${args[0]}' 디렉토리를 생성할 수 없습니다: 상위 경로 없음`, 'error');
        } else if (parentNode.children?.[parsed.name]) {
          pushOutput(`mkdir: '${args[0]}' 디렉토리를 생성할 수 없습니다: 이미 존재함`, 'error');
        } else {
          parentNode.children = parentNode.children || {};
          parentNode.children[parsed.name] = {
            type: 'dir',
            name: parsed.name,
            permissions: 'drwxr-xr-x',
            owner: systemState.username,
            updatedAt: formatTimeStamp(),
            size: 4096,
            children: {},
          };
          setFsRoot(nextFs);
          pushOutput(`디렉토리 생성됨: ${targetPath}`);
        }
        break;
      }

      case 'touch': {
        if (!args[0]) {
          pushOutput('touch: 파일 피연산자가 누락되었습니다', 'error');
          break;
        }
        const targetPath = normalizePath(args[0], cwd, systemState.username);
        const parsed = getParentAndName(targetPath);
        if (!parsed) break;
        const nextFs = cloneFs(fsRoot);
        const parentNode = getNodeAtPath(nextFs, parsed.parentPath);
        if (!parentNode || parentNode.type !== 'dir') {
          pushOutput(`touch: '${args[0]}'에 접근할 수 없습니다`, 'error');
        } else {
          parentNode.children = parentNode.children || {};
          if (!parentNode.children[parsed.name]) {
            parentNode.children[parsed.name] = {
              type: 'file',
              name: parsed.name,
              permissions: '-rw-r--r--',
              owner: systemState.username,
              updatedAt: formatTimeStamp(),
              size: 0,
              content: '',
            };
          } else {
            parentNode.children[parsed.name].updatedAt = formatTimeStamp();
          }
          setFsRoot(nextFs);
        }
        break;
      }

      case 'rm': {
        const targetArg = args.find((a) => !a.startsWith('-'));
        if (!targetArg) {
          pushOutput('rm: 피연산자가 누락되었습니다', 'error');
          break;
        }
        const targetPath = normalizePath(targetArg, cwd, systemState.username);
        const parsed = getParentAndName(targetPath);
        if (!parsed) {
          pushOutput('rm: 루트 경로는 삭제할 수 없습니다', 'error');
          break;
        }
        const nextFs = cloneFs(fsRoot);
        const parentNode = getNodeAtPath(nextFs, parsed.parentPath);
        const targetNode = parentNode?.children?.[parsed.name];
        if (!targetNode) {
          pushOutput(`rm: '${targetArg}'를 삭제할 수 없습니다: 파일 또는 디렉토리가 없습니다`, 'error');
        } else if (
          targetNode.type === 'dir' &&
          !args.some((a) => a.includes('r')) &&
          Object.keys(targetNode.children || {}).length > 0
        ) {
          pushOutput(`rm: '${targetArg}'를 삭제할 수 없습니다: 비어 있지 않은 디렉토리입니다 (-r 옵션 사용)`, 'error');
        } else if (parentNode?.children) {
          delete parentNode.children[parsed.name];
          setFsRoot(nextFs);
          pushOutput(`삭제됨: ${targetPath}`);
        }
        break;
      }

      case 'neofetch': {
        const distroInfo = DISTRO_LABELS[systemState.distro];
        const installedCount = packages.filter((p) => p.installed).length;
        const plan = calculateUnifiedMemoryPlan(
          systemState.physicalRamGb ?? 12,
          systemState.unifiedVramGb ?? 16,
        );
        pushOutput(
          [
            `       .--.          ${systemState.username}@${systemState.hostname}`,
            `      |o_o |         --------------------------`,
            `      |:_/ |         OS: LinOS Mobile (${distroInfo.name})`,
            `     //   \\ \\        Host: Android ARM64 Smartphone`,
            `    (|     | )       Kernel: 6.6.32-android14-aarch64`,
            `   /'\\_   _/'\\       Shell: bash 5.2 (Cupertino Touch)`,
            `   \\___)=(___/       DE/WM: ${systemState.desktopEnv}`,
            `                     Packages: ${installedCount} (${distroInfo.pkgMgr})`,
            `                     Memory: 3.4 GiB / ${plan.physicalRamGb} GiB (물리 RAM)`,
            `                     AI VRAM Pool: ${plan.targetTotalGb} GiB (ZRAM ${plan.zramGb}G + UFS ${plan.swapfileGb}G)`,
          ].join('\n'),
        );
        break;
      }

      case 'free': {
        const plan = calculateUnifiedMemoryPlan(
          systemState.physicalRamGb ?? 12,
          systemState.unifiedVramGb ?? 16,
        );
        const swapTotal = plan.zramGb + plan.swapfileGb;
        pushOutput(
          [
            '               total        used        free      shared  buff/cache   available',
            `Mem:          ${String(plan.physicalRamGb).padStart(4)}Gi       3.4Gi       ${Math.max(1, plan.physicalRamGb - 7).toFixed(1)}Gi       248Mi       3.6Gi       ${Math.max(1, plan.physicalRamGb - 3.6).toFixed(1)}Gi`,
            `Swap/Pool:    ${String(swapTotal).padStart(4)}Gi       0.2Gi       ${Math.max(0, swapTotal - 0.2).toFixed(1)}Gi`,
            `AI VRAM Pool: ${String(plan.targetTotalGb).padStart(4)}Gi (유효 ${plan.effectiveVramGb}Gi · 추천 ${plan.modelRecommendation})`,
          ].join('\n'),
        );
        break;
      }

      case 'df': {
        pushOutput(
          [
            'Filesystem      Size  Used Avail Use% Mounted on',
            '/dev/block/dm0   24G  6.8G   17G  29% /',
            'tmpfs           5.8G  4.2M  5.8G   1% /tmp',
            `/dev/fuse       218G   84G  134G  39% ${systemState.androidStorageMounted ? '/sdcard' : '(unmounted)'}`,
          ].join('\n'),
        );
        break;
      }

      case 'ps': {
        pushOutput(
          [
            '  PID TTY          TIME CMD',
            '    1 ?        00:00:04 init (proot-distro)',
            '  412 ?        00:00:18 wayland-compositor',
            '  510 ?        00:00:06 pulseaudio',
            systemState.sshEnabled ? '  604 ?        00:00:01 sshd (:8022)' : '',
            '  791 pts/0    00:00:00 bash',
          ]
            .filter(Boolean)
            .join('\n'),
        );
        break;
      }

      case 'which': {
        const target = args[0];
        if (!target) break;
        const pkg = packages.find((p) => p.name.startsWith(target) || p.id === target);
        if (['ls', 'cd', 'cat', 'bash', 'sh', 'uname', 'ps'].includes(target) || (pkg && pkg.installed)) {
          pushOutput(`/usr/bin/${target}`);
        } else {
          pushOutput(`${target}: not found`, 'error');
        }
        break;
      }

      case 'apt':
      case 'pkg': {
        const sub = args[0];
        const pkgName = args[1];
        if (sub === 'update') {
          pushOutput('Hit:1 https://ports.ubuntu.com/ubuntu-ports noble InRelease\nReading package lists... Done');
        } else if (sub === 'search') {
          const matches = packages.filter(
            (p) => !pkgName || p.name.includes(pkgName) || p.summary.includes(pkgName),
          );
          pushOutput(
            matches
              .map((p) => `${p.name}/${systemState.distro} ${p.version} arm64 ${p.installed ? '[installed]' : ''}\n  ${p.summary}`)
              .join('\n'),
          );
        } else if (sub === 'install' && pkgName) {
          const match = packages.find((p) => p.name === pkgName || p.id === pkgName);
          if (!match) {
            pushOutput(`E: Unable to locate package ${pkgName}`, 'error');
          } else if (match.installed) {
            pushOutput(`${match.name} is already the newest version (${match.version}).`);
          } else {
            onTogglePackage(match.id, true);
            pushOutput(
              `Unpacking ${match.name} (${match.version})...\nSetting up ${match.name} (${match.version})...\n설치 완료: ${match.name}`,
            );
          }
        } else if (sub === 'remove' && pkgName) {
          const match = packages.find((p) => p.name === pkgName || p.id === pkgName);
          if (!match || !match.installed) {
            pushOutput(`Package '${pkgName}' is not installed, so not removed`);
          } else {
            onTogglePackage(match.id, false);
            pushOutput(`Removing ${match.name} (${match.version})...\n제거 완료.`);
          }
        } else {
          pushOutput('사용법: apt [update | search <이름> | install <패키지> | remove <패키지>]');
        }
        break;
      }

      case 'bash':
      case 'sh':
      case 'python3': {
        if (!args[0]) {
          pushOutput(`${cmd}: 실행할 스크립트 파일 경로를 지정하세요`, 'error');
          break;
        }
        const targetPath = normalizePath(args[0], cwd, systemState.username);
        const node = getNodeAtPath(fsRoot, targetPath);
        if (!node || node.type !== 'file') {
          pushOutput(`${cmd}: ${args[0]}: 그런 파일이나 디렉토리가 없습니다`, 'error');
          break;
        }
        const lines = (node.content || '').split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'));
        if (cmd === 'python3') {
          const prints = lines
            .filter((l) => l.includes('print('))
            .map((l) =>
              l
                .replace(/.*print\((.*)\)/, '$1')
                .replace(/platform\.machine\(\)/g, "'aarch64'")
                .replace(/platform\.release\(\)/g, "'6.6.32-android14'")
                .replace(/os\.getpid\(\)/g, '1842')
                .replace(/['"]/g, ''),
            );
          pushOutput(prints.length ? prints.join('\n') : `[python3] ${node.name} 실행 완료 (exit 0)`);
        } else {
          const echoed = lines
            .filter((l) => l.startsWith('echo '))
            .map((l) =>
              l
                .slice(5)
                .replace(/['"]/g, '')
                .replace(/\$\(whoami\)/g, systemState.username),
            );
          if (node.content?.includes('uname -a')) {
            echoed.push(`Linux ${systemState.hostname} 6.6.32-android14-aarch64 #1 SMP PREEMPT aarch64 GNU/Linux`);
          }
          pushOutput(echoed.length ? echoed.join('\n') : `[${cmd}] ${node.name} 실행 완료 (exit 0)`);
        }
        break;
      }

      case 'start-linos': {
        pushOutput(
          `[Wayland/Termux-X11] 디스플레이 :0 활성화됨\n데스크톱 셸(${systemState.desktopEnv})이 이미 포그라운드에서 실행 중입니다.`,
        );
        break;
      }

      case 'firefox': {
        pushOutput(
          `[Firefox 133 ARM64] 기본 웹 브라우저 실행됨${args[0] ? `: ${args[0]}` : ''}\n(홈 화면/하단 독의 Firefox 아이콘에서도 열 수 있습니다.)`,
        );
        break;
      }

      case 'linos-apk-install': {
        const apkPath = args[0] || '/sdcard/Download/sample-app.apk';
        pushOutput(
          `[Android Bridge] APK 패키지 검사: ${apkPath}\n→ 호스트 Android 설치기(termux-open) 또는 Waydroid 컨테이너로 전달되었습니다.`,
        );
        break;
      }

      case 'linos-playstore': {
        const pkg = args[0];
        pushOutput(
          pkg
            ? `[Play Store Bridge] am start -a android.intent.action.VIEW -d "market://details?id=${pkg}"`
            : `[Play Store Bridge] 호스트 Google Play 스토어 실행됨 (com.android.vending)`,
        );
        break;
      }

      case 'setup-waydroid-playstore': {
        pushOutput(
          [
            '[Waydroid + GAPPS] 네이티브 모바일 리눅스 구성 명령:',
            '  1) sudo waydroid init -s GAPPS -f',
            '  2) sudo systemctl enable --now waydroid-container',
            '  3) Android ID 확인 후 google.com/android/uncertified 등록',
            '  4) waydroid show-full-ui',
          ].join('\n'),
        );
        break;
      }

      case 'wine':
      case 'linos-wine-run': {
        const targetExe = args[0] || 'notepad.exe';
        pushOutput(
          [
            `[Box64 + Wine 9.22] ARM64 Dynarec 활성화 (FASTNAN=1, ESYNC=1)`,
            `[DXVK/VirGL] GPU 가속 파이프라인 연결 완료`,
            `→ 실행 요청: ${targetExe}`,
          ].join('\n'),
        );
        break;
      }

      case 'linos-optimize': {
        pushOutput(
          [
            '[1/4] APK 실행 최적화: cmd package compile -m speed-profile org.mozilla.firefox, com.termux',
            '[2/4] 메모리 안정성: ZRAM lz4/zstd 압축 활성 · Phantom Process 제한 해제됨',
            '[3/4] 호환성 점검: [OK] firefox-apk  [OK] box64  [OK] wine64  [OK] linos-vram-pool',
            '[4/4] 시스템 안정성 및 최적화 완료.',
          ].join('\n'),
        );
        break;
      }

      case 'linos-vram-pool': {
        const arg = args[0] || 'status';
        const phys = systemState.physicalRamGb ?? 12;
        if (arg === 'status') {
          const plan = calculateUnifiedMemoryPlan(phys, systemState.unifiedVramGb ?? 16);
          pushOutput(
            [
              '=== LinOS 통합 메모리 · AI VRAM 풀 상태 ===',
              `총 통합 풀: ${plan.targetTotalGb} GB (최대 ${MAX_UNIFIED_VRAM_GB} GB)`,
              `구성: 물리 RAM ${plan.physicalRamGb}G + ZRAM(zstd) ${plan.zramGb}G + UFS 스왑/mmap ${plan.swapfileGb}G`,
              `실행 가능 모델: ${plan.modelRecommendation}`,
              `속도 특성: ${plan.speedProfile}`,
            ].join('\n'),
          );
          break;
        }
        const parsedGb = Number(arg);
        if (!Number.isFinite(parsedGb) || parsedGb < phys || parsedGb > MAX_UNIFIED_VRAM_GB) {
          pushOutput(
            `사용법: linos-vram-pool [${phys}~${MAX_UNIFIED_VRAM_GB} | status]`,
            'error',
          );
          break;
        }
        const plan = calculateUnifiedMemoryPlan(phys, parsedGb);
        onUpdateState?.({ unifiedVramGb: plan.targetTotalGb });
        pushOutput(
          [
            `[1/4] 통합 풀 계산: 물리 ${plan.physicalRamGb}G + ZRAM ${plan.zramGb}G + UFS 스왑 ${plan.swapfileGb}G = ${plan.targetTotalGb}G`,
            `[2/4] UFS 스왑/mmap 구성: /var/lib/linos/ai-vram-swap.img (${plan.swapfileGb}G · 필요 여유공간 ${plan.diskRequiredGb}G)`,
            `[3/4] 환경 변수: GGML_VK_FORCE_MAX_ALLOCATION_SIZE=${plan.targetTotalGb}G, LLAMA_ARG_MMAP=1`,
            `[4/4] 완료! 추천 모델: ${plan.modelRecommendation}`,
            `      ※ 실제 Android 무루팅(PRoot)에서는 mmap 스트리밍 모드로 동작하며 루팅/Chroot에서 swapon 적용됩니다.`,
          ].join('\n'),
        );
        break;
      }

      case 'llama-cli':
      case 'ollama': {
        const plan = calculateUnifiedMemoryPlan(
          systemState.physicalRamGb ?? 12,
          systemState.unifiedVramGb ?? 16,
        );
        pushOutput(
          [
            `[${cmd} · Native ARM64 + Vulkan]`,
            `바인딩된 통합 VRAM 풀: ${plan.targetTotalGb} GB (유효 ${plan.effectiveVramGb} GB)`,
            `권장 GGUF 모델: ${plan.modelRecommendation}`,
            `예시: llama-cli -m ~/models/model-q4_k_m.gguf --mmap -c 4096 -ngl 99`,
          ].join('\n'),
        );
        break;
      }

      case 'linos-hf-pull':
      case 'huggingface-cli':
      case 'hf': {
        const repo = args[0] || 'mlabonne/Qwen3-8B-abliterated-GGUF';
        const file = args[1] || 'Qwen3-8B-abliterated-Q4_K_M.gguf';
        const dest = `~/models/${file.split('/').pop()}`;
        pushOutput(
          [
            `[Hugging Face Auto-Downloader]`,
            `저장소: ${repo}`,
            `파일: ${file}`,
            `저장 경로: ${dest}`,
            `실제 휴대폰 Termux/리눅스 다운로드 명령:`,
            `  curl -L -C - -o ${dest} "https://huggingface.co/${repo}/resolve/main/${file}"`,
            `(로컬 AI 앱의 '모델 받기' 탭에서 실시간 HF 검색 및 직접 다운로드 링크도 사용할 수 있습니다.)`,
          ].join('\n'),
        );
        break;
      }

      case 'linos-cli-install': {
        const tool = args[0] || 'antigravity';
        const cmdMap: Record<string, string> = {
          antigravity: 'Antigravity CLI (agy) — Node.js/ARM64 환경 확인 후 공식 배포 패키지 설치',
          'gemini-cli': 'npm install -g @google/gemini-cli',
          'claude-code': 'npm install -g @anthropic-ai/claude-code',
          codex: 'npm install -g @openai/codex',
          opencode: 'npm install -g opencode-ai',
          aider: 'pipx install aider-chat',
          'hf-cli': 'pip install -U "huggingface_hub[cli]"',
          ollama: 'curl -fsSL https://ollama.com/install.sh | sh',
        };
        const guide = cmdMap[tool] || `사용 가능: ${Object.keys(cmdMap).join(', ')}`;
        pushOutput(
          [
            `[LinOS CLI Installer] 대상: ${tool}`,
            `실제 휴대폰 설치 명령: ${guide}`,
            `완료 후 터미널 및 홈 화면(4×6 자동 페이지)에서 실행할 수 있습니다.`,
          ].join('\n'),
        );
        break;
      }

      case 'linos-ai-serve': {
        const modelArg = args[0] || '~/models/Qwen3-8B-abliterated-Q4_K_M.gguf';
        pushOutput(
          [
            `[llama-server] 로컬 OpenAI 호환 엔드포인트 준비`,
            `실제 휴대폰 실행 명령:`,
            `  llama-server -m ${modelArg} --host 127.0.0.1 --port 8080 -c 4096 --mmap -ngl 99`,
            `서버가 열리면 '로컬 AI' 앱의 AI 채팅 탭(http://127.0.0.1:8080/v1/chat/completions)과 연결됩니다.`,
          ].join('\n'),
        );
        break;
      }

      case 'agy':
      case 'antigravity': {
        pushOutput(
          [
            `[Antigravity CLI] 에이전트 작업 환경 대기 중 (aarch64)`,
            `실제 휴대폰에서는 공식 설치 후 'agy' 명령으로 현재 디렉토리(${cwd})에서 에이전트를 실행하세요.`,
          ].join('\n'),
        );
        break;
      }

      default: {
        const installedPkg = packages.find((p) => p.installed && (p.id === cmd || p.name === cmd));
        if (installedPkg) {
          pushOutput(`[${installedPkg.name} v${installedPkg.version}] 실행됨 — 예시: ${installedPkg.commandExample}`);
        } else {
          pushOutput(`bash: ${cmd}: 명령어를 찾을 수 없습니다 ('help' 입력)`, 'error');
        }
      }
    }

    setEntries((prev) => [...prev, ...nextEntries]);
  };

  useEffect(() => {
    if (pendingCommand) {
      executeCommand(pendingCommand);
      onConsumePendingCommand();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingCommand]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input;
    setInput('');
    executeCommand(cmd);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const nextIdx = historyIdx + 1;
      if (nextIdx < history.length) {
        setHistoryIdx(nextIdx);
        setInput(history[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIdx = historyIdx - 1;
      if (nextIdx >= 0) {
        setHistoryIdx(nextIdx);
        setInput(history[nextIdx]);
      } else {
        setHistoryIdx(-1);
        setInput('');
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const tokens = input.split(' ');
      const last = tokens[tokens.length - 1] || '';
      const dirNode = getNodeAtPath(fsRoot, cwd);
      if (dirNode?.children && last) {
        const match = Object.keys(dirNode.children).find((k) => k.startsWith(last));
        if (match) {
          tokens[tokens.length - 1] = match;
          setInput(tokens.join(' '));
        }
      }
    }
  };

  const insertToken = (token: string) => {
    setInput((prev) => prev + token);
    inputRef.current?.focus();
  };

  return (
    <div
      className="flex h-full flex-col bg-zinc-950 text-zinc-100"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-zinc-100 truncate">터미널</span>
          <span className="text-xs text-zinc-500 font-mono truncate">{shortCwd}</span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setEntries([]);
          }}
          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition-colors"
          aria-label="터미널 로그 지우기"
          title="화면 지우기"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Terminal Output */}
      <div ref={scrollRef} className="os-scroll flex-1 overflow-y-auto px-3.5 py-3 font-mono text-[12.5px] leading-relaxed">
        {entries.map((entry) => (
          <div key={entry.id} className="mb-1.5 whitespace-pre-wrap break-words">
            {entry.type === 'input' ? (
              <div>
                <span className="text-emerald-400">{entry.prompt}</span>{' '}
                <span className="text-zinc-100">{entry.text}</span>
              </div>
            ) : entry.type === 'error' ? (
              <div className="text-rose-400">{entry.text}</div>
            ) : entry.type === 'info' ? (
              <div className="text-sky-400/90">{entry.text}</div>
            ) : (
              <div className="text-zinc-300">{entry.text}</div>
            )}
          </div>
        ))}

        {/* Active Prompt Input */}
        <form onSubmit={handleSubmit} className="mt-1 flex items-center gap-1.5">
          <span className="shrink-0 text-emerald-400">{promptStr}</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="명령어 입력..."
            className="w-full bg-transparent text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-md bg-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-700"
            aria-label="명령 실행"
          >
            <CornerDownLeft className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>

      {/* Termux-style Extra Key Bar */}
      <div
        className="flex items-center gap-1 overflow-x-auto border-t border-zinc-800/80 bg-zinc-900/95 px-2 py-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        {[
          { label: 'neofetch', action: () => executeCommand('neofetch') },
          { label: 'ls -la', action: () => executeCommand('ls -la') },
          { label: '/', action: () => insertToken('/') },
          { label: '~', action: () => insertToken('~/') },
          { label: '-', action: () => insertToken('-') },
          { label: '|', action: () => insertToken(' | ') },
          { label: '↑', action: () => {
            const nextIdx = historyIdx + 1;
            if (nextIdx < history.length) {
              setHistoryIdx(nextIdx);
              setInput(history[nextIdx]);
            }
          } },
          { label: 'clear', action: () => setEntries([]) },
        ].map((keyItem) => (
          <button
            key={keyItem.label}
            type="button"
            onClick={keyItem.action}
            className="min-h-[34px] shrink-0 rounded-md bg-zinc-800 px-2.5 font-mono text-[11px] font-medium text-zinc-200 active:scale-95 transition-transform whitespace-nowrap"
          >
            {keyItem.label}
          </button>
        ))}
      </div>
    </div>
  );
};
