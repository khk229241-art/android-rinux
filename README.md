# LinOS Mobile

안드로이드 휴대폰에서 실행할 수 있는 **iPhone 스타일 모바일 리눅스(ARM64)** 웹 시뮬레이터 및 실제 설치 파일/스크립트 빌더입니다.

## interactive HTML 사용 설명서

주제·분야별로 클릭해 세부 항목을 펼칠 수 있는 오프라인 호환 HTML 사용 설명서가 포함되어 있습니다.

- GitHub 저장소 경로: [`docs/manual.html`](./docs/manual.html)
- 웹 앱 실행 중 접근 경로: `/manual.html`
- 앱 내부 접근 경로: **가이드** 앱 → **HTML 설명서 내려받기** 및 주제별 아코디언 가이드

## 주요 기능

- **iPhone 스타일 4×6 홈 화면**: 페이지당 24개 아이콘 배열, 초과 시 자동 페이지 생성 및 스와이프 이동
- **아이콘 팩 & 모양 설정**: 4가지 아이콘 팩, 4가지 모양, 앱/APK/Play 스토어/CLI 설치 시 홈 화면 아이콘 자동 추가
- **실제 휴대폰 설치 파일 빌드**: `.run.sh` 올인원 설치 스크립트, `.tar.gz` 오버레이 번들, `.img` 빌더, PC 연결 전자동 ADB 설치기(Windows `.bat` / macOS·Linux `.sh`)
- **호환성·브라우저·앱**: 기본 Firefox Android APK, Wine+Box64(`.exe`), Waydroid/Google Play 연동, Linux Mint 스타일 소프트웨어 관리자
- **네이티브 AI & CLI**: 통합 메모리·VRAM 최대 60GB 풀(`linos-vram-pool`), Hugging Face 실시간 검색·다운로드(Qwen3 abliterated 등), 로컬 AI 채팅 UI(`llama-server` / `Ollama`), Antigravity(`agy`) 등 CLI 설치 도구
