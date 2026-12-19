# LinOS Mobile

안드로이드 휴대폰에서 실행할 수 있는 **모바일 리눅스(ARM64)** OS 시뮬레이터 & 실제 설치 패키지 빌더입니다.  
**초기 설치 준비앱(`LinOS-Setup-Helper.apk`)**, **Termux `proot-distro` 한 줄 링크 설치**, **PC 연결 ADB 전자동 설치**, 그리고 **로컬 AI(통합 VRAM 최대 60GB · Hugging Face Qwen3 abliterated · Antigravity CLI)** 설정까지 한곳에 담았습니다.

> 📥 **APK 바로 받기:** **[Releases → Latest](https://github.com/khk229241-art/android-rinux/releases/latest)** 에서 **`LinOS-Setup-Helper.apk`**를 내려받으세요.  
> 🌐 **사용 설명서 웹 페이지 (GitHub Pages):** **[https://khk229241-art.github.io/android-rinux/](https://khk229241-art.github.io/android-rinux/)** *(HTML 코드가 아닌 실제 웹 페이지로 열립니다!)*

---

## 주요 기능 소개

| 분야 | 포함 기능 |
| --- | --- |
| **안드로이드 설정 UI** | 실제 Android 설정 구조 그대로 — 네트워크/Wi-Fi, 연결된 기기(Bluetooth/NFC/USB), 디스플레이, 배경화면·아이콘 팩·모양, 소리/진동, 알림, 앱/기본 브라우저, 배터리 최적화 예외, 저장공간 & 통합 VRAM 60GB, 보안, 접근성, 개발자 옵션(빌드 번호 7번 탭), 초기화 |
| **홈 화면 & UX** | **4×6 자동 페이지** (24개 초과 시 새 페이지 자동 생성), 아이콘 팩 4종 & 모양 4종, 앱/APK 설치 시 홈 화면 아이콘 자동 추가, 제스처 내비게이션, 가상 터치패드 |
| **앱 · 호환성** | **Firefox 브라우저 기본 제공** (Android APK 포함), Linux Mint 스타일 소프트웨어 관리자, **APK 실행 브리지 / Waydroid + Google Play 스토어**, **Wine + Box64** (Windows `.exe` 호환) |
| **로컬 AI (Native)** | 물리 RAM + zstd ZRAM + UFS 스왑/mmap 기반 **통합 VRAM 최대 60GB** 풀, **Hugging Face Hub 실시간 검색**(Qwen3 abliterated/uncensored, DeepSeek R1, Llama 3.3, Gemma 3), **로컬 AI 채팅 UI** (`llama-server` / `Ollama` 연동) |
| **코딩 CLI 도구** | **Antigravity(`agy`)**, Gemini CLI, Claude Code, Codex, OpenCode, Aider, HF CLI, Ollama 원클릭 설치 스크립트 |
| **VM 미리보기 & 배포** | ARM64 가상머신 체험 및 스냅샷, 실제 다운로드용 `.run.sh` / `.tar.gz` / `.img` 빌더, Windows(`.bat`) · macOS/Linux(`.sh`) ADB 자동 설치기 |

---

## 완전 초보도 따라 하는 설치 방법

### 준비물 (시작 전 3가지만 확인!)
- **Wi-Fi 연결** 및 **배터리 50% 이상**
- **저장 공간 여유**: 기본 리눅스 약 **8GB** / 로컬 AI 모델(Qwen3 등) 포함 **20~60GB 권장**
- 루팅이나 초기화 없이 일반 앱처럼 안전하게 설치되며, 지우고 싶으면 앱만 삭제하면 됩니다.

---

### 방법 1. GitHub Releases에서 초기 설치 준비앱 APK 받기 (가장 쉬움)
1. 이 저장소 오른쪽 **Releases** (또는 상단 **Releases → Latest**)를 누릅니다.
2. **Assets** 아래 **`LinOS-Setup-Helper.apk`**를 휴대폰에 내려받습니다.
3. 파일을 눌러 **"출처를 알 수 없는 앱 설치 허용"**을 켜고 **[설치]**를 누릅니다.
4. 준비앱을 열면 아래 과정이 버튼 하나로 순서대로 정리되어 있습니다:
   - **F-Droid판 Termux** APK 받기
   - **Termux:X11** & **Firefox Android APK** 받기
   - 배포판 선택 및 **`proot-distro` 한 줄 설치 명령 복사**
   - **Termux 바로 열기**

> ℹ️ APK는 GitHub Actions(`.github/workflows/build-apk.yml`)가 `android-bootstrap/` 소스코드를 자동으로 빌드해 **Releases**에 배포합니다. 무결성 확인용 `LinOS-Setup-Helper.apk.sha256` 파일도 함께 첨부됩니다.

---

### 방법 2. Termux `proot-distro` 링크 한 줄 설치
1. **F-Droid**에서 **Termux** APK를 받아 설치합니다. *(Play 스토어판은 업데이트가 멈춰 오류가 납니다.)*
2. GitHub에서 **Termux:X11** APK도 함께 설치합니다.
3. Termux를 열고 검은 화면을 **1초 길게 눌러 `[Paste]`** 한 뒤 엔터(↵)를 누르세요:

```bash
curl -fsSL https://raw.githubusercontent.com/khk229241-art/android-rinux/main/public/install.sh | LINOS_DISTRO=ubuntu bash
```

- 다른 배포판으로 설치하고 싶다면 `ubuntu` 대신 `debian`, `archlinux`, `alpine`을 입력하세요.
- 설치 도중 `[Y/n]` 질문이 나오면 그냥 **엔터(↵)**를 누르면 됩니다.
- 파일 접근 권한 팝업이 뜨면 **[허용]**을 누르세요.
- 설치가 끝나면 아래 명령으로 실행합니다:

```bash
# 그래픽 바탕화면(XFCE + 독 + Firefox) 켜기
start-linos

# 터미널 리눅스만 가볍게 들어가기
proot-distro login ubuntu
```

---

### 방법 3. PC 연결 ADB 전자동 설치 (Windows / macOS / Linux)
휴대폰의 **개발자 옵션 → USB 디버깅**을 켠 뒤 PC와 연결하고, LinOS 앱의 **설치 파일** 메뉴에서 내려받은 스크립트를 실행합니다. Termux·Termux:X11·Firefox APK 설치와 **Android 12+ Phantom Process Killer 해제**까지 한 번에 처리합니다.

```bash
# macOS / Linux
bash linos-adb-autoinstall-ubuntu.sh

# Windows: 내려받은 .bat 파일 더블 클릭
linos-adb-autoinstall-ubuntu.bat
```

---

## 자주 막히는 초보 오류 해결

| 오류 / 증상 | 원인 | 해결 방법 |
| --- | --- | --- |
| `repository is under maintenance` | Play 스토어판 구버전 Termux 사용 | 기존 Termux 삭제 후 **F-Droid판 Termux** 설치 |
| `Process completed (signal 9)` | Android 12+ 백그라운드 강제 종료 | 휴대폰 **설정 → 앱 → Termux → 배터리 → 제한 없음** 선택 (또는 ADB 스크립트로 Phantom Process 해제) |
| `start-linos` 후 화면이 검음 | Termux:X11 미설치 또는 미실행 | **Termux:X11 APK** 설치 후 먼저 실행해 둔 상태에서 `start-linos` 입력 |

---

## 저장소 구조

- `android-bootstrap/` — Kotlin Android 초기 설치 준비앱 프로젝트 (`com.linos.bootstrap`)
- `.github/workflows/build-apk.yml` — APK 자동 빌드 및 **GitHub Releases** 배포 워크플로
- `public/install.sh` — Termux `proot-distro` 한 줄 자동 설치 스크립트
- `docs/manual.html` / `public/manual.html` — 분야별 아코디언 HTML 사용 설명서
- `src/` — LinOS Mobile 웹 OS 시뮬레이터 및 설치 패키지 빌더
