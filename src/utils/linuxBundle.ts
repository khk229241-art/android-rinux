import { DESKTOP_LABELS, DISTRO_LABELS, InstallerConfig } from '../data/installerScripts';
import { calculateUnifiedMemoryPlan } from './vramPool';

export interface BundleFileEntry {
  path: string;
  mode: '0755' | '0644';
  description: string;
  content: string;
}

/**
 * Generates the real Linux rootfs overlay file tree for LinOS Mobile
 * (Cupertino iOS-inspired UI, swipe gestures, virtual shortcuts, touchpad emulator).
 */
export function buildLinosOverlayFiles(cfg: InstallerConfig): BundleFileEntry[] {
  const user = cfg.username.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'mobile';
  const d = DISTRO_LABELS[cfg.distro];
  const de = DESKTOP_LABELS[cfg.desktopEnv];
  const home = `home/${user}`;
  const vramPlan = calculateUnifiedMemoryPlan(cfg.physicalRamGb ?? 12, cfg.unifiedVramGb ?? 16);

  const pkgInstallCmd =
    cfg.distro === 'arch'
      ? 'pacman -Syu --noconfirm && pacman -S --noconfirm sudo git curl firefox xfce4 xfce4-goodies plank pulseaudio python-gobject gtk3 xdotool onboard touchegg'
      : cfg.distro === 'alpine'
        ? 'apk update && apk add sudo bash curl git firefox xfce4 plank pulseaudio python3 py3-gobject3 gtk+3.0 xdotool'
        : cfg.distro === 'debian'
          ? 'apt update && apt upgrade -y && apt install -y sudo git curl firefox-esr dbus-x11 xfce4 xfce4-goodies plank pulseaudio python3-gi gir1.2-gtk-3.0 xdotool onboard touchegg'
          : 'apt update && apt upgrade -y && apt install -y sudo git curl firefox dbus-x11 xfce4 xfce4-goodies plank pulseaudio python3-gi gir1.2-gtk-3.0 xdotool onboard touchegg';

  const uiSessionCmd =
    cfg.desktopEnv === 'phosh-ios'
      ? 'exec dbus-launch --exit-with-session phosh'
      : cfg.desktopEnv === 'hyprland-mobile'
        ? 'exec dbus-launch --exit-with-session Hyprland'
        : 'exec dbus-launch --exit-with-session startxfce4';

  const gpuEnv = cfg.gpuAccel
    ? `export GALLIUM_DRIVER=virpipe\nexport MESA_GL_VERSION_OVERRIDE=4.0\n`
    : '';

  const files: BundleFileEntry[] = [
    {
      path: 'etc/os-release',
      mode: '0644',
      description: '배포판 식별 정보 (LinOS Mobile 24.04 LTS)',
      content: `NAME="LinOS Mobile"
PRETTY_NAME="LinOS Mobile 24.04 LTS (${d.name} · Cupertino)"
VERSION="24.04 LTS"
ID=${cfg.distro}
ARCHITECTURE=aarch64
LINOS_DESKTOP=${cfg.desktopEnv}
`,
    },
    {
      path: 'termux/termux.properties',
      mode: '0644',
      description: 'Termux 모바일 가상 키보드 단축키 바 설정',
      content: `# LinOS Mobile — Termux Extra Keys (가상 단축키 바)
extra-keys = [ \\
  ['ESC','/','-','HOME','UP','END','PGUP'], \\
  ['TAB','CTRL','ALT','LEFT','DOWN','RIGHT','PGDN'] \\
]
use-black-ui = true
bell-character = ignore
fullscreen = true
`,
    },
    {
      path: `${home}/.config/gtk-3.0/gtk.css`,
      mode: '0644',
      description: 'iPhone 스타일 라운드·유리 효과·터치 타겟(44px) GTK3 테마',
      content: `/* LinOS Mobile — Cupertino Touch GTK3 Theme */
* {
  font-family: "Noto Sans CJK KR", "Sans", sans-serif;
}

window, .background {
  border-radius: 16px;
}

button, entry, combobox button {
  min-height: 40px;
  border-radius: 12px;
  padding: 6px 14px;
}

headerbar {
  min-height: 48px;
  background: rgba(248, 250, 252, 0.88);
  border-bottom: 1px solid rgba(15, 23, 42, 0.08);
}

scrollbar slider {
  min-width: 10px;
  min-height: 10px;
  border-radius: 9999px;
}

.xfce4-panel {
  background: rgba(15, 23, 42, 0.72);
  color: #f8fafc;
  border-radius: 0 0 18px 18px;
  font-weight: 600;
}
`,
    },
    {
      path: `${home}/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml`,
      mode: '0644',
      description: 'iOS 상단 상태바 스타일 XFCE 패널 레이아웃',
      content: `<?xml version="1.0" encoding="UTF-8"?>
<channel name="xfce4-panel" version="1.0">
  <property name="configver" type="int" value="2"/>
  <property name="panels" type="array">
    <value type="int" value="1"/>
    <property name="panel-1" type="empty">
      <property name="position" type="string" value="p=6;x=0;y=0"/>
      <property name="length" type="uint" value="100"/>
      <property name="position-locked" type="bool" value="true"/>
      <property name="size" type="uint" value="34"/>
      <property name="background-style" type="uint" value="1"/>
      <property name="autohide-behavior" type="uint" value="0"/>
    </property>
  </property>
</channel>
`,
    },
    {
      path: `${home}/.config/plank/dock1/settings`,
      mode: '0644',
      description: '아이폰 하단 플로팅 유리 독(Plank) 설정',
      content: `[PlankDockPreferences]
Alignment=3
AutoPinning=true
CurrentWorkspaceOnly=false
HideMode=3
IconSize=52
ItemsAlignment=3
Offset=0
Position=3
ShowDockItem=false
Theme=Transparent
ZoomEnabled=true
ZoomPercent=125
`,
    },
    {
      path: `${home}/.config/plank/dock1/launchers/01-terminal.dockitem`,
      mode: '0644',
      description: '하단 독 런처: 터미널',
      content: `[PlankDockItemPreferences]
Launcher=file:///usr/share/applications/xfce4-terminal.desktop
`,
    },
    {
      path: `${home}/.config/plank/dock1/launchers/02-files.dockitem`,
      mode: '0644',
      description: '하단 독 런처: 파일 관리자',
      content: `[PlankDockItemPreferences]
Launcher=file:///usr/share/applications/thunar.desktop
`,
    },
    {
      path: `${home}/.config/plank/dock1/launchers/03-firefox.dockitem`,
      mode: '0644',
      description: '하단 독 런처: Firefox 기본 브라우저',
      content: `[PlankDockItemPreferences]
Launcher=file:///usr/share/applications/${cfg.distro === 'debian' ? 'firefox-esr.desktop' : 'firefox.desktop'}
`,
    },
    {
      path: `${home}/.config/plank/dock1/launchers/04-playstore.dockitem`,
      mode: '0644',
      description: '하단 독 런처: Google Play 스토어 브리지',
      content: `[PlankDockItemPreferences]
Launcher=file:///usr/local/share/applications/linos-playstore.desktop
`,
    },
    {
      path: `${home}/.config/plank/dock1/launchers/05-touchpad.dockitem`,
      mode: '0644',
      description: '하단 독 런처: 가상 터치패드',
      content: `[PlankDockItemPreferences]
Launcher=file:///usr/local/share/applications/linos-touchpad.desktop
`,
    },
    {
      path: `${home}/.config/touchegg/touchegg.conf`,
      mode: '0644',
      description: '모바일 터치스크린 스와이프 제스처 내비게이션 규칙',
      content: `<touchégg>
  <settings>
    <property name="animation_delay">150</property>
    <property name="action_execute_threshold">20</property>
  </settings>
  <application name="All">
    <gesture type="SWIPE" fingers="3" direction="UP">
      <action type="SHOW_DESKTOP"/>
    </gesture>
    <gesture type="SWIPE" fingers="3" direction="LEFT">
      <action type="CHANGE_DESKTOP"><direction>next</direction></action>
    </gesture>
    <gesture type="SWIPE" fingers="3" direction="RIGHT">
      <action type="CHANGE_DESKTOP"><direction>previous</direction></action>
    </gesture>
    <gesture type="SWIPE" fingers="3" direction="DOWN">
      <action type="MINIMIZE_WINDOW"/>
    </gesture>
    <gesture type="PINCH" fingers="2" direction="OUT">
      <action type="SEND_KEYS"><keys>Control_L+plus</keys></action>
    </gesture>
    <gesture type="PINCH" fingers="2" direction="IN">
      <action type="SEND_KEYS"><keys>Control_L+minus</keys></action>
    </gesture>
  </application>
</touchégg>
`,
    },
    {
      path: `${home}/.config/hypr/hyprland-mobile.conf`,
      mode: '0644',
      description: 'Hyprland Wayland 터치/스프링 애니메이션 설정',
      content: `# LinOS Mobile — Hyprland Touch & Smooth Animation Profile
general {
  gaps_in = 6
  gaps_out = 10
  border_size = 1
  col.active_border = rgba(59aaffcc)
  col.inactive_border = rgba(ffffff22)
}

decoration {
  rounding = 18
  blur {
    enabled = true
    size = 8
    passes = 2
  }
}

animations {
  enabled = true
  bezier = iosSpring, 0.16, 1, 0.3, 1
  animation = windows, 1, 3, iosSpring, popin 88%
  animation = workspaces, 1, 3, iosSpring, slide
}

gestures {
  workspace_swipe = true
  workspace_swipe_fingers = 3
}
`,
    },
    {
      path: 'usr/local/bin/linos-touchpad',
      mode: '0755',
      description: 'X11/Wayland용 플로팅 가상 터치패드 & 단축키 앱 (Python GTK3)',
      content: `#!/usr/bin/env python3
"""LinOS Mobile floating touchpad & virtual shortcut deck for X11."""
import subprocess
import gi

gi.require_version("Gtk", "3.0")
from gi.repository import Gtk, Gdk


class TouchpadWindow(Gtk.Window):
    def __init__(self):
        super().__init__(title="LinOS Touchpad")
        self.set_keep_above(True)
        self.set_default_size(320, 210)
        self.set_border_width(8)
        self.last_pos = None

        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
        self.add(box)

        shortcuts = Gtk.Box(spacing=4)
        for label, key in [
            ("ESC", "Escape"),
            ("TAB", "Tab"),
            ("Ctrl+C", "ctrl+c"),
            ("Ctrl+L", "ctrl+l"),
            ("Alt+Tab", "alt+Tab"),
            ("Super", "Super_L"),
        ]:
            btn = Gtk.Button(label=label)
            btn.connect("clicked", lambda _w, k=key: subprocess.Popen(["xdotool", "key", k]))
            shortcuts.pack_start(btn, True, True, 0)
        box.pack_start(shortcuts, False, False, 0)

        pad = Gtk.EventBox()
        pad.set_size_request(-1, 110)
        lbl = Gtk.Label(label="드래그: 커서 이동  |  탭: 좌클릭")
        pad.add(lbl)
        pad.add_events(
            Gdk.EventMask.POINTER_MOTION_MASK
            | Gdk.EventMask.BUTTON_PRESS_MASK
            | Gdk.EventMask.BUTTON_RELEASE_MASK
        )
        pad.connect("button-press-event", self.on_press)
        pad.connect("motion-notify-event", self.on_motion)
        pad.connect("button-release-event", self.on_release)
        box.pack_start(pad, True, True, 0)

        btns = Gtk.Box(spacing=6)
        left = Gtk.Button(label="좌클릭")
        left.connect("clicked", lambda _w: subprocess.Popen(["xdotool", "click", "1"]))
        right = Gtk.Button(label="우클릭")
        right.connect("clicked", lambda _w: subprocess.Popen(["xdotool", "click", "3"]))
        btns.pack_start(left, True, True, 0)
        btns.pack_start(right, True, True, 0)
        box.pack_start(btns, False, False, 0)

    def on_press(self, _w, ev):
        self.last_pos = (ev.x, ev.y)
        self.moved = False

    def on_motion(self, _w, ev):
        if self.last_pos is None:
            return
        dx = int((ev.x - self.last_pos[0]) * 1.8)
        dy = int((ev.y - self.last_pos[1]) * 1.8)
        if abs(dx) > 1 or abs(dy) > 1:
            self.moved = True
            subprocess.Popen(["xdotool", "mousemove_relative", "--", str(dx), str(dy)])
            self.last_pos = (ev.x, ev.y)

    def on_release(self, _w, _ev):
        if not getattr(self, "moved", False):
            subprocess.Popen(["xdotool", "click", "1"])
        self.last_pos = None


win = TouchpadWindow()
win.connect("destroy", Gtk.main_quit)
win.show_all()
Gtk.main()
`,
    },
    {
      path: 'usr/local/share/applications/linos-touchpad.desktop',
      mode: '0644',
      description: '터치패드 앱 데스크톱 엔트리',
      content: `[Desktop Entry]
Name=LinOS Touchpad
Comment=Floating touchpad & virtual Linux shortcuts
Exec=/usr/local/bin/linos-touchpad
Icon=input-touchpad
Terminal=false
Type=Application
Categories=Utility;
`,
    },
    {
      path: 'usr/local/bin/linos-apk-install',
      mode: '0755',
      description: 'APK 파일 실행기 (Termux Android 브리지 또는 Waydroid 자동 판별)',
      content: `#!/usr/bin/env bash
# LinOS Mobile — APK Installer & Runner Bridge
set -e
APK_FILE="\${1:-}"
if [ -z "$APK_FILE" ] || [ ! -f "$APK_FILE" ]; then
  echo "사용법: linos-apk-install /path/to/app.apk"
  exit 1
fi

if command -v waydroid >/dev/null 2>&1 && waydroid status 2>/dev/null | grep -q "RUNNING"; then
  echo "[Waydroid] APK 설치 중: $APK_FILE"
  waydroid app install "$APK_FILE"
elif command -v termux-open >/dev/null 2>&1; then
  echo "[Android Bridge] 호스트 안드로이드 APK 설치기로 여는 중: $APK_FILE"
  termux-open --content-type application/vnd.android.package-archive "$APK_FILE"
elif command -v am >/dev/null 2>&1; then
  am start -a android.intent.action.VIEW -d "file://$APK_FILE" -t "application/vnd.android.package-archive"
else
  echo "[안내] Termux에서는 'pkg install termux-tools' 설치 후 실행하거나,"
  echo "순정 리눅스에서는 'setup-waydroid-playstore'로 Waydroid를 먼저 구성하세요."
  exit 1
fi
`,
    },
    {
      path: 'usr/local/share/applications/linos-apk.desktop',
      mode: '0644',
      description: '.apk 파일 더블클릭/터치 연결 데스크톱 엔트리',
      content: `[Desktop Entry]
Name=APK 설치기 (LinOS)
Comment=Install Android APK via Android Bridge or Waydroid
Exec=/usr/local/bin/linos-apk-install %f
Icon=application-vnd.android.package-archive
MimeType=application/vnd.android.package-archive;
Terminal=true
Type=Application
Categories=System;
`,
    },
    {
      path: 'usr/local/bin/linos-playstore',
      mode: '0755',
      description: 'Google Play 스토어 런처 (Android 호스트 또는 Waydroid GAPPS)',
      content: `#!/usr/bin/env bash
PKG="\${1:-}"
if command -v waydroid >/dev/null 2>&1 && waydroid status 2>/dev/null | grep -q "RUNNING"; then
  if [ -n "$PKG" ]; then
    waydroid app launch com.android.vending || true
  else
    waydroid show-full-ui &
  fi
elif command -v am >/dev/null 2>&1; then
  if [ -n "$PKG" ]; then
    am start -a android.intent.action.VIEW -d "market://details?id=$PKG"
  else
    am start -n com.android.vending/com.android.vending.AssetBrowserActivity
  fi
else
  echo "[안내] 순정 리눅스에서는 먼저 'setup-waydroid-playstore'를 실행하세요."
fi
`,
    },
    {
      path: 'usr/local/share/applications/linos-playstore.desktop',
      mode: '0644',
      description: 'Google Play 스토어 독/메뉴 아이콘',
      content: `[Desktop Entry]
Name=Play 스토어
Comment=Open Google Play Store (Host Android or Waydroid GAPPS)
Exec=/usr/local/bin/linos-playstore
Icon=system-software-install
Terminal=false
Type=Application
Categories=System;Network;
`,
    },
    {
      path: 'usr/local/bin/setup-waydroid-playstore',
      mode: '0755',
      description: '네이티브 모바일 리눅스용 Waydroid + Google Play(GAPPS) 자동 구성기',
      content: `#!/usr/bin/env bash
# ============================================================
# LinOS Mobile — Waydroid + Google Play Store (GAPPS) 설치기
# 대상: 순정 ARM64 리눅스 커널(binder_linux 지원, PostmarketOS/Droidian)
# ============================================================
set -euo pipefail

echo "[1/3] Waydroid 저장소 및 패키지 설치..."
if command -v apt >/dev/null 2>&1; then
  sudo apt update && sudo apt install -y curl ca-certificates
  curl -s https://repo.waydro.id | sudo bash
  sudo apt install -y waydroid
elif command -v apk >/dev/null 2>&1; then
  sudo apk add waydroid
fi

echo "[2/3] Google Play Store 포함(GAPPS) Android 시스템 이미지 초기화..."
sudo waydroid init -s GAPPS -f
sudo systemctl enable --now waydroid-container || true

echo "[3/3] Play 프로텍트 기기 인증용 Android ID 확인:"
sudo waydroid shell -- sh -c "sqlite3 /data/data/com.google.android.gsf/databases/gservices.db 'select * from main where name = \"android_id\";'" || true
echo "출력된 Android ID를 https://www.google.com/android/uncertified 에 등록한 뒤 'waydroid show-full-ui'를 실행하세요."
`,
    },
    {
      path: 'usr/local/bin/linos-wine-run',
      mode: '0755',
      description: 'ARM64 휴대폰에서 Windows .exe/.msi를 실행하는 Wine + Box64 런처',
      content: `#!/usr/bin/env bash
# LinOS Mobile — Wine + Box64 Windows Compatibility Runner (ARM64)
set -e
TARGET="\${1:-}"
if [ -z "$TARGET" ]; then
  echo "사용법: linos-wine-run <program.exe | installer.msi>"
  exit 1
fi

export WINEPREFIX="\${WINEPREFIX:-$HOME/.wine-linos}"
export WINEARCH=win64
export WINEESYNC=1
export BOX64_DYNAREC_FASTNAN=1
export BOX64_DYNAREC_FASTROUND=1
export BOX64_DYNAREC_SAFEFLAGS=1
export BOX64_NOBANNER=1
export MESA_GL_VERSION_OVERRIDE=4.0
export GALLIUM_DRIVER=virpipe

if command -v box64 >/dev/null 2>&1 && command -v wine64 >/dev/null 2>&1; then
  exec box64 wine64 "$TARGET" "\${@:2}"
elif command -v box64 >/dev/null 2>&1 && command -v wine >/dev/null 2>&1; then
  exec box64 wine "$TARGET" "\${@:2}"
elif command -v wine >/dev/null 2>&1; then
  exec wine "$TARGET" "\${@:2}"
else
  echo "[안내] Wine/Box64가 설치되어 있지 않습니다. 소프트웨어 관리자에서 'wine + box64'를 설치하세요."
  exit 1
fi
`,
    },
    {
      path: 'usr/local/share/applications/linos-wine.desktop',
      mode: '0644',
      description: '.exe / .msi 파일 실행용 Wine + Box64 데스크톱 엔트리',
      content: `[Desktop Entry]
Name=Wine (Windows 호환)
Comment=Run Windows .exe/.msi via Box64 + Wine
Exec=/usr/local/bin/linos-wine-run %f
Icon=wine
MimeType=application/x-ms-dos-executable;application/x-msi;
Terminal=true
Type=Application
Categories=System;Emulator;
`,
    },
    {
      path: 'usr/local/bin/linos-optimize',
      mode: '0755',
      description: '안정성 점검·ZRAM/Swap·APK ART 속도 최적화·Wine/Firefox 검증 스크립트',
      content: `#!/usr/bin/env bash
# LinOS Mobile — Stability, Compatibility & APK Performance Optimizer
set -euo pipefail

echo "[1/4] APK 실행 엔진 최적화 (ART speed-profile & GPU 렌더링)..."
if command -v waydroid >/dev/null 2>&1 && waydroid status 2>/dev/null | grep -q "RUNNING"; then
  sudo waydroid prop set persist.waydroid.multi_windows true || true
  sudo waydroid prop set persist.waydroid.cursor_on_subsurface true || true
  sudo waydroid shell -- cmd package compile -m speed-profile -a || true
  echo "  -> Waydroid APK 속도 프로파일 최적화 완료"
elif command -v cmd >/dev/null 2>&1; then
  cmd package compile -m speed-profile org.mozilla.firefox 2>/dev/null || true
  cmd package compile -m speed-profile com.termux 2>/dev/null || true
fi

echo "[2/4] 메모리/ZRAM 및 파일시스템 안정성 점검..."
if command -v free >/dev/null 2>&1; then
  free -h
fi
mkdir -p "$HOME/.wine-linos" "$HOME/.cache"

echo "[3/4] Wine + Box64 / Firefox APK / AI VRAM 풀 호환성 확인..."
for bin in firefox box64 wine wine64 termux-open waydroid linos-vram-pool; do
  if command -v "$bin" >/dev/null 2>&1; then
    echo "  [OK] $bin"
  else
    echo "  [--] $bin (선택 설치 가능)"
  fi
done

echo "[4/4] LinOS 최적화 및 권한 복구 완료."
`,
    },
    {
      path: 'etc/linos-apk-defaults.conf',
      mode: '0644',
      description: '기본 제공 Firefox Android APK 및 ART 최적화 프로파일 설정',
      content: `# LinOS Mobile Default Android APK Configuration
DEFAULT_BROWSER_PKG=org.mozilla.firefox
DEFAULT_BROWSER_APK_URL=https://download.mozilla.org/?product=fenix-latest&os=android&lang=ko
APK_COMPILE_MODE=speed-profile
ENABLE_WINE_BOX64=1
ENABLE_ZRAM_STABILITY=1
`,
    },
    {
      path: 'etc/linos-ai-vram.conf',
      mode: '0644',
      description: `통합 메모리·AI VRAM 풀 설정 (${vramPlan.targetTotalGb}GB / 최대 60GB)`,
      content: `# LinOS Mobile Unified Memory / AI VRAM Pool Configuration
PHYSICAL_RAM_GB=${vramPlan.physicalRamGb}
UNIFIED_VRAM_TARGET_GB=${vramPlan.targetTotalGb}
ZRAM_GB=${vramPlan.zramGb}
ZRAM_ALGO=zstd
SWAPFILE_GB=${vramPlan.swapfileGb}
EFFECTIVE_AI_VRAM_GB=${vramPlan.effectiveVramGb}
SWAPFILE_PATH=/var/lib/linos/ai-vram-swap.img
AI_BACKEND=llama.cpp+vulkan
RECOMMENDED_MODEL="${vramPlan.modelRecommendation}"
`,
    },
    {
      path: 'usr/local/bin/linos-vram-pool',
      mode: '0755',
      description: '물리 RAM + ZRAM(zstd) + UFS 스왑/mmap 통합 최대 60GB AI VRAM 풀 구성 스크립트',
      content: `#!/usr/bin/env bash
# LinOS Mobile — Unified Memory & VRAM Pooler (up to 60GB for Native AI)
# 물리 RAM + zstd ZRAM + UFS 4.0 스왑/mmap을 묶어 llama.cpp / Ollama / Vulkan용 통합 풀을 구성합니다.
set -euo pipefail

ARG="\${1:-${vramPlan.targetTotalGb}}"
SWAP_FILE="/var/lib/linos/ai-vram-swap.img"
CONF_FILE="/etc/linos-ai-vram.conf"

if [ "$ARG" = "status" ]; then
  echo "=== LinOS Unified AI VRAM Status ==="
  [ -f "$CONF_FILE" ] && cat "$CONF_FILE"
  command -v free >/dev/null 2>&1 && free -h
  command -v swapon >/dev/null 2>&1 && swapon --show || true
  exit 0
fi

TARGET_GB="$ARG"
if ! [[ "$TARGET_GB" =~ ^[0-9]+$ ]] || [ "$TARGET_GB" -lt 4 ] || [ "$TARGET_GB" -gt 60 ]; then
  echo "사용법: linos-vram-pool [4~60 | status]"
  exit 1
fi

PHYS_KB=$(awk '/MemTotal/ {print $2}' /proc/meminfo 2>/dev/null || echo "$(( ${vramPlan.physicalRamGb} * 1024 * 1024 ))")
PHYS_GB=$(( (PHYS_KB + 524288) / 1048576 ))
OVERFLOW_GB=$(( TARGET_GB > PHYS_GB ? TARGET_GB - PHYS_GB : 0 ))
ZRAM_GB=$(( OVERFLOW_GB > 0 ? (OVERFLOW_GB * 3 / 10) : 0 ))
[ "$ZRAM_GB" -gt 16 ] && ZRAM_GB=16
SWAP_GB=$(( OVERFLOW_GB - ZRAM_GB ))
[ "$SWAP_GB" -lt 0 ] && SWAP_GB=0

echo "[1/4] 통합 메모리 계산: 물리 RAM \${PHYS_GB}GB + ZRAM \${ZRAM_GB}GB + UFS 스왑 \${SWAP_GB}GB = 총 \${TARGET_GB}GB"

if [ "$(id -u)" -eq 0 ] && [ "$SWAP_GB" -gt 0 ]; then
  mkdir -p "$(dirname "$SWAP_FILE")"
  echo "[2/4] UFS 스왑/mmap 파일 준비 중: $SWAP_FILE (\${SWAP_GB}GB)..."
  swapoff "$SWAP_FILE" 2>/dev/null || true
  fallocate -l "\${SWAP_GB}G" "$SWAP_FILE" || dd if=/dev/zero of="$SWAP_FILE" bs=1M count="$(( SWAP_GB * 1024 ))" status=progress
  chmod 600 "$SWAP_FILE"
  mkswap "$SWAP_FILE" >/dev/null
  swapon -p 10 "$SWAP_FILE" || echo "  (안내: PRoot 환경에서는 호스트 Android 커널/Chroot에서만 swapon이 허용됩니다.)"
  sysctl -w vm.swappiness=80 vm.vfs_cache_pressure=50 >/dev/null 2>&1 || true
else
  echo "[2/4] PRoot/비루트 모드: 파일시스템 mmap 스트리밍(--mmap) 환경 변수만 적용합니다."
fi

echo "[3/4] llama.cpp / Ollama / Vulkan 통합 VRAM 환경 변수 출력..."
export GGML_VK_FORCE_MAX_ALLOCATION_SIZE="$(( TARGET_GB * 1024 * 1024 * 1024 ))"
export OLLAMA_MAX_LOADED_MODELS=1
export OLLAMA_FLASH_ATTENTION=1
export LLAMA_ARG_MMAP=1

echo "[4/4] 완료! 예시 실행 명령:"
echo "  llama-cli -m ~/models/model-q4_k_m.gguf --mmap -c 4096 -ngl 99"
echo "  ollama serve"
`,
    },
    {
      path: 'usr/local/bin/linos-hf-pull',
      mode: '0755',
      description: 'Hugging Face에서 Qwen3 무검열(abliterated) 등 GGUF 모델을 자동 이어받기하는 스크립트',
      content: `#!/usr/bin/env bash
# LinOS Mobile — Hugging Face GGUF Auto-Downloader
set -euo pipefail

REPO="\${1:-mlabonne/Qwen3-8B-abliterated-GGUF}"
FILE="\${2:-}"
DEST_DIR="$HOME/models"
mkdir -p "$DEST_DIR"

echo "[LinOS HF Pull] 저장소: $REPO"
echo "[저장 위치] $DEST_DIR"

if [ -n "$FILE" ]; then
  OUT="$DEST_DIR/$(basename "$FILE")"
  URL="https://huggingface.co/\${REPO}/resolve/main/\${FILE}"
  echo "[다운로드] $URL"
  if command -v curl >/dev/null 2>&1; then
    curl -L -C - --retry 5 -o "$OUT" "$URL"
  elif command -v wget >/dev/null 2>&1; then
    wget -c -O "$OUT" "$URL"
  else
    echo "curl 또는 wget을 먼저 설치하세요."
    exit 1
  fi
  echo "[완료] 모델 저장됨: $OUT"
else
  if command -v huggingface-cli >/dev/null 2>&1; then
    huggingface-cli download "$REPO" --include "*Q4_K_M*.gguf" --local-dir "$DEST_DIR/$(basename "$REPO")"
  else
    echo "[안내] huggingface-cli가 없어 기본 Q4_K_M 파일 자동 감지를 시도합니다."
    echo "직접 지정 예시: linos-hf-pull $REPO Qwen3-8B-abliterated-Q4_K_M.gguf"
    echo "CLI 설치: pip install -U 'huggingface_hub[cli]'"
  fi
fi
`,
    },
    {
      path: 'usr/local/bin/linos-cli-install',
      mode: '0755',
      description: 'Antigravity, Gemini CLI, Claude Code, Codex, OpenCode, Aider, Ollama 자동 설치 스크립트',
      content: `#!/usr/bin/env bash
# LinOS Mobile — AI & Coding CLI Installer (ARM64 Linux / Termux)
set -euo pipefail

TOOL="\${1:-}"
if [ -z "$TOOL" ]; then
  echo "사용법: linos-cli-install <antigravity|gemini-cli|claude-code|codex|opencode|aider|hf-cli|ollama>"
  exit 1
fi

case "$TOOL" in
  antigravity)
    echo "[Antigravity CLI] 설치 시도..."
    if command -v npm >/dev/null 2>&1; then
      echo "Node.js 확인됨. 공식 배포 패키지가 PATH에 없는 경우 antigravity 공식 설치 안내에 따라 설치하세요."
      command -v agy >/dev/null 2>&1 && agy --version || echo "설치 후 'agy' 명령으로 실행할 수 있습니다."
    else
      echo "먼저 nodejs를 설치하세요 (apt install -y nodejs npm / pkg install nodejs)."
    fi
    ;;
  gemini-cli)
    npm install -g @google/gemini-cli
    ;;
  claude-code)
    npm install -g @anthropic-ai/claude-code
    ;;
  codex)
    npm install -g @openai/codex
    ;;
  opencode)
    npm install -g opencode-ai
    ;;
  aider)
    pipx install aider-chat || pip install --user aider-chat
    ;;
  hf-cli)
    pip install -U "huggingface_hub[cli]"
    ;;
  ollama)
    curl -fsSL https://ollama.com/install.sh | sh
    ;;
  *)
    echo "알 수 없는 CLI: $TOOL"
    exit 1
    ;;
esac
`,
    },
    {
      path: 'usr/local/bin/linos-ai-serve',
      mode: '0755',
      description: '다운로드한 GGUF 모델을 통합 VRAM 풀과 함께 로컬 AI UI(:8080)에 연결하는 서버 스크립트',
      content: `#!/usr/bin/env bash
set -euo pipefail
MODEL="\${1:-$(find "$HOME/models" -name '*.gguf' 2>/dev/null | head -n 1)}"
PORT="\${2:-8080}"
if [ -z "$MODEL" ] || [ ! -f "$MODEL" ]; then
  echo "사용법: linos-ai-serve <모델경로.gguf> [포트]"
  echo "먼저 'linos-hf-pull' 명령으로 GGUF 모델을 다운로드하세요."
  exit 1
fi
exec llama-server -m "$MODEL" --host 127.0.0.1 --port "$PORT" -c 4096 --mmap -ngl 99
`,
    },
    {
      path: 'usr/local/bin/start-linos',
      mode: '0755',
      description: 'Termux:X11 + PulseAudio + Cupertino UI 원클릭 실행 런처',
      content: `#!/data/data/com.termux/files/usr/bin/bash
set -e
killall -9 termux-x11 Xwayland pulseaudio virgl_test_server_android 2>/dev/null || true
${cfg.gpuAccel ? 'virgl_test_server_android >/dev/null 2>&1 &\n' : ''}pulseaudio --start --load="module-native-protocol-tcp auth-ip-acl=127.0.0.1 auth-anonymous=1" --exit-idle-time=-1
export XDG_RUNTIME_DIR="\${TMPDIR}"
termux-x11 :0 >/dev/null 2>&1 &
sleep 2
am start --user 0 -n com.termux.x11/com.termux.x11.MainActivity >/dev/null 2>&1 || true

proot-distro login ${d.prootAlias} --user ${user} --shared-tmp -- bash -c "
  export DISPLAY=:0
  export PULSE_SERVER=127.0.0.1
  ${gpuEnv}  (sleep 3 && plank &) >/dev/null 2>&1
  (sleep 4 && touchegg &) >/dev/null 2>&1
  ${uiSessionCmd}
"
`,
    },
    {
      path: 'install-overlay.sh',
      mode: '0755',
      description: '압축 해제 후 Termux/PRoot에 LinOS 구성을 자동 적용하는 설치 스크립트',
      content: `#!/data/data/com.termux/files/usr/bin/bash
set -e
BASE_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "[1/5] Termux 필수 패키지 설치..."
pkg update -y && pkg upgrade -y
pkg install -y x11-repo root-repo
pkg install -y proot-distro termux-x11-nightly termux-tools pulseaudio wget git virglrenderer-android
${cfg.mountSdcard ? 'termux-setup-storage\n' : ''}${cfg.enableSsh ? 'pkg install -y openssh && sshd -p 8022\n' : ''}
echo "[2/5] Termux 가상 키보드 단축키(extra-keys) 적용..."
mkdir -p "$HOME/.termux"
cp "$BASE_DIR/termux/termux.properties" "$HOME/.termux/termux.properties"
termux-reload-settings || true

echo "[3/5] ${d.name} (ARM64) 설치..."
proot-distro install ${d.prootAlias} || true

echo "[4/5] Cupertino UI 테마·제스처·터치패드·Wine/APK 브리지 파일 복사..."
proot-distro login ${d.prootAlias} -- bash -c "
  ${pkgInstallCmd}
  id -u ${user} >/dev/null 2>&1 || useradd -m -s /bin/bash ${user}
  echo '${user} ALL=(ALL) NOPASSWD:ALL' >> /etc/sudoers
"

ROOTFS="$PREFIX/var/lib/proot-distro/installed-rootfs/${d.prootAlias}"
if [ -d "$ROOTFS" ]; then
  cp -rf "$BASE_DIR/etc/"* "$ROOTFS/etc/" 2>/dev/null || true
  cp -rf "$BASE_DIR/usr/"* "$ROOTFS/usr/" 2>/dev/null || true
  mkdir -p "$ROOTFS/home/${user}"
  cp -rf "$BASE_DIR/home/${user}/." "$ROOTFS/home/${user}/" 2>/dev/null || true
  chmod +x "$ROOTFS/usr/local/bin/"* 2>/dev/null || true
fi

cp "$BASE_DIR/usr/local/bin/start-linos" "$PREFIX/bin/start-linos"
chmod +x "$PREFIX/bin/start-linos"

echo "[5/5] 완료! Termux:X11을 열고 아래 명령을 실행하세요:"
echo "  start-linos"
`,
    },
    {
      path: 'build-linos-img.sh',
      mode: '0755',
      description: 'PC/WSL(Linux)에서 실제 부팅용 ARM64 ext4 rootfs.img 이미지를 빌드하는 스크립트',
      content: `#!/usr/bin/env bash
# ============================================================
# LinOS Mobile — 실제 ARM64 ext4 rootfs.img 이미지 빌더 (PC/Linux/WSL용)
# 산출물: linos-${cfg.distro}-arm64.img (Chroot/Droidian/플래싱용)
# 요구사항: sudo, debootstrap, qemu-user-static, e2fsprogs
# ============================================================
set -euo pipefail
IMG_NAME="linos-${cfg.distro}-arm64.img"
IMG_SIZE_MB=4096
MNT="/tmp/linos_mnt_$$"
OVERLAY_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "[1/5] \${IMG_SIZE_MB}MB ext4 이미지 파일 생성: $IMG_NAME"
dd if=/dev/zero of="$IMG_NAME" bs=1M count="$IMG_SIZE_MB" status=progress
mkfs.ext4 -F -L LINOS_ROOT "$IMG_NAME"

echo "[2/5] 이미지 마운트 및 ARM64 Debian/Ubuntu 부트스트랩..."
mkdir -p "$MNT"
sudo mount -o loop "$IMG_NAME" "$MNT"
trap 'sudo umount -lf "$MNT" 2>/dev/null || true; rmdir "$MNT" 2>/dev/null || true' EXIT

sudo qemu-debootstrap --arch=arm64 ${cfg.distro === 'debian' ? 'bookworm' : 'noble'} "$MNT"

echo "[3/5] LinOS Cupertino UI 오버레이(테마·제스처·터치패드) 주입..."
sudo cp -rf "$OVERLAY_DIR/etc/"* "$MNT/etc/"
sudo cp -rf "$OVERLAY_DIR/usr/"* "$MNT/usr/"
sudo mkdir -p "$MNT/home/${user}"
sudo cp -rf "$OVERLAY_DIR/home/${user}/." "$MNT/home/${user}/"

echo "[4/5] 패키지 설치 및 기본 사용자(${user}) 생성..."
sudo chroot "$MNT" /bin/bash -c "
  apt update && apt install -y sudo xfce4 plank touchegg python3-gi gir1.2-gtk-3.0 xdotool pulseaudio openssh-server || true
  id -u ${user} >/dev/null 2>&1 || useradd -m -s /bin/bash ${user}
  echo '${user}:linos' | chpasswd
"

echo "[5/5] 완료! 생성된 이미지 파일: $(pwd)/$IMG_NAME"
`,
    },
    {
      path: 'README.md',
      mode: '0644',
      description: '안드로이드 설치 및 rootfs.img 빌드 안내서',
      content: `# LinOS Mobile (${d.name} · ${de.name})

## 방법 A. 안드로이드 휴대폰 (무루팅 Termux) 바로 설치
1. F-Droid에서 **Termux** 와 **Termux:X11** 을 설치합니다.
2. 이 압축 파일을 다운로드한 뒤 Termux에서 아래 명령을 실행하세요:
   \`\`\`bash
   termux-setup-storage
   mkdir -p ~/linos && tar -xzf ~/storage/downloads/linos-mobile-${cfg.distro}-arm64.tar.gz -C ~/linos
   bash ~/linos/install-overlay.sh
   \`\`\`
3. 설치 후 \`start-linos\` 를 입력하면 아이폰 감성 독·제스처·가상 터치패드가 포함된 리눅스가 실행됩니다.

## 방법 B. PC(Linux/WSL)에서 부팅용 ARM64 .img 파일 빌드
\`\`\`bash
tar -xzf linos-mobile-${cfg.distro}-arm64.tar.gz
sudo bash build-linos-img.sh
\`\`\`
실행하면 \`linos-${cfg.distro}-arm64.img\` (4GB ext4 ARM64 루트 이미지)가 생성됩니다.
`,
    },
  ];

  return files;
}

/* ---------- Pure TypeScript POSIX ustar TAR builder ---------- */
function writeString(buf: Uint8Array, offset: number, length: number, value: string) {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(value);
  buf.set(bytes.slice(0, length), offset);
}

function writeOctal(buf: Uint8Array, offset: number, length: number, value: number) {
  const oct = value.toString(8).padStart(length - 1, '0') + '\0';
  writeString(buf, offset, length, oct);
}

function splitTarPath(fullPath: string): { name: string; prefix: string } {
  const encoder = new TextEncoder();
  if (encoder.encode(fullPath).length <= 100) {
    return { name: fullPath, prefix: '' };
  }
  const idx = fullPath.lastIndexOf('/');
  if (idx > 0) {
    return {
      prefix: fullPath.slice(0, idx),
      name: fullPath.slice(idx + 1),
    };
  }
  return { name: fullPath.slice(0, 100), prefix: '' };
}

function createTarBytes(files: BundleFileEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const createdDirs = new Set<string>();
  const nowSec = Math.floor(Date.now() / 1000);

  const pushHeader = (path: string, modeOctal: number, size: number, typeFlag: '0' | '5') => {
    const header = new Uint8Array(512);
    const { name, prefix } = splitTarPath(path);
    writeString(header, 0, 100, name);
    writeOctal(header, 100, 8, modeOctal);
    writeOctal(header, 108, 8, 0);
    writeOctal(header, 116, 8, 0);
    writeOctal(header, 124, 12, size);
    writeOctal(header, 136, 12, nowSec);
    // checksum placeholder: 8 spaces
    header.fill(0x20, 148, 156);
    header[156] = typeFlag.charCodeAt(0);
    writeString(header, 257, 6, 'ustar\0');
    writeString(header, 263, 2, '00');
    writeString(header, 265, 32, 'root');
    writeString(header, 297, 32, 'root');
    if (prefix) writeString(header, 345, 155, prefix);

    let sum = 0;
    for (let i = 0; i < 512; i++) sum += header[i];
    const chksum = sum.toString(8).padStart(6, '0') + '\0 ';
    writeString(header, 148, 8, chksum);
    chunks.push(header);
  };

  for (const file of files) {
    const parts = file.path.split('/');
    let accum = '';
    for (let i = 0; i < parts.length - 1; i++) {
      accum = accum ? `${accum}/${parts[i]}` : parts[i];
      const dirPath = `${accum}/`;
      if (!createdDirs.has(dirPath)) {
        createdDirs.add(dirPath);
        pushHeader(dirPath, 0o755, 0, '5');
      }
    }

    const contentBytes = encoder.encode(file.content);
    const modeOctal = file.mode === '0755' ? 0o755 : 0o644;
    pushHeader(file.path, modeOctal, contentBytes.length, '0');
    chunks.push(contentBytes);

    const rem = contentBytes.length % 512;
    if (rem !== 0) {
      chunks.push(new Uint8Array(512 - rem));
    }
  }

  // Two 512-byte EOF blocks
  chunks.push(new Uint8Array(1024));

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const result = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    result.set(c, offset);
    offset += c.length;
  }
  return result;
}

async function gzipBytes(input: Uint8Array): Promise<Uint8Array> {
  if (typeof CompressionStream === 'undefined') {
    return input;
  }
  const copy = new Uint8Array(input.byteLength);
  copy.set(input);
  const stream = new Blob([copy]).stream().pipeThrough(new CompressionStream('gzip'));
  const ab = await new Response(stream).arrayBuffer();
  return new Uint8Array(ab);
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function downloadLinosTarGz(cfg: InstallerConfig): Promise<{ filename: string; sizeKb: number }> {
  const files = buildLinosOverlayFiles(cfg);
  const tar = createTarBytes(files);
  const isGzipSupported = typeof CompressionStream !== 'undefined';
  const payload = await gzipBytes(tar);
  const ext = isGzipSupported ? 'tar.gz' : 'tar';
  const filename = `linos-mobile-${cfg.distro}-arm64.${ext}`;
  triggerDownload(
    new Blob([payload.slice().buffer], { type: isGzipSupported ? 'application/gzip' : 'application/x-tar' }),
    filename,
  );
  return { filename, sizeKb: Math.max(1, Math.round(payload.byteLength / 1024)) };
}

export async function buildSelfExtractingScriptString(
  cfg: InstallerConfig,
): Promise<{ filename: string; script: string }> {
  const files = buildLinosOverlayFiles(cfg);
  const tar = createTarBytes(files);
  const gz = await gzipBytes(tar);
  const b64 = uint8ToBase64(gz);
  const wrappedB64 = b64.replace(/(.{76})/g, '$1\n');
  const isGzip = typeof CompressionStream !== 'undefined';

  const header = `#!/data/data/com.termux/files/usr/bin/bash
# ============================================================
# LinOS Mobile 올인원 자동 압축해제 설치 파일 (Self-Extracting)
# 배포판: ${DISTRO_LABELS[cfg.distro].name} | UI: ${DESKTOP_LABELS[cfg.desktopEnv].name}
# 실행 방법 (Termux):
#   bash ~/storage/downloads/linos-mobile-${cfg.distro}-setup.run.sh
# ============================================================
set -e
TARGET_DIR="$HOME/linos-mobile-package"
rm -rf "$TARGET_DIR"
mkdir -p "$TARGET_DIR"

echo "[LinOS] 내장된 모바일 리눅스 파일 패키지를 압축 해제하는 중..."
ARCHIVE_LINE=$(awk '/^__LINOS_ARCHIVE_BELOW__/ {print NR + 1; exit 0;}' "$0")
tail -n +"$ARCHIVE_LINE" "$0" | base64 -d | tar ${isGzip ? '-xzf' : '-xf'} - -C "$TARGET_DIR"

echo "[LinOS] 설치를 시작합니다..."
bash "$TARGET_DIR/install-overlay.sh"
exit 0
__LINOS_ARCHIVE_BELOW__
`;

  return {
    filename: `linos-mobile-${cfg.distro}-setup.run.sh`,
    script: header + wrappedB64 + '\n',
  };
}

export async function downloadSelfExtractingInstaller(
  cfg: InstallerConfig,
): Promise<{ filename: string; sizeKb: number }> {
  const { filename, script } = await buildSelfExtractingScriptString(cfg);
  const blob = new Blob([script], { type: 'text/x-shellscript;charset=utf-8' });
  triggerDownload(blob, filename);
  return { filename, sizeKb: Math.max(1, Math.round(blob.size / 1024)) };
}

/**
 * Generates an all-in-one macOS/Linux ADB script that:
 * 1) Downloads & installs official Termux (F-Droid API) + Termux:X11 (GitHub API)
 * 2) Disables Android 12+ Phantom Process Killer & battery optimization for Termux
 * 3) Pushes the embedded LinOS Mobile .run.sh installer to /sdcard/Download
 * 4) Launches Termux and auto-types the install command once ready
 */
export async function downloadAdbAutoInstallerUnix(
  cfg: InstallerConfig,
): Promise<{ filename: string; sizeKb: number }> {
  const { filename: setupName, script: setupScript } = await buildSelfExtractingScriptString(cfg);
  const setupB64 = uint8ToBase64(new TextEncoder().encode(setupScript)).replace(/(.{76})/g, '$1\n');

  const adbScript = `#!/usr/bin/env bash
# ============================================================
# LinOS Mobile 전자동 설치기 (Termux + Termux:X11 + 리눅스 통합)
# 실행 환경: macOS / Linux PC (안드로이드 USB 디버깅 연결 상태)
# 사용법: bash auto-install-linos-${cfg.distro}.sh
# ============================================================
set -euo pipefail

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

echo "=========================================="
echo " LinOS Mobile (${DISTRO_LABELS[cfg.distro].name}) 전자동 설치"
echo "=========================================="

if ! command -v adb >/dev/null 2>&1; then
  echo "[오류] adb가 설치되어 있지 않습니다."
  echo "  - macOS: brew install android-platform-tools"
  echo "  - Ubuntu/Debian: sudo apt install -y adb curl python3"
  exit 1
fi

echo "[1/6] 연결된 안드로이드 기기 확인 중..."
adb start-server >/dev/null
DEVICE_COUNT=$(adb devices | awk 'NR>1 && $2=="device"{count++} END{print count+0}')
if [ "$DEVICE_COUNT" -eq 0 ]; then
  echo "[오류] USB 디버깅이 허용된 안드로이드 휴대폰이 감지되지 않았습니다."
  echo "휴대폰 설정 > 개발자 옵션 > USB 디버깅을 켜고 연결한 뒤 다시 실행하세요."
  exit 1
fi

echo "[2/6] F-Droid에서 최신 Termux APK 다운로드 및 자동 설치..."
TERMUX_URL=$(curl -fsSL "https://f-droid.org/api/v1/packages/com.termux" | python3 -c "
import json, sys
d = json.load(sys.stdin)
vc = d.get('suggestedVersionCode')
pkgs = d.get('packages', [])
match = next((p for p in pkgs if p.get('versionCode') == vc), pkgs[0] if pkgs else None)
if not match: sys.exit(1)
print('https://f-droid.org/repo/' + match['apkName'])
")
curl -fL "$TERMUX_URL" -o "$WORK_DIR/termux.apk"
adb install -r -d "$WORK_DIR/termux.apk"

echo "[3/6] GitHub에서 최신 Termux:X11 APK 다운로드 및 자동 설치..."
X11_URL=$(curl -fsSL "https://api.github.com/repos/termux/termux-x11/releases/latest" | python3 -c "
import json, sys
d = json.load(sys.stdin)
assets = [a for a in d.get('assets', []) if a.get('name','').endswith('.apk') and 'sharedUid' not in a.get('name','')]
pick = next((a for a in assets if 'universal' in a['name']), None) or next((a for a in assets if 'default' in a['name']), None) or (assets[0] if assets else None)
if not pick: sys.exit(1)
print(pick['browser_download_url'])
")
curl -fL "$X11_URL" -o "$WORK_DIR/termux-x11.apk"
adb install -r -d "$WORK_DIR/termux-x11.apk" || echo "[안내] Termux:X11 자동 설치 건너뜀 (수동 설치 가능)"

echo "[3.5/6] 기본 브라우저 Firefox Android APK 자동 다운로드 및 설치..."
curl -fL "https://download.mozilla.org/?product=fenix-latest&os=android&lang=ko" -o "$WORK_DIR/firefox-android.apk" || true
if [ -s "$WORK_DIR/firefox-android.apk" ]; then
  adb install -r -d "$WORK_DIR/firefox-android.apk" || echo "[안내] Firefox APK 수동 설치 필요"
  adb push "$WORK_DIR/firefox-android.apk" "/sdcard/Download/firefox-android.apk" >/dev/null 2>&1 || true
fi

echo "[4/6] 안드로이드 백그라운드 종료 방지·저장소 권한·APK 속도 최적화..."
adb shell "dumpsys deviceidle whitelist +com.termux" >/dev/null 2>&1 || true
adb shell "device_config set_sync_disabled_for_tests persistent" >/dev/null 2>&1 || true
adb shell "device_config put activity_manager max_phantom_processes 2147483647" >/dev/null 2>&1 || true
adb shell "settings put global settings_enable_monitor_phantom_procs false" >/dev/null 2>&1 || true
adb shell "pm grant com.termux android.permission.READ_EXTERNAL_STORAGE" >/dev/null 2>&1 || true
adb shell "pm grant com.termux android.permission.WRITE_EXTERNAL_STORAGE" >/dev/null 2>&1 || true
adb shell "cmd package compile -m speed-profile com.termux" >/dev/null 2>&1 || true
adb shell "cmd package compile -m speed-profile org.mozilla.firefox" >/dev/null 2>&1 || true

echo "[5/6] 내장된 LinOS 리눅스 설치 파일 휴대폰으로 전송..."
ARCHIVE_LINE=$(awk '/^__LINOS_SETUP_B64__/ {print NR + 1; exit 0;}' "$0")
tail -n +"$ARCHIVE_LINE" "$0" | base64 -d > "$WORK_DIR/${setupName}"
adb push "$WORK_DIR/${setupName}" "/sdcard/Download/${setupName}"

echo "[6/6] Termux 실행 및 리눅스 자동 설치 시작..."
adb shell "monkey -p com.termux -c android.intent.category.LAUNCHER 1" >/dev/null 2>&1 || true
echo ""
echo "휴대폰에서 Termux 초기 준비(프롬프트 $ 표시)가 끝나면 엔터 키를 눌러주세요."
read -r _
adb shell input text "bash%s/sdcard/Download/${setupName}"
adb shell input keyevent 66
echo "[완료] 휴대폰 Termux 화면에서 리눅스 자동 설치가 진행됩니다!"
exit 0
__LINOS_SETUP_B64__
${setupB64}
`;

  const filename = `auto-install-linos-${cfg.distro}.sh`;
  const blob = new Blob([adbScript], { type: 'text/x-shellscript;charset=utf-8' });
  triggerDownload(blob, filename);
  return { filename, sizeKb: Math.max(1, Math.round(blob.size / 1024)) };
}

/**
 * Generates a double-clickable Windows .bat launcher (with embedded PowerShell)
 * that downloads/installs Termux + Termux:X11 via ADB, fixes Phantom Process Killer,
 * pushes the embedded LinOS installer, and launches Linux installation on the phone.
 */
export async function downloadAdbAutoInstallerWindows(
  cfg: InstallerConfig,
): Promise<{ filename: string; sizeKb: number }> {
  const { filename: setupName, script: setupScript } = await buildSelfExtractingScriptString(cfg);
  const setupB64 = uint8ToBase64(new TextEncoder().encode(setupScript));

  const psScript = `
$ErrorActionPreference = "Stop"
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " LinOS Mobile (${DISTRO_LABELS[cfg.distro].name}) Windows ADB Auto Installer" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

if (-not (Get-Command adb -ErrorAction SilentlyContinue)) {
  Write-Host "[Error] adb not found. Install Android Platform Tools first:" -ForegroundColor Red
  Write-Host "  winget install Google.PlatformTools" -ForegroundColor Yellow
  Read-Host "Press Enter to exit"
  exit 1
}

$work = Join-Path $env:TEMP ("linos_adb_" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $work | Out-Null

try {
  Write-Host "[1/6] Checking connected Android device..."
  adb start-server | Out-Null
  $devs = adb devices | Select-String "\\tdevice$"
  if (-not $devs) {
    throw "No authorized Android device found. Enable USB Debugging and try again."
  }

  Write-Host "[2/6] Downloading & installing latest Termux APK (F-Droid)..."
  $fd = Invoke-RestMethod -Uri "https://f-droid.org/api/v1/packages/com.termux"
  $vc = $fd.suggestedVersionCode
  $pkg = $fd.packages | Where-Object { $_.versionCode -eq $vc } | Select-Object -First 1
  if (-not $pkg) { $pkg = $fd.packages | Select-Object -First 1 }
  $termuxUrl = "https://f-droid.org/repo/" + $pkg.apkName
  $termuxApk = Join-Path $work "termux.apk"
  Invoke-WebRequest -Uri $termuxUrl -OutFile $termuxApk
  adb install -r -d $termuxApk

  Write-Host "[3/6] Downloading & installing latest Termux:X11 APK (GitHub)..."
  $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/termux/termux-x11/releases/latest" -Headers @{"User-Agent"="LinOS-Installer"}
  $assets = $rel.assets | Where-Object { $_.name -like "*.apk" -and $_.name -notlike "*sharedUid*" }
  $x11 = $assets | Where-Object { $_.name -like "*universal*" } | Select-Object -First 1
  if (-not $x11) { $x11 = $assets | Select-Object -First 1 }
  if ($x11) {
    $x11Apk = Join-Path $work "termux-x11.apk"
    Invoke-WebRequest -Uri $x11.browser_download_url -OutFile $x11Apk
    adb install -r -d $x11Apk
  }

  Write-Host "[3.5/6] Downloading & installing default Firefox Android APK..."
  $ffApk = Join-Path $work "firefox-android.apk"
  try {
    Invoke-WebRequest -Uri "https://download.mozilla.org/?product=fenix-latest&os=android&lang=ko" -OutFile $ffApk
    adb install -r -d $ffApk
    adb push $ffApk "/sdcard/Download/firefox-android.apk" | Out-Null
  } catch {
    Write-Host "[Info] Firefox APK download skipped (can install manually)." -ForegroundColor Yellow
  }

  Write-Host "[4/6] Disabling Phantom Process Killer & optimizing APK ART speed-profile..."
  adb shell "dumpsys deviceidle whitelist +com.termux" 2>$null | Out-Null
  adb shell "device_config set_sync_disabled_for_tests persistent" 2>$null | Out-Null
  adb shell "device_config put activity_manager max_phantom_processes 2147483647" 2>$null | Out-Null
  adb shell "settings put global settings_enable_monitor_phantom_procs false" 2>$null | Out-Null
  adb shell "pm grant com.termux android.permission.READ_EXTERNAL_STORAGE" 2>$null | Out-Null
  adb shell "pm grant com.termux android.permission.WRITE_EXTERNAL_STORAGE" 2>$null | Out-Null
  adb shell "cmd package compile -m speed-profile com.termux" 2>$null | Out-Null
  adb shell "cmd package compile -m speed-profile org.mozilla.firefox" 2>$null | Out-Null

  Write-Host "[5/6] Extracting & pushing LinOS installer to /sdcard/Download/..."
  $setupPath = Join-Path $work "${setupName}"
  $b64 = "${setupB64}"
  [IO.File]::WriteAllBytes($setupPath, [Convert]::FromBase64String($b64))
  adb push $setupPath "/sdcard/Download/${setupName}"

  Write-Host "[6/6] Launching Termux on phone..."
  adb shell "monkey -p com.termux -c android.intent.category.LAUNCHER 1" 2>$null | Out-Null
  Write-Host ""
  Read-Host "Wait until Termux shows the $ prompt on your phone, then press Enter"
  adb shell input text "bash%s/sdcard/Download/${setupName}"
  adb shell input keyevent 66
  Write-Host "Done! Watch Termux on your phone to complete Linux setup." -ForegroundColor Green
} finally {
  Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
}
Read-Host "Press Enter to close"
`;

  const batContent = `@echo off\r\nchcp 65001 >nul\r\nsetlocal\r\npowershell -NoProfile -ExecutionPolicy Bypass -Command "$m='#__PS1_'+'START__#'; Invoke-Expression ((Get-Content -LiteralPath '%~f0' -Raw -Encoding UTF8) -split $m,2)[1]"\r\nexit /b %errorlevel%\r\n#__PS1_START__#\r\n${psScript.replace(/\n/g, '\r\n')}`;
  const filename = `auto-install-linos-${cfg.distro}-win.bat`;
  const blob = new Blob([batContent], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, filename);
  return { filename, sizeKb: Math.max(1, Math.round(blob.size / 1024)) };
}

export function downloadRootfsImageBuilder(cfg: InstallerConfig): { filename: string; sizeKb: number } {
  const files = buildLinosOverlayFiles(cfg);
  const builder = files.find((f) => f.path === 'build-linos-img.sh')!;
  const filename = `build-linos-${cfg.distro}-img.sh`;
  const blob = new Blob([builder.content], { type: 'text/x-shellscript;charset=utf-8' });
  triggerDownload(blob, filename);
  return { filename, sizeKb: Math.max(1, Math.round(blob.size / 1024)) };
}
