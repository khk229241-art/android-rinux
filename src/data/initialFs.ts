import { VfsNode } from '../types/os';

export function createInitialFs(username = 'mobile'): VfsNode {
  const now = '12-18 07:20';
  return {
    type: 'dir',
    name: '/',
    permissions: 'drwxr-xr-x',
    owner: 'root',
    updatedAt: now,
    size: 4096,
    children: {
      home: {
        type: 'dir',
        name: 'home',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        updatedAt: now,
        size: 4096,
        children: {
          [username]: {
            type: 'dir',
            name: username,
            permissions: 'drwxr-xr-x',
            owner: username,
            updatedAt: now,
            size: 4096,
            children: {
              Documents: {
                type: 'dir',
                name: 'Documents',
                permissions: 'drwxr-xr-x',
                owner: username,
                updatedAt: now,
                size: 4096,
                children: {
                  'android-guide.md': {
                    type: 'file',
                    name: 'android-guide.md',
                    permissions: '-rw-r--r--',
                    owner: username,
                    updatedAt: now,
                    size: 482,
                    content: `# 안드로이드 휴대폰용 리눅스(LinOS) 설치 안내

1. F-Droid에서 Termux 및 Termux:X11 앱을 설치합니다.
2. 안드로이드 설정 > 배터리 > Termux '제한 없음'으로 변경합니다.
3. 안드로이드 12 이상에서는 무선 디버깅으로 Phantom Process Killer를 해제합니다.
4. '안드로이드 설치' 앱에서 생성한 스크립트를 Termux에 붙여넣고 실행합니다.

터치 제스처 & iOS 스타일 독이 포함된 Wayland/X11 세션을 즉시 실행할 수 있습니다.`,
                  },
                  'shortcuts.txt': {
                    type: 'file',
                    name: 'shortcuts.txt',
                    permissions: '-rw-r--r--',
                    owner: username,
                    updatedAt: now,
                    size: 218,
                    content: `LinOS Mobile 터미널 단축 명령
- neofetch : 시스템 아키텍처 및 커널 정보 확인
- ls -la   : 숨김 파일 및 권한 확인
- free -h  : 모바일 RAM/Swap 사용량 확인
- df -h    : /sdcard 및 루트 파티션 용량 확인`,
                  },
                },
              },
              Scripts: {
                type: 'dir',
                name: 'Scripts',
                permissions: 'drwxr-xr-x',
                owner: username,
                updatedAt: now,
                size: 4096,
                children: {
                  'hello.sh': {
                    type: 'file',
                    name: 'hello.sh',
                    permissions: '-rwxr-xr-x',
                    owner: username,
                    updatedAt: now,
                    size: 164,
                    content: `#!/bin/bash
echo "LinOS Mobile (ARM64) 환경이 정상 동작 중입니다."
uname -a
echo "현재 사용자: $(whoami)"`,
                  },
                  'start-ui.sh': {
                    type: 'file',
                    name: 'start-ui.sh',
                    permissions: '-rwxr-xr-x',
                    owner: username,
                    updatedAt: now,
                    size: 256,
                    content: `#!/bin/bash
export DISPLAY=:0
export XDG_RUNTIME_DIR=\${TMPDIR}
pulseaudio --start --exit-idle-time=-1
termux-x11 :0 -xstartup "dbus-launch --exit-with-session xfce4-session" &`,
                  },
                },
              },
              Projects: {
                type: 'dir',
                name: 'Projects',
                permissions: 'drwxr-xr-x',
                owner: username,
                updatedAt: now,
                size: 4096,
                children: {
                  'sysinfo.py': {
                    type: 'file',
                    name: 'sysinfo.py',
                    permissions: '-rw-r--r--',
                    owner: username,
                    updatedAt: now,
                    size: 192,
                    content: `import platform, os

print("Arch:", platform.machine())
print("Kernel:", platform.release())
print("PID:", os.getpid())`,
                  },
                },
              },
              '.bashrc': {
                type: 'file',
                name: '.bashrc',
                permissions: '-rw-r--r--',
                owner: username,
                updatedAt: now,
                size: 210,
                content: `export PS1="\\u@\\h:\\w\\$ "
export LANG=ko_KR.UTF-8
alias ll='ls -la'
alias cls='clear'`,
              },
            },
          },
        },
      },
      etc: {
        type: 'dir',
        name: 'etc',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        updatedAt: now,
        size: 4096,
        children: {
          'os-release': {
            type: 'file',
            name: 'os-release',
            permissions: '-rw-r--r--',
            owner: 'root',
            updatedAt: now,
            size: 185,
            content: `NAME="LinOS Mobile"
VERSION="24.04 LTS (Cupertino Shell)"
ID=ubuntu
ARCHITECTURE=aarch64
HOME_URL="https://linos.mobile"`,
          },
          hostname: {
            type: 'file',
            name: 'hostname',
            permissions: '-rw-r--r--',
            owner: 'root',
            updatedAt: now,
            size: 14,
            content: 'android-linos',
          },
        },
      },
      sdcard: {
        type: 'dir',
        name: 'sdcard',
        permissions: 'drwxrwx---',
        owner: 'media_rw',
        updatedAt: now,
        size: 4096,
        children: {
          Download: {
            type: 'dir',
            name: 'Download',
            permissions: 'drwxrwx---',
            owner: 'media_rw',
            updatedAt: now,
            size: 4096,
            children: {
              'termux-x11-setup.txt': {
                type: 'file',
                name: 'termux-x11-setup.txt',
                permissions: '-rw-rw----',
                owner: 'media_rw',
                updatedAt: now,
                size: 140,
                content: 'Android /sdcard 공유 폴더가 리눅스 /sdcard 경로에 마운트되었습니다.',
              },
              'firefox-android.apk': {
                type: 'file',
                name: 'firefox-android.apk',
                permissions: '-rw-rw----',
                owner: 'media_rw',
                updatedAt: now,
                size: 98775040,
                content: 'Mozilla Firefox Android APK (org.mozilla.firefox · ART speed-profile 최적화 기본 포함)',
              },
              'sample-app.apk': {
                type: 'file',
                name: 'sample-app.apk',
                permissions: '-rw-rw----',
                owner: 'media_rw',
                updatedAt: now,
                size: 4194304,
                content: 'Android APK 패키지 (터치하면 APK 실행기 브리지로 열립니다)',
              },
            },
          },
          DCIM: {
            type: 'dir',
            name: 'DCIM',
            permissions: 'drwxrwx---',
            owner: 'media_rw',
            updatedAt: now,
            size: 4096,
            children: {},
          },
        },
      },
      var: {
        type: 'dir',
        name: 'var',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        updatedAt: now,
        size: 4096,
        children: {
          log: {
            type: 'dir',
            name: 'log',
            permissions: 'drwxr-xr-x',
            owner: 'root',
            updatedAt: now,
            size: 4096,
            children: {
              'syslog': {
                type: 'file',
                name: 'syslog',
                permissions: '-rw-r-----',
                owner: 'syslog',
                updatedAt: now,
                size: 324,
                content: `[07:18:02] systemd[1]: Reached target Graphical Interface.
[07:18:04] wayland-compositor[412]: Initialized 120Hz touch input on /dev/input/event2
[07:18:05] pulseaudio[510]: Audio sink bound to Android AAudio bridge
[07:18:08] sshd[604]: Server listening on 0.0.0.0 port 8022.`,
              },
            },
          },
        },
      },
    },
  };
}

export function normalizePath(inputPath: string, currentPath: string, username: string): string {
  let raw = inputPath.trim();
  if (!raw || raw === '~') return `/home/${username}`;
  if (raw.startsWith('~/')) {
    raw = `/home/${username}/${raw.slice(2)}`;
  } else if (!raw.startsWith('/')) {
    raw = `${currentPath === '/' ? '' : currentPath}/${raw}`;
  }

  const parts = raw.split('/').filter(Boolean);
  const stack: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return '/' + stack.join('/');
}

export function getNodeAtPath(root: VfsNode, absPath: string): VfsNode | null {
  if (absPath === '/') return root;
  const parts = absPath.split('/').filter(Boolean);
  let curr: VfsNode = root;
  for (const part of parts) {
    if (curr.type !== 'dir' || !curr.children || !curr.children[part]) {
      return null;
    }
    curr = curr.children[part];
  }
  return curr;
}

export function cloneFs(node: VfsNode): VfsNode {
  return JSON.parse(JSON.stringify(node)) as VfsNode;
}

export function getParentAndName(absPath: string): { parentPath: string; name: string } | null {
  if (absPath === '/') return null;
  const parts = absPath.split('/').filter(Boolean);
  const name = parts.pop()!;
  const parentPath = '/' + parts.join('/');
  return { parentPath, name };
}

export function formatTimeStamp(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${min}`;
}
