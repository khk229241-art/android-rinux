import { DesktopEnvId, DistroId, InstallMethodId } from '../types/os';

export interface InstallerConfig {
  method: InstallMethodId;
  distro: DistroId;
  desktopEnv: DesktopEnvId;
  username: string;
  enableSsh: boolean;
  mountSdcard: boolean;
  gpuAccel: boolean;
  physicalRamGb?: number;
  unifiedVramGb?: number;
}

export const DISTRO_LABELS: Record<DistroId, { name: string; prootAlias: string; pkgMgr: string; release: string }> = {
  ubuntu: { name: 'Ubuntu 24.04 LTS', prootAlias: 'ubuntu', pkgMgr: 'apt', release: '24.04 LTS (Noble)' },
  debian: { name: 'Debian 12 Bookworm', prootAlias: 'debian', pkgMgr: 'apt', release: '12.7 (Bookworm)' },
  arch: { name: 'Arch Linux ARM', prootAlias: 'archlinux', pkgMgr: 'pacman', release: 'Rolling (aarch64)' },
  alpine: { name: 'Alpine Linux 3.20', prootAlias: 'alpine', pkgMgr: 'apk', release: '3.20 (musl)' },
};

export const DESKTOP_LABELS: Record<DesktopEnvId, { name: string; summary: string }> = {
  'cupertino-xfce': {
    name: 'Cupertino XFCE4 + Plank Dock',
    summary: '아이폰/macOS 감성의 하단 유리 독과 상단 상태바가 적용된 가벼운 데스크톱',
  },
  'phosh-ios': {
    name: 'Phosh Touch Shell',
    summary: '스마트폰 세로 화면·스와이프 홈 바에 최적화된 순정 모바일 리눅스 셸',
  },
  'hyprland-mobile': {
    name: 'Hyprland Wayland Touch',
    summary: '부드러운 스프링 애니메이션과 블러 효과를 지원하는 Wayland 컴포지터',
  },
};

export function generateInstallScript(cfg: InstallerConfig): string {
  const user = cfg.username.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'mobile';
  const d = DISTRO_LABELS[cfg.distro];

  if (cfg.method === 'proot') {
    const pkgInstallCmd =
      cfg.distro === 'arch'
        ? 'pacman -Syu --noconfirm && pacman -S --noconfirm sudo git curl firefox xfce4 xfce4-goodies plank pulseaudio'
        : cfg.distro === 'alpine'
          ? 'apk update && apk add sudo bash curl git firefox xfce4 plank pulseaudio'
          : cfg.distro === 'debian'
            ? 'apt update && apt upgrade -y && apt install -y sudo git curl firefox-esr dbus-x11 xfce4 xfce4-goodies plank pulseaudio'
            : 'apt update && apt upgrade -y && apt install -y sudo git curl firefox dbus-x11 xfce4 xfce4-goodies plank pulseaudio';

    const sshSetup = cfg.enableSsh
      ? `\n# OpenSSH 서버 설치 (포트 8022)\npkg install -y openssh\nsshd -p 8022\necho "SSH 데몬이 포트 8022에서 대기 중입니다."\n`
      : '';

    const storageLine = cfg.mountSdcard
      ? `\n# 안드로이드 내부 저장소(/sdcard) 접근 권한 연결\ntermux-setup-storage\n`
      : '';

    const gpuEnv = cfg.gpuAccel
      ? `export GALLIUM_DRIVER=virpipe\nexport MESA_GL_VERSION_OVERRIDE=4.0\n`
      : '';

    const uiStart =
      cfg.desktopEnv === 'phosh-ios'
        ? 'dbus-launch --exit-with-session phosh'
        : cfg.desktopEnv === 'hyprland-mobile'
          ? 'dbus-launch --exit-with-session Hyprland'
          : 'dbus-launch --exit-with-session startxfce4';

    return `#!/data/data/com.termux/files/usr/bin/bash
# ============================================================
# LinOS Mobile (iOS 스타일 모바일 리눅스) Termux 자동 설치 스크립트
# 대상 환경: Android (루팅 불필요) / 배포판: ${d.name}
# 데스크톱: ${DESKTOP_LABELS[cfg.desktopEnv].name}
# ============================================================
set -e

echo "[1/5] Termux 패키지 저장소 및 X11/PRoot 도구 설치..."
pkg update -y && pkg upgrade -y
pkg install -y x11-repo root-repo
pkg install -y proot-distro termux-x11-nightly pulseaudio wget git virglrenderer-android
${storageLine}${sshSetup}
echo "[2/5] ${d.name} (ARM64) 루트 파일시스템 다운로드..."
proot-distro install ${d.prootAlias} || true

echo "[3/5] 리눅스 내부 사용자(${user}) 및 아이폰 스타일 UI 패키지 구성..."
proot-distro login ${d.prootAlias} -- bash -c "
  ${pkgInstallCmd}
  id -u ${user} >/dev/null 2>&1 || useradd -m -s /bin/bash ${user}
  echo '${user} ALL=(ALL) NOPASSWD:ALL' >> /etc/sudoers
"

echo "[4/5] Termux 가상 단축키(extra-keys) 및 Cupertino 하단 독 런처 생성..."
mkdir -p $HOME/.termux
cat << 'EOF' > $HOME/.termux/termux.properties
extra-keys = [['ESC','/','-','HOME','UP','END','PGUP'],['TAB','CTRL','ALT','LEFT','DOWN','RIGHT','PGDN']]
use-black-ui = true
EOF
termux-reload-settings || true

cat << 'EOF' > $PREFIX/bin/start-linos
#!/data/data/com.termux/files/usr/bin/bash
killall -9 termux-x11 Xwayland pulseaudio virgl_test_server_android 2>/dev/null || true
${cfg.gpuAccel ? 'virgl_test_server_android &\n' : ''}pulseaudio --start --load="module-native-protocol-tcp auth-ip-acl=127.0.0.1 auth-anonymous=1" --exit-idle-time=-1
export XDG_RUNTIME_DIR=\${TMPDIR}
termux-x11 :0 >/dev/null 2>&1 &
sleep 2
am start --user 0 -n com.termux.x11/com.termux.x11.MainActivity >/dev/null 2>&1 || true

proot-distro login ${d.prootAlias} --user ${user} --shared-tmp -- bash -c "
  export DISPLAY=:0
  export PULSE_SERVER=127.0.0.1
  ${gpuEnv}  (sleep 3 && plank &) >/dev/null 2>&1
  ${uiStart}
"
EOF
chmod +x $PREFIX/bin/start-linos

echo "[5/5] 설치 완료! Termux:X11 앱을 연 상태에서 아래 명령으로 실행하세요:"
echo "  start-linos"
`;
  }

  if (cfg.method === 'chroot') {
    return `#!/system/bin/sh
# ============================================================
# LinOS Mobile Chroot 네이티브 설치 스크립트 (루팅/Magisk 필요)
# 배포판: ${d.name} | 데스크톱: ${DESKTOP_LABELS[cfg.desktopEnv].name}
# ============================================================
LINUX_DIR="/data/local/linos-${d.prootAlias}"

echo "[1/4] 루트 디렉토리 및 마운트 포인트 준비..."
su -c "mkdir -p $LINUX_DIR/{dev,proc,sys,sdcard}"
su -c "mount -o bind /dev $LINUX_DIR/dev"
su -c "mount -o bind /dev/pts $LINUX_DIR/dev/pts"
su -c "mount -t proc proc $LINUX_DIR/proc"
su -c "mount -t sysfs sysfs $LINUX_DIR/sys"
${cfg.mountSdcard ? `su -c "mount -o bind /sdcard $LINUX_DIR/sdcard"\n` : ''}
echo "[2/4] ARM64 rootfs 아카이브 압축 해제 및 DNS 설정..."
su -c "echo 'nameserver 1.1.1.1' > $LINUX_DIR/etc/resolv.conf"

echo "[3/4] 사용자(${user}) 및 Wayland/X11 세션 구성..."
su -c "chroot $LINUX_DIR /bin/bash -c 'useradd -m -s /bin/bash ${user} || true'"
${cfg.enableSsh ? `su -c "chroot $LINUX_DIR /usr/sbin/sshd -p 8022"\n` : ''}
echo "[4/4] Termux:X11 또는 VNC로 화면 연결 준비 완료."
`;
  }

  return `# ============================================================
# PostmarketOS / Droidian 네이티브 모바일 리눅스 플래싱 가이드
# 대상: 부트로더 언락 지원 안드로이드 기기 (Snapdragon / Exynos)
# ============================================================

# 1. PC에서 pmbootstrap 설치
pip3 install --user pmbootstrap
pmbootstrap init

# 2. 기기 코드네임 및 UI 선택
# - User interface: ${cfg.desktopEnv === 'phosh-ios' ? 'phosh (iOS 스타일 제스처 셸)' : 'sxmo / plasma-mobile'}
# - Username: ${user}
# - Extra packages: ${cfg.enableSsh ? 'openssh,' : ''}neovim,htop,firefox

# 3. 이미지 빌드 및 Fastboot 플래싱
pmbootstrap install
pmbootstrap flasher flash_kernel
pmbootstrap flasher flash_rootfs

# 4. 부팅 후 안드로이드 없이 순정 Linux 커널 + Wayland로 부팅됩니다.
`;
}
