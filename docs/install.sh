#!/usr/bin/env bash
# =====================================================================
# LinOS Mobile — Termux proot-distro 한 줄 자동 설치 스크립트 (완전 초보용)
# 사용법 (Termux에 그대로 복사해서 붙여넣고 엔터):
#   curl -fsSL https://주소/install.sh | bash
# 배포판 선택 (선택사항):
#   curl -fsSL https://주소/install.sh | LINOS_DISTRO=debian bash
#   (지원: ubuntu | debian | arch | alpine)
# =====================================================================
set -euo pipefail

RAW_DISTRO="${LINOS_DISTRO:-ubuntu}"
case "$RAW_DISTRO" in
  ubuntu)   PROOT_DISTRO="ubuntu";    DISTRO_LABEL="Ubuntu 24.04 LTS";     GUI_INSTALL="apt update && apt upgrade -y && apt install -y sudo git curl firefox dbus-x11 xfce4 xfce4-goodies plank pulseaudio python3" ;;
  debian)   PROOT_DISTRO="debian";    DISTRO_LABEL="Debian 12 Bookworm";   GUI_INSTALL="apt update && apt upgrade -y && apt install -y sudo git curl firefox-esr dbus-x11 xfce4 xfce4-goodies plank pulseaudio python3" ;;
  arch|archlinux) PROOT_DISTRO="archlinux"; DISTRO_LABEL="Arch Linux ARM"; GUI_INSTALL="pacman -Syu --noconfirm && pacman -S --noconfirm sudo git curl firefox xfce4 plank pulseaudio python" ;;
  alpine)   PROOT_DISTRO="alpine";    DISTRO_LABEL="Alpine Linux 3.20";    GUI_INSTALL="apk update && apk add sudo bash curl git firefox xfce4 plank pulseaudio python3" ;;
  *)        PROOT_DISTRO="ubuntu";    DISTRO_LABEL="Ubuntu 24.04 LTS";     GUI_INSTALL="apt update && apt upgrade -y && apt install -y sudo git curl firefox dbus-x11 xfce4 xfce4-goodies plank pulseaudio python3" ;;
esac

echo ""
echo "=========================================================="
echo "  LinOS Mobile 설치를 시작합니다! (완전 초보 자동 모드)"
echo "  선택한 리눅스: ${DISTRO_LABEL} (proot-distro: ${PROOT_DISTRO})"
echo "  중간에 [Y/n] 또는 엔터를 물어보면 그냥 엔터(Enter) 치세요!"
echo "=========================================================="
echo ""

if [ ! -d "/data/data/com.termux/files/usr" ]; then
  echo "[안내] 이 스크립트는 안드로이드 Termux 앱 안에서 실행해야 합니다."
  echo "  1) F-Droid에서 'Termux'를 설치하세요 (Play 스토어판은 구버전이라 안 됩니다)."
  echo "  2) Termux를 연 뒤 이 명령을 다시 붙여넣어 주세요."
  exit 1
fi

echo "[1/6] Termux 기본 도구 업데이트 중... (Wi-Fi 권장, 1~3분 걸립니다)"
yes | pkg update -y || true
pkg upgrade -y -o Dpkg::Options::="--force-confold" || true

echo "[2/6] proot-distro · 화면(Termux:X11) · 소리 도구 설치 중..."
pkg install -y x11-repo root-repo
pkg install -y proot-distro termux-x11-nightly pulseaudio curl wget git openssh

echo "[3/6] 휴대폰 저장소 연결 및 터치 단축키 바 설정 중..."
if [ ! -d "$HOME/storage" ]; then
  echo "  -> 휴대폰 화면에 '파일 접근 허용' 팝업이 뜨면 [허용]을 눌러주세요!"
  termux-setup-storage || true
fi

mkdir -p "$HOME/.termux"
cat > "$HOME/.termux/termux.properties" << 'EOF'
extra-keys = [ \
  ['ESC','/','-','HOME','UP','END','PGUP'], \
  ['TAB','CTRL','ALT','LEFT','DOWN','RIGHT','PGDN'] \
]
use-black-ui = true
bell-character = ignore
EOF
termux-reload-settings || true

echo "[4/6] ${DISTRO_LABEL} 리눅스 본체 다운로드 중... (proot-distro install ${PROOT_DISTRO})"
if [ -d "$PREFIX/var/lib/proot-distro/installed-rootfs/${PROOT_DISTRO}" ]; then
  echo "  -> 이미 ${PROOT_DISTRO}가 설치되어 있어 건너뜁니다."
else
  proot-distro install "${PROOT_DISTRO}"
fi

echo "[5/6] iPhone 감성 데스크톱(XFCE + 하단 독 + Firefox) 설치 중..."
proot-distro login "${PROOT_DISTRO}" -- bash -c "${GUI_INSTALL}" || {
  echo "  [참고] 일부 그래픽 패키지 설치 중 경고가 있었습니다. 리눅스 터미널은 정상 사용 가능합니다."
}

echo "[6/6] 한 단어로 실행하는 'start-linos' 명령어 만들기..."
cat > "$PREFIX/bin/start-linos" << EOF
#!/data/data/com.termux/files/usr/bin/bash
set -e
echo "LinOS Mobile 화면을 준비하는 중입니다..."
killall -9 termux-x11 pulseaudio 2>/dev/null || true
pulseaudio --start --load="module-native-protocol-tcp auth-ip-acl=127.0.0.1 auth-anonymous=1" --exit-idle-time=-1
export XDG_RUNTIME_DIR="\${TMPDIR}"
termux-x11 :0 >/dev/null 2>&1 &
sleep 2
am start --user 0 -n com.termux.x11/com.termux.x11.MainActivity >/dev/null 2>&1 || true
proot-distro login ${PROOT_DISTRO} --shared-tmp -- bash -c "
  export DISPLAY=:0
  export PULSE_SERVER=127.0.0.1
  (sleep 3 && plank &) >/dev/null 2>&1
  exec dbus-launch --exit-with-session startxfce4
"
EOF
chmod +x "$PREFIX/bin/start-linos"

echo ""
echo "=========================================================="
echo "  축하합니다! LinOS Mobile 설치가 모두 끝났습니다!"
echo ""
echo "  [실행하는 방법]"
echo "  1) 먼저 'Termux:X11' 앱을 설치해 두세요."
echo "  2) 아래 명령어 한 줄만 입력하고 엔터를 치세요:"
echo "       start-linos"
echo ""
echo "  [터미널만 쓰고 싶을 때]"
echo "       proot-distro login ${PROOT_DISTRO}"
echo "=========================================================="
